# Reis Personal

Aplicativo web para treinador e alunos. Stack: HTML, CSS, JavaScript vanilla + Supabase. Sem build step — abre `index.html` direto.

## Stack

- **Frontend**: HTML, CSS, JavaScript vanilla (ES Modules opcional)
- **Backend**: Supabase (PostgreSQL + Auth + Realtime)
- **Deploy**: Vercel (push na `master` = deploy automático)
- **Testes**: Node.js nativo (`npm test`) + Playwright E2E

---

## Estrutura (Produção)

```text
reis-personal/
├── index.html                    # Entry point
├── app.js                        # Monolito principal (aluno/coach/chat/progresso)
├── training-planner.js           # Editor de treinos (treinador)
├── layout-v2.css                 # Design system (coach)
├── estilo.css                    # Estilos base (aluno)
├── spell-ui.css                  # Componentes UI
├── catalogo-treinos.js           # Treinos prontos (seed)
├── importador-exercicios.js      # Importador CSV/JSON
├── banco-exercicios/             # Catálogo local (JSON)
├── reis-workout-library-seed.json
├── supabase/                     # Migrations SQL
├── tests/                        # 29 testes unitários
├── e2e/                          # Playwright E2E
├── docs/                         # Documentação
├── vercel.json                   # Config deploy
├── package.json                  # Scripts npm
└── AGENTS.md                     # Instruções para IAs
```

---

## Arquitetura (Monolítica — Produção)

| Arquivo | Responsabilidade |
|---------|------------------|
| `app.js` | Aluno (treino/chat/hábitos), Coach (dashboard/alunos/financeiro/ranking), Chat, Progresso, Financeiro, Ranking |
| `training-planner.js` | Editor de treinos: modelos, programas, prescrições, progressão, substituições |
| `layout-v2.css` | Design system coach (sidebar, cards, grid, tokens) |
| `estilo.css` | Base + aluno (treino ativo, histórico, progresso) |

**Sem build step** — `index.html` carrega `<script src="app.js">` + `<script src="training-planner.js">`.

---

## Features Principais

### Treinador
- Dashboard: aderência, pendências, KPIs, progressão
- Editor de treinos: modelos, programas, prescrições por semana
- Presets de séries (hipertrofia, força, pirâmide, drop-set)
- Volume por grupo muscular (tempo real)
- Busca de exercícios com chips de músculo
- Histórico do aluno no seletor
- Substituição de exercícios (preserva prescrição)
- Biblioteca de substituições compartilhada

### Aluno
- Treino ativo com timer, RPE, check de séries
- Histórico, progresso (gráficos 1RM), hábitos (água/sono)
- Chat assíncrono com coach
- Compartilhamento de treino (Story/Feed)
- Teste de Cooper (VO2máx)

---

## Como Rodar

```bash
# Testes unitários
npm test

# Testes E2E (requer npm install)
npm run test:e2e

# Servidor local (npx serve)
npm run dev
# → http://localhost:3000
```

---

## Deploy

Push na `master` → Vercel deploy automático (`vercel.json` configura headers/rewrites).

---

## Documentação

- [Contexto e decisões](CODEX.md)
- [Changelog](CHANGELOG.md)
- [Tarefas](TAREFAS.md)
- [Decisões](DECISOES.md)
- [Contexto rápido](CONTEXTO.md)
- [Docs organizadas](docs/organizacao/README.md)