create or replace function public.reis_send_chat_message(p_student_key text,p_text text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare sender public.reis_accounts%rowtype; recipient public.reis_accounts%rowtype; stamp bigint;
begin
  select * into sender from public.reis_accounts where auth_user_id=(select auth.uid()) and active;
  if not found then raise exception 'Account is not linked to Reis Personal.'; end if;
  select * into recipient from public.reis_accounts where app_key=p_student_key and role='student' and active;
  if not found then raise exception 'Student was not found.'; end if;
  if sender.role='student' and sender.id<>recipient.id then raise exception 'Students can only message their own trainer.'; end if;
  if sender.role='trainer' and recipient.trainer_id<>sender.id then raise exception 'This student does not belong to this trainer.'; end if;
  if nullif(trim(p_text),'') is null or char_length(p_text)>4000 then raise exception 'Message is empty or too long.'; end if;
  stamp:=(extract(epoch from clock_timestamp())*1000)::bigint;
  update public.reis_state set payload=jsonb_set(payload,array['mensagens',p_student_key],
    coalesce(payload->'mensagens'->p_student_key,'[]'::jsonb)||
    jsonb_build_array(jsonb_build_object('de',case when sender.role='trainer' then 'coach' else 'aluno' end,
      'texto',trim(p_text),'data',stamp)),true),updated_at=now() where id=true;
  if sender.role='student' then
    update public.reis_state set payload=jsonb_set(payload,array['avisosCoach',p_student_key],
      jsonb_build_object('texto',trim(p_text),'data',stamp,'lido',false),true),updated_at=now() where id=true;
  else
    update public.reis_state set payload=payload #- array['avisosCoach',p_student_key],updated_at=now() where id=true;
  end if;
  return true;
end;
$$;

revoke all on function public.reis_get_current_profile() from public,anon;
revoke all on function public.reis_get_app_data() from public,anon;
revoke all on function public.reis_save_app_data(jsonb) from public,anon;
revoke all on function public.reis_save_app_section(text,text,jsonb) from public,anon;
revoke all on function public.reis_delete_app_section(text,text) from public,anon;
revoke all on function public.reis_create_student(text,jsonb) from public,anon;
revoke all on function public.reis_delete_student(text) from public,anon;
revoke all on function public.reis_send_chat_message(text,text) from public,anon;
grant execute on function public.reis_get_current_profile() to authenticated;
grant execute on function public.reis_get_app_data() to authenticated;
grant execute on function public.reis_save_app_data(jsonb) to authenticated;
grant execute on function public.reis_save_app_section(text,text,jsonb) to authenticated;
grant execute on function public.reis_delete_app_section(text,text) to authenticated;
grant execute on function public.reis_create_student(text,jsonb) to authenticated;
grant execute on function public.reis_delete_student(text) to authenticated;
grant execute on function public.reis_send_chat_message(text,text) to authenticated;
