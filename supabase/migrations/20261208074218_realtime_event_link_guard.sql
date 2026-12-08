-- Revalida a relação atual para impedir que contas desativadas ou ex-treinadores
-- continuem lendo eventos antigos ainda armazenados na tabela.
DROP POLICY IF EXISTS "Participants can read realtime events" ON public.reis_realtime_events;
CREATE POLICY "Participants can read realtime events" ON public.reis_realtime_events
  FOR SELECT TO authenticated
  USING (
    (SELECT private.reis_can_access_student(student_auth_id))
    AND ((SELECT auth.uid()) = student_auth_id OR (SELECT auth.uid()) = trainer_auth_id)
  );
