# Decision: Adopt Superpowers Framework

**Data:** 2026-12-10  
**Autor:** Otavio + AI Assistant  
**Status:** `ACCEPTED`

---

## Contexto

**O que está acontecendo:** Projeto "App personal trainer" em produção no Vercel, stack HTML/CSS/JS vanilla + Supabase. Histórico de desenvolvimento ad-hoc sem metodologia estruturada.

**Problema/Dor:**
- Features implementadas sem spec prévia → retrabalho
- Bugs recorrentes (realtime, tema, stack overflow) → debug ad-hoc
- Testes E2E não rodam no CI → regressões em produção
- Sem isolamento de branches → main instável
- Contexto perdido em sessões longas (compaction)

**Restrições:**
- Stack atual deve permanecer (monolítico vanilla + Supabase)
- Deploy Vercel automático no push para main
- Team = 1 dev + AI assistants

---

## Decisão

**Escolha:** Adotar **Superpowers** (framework de skills agentic) como metodologia obrigatória para todo trabalho novo.

**Skills ativadas:** brainstorming, systematic-debugging, test-driven-development, writing-plans, subagent-driven-development, using-git-worktrees, requesting-code-review, verification-before-completion, finishing-a-development-branch, diagnosing-superpowers.

**Justificativa:** Superpowers impõe gates obrigatórios (spec → plan → worktree → TDD → review → verify → merge) que eliminam os gaps atuais. Skills são cross-harness (OpenCode, Claude, Codex, etc.) — portável.

---

## Consequências

### Positivas
- Spec obrigatória antes de código → menos retrabalho
- TDD enforcado → regressões capturadas cedo
- Worktrees isoladas → main sempre estável
- Ledger (progress.md) sobrevive compaction → recuperação de contexto
- Subagents por task → foco, reviews independentes, paralelismo
- CI/CD GitHub Actions integrado → gate objetivo

### Negativas / Riscos
- Curva de aprendizado inicial (skills, fluxo)
- Overhead para mudanças triviais (mitigado: opt-out explícito + short design)
- Requer disciplina — "rationalization" é o inimigo

### Mitigações
- AGENTS.md atualizado com fluxo memorizável
- Templates prontos (SPEC-TEMPLATE, DECISION-TEMPLATE)
- CI já configurado
- Visual companion para UI decisions

---

## Alternativas Consideradas

| Alternativa | Por que rejeitada |
|-------------|-------------------|
| Continuar ad-hoc | Mesmo problemas repetem |
| Processo manual (checklists) | Não enforceável, pula etapas sob pressão |
| Outro framework (Shape Up, etc.) | Não integra com AI agents nativamente |

---

## Implementação

- [x] Plugin Superpowers instalado no OpenCode
- [x] AGENTS.md reescrito com fluxo Superpowers
- [x] GitHub Actions CI configurado (lint + unit + E2E)
- [x] Templates criados (spec, decision)
- [x] .gitignore atualizado (.superpowers/sdd/)
- [ ] Primeira spec real: Service Worker + PWA (próximo passo)
- [ ] Validar fluxo end-to-end na Sprint 4.1

---

## Links Relacionados

- Spec template: `docs/superpowers/specs/SPEC-TEMPLATE.md`
- Superpowers repo: https://github.com/obra/superpowers
- Sprint 4 tasks: `TAREFAS.md` (Service Worker, Realtime validation, Sentry, Playwright CI)