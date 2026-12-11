# Motor de ProgressÃ£o de Carga â€” Implementation Plan

> **Para workers agentic:** SUB-SKILL OBRIGATÃ“RIA: use `subagent-driven-development` (recomendado) ou `executing-plans` para implementar este plano task por task. Passos usam checkbox (`- [x]`).

**Goal:** sugerir a carga da prÃ³xima sessÃ£o por exercÃ­cio com double progression, com o motivo visÃ­vel em uma linha, e limpar os 36 arquivos descartÃ¡veis da raiz.

**Architecture:** uma funÃ§Ã£o pura `sugerirCarga()` em `app.js` (ao lado de `registrosEvolucao`) decide a carga por sÃ©rie a partir do histÃ³rico; `start()` passa a usÃ¡-la no lugar da cÃ³pia cega de `kg`, e `exercicioHTML()` exibe o motivo. Zero migration, zero campo novo, zero dependÃªncia.

**Tech Stack:** JS vanilla monolÃ­tico; testes com `node:test` + `node:vm` (padrÃ£o de `tests/student-progress.test.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-10-motor-progressao-design.md`

## Global Constraints

- Sem build, sem dependÃªncia nova; `app.js` e `training-planner.js` na raiz.
- Nenhum campo novo na ficha, nenhuma migration Supabase.
- Carga prescrita pelo treinador (`kg > 0`) nunca Ã© sobrescrita.
- Incremento fixo: `2.5` (marcar `shortcut: incremento fixo de 2,5 kg, calibrar por equipamento quando houver o campo no catÃ¡logo`).
- `node --check app.js` passa; `npm test` inteiro passa a cada task.
- Commits conventional (`feat:`, `test:`, `chore:`, `docs:`).

## Review Focus

| Input / falha provÃ¡vel | Comportamento esperado | Task |
|---|---|---|
| Ficha com carga jÃ¡ digitada pelo treinador | Preserva o valor; regra sÃ³ preenche `kg` 0/vazio | 2 |
| SÃ©rie de aquecimento (`t:'A'`) | NÃ£o conta como acerto nem como falha | 1 |
| ExercÃ­cio por tempo (`r` nÃ£o numÃ©rico) | Carga intocada, sem sugestÃ£o | 1 |
| HistÃ³rico fora de ordem / sessÃ£o antiga primeiro | Decide pela sessÃ£o mais recente | 1 |
| Aluno pulou sÃ©rie (`rf:'0'` ou `done:false`) | SÃ©rie ignorada na decisÃ£o | 1 |

---

### Task 1: `sugerirCarga()` pura + testes

**Files:**
- Modify: `app.js` â€” inserir `faixaReps()` e `sugerirCarga()` imediatamente antes de `function registrosEvolucao(` (hoje app.js:1976)
- Test: `tests/progressao.test.cjs` (novo)
- Modify: `package.json` (`scripts.test`) â€” passa a rodar `node tests/progressao.test.cjs` no fim

**Interfaces:**
- Consumes: `histÃ³rico` no formato `D.treinos[u].h` (`[{d:'2026-12-01', ini, tipo, ex:[{e, s:[{kg, r, rf, t, done}]}]}]`)
- Produces:
  - `faixaReps(r: string) â†’ {min:number, max:number} | null`
  - `sugerirCarga(ex, historico, incremento=2.5) â†’ null | {carga:(number|null)[], motivo:string}` â€” `carga[i]` corresponde a `ex.s[i]`

- [x] **Step 1.1: Escrever os testes que falham**

```js
// tests/progressao.test.cjs
const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
function env(){const c=vm.createContext({console,Date,JSON,Number,String,Math,Set});vm.runInContext(source.slice(source.indexOf('function faixaReps('),source.indexOf('function registrosEvolucao(')),c);return code=>JSON.parse(vm.runInContext('JSON.stringify('+code+')',c));}
const sessao=(reps,kg=60)=>({d:'2026-12-01',ex:[{e:'Supino',s:reps.map(rf=>({kg,rf:String(rf),done:true}))}]});
test('bateu o topo em todas as series soma 2,5 kg por serie',()=>{
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'},{r:'8-12'},{r:'8-12'}]},[${JSON.stringify(sessao([12,12,12]))}])`);
  assert.deepEqual(r.carga,[62.5,62.5,62.5]);assert.match(r.motivo,/\+2,5 kg/);assert.match(r.motivo,/bateu 12 reps em 3 sÃ©ries/);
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
  assert.deepEqual(r.carga,[null,62.5]);assert.match(r.motivo,/em 1 sÃ©rie/);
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

- [x] **Step 1.2: Rodar e ver falhar**

Run: `node tests/progressao.test.cjs`
Expected: FAIL â€” `faixaReps is not defined`

- [x] **Step 1.3: Implementar as duas funÃ§Ãµes antes de `registrosEvolucao`**

`faixaReps` aceita sÃ³ `'8-12'` ou `'10'` (regex `^\s*(\d+)\s*(?:-\s*(\d+))?\s*$`); devolve `null` para qualquer outro texto.

