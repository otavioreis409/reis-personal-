# Coach Reorganização — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganizar navegação do treinador de 6 tabs para 4 tabs por Jobs to be Done (EQUIPE, PRESCRIÇÃO, ACOMPANHA, GESTÃO) via refator progressiva.

**Architecture:** Refator progressiva em 4 fases: (1) Nova nav + roteamento, (2) Extrair render por tab, (3) Mover HTML existente, (4) Limpeza + testes. `app.js` monolítico mantido; funções `renderEquipe()`, `renderPrescricao()`, `renderAcompanha()`, `renderGestao()` delegam de `renderCoachView()`.

**Tech Stack:** HTML/CSS/JS vanilla (ES Modules), `app.js` monolítico, `training-planner.js`, Supabase. Testes: Node test runner (unit) + Playwright (E2E).

**Spec:** `docs/superpowers/specs/2026-12-10-coach-reorg-design.md`

## Global Constraints

- Arquitetura monolítica: `app.js` + `training-planner.js` em produção
- Design tokens só em `tokens.json` (cores, spacing, tipografia, breakpoints)
- WCAG AA: focus visible, ARIA, screen reader, touch targets ≥44px
- Testes unitários 29/29 devem passar; `node --check app.js` deve passar
- Commits conventional: `feat:`, `refactor:`, `test:`, `chore:`
- Mobile nav mantido como hoje (desktop primary)
- Estado global `coachTab` mantido; default muda `'inicio'` → `'equipe'`
- Perfil aluno (5 abas) inalterado

## Review Focus

| Input/Failure Mode | Expected Behavior | Owning Task |
|--------------------|-------------------|-------------|
| Deep link para aluno (notificação) | Abre perfil direto (já funciona via `open`) | Task 1 |
| Rascunho ativo ao trocar tab | Badge "● Rascunho" em PRESCRIÇÃO; confirm exit se unsaved | Task 3 |
| Scroll position por tab | Preservado via sessionStorage `coachScroll_${tab}` | Task 3 |
| Filtros EQUIPE persistem | `localStorage.coachEquipeFiltros` (busca, status, ranking) | Task 3 |
| Seletores E2E `data-coach-tab` | Atualizados para `equipe`, `prescricao`, `acompanha`, `gestao` | Task 5 |

---

### Task 1: Nova Navegação e Roteamento

**Files:**
- Modify: `app.js:4190-4210` (navCoach array, desenharNav, navCoachHTML, navMobileHTML)
- Modify: `app.js:4204` (coach-content class dynamic)
- Modify: `app.js:4407` (querySelectorAll `[data-coach-tab]` click handler)
- Test: `tests/coach-nav.test.cjs` (novo)

**Interfaces:**
- Consumes: `coachTab` state global, `setCoachTab(tab)` function
- Produces: `navCoach` array com 4 tabs; `coachTab` default `'equipe'`

- [ ] **Step 1.1: Write failing test for new nav structure**

```javascript
// tests/coach-nav.test.cjs
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function makeContext() {
  const store = new Map();
  const context = vm.createContext({
    console, crypto: require('node:crypto').webcrypto, Date, JSON, Number, String, Map, Set,
    document: {
      addEventListener: () => {},
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null,
      createElement: () => ({setAttribute: () => {}, appendChild: () => {}})
    },
    window: {addEventListener: () {}, CATALOGO_TREINOS_PRONTOS: []},
    localStorage: {getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, v)},
    confirm: () => true, prompt: () => null
  });
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  vm.runInContext(app, context);
  return context;
}

test('navCoach has 4 tabs with correct keys', () => {
  const ctx = makeContext();
  const navCoach = vm.runInContext('navCoach', ctx);
  assert.deepEqual(navCoach.map(x => x[0]), ['equipe', 'prescricao', 'acompanha', 'gestao']);
});

test('coachTab default is equipe', () => {
  const ctx = makeContext();
  const coachTab = vm.runInContext('coachTab', ctx);
  assert.equal(coachTab, 'equipe');
});

test('setCoachTab updates coachTab and triggers render', () => {
  const ctx = makeContext();
  vm.runInContext('setCoachTab("prescricao")', ctx);
  assert.equal(vm.runInContext('coachTab', ctx), 'prescricao');
});
```

