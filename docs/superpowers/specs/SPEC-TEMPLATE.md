# Spec Template — App Personal Trainer

> Use este template para **todo trabalho novo** (feature, fix significativo, refactor). Preencha, submeta ao brainstorming, obtenha aprovação, depois `writing-plans`.

---

## 1. Intent & Why

**O que:** (uma frase)

**Por que agora:** (motivação real — dor, oportunidade, deadline)

**Para quem:** (treinador / aluno / ambos)

**Sucesso =** (métrica ou critério observável)

---

## 2. Goals / Non-Goals / Anti-Goals

| Goals (fazer) | Non-Goals (não fazer agora) | Anti-Goals (falha se acontecer) |
|---------------|----------------------------|----------------------------------|
| -             | -                          | -                                |

---

## 3. Constraints

- **Técnicas:** (stack, APIs, migrations, breaking changes)
- **Produto:** (UX, acessibilidade, performance, offline)
- **Tempo/Recursos:** (prazo, modelo de IA, budget)
- **Dependências:** (Supabase, Vercel, libs externas)

---

## 4. Approaches Considered

| Abordagem | Trade-offs | Por que NÃO |
|-----------|------------|-------------|
| A.        |            |             |
| B.        |            |             |
| **C. (escolhida)** |            | —           |

**Decisão:** Abordagem C — (razão em 1 linha)

---

## 5. Design (o "como" decidido)

### 5.1 Arquitetura / Data Flow
(texto + diagrama ASCII se ajudar)

### 5.2 UI/UX (se aplica)
- States: loading, empty, error, success
- Breakpoints: mobile (≤768px), desktop
- Tokens: usar `tokens.json` (cores, spacing, tipografia)
- Acessibilidade: WCAG AA, focus visible, ARIA, screen reader

### 5.3 API / Supabase / Realtime
- Tables, RLS, functions, channels
- Migrations necessárias (nome do arquivo)

### 5.4 Offline / PWA / Service Worker
- Cache strategy: (CacheFirst, NetworkFirst, StaleWhileRevalidate)
- Install prompt, update flow

### 5.5 Testes
- Unit: (arquivos, casos)
- E2E: (cenários críticos)
- Regression: (o que não quebrar)

---

## 6. What's Left to Builder

- [ ] Decisões de implementação puramente técnicas (nomes de variáveis, estrutura interna)
- [ ] Otimizações não-especificadas
- [ ] Edge cases não cobertos acima

---

## 7. Approval

**Status:** `DRAFT` | `REVIEW` | `APPROVED` | `BLOCKED`

**Aprovado por:** _______________ **Data:** _______________

**Commit da spec:** _______________