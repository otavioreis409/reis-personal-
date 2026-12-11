# Motor de Progressão de Carga — Implementation Plan

> **Para workers agentic:** SUB-SKILL OBRIGATÓRIA: use `subagent-driven-development` (recomendado) ou `executing-plans` para implementar este plano task por task. Passos usam checkbox (`- [ ]`).

**Goal:** sugerir a carga da próxima sessão por exercício com double progression, com o motivo visível em uma linha, e limpar os 36 arquivos descartáveis da raiz.

**Architecture:** uma função pura `sugerirCarga()` em `app.js` (ao lado de `registrosEvolucao`) decide a carga por série a partir do histórico; `start()` passa a usá-la no lugar da cópia cega de `kg`, e `exercicioHTML()` exibe o motivo. Zero migration, zero campo novo, zero dependência.

**Tech Stack:** JS vanilla monolítico; testes com `node:test` + `node:vm` (padrão de `tests/student-progress.test.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-10-motor-progressao-design.md`

## Global Constraints

- Sem build, sem dependência nova; `app.js` e `training-planner.js` na raiz.
- Nenhum campo novo na ficha, nenhuma migration Supabase.
- Carga prescrita pelo treinador (`kg > 0`) nunca é sobrescrita.
- Incremento fixo: `2.5` (marcar `shortcut: incremento fixo de 2,5 kg, calibrar por equipamento quando houver o campo no catálogo`).
- `node --check app.js` passa; `npm test` inteiro passa a cada task.
- Commits conventional (`feat:`, `test:`, `chore:`, `docs:`).

## Review Focus

| Input / falha provável | Comportamento esperado | Task |
|---|---|---|
| Ficha com carga já digitada pelo treinador | Preserva o valor; regra só preenche `kg` 0/vazio | 2 |
| Série de aquecimento (`t:'A'`) | Não conta como acerto nem como falha | 1 |
| Exercício por tempo (`r` não numérico) | Carga intocada, sem sugestão | 1 |
| Histórico fora de ordem / sessão antiga primeiro | Decide pela sessão mais recente | 1 |
| Aluno pulou série (`rf:'0'` ou `done:false`) | Série ignorada na decisão | 1 |

---

### Task 1: `sugerirCarga()` pura + testes

**Files:**
- Modify: `app.js` — inserir `faixaReps()` e `sugerirCarga()` imediatamente antes de `function registrosEvolucao(` (hoje app.js:1976)
- Test: `tests/progressao.test.cjs` (novo)
- Modify: `package.json` (`scripts.test`) — passa a rodar `node tests/progressao.test.cjs` no fim

**Interfaces:**
- Consumes: `histórico` no formato `D.treinos[u].h` (`[{d:'2026-12-01', ini, tipo, ex:[{e, s:[{kg, r, rf, t, done}]}]}]`)
- Produces:
  - `faixaReps(r: string) → {min:number, max:number} | null`
  - `sugerirCarga(ex, historico, incremento=2.5) → null | {carga:(number|null)[], motivo:string}` — `carga[i]` corresponde a `ex.s[i]`

- [ ] **Step 1.1: Escrever os testes que falham**

```js
// tests/progressao.test.cjs
const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
function env(){const c=vm.createContext({console,Date,JSON,Number,String,Math,Set});vm.runInContext(source.slice(source.indexOf('function faixaReps('),source.indexOf('function registrosEvolucao(')),c);return code=>JSON.parse(vm.runInContext('JSON.stringify('+code+')',c));}
const sessao=(reps,kg=60)=>({d:'2026-12-01',ex:[{e:'Supino',s:reps.map(rf=>({kg,rf:String(rf),done:true}))}]});
test('bateu o topo em todas as series soma 2,5 kg por serie',()=>{
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'},{r:'8-12'},{r:'8-12'}]},[${JSON.stringify(sessao([12,12,12]))}])`);
  assert.deepEqual(r.carga,[62.5,62.5,62.5]);assert.match(r.motivo,/\+2,5 kg/);assert.match(r.motivo,/bateu 12 reps em 3 séries/);
});
test('dentro da faixa mantem a carga e pede o topo',()=>{
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[${JSON.stringify(sessao([10]))}])`);
  assert.deepEqual(r.carga,[60]);assert.match(r.motivo,/dentro da faixa/i);assert.match(r.motivo,/12 reps/);
});
test('abaixo do minimo mantem a carga e manda revisar',()=>{
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[${JSON.stringify(sessao([5]))}])`);
  assert.deepEqual(r.carga,[60]);assert.match(r.motivo,/revisar/i);
});
test('sem historico nao sugere nada',()=>{
  assert.equal(env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[])`),null);
});
test('aquecimento nao conta como acerto nem vira base de carga',()=>{
  const h=JSON.stringify({d:'2026-12-01',ex:[{e:'Supino',s:[{kg:40,rf:'20',t:'A',done:true},{kg:60,rf:'12',done:true}]}]});
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'},{r:'8-12'}]},[${h}])`);
  assert.deepEqual(r.carga,[null,62.5]);assert.match(r.motivo,/em 1 série/);
});
test('serie pulada ou nao concluida nao entra na conta',()=>{
  const h=JSON.stringify({d:'2026-12-01',ex:[{e:'Supino',s:[{kg:60,rf:'0',done:false},{kg:60,rf:'12',done:true}]}]});
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'},{r:'8-12'}]},[${h}])`);
  assert.deepEqual(r.carga,[null,62.5]);
});
test('alvo fixo sobe ao atingir as repeticoes prescritas',()=>{
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'10'}]},[${JSON.stringify(sessao([10]))}])`);
  assert.deepEqual(r.carga,[62.5]);
});
test('repeticoes nao numericas nao mexem na carga',()=>{
  assert.equal(env()(`sugerirCarga({e:'Prancha',s:[{r:'30s'}]},[{d:'2026-12-01',ex:[{e:'Prancha',s:[{kg:5,rf:'30',done:true}]}]}])`),null);
});
test('a sessao mais recente vence a ordem do historico',()=>{
  const antiga=JSON.stringify(sessao([12,12,12],40));const nova=JSON.stringify(sessao([12,12,12],60));
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[${antiga},${nova}])`);
  assert.equal(r.carga[0],62.5);
});
```

- [ ] **Step 1.2: Rodar e ver falhar**

Run: `node tests/progressao.test.cjs`
Expected: FAIL — `faixaReps is not defined`

- [ ] **Step 1.3: Implementar as duas funções antes de `registrosEvolucao`**

`faixaReps` aceita só `'8-12'` ou `'10'` (regex `^\s*(\d+)\s*(?:-\s*(\d+))?\s*$`); devolve `null` para qualquer outro texto.

`sugerirCarga`:
1. `ex.s` vazio ou alguma faixa `null` → `null`.
2. Sessão-base: filtra o histórico por `x.e === ex.e`, ordena por `d` desc e `ini` desc, pega a primeira.
3. Séries que contam: `t !== 'A'` e (`done === true` ou `rf` numérico > 0). Nenhuma → `null`.
4. Cada série contada usa `alvos[i]` da própria posição na ficha; série de histórico sem posição correspondente na ficha é ignorada.
5. `bateuTudo` = todas as reps ≥ `max` da própria faixa; `abaixo` = alguma < `min`.
6. `carga[i]` = `kg` da série contada de mesmo índice na sessão-base (`+incremento` se `bateuTudo`); série de aquecimento, pulada ou ausente → `null`.
7. Motivo (uma das três, com `,` decimal e singular/plural em "série"):
   - `'+2,5 kg · bateu 12 reps em 3 séries'`
   - `'Dentro da faixa · tente 12 reps para subir'`
   - `'Abaixo do mínimo · mantém a carga e revisa com o treinador'`

- [ ] **Step 1.4: Rodar os testes novos**

Run: `node tests/progressao.test.cjs`
Expected: PASS (9 testes)

- [ ] **Step 1.5: Registrar no `package.json` e rodar a suíte inteira**

`"test": "node tests/training-planner.test.cjs && node tests/student-progress.test.cjs && node tests/share-image.test.cjs && node tests/catalogo-5-dias.test.cjs && node tests/progressao.test.cjs"`

Run: `npm test`
Expected: tudo PASS (29 anteriores + 9 novos)

- [ ] **Step 1.6: Commit**

```bash
git add app.js tests/progressao.test.cjs package.json
git commit -m "feat: sugerirCarga com double progression e testes"
```

---

### Task 2: `start()` usa a sugestão em vez da cópia cega

**Files:**
- Modify: `app.js:2129-2175` (`function start(r, readinessData)`)
- Test: `tests/progressao.test.cjs` (2 testes novos)

**Interfaces:**
- Consumes: `sugerirCarga()`, `faixaReps()` (Task 1); `hist(me)`; `W.ex[i].s[i].kg`
- Produces: `W.ex[i].sugestao` (string, só exibição) e `W.ex[i].s[i].kg` preenchido pela regra

- [ ] **Step 2.1: Escrever os testes de integração que falham**

```js
function envStart(){const c=vm.createContext({console,Date,JSON,Number,String,Math,Set,me:'a',
  hist:()=>[{d:'2026-12-01',ex:[{e:'Supino',s:[{kg:60,rf:'12',done:true}]}]}],hoje:()=>'2026-12-10',
  saveActiveWorkout(){},iniciarCronometro(){},renderW(){},W:null});
  vm.runInContext(source.slice(source.indexOf('function faixaReps('),source.indexOf('function registrosEvolucao(')),c);
  vm.runInContext(source.slice(source.indexOf('function start('),source.indexOf('function abrirRpeInfo(')),c);
  return c;}
