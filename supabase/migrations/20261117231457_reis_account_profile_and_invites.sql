create or replace function public.reis_link_auth_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text := lower(trim(coalesce(new.email, '')));
  configured_email text;
  pending_id uuid;
begin
  if normalized_email = '' then raise exception 'An email address is required.'; end if;
  if not public.reis_signup_allowed(normalized_email) then raise exception 'This email has not been invited to Reis Personal.'; end if;
  if not public.reis_signup_allowed(normalized_email) then raise exception 'This email has not been invited to Reis Personal.'; end if;
  select lower(trim(coalesce(s.bootstrap_email, ''))) into configured_email
    from public.reis_settings s where s.id = true;

  if configured_email <> '' and normalized_email = configured_email
     and not exists (select 1 from public.reis_accounts a where a.role = 'trainer' and a.active) then
    insert into public.reis_accounts (auth_user_id, app_key, role, email, display_name, profile_data)
    values (new.id, 'coach', 'trainer', normalized_email,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(normalized_email, '@', 1)), '{}'::jsonb);
    update public.reis_settings set bootstrap_email = null, updated_at = now() where id = true;
    return new;
  end if;

  select a.id into pending_id from public.reis_accounts a
    where a.role = 'student' and a.active and a.auth_user_id is null and lower(a.email) = normalized_email
    limit 1;
  if pending_id is not null then
    update public.reis_accounts set auth_user_id = new.id where id = pending_id;
    return new;
  end if;
  raise exception 'This email has not been invited to Reis Personal.';
end;
$$;
create or replace function public.reis_get_current_profile()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare a public.reis_accounts%rowtype; raw jsonb;
begin
  select * into a from public.reis_accounts where auth_user_id = (select auth.uid()) and active;
  if not found then raise exception 'Account is not linked to Reis Personal.'; end if;
if a.role='trainer' then return jsonb_build_object('app_key',a.app_key,'role',a.role,'email',a.email,'name',a.display_name); end if;
select payload into raw from public.reis_state where id=true;
return jsonb_build_object('app_key',a.app_key,'role',a.role,'email',a.email,'name',a.display_name,
  'profile',coalesce(raw->'perfis'->a.app_key,a.profile_data));
end;
$$;
create or replace function public.reis_get_app_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.reis_accounts%rowtype;
  raw jsonb;
  result jsonb := '{}'::jsonb;
  section_name text;
  item record;
  member_keys text[];
  profiles_map jsonb := '{}'::jsonb;
  group_map jsonb := '{}'::jsonb;
  invite_map jsonb := '{}'::jsonb;
begin
  select * into a from public.reis_accounts where auth_user_id = (select auth.uid()) and active;
  if not found then raise exception 'Account is not linked to Reis Personal.'; end if;
  select payload into raw from public.reis_state where id = true;
  if a.role = 'trainer' then return coalesce(raw,'{}'::jsonb); end if;

  member_keys := array[a.app_key];
  for item in select key,value from jsonb_each(coalesce(raw->'grupos','{}'::jsonb))
    where coalesce(value->'membros','[]'::jsonb) ? a.app_key
      or exists(select 1 from jsonb_each(coalesce(raw->'convites','{}'::jsonb)) c
        where c.value->>'grupoId'=key and c.value->>'para'=a.app_key and c.value->>'status'='pendente')
  loop
    group_map := group_map || jsonb_build_object(item.key,item.value);
    if coalesce(item.value->'membros','[]'::jsonb) ? a.app_key then
      member_keys := array(
        select distinct unnest(member_keys || array(
          select jsonb_array_elements_text(coalesce(item.value->'membros','[]'::jsonb))
        ))
      );
    end if;
  end loop;

  foreach section_name in array array[
    'treinos','coment','checks','anamnese','anamneseHabilitada',
    'corrida','habitos','cooper','cooperHabilitada','avisosCoach','mensagens','rankingHabilitado'
  ] loop
    for item in select unnest(case when section_name='treinos' then member_keys else array[a.app_key] end) as app_key loop
      if coalesce(raw->section_name,'{}'::jsonb) ? item.app_key then
        result := jsonb_set(result,array[section_name,item.app_key],raw->section_name->item.app_key,true);
      end if;
    end loop;
  end loop;

  -- A student can see their own profile and classmates' names, never contact or billing fields.
  for item in select app_key,display_name,profile_data from public.reis_accounts
    where active and role='student' and trainer_id=a.trainer_id and app_key=any(member_keys)
  loop
    if item.app_key=a.app_key then
      profiles_map := profiles_map || jsonb_build_object(item.app_key,coalesce(raw->'perfis'->item.app_key,item.profile_data));
    else
      profiles_map := profiles_map || jsonb_build_object(item.app_key,jsonb_build_object('n',item.display_name));
    end if;
  end loop;
  result := jsonb_set(result,'{perfis}',profiles_map,true);
  result := jsonb_set(result,'{grupos}',group_map,true);
  result := jsonb_set(result,'{biblioteca}',coalesce(raw->'biblioteca','{}'::jsonb),true);

  for item in select key,value from jsonb_each(coalesce(raw->'convites','{}'::jsonb))
    where value->>'para'=a.app_key or value->>'de'=a.app_key
  loop
    invite_map := invite_map || jsonb_build_object(item.key,item.value);
  end loop;
  result := jsonb_set(result,'{convites}',invite_map,true);
  return result;