- [ ] **Step 1.2: Run test to verify it fails**

Run: `node tests/coach-nav.test.cjs`
Expected: FAIL — `navCoach` still has 6 tabs, `coachTab` default `'inicio'`

- [ ] **Step 1.3: Update `navCoach` array and default `coachTab` in `app.js`**

```javascript
// Linha ~4192
const navCoach = [
  ['equipe','Equipe'],['prescricao','Prescrição'],
  ['acompanha','Acompanha'],['gestao','Gestão']
];
let coachTab = 'equipe'; // era 'inicio'
```

- [ ] **Step 1.4: Update `desenharNav` and `navCoachHTML`/`navMobileHTML` to use new array**

No changes needed — `desenharNav` já itera `navCoach` dinamicamente.

- [ ] **Step 1.5: Update `coach-content` class prefix (linha ~4204)**

```javascript
// ANTES: coach-content-${coachTab} onde coachTab era 'inicio'|'alunos'|'treinos'|'financeiro'|'ranking'|'dados'
// DEPOIS: coach-content-${coachTab} onde coachTab é 'equipe'|'prescricao'|'acompanha'|'gestao'
// Código já dinâmico — apenas garantir que CSS não tem regras hardcoded para tabs antigas
```

- [ ] **Step 1.6: Update click handler (linha ~4407) — já dinâmico via `data-coach-tab`**

- [ ] **Step 1.7: Run test to verify it passes**

Run: `node tests/coach-nav.test.cjs`
Expected: PASS

- [ ] **Step 1.8: Run full unit test suite**

Run: `npm test`
Expected: 29/29 PASS

- [ ] **Step 1.9: Commit**

```bash
git add app.js tests/coach-nav.test.cjs
git commit -m "feat(coach): new 4-tab navigation (equipe, prescricao, acompanha, gestao)"
```

---

### Task 2: Extrair `renderEquipe()` — Lista/Grade Alunos

**Files:**
- Modify: `app.js` — criar `renderEquipe()` antes de `renderCoachView()`
- Modify: `app.js:4370-4383` (bloco `coachTab === 'alunos'` → delegar para `renderEquipe()`)
- Modify: `app.js:4207-4325` (bloco `coachTab === 'inicio'` → extrair grade alunos + prioridades)
- Test: `tests/coach-equipe.test.cjs` (novo)

**Interfaces:**
- Consumes: `D.perfis`, `D.treinos`, `D.rotinas`, `D.avisosCoach`, `activeWorkoutsRealtime`, `coachPriorityFilter`, `filtroAlunosBusca`, `filtroAlunosStatus`
- Produces: HTML string para tab EQUIPE

- [ ] **Step 2.1: Write failing test for renderEquipe existence**

```javascript
// tests/coach-equipe.test.cjs
test('renderEquipe function exists and returns HTML string', () => {
  const ctx = makeContext();
  const result = vm.runInContext('typeof renderEquipe', ctx);
  assert.equal(result, 'function');
  const html = vm.runInContext('renderEquipe()', ctx);
  assert.ok(typeof html === 'string' && html.length > 0);
});
```

- [ ] **Step 2.2: Run test to verify it fails**

Run: `node tests/coach-equipe.test.cjs`
Expected: FAIL — `renderEquipe` not defined

- [ ] **Step 2.3: Create `renderEquipe()` function aggregating:**
  - Grade alunos (código de `coachTab === 'inicio'` linhas 4226-4291)
  - Prioridades (código de `coachTab === 'inicio'` linhas 4208-4221)
  - Filtros/Busca (código de `coachTab === 'alunos'` linhas 4374-4380)
  - Header com "Adicionar aluno"

- [ ] **Step 2.4: Replace `coachTab === 'alunos'` block (linhas 4370-4383) with call to `renderEquipe()`**

- [ ] **Step 2.5: Replace grade/prioridades in `coachTab === 'inicio'` with call to `renderEquipe()` (manter KPIs + progressão no inicio por enquanto)**

- [ ] **Step 2.6: Run test to verify it passes**

Run: `node tests/coach-equipe.test.cjs`
Expected: PASS

- [ ] **Step 2.7: Run full unit test suite**

Run: `npm test`
Expected: 29/29 PASS

- [ ] **Step 2.8: Commit**

