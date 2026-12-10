# Deploy & GitHub Config — Reis Personal

> Documentação para deploy e configuração do repositório no GitHub/Vercel.

---

## 🚀 Deploy Automático (Vercel)

**Push na `master` → Deploy automático**

- Configurado via `vercel.json` (headers, rewrites, builds)
- Zero config manual necessária após push
- Logs: https://vercel.com/otavioreis409/reis-personal-/deployments

---

## 🔧 Configuração Manual no GitHub (Passo a Passo)

### 1. Repository Description (Settings → General)

**Onde:** `Settings` → `General` → `Description` (campo de texto curto)

**Valor sugerido:**
```
App web de treinamento para treinador e alunos. Monolítico: app.js + training-planner.js + Supabase. Deploy automático Vercel. 29 testes passando.
```

---

### 2. Repository Topics (Settings → General → Topics)

**Onde:** `Settings` → `General` → `Topics` (tags)

**Tags sugeridas:**
```
personal-trainer, fitness-app, supabase, vercel, javascript, html-css-js, pwa, monolitico
```

> Digite cada tag e pressione Enter. Máx 20 topics.

---

### 3. About Section (Página principal do repo)

**Onde:** Página principal do repositório → botão ⚙️ (canto direito "About") → Edit

**Conteúdo sugerido:**

```
# Reis Personal

App web de treinamento para treinador e alunos. 
Stack: HTML, CSS, JavaScript vanilla + Supabase + Vercel.

## Arquitetura
Monolítico: `app.js` + `training-planner.js` + `layout-v2.css` + `estilo.css`

## Features
- **Treinador:** Editor de treinos, Dashboard, Progressão, Volume em tempo real
- **Aluno:** Treino ativo com timer/RPE, Progresso (1RM), Hábitos, Chat
- **PWA:** Install + Offline via Service Worker
- **Realtime:** Chat, fichas e treino ativo via Supabase

## Deploy
Push na `master` → Vercel automático
```

---

### 3. Branch Protection (Opcional — Recomendado)

**Onde:** `Settings` → `Branches` → `Add rule`

```
Branch name pattern: master
☑️ Require a pull request before merging
☑️ Require status checks to pass before merging
  ☑️ Require branches to be up to date before merging
☐ Require signed commits
☐ Require linear history
```

---

### 4. Release Template (para futuras releases)

Criar `.github/release-template.md`:

```markdown
## vX.Y.Z - YYYY-MM-DD

### ✨ Features
- 

### 🐛 Fixes
- 

### 🔧 Chores
- 

### 🧪 Testes
- 29/29 passing
```

---

## ✅ Checklist Pré-Deploy

| Item | Status |
|------|--------|
| `npm test` passa (29/29) | ☐ |
| `node --check app.js` OK | ☐ |
| `node --check training-planner.js` OK | ☐ |
| `git status` limpo | ☐ |
| `git push origin master` | ☐ |
| Vercel deploy READY | ☐ |
| Produção testada (smoke test) | ☐ |

---

## 🔗 Links Úteis

| Serviço | Link |
|---------|------|
| Vercel Dashboard | https://vercel.com/otavioreis409/reis-personal-/deployments |
| GitHub Repo | https://github.com/otavioreis409/reis-personal- |
| Vercel Production | https://reis-personal.vercel.app |
| Supabase Dashboard | https://supabase.com/dashboard/project/umiqeeapylvzuwxpdjtw |

---

## 📝 Notas

- **Não edite** `vercel.json` sem testar local (`npm run dev`)
- **Migrations Supabase**: aplique via SQL Editor no dashboard, não via CLI local
- **Secrets**: configure em Vercel → Settings → Environment Variables (não commite `.env`)
- **Rollback**: `git revert <commit>` + push, ou Vercel → Deployments → "Promote to Production" anterior