end;
$$;
create or replace function public.reis_save_app_section(p_section text,p_key text,p_payload jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare a public.reis_accounts%rowtype; existing_group jsonb; invite jsonb; member_count integer; expected_owner text;
begin
  select * into a from public.reis_accounts where auth_user_id=(select auth.uid()) and active;
  if not found then raise exception 'Account is not linked to Reis Personal.'; end if;
  if nullif(p_key,'') is null or p_section not in (
    'perfis','treinos','rotinas','coment','checks','anamnese','anamneseHabilitada','corrida',
    'habitos','cooper','cooperHabilitada','templates','financeiro','avisosCoach','biblioteca',
    'mensagens','rankingHabilitado','grupos','convites'
  ) then raise exception 'Invalid app data key.'; end if;

  if a.role='student' and p_section in ('templates','biblioteca','perfis','financeiro','avisosCoach','mensagens','rankingHabilitado','coment','checks','cooperHabilitado','grupos','convites') then
    raise exception 'Students cannot access trainer-managed app records.';
  end if;

  if a.role='student' then
    if p_section in ('treinos','rotinas','anamnese','anamneseHabilitada','corrida','habitos','cooper')
       and p_key=a.app_key then
      null;
    elsif p_section='grupos' then
      select payload->'grupos'->p_key into existing_group from public.reis_state where id=true;
      if existing_group is null then
        if p_payload is null or p_payload->>'criador'<>a.app_key
          or coalesce(p_payload->'membros','[]'::jsonb)<>jsonb_build_array(a.app_key)
          or coalesce((select (payload->'rankingHabilitado'->>a.app_key)::boolean from public.reis_state where id=true),false)=false
        then raise exception 'Invalid new group.'; end if;
      else
        member_count:=jsonb_array_length(coalesce(existing_group->'membros','[]'::jsonb));
        if (not (coalesce(existing_group->'membros','[]'::jsonb) ? a.app_key)
          and not exists(select 1 from public.reis_state s, jsonb_each(coalesce(s.payload->'convites','{}'::jsonb)) c
            where s.id=true and c.value->>'grupoId'=p_key and c.value->>'para'=a.app_key and c.value->>'status'='pendente'))
          or p_payload is null
          or (p_payload-'membros'-'criador') is distinct from (existing_group-'membros'-'criador') then
          raise exception 'This account cannot change that group.';
        end if;
        if coalesce(p_payload->'membros','[]'::jsonb)=(coalesce(existing_group->'membros','[]'::jsonb)||jsonb_build_array(a.app_key)) then
          if member_count>=10 then raise exception 'Group is full.'; end if;
          if p_payload->>'criador' is distinct from existing_group->>'criador' then raise exception 'Invalid group owner.'; end if;
          if not exists(select 1 from public.reis_state s, jsonb_each(coalesce(s.payload->'convites','{}'::jsonb)) c
            where s.id=true and c.value->>'grupoId'=p_key and c.value->>'para'=a.app_key and c.value->>'status'='pendente')
            then raise exception 'This account has no pending invitation for that group.'; end if;
        elsif coalesce(p_payload->'membros','[]'::jsonb)=coalesce(existing_group->'membros','[]'::jsonb)-a.app_key then
        if existing_group->>'criador'=a.app_key then expected_owner:=p_payload->'membros'->>0;
        else expected_owner:=existing_group->>'criador'; end if;
        if p_payload->>'criador' is distinct from expected_owner then raise exception 'Invalid group ownership change.'; end if;
        elsif coalesce(p_payload->'membros','[]'::jsonb) is distinct from coalesce(existing_group->'membros','[]'::jsonb)
          or p_payload->>'criador' is distinct from existing_group->>'criador' then
          raise exception 'Invalid group membership change.';
        end if;
      end if;
    elsif p_section='convites' then
      select payload->'convites'->p_key into invite from public.reis_state where id=true;
      if p_payload is not null and p_payload->>'de'=a.app_key then
        if not exists (select 1 from public.reis_state s where s.id=true
          and s.payload->'grupos'->(p_payload->>'grupoId')->>'criador'=a.app_key
          and not (coalesce(s.payload->'grupos'->(p_payload->>'grupoId')->'membros','[]'::jsonb) ? (p_payload->>'para')))
          or not exists(select 1 from public.reis_accounts target where target.app_key=p_payload->>'para'
            and target.role='student' and target.active and target.trainer_id=a.trainer_id)
        then raise exception 'Only a group owner may invite an eligible student.'; end if;
      elsif invite is null or invite->>'para'<>a.app_key then
        raise exception 'This account cannot change that invitation.'; end if;
    else
      raise exception 'Students may only update their own permitted records.'; end if;
  end if;

  update public.reis_state set
    payload=case when p_payload is null then payload #- array[p_section,p_key]
      else jsonb_set(payload,array[p_section,p_key],p_payload,true) end,
    updated_at=now() where id=true;

  if a.role='trainer' and p_section='perfis' and p_payload is not null then
    update public.reis_accounts set profile_data=p_payload,
      display_name=coalesce(nullif(p_payload->>'n',''),display_name),
      email=coalesce(nullif(lower(p_payload->>'email'),''),email)
    where app_key=p_key and role='student' and trainer_id=a.id;
  end if;
  return true;
end;
$$;
create or replace function public.reis_create_student(p_key text,p_profile jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare trainer public.reis_accounts%rowtype;
begin
  select * into trainer from public.reis_accounts where auth_user_id=(select auth.uid()) and active and role='trainer';
  if not found then raise exception 'Only the trainer can add students.'; end if;
  if nullif(trim(p_key),'') is null or nullif(lower(trim(p_profile->>'email')),'') is null
    or nullif(trim(p_profile->>'n'),'') is null then raise exception 'Name and email are required.'; end if;
  if lower(trim(p_profile->>'email')) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid student email.'; end if;
  p_profile:=p_profile-'senha'-'password';
  insert into public.reis_accounts(trainer_id,app_key,role,email,display_name,profile_data)
  values(trainer.id,p_key,'student',lower(trim(p_profile->>'email')),trim(p_profile->>'n'),p_profile);
  update public.reis_state set payload=jsonb_set(
    jsonb_set(payload,array['perfis',p_key],p_profile,true),
    array['anamneseHabilitada',p_key],'true'::jsonb,true),updated_at=now() where id=true;
  return true;
end;
$$;
create or replace function public.reis_get_students()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare trainer public.reis_accounts%rowtype; result jsonb:='{}'::jsonb;
begin
  select * into trainer from public.reis_accounts where auth_user_id=(select auth.uid()) and active and role='trainer';
  if not found then raise exception 'Only the trainer can list students.'; end if;
  select coalesce(jsonb_object_agg(a.app_key,a.profile_data || jsonb_build_object('n',a.display_name,'email',a.email)),'{}'::jsonb)
  into result from public.reis_accounts a where a.role='student' and a.active and a.trainer_id=trainer.id;
  return result;
end;
$$;
revoke all on function public.reis_get_students() from public,anon;
grant execute on function public.reis_get_students() to authenticated;
