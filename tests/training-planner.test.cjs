const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function environment(){
  const store=new Map(),listeners={};
  const context=vm.createContext({console,crypto:require('node:crypto').webcrypto,Date,JSON,Number,String,Map,Set,
    document:{addEventListener:(n,f)=>listeners[n]=f,querySelector:()=>null},window:{addEventListener(){},CATALOGO_TREINOS_PRONTOS:[]},
    localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},confirm:()=>true,prompt:()=>null});
  const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
  vm.runInContext(app.slice(app.indexOf('const esc='),app.indexOf('const pagou=')),context);
  vm.runInContext(app.slice(app.indexOf('function montarBlocos('),app.indexOf('const letraEx')),context);
  vm.runInContext(`let currentUser={id:'coach'},coachView=true,open=null,ed=null,edTpl=null,coachTab='treinos',profTab='treinos',alunoParaModelo=null,W=null;
    const D={perfis:{a:{n:'Ana'},b:{n:'Bruno'}},templates:{},rotinas:{},treinos:{},biblioteca:{}};
    const BANCO_EXER=[{n:'Supino',m:'Peitoral',v:''}],DIAS_SEMANA=['Segunda-feira','Terça-feira'];
    const hist=u=>D.treinos[u]?.h||[],rts=u=>D.rotinas[u]?.rt||[],$=()=>null;
    const getAnamneseList=()=>[],linkDaBiblioteca=()=>'',registrarModeloRecente=()=>{};
    let notices=[],writes=[],failFor=null;
    function mostrarAviso(t){notices.push(t)}
    async function savePartial(k,u,data){if(u===failFor)return false;D[k][u]=JSON.parse(JSON.stringify(data));writes.push([k,u]);return true;}
    async function savePartialDelete(k,u){delete D[k][u];return true;}
    function montarBanco(){}
    function viewC(){if(planState&&planState.kind!=='choose')planEditorHTML();}
    function saveActiveWorkout(){}function renderW(){}
    function obterTemplate(id){return D.templates[id]}
    function idTemplateCatalogo(id){return id}
    function templateDoCatalogo(t){return t}
    function fixture(){return {n:'Treino A',tipo:'musculacao',diaSemana:'Segunda-feira',ex:[{e:'Supino',descanso:90,liga:false,s:[{kg:20,r:'8-10',rpe:'8',rir:'2',t:'T'}],alternativas:[{e:'Flexão',kg:0}]}]};}`,context);
  vm.runInContext(app.slice(app.indexOf('async function salvarNaBiblioteca('),app.indexOf('const linkDaBiblioteca =')),context);
  vm.runInContext(fs.readFileSync(path.join(root,'training-planner.js'),'utf8'),context);
  return {run:code=>vm.runInContext(code,context),json:code=>JSON.parse(vm.runInContext('JSON.stringify('+code+')',context))};
}
test('legacy routine becomes independent editable weeks',()=>{
  const e=environment();e.run('var original=fixture();var m=planModel(original);m.rotinas[0].semanas[0].ex[0].s[0].kg=50');
  assert.equal(e.run('original.ex[0].s[0].kg'),20);
  assert.equal(e.run('planValidate(m).errors.length'),0);
});
test('invalid series, dates and missing start prevent release',()=>{
  const e=environment();e.run("var m=planModel(fixture());m.rotinas[0].semanas.push(planClone(m.rotinas[0].semanas[0]));m.rotinas[0].semanas[0].ex[0].s[0].rpe='15'");
  assert.ok(e.run('planValidate(m,true).errors.length')>=2);
});
test('week resolution and availability respect calendar dates',()=>{
  const e=environment();e.run("var r=planRoutine(fixture());r.inicio='2026-11-30';r.fim='2026-12-13';r.semanas.push(planClone(r.semanas[0]));r.semanas[1].ex[0].s[0].kg=25");
  assert.equal(e.run("planResolveRoutine(r,'2026-12-07').ex[0].s[0].kg"),25);
  assert.equal(e.run("planAvailableRoutine(r,'2026-11-29')"),false);
  assert.equal(e.run("planAvailableRoutine(r,'2026-12-14')"),false);
});
test('model publication preserves original and retries only failed student',async()=>{
  const e=environment();e.run("D.templates.t=fixture();alunoParaModelo='a'");
  await e.run("planAction('apply-model',{id:'t'})");e.run("planState.students=['a','b']");
  await e.run("planAction('prepare-apply')");
  e.run("planState.copies.a.rotinas[0].semanas[0].ex[0].s[0].kg=30;planState.review=true;failFor='b'");
  await e.run('planCommit()');
  assert.equal(e.run('D.rotinas.a.rt[0].ex[0].s[0].kg'),30);
  assert.equal(e.run('D.templates.t.ex[0].s[0].kg'),20);
  assert.deepEqual(e.json('planState.done'),['a']);
  e.run('failFor=null');await e.run('planCommit()');
  assert.equal(e.run('D.rotinas.a.rt.length'),1);assert.equal(e.run('D.rotinas.b.rt.length'),1);
});
test('replacement preserves version and other routines',async()=>{
  const e=environment();e.run("var original=fixture();original.id='old';D.rotinas.a={other:'preserve',rt:[original,{...fixture(),id:'other'}]};ed=original;planOpenRoutine('a',ed);planCurrentRoutine().n='Novo nome';planState.review=true");
  await e.run('planCommit()');
  assert.equal(e.run('D.rotinas.a.rt.length'),2);assert.equal(e.run('D.rotinas.a.other'),'preserve');
  assert.equal(e.run('D.rotinas.a.rt[0].versoes[0].ficha.n'),'Treino A');
  assert.equal(e.run('D.rotinas.a.rt[0].n'),'Novo nome');
});
test('from-scratch routine can be reviewed and applied to its student',async()=>{
  const e=environment();e.run("ed=fixture();planOpenRoutine('a',ed)");
  assert.ok(e.run('planEditorHTML()').includes('Aplicar treino ao aluno'));
  await e.run("planAction('apply-current-routine')");
  assert.equal(e.run('planState.review'),true);
  assert.ok(e.run('planEditorHTML()').includes('Salvar e liberar treino'));
  await e.run('planCommit()');
  assert.equal(e.run('D.rotinas.a.rt.length'),1);
  assert.equal(e.run('D.rotinas.a.rt[0].n'),'Treino A');
});
test('same replacement destination twice is rejected without partial write',async()=>{
  const e=environment();e.run("D.templates.t={...fixture(),rotinas:[fixture(),fixture()]};D.rotinas.a={rt:[{...fixture(),id:'old'}]}");
  await e.run("planAction('apply-model',{id:'t',user:'a'})");await e.run("planAction('prepare-apply')");
  e.run("planState.copies.a.rotinas.forEach(r=>r.substitui='old');planState.review=true");await e.run('planCommit()');
  assert.equal(e.run('writes.length'),0);assert.equal(e.run('D.rotinas.a.rt.length'),1);
});
test('model update matches sessions by name after reorder, never by position',async()=>{
  const e=environment();
  e.run("var a={...fixture(),n:'Treino A'},b={...fixture(),n:'Treino B'};D.templates.t={n:'Programa',version:2,rotinas:[b,a]};D.rotinas.a={rt:[{...a,id:'old-a',modeloOrigem:'t',modeloSessao:0,modeloVersao:1},{...b,id:'old-b',modeloOrigem:'t',modeloSessao:1,modeloVersao:1}]}");
  await e.run("planAction('update-model',{id:'t',user:'a'})");await e.run("planAction('prepare-apply')");
  assert.deepEqual(e.json('planState.copies.a.rotinas.map(r=>r.substitui)'),['old-b','old-a']);
});
test('model update does not guess when legacy session names are ambiguous',async()=>{
  const e=environment();
  e.run("var a={...fixture(),n:'Treino A'};D.templates.t={n:'Programa',version:2,rotinas:[a]};D.rotinas.a={rt:[{...a,id:'old-a',modeloOrigem:'t',modeloVersao:1},{...a,id:'old-a2',modeloOrigem:'t',modeloVersao:1}]}");
  await e.run("planAction('update-model',{id:'t',user:'a'})");await e.run("planAction('prepare-apply')");
  assert.equal(e.run('planState.copies.a.rotinas[0].substitui'),undefined);
});
test('draft recovers across state loss without publishing',async()=>{
  const e=environment();e.run("ed=fixture();planOpenRoutine('a',ed);planCurrentRoutine().n='Rascunho';planSaveDraft();planState=null");
  const key=e.run('Object.keys(planReadDrafts())[0]');await e.run(`planAction('restore',{id:${JSON.stringify(key)}})`);
  assert.equal(e.run('planCurrentRoutine().n'),'Rascunho');assert.equal(e.run('writes.length'),0);
});
test('reordering keeps bi-set together and week copy is independent',async()=>{
  const e=environment();e.run("ed=fixture();ed.ex.push({...planClone(ed.ex[0]),e:'Remada',liga:true},{...planClone(ed.ex[0]),e:'Agachamento',liga:false});planOpenRoutine('a',ed)");
  await e.run("planAction('move-down',{x:'0'})");assert.deepEqual(e.json('planExercises().map(x=>x.e)'),['Agachamento','Supino','Remada']);
  await e.run("planAction('add-week')");e.run('planExercises()[0].s[0].kg=99');
  assert.equal(e.run('planCurrentRoutine().semanas[0].ex[0].s[0].kg'),20);
});
test('progression uses upper range, requires effort data and is idempotent',()=>{
  const e=environment();e.run("var x=fixture().ex[0];x.progressao={enabled:true,incremento:2,rpeMax:8};D.treinos.a={h:[{ex:[{e:'Supino',s:[{kg:20,rf:'8',rpef:'8',done:true}]}]}]}");
  assert.equal(e.run('!!planProgression("a",x).values'),false);
  e.run("D.treinos.a.h[0].ex[0].s[0].rf='10'");assert.deepEqual(e.json('planProgression("a",x).values'),[22]);
  e.run('x.s[0].kg=22');assert.equal(e.run('!!planProgression("a",x).values'),false);
  e.run("x.s[0].kg=20;D.treinos.a.h[0].ex[0].s[0].rpef='' ");assert.equal(e.run('!!planProgression("a",x).values'),false);
});
test('student alternative is allowed before any series and records actual exercise',()=>{
  const e=environment();e.run("W={ex:fixture().ex};W.ex[0].s[0].rf='';planHandleInput({type:'change',target:{dataset:{planStudent:'0'},value:'0'}})");
  assert.equal(e.run('W.ex[0].e'),'Flexão');assert.equal(e.run('W.ex[0].originalExercicio'),'Supino');
  e.run("W.ex[0].s[0].done=true;planHandleInput({type:'change',target:{dataset:{planStudent:'0'},value:''}})");
  assert.equal(e.run('W.ex[0].e'),'Flexão');
});
test('preview escapes untrusted names and keeps RIR and instructions',()=>{
  const e=environment();e.run("var m=planModel(fixture());m.rotinas[0].semanas[0].ex[0].e='<img onerror=alert(1)>';m.rotinas[0].semanas[0].ex[0].instrucao='<script>bad</script>'");
  const html=e.run('planPreview(m)');assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;img'));assert.ok(html.includes('RIR 2'));
});
test('no Gemini execution surface remains in shipped app',()=>{
  for(const file of ['app.js','index.html','training-planner.js'])assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'),/gerarTreinoComGemini|modalIA|abrirIA|generativelanguage|GEMINI_MODELO/);
});

