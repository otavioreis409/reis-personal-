create or replace function public.reis_bootstrap_trainer(p_payload jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare trainer public.reis_accounts%rowtype;
begin
  select * into trainer from public.reis_accounts where auth_user_id=(select auth.uid()) and active and role='trainer';
  if not found then raise exception 'Only the trainer can restore the full app data.'; end if;
  if jsonb_typeof(p_payload)<>'object' then raise exception 'App data must be an object.'; end if;
  update public.reis_state set payload=p_payload,updated_at=now() where id=true;
  update public.reis_accounts a set profile_data=coalesce(p_payload->'perfis'->a.app_key,a.profile_data),
    display_name=coalesce(nullif(p_payload->'perfis'->a.app_key->>'n',''),a.display_name),
    email=coalesce(nullif(lower(p_payload->'perfis'->a.app_key->>'email'),''),a.email)
  where a.role='student' and a.trainer_id=trainer.id;
  return true;
end;
$$;
revoke all on function public.reis_bootstrap_trainer(jsonb) from public,anon;
grant execute on function public.reis_bootstrap_trainer(jsonb) to authenticated;
