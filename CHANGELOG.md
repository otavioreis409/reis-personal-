# Changelog — App personal trainer

## 2026-12-10

- **Montagem de treino em tela ampla**: ao abrir o editor (simples, complexo, revisão ou seleção de alunos) a navegação lateral do treinador sai de cena e o conteúdo ocupa a largura toda — o layout ganha a classe `coach-planning`, que esconde a `.coach-sidebar` e solta os limites de 1280px/1200px de `.coach-content` e `.plan-editor`. Voltando para a biblioteca (Voltar/Cancelar), a sidebar reaparece.
- **Sugestão de exercício na montagem complexa**: digitar no campo "Exercício" do editor avançado não mostrava nada — o autocomplete só existia no editor simples, e o campo avançado não tinha o container `[data-exercise-suggestion]` (nem a posição relativa no CSS). O campo agora usa o mesmo container, o clique na sugestão acha o input pelo container em vez da classe `.simple-ex-name`, e `.plan-ex-name` ganhou `position:relative`. Coberto por teste E2E (digitar "supi" na montagem complexa → sugere "Supino…") e por teste de regressão em `tests/coach-prescricao.test.cjs`.
- **Tela do treinador**: o painel "Precisa de atenção" saiu da aba Equipe (ficava sempre vazio e gastava o topo da tela) — a contagem de pendências continua no cabeçalho e no KPI "Para acompanhar". Cabeçalho e sidebar pararam de ser fixos no modo treinador: rolam com a página e não cortam mais título, cards nem o próprio menu. A montagem complexa (configurações adicionais) ganhou o CSS que nunca teve — cartão por exercício, cabeçalho com número e meta, linha de busca enxuta (Buscar · Trocar · Exercício · Descanso), grade de séries com kg/reps/RPE/RIR e opções em blocos compactos, no mesmo desenho do editor simples. `estilo.css` e `layout-v2.css` passaram a ser servidos com versão na URL.
- **Painel do treinador (correções de uso)**: removida a fileira de filtros do painel "Precisa de atenção" (pouco útil na prática) — a lista agora mostra todas as pendências de uma vez. "Editar modelo" deixava a tela em branco porque o editor pedia a aba `treinos`, que não existe mais — passa a abrir em `prescricao`. Exclusão de modelo/grupo voltou a funcionar: `savePartialDelete` era chamado mas nunca existia (alias de `savePartial(…, null)`).
- **Aprovação de progressão**: aprovar agora aplica +% sobre a carga prescrita (antes gravava o 1RM estimado, ex. `18,666 kg`) e a sugestão sai da lista após a decisão; novo botão "Não aumentar" dispensa sem alterar cargas. Números arredondados na exibição.
- **Busca de exercício na prescrição**: o autocomplete já existia no JS mas faltava o elemento de sugestão no template ("supi" → "Supino…"); "Buscar" e "Presets" quebravam com `i is not defined`/`x is not defined` por usarem variáveis antes da declaração. Removido o modal de busca duplicado do planner (ficou só a biblioteca do app).
- **Layout dos cards e da biblioteca de exercícios**: o menu "Mais" do card de modelo (Editar/Duplicar/Favoritar/Excluir) estourava o card; as ações agora ficam visíveis na própria linha, com Excluir alinhado à direita. Na biblioteca, a busca subiu para o topo, os grupos musculares quebram em linhas (sem corte) e o botão de importação duplicado virou uma ação única no rodapé.