test('recipient search filters names without dropping selected students',()=>{
  const e=environment();
  e.run(`var recipientLabels=[{dataset:{planRecipient:'ana alves'},classList:{toggle(k,v){this[k]=v;}}},{dataset:{planRecipient:'bruno lima'},classList:{toggle(k,v){this[k]=v;}}}];var recipientStatus={textContent:''},recipientEmpty={classList:{toggle(k,v){this[k]=v;}}};document.querySelectorAll=s=>s==='[data-plan-recipient]'?recipientLabels:[];document.querySelector=s=>s==='[data-plan-recipient-status]'?recipientStatus:s==='[data-plan-recipient-empty]'?recipientEmpty:null;planState={kind:'choose',model:{n:'Programa'},students:['b']};coachView=true;`);
  assert.match(e.run('planChooseHTML()'),/data-plan-scope="recipient-filter"/);
  e.run("planHandleInput({type:'input',target:{value:'ana',dataset:{planScope:'recipient-filter'}}})");
  assert.equal(e.run('recipientLabels[0].classList["plan-filtered"]'),false);
  assert.equal(e.run('recipientLabels[1].classList["plan-filtered"]'),true);
  assert.equal(e.run('recipientStatus.textContent'),'Selecionados: 1 · Mostrando 1 de 2 alunos');
  e.run("planHandleInput({type:'input',target:{value:'ninguém',dataset:{planScope:'recipient-filter'}}})");
  assert.equal(e.run('recipientEmpty.classList["is-visible"]'),true);
  assert.deepEqual(e.json('planState.students'),['b']);
});

