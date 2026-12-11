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