- **Login do aluno**: removida a chamada recursiva de `view()` dentro de `viewA()`, que causava “Maximum call stack size exceeded” após autenticação. A função `view()` já atualiza o tema antes de escolher a tela a renderizar.
- **Tema do aluno**: escopados os tokens claros de contraste ao treinador; a paleta escura do aluno deixa de ser substituída por tokens globais.
- **Limpeza do repositório**: Removida pasta `src/` modular (~4.971 linhas, 25 arquivos) que não era usada em produção. Removidos previews experimentais em `docs/previews/` e script `scripts/convert-icons.cjs`. README reescrito refletindo arquitetura monolítica atual.
- **Editor de treinos (P0/P1 no monolítico)**: Empty states ilustrados, toast/status bar (salvando/salvo/erro), 5 presets de séries (hipertrofia/força/condicionamento/pirâmide/drop-set), volume por grupo muscular em sidebar (220px), cards redesign com header/meta/actions organizados, busca modal com chips de músculo, aba "Histórico do aluno" no seletor, RIR removido do treino do aluno, action bar estático no rodapé, breakpoint responsivo em 768px.
- **Testes**: 29/29 passando. Deploy Vercel automático via `origin/master`.

## 2026-12-09

- Corrigida a herança da paleta no treinador, incluindo indicadores, calendário, histórico, filtros e navegação móvel.

- Treinador: biblioteca com uma ação principal para aplicar, opções secundárias agrupadas e editor com campos alinhados e barra de ações. Prévias com dados fictícios em desktop e celular; suíte 29/29. Alteração local.


- Publicado o acesso para aplicar modelos pela biblioteca, pelo editor e pelo perfil do aluno; fichas montadas do zero também seguem para revisão e liberação. Commit `6d81ab1`, Vercel READY; suíte 28/28.
- **Finalização do treino**: ação fixa durante a sessão, confirmação dentro do app, rótulo “Salvando treino…” e proteção contra duplo envio. Regressão coberta; suíte 29/29. Commit `1a9a576` publicado no Vercel READY; assets públicos responderam HTTP 200. O salvamento autenticado não foi executado com uma sessão real.

## 2026-12-08

- **Correção e teste de inicialização do Realtime**: o login manual carregava chat/treino sem iniciar os canais; a inscrição agora parte do carregamento comum da sessão autenticada e não bloqueia a entrada em caso de falha. Commit `124b702` publicado no GitHub e Vercel READY. Em produção, os canais de chat/ficha e treino ativo registraram `conectado`; o coach enviou “Teste Realtime 124b702” e o aluno recebeu sem recarregar. Sintaxe e suíte 27/27 passaram; o treino real permaneceu intacto. Falta testar uma atualização de treino em sessão descartável.
- **Primeiro reteste Realtime em produção**: a lista de alunos não sumiu mais; a sessão ativa apareceu no painel do coach após recarga, `treinos_ativos` respondeu HTTP 200 e o WebSocket respondeu HTTP 101. A confirmação inicial de chat ao vivo foi corrigida pelo relato posterior do usuário: chat e treino ainda só atualizavam após recarga. A sessão real permaneceu aberta, sem alterações nos exercícios.
- **Primeira rodada Realtime (antes do reteste)**: uma mensagem de teste do coach foi confirmada no histórico após recarga. Na sessão antiga, o painel mudou para 0 alunos; a recarga restaurou a lista com 3 alunos. A sessão do aluno pediu login após a recarga. A publicação e as policies de `mensagens`, `reis_realtime_events` e `treinos_ativos` foram conferidas. Os problemas de lista/chat foram retestados com sucesso na entrada acima.
- **Painel do coach após envio de chat**: o retorno de `reis_get_app_data` substituía o estado inteiro e podia apagar da tela a lista carregada separadamente por `reis_get_students()`. O envio agora atualiza apenas mensagens e avisos. Publicado em `ef4f60d`, Vercel READY; sintaxe e suíte: 27/27. O reteste em produção confirmou lista estável e chat ao vivo; o contador de séries sem recarga permanece pendente.
- **Realtime (chat, fichas e treino ao vivo)**: corrigidos cliente, UUIDs e assinaturas do app monolítico. Chat e rotinas atualizam a partir de eventos mínimos por aluno; treino ativo sincroniza via RPC, mantém rascunho local e aparece no painel do treinador. Policies restringem leitura ao aluno e treinador atualmente vinculado; helper de RLS movido para schema interno. Migrations `20261208073454`, `20261208073718` e `20261208074218` aplicadas no Supabase. Código publicado no Vercel no commit `a1b262b`; suíte: 27/27.
- **Correção do envio de chat**: HTTP 400 vinha de uma ambiguidade PL/pgSQL entre variáveis locais e colunas em `ON CONFLICT` no publisher Realtime. Variáveis renomeadas e migration `20261208113900` aplicada. RPC autenticado validado dentro de transação revertida, sem gravar mensagem. Entrega ao vivo e estabilidade da lista confirmadas pelo usuário em duas sessões.
- **Limpeza do repositório**: Removidos arquivos obsoletos (`.hallmark/`, `.impeccable/`, `playwright-report/`, `test-results/`, `training-planner.css`). Adicionado `.gitignore` completo. `training-planner.js` restaurado (necessário para testes unitários).
- **Modularização (Sprint 4.1)**: Estrutura `src/` com ES Modules implementada: `store/`, `planner/`, `features/student/`, `features/coach/`, `supabase/`, `offline/`, `realtime/`, `monitoring/`, `ui/`, `utils/`. Entry point `src/main.js` com importmap.
- **Sprint 2 (parte 2)**: RPE/RIR por série no treino ativo (2.2), migração renderers aluno/treinador para `src/features/`, planner completo em `src/planner/index.js`, utilitários globais em `src/utils/app-helpers.js`.
- **Testes**: 27/27 passando (training-planner, student-progress, share-image, catalogo-5-dias).
- Corrigida a tela vazia do aluno ao remover a entrada modular provisória e restaurar o carregamento de `training-planner.js` e `app.js`. Verificação manual local em viewport móvel e na produção: a tela inicial do aluno carregou. Commit `2b26da1` publicado no GitHub; Vercel READY. Sem alteração no Supabase.

