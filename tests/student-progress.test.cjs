const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
const source=fs.readFileSync('app.js','utf8');
function env(){const c=vm.createContext({console,Date,Number,String,Math,Set});vm.runInContext(`const norm=s=>String(s).toLowerCase(),fmt=s=>String(s),esc=s=>String(s).replaceAll('<','&lt;'),dt=s=>s;`,c);vm.runInContext(source.slice(source.indexOf('function registrosEvolucao('),source.indexOf('function renderProgressoAluno(')),c);return s=>vm.runInContext(s,c);}
test('history excludes unrecorded prescriptions and includes zero-load completed sets',()=>{const run=env();assert.equal(run(`registrosEvolucao([{d:'2026-11-30',ex:[{e:'Supino',s:[{kg:100,r:'10'},{kg:0,rf:'12',done:true}]}]}],'supino')[0].series.length`),1);});
test('comparison refuses different reps and never falls back to target reps',()=>{const run=env();assert.equal(run(`repsRegistradas({r:'10',done:true})`),null);assert.match(run(`compararExecucoes({series:[{kg:50,rf:'6'}]},{series:[{kg:40,rf:'10'}]})`),/mudaram/);assert.match(run(`compararExecucoes({series:[{kg:50,rf:'10'}]},{series:[{kg:40,rf:'10'}]})`),/40 kg → 50 kg/);});
test('ending rest clears persisted deadline and adding time preserves deadline origin',()=>{const c=vm.createContext({Date:{now:()=>10000},Math,clearInterval(){},window:{},restFim:20000,rest:10,W:{restFim:20000},saveActiveWorkout(){c.saved=JSON.stringify(c.W)},restTick(){}});vm.runInContext(source.slice(source.indexOf('function pararDescanso('),source.indexOf('function retomarDescanso(')),c);vm.runInContext('ajustarDescanso(30)',c);assert.equal(c.W.restFim,50000);vm.runInContext('pararDescanso()',c);assert.equal(c.W.restFim,undefined);assert.equal(c.saved,'{}');});
test('workout finish is reachable and opens an in-app confirmation without native confirm',async()=>{
  const modal={hidden:true,innerHTML:''},button={dataset:{workoutAction:'confirm-finish'},disabled:false,textContent:'Concluir e salvar treino'};
  const c=vm.createContext({W:{tipo:'musculacao',ex:[{s:[{done:false}]}]},finalizacaoEmAndamento:false,$:id=>id==='modalCheckin'?modal:{value:'7'},confirm:()=>{throw Error('native confirm called')},mostrarAviso(){},async concluirFinalizacaoTreino(){c.saved=true;},document:{addEventListener(){}}});
  const requestStart=source.indexOf('function solicitarPseFinalizacao(){'),requestEnd=source.indexOf('async function concluirFinalizacaoTreino(){',requestStart);
  vm.runInContext(source.slice(requestStart,requestEnd),c);
  const actionStart=source.indexOf('async function handleWorkoutActionClick('),actionEnd=source.indexOf('document.addEventListener(\'click\',handleWorkoutActionClick);',actionStart);
  vm.runInContext(source.slice(actionStart,actionEnd),c);
  assert.match(source.slice(source.indexOf('function renderW(){'),source.indexOf('// Voltar do treino:')),/class="workout-actionbar"[\s\S]*data-workout-action="finish"/);
  c.solicitarPseFinalizacao();assert.equal(modal.hidden,false);assert.match(modal.innerHTML,/Nenhuma série foi marcada como feita/);assert.match(modal.innerHTML,/data-workout-action="confirm-finish"/);
  await c.handleWorkoutActionClick({target:{closest:()=>button},preventDefault(){}});
  assert.equal(c.saved,true);assert.equal(button.disabled,true);assert.equal(button.textContent,'Salvando treino…');assert.equal(c.finalizacaoEmAndamento,false);
});
