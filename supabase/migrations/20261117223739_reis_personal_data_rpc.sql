create or replace function public.reis_save_app_data(p_payload jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare trainer public.reis_accounts%rowtype;
begin
  select * into trainer from public.reis_accounts where auth_user_id=(select auth.uid()) and active and role='trainer';
  if not found then raise exception 'Only the trainer can restore the full app data.'; end if;
  if jsonb_typeof(p_payload)<>'object' then raise exception 'App data must be an object.'; end if;
  update public.reis_state set payload=p_payload,updated_at=now() where id=true;
  update public.reis_accounts a set
    profile_data=coalesce(p_payload->'perfis'->a.app_key,a.profile_data),
    display_name=coalesce(nullif(p_payload->'perfis'->a.app_key->>'n',''),a.display_name),
    email=coalesce(nullif(lower(p_payload->'perfis'->a.app_key->>'email'),''),a.email)
  where a.role='student' and a.trainer_id=trainer.id;
  return true;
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

create or replace function public.reis_delete_app_section(p_section text,p_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare a public.reis_accounts%rowtype; group_data jsonb;
begin
  select * into a from public.reis_accounts where auth_user_id=(select auth.uid()) and active;
  if not found then raise exception 'Account is not linked to Reis Personal.'; end if;
  if a.role='trainer' then
    update public.reis_state set payload=payload #- array[p_section,p_key],updated_at=now() where id=true;
  elsif p_section='convites' and exists (
    select 1 from public.reis_state where id=true and payload->'convites'->p_key->>'para'=a.app_key
  ) then
    update public.reis_state set payload=payload #- array[p_section,p_key],updated_at=now() where id=true;
  elsif p_section='grupos' then
    select payload->'grupos'->p_key into group_data from public.reis_state where id=true;
    if group_data is null or jsonb_array_length(coalesce(group_data->'membros','[]'::jsonb))<>1
      or not (coalesce(group_data->'membros','[]'::jsonb) ? a.app_key) then
      raise exception 'This account cannot leave that group.';
    end if;
    update public.reis_state set payload=jsonb_set(payload,'{grupos}',
      coalesce(payload->'grupos','{}'::jsonb)-p_key,true),
      updated_at=now() where id=true;
  else raise exception 'Only the trainer can remove this app record.'; end if;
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

create or replace function public.reis_delete_student(p_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare trainer public.reis_accounts%rowtype; section_name text; g record; members jsonb; groups_data jsonb; invites_data jsonb;
begin
  select * into trainer from public.reis_accounts where auth_user_id=(select auth.uid()) and active and role='trainer';
  if not found then raise exception 'Only the trainer can remove students.'; end if;
  update public.reis_accounts set active=false where app_key=p_key and role='student' and trainer_id=trainer.id;
  if not found then raise exception 'Student was not found.'; end if;
  for section_name in select unnest(array[
    'perfis','treinos','rotinas','coment','checks','anamnese','anamneseHabilitada','corrida',
    'habitos','cooper','cooperHabilitada','financeiro','avisosCoach','mensagens','rankingHabilitado'
  ]) loop
    update public.reis_state set payload=jsonb_set(payload,array[section_name],
      coalesce(payload->section_name,'{}'::jsonb)-p_key,true),updated_at=now() where id=true;
  end loop;
  select coalesce(payload->'grupos','{}'::jsonb) into groups_data from public.reis_state where id=true;
  for g in select key,value from jsonb_each(groups_data) loop
    members:=coalesce(g.value->'membros','[]'::jsonb)-p_key;
    if jsonb_array_length(members)=0 then
      groups_data:=groups_data-g.key;
    else
      groups_data:=jsonb_set(groups_data,array[g.key],
        jsonb_set(jsonb_set(g.value,'{membros}',members,true),
          '{criador}',to_jsonb(case when g.value->>'criador'=p_key then members->>0 else g.value->>'criador' end),true),true);
    end if;
  end loop;
  select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into invites_data
    from jsonb_each(coalesce((select payload->'convites' from public.reis_state where id=true),'{}'::jsonb))
    where value->>'para' is distinct from p_key and value->>'de' is distinct from p_key;
  update public.reis_state set payload=jsonb_set(jsonb_set(payload,'{grupos}',groups_data,true),
    '{convites}',invites_data,true),updated_at=now() where id=true;
  return true;
end;
$$;

