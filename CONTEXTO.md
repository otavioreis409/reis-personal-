# Contexto — App personal trainer

## O que é

Aplicativo web de treinamento para treinador e alunos. O código atual veio do repositório `otavioreis409/reis-personal-`.

## Estado atual

- **Identidade do treinador (local)**: Clube contemporâneo; azul petróleo, superfícies claras e cobre em destaques. Layout revisto para navegação, pendências, alunos e treinos.

- **Interface do treinador (local)**: biblioteca e editor simplificados, com aplicação em destaque, menos ações repetidas e layout responsivo.


- **Modo treinador**: é possível aplicar modelos pela biblioteca, enviar o modelo em edição para seleção de alunos e, ao montar/editar ficha individual do zero, usar “Aplicar treino ao aluno” para revisar e liberar. Commit `6d81ab1` publicado no Vercel.
- **Finalização do treino**: ação fixa durante a sessão, confirmação dentro do app e feedback ao salvar. Commit `1a9a576` publicado no Vercel.
- **Produção (monolítico)**: `app.js` + `training-planner.js` no Vercel. A correção do estado do chat do coach está publicada no commit `ef4f60d` (2026-12-08).
- **Modular (`src/`)**: Em desenvolvimento, **não em produção**. ES Modules com importmap, store reativo, features separadas.
- **Realtime Supabase**: migrations `20261208073454`, `20261208073718`, `20261208074218` e `20261208113900` aplicadas. Corrigida e publicada a inicialização dos canais após login manual no commit `124b702` (Vercel READY). Em produção, os canais de chat/ficha e treino ativo registraram `conectado`; uma mensagem do coach chegou ao aluno sem recarga. A sessão real do aluno permaneceu intacta; falta validar um evento de treino usando uma sessão descartável.
- **Testes**: 29/29 passando (training-planner, student-progress, share-image, catalogo-5-dias); `node --check app.js` passa.
- **Polimentos publicados**: busca no seletor de alunos, prioridade visual para "Adaptar", foco de teclado em "Iniciar treino", remoção de rótulos redundantes, pareamento seguro de sessões e troca reutilizável de exercícios no editor do treinador.
- **Suíte automatizada**: 27/27. Busca de equipamento/movimento usa texto do nome, pois o catálogo não tem esses campos estruturados.
- **Compartilhamento publicado**: imagem do treino preserva a identidade preta e amarela, com até três destaques apoiados nos dados registrados; Story e Feed continuam disponíveis.

## Como rodar

```bash
npm run dev
# Acesse http://localhost:3000. Não abra index.html diretamente como arquivo.
```

## Estrutura

- **Produção (monolítico)**: `app.js`, `training-planner.js` e `index.html` formam a entrada completa atual. `supabase/migrations/` contém migrations locais.
- **Modular (`src/`)**: Em desenvolvimento, **não em produção**. ES Modules com importmap, store reativo, features separadas (`student/`, `coach/`, `planner/`), infra (`offline/`, `realtime/`, `monitoring/`, `supabase/`, `ui/`, `utils/`). `src/main.js` é o entry point ES Module com importmap.
- O aluno tem Treino e Chat em destaque no celular; na tela inicial, a ficha de hoje aparece antes do resumo semanal. O treinador abre primeiro a biblioteca de modelos.
- A biblioteca inclui dois programas de referência de cinco dias. Revise e adapte cada programa antes de aplicá-lo.
- Rascunhos do editor ficam no navegador. O chat é assíncrono e não confirma leitura.

## O que a outra IA precisa saber

- O indicador do treinador mostra salvamento em andamento, concluído ou com falha.
- Leia `CODEX.md` para limites de validação, especialmente ranking e estado remoto do Supabase.
- **Arquitetura dual**: Produção usa monolítico (`app.js` + `training-planner.js`); desenvolvimento usa modular (`src/`). Não misturar.
- `training-planner.js` mantido na raiz para compatibilidade com testes unitários existentes.