`sugerirCarga`:
1. `ex.s` vazio ou alguma faixa `null` â†’ `null`.
2. SessÃ£o-base: filtra o histÃ³rico por `x.e === ex.e`, ordena por `d` desc e `ini` desc, pega a primeira.
3. SÃ©ries que contam: `t !== 'A'` e (`done === true` ou `rf` numÃ©rico > 0). Nenhuma â†’ `null`.
4. Cada sÃ©rie contada usa `alvos[i]` da prÃ³pria posiÃ§Ã£o na ficha; sÃ©rie de histÃ³rico sem posiÃ§Ã£o correspondente na ficha Ã© ignorada.
5. `bateuTudo` = todas as reps â‰¥ `max` da prÃ³pria faixa; `abaixo` = alguma < `min`.
6. `carga[i]` = `kg` da sÃ©rie contada de mesmo Ã­ndice na sessÃ£o-base (`+incremento` se `bateuTudo`); sÃ©rie de aquecimento, pulada ou ausente â†’ `null`.
7. Motivo (uma das trÃªs, com `,` decimal e singular/plural em "sÃ©rie"):
   - `'+2,5 kg Â· bateu 12 reps em 3 sÃ©ries'`
   - `'Dentro da faixa Â· tente 12 reps para subir'`
   - `'Abaixo do mÃ­nimo Â· mantÃ©m a carga e revisa com o treinador'`

- [x] **Step 1.4: Rodar os testes novos**

Run: `node tests/progressao.test.cjs`
Expected: PASS (9 testes)

- [x] **Step 1.5: Registrar no `package.json` e rodar a suÃ­te inteira**

`"test": "node tests/training-planner.test.cjs && node tests/student-progress.test.cjs && node tests/share-image.test.cjs && node tests/catalogo-5-dias.test.cjs && node tests/progressao.test.cjs"`

Run: `npm test`
Expected: tudo PASS (29 anteriores + 9 novos)

- [x] **Step 1.6: Commit**

```bash
git add app.js tests/progressao.test.cjs package.json
git commit -m "feat: sugerirCarga com double progression e testes"
```

---

### Task 2: `start()` usa a sugestÃ£o em vez da cÃ³pia cega

**Files:**
- Modify: `app.js:2129-2175` (`function start(r, readinessData)`)
- Test: `tests/progressao.test.cjs` (2 testes novos)

**Interfaces:**
- Consumes: `sugerirCarga()`, `faixaReps()` (Task 1); `hist(me)`; `W.ex[i].s[i].kg`
- Produces: `W.ex[i].sugestao` (string, sÃ³ exibiÃ§Ã£o) e `W.ex[i].s[i].kg` preenchido pela regra

- [x] **Step 2.1: Escrever os testes de integraÃ§Ã£o que falham**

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

- [x] **Step 2.2: Rodar e ver falhar**

Run: `node tests/progressao.test.cjs`
Expected: FAIL â€” `kg` continua 0 (nada preenchido)

- [x] **Step 2.3: Substituir o laÃ§o de cÃ³pia (app.js:2144-2170) pela chamada**

Remove o `for(let ant of hList)` inteiro. Para cada `x` com `x.s`: zera `sugestao`, garante `rf`/`rpef` padrÃ£o, chama `const sug = sugerirCarga(x, hList)`; se existir, `x.sugestao = sug.motivo` e, para cada Ã­ndice, `if(kg != null && (s.kg === 0 || s.kg === undefined)) s.kg = kg`.

- [x] **Step 2.4: Rodar os testes**

Run: `node tests/progressao.test.cjs && npm test`
Expected: PASS (11 no arquivo, suÃ­te inteira verde)

- [x] **Step 2.5: Commit**

```bash
git add app.js tests/progressao.test.cjs
git commit -m "feat: start usa a carga sugerida pela regra de progressao"
```

---

### Task 3: motivo visÃ­vel no treino

**Files:**
- Modify: `app.js:2638` (linha de sugestÃ£o dentro de `exercicioHTML()`)
- Test: `tests/progressao.test.cjs` (1 teste novo)

**Interfaces:**
- Consumes: `W.ex[xi].sugestao` (Task 2)
- Produces: HTML do cartÃ£o de exercÃ­cio mostrando `x.sugestao` no lugar do texto genÃ©rico

- [x] **Step 3.1: Escrever o teste que falha**

```js
test('cartao do exercicio mostra o motivo da sugestao',()=>{
  const c=vm.createContext({console,Date,JSON,Number,String,Math,Set,
    W:{ex:[{e:'Supino',s:[{kg:62.5,r:'8-12'}],sugestao:'+2,5 kg Â· bateu 12 reps nas 3 sÃ©ries'}]},
    descansoDe:v=>Number(v)||90,antSeriesDe:()=>[],esc:s=>String(s),planStudentExtras:()=>'',serieRowHTML:()=>'',notasHTML:()=>''});
  vm.runInContext(source.slice(source.indexOf('function exercicioHTML('),source.indexOf('function blocoHTML(')),c);
  const html=vm.runInContext('exercicioHTML(0)',c);
  assert.match(html,/\+2,5 kg/);assert.doesNotMatch(html,/baseadas no Ãºltimo treino/);
});
```

