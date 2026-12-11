# Decisões — App personal trainer

Registro do **porquê** das escolhas. Mais recente no topo.

## 2026-12-10 — Motor de progressão de carga

- **Contexto:** `start()` copiava o `kg` da série de mesmo índice da última sessão para sempre, mesmo quando o aluno batia o topo da faixa — a legenda do treino já prometia "carga sugerida", mas não existia regra. Pior, o laço pegava o primeiro treino do histórico com aquele exercício, sem ordenar por data, e podia copiar a carga de meses atrás.
- **Decisão:** regra de double progression em `sugerirCarga(ex, historico, incremento = 2.5)`: escolher a sessão de maior `d` (empate pelo maior `ini`), contar só séries registradas e não-aquecimento, e decidir por série — todas no topo da faixa → `kg + 2,5 kg`; alguma abaixo do mínimo → mantém a carga e manda revisar com o treinador; o resto → mantém e pede o topo. O prefill só entra quando `s.kg` está vazio/zero, então a carga prescrita pelo treinador nunca é sobrescrita. A regra se cala quando `x.progressao.enabled` está ligado, para a progressão do treinador ter precedência, e o motivo só é gravado em `x.sugestao` quando ao menos uma carga foi aplicada, aparecendo no cartão do exercício. Sem deload e sem regra especial por exercício.
- **Consequências:** sugestão por exercício sem campo novo na ficha e sem migration; `x.sugestao` é persistido no histórico ao finalizar, sem efeito no cálculo; sem histórico, faixa de repetições não numérica ou exercício só com aquecimento não sugerem nada. O incremento fixo de 2,5 kg (atalho marcado no código) ignora equipamentos com passo diferente.
- **Alternativas descartadas:** regra configurável por exercício (linear, Greyskull, triset — UI e casos sem uso que a justifiquem); deload automático (é decisão de treinador, não de regra); sugestão só no editor do treinador (renderia de mês em mês, enquanto o treino entrega valor a cada sessão); incremento por equipamento (dependeria de campo novo no catálogo); manter as duas engines ativas na mesma sessão (soma progressão dupla).

## 2026-12-10 — Limpeza dos codemods e debug da raiz

- **Contexto:** a raiz acumulou 26 scripts de uso único de uma execução de codemods já aplicados (`fix*`, `add_mock_mode*`, `remove_dead_code*`, `find_context`, `fix_view.js`) e arquivos de saída de debug (`debug.txt`, `debug_match.txt`, `debug_slice.txt`, `result.txt`). A lista do plano tinha 36 nomes: os 26 acima estavam rastreados no git e foram apagados; os outros 10 (`fix-delete-template`, `fix-exercise-search`, `fix-exercise-search2/3/4`, `fix-prescricao-tab`, `fix-quotes-final`, `fix-quotes-proper`, `fix-search-debug`, `fix-syntax-quote`) nunca foram rastreados e existem apenas na cópia principal do repositório, fora desta worktree — não foram tocados.
- **Decisão:** apagar os 26 arquivos presentes na raiz e ignorar a recorrência com `/*.cjs` no `.gitignore` (junto de "Temp files"). O que está em uso (`catalogo-treinos.js`, `importador-exercicios.js`, `treino-publico.html`, `sw.js`) foi mantido.
- **Consequências:** nenhum arquivo do app era carregado da lista — o scan em `index.html`, `sw.js`, `vercel.json`, `package.json`, `e2e/` e `tests/` só encontrou `"test:e2e:debug"`, que é nome de script do Playwright e não arquivo. `npm test` (48/48) e `node --check app.js` continuam passando. `tests/*.cjs` segue rastreado: a regra `/*.cjs` só vale para a raiz. Os 10 não rastreados permanecem na cópia principal até uma limpeza fora da worktree.
- **Alternativas descartadas:** mover os scripts para `scripts/` (continuariam versionados sem uso, e a pasta já não abriga ferramentas de execução única); guardar como histórico em `docs/` (o histórico do git já recupera os 26 rastreados).

## 2026-12-10 — Tela do treinador: menos ruído, sidebar no fluxo, montagem complexa desenhada

