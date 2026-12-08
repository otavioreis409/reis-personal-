-- Mantém reis_state como fonte do chat e das fichas; Realtime recebe apenas
-- uma notificação por aluno, sem publicar o JSON completo da equipe.

CREATE TABLE IF NOT EXISTS public.perfis (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  nome TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('aluno', 'treinador')),
  avatar_url TEXT,
  telefone TEXT,
  whatsapp TEXT,
  data_nascimento DATE,
  objetivo TEXT,
  nivel TEXT,
  equipamentos TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rotinas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE CASCADE,
  modelo_origem UUID,
  modelo_versao INTEGER DEFAULT 1,
  modelo_sessao INTEGER DEFAULT 0,
  n TEXT NOT NULL,
  tipo TEXT DEFAULT 'musculacao' CHECK (tipo IN ('musculacao', 'corrida')),
  dia_semana TEXT,
  inicio DATE,
  fim DATE,
  revisao DATE,
  equipamentos TEXT,
  ex JSONB NOT NULL DEFAULT '[]'::JSONB,
  versao INTEGER DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.treinos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE CASCADE,
  rotina_id UUID REFERENCES public.rotinas(id) ON DELETE SET NULL,
  n TEXT NOT NULL,
  tipo TEXT DEFAULT 'musculacao' CHECK (tipo IN ('musculacao', 'corrida')),
  d DATE NOT NULL DEFAULT CURRENT_DATE,
  dur INTEGER DEFAULT 0,
  ini BIGINT,
  ult BIGINT,
  readiness JSONB,
  pse INTEGER,
  ex JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mensagens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE CASCADE,
  de TEXT NOT NULL CHECK (de IN ('aluno', 'treinador')),
  texto TEXT NOT NULL,
  lida BOOLEAN NOT NULL DEFAULT FALSE,
  data TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.avisos_coach (
  aluno_id UUID PRIMARY KEY REFERENCES public.perfis(id) ON DELETE CASCADE,
  texto TEXT NOT NULL,
  treinador_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
  data TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.treinos_ativos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE CASCADE,
  rotina_id UUID REFERENCES public.rotinas(id) ON DELETE SET NULL,
  ex JSONB NOT NULL DEFAULT '[]'::JSONB,
  ini BIGINT,
  ult BIGINT,
  dur INTEGER DEFAULT 0,
  readiness JSONB,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rotinas_aluno ON public.rotinas (aluno_id);
CREATE INDEX IF NOT EXISTS idx_treinos_aluno_data ON public.treinos (aluno_id, d DESC);
CREATE INDEX IF NOT EXISTS idx_mensagens_aluno_data ON public.mensagens (aluno_id, data DESC);

-- Perfis legados do app usam a mesma identidade UUID do Supabase Auth.
WITH contas AS (
  SELECT auth_user_id, email, display_name, role,
         COUNT(*) OVER (PARTITION BY lower(email)) AS emails_iguais
  FROM public.reis_accounts
  WHERE auth_user_id IS NOT NULL AND role IN ('trainer', 'student')
)
INSERT INTO public.perfis (id, email, nome, role)
SELECT auth_user_id,
       CASE WHEN email IS NULL OR emails_iguais > 1
         THEN auth_user_id::TEXT || '@placeholder.invalid'
         ELSE lower(email)
       END,
       COALESCE(NULLIF(display_name, ''), 'Usuário'),
       CASE role WHEN 'trainer' THEN 'treinador' ELSE 'aluno' END
FROM contas
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    nome = EXCLUDED.nome,
    role = EXCLUDED.role;

CREATE OR REPLACE FUNCTION public.reis_can_access_student(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.reis_accounts AS student
    WHERE student.auth_user_id = p_user_id
      AND student.active
      AND (
        student.auth_user_id = (SELECT auth.uid())
        OR EXISTS (
          SELECT 1
          FROM public.reis_accounts AS trainer
          WHERE trainer.id = student.trainer_id
            AND trainer.auth_user_id = (SELECT auth.uid())
            AND student.role = 'student'
            AND trainer.role = 'trainer'
            AND trainer.active
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.reis_can_access_student(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reis_can_access_student(UUID) TO authenticated;

ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rotinas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinos_ativos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensagens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avisos_coach ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.perfis;
DROP POLICY IF EXISTS "Coach can view all profiles" ON public.perfis;
DROP POLICY IF EXISTS "Users can view own treinos" ON public.treinos;
DROP POLICY IF EXISTS "Coach can view students treinos" ON public.treinos;
DROP POLICY IF EXISTS "Users can view own rotinas" ON public.rotinas;
DROP POLICY IF EXISTS "Coach can view students rotinas" ON public.rotinas;
DROP POLICY IF EXISTS "Users can view own messages" ON public.mensagens;
DROP POLICY IF EXISTS "Users can insert own messages" ON public.mensagens;
DROP POLICY IF EXISTS "Coach can view students messages" ON public.mensagens;
DROP POLICY IF EXISTS "Users can view own active workout" ON public.treinos_ativos;
DROP POLICY IF EXISTS "Coach can view students active workouts" ON public.treinos_ativos;
DROP POLICY IF EXISTS "Coach can view own alerts" ON public.avisos_coach;
DROP POLICY IF EXISTS "Student can view own alerts" ON public.avisos_coach;

CREATE POLICY "Accounts can view permitted profiles" ON public.perfis
  FOR SELECT TO authenticated
  USING ((SELECT public.reis_can_access_student(id)));

CREATE POLICY "Accounts can view permitted workouts" ON public.treinos
  FOR SELECT TO authenticated
  USING ((SELECT public.reis_can_access_student(aluno_id)));

CREATE POLICY "Accounts can view permitted routines" ON public.rotinas
  FOR SELECT TO authenticated
  USING ((SELECT public.reis_can_access_student(aluno_id)));

CREATE POLICY "Accounts can view permitted messages" ON public.mensagens
  FOR SELECT TO authenticated
  USING ((SELECT public.reis_can_access_student(aluno_id)));

CREATE POLICY "Students can insert own messages" ON public.mensagens
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = aluno_id AND de = 'aluno');

CREATE POLICY "Accounts can view permitted active workouts" ON public.treinos_ativos
  FOR SELECT TO authenticated
  USING ((SELECT public.reis_can_access_student(aluno_id)));

CREATE POLICY "Accounts can view permitted coach alerts" ON public.avisos_coach
  FOR SELECT TO authenticated
  USING ((SELECT public.reis_can_access_student(aluno_id)));

GRANT SELECT ON public.perfis, public.rotinas, public.treinos,
  public.treinos_ativos, public.mensagens, public.avisos_coach TO authenticated;
GRANT INSERT ON public.mensagens TO authenticated;
REVOKE ALL ON public.perfis, public.rotinas, public.treinos,
  public.treinos_ativos, public.mensagens, public.avisos_coach FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.treinos_ativos FROM anon, authenticated;

ALTER TABLE public.treinos_ativos
  ADD COLUMN IF NOT EXISTS trainer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS student_key TEXT,
  ADD COLUMN IF NOT EXISTS payload JSONB,
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_treinos_ativos_aluno_unique
  ON public.treinos_ativos (aluno_id);
CREATE INDEX IF NOT EXISTS idx_treinos_ativos_trainer_active
  ON public.treinos_ativos (trainer_id, updated_at DESC)
  WHERE active;

UPDATE public.treinos_ativos AS active_workout
SET trainer_id = trainer.auth_user_id,
    student_key = student.app_key,
    payload = COALESCE(active_workout.payload, jsonb_build_object(
      'ex', active_workout.ex,
      'ini', active_workout.ini,
      'ult', active_workout.ult,
      'dur', active_workout.dur,
      'readiness', active_workout.readiness
    ))
FROM public.reis_accounts AS student
LEFT JOIN public.reis_accounts AS trainer ON trainer.id = student.trainer_id
WHERE active_workout.aluno_id = student.auth_user_id
  AND student.role = 'student';

CREATE TABLE IF NOT EXISTS public.reis_realtime_events (
  student_auth_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trainer_auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  student_key TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('chat', 'routine')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (student_auth_id, event_type)
);
CREATE INDEX IF NOT EXISTS idx_reis_realtime_events_trainer
  ON public.reis_realtime_events (trainer_auth_id, event_type);

ALTER TABLE public.reis_realtime_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Participants can read realtime events" ON public.reis_realtime_events;
CREATE POLICY "Participants can read realtime events" ON public.reis_realtime_events
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = student_auth_id OR (SELECT auth.uid()) = trainer_auth_id);

REVOKE ALL ON public.reis_realtime_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.reis_realtime_events TO authenticated;

CREATE OR REPLACE FUNCTION public.reis_publish_realtime_event(
  p_student_key TEXT,
  p_event_type TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  student_auth_id UUID;
  trainer_auth_id UUID;
BEGIN
  IF p_event_type NOT IN ('chat', 'routine') THEN
    RAISE EXCEPTION 'Invalid Realtime event type.';
  END IF;

  SELECT student.auth_user_id, trainer.auth_user_id
    INTO student_auth_id, trainer_auth_id
  FROM public.reis_accounts AS student
  LEFT JOIN public.reis_accounts AS trainer ON trainer.id = student.trainer_id
  WHERE student.app_key = p_student_key
    AND student.role = 'student'
    AND student.active;

  IF student_auth_id IS NULL THEN
    RETURN;
  END IF;

  IF auth.uid() IS NOT NULL
     AND auth.uid() IS DISTINCT FROM student_auth_id
     AND auth.uid() IS DISTINCT FROM trainer_auth_id THEN
    RETURN;
  END IF;

  INSERT INTO public.reis_realtime_events
    (student_auth_id, trainer_auth_id, student_key, event_type, updated_at)
  VALUES
    (student_auth_id, trainer_auth_id, p_student_key, p_event_type, NOW())
  ON CONFLICT (student_auth_id, event_type) DO UPDATE
    SET trainer_auth_id = EXCLUDED.trainer_auth_id,
        student_key = EXCLUDED.student_key,
        updated_at = EXCLUDED.updated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.reis_publish_realtime_event(TEXT, TEXT) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reis_emit_state_realtime_events()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  changed_section RECORD;
  old_section JSONB;
  new_section JSONB;
  student_key TEXT;
BEGIN
  IF OLD.payload IS NOT DISTINCT FROM NEW.payload THEN
    RETURN NEW;
  END IF;

  FOR changed_section IN
    SELECT * FROM (VALUES
      ('mensagens', 'chat'),
      ('avisosCoach', 'chat'),
      ('rotinas', 'routine')
    ) AS sections(section_name, event_type)
  LOOP
    old_section := CASE
      WHEN jsonb_typeof(OLD.payload -> changed_section.section_name) = 'object'
        THEN OLD.payload -> changed_section.section_name
      ELSE '{}'::JSONB
    END;
    new_section := CASE
      WHEN jsonb_typeof(NEW.payload -> changed_section.section_name) = 'object'
        THEN NEW.payload -> changed_section.section_name
      ELSE '{}'::JSONB
    END;

    FOR student_key IN
      SELECT key FROM jsonb_object_keys(old_section) AS old_keys(key)
      UNION
      SELECT key FROM jsonb_object_keys(new_section) AS new_keys(key)
    LOOP
      IF (old_section -> student_key) IS DISTINCT FROM (new_section -> student_key) THEN
        PERFORM public.reis_publish_realtime_event(student_key, changed_section.event_type);
      END IF;
    END LOOP;
  END LOOP;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.reis_emit_state_realtime_events() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS reis_state_realtime_events ON public.reis_state;
CREATE TRIGGER reis_state_realtime_events
  AFTER UPDATE OF payload ON public.reis_state
  FOR EACH ROW
  WHEN (OLD.payload IS DISTINCT FROM NEW.payload)
  EXECUTE FUNCTION public.reis_emit_state_realtime_events();

CREATE OR REPLACE FUNCTION public.reis_save_active_workout(p_payload JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  student public.reis_accounts%ROWTYPE;
  trainer_auth_id UUID;
  email_profile TEXT;
BEGIN
  SELECT * INTO student
  FROM public.reis_accounts
  WHERE auth_user_id = (SELECT auth.uid())
    AND active
    AND role = 'student';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only an active student account can save a live workout.';
  END IF;

  SELECT auth_user_id INTO trainer_auth_id
  FROM public.reis_accounts
  WHERE id = student.trainer_id
    AND role = 'trainer'
    AND active;

  IF p_payload IS NULL THEN
    UPDATE public.treinos_ativos
    SET active = FALSE, payload = NULL, updated_at = NOW()
    WHERE aluno_id = student.auth_user_id;
    RETURN TRUE;
  END IF;

  IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Workout payload must be a JSON object.';
  END IF;

  email_profile := NULLIF(lower(trim(student.email)), '');
  IF email_profile IS NULL OR EXISTS (
    SELECT 1 FROM public.perfis AS profile
    WHERE lower(profile.email) = email_profile
      AND profile.id <> student.auth_user_id
  ) THEN
    email_profile := student.auth_user_id::TEXT || '@placeholder.invalid';
  END IF;

  INSERT INTO public.perfis (id, email, nome, role)
  VALUES (
    student.auth_user_id,
    email_profile,
    COALESCE(NULLIF(student.display_name, ''), 'Aluno'),
    'aluno'
  )
  ON CONFLICT (id) DO UPDATE
    SET nome = EXCLUDED.nome,
        role = EXCLUDED.role;

  INSERT INTO public.treinos_ativos
    (aluno_id, trainer_id, student_key, payload, ex, ini, ult, dur, readiness, active, updated_at)
  VALUES
    (
      student.auth_user_id,
      trainer_auth_id,
      student.app_key,
      p_payload,
      CASE WHEN jsonb_typeof(p_payload -> 'ex') = 'array' THEN p_payload -> 'ex' ELSE '[]'::JSONB END,
      CASE WHEN COALESCE(p_payload ->> 'ini', '') ~ '^-?[0-9]+$' THEN (p_payload ->> 'ini')::BIGINT END,
      CASE WHEN COALESCE(p_payload ->> 'ult', '') ~ '^-?[0-9]+$' THEN (p_payload ->> 'ult')::BIGINT END,
      CASE WHEN COALESCE(p_payload ->> 'dur', '') ~ '^[0-9]+$' THEN (p_payload ->> 'dur')::INTEGER ELSE 0 END,
      p_payload -> 'readiness',
      TRUE,
      NOW()
    )
  ON CONFLICT (aluno_id) DO UPDATE
    SET trainer_id = EXCLUDED.trainer_id,
        student_key = EXCLUDED.student_key,
        payload = EXCLUDED.payload,
        ex = EXCLUDED.ex,
        ini = EXCLUDED.ini,
        ult = EXCLUDED.ult,
        dur = EXCLUDED.dur,
        readiness = EXCLUDED.readiness,
        active = TRUE,
        updated_at = EXCLUDED.updated_at;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.reis_save_active_workout(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reis_save_active_workout(JSONB) TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'reis_realtime_events'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.reis_realtime_events;
  END IF;
END
$$;
