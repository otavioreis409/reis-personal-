# Changelog — App personal trainer

## 2026-12-08

- **Painel do coach após envio de chat**: o retorno de `reis_get_app_data` substituía o estado inteiro e podia apagar da tela a lista carregada separadamente por `reis_get_students()`. O envio agora atualiza apenas mensagens e avisos. Publicado em `ef4f60d`, Vercel READY; sintaxe e suíte: 27/27. Falta o reteste no celular e a validação completa entre duas sessões.
- **Realtime (chat, fichas e treino ao vivo)**: corrigidos cliente, UUIDs e assinaturas do app monolítico. Chat e rotinas atualizam a partir de eventos mínimos por aluno; treino ativo sincroniza via RPC, mantém rascunho local e aparece no painel do treinador. Policies restringem leitura ao aluno e treinador atualmente vinculado; helper de RLS movido para schema interno. Migrations `20261208073454`, `20261208073718` e `20261208074218` aplicadas no Supabase. Código publicado no Vercel no commit `a1b262b`; suíte: 27/27.
- **Correção do envio de chat**: HTTP 400 vinha de uma ambiguidade PL/pgSQL entre variáveis locais e colunas em `ON CONFLICT` no publisher Realtime. Variáveis renomeadas e migration `20261208113900` aplicada. RPC autenticado validado dentro de transação revertida, sem gravar mensagem. Falta confirmar entrega ao vivo em duas sessões.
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