test('start preenche a carga sugerida quando a serie nao tem carga',()=>{
  const c=envStart();vm.runInContext(`start({id:1,n:'A',ex:[{e:'Supino',s:[{kg:0,r:'8-12'}]}]})`,c);
  assert.equal(c.W.ex[0].s[0].kg,62.5);assert.match(c.W.ex[0].sugestao,/\+2,5 kg/);
});
test('start nunca sobrescreve a carga prescrita pelo treinador',()=>{
  const c=envStart();vm.runInContext(`start({id:1,n:'A',ex:[{e:'Supino',s:[{kg:40,r:'8-12'}]}]})`,c);
  assert.equal(c.W.ex[0].s[0].kg,40);
});
```

- [ ] **Step 2.2: Rodar e ver falhar**

Run: `node tests/progressao.test.cjs`
Expected: FAIL — `kg` continua 0 (nada preenchido)

- [ ] **Step 2.3: Substituir o laço de cópia (app.js:2144-2170) pela chamada**

Remove o `for(let ant of hList)` inteiro. Para cada `x` com `x.s`: zera `sugestao`, garante `rf`/`rpef` padrão, chama `const sug = sugerirCarga(x, hList)`; se existir, `x.sugestao = sug.motivo` e, para cada índice, `if(kg != null && (s.kg === 0 || s.kg === undefined)) s.kg = kg`.

- [ ] **Step 2.4: Rodar os testes**

Run: `node tests/progressao.test.cjs && npm test`
Expected: PASS (11 no arquivo, suíte inteira verde)

- [ ] **Step 2.5: Commit**

```bash
git add app.js tests/progressao.test.cjs
git commit -m "feat: start usa a carga sugerida pela regra de progressao"
```

---

### Task 3: motivo visível no treino

**Files:**
- Modify: `app.js:2638` (linha de sugestão dentro de `exercicioHTML()`)
- Test: `tests/progressao.test.cjs` (1 teste novo)

**Interfaces:**
- Consumes: `W.ex[xi].sugestao` (Task 2)
- Produces: HTML do cartão de exercício mostrando `x.sugestao` no lugar do texto genérico

- [ ] **Step 3.1: Escrever o teste que falha**

```js
test('cartao do exercicio mostra o motivo da sugestao',()=>{
  const c=vm.createContext({console,Date,JSON,Number,String,Math,Set,
    W:{ex:[{e:'Supino',s:[{kg:62.5,r:'8-12'}],sugestao:'+2,5 kg · bateu 12 reps nas 3 séries'}]},
    descansoDe:v=>Number(v)||90,antSeriesDe:()=>[],esc:s=>String(s),planStudentExtras:()=>'',serieRowHTML:()=>'',notasHTML:()=>''});
  vm.runInContext(source.slice(source.indexOf('function exercicioHTML('),source.indexOf('function blocoHTML(')),c);
  const html=vm.runInContext('exercicioHTML(0)',c);
  assert.match(html,/\+2,5 kg/);assert.doesNotMatch(html,/baseadas no último treino/);
});
```

- [ ] **Step 3.2: Rodar e ver falhar**

Run: `node tests/progressao.test.cjs`
Expected: FAIL — o HTML ainda tem o texto genérico

- [ ] **Step 3.3: Trocar o texto fixo por `x.sugestao`**

No fim da linha 2638: `(💡 ${x.sugestao || 'Carga e repetições sugeridas baseadas no último treino'})`.

- [ ] **Step 3.4: Rodar e passar**

Run: `node tests/progressao.test.cjs && npm test`
Expected: PASS

- [ ] **Step 3.5: Commit**

```bash
git add app.js tests/progressao.test.cjs
git commit -m "feat: mostra o motivo da carga sugerida no treino"
```

---

### Task 4: limpeza da raiz

**Files:**
- Delete: 36 arquivos (lista abaixo)
- Modify: `.gitignore` (uma regra)
- Modify: `DECISOES.md` (entrada nova no topo)

**Interfaces:** nenhuma.

- [ ] **Step 4.1: Confirmar que nada referencia os arquivos**

Run: `Select-String -Path index.html,sw.js,vercel.json,package.json,e2e/*.js,tests/*.cjs -Pattern 'fix-|fix_|debug|result\.txt|add_mock|remove_dead|find_context'`
Expected: só `"test:e2e:debug"` no `package.json` (script do Playwright, não é arquivo)

- [ ] **Step 4.2: Apagar os 36**

```powershell
Remove-Item add_mock_mode.cjs,add_mock_mode2.cjs,debug.txt,debug_match.txt,debug_slice.txt,find_context.cjs,fix-delete-template.cjs,fix-exercise-search.cjs,fix-exercise-search2.cjs,fix-exercise-search3.cjs,fix-exercise-search4.cjs,fix-prescricao-tab.cjs,fix-quotes-final.cjs,fix-quotes-proper.cjs,fix-search-debug.cjs,fix-syntax-quote.cjs,fix_debug.cjs,fix_final10.cjs,fix_final2.cjs,fix_final3.cjs,fix_final4.cjs,fix_final5.cjs,fix_final6.cjs,fix_final7.cjs,fix_final8.cjs,fix_final9.cjs,fix_line.cjs,fix_nav.cjs,fix_tabs.cjs,fix_tabs2.cjs,fix_view.cjs,fix_view.js,fix_view2.cjs,remove_dead_code.cjs,remove_dead_code2.cjs,result.txt
```

- [ ] **Step 4.3: Ignorar a recorrência**

Acrescentar ao `.gitignore`, junto de "Temp files":

```
# Codemods de uma execução (não entram no repo)
/*.cjs
```

- [ ] **Step 4.4: Registrar em `DECISOES.md`** (topo, formato Contexto → Decisão → Consequências → Alternativas): 36 scripts de uma execução + arquivos de debug na raiz; apagados; 26 recuperáveis no git, 10 nunca rastreados; `/*.cjs` ignorado; descartado manter em `scripts/`.

- [ ] **Step 4.5: Verificar que o app não mudou**

Run: `npm test; node --check app.js`
Expected: PASS (nenhum arquivo apagado era carregado)

- [ ] **Step 4.6: Commit**

```bash
git add -A
git commit -m "chore: remove codemods e arquivos de debug da raiz"
```

---

### Task 5: verificação e registro do resultado

**Files:**
- Modify: `CONTEXTO.md`, `TAREFAS.md`, `DECISOES.md` (uma entrada da regra)

- [ ] **Step 5.1: Suíte completa**

Run: `npm test; node --check app.js; npm run lint:css`
Expected: PASS; CSS limpo (nenhum estilo tocado)

- [ ] **Step 5.2: E2E do fluxo de treino**

Run: `npx playwright test e2e/workout.spec.js`
Expected: PASS (ou registrar a falha pré-existente sem mascarar)

- [ ] **Step 5.3: Smoke manual**

Run: `npm run dev` → entrar como aluno → iniciar treino de um exercício com histórico → conferir carga sugerida e o texto do motivo → editar a carga na mão.

- [ ] **Step 5.4: Atualizar docs**

`DECISOES.md`: entrada "Motor de progressão" (Contexto: cópia cega de carga; Decisão: double progression 2,5 kg, prefill só quando `kg` vazio; Consequências: sugestão por exercício sem campo novo; Alternativas: regra configuravel e deload automático).

`CONTEXTO.md` e `TAREFAS.md`: nova contagem de testes e bullet em "Concluídas".

- [ ] **Step 5.5: Commit final**

```bash
git add -A
git commit -m "docs: contexto, tarefas e decisao do motor de progressao"
```

---

## Execution Notes

- Ordem 1→2→3→4→5; 4 e 5 são independentes das demais (podem ir primeiro se o branch precisar estar limpo).
- Nenhuma task toca `training-planner.js`, CSS ou Supabase.
- Rollback: cada task é um commit isolado.
