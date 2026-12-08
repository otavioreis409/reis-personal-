-- Helper de autorização fica em schema interno, fora da API pública do Supabase.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.reis_can_access_student(p_user_id UUID)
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

REVOKE ALL ON FUNCTION private.reis_can_access_student(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.reis_can_access_student(UUID) TO authenticated;

DROP POLICY IF EXISTS "Accounts can view permitted profiles" ON public.perfis;
CREATE POLICY "Accounts can view permitted profiles" ON public.perfis
  FOR SELECT TO authenticated
  USING ((SELECT private.reis_can_access_student(id)));

DROP POLICY IF EXISTS "Accounts can view permitted workouts" ON public.treinos;
CREATE POLICY "Accounts can view permitted workouts" ON public.treinos
  FOR SELECT TO authenticated
  USING ((SELECT private.reis_can_access_student(aluno_id)));

DROP POLICY IF EXISTS "Accounts can view permitted routines" ON public.rotinas;
CREATE POLICY "Accounts can view permitted routines" ON public.rotinas
  FOR SELECT TO authenticated
  USING ((SELECT private.reis_can_access_student(aluno_id)));

DROP POLICY IF EXISTS "Accounts can view permitted messages" ON public.mensagens;
CREATE POLICY "Accounts can view permitted messages" ON public.mensagens
  FOR SELECT TO authenticated
  USING ((SELECT private.reis_can_access_student(aluno_id)));

DROP POLICY IF EXISTS "Accounts can view permitted active workouts" ON public.treinos_ativos;
CREATE POLICY "Accounts can view permitted active workouts" ON public.treinos_ativos
  FOR SELECT TO authenticated
  USING ((SELECT private.reis_can_access_student(aluno_id)));

DROP POLICY IF EXISTS "Accounts can view permitted coach alerts" ON public.avisos_coach;
CREATE POLICY "Accounts can view permitted coach alerts" ON public.avisos_coach
  FOR SELECT TO authenticated
  USING ((SELECT private.reis_can_access_student(aluno_id)));

REVOKE ALL ON FUNCTION public.reis_can_access_student(UUID) FROM PUBLIC, anon, authenticated;
DROP FUNCTION public.reis_can_access_student(UUID);