test('bulk selection keeps chosen order and creates independent series',async()=>{
  const e=environment();e.run("BANCO_EXER.push({n:'Remada',m:'Costas'});planOpenModel();planState.picker={query:'',ids:[1,0]}");
  await e.run("planAction('confirm-picker')");
  assert.deepEqual(e.json('planExercises().map(x=>x.e)'),['Remada','Supino']);
  e.run('planExercises()[0].s[0].kg=50');
  assert.equal(e.run('planExercises()[1].s[0].kg'),0);
  assert.equal(e.run('writes.length'),0);
});

test('exercise replacement keeps prescription and leaves source model unchanged',async()=>{
  const e=environment();
  e.run("BANCO_EXER.push({n:'Leg Press',m:'Pernas',v:'video'});D.templates.t=fixture();D.templates.t.ex[0].instrucao='Descer com controle';alunoParaModelo='a'");
  await e.run("planAction('apply-model',{id:'t'})");await e.run("planAction('prepare-apply')");
  await e.run("planAction('replace-ex',{x:'0'})");await e.run("planAction('replace-use',{choice:'1'})");
  assert.equal(e.run('planExercises()[0].e'),'Leg Press');
  assert.equal(e.run('planExercises()[0].descanso'),90);
  assert.equal(e.run('planExercises()[0].s[0].kg'),20);
  assert.equal(e.run('planExercises()[0].s[0].r'),'8-10');
  assert.equal(e.run('planExercises()[0].instrucao'),'Descer com controle');
  assert.equal(e.run('D.templates.t.ex[0].e'),'Supino');
});

