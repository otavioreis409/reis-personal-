create or replace function public.reis_save_app_section(p_section text,p_key text,p_payload jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare a public.reis_accounts%rowtype; existing_group jsonb; invite jsonb; member_count integer; expected_owner text; target public.reis_accounts%rowtype;
begin
  select * into a from public.reis_accounts where auth_user_id=(select auth.uid()) and active;
  if not found then raise exception 'Account is not linked to Reis Personal.'; end if;
  if nullif(p_key,'') is null or p_section not in (
    'perfis','treinos','rotinas','coment','checks','anamnese','anamneseHabilitada','corrida',
    'habitos','cooper','cooperHabilitado','templates','financeiro','avisosCoach','biblioteca',
    'mensagens','rankingHabilitado','grupos','convites'
  ) then raise exception 'Invalid app data key.'; end if;

  if a.role='student' and p_section in ('templates','biblioteca','perfis','financeiro','avisosCoach','mensagens','rankingHabilitado','coment','checks','cooperHabilitado') then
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
          if p_payload->>'criador' is distinct from expected_owner then raise exception 'Invalid group owner.'; end if;
        elsif coalesce(p_payload->'membros','[]'::jsonb) is distinct from coalesce(existing_group->'membros','[]'::jsonb)
          or p_payload->>'criador' is distinct from existing_group->>'criador' then
          raise exception 'Invalid group ownership change.';
        end if;
      end if;
    elsif p_section='convites' then
      select payload->'convites'->p_key into invite from public.reis_state where id=true;
      if p_payload is not null and p_payload->>'de'=a.app_key then
        select payload->'grupos'->(p_payload->>'grupoId') into existing_group from public.reis_state where id=true;
        if existing_group is null or existing_group->>'criador'<>a.app_key
          or coalesce(existing_group->'membros','[]'::jsonb) ? (p_payload->>'para')
          or jsonb_array_length(coalesce(existing_group->'membros','[]'::jsonb))>=10
          or p_payload->>'id' is distinct from p_key
          or nullif(p_payload->>'grupoId','') is null
          or nullif(p_payload->>'para','') is null
          or p_payload->>'para'=a.app_key
          or p_payload->>'status'<>'pendente'
        then raise exception 'Only a group owner may send a valid invitation.'; end if;
        select * into target from public.reis_accounts where app_key=p_payload->>'para' and role='student' and active;
        if not found or target.trainer_id is distinct from a.trainer_id then
          raise exception 'The invited student must have an active account with the same trainer.';
        end if;
        if exists(select 1 from public.reis_state s, jsonb_each(coalesce(s.payload->'convites','{}'::jsonb)) c
          where s.id=true and c.value->>'grupoId'=p_payload->>'grupoId'
            and c.value->>'para'=p_payload->>'para' and c.value->>'status'='pendente')
        then raise exception 'An invitation is already pending for this student.'; end if;
      elsif invite is null or invite->>'para'<>a.app_key then
        raise exception 'This account cannot change that invitation.';
      end if;
    else
      raise exception 'Students may only update their own permitted records.';
    end if;
  end if;

  update public.reis_state set
    payload=case when p_payload is null then payload #- array[p_section,p_key]
      else jsonb_set(
        coalesce(payload,'{}'::jsonb),
        array[p_section],
        jsonb_set(coalesce(payload->p_section,'{}'::jsonb),array[p_key],p_payload,true),
        true
      ) end,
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

revoke all on function public.reis_save_app_section(text,text,jsonb) from public,anon;
grant execute on function public.reis_save_app_section(text,text,jsonb) to authenticated;
