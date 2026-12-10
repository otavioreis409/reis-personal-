# App Personal Trainer — Instruções para IAs (com Superpowers)

## Contexto Rápido

- **Stack:** HTML, CSS, JavaScript vanilla (ES Modules) + Supabase
- **Arquitetura:** Monolítica em produção (`app.js` + `training-planner.js` + `index.html`)
- **Deploy:** Vercel (auto-deploy no push para `main`)
- **Testes:** Node test runner (unit) + Playwright (E2E)
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)
- **Design System:** `tokens.json` (cores, spacing, tipografia, breakpoints)
- **Migrations:** `supabase/migrations/` (aplicadas via Supabase CLI/dashboard)
- **Caminho:** `C:\Users\otavi\Documents\Repositorios\App personal trainer`

---

## Ordem de Leitura (Obrigatória)

1. `CONTEXTO.md` — o que é e como está
2. `DECISOES.md` — por que as coisas são como são
3. `TAREFAS.md` — o que falta (source of truth do backlog)
4. `CHANGELOG.md` — o que mudou
5. `docs/superpowers/specs/` — specs aprovadas (se houver)

---

## Superpowers — Skills Ativas e Quando Usar

| Skill | Gatilho | Obrigatória? |
|-------|---------|--------------|
| **brainstorming** | Qualquer trabalho novo (feature, redesign, refactor significativo) | **SIM — sempre primeiro** |
| **systematic-debugging** | Bug, falha de teste, comportamento inesperado | **SIM — antes de propor fix** |
| **test-driven-development** | Implementar feature ou bugfix | **SIM — teste falha → código → passa → refatora** |
| **writing-plans** | Spec aprovada, trabalho multi-step | **SIM — antes de implementar** |
| **subagent-driven-development** | Plan aprovado, tasks independentes | **PREFERIDO** para implementação |
| **executing-plans** | Plan aprovado, tasks acopladas ou preferência inline | Alternativa ao SDD |
| **using-git-worktrees** | Iniciar feature branch | **SIM — isolamento obrigatório** |
| **requesting-code-review** | Task completa, pré-merge | **SIM — spec compliance + quality** |
| **receiving-code-review** | Recebeu feedback de review | Se feedback unclear/questionável |
| **verification-before-completion** | Antes de dizer "pronto", "feito", "passando" | **SIM — roda testes, confirma output** |
| **finishing-a-development-branch** | Tasks completas, reviews limpas | **SIM — merge/PR/keep/discard** |
| **diagnosing-superpowers** | Sessão deu errado (repetição, plano ignorado, custo alto) | Sob demanda |

---

## Fluxo Padrão Superpowers (Memorize)

```
1. brainstorming        → Entende o QUE e POR QUÊ, produz SPEC
2. writing-plans        → Quebra SPEC em PLAN (tasks 2-5 min cada)
3. using-git-worktrees  → Cria worktree isolada na branch da feature
4. subagent-driven-dev  → Executa tasks (1 subagent/task + review/task)
   OU executing-plans   → Executa inline + review final
5. test-driven-dev      → TDD em CADA task (red → green → refactor)
6. requesting-code-review → Review spec + quality por task
7. verification-before-completion → Roda suite completa, confirma
8. finishing-a-development-branch → Merge/PR, limpa worktree
```

**Hard Gate:** Nada é construído sem SPEC aprovada (brainstorming). Exceções: spike aprovado, opt-out explícito.

---

## Regras do Projeto (Não Negociáveis)

1. **Spec primeiro** — Use `docs/superpowers/specs/SPEC-TEMPLATE.md`. Commit a spec aprovada.
2. **TDD sempre** — Teste falha → código mínimo → passa → refatora. Código sem teste = não existe.
3. **Worktree isolada** — Nunca implemente direto na `main`. `using-git-worktrees` cria/verifica.
4. **Ledger sobrevive** — `.superpowers/sdd/<plan>/progress.md` é fonte de verdade pós-compaction.
5. **Models por role** — Implementer: fast/mid; Reviewer: standard; Final review: most capable.
6. **Verificação real** — `verification-before-completion` roda `npm test && npm run test:e2e && npm run lint:css` antes de declarar done.
7. **Decisões registradas** — Toda decisão estrutural → `DECISOES.md` (formato: Contexto → Decisão → Consequências → Alternativas).
8. **Tokens só em tokens.json** — Cores, spacing, tipografia, breakpoints. Sem hardcode.
9. **Monolítico em produção** — `src/` foi removido. `training-planner.js` na raiz para compatibilidade testes.
10. **Commits conventional** — `feat:`, `fix:`, `chore:`, `refactor:`, `test:`, `docs:`.

---

## Scripts Disponíveis (`package.json`)

```bash
npm run dev          # Serve local (http://localhost:3000)
npm run serve        # Alias para dev
npm test             # Unit tests (29/29 esperados)
npm run test:e2e     # Playwright E2E
npm run lint:css     # Stylelint
npm run clean        # Limpa artifacts
node --check app.js  # Syntax check rápido
```

---

## Estrutura de Pastas Superpowers

```
docs/superpowers/
├── specs/
│   ├── SPEC-TEMPLATE.md
│   └── YYYY-MM-DD-<topic>-design.md   # Specs aprovadas (commited)
├── decisions/
│   └── YYYY-MM-DD-<topic>.md          # Decision logs
└── templates/
    ├── task-brief.md
    ├── plan-template.md
    └── review-checklist.md

.superpowers/
└── sdd/<plan-file>/                   # Workspace por plan (git-ignored)
    ├── progress.md                    # LEDGER — NÃO APAGUE
    ├── task-N-brief.md
    ├── task-N-report.md
    └── task-N-review.md
```

---

## CODEX.md / Limites de Validação

- Ranking: validar dados remotos no Supabase antes de alterar migrations
- Realtime: testar com sessão descartável, não modificar sessão real ativa
- Supabase local: conferir config antes de fluxos autenticados

---

## Atualização de Stack/Registro

Se stack mudar, rode:
```powershell
C:\Users\otavi\Documents\Repositorios\_registro-projetos\scripts\atualizar-stack.ps1 -Nome "App personal trainer" -Stack "<nova-stack>"
```