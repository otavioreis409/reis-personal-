# Tarefas — App personal trainer

## Em andamento

- [x] Sprint 3: Acessibilidade & Design System (WCAG AA, Focus Visible, Touch Targets, ARIA, Screen Reader, Empty States, Design Tokens, Stylelint CI) ✅
- [ ] Sprint 4 (restante): Service Worker + PWA Install, validar Realtime entre coach/aluno em duas sessões, Sentry em produção, Playwright E2E completo no CI
- [x] Sprint 2 (restante): ~~2.5 Histórico Cargas (Bottom Sheet), 2.6 Compartilhamento PDF/Link, 2.7 Notificação Local, 2.8 Modo Foco Fullscreen~~ ✅ **TODOS CONCLUÍDOS**
- [ ] Retomar as pendências listadas em `CODEX.md` quando houver uma tarefa de produto.

## Próximas

- [ ] Conferir a configuração local do Supabase antes de executar fluxos autenticados.
- [ ] Validar um evento de atualização do treino ao vivo com uma sessão descartável, sem modificar a sessão real que está em andamento.
- [ ] Confirmar no Supabase remoto os dados projetados para o Ranking antes de ampliar ou alterar migrations.
- [ ] ~~2.5: Histórico de Cargas (Bottom Sheet) no treino ativo.~~ ✅
- [ ] ~~2.6: Compartilhamento PDF/Link público temporário.~~ ✅
- [ ] ~~2.7: Notificação Local de Treino (PWA).~~ ✅
- [ ] ~~2.8: Modo "Foco no Treino" (Fullscreen).~~ ✅

## Concluídas

- [x] **Motor de progressão + limpeza dos codemods**: `start()` deixou de copiar a carga da última sessão para sempre e passou a sugerir a próxima carga por double progression (`sugerirCarga`/`faixaReps`: +2,5 kg quando todas as séries batem o topo da faixa, mantém quando alguma fica abaixo do mínimo, e escolhe a sessão mais recente por data em vez da primeira do histórico), com prefill só quando a carga está vazia e o motivo exibido no cartão do exercício; a regra se cala quando o treinador já configurou progressão e só mostra motivo quando aplicou carga. Suíte 53/53; commits `63390d7`, `5a01da7`, `2f02213`, `cccf157`, `182d085`, `78a9c94`.

- [x] Ajustar a tela do treinador: remover o painel "Precisa de atenção" da aba Equipe, deixar a sidebar rolar com a página (sem cortar o menu sob o cabeçalho) e desenhar a montagem complexa com o mesmo cartão de exercício do editor simples.
- [x] Corrigir estouro de pilha ao entrar como aluno: `viewA()` não chama mais `view()` recursivamente; `view()` já aplica o tema antes de renderizar.
- [x] Corrigir o tema misto do aluno: escopar ao treinador os tokens claros que estavam globais e substituíam a paleta escura do aluno.

- [x] Corrigir as cores herdadas do tema escuro dentro do painel do treinador.

- [x] Reformular a identidade e a organização visual da área do treinador conforme direção aprovada.

- [x] Simplificar biblioteca e editor do treinador, preservando aplicação e revisão dos treinos. Suíte 29/29; alteração local.

- [x] **P0/P1 Editor de treinos (monolítico)**: Empty states ilustrados, toast/status bar (salvando/salvo/erro), 5 presets de séries (hipertrofia/força/condicionamento/pirâmide/drop-set), volume por grupo muscular em sidebar (220px), cards redesign com header/meta/actions organizados, busca modal com chips de músculo, aba "Histórico do aluno" no seletor, RIR removido do treino do aluno, action bar estático no rodapé, breakpoint responsivo em 768px. Suíte 29/29; commit `03b72e7`/`5ea60b1`/`cb3dfbe`/`9298bd9`.

- [x] Corrigir a finalização do treino no aluno: ação fixa e clicável durante a sessão, confirmação dentro do app, estado “Salvando treino…” e proteção contra envio duplo. Teste de regressão incluído; suíte 29/29; commit `1a9a576` publicado no Vercel READY.

- [x] Publicar acesso para aplicar modelos pelo editor e pelo perfil do aluno, incluindo fichas montadas do zero. Commit `6d81ab1`, Vercel READY; suíte 28/28.

- [x] Corrigir o reset do painel do coach após enviar chat: atualizar somente mensagens e avisos preserva a lista carregada por `reis_get_students()`. Publicado em `ef4f60d`, Vercel READY; sintaxe e suíte: 27/27. Reteste em produção confirmado pelo usuário.

- [x] Conferir em produção lista estável, sessão ativa carregada no cartão com selo “Ao vivo”, consulta de `treinos_ativos` HTTP 200 e WebSocket HTTP 101. Um relato posterior esclareceu que chat e treino ainda dependem de recarga; publicação e validação da correção automática seguem pendentes abaixo.

- [x] Corrigir o fluxo de login manual para iniciar canais Realtime de chat e treino em qualquer sessão autenticada. `node --check app.js`, suíte 27/27 e `git diff --check` passaram; commit `124b702` publicado e Vercel READY.

- [x] Validar em produção: sessão de aluno autenticada conectou canais de chat/ficha e treino ativo; mensagem do coach apareceu no chat sem recarga. A sessão real permaneceu intacta.

