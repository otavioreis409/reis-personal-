# Reis Personal

Aplicativo web para treinador e alunos. O projeto usa HTML, CSS e JavaScript sem etapa de compilação: abra `index.html` para iniciar a interface.

## Estrutura Atual

```text
reis-personal/
├── index.html                 # Entry point HTML
├── app.js                     # App monolítico principal (compatibilidade)
├── estilo.css                 # Estilos base
├── layout-v2.css              # Layout v2 (design system)
├── spell-ui.css               # Componentes Spell UI
├── catalogo-treinos.js        # Catálogo de treinos prontos
├── training-planner.js        # Editor de treinos (compatibilidade testes)
├── importador-exercicios.js   # Importador de exercícios
├── banco-exercicios/          # Base local de exercícios (JSON)
├── reis-workout-library-seed.json  # Seed da biblioteca
├── tests/                     # Testes unitários (27 passando)
├── e2e/                       # Testes E2E Playwright
├── supabase/                  # Configuração e migrations SQL
├── src/                       # **Código modular ES Modules (NOVO)**
│   ├── config.js              # Constantes centralizadas
│   ├── main.js                # Entry point ES Module
│   ├── store/index.js         # Store reativo (Observer pattern)
│   ├── planner/               # Editor de treinos (ES Module)
│   ├── features/
│   │   ├── student/renderers.js    # Renderers aluno
│   │   └── coach/renderers.js      # Renderers treinador
│   ├── supabase/client.js     # Cliente Supabase + RPC
│   ├── offline/index.js       # IndexedDB + sync queue
│   ├── realtime/index.js      # Supabase Realtime
│   ├── monitoring/index.js    # Error tracking + session replay
│   ├── ui/modals.js           # Sistema de modais + login
│   └── utils/                 # date, format, exercise, dom, app-helpers
├── banco-exercicios/          # Base local de exercícios
├── docs/                      # Documentação
│   ├── organizacao/           # Índices e orientações
│   ├── planejamento/          # Planos futuros
│   └── previews/              # Demonstrações locais
├── banco-exercicios/          # Catálogo local em JSON
├── reis-workout-library-seed.json  # Seed da biblioteca
├── tests/                     # Testes unitários (27 passando)
├── e2e/                       # Testes E2E Playwright
├── supabase/                  # Migrations SQL
├── vercel.json                # Configuração Vercel
├── package.json               # Config npm + scripts
├── playwright.config.js       # Config Playwright E2E
├── .gitignore                 # Ignora node_modules, artifacts
├── AGENTS.md                  # Instruções para IAs
├── CHANGELOG.md               # Histórico de mudanças
├── CODEX.md                   # Contexto e decisões
├── CONTEXTO.md                # Contexto rápido
├── DECISOES.md                # Registro de decisões
├── TAREFAS.md                 # Lista de tarefas
├── tokens.json                # Design tokens
├── stylelint.config.js        # Config Stylelint
├── tokens.json                # Design tokens
├── stylelint.config.js        # Config Stylelint
├── vercel.json                # Config Vercel
├── AGENTS.md                  # Instruções para IAs
├── SPELL-UI-LICENSE.txt       # Licença Spell UI
├── spell-ui.css               # Componentes Spell UI
├── stylelint.config.js        # Config Stylelint
├── tokens.json                # Design tokens
├── layout-v2.css              # Estilos v2 (design system)
├── estilo.css                 # Estilos base
├── importador-exercicios.js   # Importador de exercícios
├── catalogo-treinos.js        # Catálogo de treinos
├── index.html                 # Entry point HTML
├── app.js                     # App monolítico principal (compatibilidade)
├── layout-v2.css              # Layout v2 (design system)
├── spell-ui.css               # Componentes Spell UI
├── catalogo-treinos.js        # Catálogo de treinos
├── importador-exercicios.js   # Importador de exercícios
├── banco-exercicios/          # Base local de exercícios
├── reis-workout-library-seed.json  # Seed da biblioteca
├── vercel.json                # Config Vercel
├── training-planner.js        # Editor de treinos (compatibilidade testes)
├── catalogo-treinos.js        # Catálogo de treinos
├── importador-exercicios.js   # Importador de exercícios
├── banco-exercicios/          # Base local de exercícios
├── reis-workout-library-seed.json  # Seed da biblioteca
├── tests/                     # Testes unitários (27 passando)
├── e2e/                       # Testes E2E Playwright
└── supabase/                  # Migrations SQL
```

## Arquitetura

### Monolítico (Produção Atual)
- `app.js` + `training-planner.js` carregados via `<script>` no `index.html`
- `app.js` contém toda a lógica de aluno, treinador, chat, progresso, etc.
- `training-planner.js` contém o editor de treinos completo

### Modular (`src/`) — Em Desenvolvimento
- **ES Modules** com `importmap` no `index.html`
- **Store reativo** (Observer pattern) em `src/store/index.js`
- **Features separadas**: `student/`, `coach/`, `planner/`
- **Infra**: `offline/`, `realtime/`, `monitoring/`, `supabase/`, `ui/`, `utils/`
- **Não ativada em produção** — `index.html` ainda carrega `app.js` + `training-planner.js`

## Documentação

- [Contexto e decisões](CODEX.md)
- [Changelog](CHANGELOG.md)
- [Índice das conversas](docs/organizacao/CONVERSAS.md)
- [Mapa da pasta de projeto](docs/organizacao/README.md)
- [Prévias e demonstrações](docs/previews/README.md)
- [Painel de melhorias e atualizações](docs/planejamento/PAINEL.md)
- [Planejamentos futuros](docs/planejamento/README.md)

As páginas em `docs/previews/` são experimentos locais, não a versão publicada. Migrations locais descrevem alterações propostas ao banco; não comprovam que foram aplicadas no Supabase.

## Como Rodar

```bash
# Instalar dependências (apenas para testes E2E)
npm install

# Rodar testes unitários
npm test

# Rodar testes E2E
npm run test:e2e

# Servidor local
npm run serve
```

## Deploy

Deploy automático no Vercel via push na branch `master`. O `vercel.json` configura headers e rewrites.