- [x] **Step 3.2: Rodar e ver falhar**

Run: `node tests/progressao.test.cjs`
Expected: FAIL â€” o HTML ainda tem o texto genÃ©rico

- [x] **Step 3.3: Trocar o texto fixo por `x.sugestao`**

No fim da linha 2638: `(ðŸ’¡ ${x.sugestao || 'Carga e repetiÃ§Ãµes sugeridas baseadas no Ãºltimo treino'})`.

- [x] **Step 3.4: Rodar e passar**

Run: `node tests/progressao.test.cjs && npm test`
Expected: PASS

- [x] **Step 3.5: Commit**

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

- [x] **Step 4.1: Confirmar que nada referencia os arquivos**

Run: `Select-String -Path index.html,sw.js,vercel.json,package.json,e2e/*.js,tests/*.cjs -Pattern 'fix-|fix_|debug|result\.txt|add_mock|remove_dead|find_context'`
Expected: sÃ³ `"test:e2e:debug"` no `package.json` (script do Playwright, nÃ£o Ã© arquivo)

- [x] **Step 4.2: Apagar os 36**

```powershell
Remove-Item add_mock_mode.cjs,add_mock_mode2.cjs,debug.txt,debug_match.txt,debug_slice.txt,find_context.cjs,fix-delete-template.cjs,fix-exercise-search.cjs,fix-exercise-search2.cjs,fix-exercise-search3.cjs,fix-exercise-search4.cjs,fix-prescricao-tab.cjs,fix-quotes-final.cjs,fix-quotes-proper.cjs,fix-search-debug.cjs,fix-syntax-quote.cjs,fix_debug.cjs,fix_final10.cjs,fix_final2.cjs,fix_final3.cjs,fix_final4.cjs,fix_final5.cjs,fix_final6.cjs,fix_final7.cjs,fix_final8.cjs,fix_final9.cjs,fix_line.cjs,fix_nav.cjs,fix_tabs.cjs,fix_tabs2.cjs,fix_view.cjs,fix_view.js,fix_view2.cjs,remove_dead_code.cjs,remove_dead_code2.cjs,result.txt
```

- [x] **Step 4.3: Ignorar a recorrÃªncia**

Acrescentar ao `.gitignore`, junto de "Temp files":

```
# Codemods de uma execuÃ§Ã£o (nÃ£o entram no repo)
/*.cjs
```

- [x] **Step 4.4: Registrar em `DECISOES.md`** (topo, formato Contexto â†’ DecisÃ£o â†’ ConsequÃªncias â†’ Alternativas): 36 scripts de uma execuÃ§Ã£o + arquivos de debug na raiz; apagados; 26 recuperÃ¡veis no git, 10 nunca rastreados; `/*.cjs` ignorado; descartado manter em `scripts/`.

- [x] **Step 4.5: Verificar que o app nÃ£o mudou**

Run: `npm test; node --check app.js`
Expected: PASS (nenhum arquivo apagado era carregado)

- [x] **Step 4.6: Commit**

```bash
git add -A
git commit -m "chore: remove codemods e arquivos de debug da raiz"
```

---

### Task 5: verificaÃ§Ã£o e registro do resultado

**Files:**
- Modify: `CONTEXTO.md`, `TAREFAS.md`, `DECISOES.md` (uma entrada da regra)

- [x] **Step 5.1: SuÃ­te completa**

Run: `npm test; node --check app.js; npm run lint:css`
Expected: PASS; CSS limpo (nenhum estilo tocado)

- [x] **Step 5.2: E2E do fluxo de treino**

Run: `npx playwright test e2e/workout.spec.js`
Expected: PASS (ou registrar a falha prÃ©-existente sem mascarar)

- [x] **Step 5.3: Smoke manual**

Run: `npm run dev` â†’ entrar como aluno â†’ iniciar treino de um exercÃ­cio com histÃ³rico â†’ conferir carga sugerida e o texto do motivo â†’ editar a carga na mÃ£o.

- [x] **Step 5.4: Atualizar docs**

`DECISOES.md`: entrada "Motor de progressÃ£o" (Contexto: cÃ³pia cega de carga; DecisÃ£o: double progression 2,5 kg, prefill sÃ³ quando `kg` vazio; ConsequÃªncias: sugestÃ£o por exercÃ­cio sem campo novo; Alternativas: regra configuravel e deload automÃ¡tico).

`CONTEXTO.md` e `TAREFAS.md`: nova contagem de testes e bullet em "ConcluÃ­das".

- [x] **Step 5.5: Commit final**

```bash
git add -A
git commit -m "docs: contexto, tarefas e decisao do motor de progressao"
```

---

## Execution Notes

- Ordem 1â†’2â†’3â†’4â†’5; 4 e 5 sÃ£o independentes das demais (podem ir primeiro se o branch precisar estar limpo).
- Nenhuma task toca `training-planner.js`, CSS ou Supabase.
- Rollback: cada task Ã© um commit isolado.