## 2026-12-07

- Imagem compartilhada do treino ganhou hierarquia mais clara para volume, duração e métricas, com até três destaques de exercícios ou resultados de corrida registrados; identidade Reis Personal e formatos Story/Feed foram preservados. Suíte: 27/27. Commit `1afd6d8` enviado; deploy Vercel READY e URL pública respondeu HTTP 200.
- Editor do treinador ganhou troca inline de exercícios, filtro por grupo muscular e busca por nome/equipamento/movimento; séries, descanso e observações permanecem. Trocas podem ser salvas e reutilizadas na biblioteca sincronizada. Cartões ficaram mais compactos no computador e mantêm espaço de toque no celular. Suíte: 25/25. Produção Vercel READY no commit `c695a43`; página e recursos retornaram HTTP 200.
- Criação do projeto.
- Checkout do repositório `otavioreis409/reis-personal-` integrado nesta pasta; arquivos locais de contexto preservados.
- Painel do treinador agora abre em Modelos; navegação móvel do aluno destaca Treino e Chat.
- Catálogo ganhou dois programas de referência de cinco sessões, com divisões distintas.
- Indicadores de salvamento e envio do chat mostram estados reais; o chat informa que não confirma leitura.
- Suíte automatizada passou (19/19); commit `1d8b8fb` enviado ao GitHub e deploy de produção Vercel concluído.
- Tela inicial do aluno agora põe a ficha e a ação “Iniciar treino” antes do resumo semanal/mensal.
- Botão “Iniciar treino” recebeu foco visível para navegação por teclado; mudança local, ainda sem publicação.
- Biblioteca de modelos destaca “Adaptar para aluno(s)”; seletor de destinatários agora busca por nome sem apagar as seleções. Suíte automatizada: 20/20.
- Removidos dois rótulos redundantes nas telas do aluno e da biblioteca do treinador para simplificar a hierarquia visual.
- Atualização em lote de modelos agora associa fichas pela correspondência única do nome da sessão; reordenações não direcionam a substituição para outro dia e nomes ambíguos não são substituídos automaticamente. Testes: 22/22.
- Commit `65ff60f` publicado no GitHub; deploy de produção Vercel READY e resposta HTTP 200.
