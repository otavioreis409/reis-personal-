-- Normalize the Cooper permission key and keep compatibility with old payloads.
-- When both keys exist, the app's canonical key takes precedence.
update public.reis_state
set payload = (payload - 'cooperHabilitada') || jsonb_build_object(
  'cooperHabilitado',
  (case when jsonb_typeof(payload->'cooperHabilitada') = 'object' then payload->'cooperHabilitada' else '{}'::jsonb end)
  || (case when jsonb_typeof(payload->'cooperHabilitado') = 'object' then payload->'cooperHabilitado' else '{}'::jsonb end)
), updated_at = now()
where id = true and payload ? 'cooperHabilitada';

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
  section_data jsonb;
  item record;
  member_keys text[];
  profiles_map jsonb := '{}'::jsonb;
  ranking_map jsonb := '{}'::jsonb;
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
    'treinos','rotinas','coment','checks','anamnese','anamneseHabilitada',
    'corrida','habitos','cooper','cooperHabilitado','avisosCoach','mensagens','rankingHabilitado'
  ] loop
    section_data := case when section_name='cooperHabilitado' then
      (case when jsonb_typeof(raw->'cooperHabilitada')='object' then raw->'cooperHabilitada' else '{}'::jsonb end)
      || (case when jsonb_typeof(raw->'cooperHabilitado')='object' then raw->'cooperHabilitado' else '{}'::jsonb end)
      else coalesce(raw->section_name,'{}'::jsonb) end;
    for item in select unnest(case when section_name='treinos' then member_keys else array[a.app_key] end) as app_key loop
      if section_data ? item.app_key then
        result := jsonb_set(
          result,
          array[section_name],
          jsonb_set(
            coalesce(result->section_name,'{}'::jsonb),
            array[item.app_key],
            section_data->item.app_key,
            true
          ),
          true
        );
      end if;
    end loop;
  end loop;

  -- Alunos veem somente o próprio perfil completo e os nomes dos colegas da mesma equipe.
  -- A situação de liberação do ranking é compartilhada apenas para montar a lista de convites.
  for item in select app_key,display_name,profile_data from public.reis_accounts
    where active and role='student' and trainer_id=a.trainer_id
  loop
    if item.app_key=a.app_key then
      profiles_map := profiles_map || jsonb_build_object(item.app_key,coalesce(raw->'perfis'->item.app_key,item.profile_data));
    else
      profiles_map := profiles_map || jsonb_build_object(item.app_key,jsonb_build_object('n',item.display_name));
    end if;
    ranking_map := ranking_map || jsonb_build_object(
      item.app_key,coalesce(raw->'rankingHabilitado'->item.app_key,'false'::jsonb)
    );
  end loop;
  result := jsonb_set(result,'{perfis}',profiles_map,true);
  result := jsonb_set(result,'{rankingHabilitado}',ranking_map,true);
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
    'habitos','cooper','cooperHabilitado','cooperHabilitada','financeiro','avisosCoach','mensagens','rankingHabilitado'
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

revoke all on function public.reis_get_app_data() from public,anon;
grant execute on function public.reis_get_app_data() to authenticated;
revoke all on function public.reis_delete_student(text) from public,anon;
grant execute on function public.reis_delete_student(text) to authenticated;
