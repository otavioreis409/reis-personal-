create or replace function public.reis_signup_allowed(p_email text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare normalized_email text := lower(trim(coalesce(p_email,''))); configured_email text;
begin
  select lower(trim(coalesce(bootstrap_email,''))) into configured_email from public.reis_settings where id=true;
  if normalized_email<>'' and normalized_email=configured_email then return true; end if;
  return exists(select 1 from public.reis_accounts where role='student' and active and auth_user_id is null and lower(email)=normalized_email);
end;
$$;
revoke all on function public.reis_signup_allowed(text) from public,anon,authenticated;

