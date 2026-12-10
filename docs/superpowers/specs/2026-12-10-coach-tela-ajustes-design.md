# Spec: Ajustes da tela do treinador — pendências, sidebar e montagem complexa

**Status:** `APPROVED`
**Data:** 2026-12-10
**Autor:** Otavio + AI Assistant
**Commit:** (após aprovação)

---

## 1. Intent & Why

**O que:** três ajustes na área do treinador levantados em uso real:

1. remover por completo o painel "Precisa de atenção" da aba Equipe;
2. parar de fixar a sidebar do treinador, que sobe junto com o scroll e fica por baixo do cabeçalho;
3. dar acabamento à montagem complexa (configurações adicionais), que hoje aparece como HTML cru.

**Por que agora:** o painel nunca mostra pendências reais (mensagens/avaliações não são usadas) e ocupa o topo da tela; a sidebar corta o próprio menu ao rolar; e a montagem complexa perdeu o desenho quando o editor simples foi redesenhado — só o simples recebeu CSS.

**Para quem:** treinador (desktop primário).

---

## 2. Goals / Non-Goals / Anti-Goals

| Goals | Non-Goals | Anti-Goals |
|-------|-----------|------------|
| Tirar o painel de pendências da aba Equipe | Apagar `pendenciasAluno()` ou o KPI "Para acompanhar" | Mexer em dados, persistência ou fluxo de salvar ficha |
| Sidebar rolando junto com a página | Manter o painel fixo em outra posição | Quebrar a navegação mobile (`coach-mobile-nav`) |
| Montagem complexa com a mesma linguagem do editor simples | Reescrever o markup ou a lógica do planner | Adicionar campos/features novas |
| Cobertura de teste para as duas regressões | Testar pixel a pixel | Novos harnesses |

---

## 3. Constraints

- Monolito em produção: `app.js`, `training-planner.js`, `estilo.css`, `layout-v2.css`.
- `layout-v2.css` vence `estilo.css` por especificidade; ambas as regras de sidebar foram alinhadas para não deixar CSS morto.
- Tokens só de `tokens.json` via variáveis CSS (`--pri`, `--bg2`, `--ln`…), sem cor nova.
- Suíte unitária (`npm test` + `tests/coach-*.test.cjs`) e `lint:css` devem passar.

---

## 4. Approaches Considered

| Abordagem | Trade-offs | Por que NÃO |
|-----------|------------|-------------|
| **A. Remover painel + sidebar estática + CSS do editor complexo** (escolhida) | Diff pequeno, sem tocar markup nem estado | — |
| B. Manter sidebar fixa, descendo o `top` até a altura do cabeçalho | Nada rola junto | Continua disputando espaço com o cabeçalho; usuário pediu que não se mova |
| C. Reescrever a tela complexa reaproveitando o markup do editor simples | Consistência total | Mexe em JS e nos testes existentes sem ganho visível |

**Decisão:** A. O problema da montagem complexa era CSS ausente (`.plan-ex`, `.plan-ex-summary`, `.plan-ex-main`, `.plan-series-row`, `.plan-extras-grid` não tinham nenhuma regra), não markup errado.

---

## 5. Design

### 5.1 Pendências

- `renderEquipe()` deixa de montar `prioridadeHTML` e a `<section class="coach-priority-panel">`.
- Seguem intactos: cabeçalho com contagem "X precisam de atencao", KPIs (incluindo "Para acompanhar") e a grade de alunos com seus botões.
- CSS `.coach-priority-*` permanece (inofensivo, usado por estados futuros).

### 5.2 Sidebar

- `body.is-coach #app .coach-sidebar` e `body.is-coach .coach-sidebar`: `position:static`, `min-height:0`; no desktop a coluna continua esticando por `align-self:stretch`.
- `body.is-coach .top{position:static}`: o cabeçalho do treinador também rola com a página, então título e cards não ficam mais cortados atrás dele (o print mostrava "Rotinas de Treino" pela metade).
- Resultado: nem cabeçalho nem sidebar cobrem conteúdo; a página não ganha scroll extra quando o conteúdo é curto.

### 5.3 Montagem complexa

Regras novas em `layout-v2.css`, usando os mesmos tokens do cartão do editor simples:

- `.plan-ex`: cartão `--bg2`, raio 12px, padding 16/20, margem inferior 12; `[open]` e `.linked` marcam a lateral com `--pri`.
- `.plan-ex-summary`: linha flex com seta, número em `--pri`, nome e meta (`N séries · 90s`) em `--mu`; seta gira quando fechado.
- Primeira `.planner-grid` do `.plan-ex-main`: vira linha flex — "Buscar" fixo, campo do exercício elástico, descanso limitado a 132px.
- `.plan-series-row`: grade `28px repeat(4, 1fr) 40px` (número · kg · reps · RPE · RIR · remover).
- `.plan-ex-extras`, `.plan-extras-grid`, `.plan-ex-history`, `.plan-settings`.plan-tools`: `details` compactos com borda e resumo clicável.
- Breakpoint 600px reduz o cartão e a grade de séries.

### 5.4 Cache

`index.html` passa a versionar `estilo.css` e `layout-v2.css` com `?v=20261210a` para o deploy não servir CSS antigo.

---

## 6. What's Left to Builder

- Ordem exata das regras dentro do bloco "PLANNER: Advanced Editor Layout".
- Ajuste fino de largura do campo de descanso se o texto "Descanso (s)" quebrar.

---

## 7. Approval

**Aprovado por:** Otavio ("faça o que achar melhor")
**Data:** 2026-12-10
**Próximo:** implementação acompanhada de teste (`tests/coach-*.test.cjs`).
