-- Tabela para links públicos de treino (compartilhamento temporário)
create table if not exists public.links_publicos_treino (
    id uuid primary key default gen_random_uuid(),
    treino jsonb not null,
    criado_em timestamptz not null default now(),
    expira_em timestamptz not null,
    acessos int default 0,
    ativo boolean default true,
    created_at timestamptz not null default now()
);

-- Índice para buscar por expiração (limpeza automática)
create index if not exists idx_links_publicos_expira_em on public.links_publicos_treino (expira_em);

-- RLS: apenas treinadores podem criar, todos podem ler ativos não expirados
alter table public.links_publicos_treino enable row level security;

-- Apenas treinadores autenticados podem inserir
create policy "Treino: inserir link público" on public.links_publicos_treino
    for insert to authenticated
    with check (
        exists (
            select 1 from public.reis_accounts
            where id = auth.uid() and role = 'trainer'
        )
    );

-- Qualquer um pode ler links ativos não expirados
create policy "Público: ler link ativo" on public.links_publicos_treino
    for select to anon, authenticated
    using (ativo = true and expira_em > now());

-- Treinadores podem ver/desativar seus próprios links
create policy "Treino: gerenciar próprios links" on public.links_publicos_treino
    for all to authenticated
    using (
        exists (
            select 1 from public.reis_accounts
            where id = auth.uid() and role = 'trainer'
        )
    )
    with check (
        exists (
            select 1 from public.reis_accounts
            where id = auth.uid() and role = 'trainer'
        )
    );

-- Função para limpar links expirados (pode ser chamada via cron job)
create or replace function public.limpar_links_expirados()
returns void language plpgsql as $$
begin
    update public.links_publicos_treino
    set ativo = false
    where expira_em <= now() and ativo = true;
end;
$$;