- **Contexto:** o painel "Precisa de atenção" ficava sempre vazio (mensagens e avaliações não são usadas no dia a dia) e ocupava o topo da aba Equipe; a sidebar era `sticky` com `top:16px` enquanto o cabeçalho também é `sticky` (~130px), então subia por baixo dele e cortava o próprio menu; a montagem complexa (`planAdvancedEditorHTML` → `planExerciseHTML`) nunca recebeu CSS — `.plan-ex`, `.plan-ex-summary`, `.plan-ex-main`, `.plan-series-row` não tinham nenhuma regra e a tela aparecia como HTML cru.
- **Decisão:** remover a seção `coach-priority-panel` e a lista `prioridadeHTML` de `renderEquipe()`, mantendo as contagens no cabeçalho e no KPI "Para acompanhar"; deixar sidebar **e** cabeçalho do treinador `position:static` (rolam com a página, sem cobrir título, cards ou menu); e resolver a montagem complexa com CSS, reaproveitando a linguagem visual do editor simples, mais uma linha de markup para "Trocar" entrar na fileira de busca.
- **Consequências:** `pendenciasAluno()` continua calculando as contagens; o CSS `.coach-priority-*` ficou sem uso imediato e foi mantido; `estilo.css` e `layout-v2.css` passam a ser servidos com `?v=` para invalidar cache a cada deploy; no modo aluno o cabeçalho continua fixo.
- **Alternativas descartadas:** manter a sidebar fixa com `top` na altura do cabeçalho (ainda disputa espaço com ele); reescrever o markup do editor complexo reaproveitando o do simples (mais risco, nenhum ganho visual sobre o CSS).

## 2026-12-10 — Limpeza do repositório e consolidação monolítica

- **Motivo:** Repositório acumulava código modular (`src/`) não usado em produção, previews experimentais e scripts de build obsoletos. Aumentava complexidade sem benefício.
- **Escolhas:** Removida pasta `src/` completa (~4.971 linhas, 25 arquivos ES Modules). Removidos previews experimentais em `docs/previews/` e script `scripts/convert-icons.cjs`. README reescrito documentando arquitetura monolítica atual. Consolidou features P0/P1 no monolítico `training-planner.js`.
- **Limite:** Versão modular (`src/`) foi removida; não há mais arquitetura dual. Produção usa exclusivamente monolítico `app.js` + `training-planner.js`.

## 2026-12-10 — Editor de treinos P0/P1 no monolítico

- **Motivo:** Funcionalidades P0/P1 (empty states, toast, presets, volume sidebar, busca modal, histórico aluno) estavam só no código modular não usado. Precisavam estar no monolítico de produção.
- **Escolhas:** Portou features para `training-planner.js`: empty states ilustrados, toast/status bar (salvando/salvo/erro), 5 presets de séries, volume sidebar tempo real (220px, direita), cards redesign, busca modal com chips, aba "Histórico do aluno", RIR removido do treino aluno, action bar estático, breakpoint 768px.
- **Limite:** Funcionalidades só existem no monolítico `training-planner.js`; versão modular foi removida.

## 2026-12-09 — Identidade e organização do painel do treinador

- **Motivo:** facilitar encontrar alunos, revisar pendências e aplicar treinos.
- **Escolha aprovada:** direção Clube contemporâneo, com azul petróleo, superfícies claras e cobre para ações secundárias. Navegação familiar; foco visual em pendências, alunos e biblioteca.
- **Limite:** reformulação visual do treinador; manter dados e fluxos do aluno.

## 2026-12-09 — Identidade e organização do painel do treinador

- **Motivo:** facilitar localizar alunos, revisar pendências e aplicar treinos.
- **Escolhas:** direção aprovada Clube contemporâneo; azul petróleo, superfícies claras e acento cobre. Navegação e fluxos permanecem familiares; diferenciar listas de alunos, biblioteca e ações prioritárias.
- **Limite:** reformulação visual da área do treinador; não alterar os fluxos do aluno nem a persistência.

## 2026-12-08 — Realtime sobre o armazenamento atual

- **Motivo:** o app de produção persiste chat e fichas em `reis_state` e mantém o treino ativo apenas no aparelho; as novas tabelas normalizadas não são a fonte usada pelo app.
- **Escolhas:** manter as RPCs e o formato JSON existentes; emitir eventos mínimos por aluno após mudanças em chat/fichas; persistir o treino ativo em `treinos_ativos`; autorizar eventos e sessões somente ao aluno e ao treinador vinculado.
- **Segurança:** não transmitir `reis_state` inteiro por Realtime; substituir políticas que davam acesso global ou consultavam `perfis` recursivamente por autorização baseada na relação em `reis_accounts`; manter o helper de autorização no schema interno `private`.
- **Limite:** o treino ao vivo começa a sincronizar a partir desta versão; sessões antigas em `localStorage` são publicadas ao carregar o app. Remoções pendentes ficam marcadas localmente para repetição após reconexão.

## 2026-12-08 — Limpeza do repositório e modularização (Sprint 4.1)