```bash
git add app.js tests/coach-equipe.test.cjs
git commit -m "feat(coach): extract renderEquipe() with student grid + priorities"
```

---

### Task 3: Extrair `renderPrescricao()` — Biblioteca + Editor

**Files:**
- Modify: `app.js` — criar `renderPrescricao()` 
- Modify: `app.js:4368` (bloco `coachTab === 'treinos'` → delegar para `renderPrescricao()`)
- Test: `tests/coach-prescricao.test.cjs` (novo)

**Interfaces:**
- Consumes: `planLibraryHTML()`, `edTpl`, `ed`, `planState`, `atualizarTemplatesBusca()`
- Produces: HTML string para tab PRESCRIÇÃO

- [ ] **Step 3.1: Write failing test**

```javascript
test('renderPrescricao function exists and returns HTML string', () => {
  const ctx = makeContext();
  assert.equal(vm.runInContext('typeof renderPrescricao', ctx), 'function');
  const html = vm.runInContext('renderPrescricao()', ctx);
  assert.ok(typeof html === 'string' && html.length > 0);
});
```

- [ ] **Step 3.2: Run test to verify it fails**

- [ ] **Step 3.3: Create `renderPrescricao()` wrapping `planLibraryHTML()` + estado de rascunho**

```javascript
function renderPrescricao() {
  // Badge rascunho ativo se edTpl || ed
  const rascunhoBadge = (edTpl || ed) ? '<span class="bd pri" style="font-size:.7rem">● Rascunho ativo</span>' : '';
  return `${rascunhoBadge}${planLibraryHTML()}`;
}
```

- [ ] **Step 3.4: Replace `coachTab === 'treinos'` block (linha 4368) with `h += renderPrescricao()`**

- [ ] **Step 3.5: Run test + full suite**

- [ ] **Step 3.6: Commit**

```bash
git add app.js tests/coach-prescricao.test.cjs
git commit -m "feat(coach): extract renderPrescricao() for library + editor"
```

---

### Task 4: Extrair `renderAcompanha()` + `renderGestao()`

**Files:**
- Modify: `app.js` — criar `renderAcompanha()` e `renderGestao()`
- Modify: `app.js` — `coachTab === 'inicio'` → `renderAcompanha()` (KPIs + Progressão + Ranking + Comparativo)
- Modify: `app.js` — `coachTab === 'financeiro'` + `coachTab === 'dados'` + `coachTab === 'ranking'` → `renderGestao()` com sub-seções
- Test: `tests/coach-acompanha-gestao.test.cjs` (novo)

**Interfaces:**
- `renderAcompanha()`: Consumes KPIs, prioridades, progressão, ranking, comparativo → HTML
- `renderGestao()`: Consumes financeiro, dados/backup, config → HTML com sub-tabs

- [ ] **Step 4.1: Write failing tests for both functions**

- [ ] **Step 4.2: Create `renderAcompanha()` aggregating:**
  - Dashboard KPIs (linhas 4298-4303)
  - Prioridades (já em EQUIPE, mas manter aqui também ou link)
  - Progressão (linha 4324 `renderCoachProgressionPanel()`)
  - Ranking (`htmlRankingCoach()`)
  - Comparativo (extrair de perfil)

- [ ] **Step 4.3: Create `renderGestao()` com sub-seções:**
  - Financeiro (linhas 4328-4352)
  - Dados/Backup (linhas 4354-4366)
  - Config (senha, notificações — placeholder)

- [ ] **Step 4.4: Replace blocos `inicio`, `financeiro`, `dados`, `ranking` com chamadas**

- [ ] **Step 4.5: Run tests + full suite**

- [ ] **Step 4.6: Commit**

```bash
git add app.js tests/coach-acompanha-gestao.test.cjs
git commit -m "feat(coach): extract renderAcompanha() and renderGestao()"
```

---

### Task 5: Limpeza, Estado, Testes E2E

**Files:**
- Modify: `app.js` — remover código morto (htmlListaAlunos duplicado, grade duplicada, etc.)
- Modify: `app.js` — adicionar persistência scroll (`sessionStorage.coachScroll_${tab}`)
- Modify: `app.js` — adicionar persistência filtros EQUIPE (`localStorage.coachEquipeFiltros`)
- Modify: `e2e/coach-flow.spec.js` — atualizar seletores `data-coach-tab`
- Test: `npm test` + `npm run test:e2e`