test('exercise substitutions save to the shared library and remain visible',async()=>{
  const e=environment();
  e.run("BANCO_EXER.push({n:'Leg Press',m:'Pernas',v:'video'});D.templates.t=fixture();planOpenModel('t')");
  await e.run("planAction('replace-ex',{x:'0'})");
  await e.run("planAction('replace-save',{name:'Leg Press'})");
  assert.deepEqual(e.json('D.biblioteca.supino.substituicoes'),['Leg Press']);
  assert.match(e.run('planReplacementHTML(0)'),/Leg Press/);
});

test('saving exercise video metadata preserves reusable substitutions',async()=>{
  const e=environment();
  e.run("D.biblioteca.supino={n:'Supino',m:'Peitoral',v:'',substituicoes:['Leg Press']}");
  await e.run("salvarNaBiblioteca('Supino','Peitoral','https://example.com/video')");
  assert.deepEqual(e.json('D.biblioteca.supino.substituicoes'),['Leg Press']);
  assert.equal(e.run('D.biblioteca.supino.v'),'https://example.com/video');
});

test('quick series preserves loads and effort, adds unloaded series and rejects invalid counts',async()=>{
  const e=environment();e.run("D.templates.t=fixture();planOpenModel('t');planState.quick={0:{count:3,reps:'12',rest:60}}");
  await e.run("planAction('quick-series',{x:'0'})");
  assert.equal(e.run('planExercises()[0].s[0].kg'),20);
  assert.equal(e.run('planExercises()[0].s[0].rpe'),'8');
  assert.equal(e.run('planExercises()[0].s[2].kg'),0);
  assert.deepEqual(e.json('planExercises()[0].s.map(s=>s.r)'),['12','12','12']);
  assert.equal(e.run('planExercises()[0].descanso'),60);
  e.run('planState.quick={0:{count:0}}');await e.run("planAction('quick-series',{x:'0'})");
  assert.equal(e.run('planExercises()[0].s.length'),3);
});
test('comparison skips unperformed sessions and never presents target reps as actual',()=>{
  const e=environment();e.run("planOpenRoutine('a',fixture());D.treinos.a={h:[{d:'recent',ex:[{e:'Supino',s:[{r:'10'}]}]},{d:'older',ex:[{e:'Supino',s:[{kg:25,r:'10',rf:'8',rpef:'9'},{kg:20,r:'10',done:true}],nota:'<script>bad</script>'}]}]}");
  const html=e.run('planLastExecutionHTML(planExercises()[0])');
  assert.match(html,/older/);assert.doesNotMatch(html,/recent/);assert.match(html,/25 kg × 8/);assert.match(html,/não informado/);assert.doesNotMatch(html,/<script>/);
});

test('buscar in the simple editor opens the exercise library instead of throwing',async()=>{
  const e=environment();
  e.run("D.templates.t=fixture();planOpenModel('t');var opened=[];function abrirBuscaExercicios(i,tpl){opened.push([i,tpl])}");
  await e.run("planAction('search-ex',{x:'0'})");
  assert.deepEqual(e.json('opened'),[[0,false]]);
});
test('series preset applies to the chosen exercise',async()=>{
  const e=environment();
  e.run("D.templates.t=fixture();planOpenModel('t')");
  await e.run("planAction('apply-preset',{x:'0',preset:'hipertrofia'})");
  assert.equal(e.run('planExercises()[0].s.length'),3);
  assert.equal(e.run('planExercises()[0].descanso'),90);
  assert.equal(e.run('planExercises()[0].s[0].r'),'8-12');
});
test('editing a model keeps the prescricao tab so the editor is visible',async()=>{
  const e=environment();
  e.run("D.templates.t=fixture()");
  await e.run("planAction('edit-model',{id:'t'})");
  assert.equal(e.run('coachTab'),'prescricao');
});