- [x] **Limpeza do repositório**: Removida pasta `src/` modular (~4.971 linhas, 25 arquivos) que não era usada em produção. Removidos previews experimentais em `docs/previews/` e script `scripts/convert-icons.cjs`. README reescrito refletindo arquitetura monolítica atual. Commits `65a887d`, `5ea60b1`, `870f153`.

- [x] **Sprint 4.1**: Modularização ES Modules completa (`src/` com store, planner, features, offline, realtime, monitoring, ui, utils). Entry point `src/main.js` com importmap. (Removido — não usado em produção)

- [x] **Sprint 2 (parte 2)**: RPE/RIR por série (2.2), migração renderers aluno/treinador para `src/features/`, planner completo em `src/planner/index.js`, app-helpers em `src/utils/app-helpers.js`. Testes 27/27.

- [x] **Sprint 1**: Design Tokens (`tokens.json`), WCAG AA (`--mu: #B8B8C0`), Focus Visible completo, Touch Targets ≥44px, `clamp()` tipografia, Empty States ilustrados, Consistência Cards, Reduce Motion, Stylelint configurado.

- [x] Limpeza do repositório: removidos `.hallmark/`, `.impeccable/`, `playwright-report/`, `test-results/`, `training-planner.css`, `.impeccable/config.json`. Adicionado `.gitignore` completo. `training-planner.js` restaurado (compatibilidade testes).

- [x] `package.json` reorganizado com scripts (`test`, `test:e2e`, `lint:css`, `serve`, `dev`, `clean`), `stylelint.config.js` adicionado.

- [x] `.gitignore` completo (node_modules, playwright-report, test-results, coverage, .env, etc.).

- [x] Testes unitários: 27/27 passando (training-planner, student-progress, share-image, catalogo-5-dias).

- [x] Arquitetura modular `src/` completa: `store/`, `planner/`, `features/student/`, `features/coach/`, `supabase/`, `offline/`, `realtime/`, `monitoring/`, `ui/`, `utils/`.

- [x] `src/main.js` entry point ES Module com importmap no `index.html`.

- [x] `src/planner/index.js`: migração completa do `training-planner.js` (ES Module).

- [x] `src/features/student/renderers.js`: `renderStudentView`, `renderW`, `exercicioHTML`, `blocoHTML`, `serieRowHTML`, `toggleSerieDone`, **RPE/RIR por série**.

- [x] `src/features/coach/renderers.js`: `renderCoachView`, `renderDashboard`, `renderStudentsList`, `renderFinanceiro`, `renderRankingCoach`, `renderDados`, `htmlListaAlunos`.

- [x] `src/utils/app-helpers.js`: utilitários globais migrados de `app.js`.

- [x] `src/main.js`: Entry point ES Module com importmap.

- [x] RPE/RIR por série no treino ativo (Sprint 2.2).

- [x] GitHub organizado: removidos `.hallmark/`, `.impeccable/`, `playwright-report/`, `test-results/`, `training-planner.css`. `.gitignore` atualizado.

- [x] Corrigir a tela vazia no modo aluno restaurando a entrada completa; publicar o commit `2b26da1` e confirmar a tela inicial na produção Vercel READY.

- [x] Melhorar a imagem compartilhada em Story e Feed, cobrir a seleção de destaques nos testes (27/27), enviar o commit `1afd6d8` e confirmar deploy READY e HTTP 200 na URL pública.

- [x] Importação do repositório `otavioreis409/reis-personal-` para esta pasta.

- [x] Priorizar Modelos no painel do treinador e agrupar as áreas secundárias do aluno no menu móvel "Mais".

- [x] Adicionar programas de referência de cinco sessões com divisões distintas.

- [x] Mostrar estados de salvamento e envio assíncrono do chat, evitando reenvio após atualização do histórico falhar.

- [x] Destacar o treino de hoje antes dos resumos semanal e mensal na tela inicial do aluno.

- [x] Permitir buscar alunos ao adaptar modelos, preservar seleções durante a busca e destacar a ação principal da biblioteca.

- [x] Atualizar modelos em lote pelo nome único da sessão, evitando associação errada após reordenação; casos ambíguos viram novas fichas.

- [x] Adicionar troca inline de exercícios, filtros pelo catálogo, preservação da prescrição e substituições reutilizáveis salvas no Supabase; polir cartões do editor para computador e celular. Testes 25/25; produção Vercel READY no commit `c695a43`.

- [x] Cobrir troca, preservação do modelo e persistência de substituições reutilizáveis com testes automatizados (25/25).

- [x] Verificar suíte automatizada (22/22), enviar os polimentos e correção para GitHub (`65ff60f`) e confirmar deploy de produção READY no Vercel.

- [x] Corrigir as assinaturas Realtime do app monolítico; sincronizar treino ativo com persistência local, recuperação após reconexão e exibição no painel do treinador. Aplicar migrations `20261208073454`, `20261208073718` e `20261208074218` no Supabase, habilitar a publicação do evento mínimo e limitar RLS ao aluno/treinador atualmente vinculado. Suíte: 27/27.

- [x] Corrigir HTTP 400 do chat causado por variável PL/pgSQL ambígua em `reis_publish_realtime_event`; aplicar migration `20261208113900` e validar envio autenticado em transação revertida, sem persistir mensagem de teste.
