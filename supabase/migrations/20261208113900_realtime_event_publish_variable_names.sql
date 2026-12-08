-- Evita conflito entre variáveis PL/pgSQL e colunas no ON CONFLICT.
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
  v_student_auth_id UUID;
  v_trainer_auth_id UUID;
BEGIN
  IF p_event_type NOT IN ('chat', 'routine') THEN
    RAISE EXCEPTION 'Invalid Realtime event type.';
  END IF;

  SELECT student.auth_user_id, trainer.auth_user_id
    INTO v_student_auth_id, v_trainer_auth_id
  FROM public.reis_accounts AS student
  LEFT JOIN public.reis_accounts AS trainer ON trainer.id = student.trainer_id
  WHERE student.app_key = p_student_key
    AND student.role = 'student'
    AND student.active;

  IF v_student_auth_id IS NULL THEN
    RETURN;
  END IF;

  IF auth.uid() IS NOT NULL
     AND auth.uid() IS DISTINCT FROM v_student_auth_id
     AND auth.uid() IS DISTINCT FROM v_trainer_auth_id THEN
    RETURN;
  END IF;

  INSERT INTO public.reis_realtime_events
    (student_auth_id, trainer_auth_id, student_key, event_type, updated_at)
  VALUES
    (v_student_auth_id, v_trainer_auth_id, p_student_key, p_event_type, NOW())
  ON CONFLICT (student_auth_id, event_type) DO UPDATE
    SET trainer_auth_id = EXCLUDED.trainer_auth_id,
        student_key = EXCLUDED.student_key,
        updated_at = EXCLUDED.updated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.reis_publish_realtime_event(TEXT, TEXT)
  FROM PUBLIC, anon, authenticated;
