# Modelos e montagem de treinos — 30/11/2026

Implementação local em `training-planner.js`, `training-planner.css`, `app.js` e `index.html`.

- Biblioteca com classificação editável, pastas por nome, favoritos, busca, duplicação, recentes e prévia completa.
- Modelos de uma sessão ou programas completos, incluindo corrida. Adaptação independente por aluno antes da liberação; escolha de adicionar ou substituir cada ficha.
- Editor com reordenação por botões (mantém bi-set/tri-set junto), cópia de blocos, duplicação, edição em lote, tipos de série, RPE, RIR e orientações.
- Busca, cadastro e importação de exercícios existentes preservados.
- Semanas independentes, início, fim e data de revisão. Sem fim definido, permanece a última semana. Rascunhos separados das rotinas liberadas.
- Versões anteriores preservadas na substituição; restauração abre um rascunho para revisão. Atualização de modelo não altera automaticamente fichas individuais.
- Resumo de séries pelo grupo principal e duração estimada, com premissas explícitas. Contexto da avaliação e última execução no editor.
- Progressão configurável, aprovada por exercício, exigindo registros de repetições e esforço. Alternativas autorizadas registram o exercício efetivamente executado.
- Geração por IA removida da interface e do código de execução.

## Persistência e compatibilidade

Usa os RPCs existentes e os objetos JSON de `templates` e `rotinas`. Não foi criada ou aplicada migration. `ex` continua representando a primeira semana para compatibilidade; `semanas` guarda as prescrições por semana. O aluno recebe a semana correspondente à data atual. Sessões já iniciadas mantêm sua cópia da prescrição.

Os rascunhos ficam apenas no navegador, separados pela conta do treinador; não sincronizam entre aparelhos. Modelos e fichas liberadas usam o salvamento existente. O tratamento de falha parcial mantém os destinatários pendentes e evita repetir os já concluídos.

## Verificação

- `node --check app.js` e `node --check training-planner.js`.
- `node --test tests/training-planner.test.cjs`: 12 verificações aprovadas.
- `git diff --check`: aprovado.
- Navegador com dados fictícios: edição e salvamento de programa; adaptação para dois alunos; substituição de ficha; recebimento pelo aluno; início da sessão; troca por alternativa autorizada. Nenhum erro de console observado nesse fluxo.
- Prévia isolada: `node tests/preview-planner.cjs`, endereço `http://127.0.0.1:8766`. O servidor substitui o cliente Supabase por dados fictícios locais.

Não houve publicação, gravação de alunos reais ou verificação autenticada em produção. A prévia não comprova sincronização no Supabase. Teste em aparelho físico ainda não realizado.