**Interfaces:**
- Consumes: `coachTab`, `renderEquipe()`, `renderPrescricao()`, `renderAcompanha()`, `renderGestao()`
- Produces: App funcional com 4 tabs, estado preservado, testes passando

- [ ] **Step 5.1: Add scroll persistence in `setCoachTab()`**

```javascript
function setCoachTab(tab) {
  // Save scroll before switch
  sessionStorage.setItem(`coachScroll_${coachTab}`, window.scrollY);
  coachTab = tab;
  renderCoachView();
  // Restore scroll
  const saved = sessionStorage.getItem(`coachScroll_${tab}`);
  if (saved) window.scrollTo(0, parseInt(saved));
}
```

- [ ] **Step 5.2: Add filtros EQUIPE persistence in `filtrarAlunosGrid` / `filtrarAlunosGridPorStatus`**

```javascript
const saveFiltros = () => localStorage.setItem('coachEquipeFiltros', JSON.stringify({
  busca: filtroAlunosBusca, status: filtroAlunosStatus, ranking: coachPriorityFilter
}));
const loadFiltros = () => { try { const f = JSON.parse(localStorage.getItem('coachEquipeFiltros') || '{}'); filtroAlunosBusca = f.busca || ''; filtroAlunosStatus = f.status || 'todos'; coachPriorityFilter = f.ranking || 'todos'; } catch {} };
```

- [ ] **Step 5.3: Remove dead code** — `htmlListaAlunos()` duplicado, grade dashboard duplicada, variáveis `open`/`edTpl`/`ed` unused em tabs erradas

- [ ] **Step 5.4: Update E2E test selectors**

```javascript
// e2e/coach-flow.spec.js
// ANTES: [data-coach-tab="inicio"], [data-coach-tab="alunos"], [data-coach-tab="treinos"], [data-coach-tab="financeiro"], [data-coach-tab="ranking"], [data-coach-tab="dados"]
// DEPOIS: [data-coach-tab="equipe"], [data-coach-tab="prescricao"], [data-coach-tab="acompanha"], [data-coach-tab="gestao"]
```

- [ ] **Step 5.5: Run unit tests**

Run: `npm test`
Expected: 29/29 PASS

- [ ] **Step 5.6: Run E2E tests**

Run: `npm run test:e2e`
Expected: PASS (coach flow tests)

- [ ] **Step 5.7: Syntax check**

Run: `node --check app.js`
Expected: No errors

- [ ] **Step 5.8: Lint CSS**

Run: `npm run lint:css`
Expected: Clean

- [ ] **Step 5.9: Commit**

```bash
git add app.js e2e/coach-flow.spec.js
git commit -m "refactor(coach): cleanup dead code, add scroll/filter persistence, update E2E selectors"
```

---

### Task 6: Verification & Final Review

**Files:** — (verificação apenas)

- [ ] **Step 6.1: Manual smoke test** — abrir `npm run dev`, navegar 4 tabs, verificar:
  - [ ] EQUIPE: grade alunos, busca, filtros, ações (montar ficha, abrir)
  - [ ] PRESCRIÇÃO: biblioteca, editor, rascunho badge
  - [ ] ACOMPANHA: KPIs, progressão, ranking, comparativo
  - [ ] GESTÃO: financeiro, backup, config
  - [ ] Perfil aluno abre de qualquer tab
  - [ ] Scroll preservado ao trocar tab
  - [ ] Filtros EQUIPE persistem após reload

- [ ] **Step 6.2: Full test suite + lint + syntax**

Run: `npm test && npm run test:e2e && npm run lint:css && node --check app.js`

- [ ] **Step 6.3: Final commit + tag**

```bash
git add -A
git commit -m "feat(coach): complete 4-tab reorganization (equipe, prescricao, acompanha, gestao)"
git tag coach-reorg-v1
```

---

## Execution Notes

- **Order matters:** Tasks 1→2→3→4→5→6 (each builds on previous interfaces)
- **Each task is independently testable** — run `npm test` after each commit
- **Subagent-driven recommended** — tasks have clear boundaries, isolated HTML extraction
- **Rollback:** Each task commits separately; `git revert` any task if needed