- **Motivo:** repositório acumulava arquivos obsoletos (`.hallmark/`, `.impeccable/`, `playwright-report/`, `test-results/`, `training-planner.css`). Estrutura `src/` modular precisava ser completada.
- **Escolhas:** removidos arquivos/pastas obsoletos; adicionado `.gitignore` completo; `training-planner.js` restaurado (necessário para testes unitários); `package.json` atualizado com scripts organizados; `package-lock.json` commitado.
- **Modularização (Sprint 4.1):** estrutura `src/` com ES Modules completada: `store/`, `planner/`, `features/student/`, `features/coach/`, `supabase/`, `offline/`, `realtime/`, `monitoring/`, `ui/`, `utils/`. Entry point `src/main.js` com importmap.
- **Sprint 2 (parte 2):** RPE/RIR por série no treino ativo (2.2), migração renderers aluno/treinador para `src/features/`, planner completo em `src/planner/index.js`, utilitários globais em `src/utils/app-helpers.js`.
- **Testes:** 27/27 passando (training-planner, student-progress, share-image, catalogo-5-dias).
- **Validação:** tela de login renderizada localmente em largura móvel e tela inicial do aluno carregada na produção após deploy READY. Nenhuma migration Supabase é necessária.

## 2026-12-08 — Restaurar a entrada completa do app

- **Motivo:** acelerar a adaptação de fichas sem alterar a prescrição nem o modelo original.
- **Escolhas:** trocar exercício na própria ficha; sugerir o grupo muscular atual e permitir busca por nome, equipamento ou movimento; manter séries, descanso e observações; salvar pares reutilizáveis sob demanda na biblioteca existente.
- **Persistência:** guardar os pares no registro do exercício em `D.biblioteca`, usando o salvamento Supabase já permitido para `biblioteca`; sem nova seção, migration ou mudança de schema.
- **Limite do catálogo:** equipamento e padrão de movimento não têm campos próprios. A busca usa os nomes e informa essa limitação; o grupo muscular vem do catálogo.
- **Visual:** cartões mais compactos no computador e cartões legíveis no celular; modelos continuam alterados somente no fluxo explícito de edição.

## 2026-12-07 — Imagem de treino compartilhada

- **Motivo:** fazer o resumo compartilhado valorizar o esforço e os resultados da sessão, com leitura rápida em Story e Feed.
- **Escolhas:** manter a identidade preta e amarela; destacar volume e métricas da sessão; incluir até três exercícios com carga/séries registradas ou resultados de corrida informados pelo aluno.
- **Limite:** a imagem não calcula distância, ritmo nem resultado de corrida ausente no registro.

## 2026-12-07 — Parear sessões atualizadas pelo nome

- **Motivo:** a posição de uma sessão pode mudar entre versões do modelo e substituir a ficha errada do aluno.
- **Escolha:** ao preparar atualização, substituir automaticamente apenas quando o nome normalizado da sessão corresponder de forma única a uma ficha do mesmo modelo. Sem correspondência única, adicionar como nova ficha e deixar a decisão explícita para o treinador.
- **Limite:** renomear sessão não é inferido como continuidade; associação por ID estável exigiria mudança de formato e migração dos dados existentes.

## 2026-12-07 — Busca e prioridade ao adaptar modelos

- **Motivo:** reduzir o tempo do treinador para localizar alunos e reaproveitar fichas com menos atrito.
- **Escolhas:** filtrar a lista de alunos pelo nome sem descartar seleções já feitas; exibir quantidade selecionada; destacar “Adaptar para aluno(s)” como ação principal da biblioteca.
- **Limite:** cada cópia continua exigindo revisão antes de liberar o treino.

## 2026-12-07 — Melhorias de adesão, prescrição e estados

- **Motivo:** aplicar as melhorias aprovadas pelo treinador para o uso diário de alunos e treinador.
- **Escolhas:** priorizar Modelos ao abrir o painel do treinador; destacar Treino e Chat no menu inferior do aluno; manter histórico, progresso, hábitos e ranking no menu “Mais”; mostrar estados reais de salvamento e envio assíncrono; adicionar dois programas de referência de cinco sessões, com divisões distintas, para revisão antes de aplicar.
- **Hierarquia do aluno:** mostrar a ficha do treino de hoje logo após a saudação; deixar o resumo semanal e mensal abaixo como apoio, conforme aprovado pelo usuário.
- **Limites:** manter rascunhos locais; não alterar nem publicar migrations do Supabase sem conferir o schema remoto; revisar apenas o risco do ranking no código e registrar a validação remota como pendência.
- **Alternativas descartadas:** sincronizar rascunhos entre dispositivos; adicionar confirmação de leitura ao chat; redesenhar a identidade visual.

## 2026-12-07 — Criação do projeto

- **Motivo:** iniciar o projeto.
- **Escolhas:** stack não informado.
- **Alternativas descartadas:** (preencher)

## 2026-12-07 — Usar o repositório Reis Personal nesta pasta

- **Motivo:** o usuário identificou otavioreis409/reis-personal- como seu app e pediu para baixá-lo nesta pasta.
- **Escolhas:** manter o caminho registrado App personal trainer, trazer o conteúdo do remoto para a raiz e preservar os arquivos locais de contexto.
- **Alternativas descartadas:** criar uma segunda pasta para o mesmo projeto.

