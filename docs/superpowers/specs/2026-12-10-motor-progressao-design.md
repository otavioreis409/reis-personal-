# Spec — Motor de progressão de carga + limpeza da raiz

**Status:** DRAFT · **Data:** 2026-12-10 · **Origem:** brainstorming sobre o openGym

---

## 1. Intent & Why

**O que:** trocar a cópia cega de carga no início do treino por uma regra de double progression que sugere a próxima carga, com o motivo em uma linha.

**Por que agora:** `start()` (app.js:2129) repete o `kg` da última sessão indefinidamente, mesmo quando o aluno bateu o topo da faixa de repetições — a legenda da tela já promete "carga sugerida", mas não existe regra. Além disso, o laço atual pega o **primeiro** treino do histórico com aquele exercício, sem ordenar por data: pode copiar carga de meses atrás.

**Para quem:** aluno, no treino; o treinador se beneficia sem fazer nada.

**Sucesso =** num treino em que todas as séries bateram o topo da faixa, a carga vem `+2,5 kg` e a tela mostra o motivo; em nenhum caso a carga prescrita pelo treinador é sobrescrita.

---

## 2. Goals / Non-Goals / Anti-Goals

| Goals | Non-Goals (agora) | Anti-Goals (falha) |
|---|---|---|
| Sugerir carga por exercício com regra determinística | Regra configurável por exercício (linear, Greyskull, triset) | Sobrescrever `kg` que o treinador digitou |
| Mostrar o motivo da sugestão | Deload automático | Corrigir a carga de aquecimento ou de corrida |
| Corrigir a escolha de "última sessão" (por data) | Sugestão dentro do editor do treinador | Mexer no schema do Supabase ou em migrations |
| Teste unitário da função pura | Incremento por equipamento | Quebrar o prefill quando não há histórico |

---

## 3. Constraints

- **Técnicas:** monolítico; sem build, sem dependência nova; teste no padrão de `tests/student-progress.test.cjs` (fatia a função de `app.js` e roda em `node:vm`).
- **Dados:** nenhum campo novo na ficha; nada de migration. O texto da sugestão é derivado em memória.
- **Produto:** o aluno continua livre para digitar outra carga; sugestão é prefill, não trava.
- **Compatibilidade:** fichas existentes (`{kg, r, rpe, rir}` por série) seguem válidas.

---

## 4. Approaches Considered

| Abordagem | Trade-offs | Por que não |
|---|---|---|
| **A. Regra automática no treino do aluno** | Um ponto de entrada, dado já existente, valor a cada sessão | — |
| B. Sugestão no editor do treinador | Mais alinhado ao coach, mas mexe em cartões densos e rende de mês em mês | A entrega mais valor pelo mesmo esforço |
| C. Regra explícita por exercício (+ deload) | Poder real, UI nova e mais casos | Sem uso que justifique ainda |

**Decisão:** A — e a função pura nasce com o formato que B vai chamar depois.

---

## 5. Design (o "como" decidido)

### 5.1 Regra

Função pura em `app.js`, ao lado de `registrosEvolucao`:

```
sugerirCarga(exercicio, historico, incremento = 2.5)
  → null                                   // sem como decidir
  → { carga: (number|null)[], motivo: string }   // carga[i] vale para exercicio.s[i]
```

1. **Última sessão:** entre os treinos do histórico que contêm o exercício (comparação exata de nome, como hoje), escolher o de maior `d` e, no empate, maior `ini`. Corrige o laço sem ordenação do `start()`.
2. **Séries que contam:** só as registradas (`done === true` ou `rf` numérico > 0) e que não sejam aquecimento (`t === 'A'`). Mesmo critério de `registrosEvolucao`.
3. **Faixa alvo:** lida de `s[i].r` da ficha (`'8-12'` → 8..12; `'10'` → 10..10). Se alguma série ativa não tiver repetições alvo numéricas (ex.: tempo), retorna `null`.
4. **Decisão:** todas as séries que contam ≥ topo → `kg + incremento`, motivo "bateu N reps em K séries". Alguma < mínimo → mantém `kg`, motivo "abaixo do mínimo — revisar com o treinador". Caso contrário → mantém `kg`, motivo "dentro da faixa — tente N reps para subir".
5. **Base da carga:** o `kg` da série de mesmo índice na última sessão (mantém pirâmide). Índice sem série que conte (aquecimento, pulada, inexistente) → `null` para aquela série.
6. **Incremento:** constante `2.5`. Atalho registrado no código: `shortcut: incremento fixo de 2,5 kg, calibrar por equipamento quando houver o campo no catálogo`.

### 5.2 Integração

- Em `start()`: substituir o laço por `sugerirCarga(x, hList)`. Só preencher `s.kg` quando `s.kg` for `0`/vazio (prescrição do treinador manda). Por série, `serieAntiga.kg` do mesmo índice; se `kg` decidido é `null`, deixa como está.
- Guardar o motivo em `x.sugestao` (campo só de exibição; `treinos_ativos` é JSON, ignora campo extra).
- Na linha de sugestão em `renderW()` (app.js:2638): trocar o texto genérico pelo motivo do exercício quando existir.

### 5.3 Testes

Novo `tests/progressao.test.cjs` (adicionado ao script `test` do `package.json`):

1. bateu o topo em todas → `+2,5` e motivo com as reps;
2. dentro da faixa → carga mantida;
3. uma série abaixo do mínimo → carga mantida;
4. sem histórico → `null`;
5. aquecimento (`t:'A'`) não conta nem vira base;
6. série com `kg` prescrito (>0) não é sobrescrita no `start()`;
7. faixa fixa `'10'` → `+2,5` ao atingir 10;
8. repetições não numéricas → `null`;
9. histórico fora de ordem → usa a sessão mais recente (regressão do bug do laço);
10. série pulada (`rf:'0'`/`done:false`) não entra na conta;
11. `start()` preenche a carga sugerida quando a série está sem carga;
12. o cartão do exercício mostra o motivo no lugar do texto genérico.

E2E: reaproveita `e2e/workout.spec.js`; nenhum cenário novo obrigatório.

---

## 6. What's Left to Builder

- [ ] Nome exato da chave de exibição da sugestão (`x.sugestao` é sugestão, não contrato).
- [ ] Redação final dos motivos, dentro do tom dos textos atuais.
- [ ] Como cortar a função no teste (índices de `indexOf`), seguindo `student-progress.test.cjs`.

---

## 7. Mudança acoplada — limpeza da raiz

**O que:** apagar 36 arquivos de uso único: 26 `fix*`/`add_mock*`/`remove_dead_code*`/`find_context*` (codemods já aplicados) e 5 `debug*.txt`/`result.txt`.

**Verificado:** nenhum aparece em `index.html`, `sw.js`, `vercel.json`, `package.json`, `e2e/` ou `tests/`. São scripts que rodavam e editavam `app.js` na mão.

**Risco:** 26 estão rastreados no git (recuperáveis); 10 são cópias posteriores, não rastreadas — descartáveis por serem codemods de uma execução.

**Registro:** uma entrada em `DECISOES.md`.

---

## 8. Approval

**Status:** DRAFT

**Aprovado por:** _______________ **Data:** _______________

**Commit da spec:** _______________
