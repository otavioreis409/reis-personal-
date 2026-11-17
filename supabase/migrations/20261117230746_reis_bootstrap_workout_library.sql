create or replace function public.reis_bootstrap_library(p_templates jsonb,p_rotinas jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare trainer public.reis_accounts%rowtype; current_data jsonb;
begin
  select * into trainer from public.reis_accounts where auth_user_id=(select auth.uid()) and active and role='trainer';
  if not found then raise exception 'Only the linked trainer can load workout library data.'; end if;
  if jsonb_typeof(p_templates)<>'object' or jsonb_typeof(p_rotinas)<>'object' then raise exception 'Workout library payload must contain objects.'; end if;
  select payload into current_data from public.reis_state where id=true;
  if coalesce(current_data->'templates','{}'::jsonb)<>'{}'::jsonb or coalesce(current_data->'rotinas','{}'::jsonb)<>'{}'::jsonb then
    raise exception 'Workout library is already initialized.';
  end if;
  update public.reis_state set payload=jsonb_set(jsonb_set(payload,'{templates}',p_templates,true),'{rotinas}',p_rotinas,true),updated_at=now() where id=true;
  return true;
end;
$$;
revoke all on function public.reis_bootstrap_library(jsonb,jsonb) from public,anon;
grant execute on function public.reis_bootstrap_library(jsonb,jsonb) to authenticated;
