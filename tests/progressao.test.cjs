// tests/progressao.test.cjs
const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8');
function env(){const c=vm.createContext({console,Date,JSON,Number,String,Math,Set});vm.runInContext(source.slice(source.indexOf('function faixaReps('),source.indexOf('function registrosEvolucao(')),c);return code=>JSON.parse(vm.runInContext('JSON.stringify('+code+')',c));}
const sessao=(reps,kg=60,d='2026-12-01')=>({d,ex:[{e:'Supino',s:reps.map(rf=>({kg,rf:String(rf),done:true}))}]});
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
  const antiga=JSON.stringify(sessao([12,12,12],40,'2026-11-01'));const nova=JSON.stringify(sessao([12,12,12],60,'2026-12-01'));
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[${nova},${antiga}])`);
  assert.equal(r.carga[0],62.5);
});
test('mesmo dia sem ini vence a primeira sessao do array',()=>{
  const nova=JSON.stringify(sessao([12],60)),antiga=JSON.stringify(sessao([12],40));
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[${nova},${antiga}])`);
  assert.equal(r.carga[0],62.5);
});
test('carga zero nao vira base nem recebe incremento',()=>{
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[${JSON.stringify(sessao([12],0))}])`);
  assert.deepEqual(r.carga,[null]);assert.ok(r.motivo);
});
test('faixa invertida nao e aceita',()=>{
  assert.equal(env()(`faixaReps('12-8')`),null);
});
test('sessao de corrida mais recente nao vence a musculacao',()=>{
  const corrida=JSON.stringify({d:'2026-12-02',tipo:'corrida',ex:[{e:'Supino',s:[{kg:80,rf:'12',done:true}]}]});
  const forca=JSON.stringify({d:'2026-12-01',tipo:'musculacao',ex:[{e:'Supino',s:[{kg:60,rf:'12',done:true}]}]});
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'8-12'}]},[${corrida},${forca}])`);
  assert.equal(r.carga[0],62.5);
});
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
test('cartao do exercicio mostra o motivo da sugestao',()=>{
  const c=vm.createContext({console,Date,JSON,Number,String,Math,Set,
    W:{ex:[{e:'Supino',s:[{kg:62.5,r:'8-12'}],sugestao:'+2,5 kg · bateu 12 reps nas 3 séries'}]},
    descansoDe:v=>Number(v)||90,antSeriesDe:()=>[],esc:s=>String(s),planStudentExtras:()=>'',serieRowHTML:()=>'',notasHTML:()=>''});
  vm.runInContext(source.slice(source.indexOf('function exercicioHTML('),source.indexOf('function blocoHTML(')),c);
  const html=vm.runInContext('exercicioHTML(0)',c);
  assert.match(html,/\+2,5 kg/);assert.doesNotMatch(html,/baseadas no último treino/);
});
test('piramide preserva a carga de cada faixa ao subir',()=>{
  const h=JSON.stringify({d:'2026-12-01',ex:[{e:'Supino',s:[{kg:40,rf:'12',done:true},{kg:42.5,rf:'10',done:true},{kg:45,rf:'8',done:true},{kg:47.5,rf:'6',done:true}]}]});
  const r=env()(`sugerirCarga({e:'Supino',s:[{r:'12'},{r:'10'},{r:'8'},{r:'6'}]},[${h}])`);
  assert.deepEqual(r.carga,[42.5,45,47.5,50]);assert.match(r.motivo,/topo da faixa em 4 séries/);
});
test('progressao do treinador impede a sugestao automatica',()=>{
  assert.equal(env()(`sugerirCarga({e:'Supino',progressao:{enabled:true},s:[{r:'8-12'}]},[${JSON.stringify(sessao([12]))}])`),null);
});
test('start com carga prescrita nao grava motivo',()=>{
  const c=envStart();vm.runInContext(`start({id:1,n:'A',ex:[{e:'Supino',s:[{kg:40,r:'8-12'}]}]})`,c);
  assert.equal(c.W.ex[0].s[0].kg,40);assert.equal(c.W.ex[0].sugestao,undefined);
});
test('start sem carga aplicavel nao grava motivo',()=>{
  const c=envStart();c.hist=()=>[{d:'2026-12-01',ex:[{e:'Supino',s:[{kg:0,rf:'12',done:true}]}]}];
  vm.runInContext(`start({id:1,n:'A',ex:[{e:'Supino',s:[{kg:0,r:'8-12'}]}]})`,c);
  assert.equal(c.W.ex[0].s[0].kg,0);assert.equal(c.W.ex[0].sugestao,undefined);
});
test('antSeriesDe usa a sessao mais recente, nao a primeira do historico',()=>{
  const c=vm.createContext({console,Date,JSON,Number,String,Math,Set,me:'a',
    hist:()=>[{d:'2026-11-01',ex:[{e:'Supino',s:[{kg:40,rf:'12'}]}]},{d:'2026-12-01',ex:[{e:'Supino',s:[{kg:60,rf:'12'}]}]}]});
  vm.runInContext(source.slice(source.indexOf('function antSeriesDe('),source.indexOf('function gerarHistoricoExercicioBottomSheet(')),c);
  const s=JSON.parse(vm.runInContext('JSON.stringify(antSeriesDe("Supino"))',c));
  assert.equal(s[0].kg,60);
});
