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
    'corrida','habitos','cooper','cooperHabilitada','avisosCoach','mensagens','rankingHabilitado'
  ] loop
    for item in select unnest(case when section_name='treinos' then member_keys else array[a.app_key] end) as app_key loop
      if coalesce(raw->section_name,'{}'::jsonb) ? item.app_key then
        result := jsonb_set(
          result,
          array[section_name],
          jsonb_set(
            coalesce(result->section_name,'{}'::jsonb),
            array[item.app_key],
            raw->section_name->item.app_key,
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

revoke all on function public.reis_get_app_data() from public,anon;
grant execute on function public.reis_get_app_data() to authenticated;
