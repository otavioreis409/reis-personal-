# Spec: Reorganização do Treinador — 4 Tabs por Jobs to be Done

**Status:** `APPROVED`  
**Data:** 2026-12-10  
**Autor:** Otavio + AI Assistant  
**Commit:** (após aprovação)

---

## 1. Intent & Why

**O que:** Reorganizar a navegação do modo treinador de 6 tabs para 4 tabs agrupadas por *Jobs to be Done*.

**Por que agora:**
- Duplicação: "Início" e "Alunos" mostram lista de alunos com overlap
- Descoberta: Financeiro, Ranking, Dados estão isolados sem contexto
- Escalabilidade: Novas features (ações em lote, filtros salvos, kanban) não têm casa clara

**Para quem:** Treinador (desktop primary, mobile raro)

**Sucesso =** Treinador completa tarefas comuns em menos cliques; navegação autoexplicativa; código mais limpo.

---

## 2. Goals / Non-Goals / Anti-Goals

| Goals | Non-Goals | Anti-Goals |
|-------|-----------|------------|
| 4 tabs claras por propósito | Redesenhar visual dos cards/Componentes | Quebrar fluxos existentes (aplicar modelo, chat, pagamento) |
| Mover HTML existente — não reescrever | Mudar mobile nav (desktop only) | Introduzir bugs de regressão |
| Isolar lógica por tab para manutenção | Adicionar features novas (kanban, ações em lote) | Aumentar complexidade do `app.js` |
| Preparar base para features futuras | Touch/gesture no mobile | Perder estado ao trocar tab (rascunho, scroll) |

---

## 3. Constraints

- **Técnicas:** Arquitetura monolítica (`app.js` + `training-planner.js`); `renderCoachView()` única função; `coachTab` state global
- **Produto:** Preservar identidade visual (Design.md); tokens em `tokens.json`; WCAG AA
- **Tempo:** Tasks de 2-5 min cada; refator progressiva
- **Dependências:** Nenhuma externa; testes unitários (29/29) devem passar

---

## 4. Approaches Considered

| Abordagem | Trade-offs | Por que NÃO |
|-----------|------------|-------------|
| **A. Refator progressiva** (escolhida) | Baixo risco; testa a cada passo; código monolítico facilita | — |
| B. Rewrite `renderCoachView()` | Mais limpo final; risco alto regressão; difícil revisar | Risco alto; all-or-nothing |
| C. Feature flag + migração | Seguro produção; dobro código temp | Overkill p/ 1 dev; complexidade desnecessária |

**Decisão:** Abordagem A — Refator progressiva em 4 fases.

---

## 5. Design

### 5.1 Nova Estrutura de Navegação

```javascript
// ANTES (linha ~4192)
const navCoach = [
  ['inicio','Início'],['alunos','Alunos'],['treinos','Modelos'],
  ['financeiro','Financeiro'],['ranking','Ranking'],['dados','Dados']
];

// DEPOIS
const navCoach = [
  ['equipe','Equipe'],['prescricao','Prescrição'],
  ['acompanha','Acompanha'],['gestao','Gestão']
];
```

**Labels mobile:** Usam mesmo array; `<details class="coach-quick-menu">` mantido para "Mais" se necessário.

### 5.2 Mapeamento de Conteúdo por Tab

| Nova Tab | Conteúdo | Função Render Atual | Ação |
|----------|----------|---------------------|------|
| **EQUIPE** | Lista/Grade alunos + Busca + Filtros + Ações (Montar ficha, Abrir, Chamar, Marcar lida) | `coachTab==='alunos'` + cards do `inicio` | Mover `htmlListaAlunos()` + grade do dashboard para `renderEquipe()` |
| **PRESCRIÇÃO** | Biblioteca modelos + Editor + "Montar do zero" + Aplicar em lote + Rascunhos | `coachTab==='treinos'` | Renomear `planLibraryHTML()` → `renderPrescricao()`; adicionar seletor Biblioteca/Editor/Rascunhos |
| **ACOMPANHA** | Dashboard KPIs + Prioridades + Progressão + Ranking + Comparativo | `coachTab==='inicio'` + `ranking` + perfil/comparativo | Criar `renderAcompanha()` agregando: `renderDashboardKPIs()`, `renderPrioridades()`, `renderProgressao()`, `renderRanking()`, `renderComparativo()` |
| **GESTÃO** | Financeiro + Dados/Backup + Config coach | `coachTab==='financeiro'` + `dados` | Criar `renderGestao()` com sub-tabs ou seções: Financeiro | Dados | Config |

### 5.3 Perfil Aluno (inalterado)

Ao clicar "Abrir" em qualquer tab → abre perfil com 5 abas:
- `resumo` | `treinos` | `avaliacoes` | `chat` | `comparativo`

**Mudança:** Aba `comparativo` ganha botão/link "Ver no Acompanha →" que fecha perfil e navega para tab ACOMPANHA com foco no aluno.

### 5.4 Roteamento e Estado

```javascript
// Estado global mantido
let coachTab = 'equipe'; // default (era 'inicio')

// Deep link / notificação → abre perfil direto (já funciona via `open`)
// Rascunho ativo (edTpl/ed) → mantém em PRESCRIÇÃO; badge "Rascunho ativo" no nav se em outra tab
// Treino ao vivo → badge "🏋️ Ao vivo" nos cards de EQUIPE + ACOMPANHA (já existe)
```

### 5.5 UI States

| Situação | Comportamento |
|----------|---------------|
| **Troca de tab** | Preserva scroll position por tab (sessionStorage key `coachScroll_${tab}`) |
| **Rascunho ativo** | Badge laranja "● Rascunho" no nav item PRESCRIÇÃO; aviso ao sair "Tem rascunho não salvo, sair mesmo assim?" |
| **Filtros EQUIPE** | Persistem em `localStorage.coachEquipeFiltros` (busca, status, ranking) |
| **Ações em lote (futuro)** | Checkbox nos cards → barra flutuante fixa bottom "Aplicar a X selecionados" |

### 5.6 Arquivos Afetados

| Arquivo | Mudança |
|---------|---------|
| `app.js` | `renderCoachView()` → delega para `renderEquipe()`, `renderPrescricao()`, `renderAcompanha()`, `renderGestao()`; `navCoach` array; `setCoachTab()` |
| `training-planner.js` | Nenhuma (editor já isolado) |
| `estilo.css` / `layout-v2.css` | Apenas ajustes de classe `.coach-content-equipe` etc. se necessário |
| `tests/` | Atualizar seletores `data-coach-tab` nos testes E2E (`coach-flow.spec.js`) |

---

## 6. What's Left to Builder

- Nomes exatos das funções `renderEquipe()`, `renderPrescricao()`, `renderAcompanha()`, `renderGestao()`
- Estrutura interna de cada render (reutilizar HTML existente ao máximo)
- Persistência de scroll/state por tab (sessionStorage pattern)
- Atualização de testes E2E (seletores `data-coach-tab="equipe"` etc.)
- Cleanup de código morto (`htmlListaAlunos` duplicado, grade do dashboard duplicada)

---

## 7. Approval

**Aprovado por:** Otavio  
**Data:** 2026-12-10  
**Próximo:** `superpowers:writing-plans`