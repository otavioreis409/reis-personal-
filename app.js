const SUPABASE_URL = 'https://umiqeeapylvzuwxpdjtw.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_0sq330oSNF_gGj-3Aq3-Og_9wfnV9yj';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
});
let realtimeChannels = {};
let realtimeRefreshQueue = Promise.resolve();
let activeWorkoutSyncTimer = null;
let activeWorkoutPendingSnapshot;
let activeWorkoutWriteQueue = Promise.resolve();
let activeWorkoutSyncFailed = false;
const activeWorkoutsRealtime = new Map();

// Notification state
let notificationPermissionGranted = false;
let workoutNotificationTimers = [];

// Request notification permission
async function solicitarPermissaoNotificacao(){
  if(!('Notification' in window)) return false;
  if(Notification.permission === 'granted'){
    notificationPermissionGranted = true;
    return true;
  }
  if(Notification.permission === 'denied') return false;
  
  const permission = await Notification.requestPermission();
  notificationPermissionGranted = permission === 'granted';
  return notificationPermissionGranted;
}

// Schedule workout notifications based on user's schedule
function agendarNotificacoesTreino(){
  if(!notificationPermissionGranted) return;
  
  // Clear existing timers
  workoutNotificationTimers.forEach(t => clearTimeout(t));
  workoutNotificationTimers = [];
  
  const rotinas = rts(me);
  if(!rotinas.length) return;
  
  const agora = new Date();
  const diaSemana = ['dom','seg','ter','qua','qui','sex','sab'][new Date().getDay()];
  
  rotinas.forEach(r => {
    if(!r.diaSemana) return;
    if(!norm(r.diaSemana).startsWith(diaSemana)) return;
    
    // Schedule notification 30 minutes before workout
    // Assuming workout starts at 19:00 by default
    const treinoHora = 19; // 19:00
    const treinoMin = 0;
    
    const agora = new Date();
    const treinoTime = new Date();
    treinoTime.setHours(treinoHora, treinoMin, 0, 0);
    
    const diffMs = treinoTime.getTime() - agora.getTime() - 30 * 60 * 1000; // 30 min before
    
    if(diffMs > 0 && diffMs < 24 * 60 * 60 * 1000){
      const timer = setTimeout(() => {
        if(Notification.permission === 'granted'){
          new Notification('Hora do treino!', {
            body: `Hora de ${W?.n || 'treinar'}! ⏰`,
            icon: '/icons/icon-192.png',
            badge: '/icons/badge-72.png',
            vibrate: [200, 100, 200],
            tag: 'treino-' + r.id,
            requireInteraction: true,
            data: { treinoId: r.id }
          });
        }
      }, diffMs);
      
      workoutNotificationTimers.push(timer);
    }
  });
}

// Initialize notifications on app load
async function inicializarNotificacoes(){
  if(!('Notification' in window)) return;
  
  if(Notification.permission === 'granted'){
    notificationPermissionGranted = true;
    agendarNotificacoesTreino();
  } else if(Notification.permission !== 'denied'){
    // Ask after a short delay to not block UI
    setTimeout(async () => {
      const granted = await solicitarPermissaoNotificacao();
      if(granted) agendarNotificacoesTreino();
    }, 5000);
  }
}

// Register service worker
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js')
    .then(reg => console.log('SW registered:', reg.scope))
    .catch(err => console.error('SW registration failed:', err));
}
supabaseClient.auth.onAuthStateChange(event => {
  if(event==='PASSWORD_RECOVERY') setTimeout(abrirModalNovaSenha,0);
  if(event==='SIGNED_OUT'){
    cleanupRealtime();
    activeWorkoutsRealtime.clear();
    if(activeWorkoutSyncTimer) clearTimeout(activeWorkoutSyncTimer);
    activeWorkoutSyncTimer = null;
    activeWorkoutPendingSnapshot = undefined;
  }
});

const $=id=>document.getElementById(id);
// Spell UI Bars Spinner, adapted without React. Accessible label stays on button.
function spellSpinnerHTML(){
 return '<span class="spell-spinner" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</span>';
}
async function copiarLinkComFeedback(b, link){
 if(b.disabled) return;
 const original=b.innerHTML;
 b.disabled=true;b.setAttribute('aria-busy','true');
 b.innerHTML=spellSpinnerHTML()+'Copiando…';
 try{
  if(!navigator.clipboard) throw new Error('Clipboard unavailable');
  await navigator.clipboard.writeText(link);
  b.innerHTML='✓ Link copiado';b.classList.add('spell-copied');
  mostrarAviso('Link copiado para a área de transferência.');
 }catch(e){
  b.innerHTML=original;
  mostrarAviso('Não foi possível copiar. Tente novamente no navegador.');
 }finally{
  b.removeAttribute('aria-busy');
  setTimeout(()=>{b.innerHTML=original;b.classList.remove('spell-copied');b.disabled=false;},1500);
 }
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(Math.round(n*10)/10).toString().replace('.',','),e1=(l,r)=>r<=1?l:l*(1+r/30);
const serieFeita=s=>String(s.rf)!=='0';
const descansoDe=v=>{const n=parseInt(v);return Number.isFinite(n)&&n>=0?n:90};
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const dt=d=>d?d.split('-').reverse().slice(0,2).join('/'):'--/--';
const dtFull=d=>d?d.split('-').reverse().join('/'):'Data não registrada';
const work=s=>s.filter(x=>x.t!=='A');
const slugify=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const hoje=(t=Date.now())=>{const d=new Date(t);return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const mesAt=()=>hoje().slice(0,7);
const repsDe=s=>parseFloat(s.rf!==undefined&&s.rf!==''?s.rf:(s.r||0))||0;
const volW=w=>w.ex.reduce((t,x)=>t+work(x.s).reduce((b,s)=>b+(s.kg||0)*repsDe(s),0),0);
const novaSerie=()=>({kg:0,r:'10',rpe:'',rir:''});
const novoEx=()=>({e:'',v:'',liga:false,descanso:90,s:[novaSerie(),novaSerie(),novaSerie()]});
const novoExRun=(e='',dist='',zona='Z2')=>({e,dist,zona});
const pagou=(u,m)=>Boolean(D.financeiro&&D.financeiro[u]&&D.financeiro[u][m]);

const BANCO_EXER_PADRAO = [
  { n: "Supino Reto com Barra", m: "Peitoral", v: "https://www.youtube.com/watch?v=rT7DgCr-3pg" },
  { n: "Supino Reto com Halteres", m: "Peitoral", v: "https://www.youtube.com/watch?v=VmB1G1K7v94" },
  { n: "Supino Inclinado com Barra", m: "Peitoral", v: "https://www.youtube.com/watch?v=DbFgADq_Gug" },
  { n: "Supino Inclinado com Halteres", m: "Peitoral", v: "https://www.youtube.com/watch?v=5xPuvmUnzZ8" },
  { n: "Crucifixo na Polia (Crossover)", m: "Peitoral", v: "https://www.youtube.com/watch?v=taI4XduLlvA" },
  { n: "Puxada Alta na Polia (Frente)", m: "Costas", v: "https://www.youtube.com/watch?v=CAwf7n6Luuc" },
  { n: "Remada Curvada com Barra", m: "Costas", v: "https://www.youtube.com/watch?v=vT2GjY_Umpw" },
  { n: "Remada Baixa na Polia", m: "Costas", v: "https://www.youtube.com/watch?v=GZbfZ033f74" },
  { n: "Levantamento Terra Tradicional", m: "Costas", v: "https://www.youtube.com/watch?v=op9kVnSso6Q" },
  { n: "Agachamento Livre com Barra", m: "Pernas", v: "https://www.youtube.com/watch?v=aclHkVaku9U" },
  { n: "Leg Press 45º", m: "Pernas", v: "https://www.youtube.com/watch?v=IZxyjW7MPJQ" },
  { n: "Cadeira Extensora", m: "Pernas", v: "https://www.youtube.com/watch?v=m0FOsZ5V6yA" },
  { n: "Mesa Flexora", m: "Pernas", v: "https://www.youtube.com/watch?v=ELOCsopsiUA" },
  { n: "Stiff com Barra", m: "Pernas", v: "https://www.youtube.com/watch?v=1uDiWbluSE0" },
  { n: "Búlgaro com Halteres", m: "Pernas", v: "https://www.youtube.com/watch?v=2C-4rj7v0v4" },
  { n: "Elevação Pélvica na Máquina", m: "Glúteos", v: "https://www.youtube.com/watch?v=SE_2rvL-4aA" },
  { n: "Elevação Lateral com Halteres", m: "Ombros", v: "https://www.youtube.com/watch?v=3VscugTfxzo" },
  { n: "Desenvolvimento com Halteres", m: "Ombros", v: "https://www.youtube.com/watch?v=qE_mksG3q9U" },
  { n: "Rosca Direta com Barra Reta", m: "Bíceps", v: "https://www.youtube.com/watch?v=ykJmrZ5v0Oo" },
  { n: "Rosca Martelo com Halteres", m: "Bíceps", v: "https://www.youtube.com/watch?v=7j6w0f64c6s" },
  { n: "Tríceps Testa com Barra W", m: "Tríceps", v: "https://www.youtube.com/watch?v=d_KZxkY_0cM" },
  { n: "Tríceps na Polia com Corda", m: "Tríceps", v: "https://www.youtube.com/watch?v=vB9X-4oU3L0" }
];

const DIAS_SEMANA = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo', 'Livre / Outro'];
const linkValido = v => /^https?:\/\//i.test((v || '').trim());

let BANCO_EXER = BANCO_EXER_PADRAO;
let sincronizacaoCatalogoEmAndamento = false;
function montarBanco(){
  const mapa = new Map(BANCO_EXER_PADRAO.map(x => [slugify(x.n), x]));
  Object.entries(D.biblioteca || {}).forEach(([k, x]) => mapa.set(k, { ...(mapa.get(k) || {}), ...x }));
  BANCO_EXER = [...mapa.values()];
}
async function sincronizarCatalogoExercicios(){
  if(!isLoaded || !coachView || sincronizacaoCatalogoEmAndamento) return;
  sincronizacaoCatalogoEmAndamento = true;
  try{
    const resposta = await fetch(new URL('banco-exercicios/exercicios.json', document.baseURI), { cache: 'no-cache' });
    if(!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();
    const registros = Array.isArray(dados?.biblioteca) ? dados.biblioteca
      : dados?.biblioteca && typeof dados.biblioteca === 'object' ? Object.values(dados.biblioteca)
      : Array.isArray(dados) ? dados : null;
    if(!registros) throw new Error('Formato de catálogo inválido.');
    let adicionados = 0;
    for(const registro of registros){
      const nome = String(registro?.n || registro?.nome || registro?.name || '').trim();
      const chave = slugify(nome);
      if(!chave || D.biblioteca[chave]) continue;
      const item = {
        ...registro,
        n: nome,
        m: String(registro.m || registro.grupoMuscular || registro.grupo || 'Outros'),
        v: String(registro.v || registro.video || '')
      };
      if(!await savePartial('biblioteca', chave, item)){
        console.error('A sincronização do catálogo foi interrompida ao salvar:', nome);
        break;
      }
      adicionados++;
    }
    montarBanco();
    if(adicionados) console.info(`${adicionados} exercício(s) do catálogo foram associados à biblioteca.`);
    else console.info('Catálogo de exercícios conferido; nenhum exercício novo para associar.');
  }catch(e){ console.error('Não foi possível sincronizar o catálogo de exercícios:', e); }
  finally{ sincronizacaoCatalogoEmAndamento = false; }
}
async function salvarNaBiblioteca(n, m, v){
  const k = slugify(n || '');
  if(!k) return;
  const atual = BANCO_EXER.find(x => slugify(x.n) === k);
  const item = { ...(D.biblioteca[k] || {}), n: atual ? atual.n : n.trim(), m: m || (atual && atual.m) || 'Outros', v: v !== undefined ? v : ((atual && atual.v) || '') };
  if(atual && atual.m === item.m && (atual.v || '') === item.v) return true;
  if(!await savePartial('biblioteca', k, item)) return false;
  montarBanco();
  return true;
}
const linkDaBiblioteca = nome => { const b = BANCO_EXER.find(x => slugify(x.n) === slugify(nome || '')); return (b && b.v) || ''; };
async function sincronizarLinks(lista){
  lista.forEach(x => { if(x.e.trim() && !linkValido(x.v)) x.v = linkDaBiblioteca(x.e); });
  for(const x of lista) if(x.e.trim() && linkValido(x.v) && !await salvarNaBiblioteca(x.e, x.m, x.v.trim())) return false;
  return true;
}
async function migrarBibliotecaLocal(){
  if(!isLoaded) return;
  try {
    const antigo = JSON.parse(localStorage.getItem('reis_banco_exer') || 'null');
    if(!Array.isArray(antigo)) return;
    const base = new Set(BANCO_EXER_PADRAO.map(x => slugify(x.n)));
    let migracaoCompleta = true;
    for(const x of antigo){
      const k = slugify(x.n || '');
      if(k && !base.has(k) && !D.biblioteca[k]){
        D.biblioteca[k] = { n: x.n, m: x.m || 'Outros', v: x.v || '' };
        if(!await savePartial('biblioteca', k, D.biblioteca[k])){
          migracaoCompleta = false;
          break;
        }
      }
    }
    if(migracaoCompleta) localStorage.removeItem('reis_banco_exer');
    montarBanco();
  } catch(e){ console.error('Erro ao migrar biblioteca local', e); }
}

let D = {
  perfis:{}, treinos:{}, rotinas:{}, coment:{}, checks:{},
  anamnese:{}, anamneseHabilitada:{},
  corrida:{}, habitos:{},
  cooper:{}, cooperHabilitado:{},
  templates:{}, financeiro:{}, avisosCoach:{}, biblioteca:{},
  mensagens:{},
  rankingHabilitado:{}, grupos:{}, convites:{}
};
let isLoaded = false;
let exclusaoAlunoPendente = null;
let D_cloudSnapshot = {};

const urlParams = new URLSearchParams(window.location.search);
let urlAluno = null;
let me = '';
let currentUser = null;
let currentProfile = null;
let emailAluno = '';
let modoCriarConta = false;
function acharAlunoPorEmail(email, perfis){
  email = String(email || '').trim().toLowerCase();
  if(!email) return null;
  perfis = perfis || D.perfis || {};
  return Object.keys(perfis).find(k => String((perfis[k] || {}).email || '').trim().toLowerCase() === email) || null;
}

let coachView = false, coachTab = 'equipe', tab = 0, W = null, tk = null, rest = 0, ed = null, edTpl = null, open = null, cooperFormAberto = false, finalizacaoEmAndamento = false;
let filtroMusculoAtual = 'Todos', exBuscaIdx = 0, exBuscaTpl = false;
let filtroAlunosBusca = '';
let filtroAlunosStatus = 'todos';
let alunosScroll = 0, alunoParaModelo = null;
let filtroTemplatesBusca = '', filtroTemplatesObjetivo = 'todos', filtroTemplatesNivel = 'todos';
let filtroTemplatesDias = 'todos', filtroTemplatesEquipamento = 'todos';
let abaTemplatesAtual = 'catalogo', templateExpandido = '';
let cloudSaveStatus = 'saved', cloudSavePending = 0, cloudSaveFailed = false;
let chatStatus = {}, chatSending = {};
const cloudSaveLabels = {saving:'Salvando…',saved:'Dados salvos',error:'Falha ao salvar'};
// Perfil do aluno (sub-abas) e controle de seções recolhidas
let profTab = 'resumo', profHistLim = 5, perfilMesOffset = 0;
const detAbertos = new Set();
document.addEventListener('toggle', e => {
  const d = e.target;
  if(d.tagName !== 'DETAILS' || !d.dataset.k) return;
  d.open ? detAbertos.add(d.dataset.k) : detAbertos.delete(d.dataset.k);
}, true);
const detAttr = k => `data-k="${k}" ${detAbertos.has(k) ? 'open' : ''}`;
function setProfTab(t){
  profTab = t;
  if(t === 'chat' && open && D.avisosCoach && D.avisosCoach[open]){
    delete D.avisosCoach[open];
    savePartial('avisosCoach', open, null);
  }
  viewC();
}

function getAnamneseList(u){
  const raw = D.anamnese && D.anamnese[u];
  if(!raw) return [];
  if(Array.isArray(raw)) return raw;
  const dataIso = raw.d || hoje(raw.data);
  return [{ ...raw, d: dataIso }];
}

function calcImcInfo(alt, peso){
  const altNum = parseFloat(alt);
  const pesoNum = parseFloat(peso);
  if(altNum > 0 && pesoNum > 0){
    const imc = pesoNum / (altNum * altNum);
    let classif = '';
    if(imc < 18.5) classif = 'Abaixo do peso';
    else if(imc < 25) classif = 'Peso normal';
    else if(imc < 30) classif = 'Sobrepeso';
    else classif = 'Obesidade';
    return { val: imc, text: fmt(imc) + ' (' + classif + ')' };
  }
  return { val: 0, text: '–' };
}

function calcularPacesCooper(alunoId){
  const ultimo = ((D.cooper && D.cooper[alunoId]) || [])[0];
  if(!ultimo) return null;
  const vMps = ultimo.dist / 720;
  if(vMps <= 0) return null;
  const paceSecKm = 1000 / vMps;
  const fmtPace = sec => Math.floor(sec / 60) + ':' + String(Math.round(sec % 60)).padStart(2, '0') + ' min/km';
  const out = { distUltimo: ultimo.dist, dataUltimo: ultimo.d };
  Object.entries({Z1:1.35, Z2:1.20, Z3:1.08, Z4:1.00, Z5:0.90}).forEach(([z, f]) => out[z] = fmtPace(paceSecKm * f));
  return out;
}

/* ===== Sugestões de treino de corrida baseadas no Cooper ===== */
function gerarSugestoesCorridaCooper(alunoId){
  const paces = calcularPacesCooper(alunoId);
  if(!paces) return null;
  const cooper = ((D.cooper && D.cooper[alunoId]) || [])[0];
  const vo2 = cooper ? cooper.vo2 : 0;
  let nivel = 'iniciante';
  if(vo2 >= 50) nivel = 'avancado';
  else if(vo2 >= 42) nivel = 'intermediario';
  else if(vo2 >= 35) nivel = 'basico';

  const nivelTexto = { iniciante:'Iniciante', basico:'Básico', intermediario:'Intermediário', avancado:'Avançado' }[nivel];
  const vo2Txt = vo2 > 0 ? fmt(vo2) : '–';

  const planos = {
    iniciante: [
      { nome:'Caminhada + Corrida Leve', blocos:[{e:'Aquecimento caminhada',dist:'5 min',zona:'Z1'},{e:'Corrida leve contínua',dist:'10 min',zona:'Z2'},{e:'Volta à calma caminhada',dist:'5 min',zona:'Z1'}], obs:`Pace Z2 ref.: ${paces.Z2}` },
      { nome:'Corrida Regenerativa', blocos:[{e:'Aquecimento',dist:'5 min',zona:'Z1'},{e:'Corrida regenerativa contínua',dist:'15 min',zona:'Z1'},{e:'Desaquecimento',dist:'3 min',zona:'Z1'}], obs:`Pace Z1 ref.: ${paces.Z1}` },
      { nome:'Corrida Progressiva Iniciante', blocos:[{e:'Aquecimento',dist:'5 min',zona:'Z1'},{e:'Corrida aeróbica',dist:'12 min',zona:'Z2'},{e:'Trecho mais forte',dist:'3 min',zona:'Z3'},{e:'Desaquecimento',dist:'5 min',zona:'Z1'}], obs:`Alterne Z2 (${paces.Z2}) e Z3 (${paces.Z3})` }
    ],
    basico: [
      { nome:'Corrida Aeróbica Base', blocos:[{e:'Aquecimento',dist:'5 min',zona:'Z1'},{e:'Corrida aeróbica contínua',dist:'20 min',zona:'Z2'},{e:'Desaquecimento',dist:'5 min',zona:'Z1'}], obs:`Pace Z2 ref.: ${paces.Z2}` },
      { nome:'Fartlek Básico', blocos:[{e:'Aquecimento',dist:'5 min',zona:'Z1'},{e:'Fartlek: alterne 2min fácil / 1min forte',dist:'18 min',zona:'Z2'},{e:'Desaquecimento',dist:'5 min',zona:'Z1'}], obs:`Alterne Z2 (${paces.Z2}) e Z3 (${paces.Z3})` },
      { nome:'Long Run Leve', blocos:[{e:'Aquecimento',dist:'5 min',zona:'Z1'},{e:'Long run aeróbico',dist:'30 min',zona:'Z2'},{e:'Desaquecimento',dist:'5 min',zona:'Z1'}], obs:`Pace confortável: ${paces.Z2}` }
    ],
    intermediario: [
      { nome:'Tempo Run', blocos:[{e:'Aquecimento',dist:'10 min',zona:'Z1'},{e:'Corrida no limiar (Tempo)',dist:'20 min',zona:'Z3'},{e:'Desaquecimento',dist:'10 min',zona:'Z1'}], obs:`Pace limiar ref.: ${paces.Z3}` },
      { nome:'Intervalado 4×4', blocos:[{e:'Aquecimento',dist:'10 min',zona:'Z1'},{e:'Intervalo 1 – alta intensidade',dist:'4 min',zona:'Z4'},{e:'Intervalo 2 – alta intensidade',dist:'4 min',zona:'Z4'},{e:'Intervalo 3 – alta intensidade',dist:'4 min',zona:'Z4'},{e:'Intervalo 4 – alta intensidade',dist:'4 min',zona:'Z4'},{e:'Desaquecimento',dist:'10 min',zona:'Z1'}], obs:`Pace Z4 ref.: ${paces.Z4} · rec. 3 min Z1 entre blocos` },
      { nome:'Corrida Progressiva', blocos:[{e:'Aquecimento',dist:'5 min',zona:'Z1'},{e:'1º terço aeróbico',dist:'10 min',zona:'Z2'},{e:'2º terço moderado',dist:'10 min',zona:'Z3'},{e:'3º terço forte',dist:'10 min',zona:'Z4'},{e:'Desaquecimento',dist:'5 min',zona:'Z1'}], obs:`Pace final Z4: ${paces.Z4}` }
    ],
    avancado: [
      { nome:'Vo2máx Intervalado 5×3', blocos:[{e:'Aquecimento',dist:'10 min',zona:'Z1'},{e:'Bloco 1 – VO2máx',dist:'3 min',zona:'Z5'},{e:'Bloco 2 – VO2máx',dist:'3 min',zona:'Z5'},{e:'Bloco 3 – VO2máx',dist:'3 min',zona:'Z5'},{e:'Bloco 4 – VO2máx',dist:'3 min',zona:'Z5'},{e:'Bloco 5 – VO2máx',dist:'3 min',zona:'Z5'},{e:'Desaquecimento',dist:'10 min',zona:'Z1'}], obs:`Pace Z5 ref.: ${paces.Z5} · rec. 3 min Z1 entre blocos` },
      { nome:'Long Run com Surge', blocos:[{e:'Aquecimento',dist:'10 min',zona:'Z1'},{e:'Long run aeróbico',dist:'30 min',zona:'Z2'},{e:'Surge – aceleração 5×1 min',dist:'10 min',zona:'Z4'},{e:'Desaquecimento',dist:'10 min',zona:'Z1'}], obs:`Base Z2 (${paces.Z2}) · Surge Z4 (${paces.Z4})` },
      { nome:'Corrida Tempo + Fartlek', blocos:[{e:'Aquecimento',dist:'10 min',zona:'Z1'},{e:'Tempo run',dist:'15 min',zona:'Z3'},{e:'Recuperação',dist:'5 min',zona:'Z1'},{e:'Fartlek livre',dist:'10 min',zona:'Z3'},{e:'Desaquecimento',dist:'10 min',zona:'Z1'}], obs:`Pace tempo: ${paces.Z3} · fartlek: ${paces.Z3}~${paces.Z4}` }
    ]
  };

  return { nivel, nivelTexto, vo2Txt, paces, planos: planos[nivel] };
}

// Cache global de planos Cooper – evita passar JSON inline no onclick
const _cooperPlanosCache = {};

function htmlSugestoesCooper(alunoId){
  const dados = gerarSugestoesCorridaCooper(alunoId);
  if(!dados) return `<div class="mu" style="padding:8px 0; font-size:0.84rem">⚠️ Nenhum teste de Cooper registrado para este aluno. Habilite e registre o teste para ver sugestões personalizadas de corrida.</div>`;

  _cooperPlanosCache[alunoId] = dados.planos;

  const zonaCor = {Z1:'#6B7280',Z2:'#22C55E',Z3:'#3B82F6',Z4:'#F59E0B',Z5:'#EF4444'};

  let h = `<div style="background:var(--acc-t); border-radius:12px; padding:10px 14px; margin-bottom:12px; font-size:0.84rem">
    <b style="color:var(--acc)">🏃 Cooper: ${dados.vo2Txt} ml/kg/min · Nível ${dados.nivelTexto}</b>
    <div class="mu" style="margin-top:4px">Z1: ${dados.paces.Z1} · Z2: ${dados.paces.Z2} · Z3: ${dados.paces.Z3} · Z4: ${dados.paces.Z4} · Z5: ${dados.paces.Z5}</div>
  </div>`;

  dados.planos.forEach((plano, idx) => {
    const safeId = alunoId.replace(/[^a-z0-9_]/gi, '_');
    h += `<details class="cooper-suggestion" name="cooper" ${detAttr('cooper_' + idx)}>
      <summary><h4 style="display:inline">📋 Sugestão ${idx + 1}: ${esc(plano.nome)}</h4>
        <span class="mu" style="font-size:0.78rem"> · ${plano.blocos.length} blocos ▼</span></summary>
      <div class="mu" style="font-size:0.78rem; margin:8px 0">💡 ${esc(plano.obs)}</div>`;
    plano.blocos.forEach(b => {
      h += `<div class="run-block">
        <div><b>${esc(b.e)}</b> <span class="mu">· ${esc(b.dist)}</span></div>
        <span class="zone-badge" style="background:${zonaCor[b.zona] || 'var(--acc)'}22; color:${zonaCor[b.zona] || 'var(--acc)'}; border:1px solid ${zonaCor[b.zona] || 'var(--acc)'}44">${b.zona}</span>
      </div>`;
    });
    h += `<button class="btn s t" style="margin-top:10px; width:100%" onclick="abrirModalDiaCorridaSugerida('${safeId}',${idx})">➕ Adicionar à ficha do aluno</button>`;
    h += `</details>`;
  });
  return h;
}

function abrirModalDiaCorridaSugerida(alunoIdSafe, planIdx){
  const planos = _cooperPlanosCache[alunoIdSafe] || _cooperPlanosCache[open];
  if(!planos || !planos[planIdx]){ alert('Plano não encontrado. Reabra o aluno e tente novamente.'); return; }
  const plano = planos[planIdx];
  const alunoId = open;

  const modal = $('modalCheckin');
  modal.innerHTML = `
    <div class="modal-box">
      <h3 style="color:var(--acc); margin-bottom:6px">🏃 Adicionar Treino de Corrida</h3>
      <p class="mu" style="margin-bottom:4px; font-size:0.85rem">Rotina: <b style="color:var(--tx)">${esc(plano.nome)}</b></p>
      <p class="mu" style="margin-bottom:14px; font-size:0.82rem">${plano.blocos.length} blocos · escolha o dia da semana:</p>

      <label class="mu" style="font-size:0.75rem">Dia da semana recomendado</label>
      <select class="t" id="selDiaCorridaSug" style="margin-top:4px; margin-bottom:16px">
        ${['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo']
          .map(d => `<option value="${d}">${d}</option>`).join('')}
      </select>

      <div style="display:flex; gap:8px">
        <button class="btn t" onclick="confirmarCriarRotinaSugerida('${esc(alunoId)}',${planIdx})">✅ Adicionar à ficha</button>
        <button class="btn g" onclick="$('modalCheckin').hidden=true">Cancelar</button>
      </div>
    </div>`;
  modal.hidden = false;
}

async function confirmarCriarRotinaSugerida(alunoId, planIdx){
  const planos = _cooperPlanosCache[alunoId] || _cooperPlanosCache[open];
  if(!planos || !planos[planIdx]){ alert('Erro ao recuperar o plano.'); return; }
  const plano = planos[planIdx];
  const dia = $('selDiaCorridaSug') ? $('selDiaCorridaSug').value : 'Segunda-feira';
  $('modalCheckin').hidden = true;

  const r = planWithVersion(planRoutine({
    id: Date.now() + Math.random(),
    tipo: 'corrida',
    n: plano.nome,
    diaSemana: dia,
    ex: plano.blocos.map(b => ({ e: b.e, dist: b.dist, zona: b.zona }))
  }));
  const anterior = D.rotinas[alunoId] || { rt: [] };
  const atualizada = { ...anterior, rt: [...(anterior.rt || []), r] };
  if(!await savePartial('rotinas', alunoId, atualizada)){
    alert('Não foi possível salvar a sugestão. Verifique a conexão e tente novamente.');
    return;
  }
  alert(`✅ Treino "${plano.nome}" adicionado para ${D.perfis[alunoId]?.n || 'o aluno'} — ${dia}!`);
  view();
}

/* ===== Tempo por relógio real (resiste a tela bloqueada / aba em segundo plano) ===== */
let restFim = 0, audioCtx = null, wakeLock = null;
let somOn = localStorage.getItem('reis_som') !== '0';
let vibracaoOn = localStorage.getItem('reis_vibracao') === '1';

/* ===== Timer de exercício por tempo ===== */
const exTimers = {};

function parseTempo(rTxt){
  if(!rTxt) return null;
  const t = String(rTxt).trim().toLowerCase();
  const soMin = t.match(/^(\d+)\s*(min|m)\s*(?:(\d+)\s*(?:seg?|s|sec))?$/);
  if(soMin) return parseInt(soMin[1]) * 60 + (parseInt(soMin[3]) || 0);
  const soSeg = t.match(/^(\d+)\s*(seg?|s|sec)$/);
  if(soSeg) return parseInt(soSeg[1]);
  const mmss2 = t.match(/^(\d+):(\d+)$/);
  if(mmss2) return parseInt(mmss2[1]) * 60 + parseInt(mmss2[2]);
  return null;
}

function chaveTimer(xi, si){ return xi + '_' + si; }

function concluirExTimer(xi, si, totalSeg){
  const ch = chaveTimer(xi, si);
  pararExTimer(xi, si);
  const serie = W && W.ex[xi] && W.ex[xi].s[si];
  if(serie && !serie.done){
    serie.done = true;
    saveActiveWorkout();
  }
  const el = document.getElementById('extimer_' + ch);
  if(el){
    el.className = 'ex-timer concluido';
    el.innerHTML = `<span>✅ Tempo concluído!</span><button onclick="resetExTimer(${xi},${si},${totalSeg})">↺ Reiniciar</button>`;
    const linha = el.closest('.sr');
    if(linha){
      linha.classList.add('d');
      const feito = linha.querySelector('.ck');
      if(feito){ feito.setAttribute('aria-pressed','true'); feito.setAttribute('aria-label','Série concluída'); }
    }
  }
  if(somOn)bip(2);if(vibracaoOn)try{navigator.vibrate&&navigator.vibrate([300,100,300]);}catch(e){}
}

function iniciarExTimer(xi, si, totalSeg){
  const ch = chaveTimer(xi, si);
  pararExTimer(xi, si);
  const fim = Date.now() + totalSeg * 1000;
  exTimers[ch] = { fim, seg: totalSeg };
  exTimers[ch].interval = setInterval(() => {
    const timer = exTimers[ch];
    if(!timer) return;
    const restante = Math.ceil((timer.fim - Date.now()) / 1000);
    if(restante <= 0){
      concluirExTimer(xi, si, totalSeg);
      return;
    }
    const el = document.getElementById('extimer_' + ch);
    if(!el){ pararExTimer(xi, si); return; }
    el.className = 'ex-timer ativo';
    el.innerHTML = `<span>⏱ ${mmss(restante)}</span><button class="stop" onclick="pararExTimer(${xi},${si});document.getElementById('extimer_${ch}').className='ex-timer';document.getElementById('extimer_${ch}').innerHTML=timerHTMLIdle(${xi},${si},${totalSeg})">⏹ Parar</button>`;
  }, 500);
  const el = document.getElementById('extimer_' + ch);
  if(el){
    const restante = Math.ceil((fim - Date.now()) / 1000);
    el.className = 'ex-timer ativo';
    el.innerHTML = `<span>⏱ ${mmss(restante)}</span><button class="stop" onclick="pararExTimer(${xi},${si});document.getElementById('extimer_${ch}').className='ex-timer';document.getElementById('extimer_${ch}').innerHTML=timerHTMLIdle(${xi},${si},${totalSeg})">⏹ Parar</button>`;
  }
}

function pararExTimer(xi, si){
  const ch = chaveTimer(xi, si);
  if(exTimers[ch] && exTimers[ch].interval) clearInterval(exTimers[ch].interval);
  delete exTimers[ch];
}

function resetExTimer(xi, si, totalSeg){
  const ch = chaveTimer(xi, si);
  pararExTimer(xi, si);
  if(W && W.ex[xi] && W.ex[xi].s[si]){
    W.ex[xi].s[si].done = false;
    saveActiveWorkout();
  }
  const el = document.getElementById('extimer_' + ch);
  if(el){
    el.className = 'ex-timer';
    el.innerHTML = timerHTMLIdle(xi, si, totalSeg);
    const linha = el.closest('.sr');
    if(linha){
      linha.classList.remove('d');
      const feito = linha.querySelector('.ck');
      if(feito){ feito.setAttribute('aria-pressed','false'); feito.setAttribute('aria-label','Concluir série'); }
    }
  }
}

function timerHTMLIdle(xi, si, totalSeg){
  return `<span>⏱ ${mmss(totalSeg)}</span><button class="start" onclick="iniciarExTimer(${xi},${si},${totalSeg})">▶ Iniciar</button>`;
}

function durAtual(){ return W && W.ini ? Math.max(0, Math.floor((Date.now() - W.ini) / 1000)) : (W ? (W.dur || 0) : 0); }

function iniciarCronometro(){
  clearInterval(tk);
  if(W && !W.ini){ W.ini = Date.now() - (W.dur || 0) * 1000; saveActiveWorkout(); }
  const tick = () => { if(!W) return; W.dur = durAtual(); const el = $('wt-t'); if(el) el.textContent = mmss(W.dur); };
  tick();
  tk = setInterval(tick, 1000);
  pedirWakeLock();
}

function pararDescanso(){ clearInterval(window.restTimer); restFim = 0; rest = 0; if(W){delete W.restFim;saveActiveWorkout();} }
function ajustarDescanso(delta){
  if(!restFim) return;
  restFim = Math.max(Date.now() + 1000, restFim + delta * 1000);
  if(W){ W.restFim = restFim; saveActiveWorkout(); }
  restTick();
}
function retomarDescanso(){
  if(!W || !W.restFim || W.restFim <= Date.now()){ if(W) delete W.restFim; return; }
  restFim = W.restFim; rest = Math.ceil((restFim - Date.now()) / 1000);
  clearInterval(window.restTimer); window.restTimer = setInterval(restTick, 500);
}
function pararSessao(){
  clearInterval(tk);
  pararDescanso();
  Object.keys(exTimers).forEach(ch => {
    if(exTimers[ch] && exTimers[ch].interval) clearInterval(exTimers[ch].interval);
    delete exTimers[ch];
  });
  soltarWakeLock();
}

function restTick(){
  if(!restFim) return;
  const falta = Math.ceil((restFim - Date.now()) / 1000);
  if(falta <= 0){
    const atraso = Date.now() - restFim;
    clearInterval(window.restTimer); restFim = 0; rest = 0; if(W){delete W.restFim;saveActiveWorkout();}
    if(atraso < 3000) avisarFimDescanso();
    const barra = document.querySelector('#w .rest');
    if(barra){ barra.innerHTML = '<span style="padding-right:12px">✅ Descanso acabou!</span>'; setTimeout(() => { if(!rest) barra.remove(); }, 2500); }
  } else {
    rest = falta;
    const el = $('rest-t'); if(el) el.textContent = 'Descanso: ' + mmss(falta);
  }
}

function prepararAudio(){
  try{
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    if(!audioCtx) audioCtx = new AC();
    if(audioCtx.state === 'suspended') audioCtx.resume();
  }catch(e){}
}
function bip(vezes = 3){
  if(!audioCtx) return;
  try{
    if(audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + 0.02;
    for(let i = 0; i < vezes; i++){
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = i === vezes - 1 ? 1175 : 880;
      o.connect(g); g.connect(audioCtx.destination);
      const ini = t0 + i * 0.22;
      g.gain.setValueAtTime(0.0001, ini);
      g.gain.exponentialRampToValueAtTime(0.4, ini + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ini + 0.17);
      o.start(ini); o.stop(ini + 0.2);
    }
  }catch(e){}
}
function avisarFimDescanso(){
  if(vibracaoOn)try{if(navigator.vibrate)navigator.vibrate([250,120,250]);}catch(e){}
  if(somOn)bip();
}
function alternarSom(){
  somOn=!somOn;localStorage.setItem('reis_som',somOn?'1':'0');
  if(somOn)prepararAudio();
  const b=$('btnSom');if(b){b.textContent=somOn?'Som ligado':'Som desligado';b.setAttribute('aria-pressed',String(somOn));}
}
function alternarVibracao(){
  vibracaoOn=!vibracaoOn;localStorage.setItem('reis_vibracao',vibracaoOn?'1':'0');
  const b=$('btnVibracao');if(b){b.textContent=vibracaoOn?'Vibração ligada':'Vibração desligada';b.setAttribute('aria-pressed',String(vibracaoOn));}
}

let pedindoWL = false;
async function pedirWakeLock(){
  try{
    if(!W || document.hidden || wakeLock || pedindoWL || !('wakeLock' in navigator)) return;
    pedindoWL = true;
    const lock = await navigator.wakeLock.request('screen');
    pedindoWL = false;
    if(!W){ lock.release(); return; }
    wakeLock = lock;
    lock.addEventListener('release', () => { if(wakeLock === lock) wakeLock = null; });
  }catch(e){ pedindoWL = false; wakeLock = null; }
}
function soltarWakeLock(){ try{ if(wakeLock) wakeLock.release(); }catch(e){} wakeLock = null; }

document.addEventListener('visibilitychange', () => {
  if(document.hidden || !W) return;
  const el = $('wt-t'); if(el){ W.dur = durAtual(); el.textContent = mmss(W.dur); }
  restTick();
  pedirWakeLock();
});
function mostrarTelaLogin(){
  if(document.getElementById('loginOverlay')){ document.getElementById('loginOverlay').style.display='flex'; return; }
  const ov = document.createElement('div');
  ov.id = 'loginOverlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:24px';
  ov.innerHTML = `<div style="width:100%;max-width:360px">
    <h1 style="font-family:var(--fd);font-size:2rem;font-weight:800;color:var(--pri);text-align:center;margin-bottom:4px">Reis <span style="color:var(--tx)">Personal</span></h1>
    <p style="text-align:center;color:var(--mu);margin-bottom:24px;font-size:.9rem">Entre com seu e-mail e senha. Alunos precisam ser cadastrados pelo treinador.</p>
    <input class="t" id="loginEmail" type="email" autocomplete="email" placeholder="Seu e-mail" aria-label="Seu e-mail" style="margin-bottom:8px">
    <input class="t" id="loginSenha" type="password" autocomplete="current-password" placeholder="Senha" aria-label="Senha" style="margin-bottom:8px">
    <input class="t" id="loginNome" type="text" autocomplete="name" placeholder="Seu nome" aria-label="Seu nome" style="margin-bottom:8px;display:none">
    <div id="loginErro" role="alert" style="color:var(--danger);font-size:.82rem;margin-bottom:10px;display:none"></div>
    <button class="btn t" id="btnEntrar" style="margin:10px 0;width:100%">Entrar</button>
    <button class="btn g" id="btnAlternarCriar" style="width:100%">Primeiro acesso / criar conta</button>
    <button class="btn g" id="btnRecuperarSenha" style="width:100%;margin-top:8px">Esqueci minha senha</button>
  </div>`;
  document.body.appendChild(ov);
  const erro = document.getElementById('loginErro');
  const mostrarErro = msg => { erro.textContent=msg; erro.style.display='block'; };
  const entrar = async () => {
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginSenha').value;
    const nome = document.getElementById('loginNome').value.trim();
    const btn = document.getElementById('btnEntrar');
    erro.style.display='none';
    if(!email || !password){ mostrarErro('Informe seu e-mail e senha.'); return; }
    if(modoCriarConta && (!nome || password.length<8)){ mostrarErro(!nome?'Informe seu nome.':'Use uma senha com pelo menos 8 caracteres.'); return; }
    if(btn.disabled) return;
    btn.disabled=true; btn.setAttribute('aria-busy','true'); btn.innerHTML=spellSpinnerHTML()+(modoCriarConta?'Criando conta…':'Entrando…');
    try{
      if(modoCriarConta){
        const result=await supabaseClient.auth.signUp({email,password,options:{data:{name:nome},emailRedirectTo:window.location.origin+window.location.pathname}});
        if(result.error) throw result.error;
        if(!result.data.session){ mostrarErro('Conta criada. Confirme o link enviado ao seu e-mail e depois entre no app.'); return; }
      } else {
        const result=await supabaseClient.auth.signInWithPassword({email,password});
        if(result.error) throw result.error;
      }
      await carregarSessaoAtual();
      ov.remove();
    } catch(e){
      console.error('Erro de autenticação Supabase',e);
      const msg=String(e.message||'');
      mostrarErro(/over_email_send_rate_limit|email rate limit exceeded/i.test(msg)?'O Supabase atingiu o limite de envio de e-mails. O treinador precisa configurar o SMTP para liberar a confirmação. Esta tentativa não criou a conta.':/invalid login credentials/i.test(msg)?'E-mail ou senha incorretos.':/already registered/i.test(msg)?'Este e-mail já tem uma conta. Entre com sua senha.':msg||'Não foi possível autenticar. Tente novamente.');
    } finally { btn.disabled=false; btn.removeAttribute('aria-busy'); btn.textContent=modoCriarConta?'Criar conta':'Entrar'; }
  };
  document.getElementById('btnEntrar').onclick=entrar;
  document.getElementById('btnAlternarCriar').onclick=()=>{
    modoCriarConta=!modoCriarConta;
    document.getElementById('loginNome').style.display=modoCriarConta?'block':'none';
    document.getElementById('loginSenha').autocomplete=modoCriarConta?'new-password':'current-password';
    document.getElementById('btnEntrar').textContent=modoCriarConta?'Criar conta':'Entrar';
    document.getElementById('btnAlternarCriar').textContent=modoCriarConta?'Voltar para entrar':'Primeiro acesso / criar conta';
    erro.style.display='none';
  };
  document.getElementById('btnRecuperarSenha').onclick=async()=>{
    const email=document.getElementById('loginEmail').value.trim().toLowerCase();
    if(!email){mostrarErro('Digite seu e-mail para receber a recuperação.');return;}
    const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
    if(error) mostrarErro(error.message); else mostrarErro('Se a conta existir, enviaremos um link para redefinir a senha.');
  };
  ov.addEventListener('keydown',e=>{if(e.key==='Enter') entrar();});
}

async function carregarSessaoAtual(){
  const {data:{session},error:sessionError}=await supabaseClient.auth.getSession();
  if(sessionError) throw sessionError;
  if(!session){ currentUser=null; currentProfile=null; isLoaded=false; mostrarTelaLogin(); return false; }
  currentUser=session.user;
  const [{data:profile,error:profileError},{data:payload,error:dataError}]=await Promise.all([
    supabaseClient.rpc('reis_get_current_profile'),supabaseClient.rpc('reis_get_app_data')
  ]);
  if(profileError) throw profileError;
  if(dataError) throw dataError;
  currentProfile=profile; emailAluno=profile.email||session.user.email||''; me=profile.app_key; coachView=profile.role==='trainer'; urlAluno=coachView?null:(profile.name||'aluno');
  Object.keys(D).forEach(k=>D[k]={...(payload?.[k]||{})});
  if(coachView){
    const {data:students,error:studentsError}=await supabaseClient.rpc('reis_get_students');
    if(studentsError)throw studentsError;
    D.perfis=students||{};
  }else if(profile.profile){ D.perfis={...(D.perfis||{}),[me]:profile.profile}; }
  D_cloudSnapshot=JSON.parse(JSON.stringify(D)); isLoaded=true;
  if(localStorage.getItem('reis_pend_' + me)) await sincronizarTreinoPendente();
  $('seg').style.display=coachView?'':'none';
  montarBanco(); if(coachView){ await migrarBibliotecaLocal(); await sincronizarCatalogoExercicios(); }
  const chaveTreinoAtivo='reis_supabase_treino_ativo_'+me;
  const savedW=localStorage.getItem(chaveTreinoAtivo);
  if(savedW&&!W){try{
    const parsed=JSON.parse(savedW);
    if(parsed&&parsed.ex){
      const jaFinalizado=parsed.id!==undefined&&hist(me).some(h=>String(h.id)===String(parsed.id));
      if(jaFinalizado) limparTreinoAtivo();
      else {W=parsed;if(W.ini&&W.ult&&Date.now()-W.ult>3*3600*1000)W.ini=Date.now()-(W.ult-W.ini);iniciarCronometro();retomarDescanso();renderW();}
    }
  }catch(e){console.error('Erro ao restaurar treino ativo',e);}}
  view(); mostrarBtnInstalar();
  if(supabaseClient?.realtime){
    initRealtime().catch(error=>console.error('[Realtime] Falha ao iniciar após autenticação',error));
  }
  return true;
}

async function loadFromCloud(){
  try{
    await carregarSessaoAtual();
  }
  catch(e){console.error('Erro ao carregar dados do Supabase',e);alert('Não foi possível abrir sua conta. Confira o login e tente novamente. Nenhum dado foi salvo.');if(!currentUser)mostrarTelaLogin();}
}

// ============================================
// REALTIME SUBSCRIPTIONS (produção)
// ============================================

function subscribeRealtime(channel, label){
  return channel.subscribe((status, error) => {
    if(status === 'SUBSCRIBED') console.info(`[Realtime] ${label}: conectado`);
    else if(status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') console.error(`[Realtime] ${label}: ${status}`, error || '');
    else if(status === 'CLOSED') console.info(`[Realtime] ${label}: desconectado`);
  });
}

async function refreshRealtimeSections(studentKey, eventType){
  if(!isLoaded || !studentKey || !['chat','routine'].includes(eventType)) return;
  const sections = eventType === 'chat' ? ['mensagens','avisosCoach'] : ['rotinas'];
  realtimeRefreshQueue = realtimeRefreshQueue.catch(()=>{}).then(async()=>{
    const mensagensAntes = (D.mensagens?.[studentKey] || []).map(m => String(m.id ?? `${m.data||''}|${m.de||''}|${m.texto||''}`));
    const {data,error} = await supabaseClient.rpc('reis_get_app_data');
    if(error) throw error;
    for(const section of sections){
      if(!D[section]) D[section] = {};
      if(!D_cloudSnapshot[section]) D_cloudSnapshot[section] = {};
      if(Object.prototype.hasOwnProperty.call(data?.[section] || {}, studentKey)){
        const value = JSON.parse(JSON.stringify(data[section][studentKey]));
        D[section][studentKey] = value;
        D_cloudSnapshot[section][studentKey] = JSON.parse(JSON.stringify(value));
      }else{
        delete D[section][studentKey];
        delete D_cloudSnapshot[section][studentKey];
      }
    }
    const novaMensagemCoach = eventType === 'chat' && !coachView
      && (D.mensagens?.[studentKey] || []).some(m => m.de === 'treinador' && !mensagensAntes.includes(String(m.id ?? `${m.data||''}|${m.de||''}|${m.texto||''}`)));
    if(coachView && (ed || edTpl || planState)) return;
    view();
    if(novaMensagemCoach) mostrarAviso('Nova mensagem do treinador.');
  }).catch(error=>console.error('[Realtime] Falha ao atualizar dados da conversa/ficha',error));
  return realtimeRefreshQueue;
}

function applyActiveWorkoutRow(row, renderCoach=true){
  if(!row?.student_key) return false;
  if(!coachView && row.aluno_id === currentUser?.id && localStorage.getItem('reis_supabase_treino_ativo_clear_' + me) && row.active) return false;
  const oldRow = activeWorkoutsRealtime.get(row.student_key);
  if(oldRow && Date.parse(oldRow.updated_at || 0) > Date.parse(row.updated_at || 0)) return false;
  activeWorkoutsRealtime.set(row.student_key, row);
  if(coachView){
    if(renderCoach && !(ed || edTpl || planState)) view();
    return true;
  }
  if(row.aluno_id !== currentUser?.id) return true;
  const atualizadoRemoto = Date.parse(row.updated_at || 0) || 0;
  const atualizadoLocal = Number(W?.ult || W?.ini || 0);
  if(atualizadoRemoto <= atualizadoLocal) return true;
  if(row.active && row.payload && Array.isArray(row.payload.ex)){
    W = JSON.parse(JSON.stringify(row.payload));
    localStorage.setItem('reis_supabase_treino_ativo_' + me, JSON.stringify(W));
    iniciarCronometro();
    retomarDescanso();
    renderW();
  }else if(!row.active && W){
    W = null;
    pararSessao();
    localStorage.removeItem('reis_supabase_treino_ativo_' + me);
    $('w').hidden = true;
    view();
  }
  return true;
}

async function carregarTreinosAtivosCoach(userId){
  const {data,error} = await supabaseClient.from('treinos_ativos')
    .select('aluno_id,student_key,payload,active,updated_at')
    .eq('trainer_id', userId);
  if(error) throw error;
  (data || []).forEach(row=>applyActiveWorkoutRow(row,false));
  if(!(ed || edTpl || planState)) view();
}

async function carregarTreinoAtivoAluno(userId){
  if(localStorage.getItem('reis_supabase_treino_ativo_clear_' + me)){
    queueActiveWorkoutSave(null, true);
    return;
  }
  const {data,error} = await supabaseClient.from('treinos_ativos')
    .select('aluno_id,student_key,payload,active,updated_at')
    .eq('aluno_id', userId)
    .maybeSingle();
  if(error) throw error;
  if(data){
    if(W && data.active && Number(W.ult || W.ini || 0) > Number(data.payload?.ult || data.payload?.ini || 0)){
      queueActiveWorkoutSave(W, true);
      return;
    }
    if(W && !data.active && Number(W.ult || W.ini || 0) > (Date.parse(data.updated_at || 0) || 0)){
      queueActiveWorkoutSave(W, true);
      return;
    }
    applyActiveWorkoutRow(data);
    return;
  }
  if(W) queueActiveWorkoutSave(W, true);
}

async function initRealtime(){
  const userId = currentUser?.id;
  if(!userId || !supabaseClient?.realtime) return;
  cleanupRealtime();
  const eventFilter = coachView
    ? `trainer_auth_id=eq.${userId}`
    : `student_auth_id=eq.${userId}`;
  const eventsChannel = supabaseClient.channel(`reis-events:${userId}`)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'reis_realtime_events', filter: eventFilter
    }, payload => {
      const event = payload.new;
      if(event?.student_key && event?.event_type) refreshRealtimeSections(event.student_key, event.event_type);
    });

  const workoutFilter = coachView
    ? `trainer_id=eq.${userId}`
    : `aluno_id=eq.${userId}`;
  const workoutChannel = supabaseClient.channel(`reis-active-workout:${userId}`)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'treinos_ativos', filter: workoutFilter
    }, payload => applyActiveWorkoutRow(payload.new));

  realtimeChannels = {
    eventsChannel: subscribeRealtime(eventsChannel, 'eventos de chat/ficha'),
    workoutChannel: subscribeRealtime(workoutChannel, 'treino ativo')
  };
  try{
    if(coachView) await carregarTreinosAtivosCoach(userId);
    else await carregarTreinoAtivoAluno(userId);
  }catch(error){
    console.error('[Realtime] Não foi possível carregar o treino ativo',error);
  }
}

function cleanupRealtime(){
  Object.values(realtimeChannels).forEach(channel=>{
    try{
      if(channel) Promise.resolve(supabaseClient.removeChannel(channel)).catch(error=>console.warn('[Realtime] Falha ao fechar canal',error));
    }catch(error){ console.warn('[Realtime] Falha ao fechar canal',error); }
  });
  realtimeChannels = {};
}

function persistirTreinoAtivoRemoto(payload){
  activeWorkoutWriteQueue = activeWorkoutWriteQueue.catch(()=>{}).then(async()=>{
    if(!isLoaded || coachView || !currentUser) return;
    const {error} = await supabaseClient.rpc('reis_save_active_workout',{p_payload:payload});
    if(error) throw error;
    activeWorkoutSyncFailed = false;
    if(payload === null) localStorage.removeItem('reis_supabase_treino_ativo_clear_' + me);
  }).catch(error=>{
    console.error('[Realtime] Falha ao sincronizar treino ativo',error);
    if(!activeWorkoutSyncFailed) mostrarAviso('O treino continua salvo neste aparelho, mas não sincronizou ao vivo. Confira a conexão.');
    activeWorkoutSyncFailed = true;
  });
  return activeWorkoutWriteQueue;
}

function queueActiveWorkoutSave(payload, immediate=false){
  if(!currentUser || coachView || !isLoaded) return;
  const clearKey = 'reis_supabase_treino_ativo_clear_' + me;
  if(payload === null) localStorage.setItem(clearKey, '1');
  else localStorage.removeItem(clearKey);
  activeWorkoutPendingSnapshot = payload === null ? null : JSON.parse(JSON.stringify(payload));
  if(activeWorkoutSyncTimer) clearTimeout(activeWorkoutSyncTimer);
  const send = ()=>{
    if(activeWorkoutSyncTimer) clearTimeout(activeWorkoutSyncTimer);
    activeWorkoutSyncTimer = null;
    const snapshot = activeWorkoutPendingSnapshot;
    activeWorkoutPendingSnapshot = undefined;
    persistirTreinoAtivoRemoto(snapshot);
  };
  if(immediate) send();
  else activeWorkoutSyncTimer = setTimeout(send, 350);
}

document.addEventListener('visibilitychange',()=>{
  if(document.hidden && activeWorkoutPendingSnapshot !== undefined) queueActiveWorkoutSave(activeWorkoutPendingSnapshot,true);
});

async function save(){
  if(!isLoaded || !coachView) return false;
  beginCloudSave();
  try{
    const {error}=await supabaseClient.rpc('reis_save_app_data',{p_payload:D});
    if(error) throw error;
    D_cloudSnapshot=JSON.parse(JSON.stringify(D)); finishCloudSave(true); return true;
  }catch(e){console.error('Erro ao salvar dados no Supabase',e);finishCloudSave(false);avisarFalhaAoSalvar();return false;}
}

function updateCloudSaveStatus(status){
  cloudSaveStatus=status;
  document.querySelectorAll('[data-cloud-status]').forEach(el=>{
    el.dataset.cloudStatus=status;
    const label=el.querySelector('[data-cloud-status-label]');
    if(label) label.textContent=cloudSaveLabels[status];
  });
}
function cloudStatusHTML(className){return `<div class="${className}" data-cloud-status="${cloudSaveStatus}" role="status" aria-live="polite"><span class="coach-sync-dot" aria-hidden="true"></span><span data-cloud-status-label>${cloudSaveLabels[cloudSaveStatus]}</span></div>`;}
function beginCloudSave(){if(!cloudSavePending) cloudSaveFailed=false;cloudSavePending++;updateCloudSaveStatus('saving');}
function finishCloudSave(ok){if(!ok)cloudSaveFailed=true;cloudSavePending=Math.max(0,cloudSavePending-1);updateCloudSaveStatus(cloudSavePending?'saving':cloudSaveFailed?'error':'saved');}

async function savePartial(key,subKey,data){
  if(!isLoaded || !subKey) return false;
  const isDelete = data === null;
  const rpc = isDelete ? 'reis_delete_app_section' : 'reis_save_app_section';
  const payload = isDelete ? {p_section:key,p_key:String(subKey)} : {p_section:key,p_key:String(subKey),p_payload:data};
  beginCloudSave();
  try{
    const {error}=await supabaseClient.rpc(rpc,payload);
    if(error) throw error;
    if(!D[key])D[key]={};
    if(isDelete) delete D[key][subKey]; else D[key][subKey]=data;
    if(!D_cloudSnapshot[key])D_cloudSnapshot[key]={};
    if(isDelete) delete D_cloudSnapshot[key][subKey]; else D_cloudSnapshot[key][subKey]=JSON.parse(JSON.stringify(data));
    finishCloudSave(true);return true;
  }catch(e){console.error('Erro ao '+(isDelete?'excluir':'salvar')+' registro no Supabase',e);finishCloudSave(false);avisarFalhaAoSalvar();return false;}
}

async function salvarExclusaoAluno(u){
  if(!isLoaded||!coachView)return false;
  beginCloudSave();
  try{
    const {error}=await supabaseClient.rpc('reis_delete_student',{p_key:String(u)});
    if(error)throw error;
    finishCloudSave(true);return true;
  }catch(e){console.error('Erro ao excluir aluno',e);finishCloudSave(false);avisarFalhaAoSalvar();return false;}
}

async function salvarNovoAluno(u){
  if(!isLoaded||!coachView)return false;
  beginCloudSave();
  try{
    const {error}=await supabaseClient.rpc('reis_create_student',{p_key:String(u),p_profile:D.perfis[u]});
    if(error)throw error;
    finishCloudSave(true);return true;
  }catch(e){console.error('Erro ao cadastrar aluno',e);finishCloudSave(false);avisarFalhaAoSalvar();return false;}
}

function avisarFalhaAoSalvar(){
  mostrarAviso('Não foi possível salvar na nuvem. Verifique a internet e tente novamente.');
}

function saveActiveWorkout(){
  if(W && me){
    W.ult = Date.now();
    localStorage.setItem('reis_supabase_treino_ativo_' + me, JSON.stringify(W));
    queueActiveWorkoutSave(W);
  }
}

async function sincronizarTreinoPendente(){
  if(!isLoaded || !me) return false;
  const chavePend = 'reis_pend_' + me;
  let pendente;
  try{ pendente = JSON.parse(localStorage.getItem(chavePend) || 'null'); }
  catch(e){ console.error('Não foi possível ler o treino pendente',e); return false; }
  if(!pendente || pendente.id === undefined) return false;
  if(!D.treinos) D.treinos = {};
  if(!D.treinos[me]) D.treinos[me] = {h:[]};
  const lista = D.treinos[me].h || (D.treinos[me].h=[]);
  const idx = lista.findIndex(t => String(t.id) === String(pendente.id));
  if(idx < 0) lista.unshift(pendente);
  else lista[idx] = {...lista[idx], ...pendente};
  const ok = await savePartial('treinos', me, D.treinos[me]);
  if(ok){
    localStorage.removeItem(chavePend);
    limparTreinoAtivo();
    if(W && String(W.id) === String(pendente.id)){ W = null; $('w').hidden = true; }
    mostrarAviso('Treino finalizado e sincronizado.');
  }
  return ok;
}

window.addEventListener('online', () => {
  if(localStorage.getItem('reis_pend_' + me)) sincronizarTreinoPendente().then(ok => { if(ok) view(); });
  if(currentUser && !coachView && isLoaded){
    if(localStorage.getItem('reis_supabase_treino_ativo_clear_' + me)) queueActiveWorkoutSave(null,true);
    else if(W) queueActiveWorkoutSave(W,true);
  }
});
function limparTreinoAtivo(u=me){
  if(!u) return;
  localStorage.removeItem('reis_supabase_treino_ativo_' + u);
  localStorage.removeItem('reis_treino_ativo_' + u);
  if(u === me && currentUser && !coachView){
    localStorage.setItem('reis_supabase_treino_ativo_clear_' + me, '1');
    queueActiveWorkoutSave(null,true);
  }
}

const hist=u=>(D.treinos[u]&&D.treinos[u].h)||[],rts=u=>{const all=(D.rotinas[u]&&D.rotinas[u].rt)||[];return coachView?all:all.filter(r=>planAvailableRoutine(r,hoje())).map(r=>planResolveRoutine(r,hoje()));},cms=u=>(D.coment[u]&&D.coment[u].c)||{};

function htmlTreinoAoVivo(studentKey){
  const row = activeWorkoutsRealtime.get(studentKey);
  if(!row?.active || !row.payload) return '';
  const exercises = Array.isArray(row.payload.ex) ? row.payload.ex : [];
  const series = exercises.flatMap(ex=>Array.isArray(ex.s) ? ex.s : []);
  const done = series.filter(set=>set.done).length;
  const names = exercises.slice(0,4).map(ex=>esc(ex.e || ex.n || 'Exercício')).join(' · ');
  return `<section class="coach-live-workout" aria-live="polite">
    <div><span class="bd ok">🏋️ Treino ao vivo</span><b>${esc(row.payload.n || 'Treino em andamento')}</b></div>
    <small>${series.length ? `${done}/${series.length} séries concluídas` : 'Acompanhando treino'}${names ? ` · ${names}` : ''}</small>
  </section>`;
}

function abrirModalLoginCoach(){ mostrarTelaLogin(); }

function abrirModalTrocarSenhaCoach(){ alert('Use a opção “Esqueci minha senha” na tela de entrada para criar uma nova senha.'); }

function abrirModalNovaSenha(){
  const modal=$('modalCheckin');
  modal.innerHTML=`<div class="modal-box" style="max-width:360px"><h3 style="color:var(--pri);margin-bottom:8px">Criar nova senha</h3>
    <input class="t" id="novaSenhaSupabase" type="password" autocomplete="new-password" placeholder="Nova senha (mínimo 8 caracteres)" aria-label="Nova senha (mínimo 8 caracteres)" style="margin-bottom:8px">
    <input class="t" id="confirmarNovaSenhaSupabase" type="password" autocomplete="new-password" placeholder="Repita a nova senha" aria-label="Repita a nova senha" style="margin-bottom:8px">
    <div id="erroNovaSenhaSupabase" role="alert" style="color:var(--danger);margin-bottom:10px;display:none"></div>
    <button class="btn t" id="salvarNovaSenhaSupabase">Salvar senha</button></div>`;
  modal.hidden=false;
  $('salvarNovaSenhaSupabase').onclick=async()=>{
    const senha=$('novaSenhaSupabase').value, repetida=$('confirmarNovaSenhaSupabase').value, erro=$('erroNovaSenhaSupabase');
    if(senha.length<8||senha!==repetida){erro.textContent=senha.length<8?'Use pelo menos 8 caracteres.':'As senhas não coincidem.';erro.style.display='block';return;}
    const {error}=await supabaseClient.auth.updateUser({password:senha});
    if(error){erro.textContent=error.message;erro.style.display='block';return;}
    modal.hidden=true; alert('Senha atualizada. Entre novamente com a nova senha.'); await supabaseClient.auth.signOut(); location.reload();
  };
}

$('seg').querySelectorAll('button').forEach(b=>b.onclick=()=>{
 abrirModalLoginCoach();
});

document.querySelectorAll('#tabs [data-v]').forEach(b=>b.onclick=()=>{tab=+b.dataset.v;view()});
$('studentMoreToggle').onclick=()=>{
  const menu=$('studentMoreMenu'), aberto=menu.dataset.open==='true';
  menu.dataset.open=String(!aberto);
  $('studentMoreToggle').setAttribute('aria-expanded',String(!aberto));
};
document.addEventListener('click',e=>{
  if(e.target.closest('.tabs-more')) return;
  $('studentMoreMenu').dataset.open='false';
  $('studentMoreToggle').setAttribute('aria-expanded','false');
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('studentMoreMenu').dataset.open==='true'){
    $('studentMoreMenu').dataset.open='false';
    $('studentMoreToggle').setAttribute('aria-expanded','false');
    $('studentMoreToggle').focus();
  }
});

$('btnSalvarAnamnese').onclick = async () => {
  const alt = parseFloat($('anAlt').value);
  const peso = parseFloat($('anPeso').value);
  const dor = $('anDor').value.trim();
  const dias = $('anDias').value.trim();
  const tempo = $('anTempo').value.trim();
  const obj = $('anObj').value.trim();

  if(isNaN(alt) || isNaN(peso) || !obj){
    alert('Por favor, preencha pelo menos a altura, o peso e o objetivo.');
    return;
  }

  const hojeIso = hoje();
  const novoRegistro = {
    id: Date.now(),
    d: hojeIso,
    alt,
    peso,
    dor: dor || 'Nenhuma',
    dias,
    tempo,
    obj,
    data: Date.now()
  };

  const listaAtual = getAnamneseList(me);
  listaAtual.unshift(novoRegistro);

  D.anamnese[me] = listaAtual;
  await savePartial('anamnese', me, D.anamnese[me]);

  D.anamneseHabilitada[me] = false;
  await savePartial('anamneseHabilitada', me, false);

  alert('Avaliação salva com sucesso com a data de hoje (' + dtFull(hojeIso) + ')!');
  view();
};

function precisaAnamnese(){
  if(coachView || !urlAluno) return false;
  if(W) return false;
  return Boolean(D.anamneseHabilitada && D.anamneseHabilitada[me]);
}

function view(){
 $('btnCoach').classList.toggle('on', coachView);
 $('btnAluno').classList.toggle('on', !coachView);
 document.body.classList.toggle('is-coach', coachView);

 const invalidLink = !coachView && (!urlAluno || !D.perfis[me]);
 const showAnamnese = !coachView && !invalidLink && precisaAnamnese();

 if(showAnamnese){
   const histAnam = getAnamneseList(me);
   if(histAnam.length > 0){
     const ult = histAnam[0];
     if(!$('anAlt').value) $('anAlt').value = ult.alt || '';
     if(!$('anDias').value) $('anDias').value = ult.dias || '';
     if(!$('anTempo').value) $('anTempo').value = ult.tempo || '';
     if(!$('anObj').value) $('anObj').value = ult.obj || '';
   }
 }

 $('vn').hidden = !invalidLink;
 $('anamnese').hidden = !showAnamnese;
 $('vt').hidden = !coachView;
 $('tabs').hidden = coachView || invalidLink || showAnamnese;

[0,1,2,3,4,5].forEach(i=>$('v'+i).hidden = coachView || invalidLink || showAnamnese || i!==tab);
 const nomeAba={0:'Treino',1:'Histórico',2:'Progresso',3:'Chat',4:'Ranking',5:'Hábitos'};
 document.querySelectorAll('#tabs [data-v]').forEach(x=>{
   const ativo=+x.dataset.v===tab;
   x.classList.toggle('on',ativo);
   if(ativo)x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current');
 });
 const maisAtivo=[1,2,4,5].includes(tab);
 $('studentMoreToggle').classList.toggle('on',maisAtivo);
 $('studentMoreToggle').setAttribute('aria-label',maisAtivo?'Mais opções; '+nomeAba[tab]+' selecionado':'Mais opções');
 $('studentMoreToggle').setAttribute('aria-expanded','false');
 $('studentMoreMenu').dataset.open='false';
 const chatAlunoStatus=$('chatAlunoStatus'); if(chatAlunoStatus) chatAlunoStatus.textContent=chatStatus[me]||'';
 const chatAlunoInput=$('chatAlunoInput'); if(chatAlunoInput) chatAlunoInput.disabled=!!chatSending[me];
 const chatAlunoEnviar=document.querySelector('.chat-enviar'); if(chatAlunoEnviar) chatAlunoEnviar.disabled=!!chatSending[me];
 $('seg').hidden = true;
 if(coachView){
   $('who').innerHTML = 'Painel do Treinador · <a href="#" id="btnSair" style="color:var(--pri)">Sair</a>';
   $('btnSair').onclick = async ev => { ev.preventDefault(); await supabaseClient.auth.signOut(); location.reload(); };
 }
 else if(currentProfile){
   $('who').innerHTML = esc(currentProfile.name||emailAluno) + ' · <a href="#" id="btnSair" style="color:var(--pri)">Sair</a>';
   $('btnSair').onclick = async ev => { ev.preventDefault(); await supabaseClient.auth.signOut(); location.reload(); };
 } else $('who').textContent = '';

 if(invalidLink || showAnamnese) return;
 coachView ? viewC() : viewA();
}

function histHTML(h,o){return h.length?h.map((w, idx)=>{
  const isRun = w.tipo === 'corrida';
  const vol = isRun ? 0 : volW(w);
  const cm=(o.cm||{})[w.id];
  const cardId = 'hist_card_' + (o.prefixo || 'aluno_') + idx + '_' + w.id;
  return '<div class="card">'+
    '<div class="hist-summary-row" onclick="const d=document.getElementById(\''+cardId+'\');d.hidden=!d.hidden;">'+
      '<div>'+
        '<h3>'+(isRun?'🏃 ':'🏋️ ')+esc(w.n)+'</h3>'+
        '<div class="mu">'+dt(w.d)+' · '+mmss(w.dur)+(isRun?'':' · vol: '+fmt(vol)+' kg')+'</div>'+
      '</div>'+
      '<span class="mu" style="font-size:0.75rem">▼ Toque p/ detalhes</span>'+
    '</div>'+
    '<div class="hist-details" id="'+cardId+'" hidden>'+
      ckHTML(w)+
      (isRun
        ? w.ex.map(x=>'<div><b>'+esc(x.e)+'</b> <span class="mu">('+esc(x.zona||'Livre')+' · Alvo: '+esc(x.alvo||'-')+') — <b>'+esc(x.realizado||'Concluído')+'</b></span></div>').join('')
        : w.ex.map(x=>'<div><b>'+esc(x.e)+'</b><br><span class="mu">'+x.s.map(s=>(s.t&&s.t!=='N'?'<b style="color:var(--pri)">'+esc(s.t)+'</b> ':'')+fmt(s.kg||0)+'kg×'+(String(s.rf)==='0'?'pulada':esc(s.rf!==undefined&&s.rf!==''?s.rf:s.r))+' (RPE: '+esc(s.rpef!==undefined&&s.rpef!==''?s.rpef:'-')+')').join(' · ')+'</span>'+(x.nota?'<div class="mu" style="color:var(--acc);margin-top:2px">💬 '+esc(x.nota)+'</div>':'')+(x.videoAluno?'<div style="margin-top:2px"><a class="vd" href="'+esc(x.videoAluno)+'" target="_blank" rel="noopener">▶ Ver vídeo</a></div>':'')+'</div>').join('')
      )+
      (o.coach?'<textarea class="t" id="c'+idx+'_'+w.id+'" rows="2" style="margin-top:8px" placeholder="Comentário para o aluno…">'+esc(cm||'')+'</textarea><button class="btn s g" style="margin-top:6px" data-c="cm" data-w="'+w.id+'" data-c-idx="'+idx+'">Salvar comentário</button>':(cm?'<div class="cm">💬 Treinador: '+esc(cm)+'</div>':''))+
      (o.del?'<button class="btn s t" style="margin-top:10px" onclick="compartilharPorIdx('+idx+')">📸 Compartilhar</button> ':'')+
      (o.del?'<button class="x" style="margin-top:6px; color:var(--danger)" data-h="'+w.id+'" data-h-idx="'+idx+'">Apagar registro</button>':'')+
    '</div>'+
  '</div>';
}).join(''):'<p class="mu">Nenhum treino finalizado ainda.</p>'}

function ckHTML(w){if(!w.readiness&&w.pse==null)return '';const r=w.readiness,o=[];
 if(r){
  o.push('<span class="bd">🔋 Disp: '+r.disp+'/5</span>','<span class="bd">😴 Sono: '+r.sono+'/5</span>');
  o.push(r.dor ? '<span class="bd warn">⚠ Dor: '+esc(r.dor)+'</span>' : '<span class="bd ok">Sem dor</span>');
 }
 if(w.pse!=null) o.push('<span class="bd" style="background:var(--pri-t); color:var(--pri)">🔥 Esforço Geral (PSE): '+w.pse+'/10</span>');
 return '<div style="margin-bottom:6px">'+o.join('')+'</div>'}

function renderCooperPrePosHTML(list){
  if(!list || !list.length) return '<p class="mu">Nenhum teste de Cooper registrado ainda.</p>';

  const pos = list[0];
  const pre = list[list.length - 1];

  let html = '';
  if(list.length >= 2){
    const diffDist = pos.dist - pre.dist;
    const diffVo2 = pos.vo2 - pre.vo2;
    const sinalDist = diffDist >= 0 ? '+' : '';
    const sinalVo2 = diffVo2 >= 0 ? '+' : '';
    const corEvol = diffDist >= 0 ? 'var(--ok)' : 'var(--danger)';

    html += `
      <div class="pre-pos-grid">
        <div class="pre-pos-box">
          <div style="color:var(--mu); font-size:0.75rem; font-weight:700; text-transform:uppercase">📌 Teste Inicial (PRÉ)</div>
          <div style="font-weight:700; color:var(--tx); margin:2px 0 6px">📅 Realizado em: ${dtFull(pre.d)}</div>
          <div><b>Distância:</b> ${pre.dist} m</div>
          <div><b>VO2máx:</b> ${fmt(pre.vo2)} ml/kg/min</div>
        </div>
        <div class="pre-pos-box atual">
          <div style="color:var(--pri); font-size:0.75rem; font-weight:700; text-transform:uppercase">🚀 Teste Atual (PÓS)</div>
          <div style="font-weight:700; color:var(--tx); margin:2px 0 6px">📅 Realizado em: ${dtFull(pos.d)}</div>
          <div><b>Distância:</b> ${pos.dist} m</div>
          <div><b>VO2máx:</b> ${fmt(pos.vo2)} ml/kg/min</div>
        </div>
      </div>
      <div class="delta-bar" style="border-left-color:${corEvol}">
        <span><b>Evolução Distância:</b> <span style="color:${corEvol}; font-weight:800">${sinalDist}${diffDist} m</span></span>
        <span><b>Evolução VO2máx:</b> <span style="color:${corEvol}; font-weight:800">${sinalVo2}${fmt(diffVo2)}</span></span>
      </div>
    `;
  } else {
    html += `
      <div class="pre-pos-box atual" style="margin-top:8px">
        <div style="color:var(--pri); font-size:0.75rem; font-weight:700; text-transform:uppercase">📌 Avaliação Base (PRÉ)</div>
        <div style="font-weight:700; color:var(--tx); margin:2px 0 6px">📅 Realizado em: ${dtFull(pre.d)}</div>
        <div><b>Distância:</b> ${pre.dist} m · <b>VO2máx:</b> ${fmt(pre.vo2)} ml/kg/min</div>
      </div>
    `;
  }

  html += '<h4 style="margin:14px 0 8px; font-size:0.9rem">Todos os Testes Registrados (Datas Fixadas)</h4><div style="display:grid; gap:6px">';
  list.forEach((t, idx) => {
    const tag = idx === 0 && list.length > 1 ? '<span class="bd ok" style="font-size:0.68rem; padding:2px 6px">PÓS</span>' : (idx === list.length - 1 ? '<span class="bd" style="font-size:0.68rem; padding:2px 6px">PRÉ</span>' : '');
    html += `<div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg2); padding:8px 12px; border-radius:10px; font-size:0.84rem">
      <span>📅 <b>${dtFull(t.d)}</b> ${tag} — ${t.dist} m</span>
      <b style="color:var(--pri)">VO2: ${fmt(t.vo2)}</b>
    </div>`;
  });
  html += '</div>';
  return html;
}

function renderAnamnesePrePosHTML(list){
  if(!list || !list.length) return '<p class="mu">Nenhuma anamnese registrada ainda.</p>';

  const pos = list[0];
  const pre = list[list.length - 1];

  let html = '';
  if(list.length >= 2){
    const diffPeso = (parseFloat(pos.peso) || 0) - (parseFloat(pre.peso) || 0);
    const sinalPeso = diffPeso > 0 ? '+' : '';
    const imcPre = calcImcInfo(pre.alt, pre.peso);
    const imcPos = calcImcInfo(pos.alt, pos.peso);

    html += `
      <div class="pre-pos-grid">
        <div class="pre-pos-box">
          <div style="color:var(--mu); font-size:0.75rem; font-weight:700; text-transform:uppercase">📌 Avaliação Inicial (PRÉ)</div>
          <div style="font-weight:700; color:var(--tx); margin:2px 0 6px">📅 Feita em: ${dtFull(pre.d)}</div>
          <div><b>Peso:</b> ${pre.peso} kg · <b>Altura:</b> ${pre.alt} m</div>
          <div><b>IMC:</b> ${imcPre.text}</div>
          <div><b>Objetivo:</b> ${esc(pre.obj || '-')}</div>
          <div><b>Dores:</b> <span style="color:${pre.dor&&pre.dor.toLowerCase()!=='nenhuma'?'var(--danger)':'var(--ok)'}">${esc(pre.dor || 'Nenhuma')}</span></div>
        </div>
        <div class="pre-pos-box atual">
          <div style="color:var(--pri); font-size:0.75rem; font-weight:700; text-transform:uppercase">🚀 Avaliação Atual (PÓS)</div>
          <div style="font-weight:700; color:var(--tx); margin:2px 0 6px">📅 Feita em: ${dtFull(pos.d)}</div>
          <div><b>Peso:</b> ${pos.peso} kg · <b>Altura:</b> ${pos.alt} m</div>
          <div><b>IMC:</b> ${imcPos.text}</div>
          <div><b>Objetivo:</b> ${esc(pos.obj || '-')}</div>
          <div><b>Dores:</b> <span style="color:${pos.dor&&pos.dor.toLowerCase()!=='nenhuma'?'var(--danger)':'var(--ok)'}">${esc(pos.dor || 'Nenhuma')}</span></div>
        </div>
      </div>
      <div class="delta-bar">
        <span><b>Variação de Peso:</b> <span style="color:var(--pri); font-weight:800">${sinalPeso}${fmt(diffPeso)} kg</span></span>
        <span><b>Frequência:</b> ${esc(pos.dias || '-')} · <b>Sessão:</b> ${esc(pos.tempo || '-')}</span>
      </div>
    `;
  } else {
    const imcPre = calcImcInfo(pre.alt, pre.peso);
    html += `
      <div class="pre-pos-box atual" style="margin-top:8px">
        <div style="color:var(--pri); font-size:0.75rem; font-weight:700; text-transform:uppercase">📌 Avaliação Inicial (PRÉ)</div>
        <div style="font-weight:700; color:var(--tx); margin:2px 0 6px">📅 Feita em: ${dtFull(pre.d)}</div>
        <div><b>Peso:</b> ${pre.peso} kg · <b>Altura:</b> ${pre.alt} m · <b>IMC:</b> ${imcPre.text}</div>
        <div><b>Objetivo:</b> ${esc(pre.obj || '-')} · <b>Frequência:</b> ${esc(pre.dias || '-')}</div>
        <div><b>Dores:</b> <span style="color:${pre.dor&&pre.dor.toLowerCase()!=='nenhuma'?'var(--danger)':'var(--ok)'}">${esc(pre.dor || 'Nenhuma')}</span></div>
      </div>
    `;
  }

  if(list.length > 1){
    html += '<h4 style="margin:14px 0 8px; font-size:0.9rem">Histórico Completo de Avaliações</h4><div style="display:grid; gap:6px">';
    list.forEach((a, idx) => {
      const tag = idx === 0 ? '<span class="bd ok" style="font-size:0.68rem; padding:2px 6px">PÓS</span>' : (idx === list.length - 1 ? '<span class="bd" style="font-size:0.68rem; padding:2px 6px">PRÉ</span>' : '');
      html += `<div style="background:var(--bg2); padding:8px 12px; border-radius:10px; font-size:0.83rem">
        <div style="display:flex; justify-content:space-between">
          <span>📅 <b>${dtFull(a.d)}</b> ${tag}</span>
          <b>${a.peso} kg (IMC: ${calcImcInfo(a.alt, a.peso).text.split(' ')[0]})</b>
        </div>
        <div class="mu" style="margin-top:2px">Obj: ${esc(a.obj || '-')} · Dores: ${esc(a.dor || 'Nenhuma')}</div>
      </div>`;
    });
    html += '</div>';
  }

  return html;
}


// ===== Avisos discretos (substitui alert bloqueante) =====
(function(){
  const t=document.createElement('div');t.id='toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');
  document.body.appendChild(t);let to;
  window.alert=function(msg){t.textContent=String(msg);t.classList.add('on');clearTimeout(to);to=setTimeout(()=>t.classList.remove('on'),3200)};
})();

// ===== Toast com "Desfazer" para exclusões (atraso de persistência) =====
let _desfazerTimer = null;
function mostrarToastDesfazer(msg, aoDesfazer, aoConfirmar){
  const t = $('toast');
  if(_desfazerTimer){ clearTimeout(_desfazerTimer); }
  t.innerHTML = '<span>'+esc(msg)+'</span> <button id="btnDesfazerToast" type="button" style="margin-left:10px;background:var(--on-btn-w);color:var(--btn-w);border:0;border-radius:9999px;padding:5px 12px;font-weight:700;font-size:.78rem;cursor:pointer;font-family:inherit;pointer-events:auto">Desfazer</button>';
  t.classList.add('on');
  t.style.pointerEvents = 'auto';
  const finalizarToast = () => { t.classList.remove('on'); t.style.pointerEvents = 'none'; };
  $('btnDesfazerToast').onclick = async () => {
    clearTimeout(_desfazerTimer);
    _desfazerTimer = null;
    $('btnDesfazerToast').disabled = true;
    try { await aoDesfazer(); } finally { finalizarToast(); }
  };
  _desfazerTimer = setTimeout(async () => {
    _desfazerTimer = null;
    try { await aoConfirmar(); } finally { finalizarToast(); }
  }, 5000);
}

function semanaCalcHTML(){
  const rotinas = rts(me);
  const prefixos = ["seg","ter","qua","qui","sex","sab","dom"];
  const nomes=['S','T','Q','Q','S','S','D'];
  const seg=new Date();seg.setHours(0,0,0,0);seg.setDate(seg.getDate()-((seg.getDay()+6)%7));
  const feitos=new Set(hist(me).map(w=>w.d));
  const hj=hoje();let n=0;
  const dias=nomes.map((l,i)=>{const d=new Date(seg);d.setDate(d.getDate()+i);const iso=hoje(d.getTime());const f=feitos.has(iso);if(f)n++;
    const treinos = rotinas.filter(r => norm(r.diaSemana || '').startsWith(prefixos[i]));
    const cls = (f?'ok ':'')+(iso===hj?'hj ':'')+(treinos.length?'tem':'');
    const conteudo = '<i>'+d.getDate()+'</i><span>'+l+'</span>';
    const descricao = d.toLocaleDateString('pt-BR', {weekday:'long', day:'numeric', month:'long'}) + (f ? ', treino concluído' : '');
    return treinos.length
      ? '<button type="button" class="'+cls+'" data-treino-dia="'+i+'" aria-label="'+esc(descricao+': '+treinos.map(r=>r.n).join(', '))+'" aria-controls="studentWorkout" aria-pressed="false">'+conteudo+'</button>'
      : '<div class="'+cls+'" aria-label="'+esc(descricao+', sem treino programado')+'">'+conteudo+'</div>'});
  const ad=aderenciaAluno(me,mesAt());
  const meta=Math.max(1,Math.round(ad.metaMes/4));
  return {n, meta, dias, ad};
}
// Faixa da semana dentro do cartão do treino de hoje
function semanaDentroHTML(){
  const {n, meta, dias} = semanaCalcHTML();
  return '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span class="mu" style="font-size:.78rem">Esta semana</span><b style="font-family:var(--fd);font-size:1.05rem">'+n+' <span class="mu" style="font-weight:400">de '+meta+'</span></b></div>'+
    '<div class="semana" style="margin-top:8px">'+dias.join('')+'</div>';
}
// Acompanhamento e seleção de treino em um único cartão
function resumoSemanaHTML(treinoHTML = ""){
  const {ad, n, meta} = semanaCalcHTML();
  const nome = esc(((D.perfis[me]||{}).n||'').split(' ')[0]);
  const data = new Date().toLocaleDateString('pt-BR', {weekday:'long', day:'numeric', month:'long'});
  return '<section class="student-welcome"><div class="greet"><div><p class="greet-ola">Olá, '+nome+'!</p><div class="greet-frase">'+esc(data)+'</div></div></div>'
    + treinoHTML
    + '<div class="student-week-progress"><div class="greet-mes"><b>'+ad.pct+'%</b><span>'+ad.treinosMes+'/'+ad.metaMes+' no mês</span></div>'
    + semanaDentroHTML() + '<p class="student-week-message">'+(n>=meta?'Meta semanal concluída. Continue assim!':'Faltam '+(meta-n)+' dia(s) de treino para sua meta semanal.')+'</p></div></section>';
}


// ===== Hábitos: dados, metas e resumo =====
function habDias(u,n){const o=(D.habitos&&D.habitos[u])||{};const r=[];for(let i=n-1;i>=0;i--){const iso=hoje(Date.now()-i*864e5),x=o[iso]||{};r.push({iso,agua:parseFloat(x.agua)||0,sono:parseFloat(x.sono)||0})}return r}
function metaAgua(u){const a=getAnamneseList(u)[0],p=a?parseFloat(a.peso):0;return p>0?Math.min(5,Math.max(1.5,Math.round(p*0.035*10)/10)):2.5}
function habMedia(u){const d=habDias(u,7),a=d.filter(x=>x.agua>0),s=d.filter(x=>x.sono>0),m=l=>l.length?l.reduce((t,x)=>t+x,0)/l.length:0;
  return {agua:m(a.map(x=>x.agua)),sono:m(s.map(x=>x.sono)),diasAgua:a.length,diasSono:s.length,meta:metaAgua(u),dias:d}}
function habBadges(u){const m=habMedia(u);if(!m.diasAgua&&!m.diasSono)return '<span class="bd">Sem hábitos registrados</span>';
  const warn=(m.diasSono&&m.sono<6.5)||(m.diasAgua&&m.agua<m.meta*0.6);
  return '<span class="bd'+(warn?' warn':'')+'">💧 '+(m.diasAgua?fmt(m.agua)+' L':'–')+' · 😴 '+(m.diasSono?fmt(m.sono)+' h':'–')+' (7 dias)</span>'}
// Semana planejada: um quadradinho por dia, com o treino marcado para aquele dia
function planoSemanaHTML(){
  const lista = rts(me);
  const letras = ['S','T','Q','Q','S','S','D'];
  const pref = ['seg','ter','qua','qui','sex','sab','dom'];
  const seg = new Date(); seg.setHours(0,0,0,0); seg.setDate(seg.getDate()-((seg.getDay()+6)%7));
  const feitos = new Set(hist(me).map(w => w.d));
  const hj = hoje();
  const n = letras.filter((_, i) => { const d = new Date(seg); d.setDate(d.getDate()+i); return feitos.has(hoje(d.getTime())); }).length;
  const ad = aderenciaAluno(me, mesAt());
  const meta = Math.max(1, Math.round(ad.metaMes/4));
  const cab = '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span class="mu" style="font-size:.78rem">Esta semana</span><b style="font-family:var(--fd);font-size:1.05rem">'+n+' <span class="mu" style="font-weight:400">de '+meta+'</span></b></div>';
  const dias = letras.map((l, i) => {
    const d = new Date(seg); d.setDate(d.getDate()+i);
    const iso = hoje(d.getTime());
    const r = lista.find(x => x.diaSemana && norm(x.diaSemana).startsWith(pref[i]));
    const f = feitos.has(iso), isHj = iso === hj, isRun = r && r.tipo === 'corrida';
    const cls = 'plan-day' + (r ? ' tem' : '') + (f ? ' feito' : '') + (isHj ? ' hj' : '');
    const inner = '<b>'+l+'</b>' + (r
      ? '<span class="pd-ico" aria-hidden="true">'+(isRun ? '🏃' : '🏋️')+'</span><span class="pd-nome">'+esc(r.n)+'</span>'
      : '<span class="pd-ico" aria-hidden="true">·</span>');
    return r
      ? '<button class="'+cls+'" data-r="'+r.id+'" aria-label="'+esc(l)+': '+esc(r.n)+'">'+inner+'</button>'
      : '<div class="'+cls+'">'+inner+'</div>';
  }).join('');
  return cab + '<div class="plan-week">' + dias + '</div>';
}
// Aviso discreto (substitui alert)
function mostrarAviso(msg){
  let t = $('toast');
  if(!t){ t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role','status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(mostrarAviso._t);
  mostrarAviso._t = setTimeout(() => t.classList.remove('on'), 2400);
}
// Hábitos: versão imersiva
function renderHabitos(){
  const el=$('habResumo');if(!el||!me)return;
  const m=habMedia(me),hj=m.dias[6],meta=m.meta,pct=Math.min(100,Math.round(hj.agua/meta*100));
  let seq=0;for(let i=6;i>=0;i--){const d=m.dias[i];if(d.agua>0||d.sono>0)seq++;else if(i===6)continue;else break}
  const sonoOk = hj.sono>=7 && hj.sono<=9;
  const sonoTxt=!hj.sono?'Registre suas horas de sono':hj.sono<7?'Abaixo do ideal (7 a 9 h). Tente dormir um pouco mais cedo.':hj.sono<=9?'Dentro do ideal (7 a 9 h).':'Acima do ideal (7 a 9 h).';
  const pSono=Math.min(100,Math.round((hj.sono||0)/10*100));
  const diasNomes=['S','T','Q','Q','S','S','D'];
  const hoje7=m.dias.map((d,i)=>{const dt=new Date(Date.now()-(6-i)*864e5);return {d, letra:diasNomes[(dt.getDay()+6)%7], isHj:i===6}});
  const maxA=Math.max(meta*1.3,...m.dias.map(d=>d.agua));
  const colunas=hoje7.map(({d,letra,isHj})=>{
    const alt=d.agua>0?Math.max(6,Math.min(100,d.agua/maxA*100)):0;
    const bateu=d.agua>=meta;
    return '<div class="hab-dia'+(isHj?' hj':'')+'"><div class="barra"><i'+(bateu?' class="meta"':'')+' style="height:'+alt+'%"></i></div><span>'+letra+'</span></div>';
  }).join('');
  const diasMeta=m.dias.filter(d=>d.agua>=meta).length;
  let dica='Registre todo dia para acompanhar sua evolução.';
  if(m.diasSono>=3&&m.sono<6.5) dica='Sua média de sono está em '+fmt(m.sono)+' h. Dormir pouco atrapalha a recuperação e o rendimento no treino.';
  else if(m.diasAgua>=3&&m.agua<meta*0.7) dica='Você está abaixo da meta de água. Deixe uma garrafa por perto durante o treino.';
  else if(seq>=3) dica=seq+' dias seguidos registrando. Continue assim!';
  else if(diasMeta) dica='Você bateu a meta de água em '+diasMeta+' dos últimos 7 dias.';
  const coluna=Math.min(100,pct);
  el.innerHTML=
    '<div class="hab-wrap">'+
      '<div class="hab-panel">'+
        '<p class="hab-titulo">Água hoje</p>'+
        '<div class="hab-agua">'+
          '<div class="hab-coluna" role="img" aria-label="'+fmt(hj.agua)+' de '+fmt(meta)+' litros"><i style="height:'+coluna+'%"></i></div>'+
          '<div class="hab-num"><b>'+fmt(hj.agua)+'<small> L</small></b><span>de '+fmt(meta)+' L · '+pct+'%</span></div>'+
        '</div>'+
        '<div class="hab-add"><button class="btn s g" data-hab-add="0.25">+ 250 ml</button><button class="btn s g" data-hab-add="0.5">+ 500 ml</button></div>'+
      '</div>'+
      '<div class="hab-panel">'+
        '<p class="hab-titulo">Sono</p>'+
        '<div class="hab-sono">'+
          '<b>'+(hj.sono?fmt(hj.sono):'–')+'<small> h</small></b>'+
          '<div class="hab-faixa"><i style="width:'+pSono+'%"></i></div>'+
          '<p>'+sonoTxt+'</p>'+
        '</div>'+
        '<label class="hab-sono-label" for="habSono">Sono noite passada (horas)</label>'+
        '<div class="hab-sono-editar"><input class="t" id="habSono" type="number" min="0" max="24" step="0.5" value="'+(hj.sono||'')+'" placeholder="Ex: 7.5" aria-label="Horas de sono na noite passada"><button class="btn s t" data-hab="salvar">Salvar</button></div>'+
      '</div>'+
      '<div class="hab-semana">'+
        '<p class="hab-titulo">Últimos 7 dias</p>'+
        '<div class="hab-dias">'+colunas+'</div>'+
        '<p class="hab-dica">'+dica+'</p>'+
      '</div>'+
    '</div>';
}

document.addEventListener('click',e=>{const b=e.target.closest('[data-hab-add]');if(!b)return;
  $('habAgua').value=Math.round(((parseFloat($('habAgua').value)||0)+parseFloat(b.dataset.habAdd))*100)/100;
  document.querySelector('[data-hab="salvar"]').click()});

/* ===== Ranking e grupos do aluno ===== */
const GRUPO_MIN = 2, GRUPO_MAX = 10;
const primeiroNome = u => (((D.perfis[u] || {}).n) || '—').split(' ')[0];
const gruposDoAluno = u => Object.values(D.grupos || {}).filter(g => (g.membros || []).includes(u));
const convitesRecebidos = u => Object.values(D.convites || {}).filter(c => c.para === u && c.status === 'pendente');
function limparConvitesDeGruposRemovidos(u){
  const removidos = Object.values(D.convites || {}).filter(c => c.para === u && c.status === 'pendente' && !D.grupos[c.grupoId]);
  if(!removidos.length) return;
  removidos.forEach(c => delete D.convites[c.id]);
  removidos.forEach(c => savePartialDelete('convites', c.id));
}


function rankingVisualHTML(geral, eu){
  const lider = geral[0];
  const pct = lider && lider.score > 0 ? Math.min(100, Math.round(eu.score / lider.score * 100)) : 0;
  const acima = eu.posicao > 1 ? geral[eu.posicao - 2] : null;
  const falta = acima ? Math.max(0, acima.score - eu.score) : 0;
  const msg = acima
    ? 'Faltam ' + falta + ' pontos para o ' + acima.posicao + 'º lugar.'
    : 'Você está na liderança do mês. Mantenha o ritmo.';
  const nome = r => r.u === me ? 'Você' : esc(primeiroNome(r.u));
  const pod = (r, cls) => r
    ? '<div class="rkp-pod ' + cls + (r.u === me ? ' eu' : '') + '"><div class="rkp-av">' + r.posicao + '</div><b>' + nome(r) + '</b><span>' + r.score + '</span></div>'
    : '<div></div>';
  const podio = '<div class="rkp-podio">' + pod(geral[1], '') + pod(geral[0], 'p1') + pod(geral[2], '') + '</div>';
  const resto = geral.slice(3).map(r =>
    '<div class="rkp-item' + (r.u === me ? ' eu' : '') + '"><span class="rkp-pos">' + r.posicao + '</span><span class="rkp-nm">' + nome(r) + '</span><span class="rkp-pt">' + r.score + ' pts</span></div>'
  ).join('');
  return '<div class="rk-hero"><small>Sua posição no mês</small>'
    + '<b>' + eu.posicao + 'º <span>de ' + geral.length + '</span></b>'
    + '<div class="rk-barra" role="img" aria-label="' + pct + '% da pontuação do líder"><i style="width:' + pct + '%"></i></div>'
    + '<p>' + msg + '</p></div>'
    + podio + resto;
}
function renderRankingAluno(){
  const box = $('rankAlunoBox'); if(!box || !me) return;
  limparConvitesDeGruposRemovidos(me);
  if(!(D.rankingHabilitado && D.rankingHabilitado[me])){
    box.innerHTML = '<div class="card vazio"><b>Ranking ainda não liberado</b><span class="mu">Fale com seu treinador para participar.</span></div>';
    return;
  }
  const mes = mesAt();
  const minhaParte = `<div class="card rank-explainer">
    <div class="mu">Pontuação do mês: ${Math.round(RANK_PESO_ADESAO*100)}% adesão à meta + ${Math.round(RANK_PESO_CARGA*100)}% evolução de força (1RM estimado). Zera todo dia 1.</div>
  </div>`;

  const convites = convitesRecebidos(me).map(c => {
    const g = D.grupos[c.grupoId];
    return `<div class="card rank-invite-card">
      <b>${esc(g ? g.nome : 'Grupo removido')}</b>
      <div class="mu">Convite de ${esc(primeiroNome(c.de))}</div>
      ${g ? `<div style="display:flex;gap:6px;margin-top:10px">
        <button class="btn s t" data-accept-invite="${esc(c.id)}">Aceitar</button>
        <button class="btn s g" data-reject-invite="${esc(c.id)}">Recusar</button>
      </div>` : ''}
    </div>`;
  }).join('');

  const grupos = gruposDoAluno(me).map(g => {
    const rg = calcularRankingGrupo(g.id, mes);
    const ehCriador = g.criador === me;
    const candidatos = Object.keys(D.perfis || {}).filter(u =>
      u !== me && !(g.membros || []).includes(u) &&
      !Object.values(D.convites || {}).some(c => c.grupoId === g.id && c.para === u && c.status === 'pendente'))
      .sort((a,b)=>Number(Boolean(D.rankingHabilitado[b]))-Number(Boolean(D.rankingHabilitado[a])));
    const candidatosHabilitados = candidatos.filter(u => D.rankingHabilitado[u]);
    const convidar = ehCriador && (g.membros || []).length < GRUPO_MAX
      ? `<div style="margin-top:10px;display:flex;gap:6px">
           ${candidatos.length ? `<select class="t" id="sel_conv_${esc(g.id)}" style="flex:1">${candidatos.map(u => `<option value="${esc(u)}" ${D.rankingHabilitado[u]?'':'disabled'}>${esc(primeiroNome(u))}${D.rankingHabilitado[u]?'':' · ranking não liberado'}</option>`).join('')}</select>
           <button class="btn s t" data-invite-group="${esc(g.id)}" ${candidatosHabilitados.length?'':'disabled'}>Enviar convite</button>` : `<span class="mu">Nenhum outro aluno cadastrado pelo treinador está disponível para convidar.</span>`}
         </div>` : '';
    return `<div class="card rank-group-card">
      <div class="rank-group-heading">
        <h3>${esc(g.nome)}</h3>
        <span class="rank-member-count">${(g.membros || []).length}/${GRUPO_MAX} alunos</span>
      </div>
      ${(() => { const p = rg.findIndex(r => r.u === me) + 1; return p ? `<div class="rank-your-position">Sua posição <b>${p}º</b> de ${rg.length}</div>` : ''; })()}
      <div class="rank-members">${rg.map(r => `<div class="rank-member-row">
        <span>${r.posicao}º <b>${esc(primeiroNome(r.u))}</b>${r.u === me ? ' <span class="mu">(você)</span>' : ''}</span>
        <span class="rank-member-points">${r.score} pts</span></div>`).join('')}</div>
      ${convidar}
      ${(g.membros || []).length <= GRUPO_MIN - 1 ? '<div class="rank-group-hint">Convide pelo menos 1 colega para começar a disputa.</div>' : ''}
      <button class="btn s g rank-leave-button" data-leave-group="${esc(g.id)}">Sair do grupo</button>
    </div>`;
  }).join('');

  box.innerHTML = minhaParte
    + (convites ? '<section class="rank-section rank-invites"><div class="rank-section-heading"><span class="student-kicker">CONVITES</span><h2>Convites recebidos</h2></div>' + convites + '</section>' : '')
    + '<section class="rank-section rank-groups"><div class="rank-section-heading"><span class="student-kicker">JUNTOS É MAIS DIVERTIDO</span><h2>Meus grupos</h2></div>'
    + (grupos || '<p class="mu rank-empty">Você ainda não está em nenhum grupo.</p>')
    + `<div class="card rank-create-card">
         <h3>Criar grupo</h3>
         <p class="mu">Monte um grupo e convide seus colegas para competir.</p>
         <input class="t" id="grupoNomeInput" placeholder="Nome do grupo (ex: Gym rats do bairro)" aria-label="Nome do grupo">
         <button class="btn t" onclick="criarGrupoAluno()">Criar grupo</button>
         <div class="mu rank-group-hint">Você pode convidar de ${GRUPO_MIN - 1} a ${GRUPO_MAX - 1} colegas.</div>
       </div></section>`;
  box.querySelectorAll('[data-accept-invite]').forEach(b => b.onclick = () => responderConvite(b.dataset.acceptInvite, true));
  box.querySelectorAll('[data-reject-invite]').forEach(b => b.onclick = () => responderConvite(b.dataset.rejectInvite, false));
  box.querySelectorAll('[data-invite-group]').forEach(b => b.onclick = () => convidarAGrupo(b.dataset.inviteGroup, $('sel_conv_' + b.dataset.inviteGroup)?.value));
  box.querySelectorAll('[data-leave-group]').forEach(b => b.onclick = () => sairDoGrupo(b.dataset.leaveGroup));
}

async function criarGrupoAluno(){
  const nome = (($('grupoNomeInput')||{}).value || '').trim();
  if(!nome){ alert('Dê um nome para o grupo.'); return; }
  if(!(D.rankingHabilitado && D.rankingHabilitado[me])){ alert('O ranking ainda não está liberado pelo treinador.'); return; }
  const id = 'g' + Date.now();
  const grupo = { id, nome, criador: me, membros: [me], data: Date.now() };
  if(!await savePartial('grupos', id, grupo)){ alert('Não foi possível salvar o grupo. Tente novamente.'); return; }
  alert('Grupo criado! Convide colegas para começar a disputa.');
  renderRankingAluno();
}

async function convidarAGrupo(grupoId, u){
  const g = D.grupos[grupoId];
  if(!g || g.criador !== me || !u) return;
  if((g.membros || []).length >= GRUPO_MAX){ alert('O grupo já tem o máximo de ' + GRUPO_MAX + ' alunos.'); return; }
  if((g.membros || []).includes(u)) return;
  if(Object.values(D.convites || {}).some(c => c.grupoId === grupoId && c.para === u && c.status === 'pendente')){
    alert('Já existe um convite pendente para essa pessoa.'); return;
  }
  if(!(D.rankingHabilitado && D.rankingHabilitado[u])){ alert('Peça ao treinador para liberar o ranking desse aluno antes de convidá-lo.'); return; }
  const id = 'c' + Date.now() + Math.floor(Math.random() * 1000);
  const convite = { id, grupoId, de: me, para: u, status: 'pendente', data: Date.now() };
  if(!await savePartial('convites', id, convite)){ alert('Não foi possível enviar o convite. Verifique se o amigo já tem uma conta ativa no app e tente novamente.'); return; }
  alert('Convite enviado para ' + primeiroNome(u) + '.');
  renderRankingAluno();
}

async function responderConvite(id, aceitar){
  const c = D.convites[id];
  if(!c || c.para !== me || c.status !== 'pendente') return;
  const g = D.grupos[c.grupoId];
  if(aceitar){
    if(!g){ alert('Esse grupo não existe mais.'); return; }
    if((g.membros || []).length >= GRUPO_MAX){ alert('Esse grupo já está lotado.'); return; }
    if(!g.membros.includes(me)) g.membros.push(me);
    if(!await savePartial('grupos', g.id, g)){ g.membros = g.membros.filter(u=>u!==me); alert('Não foi possível entrar no grupo. Tente novamente.'); return; }
    c.status = 'aceito';
  } else {
    delete D.convites[id];
    if(!await savePartialDelete('convites', id)){ D.convites[id]=c; alert('Não foi possível recusar o convite. Tente novamente.'); return; }
    renderRankingAluno();
    return;
  }
  delete D.convites[id];
  if(!await savePartialDelete('convites', id)){ D.convites[id]=c; alert('Você entrou no grupo, mas o convite não foi encerrado. Atualize e tente novamente.'); return; }
  renderRankingAluno();
}

async function sairDoGrupo(grupoId){
  const g = D.grupos[grupoId];
  if(!g || !confirm('Sair do grupo "' + g.nome + '"?')) return;
  g.membros = (g.membros || []).filter(x => x !== me);
  if(g.criador === me) g.criador = g.membros[0] || null;
  if(!g.membros.length) delete D.grupos[grupoId];
  const convitesDoGrupo = Object.values(D.convites || {}).filter(c => c.grupoId === grupoId);
  convitesDoGrupo.forEach(c => delete D.convites[c.id]);
  const salvoGrupo = D.grupos[grupoId]
    ? await savePartial('grupos', grupoId, D.grupos[grupoId])
    : await savePartialDelete('grupos', grupoId);
  let salvosConvites = true;
  for(const convite of convitesDoGrupo) salvosConvites = await savePartialDelete('convites', convite.id) && salvosConvites;
  if(!salvoGrupo || !salvosConvites) mostrarAviso('Não foi possível salvar todas as alterações do grupo. Verifique a conexão.');
  renderRankingAluno();
}

function viewA() {
  inicializarNotificacoes();
 renderChatAluno();
 renderRankingAluno();
 const R=[...rts(me)];
 const hojeIso = hoje();
 if(!D.habitos[me]) D.habitos[me] = {};
 const habHoje = D.habitos[me][hojeIso] || {agua:'', sono:''};

 if($('habAgua')) $('habAgua').value = habHoje.agua !== undefined ? habHoje.agua : '';
 if($('habSono')) $('habSono').value = habHoje.sono !== undefined ? habHoje.sono : '';

 const cooperHabilitadoParaAluno = D.cooperHabilitado && D.cooperHabilitado[me];
 const cooperTests = (D.cooper && D.cooper[me]) || [];
 if($('cooperSectionAluno')) $('cooperSectionAluno').hidden = !cooperHabilitadoParaAluno || (cooperTests.length > 0 && !cooperFormAberto);
 if($('cooperProgressoContainer')) $('cooperProgressoContainer').hidden = !(cooperHabilitadoParaAluno || cooperTests.length);
 const cooperNovoBtn = document.querySelector('[data-cooper="novo"]');
 if(cooperNovoBtn) cooperNovoBtn.hidden = !cooperHabilitadoParaAluno || cooperTests.length === 0;

 if(cooperHabilitadoParaAluno){
   renderZonasCooperAluno();
 }
 renderProgressoCooperAluno();
 renderProgressoAnamneseAluno();
 renderHabitos();

 const _ds=['dom','seg','ter','qua','qui','sex','sab'][new Date().getDay()];
 const _ehHoje=r=>r.diaSemana&&norm(r.diaSemana).startsWith(_ds);
 R.sort((a,b)=>(_ehHoje(b)?1:0)-(_ehHoje(a)?1:0));

 const _treinoHTML = (r, rotulo) => {
  if(!r) return '';
  const isRun = r.tipo === 'corrida';
  const nEx = (r.ex || []).length;
  return '<div class="student-workout" id="studentWorkout" aria-live="polite">'
    + '<div class="hero-meta"><span class="hero-tag">'+esc(rotulo)+'</span><span class="hero-dia">'+esc(r.diaSemana || 'Livre')+'</span></div>'
    + '<h3 class="student-workout-name">'+(isRun?'🏃 ':'🏋️ ')+esc(r.n)+'</h3>'
    + '<p class="hero-sub">'+(isRun?'Corrida':nEx+(nEx===1?' exercício':' exercícios'))+'</p>'
    + '<button type="button" class="hero-go" data-r="'+esc(r.id)+'">Iniciar treino</button></div>';
 };
const _posterHTML = r => {
  const isRun = r.tipo === 'corrida';
  return '<button class="poster" data-r="' + r.id + '" aria-label="Iniciar ' + esc(r.n) + '">'
    + '<span class="poster-ico" aria-hidden="true">' + (isRun ? '🏃' : '🏋️') + '</span>'
    + '<span class="poster-nome">' + esc(r.n) + '</span>'
    + '<span class="poster-dia">' + esc(r.diaSemana || (isRun ? 'Corrida' : 'Livre')) + '</span>'
    + '</button>';
};
 const _hoje = R.filter(_ehHoje);
 const _heroR = _hoje[0] || R[0];
$('rt').innerHTML = !R.length
  ? '<div class="card vazio"><b>Nenhum treino por aqui ainda</b><span class="mu">Assim que seu treinador montar sua ficha, ela aparece nesta tela.</span></div>'
  : '';
 if($('resumoSemana')) $('resumoSemana').innerHTML = resumoSemanaHTML(_treinoHTML(_heroR, _hoje.length ? 'Treino de hoje' : 'Próximo treino'));
 const vincularInicio = () => document.querySelectorAll('#resumoSemana [data-r]').forEach(b => b.onclick = () => iniciarComCheckin(R.find(r => String(r.id) === b.dataset.r)));
 document.querySelectorAll('[data-treino-dia]').forEach(b => b.onclick = () => {
   const prefixo = ['seg','ter','qua','qui','sex','sab','dom'][Number(b.dataset.treinoDia)];
   const treinos = R.filter(r => norm(r.diaSemana || '').startsWith(prefixo));
   const area = $('studentWorkout');
   if(!area || !treinos.length) return;
   area.outerHTML = _treinoHTML(treinos[0], 'Treino selecionado');
   if(treinos.length > 1) $('studentWorkout').insertAdjacentHTML('beforeend', '<div class="poster-strip">'+treinos.slice(1).map(_posterHTML).join('')+'</div>');
   document.querySelectorAll('[data-treino-dia]').forEach(d => d.setAttribute('aria-pressed', String(d === b)));
   vincularInicio();
 });

 document.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const r=R.find(x=>x.id==b.dataset.r);iniciarComCheckin(r)});

 $('hs').innerHTML=histHTML(hist(me),{del:1,cm:cms(me),prefixo:'aluno_'});

 const cur=$('sel').value,L=[...new Set(hist(me).filter(h=>h.tipo!=='corrida').flatMap(h=>h.ex.map(x=>x.e)))].sort();
 $('sel').innerHTML=L.map(e=>'<option'+(e===cur?' selected':'')+'>'+esc(e)+'</option>').join('');

 renderProgressoAluno();
}

document.addEventListener('click', async e => {
  const bHab = e.target.closest('[data-hab]');
  if(bHab && bHab.dataset.hab === 'salvar'){
    if(!isLoaded){ mostrarAviso('Aguarde os dados carregarem antes de salvar.'); return; }
    const agua = parseFloat($('habAgua').value) || 0;
    const sono = parseFloat($('habSono').value) || 0;
    const hojeIso = hoje();
    if(!D.habitos[me]) D.habitos[me] = {};
    D.habitos[me][hojeIso] = { agua, sono };
    const salvo = await savePartial('habitos', me, D.habitos[me]);
    if(!salvo){ mostrarAviso('Não foi possível salvar seus hábitos. Tente novamente.'); return; }
    renderHabitos();
    mostrarAviso('Hábitos salvos');
  }

  const btnCooper = e.target.closest('[data-cooper]');
  if(btnCooper && btnCooper.dataset.cooper === 'novo'){
    cooperFormAberto = true;
    tab = 0;
    view();
    $('cooperDist').focus();
    $('cooperSectionAluno').scrollIntoView({behavior:'smooth',block:'center'});
    return;
  }
  if(btnCooper && btnCooper.dataset.cooper === 'salvar'){
    if(!isLoaded){ mostrarAviso('Aguarde os dados carregarem antes de salvar.'); return; }
    const distInput = parseFloat($('cooperDist').value);
    if(isNaN(distInput) || distInput <= 0){
      alert('Insira uma distância válida em metros.');
      return;
    }
    const hojeIso = hoje();
    const vo2 = (distInput - 504.9) / 44.73;
    const novoTeste = {
      id: Date.now(),
      d: hojeIso,
      dist: distInput,
      vo2: Math.max(0, vo2)
    };
    if(!D.cooper[me]) D.cooper[me] = [];
    D.cooper[me].unshift(novoTeste);
    const salvo = await savePartial('cooper', me, D.cooper[me]);
    if(!salvo){ D.cooper[me].shift(); mostrarAviso('Não foi possível salvar o teste. Tente novamente.'); return; }
    $('cooperDist').value = '';
    cooperFormAberto = false;
    alert('Teste de Cooper registrado em ' + dtFull(hojeIso) + ' e zonas calculadas!');
    view();
  }
});

$('sel').onchange = () => renderProgressoAluno();
$('selPeriodo').onchange = () => renderProgressoAluno();

function renderZonasCooperAluno(){
  const list = (D.cooper && D.cooper[me]) || [];
  const container = $('cooperZonasRes');
  if(!container) return;

  if(!list.length){
    container.innerHTML = '<p class="mu" style="font-size:0.8rem">Nenhum teste registrado ainda. Insira sua distância acima.</p>';
    return;
  }

  const paces = calcularPacesCooper(me);
  if(!paces) return;

  container.innerHTML = `
    <div style="background:var(--bg2); padding:10px; border-radius:12px; font-size:0.85rem; display:grid; gap:4px">
      <div><b>📅 Último Teste (${dtFull(paces.dataUltimo)}):</b> ${paces.distUltimo} metros</div>
      <div style="margin-top:4px; border-top:1px solid var(--ln); padding-top:4px"><b>⚡ Ritmos Ideais por Zona (Baseado no Cooper):</b></div>
      <div class="mu">• <b>Z1 (Regenerativo):</b> ${paces.Z1}</div>
      <div class="mu">• <b>Z2 (Aeróbico Base):</b> ${paces.Z2}</div>
      <div class="mu">• <b>Z3 (Tempo / Moderado):</b> ${paces.Z3}</div>
      <div class="mu">• <b>Z4 (Limiar):</b> ${paces.Z4}</div>
      <div class="mu">• <b>Z5 (VO2máx):</b> ${paces.Z5}</div>
    </div>
  `;
}

function renderProgressoCooperAluno(){
  const list = (D.cooper && D.cooper[me]) || [];
  const card = $('cpHistoryCard');
  if(!card) return;

  let maxDist = 0, maxVo2 = 0;
  list.forEach(t => {
    if(t.dist > maxDist) maxDist = t.dist;
    if(t.vo2 > maxVo2) maxVo2 = t.vo2;
  });

  if($('cpMaxDist')) $('cpMaxDist').textContent = maxDist > 0 ? maxDist + ' m' : '–';
  if($('cpMaxVo2')) $('cpMaxVo2').textContent = maxVo2 > 0 ? fmt(maxVo2) : '–';
  if($('cpTotalTests')) $('cpTotalTests').textContent = list.length;

  card.innerHTML = renderCooperPrePosHTML(list);
}

function renderProgressoAnamneseAluno(){
  const list = getAnamneseList(me);
  const card = $('anamHistoryCard');
  if(!card) return;
  card.innerHTML = renderAnamnesePrePosHTML(list);
}

// CORREÇÃO DE CÁLCULO DE 1RM BASEADO EM RPE (Fórmula Epley Ajustada por RIR/RPE)
function calcularRmEfetivo(kg, reps, rpeStr) {
  if(kg <= 0 || reps <= 0) return 0;
  let rir = 0;
  const rpe = parseFloat(rpeStr);
  if(!isNaN(rpe) && rpe >= 6 && rpe <= 10){
    rir = Math.max(0, 10 - rpe);
  }
  const repsEfetivas = reps + rir;
  return repsEfetivas <= 1 ? kg : kg * (1 + repsEfetivas / 30);
}

function registrosEvolucao(historico,nome){
  return historico.filter(w=>w.tipo!=='corrida').map(w=>({w,series:(w.ex||[]).filter(x=>norm(x.e)===norm(nome)).flatMap(x=>(x.s||[]).filter(st=>st.done===true||(st.rf!=null&&String(st.rf).trim()!==''&&String(st.rf)!=='0')).map(st=>({...st,nota:x.nota||''})))})).filter(item=>item.series.length).sort((a,b)=>String(b.w.d).localeCompare(String(a.w.d))||Number(b.w.ini||0)-Number(a.w.ini||0));
}
function repsRegistradas(s){const value=String(s.rf??'').trim();return /^\d+$/.test(value)&&Number(value)>0?Number(value):null;}
function compararExecucoes(atual,anterior){
  if(!atual||!anterior)return 'Registre pelo menos duas sessões para comparar.';
  const pares=atual.series.filter(s=>s.t!=='A'&&repsRegistradas(s)).map(s=>({s,old:anterior.series.find(o=>o.t!=='A'&&(o.t||'T')===(s.t||'T')&&repsRegistradas(o)===repsRegistradas(s)&&Number.isFinite(Number(o.kg))&&o.kg!==''&&o.kg!=null)})).filter(p=>p.old&&p.s.kg!==''&&p.s.kg!=null&&Number.isFinite(Number(p.s.kg)));
  if(!pares.length)return 'As repetições ou os tipos de série mudaram. Compare os registros abaixo; a carga isolada não indica melhora.';
  const {s,old}=pares[0],delta=Number(s.kg)-Number(old.kg);
  return `Uma série de ${repsRegistradas(s)} repetições: ${fmt(old.kg)} kg → ${fmt(s.kg)} kg (${delta>0?'+':''}${fmt(delta)} kg). Confira também esforço, amplitude e técnica; esses registros não comprovam melhora sozinhos.`;
}
function graficoEvolucao(registros){
  const pontos=registros.slice(0,12).reverse().map(p=>{const valid=p.series.filter(s=>repsRegistradas(s)&&s.kg!==''&&s.kg!=null&&Number.isFinite(Number(s.kg))&&Number(s.kg)>=0&&s.t!=='A');return {p,s:valid.sort((a,b)=>Number(b.kg)-Number(a.kg))[0]};}).filter(p=>p.s);
  if(!pontos.length)return '';
  const max=Math.max(1,...pontos.map(p=>Number(p.s.kg)));
  return `<details class="evolution-session"><summary>Evolução de carga e repetições</summary><p class="mu">Maior carga registrada por sessão, acompanhada das repetições da mesma série. Até 12 sessões recentes; aquecimento não incluído.</p>${pontos.map(({p,s})=>`<div class="evolution-bar"><span>${esc(dt(p.w.d))}</span><div><i style="width:${Math.max(2,Number(s.kg)/max*100)}%"></i><b>${fmt(s.kg)} kg × ${repsRegistradas(s)} reps</b></div></div>`).join('')}</details>`;
}
function renderProgressoAluno(){
  const nome=$('sel').value,periodo=$('selPeriodo')?.value||'90';
  let h=hist(me);
  if(periodo!=='todos'){const corte=new Date();corte.setHours(0,0,0,0);corte.setDate(corte.getDate()-(periodo==='30'?30:90)+1);h=h.filter(w=>w.d>=hoje(corte.getTime())&&w.d<=hoje());}
  const registros=registrosEvolucao(h,nome),series=registros.flatMap(p=>p.series),cargas=series.filter(s=>s.kg!==''&&s.kg!=null&&Number.isFinite(Number(s.kg))&&Number(s.kg)>=0).map(s=>Number(s.kg));
  $('p1').textContent=series.length||'–';$('p2').textContent=cargas.length?fmt(Math.max(...cargas))+' kg':'–';$('p3').textContent=registros.length;
  const serieTexto=s=>`${s.kg!==''&&s.kg!=null?esc(String(s.kg))+' kg':'Carga não informada'} × ${s.rf!=null&&String(s.rf).trim()!==''?esc(String(s.rf)):'repetições não informadas'}`;
  $('ch').innerHTML=`<h3>${esc(nome||'Escolha um exercício')}</h3><p class="mu">Somente séries registradas. Carga, repetições e esforço devem ser lidos juntos.</p>${registros.length?`<section class="evolution-compare"><h4>Últimas duas sessões</h4><p>${esc(compararExecucoes(registros[0],registros[1]))}</p><div class="evolution-pair">${registros.slice(0,2).map((p,i)=>`<div><b>${i?'Anterior':'Mais recente'} · ${esc(dt(p.w.d))}</b>${p.series.map(s=>`<p>${serieTexto(s)}<small>${s.t==='A'?'Aquecimento · ':s.t==='D'?'Redução · ':''}RPE ${esc(String(s.rpef||'não informado'))}</small></p>`).join('')}</div>`).join('')}</div></section>${graficoEvolucao(registros)}<h4>Sessões do período</h4><p class="mu">Abra uma data para conferir todas as séries e observações.</p>${registros.map(p=>`<details class="evolution-session"><summary>${esc(dt(p.w.d))} · ${esc(p.w.n||'Treino')} · ${p.series.length} séries</summary><table><thead><tr><th>Série</th><th>Carga × reps / tempo</th><th>RPE realizado</th></tr></thead><tbody>${p.series.map((s,i)=>`<tr><td>${i+1}${s.t==='A'?' · A':s.t==='D'?' · D':''}</td><td>${serieTexto(s)}</td><td>${esc(String(s.rpef||'—'))}</td></tr>`).join('')}</tbody></table>${[...new Set(p.series.map(s=>s.nota).filter(Boolean))].map(n=>'<p>'+esc(n)+'</p>').join('')}</details>`).join('')}`:'<p>Nenhuma execução registrada deste exercício no período. Experimente ampliar o período.</p>'}`;
}

// ===== Etapa 2: Resumo do treino ao finalizar =====
let _prBannerTimeout = null;
function mostrarBannerPR(){
  const banner = $('prBanner');
  if(!banner) return;
  if(_prBannerTimeout) clearTimeout(_prBannerTimeout);
  banner.classList.remove('show');
  void banner.offsetWidth;
  banner.classList.add('show');
  _prBannerTimeout = setTimeout(() => {
    banner.classList.remove('show');
    _prBannerTimeout = null;
  }, 4500);
}

function proximoTreinoResumo(){
  const lista = rts(me);
  const pref = ['dom','seg','ter','qua','qui','sex','sab'];
  const diaHoje = new Date().getDay();
  for(let k = 1; k <= 7; k++){
    const dia = pref[(diaHoje + k) % 7];
    const r = lista.find(x => x.diaSemana && norm(x.diaSemana).startsWith(dia));
    if(r) return { r, k };
  }
  return null;
}
function mostrarResumoTreino(w, isPR){
  const el = $('modalResumo'); if(!el || !me) return;
  window.resumoTreinoAtual = w;
  const ehCorrida = w.tipo === 'corrida';
  let volume = 0, feitas = 0, total = 0;
  (w.ex || []).forEach(x => (x.s || []).forEach(s => {
    total++;
    if(serieFeita(s)){ feitas++; volume += (s.kg || 0) * repsDe(s); }
  }));
  const minutos = Math.max(1, Math.round((w.dur || 0) / 60));
  const datas = new Set(hist(me).map(h => h.d));
  let seq = 0;
  for(let i = 0; i < 365; i++){
    if(datas.has(hoje(Date.now() - i * 864e5))) seq++;
    else if(i === 0) continue;
    else break;
  }
  const prox = proximoTreinoResumo();
  const proxHTML = prox
    ? `<div class="res-linha"><span>${prox.k === 1 ? 'Amanhã' : esc(prox.r.diaSemana || '')}</span>${esc(prox.r.n)}</div>`
    : `<div class="res-linha"><span>Próximo</span>Confira sua ficha com o treinador</div>`;
  const tiles = [
    !ehCorrida ? `<div><small>Volume total</small><b>${Math.round(volume).toLocaleString('pt-BR')} kg</b></div>` : '',
    !ehCorrida ? `<div><small>Séries feitas</small><b>${feitas}/${total}</b></div>` : '',
    `<div><small>Duração</small><b>${minutos} min</b></div>`,
    `<div><small>Dias seguidos</small><b>${seq}</b></div>`
  ].join('');
  el.innerHTML = `
    <div class="res-topo">
      <small>Treino concluído</small>
      <b>${esc(w.n)}</b>
    </div>
    ${isPR ? `<div class="res-pr"><b>Novo recorde pessoal</b><span>Você superou sua melhor força em um dos exercícios.</span></div>` : ''}
    <div class="res-kpis">${tiles}</div>
    <div class="res-h">Próximo treino</div>
    ${proxHTML}
    <button class="btn t" style="margin-top:18px" onclick="fecharResumoTreino(true)">Compartilhar treino</button>
    <button class="btn g" style="margin-top:8px" onclick="fecharResumoTreino(false)">Voltar ao início</button>`;
  el.hidden = false;
}
function fecharResumoTreino(compartilhar){
  const el = $('modalResumo'); if(el) el.hidden = true;
  const w = window.resumoTreinoAtual;
  window.resumoTreinoAtual = null;
  if(compartilhar && w) abrirCompartilhar(w);
}

function fecharCheckin(){ $('modalCheckin').hidden = true; }

// Abre o treino; se já houver um em andamento, retoma em vez de iniciar outro
function iniciarComCheckin(r){
  if(W){
    if(String(W.rotinaId) !== String(r.id)) mostrarAviso('Continuando o treino "' + W.n + '" que já estava em andamento');
    renderW(); $('w').hidden = false;
    return;
  }
  window.rotinaCheckin = r;
  const modal = $('modalCheckin');
  modal.innerHTML = `
    <div class="modal-box">
      <h3 style="color:var(--pri); margin-bottom:6px">⚡ Check-in de Prontidão</h3>
      <p class="mu" style="margin-bottom:16px">Como você está se sentindo para iniciar o treino "${esc(r.n)}" hoje?</p>

      <label class="mu" style="font-size:0.75rem">🔋 Disposição / Energia (1 a 5)</label>
      <select class="t" id="chkDisp" style="margin-bottom:12px">
        <option value="5">5 - Excelente / Muito Disposto</option>
        <option value="4">4 - Bom</option>
        <option value="3" selected>3 - Normal / Ok</option>
        <option value="2">2 - Cansado / Baixa Energia</option>
        <option value="1">1 - Exausto</option>
      </select>

      <label class="mu" style="font-size:0.75rem">😴 Qualidade do Sono (1 a 5)</label>
      <select class="t" id="chkSono" style="margin-bottom:12px">
        <option value="5">5 - Ótima noite de sono</option>
        <option value="4">4 - Boa</option>
        <option value="3" selected>3 - Regular</option>
        <option value="2">2 - Ruim / Mal dormido</option>
        <option value="1">1 - Péssima</option>
      </select>

      <label class="mu" style="font-size:0.75rem">⚠️ Sente alguma dor articular ou incômodo?</label>
      <input class="t" id="chkDor" placeholder="Ex: Nenhuma (ou especifique local e intensidade)" aria-label="Dor ou incômodo" style="margin-bottom:20px">

      <div style="display:flex; gap:10px"><button class="btn g" style="flex:1" onclick="fecharCheckin()">Voltar</button><button class="btn t" style="flex:2" onclick="confirmarCheckinEStart()">Prosseguir para o Treino</button></div>
    </div>
  `;
  modal.hidden = false;
}

function confirmarCheckinEStart(){
  const r = window.rotinaCheckin;
  const disp = parseInt($('chkDisp').value) || 3;
  const sono = parseInt($('chkSono').value) || 3;
  const dor = $('chkDor').value.trim();

  $('modalCheckin').hidden = true;
  start(r, { disp, sono, dor });
}

function start(r, readinessData){
  W = {
    id: Date.now() + Math.floor(Math.random() * 10000),
    rotinaId: r.id,
    semana: r.semanaAtual || 1,
    prescricaoVersao: r.version || 1,
    n: r.n,
    tipo: r.tipo || 'musculacao',
    d: hoje(),
    dur: 0,
    ini: Date.now(),
    readiness: readinessData || { disp: 3, sono: 3, dor: 'Nenhuma' },
    ex: JSON.parse(JSON.stringify(r.ex))
  };

  const hList = hist(me);
  W.ex.forEach(x=>{
    if(x.s){
      let ultimaSerieHistorico = null;
      for(let ant of hList){
        if(ant.ex){
          let achado = ant.ex.find(e => e.e === x.e);
          if(achado && achado.s && achado.s.length > 0){
            ultimaSerieHistorico = achado.s;
            break;
          }
        }
      }

      x.s.forEach((s, si)=>{
        if(s.rf === undefined) s.rf = '';
        if(s.rpef === undefined) s.rpef = '';

        if(ultimaSerieHistorico && ultimaSerieHistorico[si]){
          const serieAntiga = ultimaSerieHistorico[si];
          if(s.kg === 0 || s.kg === undefined){
            s.kg = serieAntiga.kg !== undefined ? serieAntiga.kg : 0;
          }
        }
      });
    }
  });

  saveActiveWorkout();
  iniciarCronometro();
  renderW();
}

function abrirRpeInfo(){
  const modal = $('modalRpeInfo');
  modal.innerHTML = `
    <div class="modal-box">
      <div class="exercise-picker-heading">
        <h3 style="color:var(--pri)">ℹ️ O que é o RPE?</h3>
        <button class="x" onclick="document.getElementById('modalRpeInfo').hidden=true">✕ Fechar</button>
      </div>
      <div style="margin-top:12px; font-size:0.9rem; line-height:1.6; display:grid; gap:8px">
        <p><b>RPE (Rate of Perceived Exertion)</b> é a escala de esforço percebido de 1 a 10 que mede quão difícil foi a sua série:</p>
        <div>🔹 <b>RPE 10:</b> Esforço máximo. Nenhuma repetição a mais seria possível (Falha total).</div>
        <div>🔹 <b>RPE 9:</b> Muito difícil. Conseguiria no máximo 1 repetição extra.</div>
        <div>🔹 <b>RPE 8:</b> Difícil. Conseguiria fazer de 2 a 3 repetições extras.</div>
        <div>🔹 <b>RPE 7:</b> Moderado/Pesado. Conseguiria 4 repetições extras.</div>
        <div>🔹 <b>RPE abaixo de 6:</b> Muito leve ou aquecimento.</div>
        <p class="mu" style="margin-top:8px">Preencha no campo <b>RPE (Feito)</b> o valor correspondente ao esforço real que sentiu ao terminar as repetições.</p>
      </div>
    </div>
  `;
  modal.hidden = false;
}

/* ===== Compartilhar treino (Instagram / WhatsApp) ===== */
const LOGO_URL = '';
const MARCA_HANDLE = '@otavio_.reis';
let shareCtx = { w: null, formato: 'story', blob: null, url: '' };

function rrPath(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function fitFont(g, txt, maxW, px, peso, fam){ let s = px; g.font = peso + ' ' + s + 'px ' + fam; while(s > 28 && g.measureText(txt).width > maxW){ s -= 2; g.font = peso + ' ' + s + 'px ' + fam; } return s; }
function cortarTexto(g, txt, maxW){ if(g.measureText(txt).width <= maxW) return txt; let s = txt; while(s.length > 1 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; }
function carregarImg(src){ return new Promise(res => { if(!src) return res(null); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }
function destaquesImagemTreino(exs, isRun){
  return isRun
    ? exs.filter(e => String(e.real || '').trim()).slice(0, 3)
    : exs.filter(e => e.nSer > 0).sort((a, b) => b.max - a.max).slice(0, 3);
}

async function gerarImagemTreino(w, formato){
  const feed = formato === 'feed';
  const CW = 1080, CH = feed ? 1350 : 1920, PAD = 84;
  const SAFE_T = feed ? 70 : 240;    // área do Stories ocupada pela interface do app
  const SAFE_B = feed ? 70 : 280;
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d');
  const FD = '"Barlow Condensed","Plus Jakarta Sans",Arial,sans-serif', FH = '"Plus Jakarta Sans",Arial,sans-serif';
  const isRun = w.tipo === 'corrida';
  const exs = (w.ex || []).map(x => {
    const ss = isRun ? [] : work(x.s || []).filter(serieFeita);
    return { n: x.e, nSer: ss.length, max: Math.max(0, ...ss.map(s => s.kg || 0)),
             vol: ss.reduce((t, s) => t + (s.kg || 0) * repsDe(s), 0), real: x.realizado };
  });
  const lista = destaquesImagemTreino(exs, isRun);
  const totSeries = exs.reduce((n, e) => n + e.nSer, 0);
  const vol = isRun ? 0 : Math.round(volW(w));
  const durTxt = (w.dur || 0) >= 60 ? Math.round(w.dur / 60) + ' min' : mmss(w.dur || 0);
  const primeiro = (((D.perfis[me] || {}).n) || '').split(' ')[0];

  // fundo
  const bg = g.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, '#17171C'); bg.addColorStop(1, '#09090B');
  g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
  const gl = g.createRadialGradient(CW * .95, CH * .18, 0, CW * .95, CH * .18, CW * .9);
  gl.addColorStop(0, 'rgba(255,208,0,0.26)'); gl.addColorStop(1, 'rgba(255,208,0,0)');
  g.fillStyle = gl; g.fillRect(0, 0, CW, CH);

  let y = SAFE_T;
  // marca
  const logo = await carregarImg(LOGO_URL);
  if(logo){
    const lh = feed ? 64 : 76, lw = Math.min(420, logo.width * lh / logo.height);
    g.drawImage(logo, PAD, y, lw, lh);
  } else {
    const marcaH = feed ? 64 : 76;
    rrPath(g, PAD, y, marcaH, marcaH, 20); g.fillStyle = '#FFD000'; g.fill();
    g.fillStyle = '#09090B'; g.font = '800 ' + (feed ? 48 : 56) + 'px ' + FD; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('R', PAD + marcaH / 2, y + marcaH / 2 + 3);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const marcaX = PAD + marcaH + 12;
    g.font = '800 ' + (feed ? 42 : 48) + 'px ' + FH; g.fillStyle = '#FAFAFA'; g.fillText('eis ', marcaX, y + marcaH * .74);
    const wd = g.measureText('eis ').width; g.fillStyle = '#FFD000'; g.fillText('Personal', marcaX + wd, y + marcaH * .74);
  }
  y += (feed ? 64 : 76) + (feed ? 34 : 48);

  // selo
  const selo = w.pr ? 'NOVO RECORDE' : 'TREINO CONCLUÍDO';
  g.font = '800 22px ' + FH; const sw = g.measureText(selo).width + 40;
  rrPath(g, PAD, y, sw, 44, 22);
  if(w.pr){ g.fillStyle = '#FFD000'; g.fill(); g.fillStyle = '#09090B'; }
  else { g.fillStyle = 'rgba(255,255,255,0.10)'; g.fill(); g.fillStyle = '#FAFAFA'; }
  g.fillText(selo, PAD + 20, y + 30);
  y += 44 + (feed ? 24 : 36);

  // título e quem treinou
  const titulo = String(w.n || 'Treino').toUpperCase();
  const tsz = fitFont(g, titulo, CW - 2 * PAD, feed ? 112 : 150, 800, FD);
  g.fillStyle = '#FAFAFA'; g.font = '800 ' + tsz + 'px ' + FD;
  g.fillText(cortarTexto(g, titulo, CW - 2 * PAD), PAD, y + tsz * .86);
  y += tsz + (feed ? 8 : 14);
  g.font = '600 28px ' + FH; g.fillStyle = '#A1A1AA';
  g.fillText((primeiro ? primeiro + '  /  ' : '') + dtFull(w.d), PAD, y + 28);
  y += 28 + (feed ? 30 : 46);

  // destaque principal
  g.font = '700 24px ' + FH; g.fillStyle = '#A1A1AA';
  g.fillText(isRun ? 'DURAÇÃO' : 'VOLUME TOTAL', PAD, y); y += 10;
  const heroTxt = isRun ? durTxt : vol.toLocaleString('pt-BR');
  const hs = fitFont(g, heroTxt, CW - 2 * PAD - (isRun ? 0 : 165), feed ? 172 : 220, 800, FD);
  g.fillStyle = '#FFD000'; g.font = '800 ' + hs + 'px ' + FD;
  g.fillText(heroTxt, PAD, y + hs * .84);
  if(!isRun){ const hw = g.measureText(heroTxt).width; g.font = '800 64px ' + FD; g.fillStyle = '#FAFAFA'; g.fillText('kg', PAD + hw + 12, y + hs * .84); }
  y += hs + (feed ? 20 : 34);

  // três números
  if(!isRun){
    const itens = [[durTxt, 'DURAÇÃO'], [String(totSeries), 'SÉRIES'], [String(lista.length), 'EXERCÍCIOS']];
    const gap = 0, bw = (CW - 2 * PAD) / 3, bh = feed ? 92 : 108;
    itens.forEach(([v, l], k) => {
      const bx = PAD + k * (bw + gap);
      if(k) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(bx, y + 14, 1, bh - 28); }
      g.textAlign = 'left'; g.fillStyle = '#FAFAFA'; g.font = '800 ' + (feed ? 44 : 52) + 'px ' + FD;
      g.fillText(v, bx + (k ? 22 : 0), y + bh * .53);
      g.fillStyle = '#A1A1AA'; g.font = '700 18px ' + FH; g.fillText(l, bx + (k ? 22 : 0), y + bh * .82);
      g.textAlign = 'left';
    });
    y += bh + (feed ? 28 : 38);
  }

  // Destaques mostram apenas resultados presentes no treino concluído.
  if(lista.length){
    g.fillStyle = '#A1A1AA'; g.font = '700 22px ' + FH;
    g.fillText(isRun ? 'RESULTADOS' : 'DESTAQUES DO TREINO', PAD, y + 22);
    y += feed ? 38 : 44;
    lista.forEach((ex, i) => {
      const rowY = y + i * (feed ? 58 : 68);
      g.fillStyle = '#FFD000'; g.font = '800 22px ' + FD; g.fillText(String(i + 1).padStart(2, '0'), PAD, rowY + 26);
      g.fillStyle = '#FAFAFA';
      const nome = cortarTexto(g, String(ex.n || 'Exercício'), CW - 2 * PAD - 350);
      g.font = '700 26px ' + FH; g.fillText(nome, PAD + 52, rowY + 26);
      const detalhe = isRun ? String(ex.real).trim() : (ex.max > 0 ? ex.max.toLocaleString('pt-BR') + ' kg  /  ' : '') + ex.nSer + ' séries';
      g.textAlign = 'right'; g.fillStyle = '#A1A1AA'; g.font = '600 20px ' + FH;
      g.fillText(cortarTexto(g, detalhe, 300), CW - PAD, rowY + 26); g.textAlign = 'left';
      if(i < lista.length - 1){ g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(PAD + 52, rowY + (feed ? 42 : 50), CW - 2 * PAD - 52, 1); }
    });
  }

  // assinatura do treinador dentro da área segura para Story e Feed
  const handle = 'Instagram  ·  ' + (MARCA_HANDLE || 'Reis Personal');
  g.font = '700 24px ' + FH;
  const badgeW = Math.min(CW - 2 * PAD, g.measureText(handle).width + 56), badgeH = 56;
  const badgeX = (CW - badgeW) / 2, badgeY = CH - SAFE_B - badgeH - 8;
  rrPath(g, badgeX, badgeY, badgeW, badgeH, 32);
  g.fillStyle = 'rgba(255,208,0,0.10)'; g.fill();
  g.strokeStyle = 'rgba(255,208,0,0.42)'; g.lineWidth = 2; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#FFD000'; g.fillText(handle, CW / 2, badgeY + badgeH / 2);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  return new Promise(res => c.toBlob(res, 'image/png'));
}

async function prepararShare(){
  try{
    if(document.fonts && document.fonts.load){
      await document.fonts.load('800 80px "Barlow Condensed"');
      await document.fonts.load('700 34px "Plus Jakarta Sans"');
      await document.fonts.load('800 60px "Plus Jakarta Sans"');
    }
  }catch(e){}
  shareCtx.blob = await gerarImagemTreino(shareCtx.w, shareCtx.formato);
  if(shareCtx.url) URL.revokeObjectURL(shareCtx.url);
  shareCtx.url = URL.createObjectURL(shareCtx.blob);
  const on = f => shareCtx.formato === f ? 'on' : '';
  const modal = $('modalCheckin');
  modal.innerHTML = `<div class="modal-box" style="text-align:center">
    <h3 style="color:var(--pri);margin-bottom:4px">📸 Compartilhar treino</h3>
    <p class="mu" style="margin-bottom:10px">Imagem pronta para Instagram e WhatsApp</p>
    <div class="seg" style="width:max-content;margin:0 auto 12px"><button class="${on('story')}" onclick="trocarFormatoShare('story')">Story 9:16</button><button class="${on('feed')}" onclick="trocarFormatoShare('feed')">Feed 4:5</button></div>
    <img src="${shareCtx.url}" alt="Prévia do treino" style="max-width:100%;max-height:50vh;border-radius:16px;border:1px solid var(--ln)">
    <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px">
      <button class="btn t" onclick="enviarShare()">📸 Compartilhar / Salvar imagem</button>
      <button class="btn g" onclick="gerarPDFTreino()">📄 Gerar PDF</button>
      <button class="btn g" onclick="gerarLinkPublico()">🔗 Gerar link público</button>
      <button class="btn g" style="margin-top:8px" onclick="fecharShare()">Fechar</button>
    </div>
  </div>`;
  modal.hidden = false;
}
function abrirCompartilhar(w){
  if(!w) return;
  shareCtx.w = w; shareCtx.formato = 'story';
  prepararShare().catch(e => { console.error('Erro ao gerar imagem', e); alert('Não foi possível gerar a imagem agora.'); });
}
function trocarFormatoShare(f){ shareCtx.formato = f; prepararShare().catch(() => {}); }
function fecharShare(){ $('modalCheckin').hidden = true; if(shareCtx.url){ URL.revokeObjectURL(shareCtx.url); shareCtx.url = ''; } }

async function gerarPDFTreino(){
  const w = shareCtx.w;
  if(!w) return;
  const modal = $('modalCheckin');
  modal.innerHTML = `<div class="modal-box" style="text-align:center">
    <h3 style="color:var(--pri);margin-bottom:4px">📄 Gerando PDF...</h3>
    <p class="mu" style="margin-bottom:16px">Aguarde enquanto geramos o PDF do seu treino.</p>
    <div class="spell-spinner" aria-hidden="true">${Array.from({length:12},(_,i)=>'<i style="--i:'+i+'"></i>').join('')}</div>
  </div>`;
  modal.hidden = false;
  
  try{
    const { html2pdf } = await import('https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js');
    const elemento = document.createElement('div');
    elemento.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;padding:40px;background:white;color:black;font-family:Arial,sans-serif';
    elemento.innerHTML = gerarHTMLParaPDF(shareCtx.w);
    document.body.appendChild(elemento);
    
    await html2pdf().set({
      margin: 20,
      filename: 'treino-' + (shareCtx.w.d || hoje()) + '.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(elemento).save();
    
    document.body.removeChild(elemento);
    $('modalCheckin').hidden = true;
    mostrarAviso('PDF gerado com sucesso!');
  }catch(e){
    console.error('Erro ao gerar PDF:', e);
    alert('Erro ao gerar PDF: ' + e.message);
    $('modalCheckin').hidden = true;
  }
}

function gerarHTMLParaPDF(w){
  const isRun = w.tipo === 'corrida';
  const hojeStr = w.d || hoje();
  let html = `<div style="font-family:Arial,sans-serif;max-width:800px;margin:0 auto;padding:20px;color:#333">
    <div style="text-align:center;border-bottom:3px solid #FFD000;padding-bottom:20px;margin-bottom:30px">
      <h1 style="margin:0;font-size:2.5rem;color:#111">${esc(w.n)}</h1>
      <p style="margin:10px 0 0;font-size:1.1rem;color:#666">${esc(w.diaSemana)} · ${dtFull(w.d)}</p>
      ${w.instrucao ? '<p style="margin:10px 0 0;font-size:0.9rem;color:#888">'+esc(w.instrucao)+'</p>' : ''}
    </div>`;
  
  if(isRun){
    w.ex.forEach(x => {
      html += `<div style="margin-bottom:20px;padding:15px;border:1px solid #eee;border-radius:8px">
        <h3 style="margin:0 0 10px;color:#333">${esc(x.e)}</h3>
        <p style="margin:5px 0;color:#666"><b>Distância/Tempo:</b> ${esc(x.dist||'—')} · <b>Zona:</b> ${esc(x.zona||'Z2')}</p>
        <p style="margin:5px 0;color:#666"><b>Realizado:</b> ${esc(x.realizado||'Não informado')}</p>
      </div>`;
    });
  }else{
    w.ex.forEach(x => {
      if(!x.s || !x.s.length) return;
      html += `<div style="margin-bottom:20px;padding:15px;border:1px solid #eee;border-radius:8px">
        <h3 style="margin:0 0 10px;color:#333">${esc(x.e)}</h3>
        <p style="margin:5px 0;color:#666"><b>Descanso:</b> ${x.descanso||90}s ${x.liga ? '· Em bloco (Bi-set/Tri-set)' : ''}</p>
        <table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:0.9rem">
          <thead><tr style="background:#f5f5f5"><th style="padding:8px;border:1px solid #ddd;text-align:left">Série</th><th style="padding:8px;border:1px solid #ddd;text-align:center">Carga (kg)</th><th style="padding:8px;border:1px solid #ddd;text-align:center">Reps</th><th style="padding:8px;border:1px solid #ddd;text-align:center">RPE</th><th style="padding:8px;border:1px solid #ddd;text-align:center">RIR</th></tr></thead>
          <tbody>`;
      (x.s || []).forEach((s, si) => {
        const tipo = s.t === 'A' ? ' (Aquecimento)' : s.t === 'D' ? ' (Drop)' : '';
        html += `<tr><td style="padding:8px;border:1px solid #ddd">${si+1}${tipo}</td><td style="padding:8px;border:1px solid #ddd;text-align:center">${s.kg||0} kg</td><td style="padding:8px;border:1px solid #ddd;text-align:center">${esc(s.r||'—')}</td><td style="padding:8px;border:1px solid #ddd;text-align:center">${esc(s.rpe||'—')}</td><td style="padding:8px;border:1px solid #ddd;text-align:center">${esc(s.rir||'—')}</td></tr>`;
      });
      html += `</tbody></table></div>`;
    });
  }
  
  html += `<div style="margin-top:30px;padding-top:20px;border-top:1px solid #eee;text-align:center;color:#999;font-size:0.8rem">
    Gerado por Reis Personal em ${dtFull(hoje())} · ${esc(w.n)}
  </div></div>`;
  return html;
}

async function gerarLinkPublico(){
  const w = shareCtx.w;
  if(!w) return;
  const modal = $('modalCheckin');
  modal.innerHTML = `<div class="modal-box" style="text-align:center">
    <h3 style="color:var(--pri);margin-bottom:4px">🔗 Gerando link público...</h3>
    <p class="mu" style="margin-bottom:16px">Criando link temporário para compartilhar seu treino.</p>
    <div class="spell-spinner" aria-hidden="true">${Array.from({length:12},(_,i)=>'<i style="--i:'+i+'"></i>').join('')}</div>
  </div>`;
  modal.hidden = false;
  
  try{
    const payload = { treino: w, criadoEm: Date.now(), expiraEm: Date.now() + 7*24*60*60*1000 };
    const { data, error } = await supabase.functions.invoke('criar-link-treino', { body: payload });
    if(error) throw error;
    const link = data.link || `${location.origin}/treino.html?id=${data.id}`;
    
    modal.innerHTML = `<div class="modal-box" style="text-align:center">
      <h3 style="color:var(--ok);margin-bottom:4px">✅ Link criado!</h3>
      <p class="mu" style="margin-bottom:12px">Válido por 7 dias.</p>
      <input class="t" value="${link}" readonly style="margin-bottom:12px;text-align:center" onclick="this.select()">
      <div style="display:flex;gap:8px;justify-content:center">
        <button class="btn t" onclick="navigator.clipboard.writeText('${link}');mostrarAviso('Link copiado!')">📋 Copiar</button>
        <button class="btn g" onclick="navigator.share({title:'Meu treino',text:'Confira meu treino:',url:'${link}'})">📤 Compartilhar</button>
        <button class="btn g" onclick="$('modalCheckin').hidden=true">Fechar</button>
      </div>
    </div>`;
  }catch(e){
    console.error('Erro ao gerar link:', e);
    alert('Erro ao gerar link: ' + e.message);
    $('modalCheckin').hidden = true;
  }
}
async function enviarShare(){
  if(!shareCtx.blob) return;
  const nome = 'treino-' + (shareCtx.w.d || hoje()) + '.png';
  try{
    const file = new File([shareCtx.blob], nome, { type: 'image/png' });
    if(navigator.canShare && navigator.canShare({ files: [file] })){ await navigator.share({ files: [file], title: 'Meu treino' }); return; }
  }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = shareCtx.url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  alert('Imagem salva! Agora é só postar no Instagram (Stories ou Feed).');
}
function compartilharPorIdx(idx){ abrirCompartilhar(hist(me)[idx]); }

function antSeriesDe(nome){
  const antEx = hist(me).find(a => a.ex && a.ex.some(e => e.e === nome && e.s && e.s.length));
  return antEx ? antEx.ex.find(e => e.e === nome && e.s && e.s.length).s : [];
}

function gerarHistoricoExercicioBottomSheet(nome){
  const historico = hist(me).filter(w => w.ex && w.ex.some(e => e.e === nome && e.s && e.s.some(s => s.done)));
  if(!historico.length){
    return `<div class="bottom-sheet-content"><div class="bs-header"><h3>${esc(nome)}</h3><button class="x" onclick="fecharHistoricoExercicio()">✕</button></div><p class="mu">Nenhum histórico para este exercício.</p></div>`;
  }
  let h = `<div class="bottom-sheet-content"><div class="bs-header"><h3>${esc(nome)}</h3><button class="x" onclick="fecharHistoricoExercicio()">✕</button></div><div class="bs-list">`;
  historico.forEach(w => {
    const ex = w.ex.find(e => e.e === nome);
    if(!ex || !ex.s) return;
    const seriesFeitas = ex.s.filter(s => s.done);
    if(!seriesFeitas.length) return;
    h += `<details class="bs-session" open><summary>${esc(w.n)} · ${esc(dt(w.d))} · ${mmss(w.dur)}</summary>`;
    seriesFeitas.forEach(s => {
      h += `<div class="bs-set"><span>${fmt(s.kg||0)} kg × ${esc(s.rf!==undefined?s.rf:s.r)}</span>`;
      if(s.rpef!==undefined&&s.rpef!=='') h += ` <span class="mu">RPE ${esc(s.rpef)}</span>`;
      if(s.rirf!==undefined&&s.rirf!=='') h += ` <span class="mu">RIR ${esc(s.rirf)}</span>`;
      h += `</div>`;
    });
    h += `</details>`;
  });
  h += `</div></div>`;
  return h;
}

function abrirHistoricoExercicio(nome){
  const modal = $('modalCheckin');
  modal.innerHTML = gerarHistoricoExercicioBottomSheet(nome);
  modal.hidden = false;
}

function fecharHistoricoExercicio(){
  const modal = $('modalCheckin');
  modal.hidden = true;
}

function toggleFullscreenTreino(){
  const wEl = $('w');
  if(!wEl) return;
  
  if(wEl.classList.contains('fullscreen')){
    wEl.classList.remove('fullscreen');
    document.body.classList.remove('treino-fullscreen');
    document.exitFullscreen?.catch(()=>{});
  }else{
    wEl.classList.add('fullscreen');
    document.body.classList.add('treino-fullscreen');
    wEl.requestFullscreen?.catch(()=>{});
  }
}

/* Agrupa exercícios em blocos (liga=true gruda no anterior, máx. 3). Fichas antigas (grupo) continuam funcionando. */
function montarBlocos(ex){
  const MAX_BLOCO = 3;
  const itens = []; let aberto = null;
  ex.forEach((x, xi) => {
    if(x.liga !== undefined){
      if(x.liga && itens.length && itens[itens.length - 1].xis.length < MAX_BLOCO){
        itens[itens.length - 1].xis.push(xi);
      } else {
        itens.push({xis:[xi]});
      }
      aberto = null;
      return;
    }
    const g = String(x.grupo || '').trim();
    if(!g){ aberto = null; itens.push({xis:[xi]}); return; }
    const max = /^bi/i.test(g) ? 2 : 3;
    const inicia = / A$/i.test(g);
    if(aberto && !inicia && aberto.max === max && aberto.xis.length < max) aberto.xis.push(xi);
    else { aberto = {xis:[xi], max}; itens.push(aberto); }
  });
  const total = {}, cont = {};
  itens.forEach(b => { if(b.xis.length > 1){ b.label = b.xis.length === 2 ? 'Bi-set' : 'Tri-set'; total[b.label] = (total[b.label] || 0) + 1; } });
  itens.forEach(b => { if(b.label){ cont[b.label] = (cont[b.label] || 0) + 1; b.n = cont[b.label]; b.total = total[b.label]; } });
  return itens;
}
function migrarLiga(ex){
  if(!ex || !ex.some(x => x.liga === undefined)) return;
  montarBlocos(ex).forEach(b => b.xis.forEach((xi, k) => { ex[xi].liga = k > 0; }));
  ex.forEach(x => { delete x.grupo; });
}
const letraEx = k => k < 26 ? String.fromCharCode(65 + k) : String(k + 1);

function serieRowHTML(xi, si, descansoSeg, antS){
  const s = W.ex[xi].s[si];
  const kgV = s.kg!==undefined&&s.kg!==null ? s.kg : '';
  const rTxt = String(s.r === undefined || s.r === null ? '' : s.r).trim();
  const ehTempo = /\d\s*(seg|s|min|m)\b/i.test(rTxt), soNumero = /^\d+([\-–]\d+)?$/.test(rTxt);
  const totalSeg = parseTempo(rTxt);
  const ch = chaveTimer(xi, si);
  const metaTxt = [
    rTxt ? 'Meta: ' + esc(rTxt) + (soNumero ? ' reps' : '') : '',
    (s.rpe!==undefined&&s.rpe!=='') ? 'RPE ' + esc(s.rpe) : '',
    (antS[si] && antS[si].kg && String(antS[si].rf) !== '0') ? 'Última vez: ' + fmt(antS[si].kg) + ' kg × ' + esc(antS[si].rf !== undefined ? antS[si].rf : (antS[si].r || '?')) : ''
  ].filter(Boolean).join(' · ');

  let timerHTML = '';
  if(totalSeg !== null && totalSeg > 0){
    const timerAtivo = exTimers[ch];
    if(timerAtivo){
      const restante = Math.max(0, Math.ceil((timerAtivo.fim - Date.now()) / 1000));
      timerHTML = `<div class="ex-timer ativo" id="extimer_${ch}"><span>⏱ ${mmss(restante)}</span><button class="stop" onclick="pararExTimer(${xi},${si});document.getElementById('extimer_${ch}').className='ex-timer';document.getElementById('extimer_${ch}').innerHTML=timerHTMLIdle(${xi},${si},${totalSeg})">⏹ Parar</button></div>`;
    } else if(s.done){
      timerHTML = `<div class="ex-timer concluido" id="extimer_${ch}"><span>✅ Concluído</span><button onclick="resetExTimer(${xi},${si},${totalSeg})">↺ Reiniciar</button></div>`;
    } else {
      timerHTML = `<div class="ex-timer" id="extimer_${ch}">${timerHTMLIdle(xi, si, totalSeg)}</div>`;
    }
  }

  return `<div class="sr ${s.done?'d':''}">
          <button class="ty ${s.t==='A'?'tA':s.t==='F'?'tF':s.t==='D'?'tD':''}" onclick="toggleSerieTipo(${xi}, ${si})">${s.t||(si+1)}</button>
          <label class="sf"><span>Kg</span><input type="number" inputmode="decimal" step="0.5" value="${kgV}" onfocus="this.select()" oninput="W.ex[${xi}].s[${si}].kg=this.value!==''?parseFloat(this.value):0;saveActiveWorkout()"></label>
          <label class="sf"><span>${ehTempo ? '⏱ Tempo' : 'Reps'}</span><input type="text" inputmode="${ehTempo ? 'text' : 'numeric'}" value="${esc(s.rf!==undefined?s.rf:'')}" placeholder="${esc(s.r||'')}" onfocus="this.select()" oninput="W.ex[${xi}].s[${si}].rf=this.value;saveActiveWorkout()"></label>
          <label class="sf"><span>RPE</span><input type="text" inputmode="decimal" value="${esc(s.rpef!==undefined?s.rpef:'')}" placeholder="${esc(s.rpe||'')}" onfocus="this.select()" oninput="W.ex[${xi}].s[${si}].rpef=this.value;saveActiveWorkout()"></label>
          <button class="ck" aria-pressed="${s.done ? 'true' : 'false'}" aria-label="${s.done ? 'Série concluída' : 'Concluir série'}" onclick="toggleSerieDone(${xi}, ${si}, ${descansoSeg})">✓</button>
          ${metaTxt ? `<div class="sr-meta">${metaTxt}</div>` : ''}
          ${timerHTML}
        </div>`;
}

function notasHTML(xi, titulo){
  const x = W.ex[xi];
  const temRegistro=!!(x.nota||x.videoAluno);
  return `<details class="workout-ex-notes" style="margin-top:10px" ${temRegistro?'open':''}>
          <summary>${titulo?'<b>'+titulo+'</b> · ':''}${temRegistro?'Nota e vídeo registrados':'Adicionar nota ou vídeo'}<span>${temRegistro?'Editar':'Opcional'}</span></summary>
          <div class="workout-ex-notes-fields">
            <input class="t" aria-label="Nota ou observação para o treinador" placeholder="Nota ou observação para o treinador..." value="${esc(x.nota||'')}" oninput="W.ex[${xi}].nota=this.value;saveActiveWorkout()">
            <input class="t" aria-label="Link do seu vídeo executando (opcional)" type="url" placeholder="Link do seu vídeo executando (opcional)" value="${esc(x.videoAluno||'')}" oninput="W.ex[${xi}].videoAluno=this.value;saveActiveWorkout()">
          </div>
        </details>`;
}

function exercicioHTML(xi){
  const x = W.ex[xi];
  const descansoSeg = descansoDe(x.descanso);
  const antS = antSeriesDe(x.e);
  let h = `<div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center">
          <h3 onclick="abrirHistoricoExercicio('${esc(x.e)}')">${esc(x.e)}</h3>
          ${x.v ? '<a class="vd" href="'+esc(x.v)+'" target="_blank" rel="noopener">▶ Vídeo</a>' : ''}
        </div>
        <div class="mu" style="margin-top:2px">⏱️ ${descansoSeg > 0 ? 'Descanso sugerido: <b>' + descansoSeg + 's</b> após cada série' : '<b>Sem descanso</b> entre as séries'} (💡 Carga e repetições sugeridas baseadas no último treino)</div>
        ${planStudentExtras(x,xi)}
        <div class="sets">`;
  (x.s || []).forEach((s, si) => { h += serieRowHTML(xi, si, descansoSeg, antS); });
  return h + `</div>${notasHTML(xi)}</div>`;
}

function blocoHTML(b){
  const xs = b.xis.map(i => ({ i, x: W.ex[i] }));
  const nRod = Math.max(...xs.map(o => (o.x.s || []).length));
  const descs = xs.map(o => descansoDe(o.x.descanso));
  const seq = xs.map((o, k) => letraEx(k)).join(' → ');
  const comoDesc = descs.some(d => d > 0)
    ? 'Descanso depois de cada exercício: <b>' + xs.map((o, k) => letraEx(k) + ' ' + (descs[k] > 0 ? descs[k] + 's' : 'direto')).join(' · ') + '</b>.'
    : '<b>Sem descanso</b> entre eles: emende direto até o fim de cada rodada.';
  let h = `<div class="bloco">
    <span class="bloco-tag">⚡ ${b.label} ${b.n} de ${b.total}</span>
    <div class="bloco-ex">${xs.map((o, k) => `<div><span class="ltr">${letraEx(k)}</span><span>${esc(o.x.e)}</span>${o.x.v ? ' <a class="vd" style="margin-top:0" href="'+esc(o.x.v)+'" target="_blank" rel="noopener">▶ Vídeo</a>' : ''}</div>`).join('')}</div>
    <div class="bloco-how">Faça <b>${seq}</b> em sequência. ${comoDesc} Repita por <b>${nRod} rodada${nRod > 1 ? 's' : ''}</b>.</div>`;
  for(let r = 0; r < nRod; r++){
    h += `<div class="rodada"><div class="rodada-t">Rodada ${r + 1} de ${nRod}</div>`;
    xs.forEach((o, k) => {
      if(!(o.x.s && o.x.s[r])) return;
      const d = descs[k];
      if(r === 0) h += planStudentExtras(o.x,o.i);
      h += `<div class="sr-nome"><span class="ltr">${letraEx(k)}</span>${esc(o.x.e)}${d > 0 ? ' <span class="mu" style="font-weight:600">· descanso ' + d + 's</span>' : ''}</div>` + serieRowHTML(o.i, r, d, antSeriesDe(o.x.e));
    });
    h += `</div>`;
  }
  h += `<div style="margin-top:14px">${xs.map((o, k) => notasHTML(o.i, letraEx(k) + ' · ' + esc(o.x.e))).join('')}</div></div>`;
  return h;
}

function renderW(){
  const w = W;
  const isRun = w.tipo === 'corrida';
  const _tot = isRun ? 0 : w.ex.reduce((n,x)=>n+(x.s||[]).length,0), _ok = isRun ? 0 : w.ex.reduce((n,x)=>n+(x.s||[]).filter(s=>s.done).length,0);
  const serieTxt = _tot ? ' · ' + _ok + '/' + _tot + ' séries' : '';
  let h = `<div class="wt"><button class="x" onclick="voltarDoTreino()" aria-label="Voltar para a tela inicial" style="padding:6px 8px 6px 0">‹ Voltar</button><div style="display:flex; align-items:center; gap:12px"><div><div class="mu" style="font-size:0.75rem">Sessão em Andamento${serieTxt}</div><div class="wt-title">${esc(w.n)}</div></div></div><div class="wt-right"><button class="btn s g" onclick="toggleFullscreenTreino()" aria-label="Modo foco (tela cheia)" title="Modo foco" style="padding:6px 10px;font-size:0.85rem">⛶</button><div class="wt-timer" id="wt-t">${mmss(durAtual())}</div></div></div>`;

  h += `<details class="rest-settings"><summary>Alertas do descanso</summary><div><button class="btn s g" id="btnSom" aria-pressed="${somOn}" onclick="alternarSom()">${somOn?'Som ligado':'Som desligado'}</button><button class="btn s g" id="btnVibracao" aria-pressed="${vibracaoOn}" onclick="alternarVibracao()" ${typeof navigator.vibrate!=='function'?'disabled':''}>${vibracaoOn?'Vibração ligada':'Vibração desligada'}</button></div><p class="mu">Som e vibração dependem do aparelho e podem não funcionar com a tela bloqueada.${typeof navigator.vibrate!=='function'?' Este navegador não oferece vibração.':''}</p></details>`;
  if(rest > 0){
    h += `<div class="rest"><span id="rest-t">Descanso: ${mmss(rest)}</span><button class="x" onclick="ajustarDescanso(30)" aria-label="Acrescentar 30 segundos ao descanso">+30 s</button><button class="x" onclick="pararDescanso();renderW()">Encerrar</button></div>`;
  }

  h += `<main style="padding-top:16px">`;

  if(isRun){
    const pacesAluno = calcularPacesCooper(me);
    if(pacesAluno){
      h += `<div class="card" style="border-left: 3px solid var(--acc); margin-bottom: 16px;">
        <h3 style="color:var(--acc); font-size:0.95rem">⚡ Seus Ritmos por Zona (Cooper)</h3>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:6px; margin-top:8px; font-size:0.82rem">
          <div><b>Z1:</b> ${pacesAluno.Z1}</div>
          <div><b>Z2:</b> ${pacesAluno.Z2}</div>
          <div><b>Z3:</b> ${pacesAluno.Z3}</div>
          <div><b>Z4:</b> ${pacesAluno.Z4}</div>
          <div style="grid-column: span 2"><b>Z5:</b> ${pacesAluno.Z5}</div>
        </div>
      </div>`;
    }

    h += `<div class="card"><h3>Registro de Corrida</h3>`;
    w.ex.forEach((x, i)=>{
      const paceSugeridoText = pacesAluno && /^Z[1-5]$/.test(x.zona) ? ` (Ritmo ideal: ${pacesAluno[x.zona]})` : '';

      h += `<div style="margin-top:12px"><label class="mu" style="font-size:0.75rem"><b>${esc(x.e)}</b> (Alvo: ${esc(x.dist||'-')} · Zona: <b style="color:var(--pri)">${esc(x.zona||'Z2')}</b>)${paceSugeridoText}</label><input class="t" id="run_res_${i}" placeholder="Ex: Feito 5.2 km em 28 min" aria-label="Resultado da corrida" style="margin-top:4px" value="${esc(x.realizado||'')}" oninput="W.ex[${i}].realizado=this.value;saveActiveWorkout()"></div>`;
    });
    h += `</div>`;
  } else {
    h += `<div style="margin-bottom:12px"><button class="btn g" style="width:100%; font-size:0.85rem; padding:10px" onclick="abrirRpeInfo()">ℹ️ O que é o RPE? (Clique para entender)</button></div>`;

    montarBlocos(w.ex).forEach(b => { h += b.label ? blocoHTML(b) : exercicioHTML(b.xis[0]); });
  }

  h += `</main><div class="workout-actionbar" role="group" aria-label="Ações do treino">
        <button type="button" class="btn t" data-workout-action="finish">Finalizar treino</button>
        <button type="button" class="btn g" data-workout-action="cancel">Cancelar treino</button>
        </div>`;

  const sc = $('w').scrollTop;
  $('w').innerHTML = h;
  $('w').hidden = false;
  $('w').scrollTop = sc;
}

async function handleWorkoutActionClick(event){
  const button = event.target.closest('[data-workout-action]');
  if(!button || !W) return;
  event.preventDefault();
  if(button.dataset.workoutAction === 'finish') solicitarPseFinalizacao();
  else if(button.dataset.workoutAction === 'cancel' && confirm('Cancelar treino atual?')){
    pararSessao();W=null;limparTreinoAtivo();$('w').hidden=true;view();
  } else if(button.dataset.workoutAction === 'confirm-finish'){
    if(finalizacaoEmAndamento)return;
    finalizacaoEmAndamento=true;button.disabled=true;button.textContent='Salvando treino…';
    try{await concluirFinalizacaoTreino();}
    catch(error){mostrarAviso(error.message||'Não foi possível salvar o treino.');}
    finally{finalizacaoEmAndamento=false;}
  } else if(button.dataset.workoutAction === 'cancel-finish') $('modalCheckin').hidden=true;
}
document.addEventListener('click',handleWorkoutActionClick);

// Voltar do treino: sem séries concluídas descarta a sessão; com progresso, pausa e mantém tudo salvo
function voltarDoTreino(){
  const temProgresso = W && (W.ex || []).some(x => (x.s || []).some(s => s.done));
  $('w').hidden = true;
  if(temProgresso){
    mostrarAviso('Treino pausado. Toque nele de novo para continuar.');
  } else {
    pararSessao(); W = null;
    limparTreinoAtivo();
  }
  view();
}

function toggleSerieTipo(xi, si){
  const tipos = [undefined, 'A', 'F', 'D'];
  const s = W.ex[xi].s[si];
  const idx = tipos.indexOf(s.t);
  s.t = tipos[(idx + 1) % tipos.length];
  saveActiveWorkout();
  renderW();
}

function toggleSerieDone(xi, si, tempoDescanso){
  const s = W.ex[xi].s[si];
  s.done = !s.done;
  saveActiveWorkout();
  pararDescanso();
  if(s.done && tempoDescanso > 0){
    prepararAudio();
    rest = tempoDescanso;
    restFim = Date.now() + tempoDescanso * 1000;
    W.restFim = restFim;
    window.restTimer = setInterval(restTick, 500);
  }
  saveActiveWorkout();
  renderW();
}

function solicitarPseFinalizacao(){
  if(!W)return;
  const semSeriesFeitas=W.tipo !== 'corrida' && !W.ex.some(x => (x.s || []).some(s => s.done));
  const modal = $('modalCheckin');
  modal.innerHTML = `
    <div class="modal-box">
      <h3 style="color:var(--pri); margin-bottom:6px">🔥 Avaliação Pós-Treino (PSE)</h3>
      ${semSeriesFeitas?'<p class="plan-warning" role="alert">Nenhuma série foi marcada como feita. Você ainda pode finalizar este treino.</p>':''}
      <p class="mu" style="margin-bottom:16px">De 1 a 10, qual foi o nível de esforço e cansaço geral deste treino?</p>

      <select class="t" id="selectPseFinal" style="margin-bottom:20px">
        <option value="10">10 - Máximo / Exaustão total</option>
        <option value="9">9 - Muito pesado</option>
        <option value="8">8 - Pesado</option>
        <option value="7" selected>7 - Moderado a Pesado</option>
        <option value="6">6 - Moderado</option>
        <option value="5">5 - Leve a Moderado</option>
        <option value="4">4 - Leve</option>
        <option value="1">1 a 3 - Muito leve / Regenerativo</option>
      </select>

      <div class="planner-actions"><button type="button" class="btn g" data-workout-action="cancel-finish">Voltar ao treino</button><button type="button" class="btn t" data-workout-action="confirm-finish">${semSeriesFeitas?'Finalizar mesmo assim':'Concluir e salvar treino'}</button></div>
    </div>
  `;
  modal.hidden = false;
}

async function concluirFinalizacaoTreino(){
  if(!W) return;
  const pseVal = parseInt($('selectPseFinal').value) || 7;
  $('modalCheckin').hidden = true;
  W.dur = durAtual();
  pararSessao();
  delete W.ini; delete W.ult; delete W.restFim;

  if(W.tipo === 'corrida'){
    W.ex.forEach((x, i)=>{
      const el = $('run_res_'+i);
      if(el) x.realizado = el.value.trim();
    });
  }

  W.pse = pseVal;
  if(W.tipo !== 'corrida'){
    W.ex.forEach(x => (x.s || []).forEach(s => { if(!s.done && (s.rf === undefined || s.rf === '')) s.rf = '0'; }));
  }

  const melhorRm = (lista, nome) => lista.reduce((m, t) => (t.ex || []).reduce((m2, x) =>
    x.e !== nome || !x.s ? m2 : work(x.s).reduce((m3, st) => repsDe(st) > 0 ? Math.max(m3, calcularRmEfetivo(st.kg || 0, repsDe(st), st.rpef !== undefined && st.rpef !== '' ? st.rpef : st.rpe)) : m3, m2), m), 0);
  const historicoAntigo = hist(me);
  const isPR = W.tipo !== 'corrida' && W.ex.some(x => {
    const antigo = melhorRm(historicoAntigo, x.e);
    return antigo > 0 && melhorRm([{ex: [x]}], x.e) > antigo;
  });

  if(isPR) W.pr = true;
  if(!D.treinos[me]) D.treinos[me]  = {h: []};
  D.treinos[me].h.unshift(W);

  const chavePend = 'reis_pend_' + me;
  try{ localStorage.setItem(chavePend, JSON.stringify(W)); }catch(e){}
  const salvou = await savePartial('treinos', me, D.treinos[me]).then(ok => {
    if(ok) localStorage.removeItem(chavePend);
    else avisarFalhaAoSalvar();
    return ok;
  }).catch(() => { avisarFalhaAoSalvar(); return false; });

  const treinoSalvo = W;
  if(!salvou){
    W.ini = Date.now() - (Number(W.dur) || 0) * 1000;
    W.ult = Date.now();
    saveActiveWorkout();
    $('w').hidden = true;
    view();
    mostrarAviso('O treino ainda não foi sincronizado. Ele ficou salvo neste aparelho; tente novamente quando a internet voltar.');
    return;
  }

  limparTreinoAtivo();
  W = null;
  $('w').hidden = true;
  view();

  if(isPR){
    mostrarBannerPR();
    if(typeof confetti === 'function'){
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });
    }
  }

  setTimeout(() => mostrarResumoTreino(treinoSalvo, isPR), isPR ? 1200 : 300);
}

const GRUPOS_EX = ['Todos', 'Peitoral', 'Costas', 'Pernas', 'Glúteos', 'Ombros', 'Bíceps', 'Tríceps', 'Panturrilhas', 'Abdômen', 'Antebraço', 'Cardio'];

function abrirBuscaExercicios(exerIdx, isTemplate = false){
  exBuscaIdx = exerIdx;
  exBuscaTpl = isTemplate;
  filtroMusculoAtual = 'Todos';
  const modal = $('modalBuscaEx');
  modal.innerHTML = `
    <div class="modal-box">
      <div style="display:flex; justify-content:space-between; align-items:center">
        <h3>🔍 Selecionar Exercício</h3>
        <button class="x" onclick="$('modalBuscaEx').hidden=true">✕ Fechar</button>
      </div>
      <div class="exercise-picker-actions">
        <button class="btn s g" id="btnAddExBib" onclick="cadastrarExercicioDireto($('filtroExInput').value.trim())"></button>
        <button class="btn s t" id="btnAddCatalogEx" onclick="abrirCatalogoExercicios()">Acrescentar exercícios do catálogo</button>
      </div>
      <label class="exercise-picker-search"><span>Buscar exercício</span><input class="t" id="filtroExInput" placeholder="Digite o nome ou grupo muscular" autocomplete="off" aria-label="Filtrar exercícios" oninput="atualizarListaBusca()"></label>
      <div class="muscle-chips-container">
        ${GRUPOS_EX.map(g => `<button class="muscle-chip" data-g="${g}" onclick="selecionarMusculoFiltro('${g}')">${g}</button>`).join('')}
      </div>
      <div class="ex-list-scroll" id="listaModalEx"></div>
    </div>`;
  modal.hidden = false;
  atualizarListaBusca();
  $('filtroExInput').focus();
}

function atualizarListaBusca(){
  const termo = $('filtroExInput').value.trim();
  const t = norm(termo);
  $('btnAddExBib').textContent = '+ Adicionar "' + (termo || 'Novo Exercício') + '" à Biblioteca';
  document.querySelectorAll('#modalBuscaEx .muscle-chip').forEach(b => b.classList.toggle('on', b.dataset.g === filtroMusculoAtual));

  const itens = BANCO_EXER.map((it, i) => ({it, i})).filter(({it}) =>
    (filtroMusculoAtual === 'Todos' || norm(it.m) === norm(filtroMusculoAtual)) && (norm(it.n).includes(t) || norm(it.m).includes(t)));
  $('btnAddCatalogEx').hidden=Boolean(t);

  $('listaModalEx').innerHTML = itens.length ? itens.map(({it, i}) => `
    <div class="ex-item-card" onclick="selecionarExercicioModal(${i})">
      <b>${esc(it.n)}</b>
      <div class="mu">${esc(it.m || 'Sem grupo muscular')}</div>
    </div>`).join('') : '<p class="mu" style="text-align:center; padding:20px;">Nenhum exercício encontrado. Clique no botão acima para adicioná-lo!</p>';
}

function abrirCatalogoExercicios(){
  $('modalBuscaEx').hidden=true;
  if(planState?.picker){planState.picker.query='';planState.picker.ids=[];planRender();return;}
  const btn=document.querySelector('[data-plan="open-picker"]');
  if(btn){btn.click();return;}
  const lista=document.querySelector('[data-c="addEx"]');
  if(lista){lista.click();}
}

function selecionarMusculoFiltro(musculo){
  filtroMusculoAtual = musculo;
  atualizarListaBusca();
}

async function cadastrarExercicioDireto(nomeSugerido = ''){
  const nomeEx = prompt('Nome do novo exercício:', nomeSugerido);
  if(!nomeEx || !nomeEx.trim()) return;
  const grupoEx = prompt('Grupo muscular principal (ex: Peitoral, Costas, Pernas, Ombros, Bíceps, Tríceps, Panturrilhas, Abdômen, Cardio):', 'Peitoral');
  const videoEx = prompt('Link do exercício (vídeo ou afiliado, opcional). Ele aparece automaticamente sempre que o exercício for escolhido:', '');

  await salvarNaBiblioteca(nomeEx.trim(), grupoEx ? grupoEx.trim() : 'Outros', videoEx && videoEx.trim() ? videoEx.trim() : undefined);
  alert('Exercício "' + nomeEx.trim() + '" cadastrado com sucesso na biblioteca!');
  if(!$('modalBuscaEx').hidden) atualizarListaBusca();
}

function selecionarExercicioModal(i){
  const alvo = planState && ['routine','model','apply'].includes(planState.kind) ? planExercises()[exBuscaIdx] : (exBuscaTpl ? edTpl : ed).ex[exBuscaIdx];
  if(!alvo) return;
  alvo.m = BANCO_EXER[i].m;
  alvo.e = BANCO_EXER[i].n;
  alvo.v = BANCO_EXER[i].v || '';
  $('modalBuscaEx').hidden = true;
  if(planState) planSaveDraft();
  view();
}

function setCoachTab(tabName){
  if(planState){planSaveDraft();planState=null;}
  if(!open && coachTab === 'alunos') alunosScroll = window.scrollY;
  open = ed = edTpl = null;
  alunoParaModelo = null;
  coachTab = tabName;
  viewC();
  window.scrollTo(0, tabName === 'alunos' ? alunosScroll : 0);
}

async function toggleCooperAluno(u, status){
  const anterior = D.cooperHabilitado[u];
  D.cooperHabilitado[u] = status;
  if(!await savePartial('cooperHabilitado', u, status)){
    if(anterior === undefined) delete D.cooperHabilitado[u]; else D.cooperHabilitado[u] = anterior;
  }
  view();
}

async function toggleAnamneseAluno(u, status){
  const anterior = D.anamneseHabilitada[u];
  D.anamneseHabilitada[u] = status;
  if(!await savePartial('anamneseHabilitada', u, status)){
    if(anterior === undefined) delete D.anamneseHabilitada[u]; else D.anamneseHabilitada[u] = anterior;
  }
  view();
}

async function limparAvisoCoach(u){
  if(D.avisosCoach && D.avisosCoach[u]){
    const anterior = D.avisosCoach[u];
    delete D.avisosCoach[u];
    if(!await savePartial('avisosCoach', u, null)) D.avisosCoach[u] = anterior;
    viewC();
  }
}

// ===== WhatsApp, pagamentos em lote e progressão de carga =====
function telWhats(u){
  let d = String((D.perfis[u] || {}).tel || '').replace(/\D/g,'');
  if(d.length < 10){
    const t = prompt('WhatsApp de ' + D.perfis[u].n + ' (com DDD):');
    if(t === null) return '';
    d = t.replace(/\D/g,'');
    if(d.length < 10){ alert('Número inválido. Use DDD + número.'); return ''; }
    D.perfis[u].tel = d; savePartial('perfis', u, D.perfis[u]);
  }
  return d.length <= 11 ? '55' + d : d;
}
function abrirWhats(u, tipo){
  const tel = telWhats(u); if(!tel) return;
  const p = D.perfis[u], n = esc(p.n.split(' ')[0]).replace(/&amp;/g,'&');
  const mes = new Date().toLocaleDateString('pt-BR', {month:'long'});
  const a = getAnamneseList(u)[0], dias = a && a.d ? Math.floor((Date.parse(hoje()) - Date.parse(a.d)) / 864e5) : 0;
  const msg = {
    cobrar: `Oi, ${n}! Tudo bem? Passando para lembrar da mensalidade de ${mes} (R$ ${fmt(p.valor || 0)}). Qualquer dúvida é só me chamar. Obrigado!`,
    sumiu: `Oi, ${n}! Senti sua falta nos treinos. Está tudo bem? Se precisar ajustar sua ficha ou seu horário, me avisa que a gente resolve. Bora retomar?`,
    reavaliar: `Oi, ${n}! Já faz ${dias} dias da sua última avaliação. Vamos fazer uma reavaliação para acompanhar sua evolução? Você vai receber um formulário rápido no seu link do app.`
  }[tipo];
  window.open('https://wa.me/' + tel + '?text=' + encodeURIComponent(msg), '_blank');
}
async function pagarSelecionados(){
  const us = [...document.querySelectorAll('.chkPg:checked')].map(c => c.dataset.u);
  if(!us.length){ alert('Selecione ao menos um aluno pendente.'); return; }
  const m = mesAt();
  let confirmados = 0;
  for(const u of us){
    const mapaExistia = Boolean(D.financeiro[u]);
    if(!D.financeiro[u]) D.financeiro[u] = {};
    const anterior = D.financeiro[u][m];
    D.financeiro[u][m] = true;
    if(await savePartial('financeiro', u, D.financeiro[u])) confirmados++;
    else {
      if(anterior === undefined) delete D.financeiro[u][m]; else D.financeiro[u][m] = anterior;
      if(!mapaExistia && !Object.keys(D.financeiro[u]).length) delete D.financeiro[u];
    }
  }
  mostrarAviso(confirmados === us.length
    ? confirmados + ' pagamento(s) confirmado(s).'
    : confirmados + ' de ' + us.length + ' pagamentos salvos. Os demais continuam pendentes.');
  view();
}
function sugCarga(u, ex){
  const ant = hist(u).find(w => w.tipo !== 'corrida' && (w.ex || []).some(e => e.e === ex.e && (e.s || []).length));
  if(!ant) return null;
  const ws = work(ant.ex.find(e => e.e === ex.e).s || []), alvo = work(ex.s || []);
  if(!ws.length || !alvo.length) return null;
  const repsOk = ws.every((s, i) => { const meta = parseFloat((alvo[i] || alvo[alvo.length-1]).r) || 0; return meta > 0 && repsDe(s) >= meta; });
  const rpes = ws.map(s => parseFloat(s.rpef)).filter(v => v > 0);
  const rpeOk = !rpes.length || rpes.reduce((a,b) => a+b, 0) / rpes.length <= 8.5;
  const maxKg = Math.max(...ws.map(s => s.kg || 0));
  if(!repsOk || !rpeOk || maxKg <= 0) return null;
  const inc = Math.max(1, Math.round(maxKg * 0.025 / 0.5) * 0.5);
  return {de:maxKg, para:maxKg + inc, inc, base:ws.map(s => s.kg || 0)};
}

async function aplicarProgressao(u, rid){
  const anterior = D.rotinas[u] ? JSON.parse(JSON.stringify(D.rotinas[u])) : null;
  const rt = rts(u).map(r => String(r.id) !== String(rid) ? r : {...r, ex:(r.ex || []).map(x => {
    const s = sugCarga(u, x); if(!s) return x; let i = 0;
    return {...x, s:(x.s || []).map(se => { if(se.t === 'A') return se; const b = s.base[i++]; return {...se, kg:(b > 0 ? b : s.de) + s.inc}; })};
  })});
  D.rotinas[u] = {rt};
  if(!await savePartial('rotinas', u, D.rotinas[u])){
    if(anterior) D.rotinas[u] = anterior; else delete D.rotinas[u];
    mostrarAviso('As cargas não foram salvas. Verifique a conexão e tente novamente.');
    viewC();
    return;
  }
  alert('Cargas atualizadas na ficha.'); viewC();
}

// ===== Backup completo (baixar / restaurar) =====
function baixarBackup(silencioso){
  if(!isLoaded||!coachView){ alert('Entre no painel do treinador para baixar o backup.'); return false; }
  const conteudo = JSON.stringify({ app:'reis-personal', versao:1, geradoEm:new Date().toISOString(), dados:D });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([conteudo], {type:'application/json'}));
  a.download = 'backup_reis_personal_' + hoje() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  localStorage.setItem('reis_ultimo_backup', hoje());
  if(!silencioso){ alert('Backup completo baixado. Ele contém dados pessoais dos alunos; guarde o arquivo em local privado.'); viewC(); }
  return true;
}
function restaurarBackup(input){
  if(!isLoaded||!coachView){ alert('Entre no painel do treinador para restaurar um backup.'); input.value=''; return; }
  const f = input.files && input.files[0]; if(!f) return;
  if(f.size>25*1024*1024){ alert('O arquivo é maior que 25 MB e não pode ser restaurado por aqui.'); input.value=''; return; }
  const r = new FileReader();
  r.onload = async () => {
    try{
      const j = JSON.parse(r.result);
      const secoes=Object.keys(D);
      if(j.app !== 'reis-personal' || j.versao !== 1 || !j.dados || typeof j.dados !== 'object' || Array.isArray(j.dados) || secoes.some(k=>!j.dados[k] || typeof j.dados[k] !== 'object' || Array.isArray(j.dados[k]))) throw new Error('formato');
      const n = Object.keys(j.dados.perfis || {}).length;
      if(!confirm('Restaurar o backup de ' + dtFull((j.geradoEm || '').slice(0,10)) + ' com ' + n + ' aluno(s)?\n\nIsso substituirá os dados atuais de todos os alunos. Um backup de segurança será baixado antes da restauração.')){ input.value=''; return; }
      const dadosAnteriores = D;
      const dadosRestaurados = {...D};
      new Set([...Object.keys(D), ...Object.keys(j.dados)]).forEach(k => { dadosRestaurados[k] = j.dados[k] || {}; });
      baixarBackup(true);
      D = dadosRestaurados;
      if(await save()){
        alert('Backup restaurado!'); view();
      } else {
        D = dadosAnteriores;
        mostrarAviso('O backup não foi restaurado. Os dados atuais foram mantidos.');
        view();
      }
    }catch(e){ console.error('Erro ao validar/restaurar backup',e); alert('Arquivo inválido ou incompatível. Escolha um backup completo gerado por este app (.json).'); }
    input.value = '';
  };
  r.onerror=()=>{ alert('Não foi possível ler este arquivo. Tente novamente.'); input.value=''; };
  r.readAsText(f);
}

function exportarDadosCSV(){
  if(!isLoaded||!coachView){ alert('Entre no painel do treinador para exportar a planilha.'); return; }
  const celulaCSV = valor => {
    let texto=String(valor??'');
    if(/^[\s\u0000-\u001f]*[=+@-]/.test(texto)) texto="'"+texto;
    return '"'+texto.replace(/"/g,'""')+'"';
  };
  const linhas=[["ID_Aluno","Nome","Valor_Mensalidade","Status_Mês_Atual","Total_Treinos_Histórico","Último_Treino"]];
  const mes=mesAt();
  const ids = Object.keys(D.perfis || {});
  ids.forEach(u => {
    const historico=hist(u);
    linhas.push([u,D.perfis[u].n||'',D.perfis[u].valor||0,pagou(u,mes)?'Pago':'Pendente',historico.length,historico[0]?.d||'']);
  });
  const csv='\uFEFF'+linhas.map(linha=>linha.map(celulaCSV).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='alunos_reis_personal_'+hoje()+'.csv';
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

const CHAVES_DADOS_ALUNO = ['treinos','rotinas','coment','checks','anamnese','anamneseHabilitada','corrida','habitos','cooper','cooperHabilitado','financeiro','avisosCoach','mensagens','rankingHabilitado'];

function abrirModalConfirmarExclusaoAluno(id){
  const modal = $('modalCheckin');
  const nome = D.perfis[id] ? D.perfis[id].n : 'este aluno';
  modal.innerHTML = `<div class="modal-box" style="max-width:380px">
    <h3 style="color:var(--danger);margin-bottom:4px">Excluir aluno</h3>
    <p class="mu" style="margin-bottom:16px">Tem certeza que deseja excluir <b style="color:var(--tx)">${esc(nome)}</b>? Todos os treinos, histórico e avaliações dele serão apagados.</p>
    <button class="btn" id="btnConfirmarExclusaoAluno" style="margin-bottom:8px;background:var(--danger);color:#fff">Excluir aluno</button>
    <button class="btn g" onclick="$('modalCheckin').hidden=true">Cancelar</button>
  </div>`;
  modal.hidden = false;
  $('btnConfirmarExclusaoAluno').onclick = () => {
    modal.hidden = true;
    const perfilCopia = D.perfis[id];
    const dadosCopia = {};
    CHAVES_DADOS_ALUNO.forEach(k => { dadosCopia[k] = D[k][id]; });
    const gruposCopia = JSON.parse(JSON.stringify(D.grupos || {}));
    const convitesCopia = JSON.parse(JSON.stringify(D.convites || {}));

    delete D.perfis[id];
    CHAVES_DADOS_ALUNO.forEach(k => delete D[k][id]);
    if(open === id) open = null;

    exclusaoAlunoPendente = {id, perfil:perfilCopia, dados:dadosCopia, grupos:gruposCopia, convites:convitesCopia};
    localStorage.setItem('reis_exclusao_pendente', JSON.stringify({id, criadaEm:Date.now()}));
    mostrarToastDesfazer('Aluno "' + nome + '" excluído.',
      () => {
        D.perfis[id] = perfilCopia;
        CHAVES_DADOS_ALUNO.forEach(k => { if(dadosCopia[k] === undefined) delete D[k][id]; else D[k][id] = dadosCopia[k]; });
        exclusaoAlunoPendente = null;
        localStorage.removeItem('reis_exclusao_pendente');
        view();
      },
      async () => {
        removerAlunoDeGrupos(id);
        const salvo = await salvarExclusaoAluno(id);
        exclusaoAlunoPendente = null;
        localStorage.removeItem('reis_exclusao_pendente');
        if(!salvo){
          D.perfis[id] = perfilCopia;
          CHAVES_DADOS_ALUNO.forEach(k => { if(dadosCopia[k] === undefined) delete D[k][id]; else D[k][id] = dadosCopia[k]; });
          D.grupos = gruposCopia;
          D.convites = convitesCopia;
          mostrarAviso('Não foi possível excluir o aluno. Os dados foram mantidos.');
        }
        view();
      }
    );
    view();
  };
}

function removerAlunoDeGrupos(u){
  Object.values(D.grupos || {}).forEach(g => {
    if(!(g.membros || []).includes(u)) return;
    g.membros = g.membros.filter(x => x !== u);
    if(g.criador === u) g.criador = g.membros[0] || null;
    if(!g.membros.length) delete D.grupos[g.id];
  });
  Object.values(D.convites || {}).forEach(c => { if(c.para === u || c.de === u) delete D.convites[c.id]; });
}
function abrirModalDuplicarTreino(alunoOrigemId, alunosIds, rotinasOrigem){
  const modal = $('modalCheckin');
  const opcoes = alunosIds.map(u => `<option value="${esc(u)}">${esc(D.perfis[u].n)}</option>`).join('');
  modal.innerHTML = `<div class="modal-box" style="max-width:420px">
    <h3 style="color:var(--pri);margin-bottom:4px">Copiar fichas para...</h3>
    <p class="mu" style="margin-bottom:14px">De <b style="color:var(--tx)">${esc(D.perfis[alunoOrigemId].n)}</b> (${rotinasOrigem.length} ficha${rotinasOrigem.length>1?'s':''}) para:</p>
    <select class="t" id="selAlunoDestino" style="margin-bottom:14px">${opcoes}</select>
    <button class="btn t" id="btnDuplicarOk" style="margin-bottom:8px">Copiar fichas</button>
    <button class="btn g" onclick="$('modalCheckin').hidden=true">Cancelar</button>
  </div>`;
  modal.hidden = false;
  $('btnDuplicarOk').onclick = async () => {
    const alunoDestinoId = $('selAlunoDestino').value;
    const anterior = D.rotinas[alunoDestinoId] ? JSON.parse(JSON.stringify(D.rotinas[alunoDestinoId])) : null;
    const novasRotinas = JSON.parse(JSON.stringify(rotinasOrigem));
    novasRotinas.forEach(r => { r.id = Date.now() + Math.random(); });
    D.rotinas[alunoDestinoId] = { rt: novasRotinas };
    if(!await savePartial('rotinas', alunoDestinoId, D.rotinas[alunoDestinoId])){
      if(anterior) D.rotinas[alunoDestinoId] = anterior; else delete D.rotinas[alunoDestinoId];
      mostrarAviso('As fichas não foram copiadas. Verifique a conexão e tente novamente.');
      return;
    }
    modal.hidden = true;
    alert('Fichas copiadas para ' + D.perfis[alunoDestinoId].n + '!');
    view();
  };
}

function templateDoCatalogo(item){
  const converterExercicios = exercicios => exercicios.map(([e, m, quantidade, reps]) => ({
    ...novoEx(), e, m, v:linkDaBiblioteca(e), descanso: 90,
    s: Array.from({length: quantidade}, () => ({kg:0, r:reps, rpe:'7'}))
  }));
  const rotinas = item.rotinas?.map((rotina, i) => ({
    n: rotina.nome, tipo:'musculacao', diaSemana:rotina.diaSemana, equipamentos:item.equipamentos, id:`${item.id}-${i+1}`,
    ex: converterExercicios(rotina.exercicios)
  }));
  return {
    n: item.nome,
    diaSemana: item.diaSemana || 'Segunda-feira',
    objetivo: item.objetivo,
    nivel: item.nivel,
    dias: item.dias,
    grupo: item.grupo,
    equipamentos: item.equipamentos,
    resumo: item.resumo,
    origemCatalogo: item.id,
    ex: rotinas?.[0]?.ex || converterExercicios(item.exercicios || []),
    ...(rotinas?.length ? {rotinas} : {})
  };
}

function idTemplateCatalogo(id){ return 'catalogo_' + String(id).replace(/[^A-Za-z0-9_]/g, '_'); }

function obterTemplate(tid){
  if(D.templates && D.templates[tid]) return D.templates[tid];
  const item = (window.CATALOGO_TREINOS_PRONTOS || []).find(t => idTemplateCatalogo(t.id) === String(tid));
  return item ? templateDoCatalogo(item) : null;
}

function textoTemplateBusca(t){
  const exercicios=(t.rotinas||[t]).flatMap(r=>r.ex||[]);
  return [t.n,t.objetivo,t.nivel,t.grupo,t.equipamentos,t.resumo,...exercicios.map(x => x.e)].join(' ').toLowerCase();
}

function cardTemplateCatalogo(item){
  const expandido = templateExpandido === item.id;
  const rotinas = item.rotinas?.length ? item.rotinas : [{nome:item.grupo,diaSemana:item.diaSemana,exercicios:item.exercicios||[]}];
  const totalExercicios = rotinas.reduce((total,rotina)=>total+rotina.exercicios.length,0);
  const exercicios = rotinas.map(rotina => `<li class="template-session-heading">${esc(rotina.nome)} · ${esc(rotina.diaSemana)}</li>${rotina.exercicios.map(([e,m,n,reps]) => `<li><span>${esc(e)}</span><small>${n} × ${esc(reps)} · ${esc(m)}</small></li>`).join('')}`).join('');
  return `<article class="template-card">
    <div class="template-card-main"><div class="template-card-title"><span class="template-mark" aria-hidden="true">${item.grupo === 'Corpo todo' ? '◉' : '↗'}</span><div><h3>${esc(item.nome)}</h3><p>${esc(item.resumo)}</p></div></div>
      <div class="template-tags"><span>${esc(item.objetivo)}</span><span>${esc(item.nivel)}</span><span>${item.dias} dias/semana</span><span>${esc(item.equipamentos)}</span></div>
      <div class="template-card-meta">${totalExercicios} exercícios · ${rotinas.length} sessões · ${esc(item.grupo)}</div>
      ${expandido ? `<ul class="template-ex-list">${exercicios}</ul>` : ''}
    </div>
    <div class="template-card-actions"><button class="btn s g" data-c="verCatalogoTemplate" data-tid="${esc(item.id)}">${expandido ? 'Ocultar exercícios' : 'Ver exercícios'}</button><button class="btn s g" data-c="salvarCatalogoTemplate" data-tid="${esc(item.id)}">Salvar nos meus modelos</button><button class="btn s t" data-c="aplicarCatalogoTemplate" data-tid="${esc(item.id)}">Aplicar a aluno(s)</button></div>
  </article>`;
}

function cardTemplatePessoal(tid, t){
  const rotinas=t.rotinas||[t], total=rotinas.reduce((n,r)=>n+(r.ex||[]).length,0);
  const tags = [t.objetivo,t.nivel,t.dias ? t.dias + ' dias/semana' : '',t.equipamentos].filter(Boolean);
  return `<article class="template-card pessoal"><div class="template-card-main"><div class="template-card-title"><span class="template-mark" aria-hidden="true">▤</span><div><h3>${esc(t.n)}</h3><p>${esc(t.resumo || 'Modelo salvo pelo treinador.')}</p></div></div><div class="template-tags">${tags.map(x => `<span>${esc(x)}</span>`).join('') || '<span>Modelo pessoal</span>'}</div><div class="template-card-meta">${total} exercício(s)</div></div><div class="template-card-actions"><button class="btn s g" data-c="editarTemplate" data-tid="${esc(tid)}">Editar</button><button class="btn s t" onclick="abrirModalAplicarTemplate('${esc(tid)}')">Aplicar a aluno(s)</button><button class="x" data-c="delTemplate" data-tid="${esc(tid)}" style="color:var(--danger)">Excluir</button></div></article>`;
}

function atualizarTemplatesBusca(){
  const alvo = $('listaTemplatesBusca'); if(!alvo) return;
  const termo = norm(filtroTemplatesBusca.trim());
  const objetivo = filtroTemplatesObjetivo;
  const nivel = filtroTemplatesNivel;
  if(abaTemplatesAtual === 'catalogo'){
    const itens = (window.CATALOGO_TREINOS_PRONTOS || []).filter(t => {
      const itemTexto = [t.nome,t.resumo,t.objetivo,t.nivel,t.grupo,t.equipamentos,...(t.rotinas||[t]).flatMap(r=>(r.exercicios||[]).map(x=>x[0]))].join(' ');
      return (!termo || norm(itemTexto).includes(termo)) && (objetivo === 'todos' || t.objetivo === objetivo) && (nivel === 'todos' || t.nivel === nivel) && (filtroTemplatesDias === 'todos' || String(t.dias) === filtroTemplatesDias) && (filtroTemplatesEquipamento === 'todos' || t.equipamentos === filtroTemplatesEquipamento);
    });
    alvo.innerHTML = itens.length ? itens.map(cardTemplateCatalogo).join('') : '<div class="card"><p class="mu">Nenhum modelo corresponde a essa busca. Tente outro termo ou filtro.</p></div>';
  } else {
    const itens = Object.entries(D.templates || {}).filter(([,t]) => {
      const txt = textoTemplateBusca(t);
      return (!termo || norm(txt).includes(termo)) && (objetivo === 'todos' || t.objetivo === objetivo) && (nivel === 'todos' || t.nivel === nivel) && (filtroTemplatesDias === 'todos' || String(t.dias || '') === filtroTemplatesDias) && (filtroTemplatesEquipamento === 'todos' || t.equipamentos === filtroTemplatesEquipamento);
    });
    alvo.innerHTML = itens.length ? itens.map(([id,t]) => cardTemplatePessoal(id,t)).join('') : '<div class="card"><p class="mu">Nenhum modelo salvo corresponde a essa busca.</p></div>';
  }
}

function selecionarAbaTemplates(aba){
  abaTemplatesAtual = aba === 'meus' ? 'meus' : 'catalogo';
  document.querySelectorAll('[data-template-tab]').forEach(b => b.classList.toggle('on', b.dataset.templateTab === abaTemplatesAtual));
  atualizarTemplatesBusca();
}

async function salvarTemplateCatalogo(id){
  const item = (window.CATALOGO_TREINOS_PRONTOS || []).find(t => t.id === id);
  if(!item) return;
  if(!D.templates) D.templates = {};
  if(Object.values(D.templates).some(t => t.origemCatalogo === item.id)){ mostrarAviso('Esse modelo já está salvo na sua biblioteca.'); return; }
  const tid = 'tpl_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
  D.templates[tid] = templateDoCatalogo(item);
  const ok = await savePartial('templates', tid, D.templates[tid]);
  if(!ok){ delete D.templates[tid]; mostrarAviso('Não foi possível salvar o modelo. Tente novamente.'); return; }
  mostrarAviso('Modelo salvo na sua biblioteca.');
  atualizarTemplatesBusca();
}


const recentesModelosSessao = new Map();
const chaveModelosRecentes = () => 'reis:modelos-recentes:' + currentUser?.id;

function idsModelosRecentes(){
  const chave = chaveModelosRecentes();
  if(recentesModelosSessao.has(chave)) return recentesModelosSessao.get(chave);
  try {
    const ids = JSON.parse(localStorage.getItem(chave) || '[]');
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string').slice(0,5) : [];
  } catch { return []; }
}

function registrarModeloRecente(tid){
  const chave = chaveModelosRecentes();
  const ids = [tid, ...idsModelosRecentes().filter(id => id !== tid && obterTemplate(id))].slice(0,5);
  recentesModelosSessao.set(chave, ids);
  try { localStorage.setItem(chave, JSON.stringify(ids)); } catch {}
}

function htmlModelosRecentes(){
  const botoes = idsModelosRecentes().map(id => {
    const modelo = obterTemplate(id);
    return modelo ? `<button class="btn s g" data-c="openRecentModel" data-tid="${esc(id)}">${esc(modelo.n)}</button>` : '';
  }).join('');
  return botoes ? `<section class="coach-recent-models"><h3>Usados recentemente</h3><div>${botoes}</div></section>` : '';
}

function abrirModalAplicarTemplate(tid){ planAction('apply-model', {id:tid}); }

async function confirmarAplicarTemplate(tid, ficha, alunos){
  const falhas = [];
  for(const id of alunos){
    if(!D.perfis[id]) { falhas.push(id); continue; }
    const novaRotina = {...ficha, id:Date.now()+Math.random(), ex:JSON.parse(JSON.stringify(ficha.ex))};
    const atualizada = {...D.rotinas[id], rt:[...rts(id), novaRotina]};
    try {
      if(await savePartial('rotinas', id, atualizada)) D.rotinas[id] = atualizada;
      else falhas.push(id);
    } catch {
      falhas.push(id);
    }
  }
  if(falhas.length < alunos.length) registrarModeloRecente(tid);
  return falhas;
}

function aderenciaAluno(u, mes){
  const anam = getAnamneseList(u)[0];
  const metaMes = (anam && parseInt(anam.dias) ? parseInt(anam.dias) : 3) * 4;
  const treinosMes = hist(u).filter(i => i.d && i.d.startsWith(mes)).length;
  return { treinosMes, metaMes, pct: Math.min(100, Math.round(treinosMes / metaMes * 100)) };
}
/* ===== Ranking mensal: adesão (70%) + progressão de carga (30%) ===== */
// Pontuação do mês: adesão à meta + evolução de força (1RM estimado). Ajuste os pesos aqui.
const RANK_PESO_ADESAO = 0.6, RANK_PESO_CARGA = 0.4;
const RANK_TETO_AUMENTO = 10; // % máximo de aumento de carga contado por exercício no mês

function mesAnterior(mes){
  const [y, m] = mes.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function melhorCargaMes(u, mes, nomeEx){
  let melhor = 0;
  hist(u).filter(w => w.tipo !== 'corrida' && w.d && w.d.startsWith(mes)).forEach(w => {
    const ex = (w.ex || []).find(e => e.e === nomeEx);
    if(!ex || !ex.s) return;
    const ss = work(ex.s).filter(serieFeita);
    if(!ss.length) return;
    const rpes = ss.map(s => parseFloat(s.rpef)).filter(v => v > 0);
    const rpeMedio = rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 0;
    if(rpes.length && rpeMedio > 8.5) return;
    const maxKg = Math.max(0, ...ss.map(s => s.kg || 0));
    if(maxKg > melhor) melhor = maxKg;
  });
  return melhor;
}

function exerciciosDoMes(u, mes){
  const set = new Set();
  hist(u).filter(w => w.tipo !== 'corrida' && w.d && w.d.startsWith(mes))
    .forEach(w => (w.ex || []).forEach(x => set.add(x.e)));
  return [...set];
}

function adesaoMesRank(u, mes){
  const ad = aderenciaAluno(u, mes);
  return Math.min(1, ad.treinosMes / Math.max(1, ad.metaMes));
}

function melhorRmMes(u, mes, nomeEx){
  let melhor = 0;
  hist(u).filter(w => w.tipo !== 'corrida' && w.d && w.d.startsWith(mes)).forEach(w => {
    const ex = (w.ex || []).find(e => e.e === nomeEx);
    if(!ex || !ex.s) return;
    work(ex.s).filter(serieFeita).forEach(s => {
      const reps = repsDe(s);
      if(reps <= 0 || !(s.kg > 0)) return;
      const rpe = s.rpef !== undefined && s.rpef !== '' ? s.rpef : s.rpe;
      const rm = calcularRmEfetivo(s.kg, reps, rpe);
      if(rm > melhor) melhor = rm;
    });
  });
  return melhor;
}

function progressaoMesRank(u, mes){
  const ant = mesAnterior(mes);
  const exs = exerciciosDoMes(u, mes);
  const aumentos = [];
  exs.forEach(nome => {
    const atual = melhorRmMes(u, mes, nome);
    const antes = melhorRmMes(u, ant, nome);
    if(atual <= 0 || antes <= 0) return;
    const pct = Math.min(RANK_TETO_AUMENTO, Math.max(0, (atual - antes) / antes * 100));
    aumentos.push(pct);
  });
  if(!aumentos.length) return { pct: 0, exercicios: 0 };
  const media = aumentos.reduce((a, b) => a + b, 0) / aumentos.length;
  return { pct: media, exercicios: aumentos.length };
}

function pontuacaoMesRank(u, mes){
  const adesao = adesaoMesRank(u, mes);
  const prog = progressaoMesRank(u, mes);
  const cargaNorm = prog.pct / RANK_TETO_AUMENTO;
  const score = (adesao * RANK_PESO_ADESAO + cargaNorm * RANK_PESO_CARGA) * 100;
  return {
    u, score: Math.round(score * 10) / 10,
    adesaoPct: Math.round(adesao * 100),
    progressaoPct: Math.round(prog.pct * 10) / 10,
    exerciciosComProgresso: prog.exercicios
  };
}

function calcularRankingMes(mes = mesAt()){
  return Object.keys(D.perfis || {})
    .filter(u => D.rankingHabilitado && D.rankingHabilitado[u])
    .map(u => pontuacaoMesRank(u, mes))
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ posicao: i + 1, ...r }));
}

function calcularRankingGrupo(grupoId, mes = mesAt()){
  const g = D.grupos && D.grupos[grupoId];
  if(!g) return [];
  return (g.membros || [])
    .map(u => pontuacaoMesRank(u, mes))
    .sort((a, b) => b.score - a.score)
    .map((r, i) => ({ posicao: i + 1, ...r }));
}

function cardAluno(u, index, feito, mes, hojeStr){
  const p = D.perfis[u];
  const link = window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '/') + '?aluno=' + slugify(p.n);
  const ad = aderenciaAluno(u, mes);
  const pago = pagou(u, mes);
  const ult = hist(u)[0];
  const fezHoje = ult && ult.d === hojeStr;
  const badgeTreino = fezHoje
    ? `<span class="bd ok" style="background:var(--pri-t); color:var(--pri); border-color:var(--pri)">🔔 Concluiu treino hoje! (${dt(ult.d)} · ${esc(ult.n)})</span>`
    : (ult ? `<span class="bd" style="color:var(--mu)">Último treino: ${dt(ult.d)}</span>` : `<span class="bd warn">Nenhum treino ainda</span>`);
  const aviso = D.avisosCoach && D.avisosCoach[u];
  const avisoHtml = aviso ? `
    <div style="background:var(--pri-t); border:1px solid var(--pri); padding:8px 12px; border-radius:12px; margin-top:8px; display:flex; justify-content:space-between; align-items:center">
      <div>
        <b style="color:var(--pri); font-size:0.8rem">💬 Nova mensagem do aluno:</b>
        <div style="font-size:0.85rem; color:var(--tx)">${esc(aviso.texto)}</div>
      </div>
      <button class="btn s g" style="padding:4px 8px; font-size:0.7rem; margin:0" onclick="limparAvisoCoach('${u}')">Marcar Lido</button>
    </div>` : '';

  const totalRotinas = rts(u).length;
  const anam = getAnamneseList(u)[0];
  const sessoesSemanais = anam && parseInt(anam.dias) ? parseInt(anam.dias) : 3;
  let dispBadge = '';
  if(totalRotinas === 0){
    dispBadge = `<span class="treinos-disp-err">⚠️ Sem treinos cadastrados</span>`;
  } else if(totalRotinas < sessoesSemanais){
    dispBadge = `<span class="treinos-disp-warn">📋 ${totalRotinas}/${sessoesSemanais} treinos cadastrados — faltam ${sessoesSemanais - totalRotinas}</span>`;
  } else if(totalRotinas === sessoesSemanais){
    dispBadge = `<span class="treinos-disp-ok">✅ ${totalRotinas}/${sessoesSemanais} treinos — adequado</span>`;
  } else {
    dispBadge = `<span class="treinos-disp-ok">✅ ${totalRotinas} treinos · ${sessoesSemanais} sessões/sem.</span>`;
  }

  return `<div class="card" style="border-left: 3px solid ${aviso || fezHoje ? 'var(--pri)' : 'var(--ln2)'}">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px">
      <div style="display:flex; gap:10px; align-items:flex-start; width: 100%">
        <input type="checkbox" onclick="toggleCheck('${esc(u)}', this.checked)" ${feito ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--pri);cursor:pointer; margin-top:2px" title="Marcar como Feito">
        <div style="width: 100%">
          <div style="display:flex; align-items:center; gap:8px">
            <span class="mu" style="font-weight:700">#${index + 1}</span>
            <h3 style="font-size:1.1rem">${esc(p.n)}</h3>
          </div>
          <div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:6px">
            <span class="bd ok">📊 Aderência: <b>${ad.pct}%</b> (${ad.treinosMes}/${ad.metaMes})</span>
            ${badgeTreino}
            ${dispBadge}
            ${habBadges(u)}
          </div>
          ${avisoHtml}
          <div style="margin-top:10px; display:flex; gap:6px; flex-wrap:wrap">
            <button class="btn s g" style="padding:6px 12px; font-size:0.75rem" data-c="copiarLink" data-link="${link}">📋 Copiar Link</button>
            <button class="btn s g" style="padding:6px 12px; font-size:0.75rem; margin:0" data-c="duplicarTreinos" data-id="${esc(u)}">👥 Copiar Treino</button>
            <button class="btn s t" style="padding:6px 12px; font-size:0.75rem; margin:0" data-c="gerarPDF" data-id="${esc(u)}">📄 PDF</button>
          </div>
        </div>
      </div>
      <div style="display:flex; flex-direction:column; gap:6px; align-items:flex-end">
        <button class="btn s" style="margin:0" data-c="open" data-id="${esc(u)}">Abrir Aluno</button>
        <button class="x" data-c="delAluno" data-id="${esc(u)}" style="color:var(--danger)">Excluir</button>
      </div>
    </div>
  </div>`;
}


function pendenciasAluno(u, hojeStr){
  const diasDesde = data => data ? Math.floor((Date.parse(hojeStr) - Date.parse(data)) / 864e5) : null;
  const aviso = D.avisosCoach?.[u];
  const dias = diasDesde(hist(u)[0]?.d);
  const avaliacao = diasDesde(getAnamneseList(u)[0]?.d);
  const itens = [];
  if(aviso) itens.push({u, tipo:'mensagem', texto:String(aviso.texto).slice(0,90), detalhe:'Mensagem nova', aba:'chat'});
  if(!rts(u).length) itens.push({u, tipo:'semFicha', texto:'Sem ficha de treino', detalhe:'Prescrição', aba:'treinos'});
  else if((dias === null || dias >= 7) && priorityDeferredUntil(u) <= hojeStr){
    itens.push({u, tipo:'inativo', texto:dias === null ? 'Ainda não treinou' : 'Sem treinar há '+dias+' dias', detalhe:'Frequência', aba:'resumo'});
  }
  if(!D.anamneseHabilitada?.[u] && (avaliacao === null || avaliacao >= 60)){
    itens.push({u, tipo:'avaliacao', texto:avaliacao === null ? 'Sem avaliação registrada' : 'Última avaliação há '+avaliacao+' dias', detalhe:'Avaliação', aba:'avaliacoes'});
  }
  return itens;
}

function montarFichaHTML(u){
  return `<details class="coach-quick-menu"><summary>Montar ficha</summary><div>
    <button class="btn s t" data-c="startFicha" data-id="${esc(u)}">Começar do zero</button>
    <button class="btn s g" data-c="modelForStudent" data-id="${esc(u)}">Usar modelo</button>
  </div></details>`;
}

function htmlListaAlunos(){
  const busca = norm(filtroAlunosBusca), hojeStr = hoje();
  const lista = Object.keys(D.perfis || {}).filter(u => norm(D.perfis[u].n).includes(busca))
    .map(u => ({u, pendencia:pendenciasAluno(u, hojeStr)[0]}))
    .filter(({u, pendencia}) => filtroAlunosStatus === 'atencao' ? Boolean(pendencia) :
      filtroAlunosStatus === 'semFicha' ? !rts(u).length : true)
    .sort((a,b) => Number(Boolean(b.pendencia)) - Number(Boolean(a.pendencia)) ||
      D.perfis[a.u].n.localeCompare(D.perfis[b.u].n,'pt-BR'));
  return lista.map(({u,pendencia}) => {
    const nome = D.perfis[u].n, ultima = hist(u)[0]?.d;
    const iniciais = nome.trim().split(/\s+/).slice(0,2).map(p => p[0]).join('').toUpperCase();
    return `<article class="coach-student-row coach-student-compact">
      <button class="coach-student-profile" data-c="open" data-id="${esc(u)}">
        <span class="coach-student-avatar" aria-hidden="true">${esc(iniciais)}</span>
        <span class="coach-student-info"><b>${esc(nome)}</b><small>${ultima ? 'Última sessão: '+esc(dt(ultima)) : 'Sem sessão registrada'}</small></span>
      </button>
      ${pendencia && pendencia.tipo !== 'semFicha' ? `<button class="btn s g" data-c="open" data-id="${esc(u)}" data-profile-tab="${pendencia.aba}">${esc(pendencia.texto)}</button>` : ''}
      ${!rts(u).length ? montarFichaHTML(u) : ''}
    </article>`;
  }).join('') || '<p class="mu">Nenhum aluno encontrado com esses critérios.</p>';
}
function atualizarListaAlunos(){ $('listaAlunos').innerHTML = htmlListaAlunos(); }

// === 3.1 & 3.2: Helpers para Dashboard "Meus Alunos" ===
function renderCoachProgressionPanel(){
  const mesAtual = mesAt();
  const progressoes = Object.keys(D.perfis || {}).map(u => {
    const rank = D.rankingHabilitado && D.rankingHabilitado[u] ? pontuacaoMesRank(u, mesAtual) : null;
    if(!rank || !rank.exerciciosComProgresso) return null;
    const p = D.perfis[u];
    const exs = [];
    const ant = mesAnterior(mesAtual);
    exerciciosDoMes(u, mesAtual).forEach(nome => {
      const atual = melhorRmMes(u, mesAtual, nome);
      const antes = melhorRmMes(u, ant, nome);
      if(atual > 0 && antes > 0) {
        const pct = Math.min(10, Math.max(0, (atual - antes) / antes * 100));
        if(pct > 0) exs.push({nome, pct: Math.round(pct * 10) / 10, antes, atual});
      }
    });
    if(!exs.length) return null;
    return {u, nome: p.n, exs, score: rank.score, adesao: rank.adesaoPct};
  }).filter(Boolean);

  if(!progressoes.length) {
    return `<div class="coach-empty" style="padding:20px"><b>Nenhuma progressão para aprovar</b><span class="mu">Os alunos estão no ponto ou sem dados de carga.</span></div>`;
  }

  return progressoes.map(({u, nome, exs, score, adesao}) => `
    <div class="coach-progression-card" data-u="${esc(u)}">
      <div class="coach-progression-header">
        <div style="display:flex;align-items:center;gap:8px">
          <div class="coach-student-avatar">${esc(nome.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</div>
          <div><b>${esc(nome)}</b><small class="mu">Score: ${score} · Aderência: ${adesao}%</small></div>
        </div>
        <span class="bd pri" style="font-size:.65rem">${exs.length} exercício(s)</span>
      </div>
      <div class="coach-progression-list">
        ${exs.map(ex => `<div class="coach-progression-item">
          <div><b>${esc(ex.nome)}</b><small class="mu">+${ex.pct}% (${ex.antes} → ${ex.atual} kg)</small></div>
          <button class="btn s t" data-c="approveProgression" data-u="${esc(u)}" data-ex="${esc(ex.nome)}" data-nova="${ex.atual}">Aprovar +${ex.pct}%</button>
        </div>`).join('')}
      </div>
    </div>
  `).join('');
}

function filtrarAlunosGrid(query){
  const grid = $('coachStudentsGrid');
  if(!grid) return;
  const q = norm(query);
  grid.querySelectorAll('.coach-student-card').forEach(card => {
    const nome = card.querySelector('b')?.textContent || '';
    card.style.display = norm(nome).includes(q) ? '' : 'none';
  });
}

function filtrarAlunosGridPorStatus(status){
  const grid = $('coachStudentsGrid');
  if(!grid) return;
  grid.querySelectorAll('.coach-student-card').forEach(card => {
    const cardStatus = card.dataset.status;
    const cardRanking = card.dataset.ranking;
    let show = true;
    if(status === 'atencao') show = ['msg', 'semFicha', 'inativo'].includes(cardStatus);
    else if(status === 'semFicha') show = cardStatus === 'semFicha';
    else if(status === 'inativo') show = cardStatus === 'inativo';
    else if(status === 'ranking') show = cardRanking === 'sim';
    card.style.display = show ? '' : 'none';
  });
}

// === 3.3: Aprovar progressão (aplica nova carga na ficha do aluno) ===
async function aprovarProgressao(u, nomeEx, novaCarga){
  const rotinas = rts(u);
  let alterado = false;
  rotinas.forEach(r => {
    (r.semanas || [{ex: r.ex}]).forEach(w => {
      (w.ex || []).forEach(ex => {
        if(norm(ex.e) === norm(nomeEx)){
          (ex.s || []).forEach(s => { if(s.t !== 'A' && s.kg > 0) s.kg = novaCarga; });
          alterado = true;
        }
      });
    });
  });
  if(alterado){
    const payload = {...(D.rotinas[u] || {}), rt: rotinas};
    if(await savePartial('rotinas', u, payload)){
      D.rotinas[u] = payload;
      mostrarAviso('Progressão aplicada para ' + (D.perfis[u]?.n || u));
      viewC();
    } else {
      mostrarAviso('Não foi possível salvar. Verifique a conexão.');
    }
  }
}

let coachPriorityFilter = 'todos';
const coachPriorityDeferred = new Map();
const priorityKey = u => 'reis:acompanhamento:' + currentUser?.id + ':' + u;
function priorityDeferredUntil(u){
  try { return localStorage.getItem(priorityKey(u)) || coachPriorityDeferred.get(priorityKey(u)) || ''; }
  catch { return coachPriorityDeferred.get(priorityKey(u)) || ''; }
}

function exEditorHTML(x, i, tpl){
  const exList = tpl ? (edTpl && edTpl.ex) : (ed && ed.ex);
  let blocoAtualTam = 1;
  if(exList && i > 0){
    let start = i - 1;
    while(start > 0 && exList[start] && exList[start].liga) start--;
    blocoAtualTam = i - start + (x.liga ? 1 : 0);
  }
  const blocoCheioBotao = !x.liga && blocoAtualTam >= 3;
  const serieIn = (si, f, tipo, ph, st) => { const v = (x.s[si] || {})[f]; return `<input class="t" type="${tipo}" ${f === 'kg' ? 'step="0.5"' : ''} data-ex="${i}" data-s="${si}" data-sf="${f}" value="${esc(v !== undefined && v !== null ? v : '')}" placeholder="${ph}" style="padding:6px; min-height:36px; text-align:center${st}">`; };
  const ligarLabel = x.liga
    ? '🔗 Ligado ao exercício anterior (toque para desligar)'
    : blocoCheioBotao
      ? '➕ Ligar (inicia novo bi-set / tri-set)'
      : '➕ Ligar ao exercício anterior (bi-set / tri-set)';
  return `<div class="edr" ${x.liga ? 'style="border-left:3px solid var(--pri)"' : ''}>
    ${i > 0 ? '<button class="btn g" style="margin:0 0 8px; padding:8px 12px; min-height:36px; font-size:0.8rem; ' + (x.liga ? 'border-color:var(--pri); color:var(--pri)' : '') + '" data-c="ligar" data-ex="' + i + '">' + ligarLabel + '</button>' : ''}
    <div style="display:flex; gap:8px; align-items:center; margin-bottom:8px">
      <input class="t" data-ex="${i}" data-f="e" value="${esc(x.e)}" placeholder="Nome do exercício" style="flex:1">
      <button class="btn s t" style="margin:0; white-space:nowrap" onclick="abrirBuscaExercicios(${i}, ${tpl})">🔍 Buscar / Cadastrar</button>
    </div>
    ${x.liga ? '<div class="mu" style="font-size:0.72rem; background:var(--pri-t); border-radius:10px; padding:8px 10px">⚡ Feito logo depois do exercício anterior (máx. 3 por bloco). Vale o <b>descanso de cada exercício</b>: use <b>0</b> para emendar direto no próximo.</div>' : ''}
    <div style="margin-top:8px"><label class="mu" style="font-size:0.75rem">Link do vídeo</label><input class="t" type="text" data-ex="${i}" data-f="v" value="${esc(x.v || '')}" placeholder="https://..."></div>
    <div style="margin-top:8px"><label class="mu" style="font-size:0.75rem">Descanso (segundos)</label><input class="t" type="number" data-ex="${i}" data-f="descanso" value="${esc(x.descanso !== undefined && x.descanso !== null && x.descanso !== '' ? x.descanso : 90)}" min="0" style="max-width:120px"></div>
    <p class="mu" style="margin:10px 0 4px; font-weight:700">Prescrição por Série (Alvo):</p>
    ${(x.s || []).map((s, si) => `<div style="display:flex; gap:6px; align-items:center; margin-bottom:6px">
      <span class="mu" style="font-size:0.75rem; width:45px">Série ${si + 1}</span>
      ${serieIn(si, 'kg', 'number', 'Kg', '')}${serieIn(si, 'r', 'text', 'Reps Alvo', '')}${serieIn(si, 'rpe', 'text', 'RPE Alvo', '; max-width:65px')}
      <button class="x" data-c="rmS" data-ex="${i}" data-si="${si}" style="color:var(--danger); padding:4px 8px">✕</button>
    </div>`).join('')}
    <button class="btn g" style="margin-top:6px; padding:6px 12px; min-height:34px; font-size:0.78rem" data-c="addS" data-ex="${i}">+ Adicionar Série</button>
    ${tpl || !x.s?.length ? '' : `<button class="btn s g" data-c="repeatSeries" data-ex="${i}" ${x.s.length < 2 ? 'disabled' : ''}>Repetir primeira série</button>`}
    <button class="x" data-c="rmE" data-i="${i}" style="margin-top:12px; color:var(--danger); display:block">Remover exercício</button>
  </div>`;
}

/* ===== Chat do aluno ===== */
function definirStatusChat(chave, texto){
  chatStatus[chave]=texto;
  const status=chave===me?$('chatAlunoStatus'):$('chatCoachStatus');
  if(status) status.textContent=texto;
}

function renderChatAluno(){
  const box = $('chatAlunoLista'); if(!box || !me) return;
  const msgs = (D.mensagens && D.mensagens[me]) || [];
  box.innerHTML = msgs.length
    ? msgs.map(m => `<div class="chat-b ${m.de==='aluno'?'eu':'coach'}"><div>${esc(m.texto)}</div><span class="mu" style="font-size:.7rem">${m.de==='aluno'?'Você':'Treinador'} · ${dtFull(hoje(m.data))}</span></div>`).join('')
    : '<p class="mu">Nenhuma mensagem ainda. Mande uma dúvida ou aviso para seu treinador.</p>';
  box.scrollTop = box.scrollHeight;
}

async function enviarChatAluno(){
  const inp = $('chatAlunoInput'), btn=document.querySelector('.chat-enviar');
  const t = inp?.value.trim();
  if(!t || chatSending[me]) return;
  if(!isLoaded){ mostrarAviso('Aguarde os dados carregarem antes de enviar.'); return; }
  chatSending[me]=true;
  inp.disabled=true;
  if(btn) btn.disabled=true;
  definirStatusChat(me,'Enviando…');
  try{
    const {error}=await supabaseClient.rpc('reis_send_chat_message',{p_student_key:me,p_text:t});
    if(error){console.error('Erro ao enviar mensagem',error);definirStatusChat(me,'Não foi possível enviar. A mensagem continua no campo; tente novamente.');return;}
    inp.value='';
    definirStatusChat(me,'Mensagem enviada ao treinador.');
    const {data,error:refreshError}=await supabaseClient.rpc('reis_get_app_data');
    if(refreshError){console.error('Mensagem enviada, mas a conversa não atualizou',refreshError);definirStatusChat(me,'Mensagem enviada; não foi possível atualizar a conversa.');return;}
    D.mensagens=data.mensagens||{}; D.avisosCoach=data.avisosCoach||{};
    renderChatAluno();
  }catch(error){
    console.error('Não foi possível confirmar o envio da mensagem',error);
    definirStatusChat(me,'Não foi possível confirmar o envio. Confira a conversa antes de tentar novamente.');
  }finally{
    delete chatSending[me];
    inp.disabled=false;
    if(btn) btn.disabled=false;
  }
}

/* === 3.4: Chat Templates === */
// Inicializar templates padrão se não existirem
if(!D.chatTemplates){
  D.chatTemplates = {coach: [], global: []};
}

function inserirChatTemplate(btn, u){
  const texto = btn.dataset.template;
  const inp = $('chatCoachInput');
  if(inp && texto){
    inp.value = (inp.value ? inp.value + ' ' : '') + texto;
    inp.focus();
  }
}

function abrirModalChatTemplates(u){
  const modal = $('modalCheckin');
  const atuais = (D.chatTemplates?.coach || []).map((t,i) => `<div style="display:flex;gap:8px;margin-bottom:8px">
    <input class="t" value="${esc(t)}" style="flex:1" data-template-idx="${i}">
    <button class="btn s g" onclick="removerChatTemplate(${i}, '${esc(u)}')">Remover</button>
  </div>`).join('');
  
  modal.innerHTML = `
    <div class="modal-box" style="max-width:480px">
      <h3 style="color:var(--pri);margin-bottom:8px">💬 Gerenciar Respostas Rápidas</h3>
      <p class="mu" style="margin-bottom:16px">Adicione frases que você usa com frequência no chat.</p>
      
      <div id="chatTemplatesList">${atuais || '<p class="mu">Nenhum template personalizado ainda.</p>'}</div>
      
      <div style="display:flex;gap:8px;margin-top:16px">
        <input class="t" id="novoChatTemplate" placeholder="Nova resposta rápida..." aria-label="Nova resposta rápida" style="flex:1">
        <button class="btn s t" onclick="adicionarChatTemplate('${esc(u)}')">Adicionar</button>
      </div>
      
      <div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end">
        <button class="btn g" onclick="$('modalCheckin').hidden=true">Fechar</button>
      </div>
    </div>`;
  modal.hidden = false;
}

async function adicionarChatTemplate(u){
  const inp = $('novoChatTemplate');
  const texto = inp?.value?.trim();
  if(!texto) return;
  
  if(!D.chatTemplates) D.chatTemplates = {coach: [], global: []};
  if(!D.chatTemplates.coach) D.chatTemplates.coach = [];
  D.chatTemplates.coach.push(texto);
  inp.value = '';
  
  const ok = await savePartial('chatTemplates', 'coach', D.chatTemplates.coach);
  if(ok){
    abrirModalChatTemplates(u);
    mostrarAviso('Template adicionado!');
  } else {
    D.chatTemplates.coach.pop();
    mostrarAviso('Não foi possível salvar.');
  }
}

async function removerChatTemplate(idx, u){
  if(!D.chatTemplates?.coach) return;
  D.chatTemplates.coach.splice(idx, 1);
  const ok = await savePartial('chatTemplates', 'coach', D.chatTemplates.coach);
  if(ok){
    abrirModalChatTemplates(u);
    mostrarAviso('Template removido.');
  } else {
    mostrarAviso('Não foi possível remover.');
  }
}

/* ===== Perfil do aluno: sub-abas ===== */
function htmlEditorRotina(u){ return planOpenRoutine(u, ed); }

function htmlPerfilResumo(u){
  const ad = aderenciaAluno(u, mesAt());
  const historico = hist(u);
  const ult = historico[0];
  const aviso = D.avisosCoach && D.avisosCoach[u];
  const anamList = getAnamneseList(u), anam = anamList[0];
  const hojeStr = hoje(), hojeDate = new Date();
  hojeDate.setHours(0,0,0,0); hojeDate.setDate(hojeDate.getDate()-((hojeDate.getDay()+6)%7));
  const treinosSemana = historico.filter(w => w.d && Date.parse(w.d+'T00:00:00') >= hojeDate.getTime() && w.d <= hojeStr).length;
  const metaSemana = Math.max(1, parseInt(anam && anam.dias, 10) || Math.round(ad.metaMes/4));
  const diasSemTreinar = ult && ult.d ? Math.floor((Date.parse(hojeStr)-Date.parse(ult.d))/864e5) : null;
  const anamneseAtiva = D.anamneseHabilitada && D.anamneseHabilitada[u];
  const diasDesdeAnamnese = anam && anam.d ? Math.floor((Date.parse(hojeStr)-Date.parse(anam.d))/864e5) : null;
  const pendencias = [];
  if(aviso) pendencias.push(`<div class="coach-profile-alert message"><span>Mensagem do aluno</span><small>${esc(String(aviso.texto).slice(0,110))}</small><button class="btn s g" onclick="limparAvisoCoach('${esc(u)}')">Marcar lida</button></div>`);
  if(pendenciasAluno(u, hojeStr).some(item => item.tipo === 'inativo')) pendencias.push(`<div class="coach-profile-alert attention"><span>Frequência</span><small>${diasSemTreinar === null ? 'Ainda não há treino concluído.' : 'Último treino há '+diasSemTreinar+' dias.'}</small></div>`);
  if(!anamneseAtiva && (diasDesdeAnamnese === null || diasDesdeAnamnese >= 60)) pendencias.push(`<div class="coach-profile-alert review"><span>Reavaliação</span><small>${diasDesdeAnamnese === null ? 'Ainda sem avaliação registrada.' : 'Última avaliação há '+diasDesdeAnamnese+' dias.'}</small><button class="btn s t" data-toggle-anamnese="${esc(u)}" data-toggle-anamnese-value="true">Liberar</button></div>`);
  return `
    <section class="coach-profile-summary">
      <div class="coach-profile-stats">
        <article><span>Esta semana</span><b>${treinosSemana}<small> / ${metaSemana}</small></b><small>treinos concluídos</small></article>
        <article><span>Aderência no mês</span><b>${ad.pct}%</b><small>${ad.treinosMes} de ${ad.metaMes} treinos</small></article>
        <article><span>Último treino</span><b>${ult ? dt(ult.d) : '—'}</b><small>${diasSemTreinar === null ? 'Sem histórico' : diasSemTreinar===0 ? 'Hoje' : 'Há '+diasSemTreinar+' dias'}</small></article>
      </div>
      ${htmlTreinoAoVivo(u)}
      <section class="coach-profile-pending"><h3>Pendências</h3>${pendencias.length ? pendencias.join('') : '<p class="coach-profile-clear">Tudo em dia com este aluno.</p>'}</section>
    </section>
    ${htmlCalendarioFrequenciaAluno(u)}
  `;
}

function htmlGerenciarAluno(u){
  const anam = getAnamneseList(u)[0];
  return `<details class="coach-quick-menu coach-manage" ${detAttr('gerenciar_'+esc(u))}><summary>Gerenciar</summary><div>
    <p class="mu">${esc(D.perfis[u].email || 'Sem e-mail de login')}</p>
    <button class="btn s g" data-c="editarEmail">Editar e-mail</button>
    <div class="card coach-profile-current">
      <h3>Dados atuais</h3>
      <div class="mu" style="margin-top:6px">
        ${anam ? `Peso ${anam.peso} kg · IMC ${calcImcInfo(anam.alt, anam.peso).text} · Objetivo: ${esc(anam.obj || '-')}`
               : 'Sem avaliação registrada.'}
      </div>
      <div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn s t" onclick="gerarRelatorioPDF('${u}', this)">📄 PDF</button>
        <button class="btn s g" onclick="abrirWhats('${u}','cobrar')">💬 Cobrar</button>
        <button class="btn s g" onclick="abrirWhats('${u}','sumiu')">💬 Chamar</button>
      </div>
    </div>
    <div class="card">
      <h3>Gerenciar aluno</h3>
      <div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn s g" data-c="copiarLink" data-link="${window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '/') + '?aluno=' + slugify(D.perfis[u].n)}">📋 Copiar link</button>
        <button class="btn s g" data-c="duplicarTreinos" data-id="${esc(u)}">👥 Copiar treino</button>
        <button class="btn s g" data-c="delAluno" data-id="${esc(u)}" style="color:var(--danger)">Excluir aluno</button>
      </div>
    </div></div></details>`;
}

function htmlCalendarioFrequenciaAluno(u){
  const base = new Date();
  base.setDate(1);
  base.setHours(0,0,0,0);
  base.setMonth(base.getMonth() + perfilMesOffset);
  const ano = base.getFullYear(), mes = base.getMonth();
  const primeiro = new Date(ano, mes, 1), diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const rotinas = rts(u).filter(r => r.diaSemana && !norm(r.diaSemana).startsWith('livre'));
  const treinos = hist(u);
  const diasSemana = ['segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado','domingo'];
  const inicios = (primeiro.getDay() + 6) % 7;
  const nomeMes = new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(primeiro);
  let planejados = 0, concluidos = 0;
  const celulas = Array.from({length:inicios}, () => '<span class="coach-calendar-empty" aria-hidden="true"></span>');
  for(let dia=1;dia<=diasNoMes;dia++){
    const data = new Date(ano,mes,dia), iso = hoje(data.getTime());
    const diaSemana = diasSemana[(data.getDay()+6)%7];
    const planejado = rotinas.some(r => norm(r.diaSemana).startsWith(norm(diaSemana)));
    const concluiu = treinos.some(w => w.d === iso);
    if(planejado) planejados++;
    if(concluiu) concluidos++;
    const classes = ['coach-calendar-day',planejado?'planned':'',concluiu?'completed':''].filter(Boolean).join(' ');
    const status = [planejado?'treino planejado':'',concluiu?'treino concluído':''].filter(Boolean).join(' e ') || 'sem treino registrado';
    celulas.push(`<span class="${classes}" aria-label="${dia} de ${nomeMes}: ${status}"><b>${dia}</b>${planejado||concluiu?`<span class="coach-calendar-dots" aria-hidden="true">${planejado?'<i class="plan-dot"></i>':''}${concluiu?'<i class="done-dot"></i>':''}</span>`:''}</span>`);
  }
  return `<section class="coach-attendance-calendar" aria-label="Calendário mensal de frequência">
    <header><div><h3>Frequência mensal</h3><small>${planejados} dias planejados · ${concluidos} dias com treino</small></div>
      <div class="coach-calendar-controls"><button type="button" aria-label="Mês anterior" data-calendar-shift="-1">‹</button><b>${esc(nomeMes)}</b><button type="button" aria-label="Próximo mês" data-calendar-shift="1">›</button></div>
    </header>
    <div class="coach-calendar-grid" role="grid" aria-label="${esc(nomeMes)}">
      ${['S','T','Q','Q','S','S','D'].map((d,i)=>`<span class="coach-calendar-weekday" role="columnheader" aria-label="${['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'][i]}">${d}</span>`).join('')}
      ${celulas.join('')}
    </div>
    <div class="coach-calendar-legend"><span><i class="plan-dot"></i>Planejado</span><span><i class="done-dot"></i>Concluído</span></div>
  </section>`;
}

function htmlComparacaoTreinos(u,r){
  if(r.tipo === 'corrida') return '';
  const sessoes = hist(u).filter(w => {
    if(w.tipo === 'corrida') return false;
    if(w.rotinaId !== undefined && w.rotinaId !== null) return String(w.rotinaId) === String(r.id);
    return norm(w.n) === norm(r.n);
  }).sort((a,b) => String(b.d||'').localeCompare(String(a.d||'')) || Number(b.id||0)-Number(a.id||0));
  if(sessoes.length < 2) return `<section class="coach-workout-comparison empty"><h3>Comparação de sessões</h3><p>Este treino precisa de duas execuções registradas para comparar cargas e repetições.</p></section>`;
  const [atual, anterior] = sessoes;
  const mapaEx = treino => new Map((treino.ex||[]).map(x => [norm(x.e),x]));
  const exAtual = mapaEx(atual), exAnterior = mapaEx(anterior);
  const nomes = [...new Set([...(atual.ex||[]).map(x=>norm(x.e)),...(anterior.ex||[]).map(x=>norm(x.e))])];
  const exPorNome = new Map([...(atual.ex||[]),...(anterior.ex||[])].map(x=>[norm(x.e),x.e]));
  const mostrarSeries = ex => {
    const series = ex && Array.isArray(ex.s) ? work(ex.s).filter(s => serieFeita(s) && repsDe(s)>0) : [];
    return series.length ? series.map(s=>`${fmt(s.kg||0)} kg × ${esc(String(repsDe(s)))}`).join(' · ') : '—';
  };
  const linhas = nomes.map(nome => `<article class="coach-workout-compare-row">
    <b>${esc(exPorNome.get(nome)||nome)}</b>
    <div><small>Anterior · ${dt(anterior.d)}</small><span>${mostrarSeries(exAnterior.get(nome))}</span></div>
    <div><small>Mais recente · ${dt(atual.d)}</small><span>${mostrarSeries(exAtual.get(nome))}</span></div>
  </article>`).join('');
  const volumeTreino = treino => (treino.ex||[]).reduce((total,x) => total + (Array.isArray(x.s) ? work(x.s).reduce((soma,s) => soma + (Number(s.kg)||0)*repsDe(s),0) : 0),0);
  const volumeAntigo = volumeTreino(anterior), volumeAtual = volumeTreino(atual);
  const variacao = volumeAntigo > 0 ? Math.round((volumeAtual/volumeAntigo-1)*100) : null;
  const volumeResumo = variacao === null ? 'Comparação de volume indisponível' : `Volume ${variacao>0?'+':''}${variacao}% em relação à sessão anterior`;
  return `<section class="coach-workout-comparison"><header><div><h3>Comparação de sessões</h3><small>${esc(volumeResumo)}</small></div><span>${dt(anterior.d)} → ${dt(atual.d)}</span></header><div class="coach-workout-compare-list">${linhas}</div></section>`;
}

function htmlPerfilTreinos(u, R){
  if(ed) return '<h2>Rotinas de Treino</h2>' + htmlEditorRotina(u);
  const lista = R.map(r => {
    const isRun = r.tipo === 'corrida', n = (r.ex || []).length, k = 'ficha_' + r.id;
    return `<details class="card" style="padding:12px 16px" ${detAttr(k)}>
      <summary style="cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span><b>${isRun ? '🏃 ' : '🏋️ '}${esc(r.n)}</b>
          <span class="mu">· ${esc(r.diaSemana || '')} · ${n} ${isRun ? 'bloco' : 'exercício'}${n !== 1 ? 's' : ''}</span></span>
        <span class="mu">▼</span>
      </summary>
      <p class="mu">${r.inicio ? "Início: "+esc(r.inicio)+" · " : ""}${r.fim ? "Fim: "+esc(r.fim)+" · " : ""}${r.revisao ? "Revisão: "+esc(r.revisao)+(r.revisao<=hoje()?" (revisar)":"") : ""}${r.semanas?.length>1 ? " · "+r.semanas.length+" semanas" : ""}</p>
      ${planModelUpdateHTML(u,r)}${planProgressionHTML(u, r)}
      ${htmlComparacaoTreinos(u,r)}
      <div style="margin-top:10px">
        <button class="btn s g" data-c="editR" data-id="${esc(r.id)}">Editar</button>
        <button class="btn s g" data-c="dupR" data-id="${esc(r.id)}">Duplicar</button>
        <button class="x" data-c="delR" data-id="${esc(r.id)}">Excluir</button>
      </div>
    </details>`;
  }).join('');
  return `<h2>Rotinas de Treino</h2>
    <button class="btn t" style="width:100%;margin:0 0 12px" data-c="modelForStudent" data-id="${esc(u)}">＋ Aplicar modelo a este aluno</button>
    ${planDraftList(u)}
    ${lista || '<p class="mu">Nenhuma ficha cadastrada ainda.</p>'}
    <div style="display:flex; gap:8px; margin:10px 0"><button class="btn t" style="flex:1" data-c="newR">+ Musculação</button><button class="btn g" style="flex:1; border-color:var(--acc); color:var(--acc)" data-c="newRRun">+ Corrida</button></div>
    <button class="btn g" style="width:100%" data-plan="save-program" data-user="${esc(u)}">💾 Salvar programa completo como modelo</button>`;
}

function htmlPerfilAvaliacoes(u, anamList, cooperList){
  const a = anamList[0], c = cooperList[0];
  const anamHab = D.anamneseHabilitada && D.anamneseHabilitada[u];
  const cooperHab = D.cooperHabilitado && D.cooperHabilitado[u];
  return `
    <div class="card">
      <h3>Última avaliação</h3>
      <div class="mu" style="margin-top:6px">${a ? `${dtFull(a.d)} · ${a.peso} kg · IMC ${calcImcInfo(a.alt, a.peso).text}` : 'Nenhuma ainda'}</div>
      ${c ? `<div class="mu" style="margin-top:4px">Cooper ${dtFull(c.d)} · ${c.dist} m · VO₂ ${fmt(c.vo2)}</div>` : ''}
    </div>
    <div style="margin:12px 0;display:flex;align-items:center;gap:10px;background:var(--bg2);padding:10px 12px;border-radius:12px">
      <input type="checkbox" id="chkHabAnamnese" ${anamHab ? 'checked' : ''} data-toggle-anamnese="${esc(u)}" style="width:20px;height:20px;accent-color:var(--pri)">
      <label for="chkHabAnamnese" style="font-weight:700">Habilitar Anamnese / Reavaliação</label>
    </div>
    <div style="margin:12px 0;display:flex;align-items:center;gap:10px;background:var(--bg2);padding:10px 12px;border-radius:12px">
      <input type="checkbox" id="chkHabCooper" ${cooperHab ? 'checked' : ''} data-toggle-cooper="${esc(u)}" style="width:20px;height:20px;accent-color:var(--pri)">
      <label for="chkHabCooper" style="font-weight:700">Habilitar Teste de Cooper</label>
    </div>
    <details class="card" ${detAttr('evol_completa')}>
      <summary style="cursor:pointer;font-weight:700">Ver evolução completa (Pré / Pós)</summary>
      <div style="margin-top:12px">
        ${renderAnamnesePrePosHTML(anamList)}
        ${renderCooperPrePosHTML(cooperList)}
      </div>
    </details>
    <h2>Sugestões de corrida (Cooper)</h2>
    ${htmlSugestoesCooper(u)}`;
}

function htmlPerfilChat(u){
  const msgs = (D.mensagens && D.mensagens[u]) || [];
  const templates = (D.chatTemplates && D.chatTemplates[coachView ? 'coach' : 'global']) || [];
  const defaultTemplates = [
    'Lembre de hidratar bem durante o treino!',
    'Alongue após a sessão para evitar dores.',
    'Vamos ajustar a carga na próxima ficha.',
    'Bom treino! Qualquer dúvida me avisa.',
    'Não esqueça do pós-treino (proteína + carbo).',
    'Se sentir dor, pare o exercício e me avise.'
  ];
  const allTemplates = [...defaultTemplates, ...templates];

  return `<h2>Chat com o aluno</h2>
    <div class="card">
      <p class="chat-async-note">Chat assíncrono · sem confirmação de leitura</p>
      <div class="chat-lista" style="max-height:50vh">${msgs.length
        ? msgs.map(m => `<div class="chat-b ${m.de==='coach'?'eu':'coach'}"><div>${esc(m.texto)}</div><span class="mu" style="font-size:.7rem">${m.de==='coach'?'Você':esc(D.perfis[u].n)} · ${dtFull(hoje(m.data))}</span></div>`).join('')
        : '<p class="mu">Nenhuma mensagem ainda.</p>'}</div>
      
      <!-- 3.4: Chat Templates -->
      <div class="chat-templates" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--ln)">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <span class="mu" style="font-size:.7rem;font-weight:700">Respostas rápidas</span>
          <button class="btn s g" style="padding:4px 8px;font-size:.65rem" onclick="abrirModalChatTemplates('${esc(u)}')">Gerenciar</button>
        </div>
        <div class="chat-templates-list" style="display:flex;flex-wrap:wrap;gap:6px">
          ${allTemplates.map((t, i) => `<button type="button" class="btn s g chat-template-btn" data-template="${esc(t)}" style="padding:6px 10px;font-size:.7rem;white-space:nowrap" onclick="inserirChatTemplate(this, '${esc(u)}')">${esc(t.length > 30 ? t.slice(0,30)+'…' : t)}</button>`).join('')}
        </div>
      </div>
      
      <textarea class="t" id="chatCoachInput" rows="2" placeholder="Escreva para o aluno..." style="margin-top:10px" ${chatSending[u]?'disabled':''}></textarea>
      <p id="chatCoachStatus" class="chat-status" role="status" aria-live="polite">${esc(chatStatus[u]||'')}</p>
      <button class="btn t" style="margin-top:8px" data-c="enviarCoach" ${chatSending[u]?'disabled':''}>Enviar</button>
    </div>`;
}

function htmlPerfilComparativo(u, rotinas){
  if(!rotinas.length) return '<div class="card"><p class="mu">Nenhuma ficha cadastrada para comparar.</p></div>';

  const mesAtual = mesAt();
  const historico = hist(u).filter(w => w.tipo !== 'corrida' && w.d && w.d.startsWith(mesAtual));

  // Agrupar execuções por exercício no mês
  const execucoesPorEx = {};
  historico.forEach(w => {
    (w.ex || []).forEach(ex => {
      if(!ex.s) return;
      const trabalho = ex.s.filter(s => s.t !== 'A' && serieFeita(s));
      if(!trabalho.length) return;
      if(!execucoesPorEx[ex.e]) execucoesPorEx[ex.e] = [];
      trabalho.forEach(s => {
        execucoesPorEx[ex.e].push({
          kg: s.kg || 0,
          reps: repsDe(s),
          rpe: s.rpef !== undefined && s.rpef !== '' ? s.rpef : s.rpe,
          data: w.d,
          treino: w.n
        });
      });
    });
  });

  // Para cada exercício na rotina atual, buscar prescrição e comparar
  let linhas = '';
  rotinas.forEach(r => {
    (r.semanas || [{ex: r.ex}]).forEach(w => {
      (w.ex || []).forEach(ex => {
        if(!ex.s || !ex.s.length) return;
        const prescricoes = ex.s.filter(s => s.t !== 'A').map(s => ({
          kg: s.kg || 0,
          reps: s.r || '',
          rpe: s.rpe || ''
        }));
        if(!prescricoes.length) return;

        const execs = execucoesPorEx[ex.e] || [];
        const mediaKg = execs.length ? (execs.reduce((a,b) => a + b.kg, 0) / execs.length).toFixed(1) : '—';
        const mediaReps = execs.length ? (execs.reduce((a,b) => a + b.reps, 0) / execs.length).toFixed(1) : '—';
        const maxKg = execs.length ? Math.max(...execs.map(e => e.kg)) : '—';
        const sessObs = execs.length ? execs.length : 0;

        const prescKg = prescricoes.map(p => p.kg).join(' / ');
        const prescReps = prescricoes.map(p => p.reps).join(' / ');
        const delta = (maxKg !== '—' && prescricoes[0].kg > 0) ? (((maxKg - prescricoes[0].kg) / prescricoes[0].kg) * 100).toFixed(0) + '%' : '—';

        linhas += `<tr>
          <td>${esc(ex.e)}</td>
          <td>${prescKg} kg</td>
          <td>${prescReps}</td>
          <td>${prescricoes[0].rpe || '—'}</td>
          <td>${mediaKg} kg</td>
          <td>${mediaReps}</td>
          <td>${maxKg} kg</td>
          <td>${sessObs}</td>
          <td class="${delta !== '—' && delta.replace('%','') > 10 ? 'warn' : delta !== '—' && delta.replace('%','') < -10 ? 'danger' : ''}">${delta}</td>
        </tr>`;
      });
    });
  });

  if(!linhas) return '<div class="card"><p class="mu">Nenhum exercício com séries de trabalho para comparar.</p></div>';

  return `
    <div class="card" style="overflow-x:auto">
      <h3>Prescrição vs Execução — ${mesAtual.replace('-','/')}</h3>
      <p class="mu">Comparativo médio das cargas executadas vs prescritas no mês. Verde = no alvo, Amarelo = acima, Vermelho = muito abaixo.</p>
      <table style="width:100%;border-collapse:collapse;font-size:.8rem">
        <thead>
          <tr style="background:var(--bg2);border-bottom:2px solid var(--ln)">
            <th style="padding:10px;text-align:left">Exercício</th>
            <th style="padding:10px;text-align:center">Carga Prescrita</th>
            <th style="padding:10px;text-align:center">Reps Prescritas</th>
            <th style="padding:10px;text-align:center">RPE Alvo</th>
            <th style="padding:10px;text-align:center">Carga Média</th>
            <th style="padding:10px;text-align:center">Reps Médias</th>
            <th style="padding:10px;text-align:center">Carga Máx</th>
            <th style="padding:10px;text-align:center">Sessões</th>
            <th style="padding:10px;text-align:center">Δ Carga</th>
          </tr>
        </thead>
        <tbody>
          ${linhas}
        </tbody>
      </table>
    </div>
  `;
}


function htmlPerfilHistorico(u){
  const todos = hist(u), mais = todos.length - profHistLim;
  return `<h2>Histórico de Treinos</h2>
    ${histHTML(todos.slice(0, profHistLim), {coach:1, del:1, cm:cms(u), prefixo:'coach_'})}
    ${mais > 0 ? `<button class="btn g" style="width:100%" onclick="profHistLim+=5;viewC()">Ver mais (${mais} restantes)</button>` : ''}`;
}

function htmlRankingCoach(){
  const ids = Object.keys(D.perfis || {});
  const mes = mesAt();
  const geral = calcularRankingMes(mes);
  const liberar = ids.map(u => `<label style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--ln);cursor:pointer">
      <input type="checkbox" ${D.rankingHabilitado && D.rankingHabilitado[u] ? 'checked' : ''} data-toggle-ranking="${esc(u)}" style="width:20px;height:20px;accent-color:var(--pri)">
      <b>${esc(D.perfis[u].n)}</b></label>`).join('') || '<p class="mu">Nenhum aluno cadastrado.</p>';
  const rk = geral.length
    ? geral.map(r => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--ln)">
        <span>${r.posicao}º <b>${esc(D.perfis[r.u].n)}</b></span>
        <span class="mu">${r.score} pts · adesão ${r.adesaoPct}% · carga +${r.progressaoPct}%</span></div>`).join('')
    : '<p class="mu">Nenhum aluno com ranking liberado.</p>';
  const grps = Object.values(D.grupos || {}).map(g => {
    const rg = calcularRankingGrupo(g.id, mes);
    return `<div class="card">
      <h3>${esc(g.nome)}</h3>
      <div class="mu">${(g.membros || []).length} alunos · criado por ${esc((D.perfis[g.criador] || {}).n || '—')}</div>
      ${rg.map(r => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--ln)">
        <span>${r.posicao}º <b>${esc((D.perfis[r.u] || {}).n || '—')}</b></span>
        <span class="mu">${r.score} pts</span></div>`).join('')}
    </div>`;
  }).join('') || '<p class="mu">Nenhum grupo criado ainda.</p>';

  return `<div class="coach-page-heading"><div><span class="coach-eyebrow">ENGAJAMENTO · ${esc(mes)}</span><h1>Ranking</h1><p>Gerencie a participação e acompanhe os grupos dos alunos.</p></div></div>
    <div class="coach-ranking-grid"><section class="coach-ranking-panel"><h2>Liberar participação</h2><p class="mu">Escolha quem pode aparecer no ranking.</p><div class="coach-ranking-permissions">${liberar}</div></section>
    <section class="coach-ranking-panel"><h2>Classificação geral</h2><p class="mu">Pontuação do mês por aluno.</p><div class="coach-ranking-list">${rk}</div></section>
    <section class="coach-ranking-panel coach-ranking-groups"><h2>Grupos</h2><p class="mu">Disputas criadas pelos alunos.</p><div class="coach-ranking-group-list">${grps}</div></section></div>`;
}

async function toggleRankingAluno(u, status){
  if(!D.rankingHabilitado) D.rankingHabilitado = {};
  const anterior = D.rankingHabilitado[u];
  const nomeAluno = primeiroNome(u);
  if(!isLoaded){
    mostrarAviso('Aguarde os dados carregarem e tente de novo.');
    viewC(); return;
  }
  D.rankingHabilitado[u] = status;
  const salvou = await savePartial('rankingHabilitado',u,status);
  if(!salvou){
    D.rankingHabilitado[u] = anterior;
    mostrarAviso('Não foi possível salvar. Verifique a conexão e tente de novo.');
  } else {
    mostrarAviso(status ? 'Ranking liberado para ' + nomeAluno : 'Ranking bloqueado para ' + nomeAluno);
  }
  viewC();
}

function renderEquipe(ids, mesAtual, hojeStr, prioridades, totalAlunos, coachPriorityFilter, filtroAlunosBusca, filtroAlunosStatus, mediaAderencia, treinouHoje) {
  const tiposPrioridade = [['todos','Todas'],['mensagem','Mensagens'],['semFicha','Sem ficha'],['inativo','Frequencia'],['avaliacao','Avaliacoes']];
  const filtros = tiposPrioridade.map(([tipo,nome]) => '<button class="btn s g" data-c="filterPriority" data-id="' + tipo + '" aria-pressed="' + (coachPriorityFilter === tipo) + '">' + nome + '</button>').join('');
  const prioridadeHTML = prioridades.filter(item => coachPriorityFilter === 'todos' || item.tipo === coachPriorityFilter).map(item => {
    let iconSvg = '';
    if (item.tipo === 'mensagem') {
      iconSvg = '<svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-4-.98L3 21l1.98-5.5A8.4 8.4 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>';
    } else if (item.tipo === 'avaliacao') {
      iconSvg = '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>';
    } else {
      iconSvg = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>';
    }
    return '<div class="coach-priority-row">' +
      '<span class="coach-priority-icon ' + item.tipo + '" aria-hidden="true">' + iconSvg + '</span>' +
      '<span class="coach-priority-main"><b>' + esc(D.perfis[item.u].n) + '</b><small>' + esc(item.texto) + '</small></span>' +
      '<span class="coach-priority-kind">' + item.detalhe + '</span>' +
      (item.tipo === 'inativo' ? '<button class="btn s g coach-contact" aria-label="Chamar ' + esc(D.perfis[item.u].n) + ' pelo WhatsApp" onclick="abrirWhats(\'' + esc(item.u) + '\',\'sumiu\')">Chamar</button>' : '') +
      '<div class="coach-priority-actions">' + (item.tipo === 'semFicha' ? montarFichaHTML(item.u) : '') +
      (item.tipo === 'avaliacao' ? '<button class="btn s t coach-contact" data-toggle-anamnese="' + esc(item.u) + '" data-toggle-anamnese-value="true">Liberar avaliacao</button>' : '') +
      (item.tipo === 'inativo' ? '<button class="btn s g" data-c="deferPriority" data-id="' + esc(item.u) + '">Lembrar amanha</button>' : '') +
      (item.tipo === 'mensagem' ? '<button class="btn s g" data-c="readPriority" data-id="' + esc(item.u) + '">Marcar lida</button>' : '') +
      '<button class="btn s g coach-open" aria-label="Abrir cadastro de ' + esc(D.perfis[item.u].n) + '" data-c="open" data-id="' + esc(item.u) + '" data-profile-tab="' + item.aba + '">Abrir</button>' +
      '</div>' +
    '</div>';
  }).join('');

  const alunosGrid = ids.map(u => {
    const p = D.perfis[u];
    const ad = aderenciaAluno(u, mesAtual);
    const ult = hist(u)[0];
    const fezHoje = ult && ult.d === hojeStr;
    const totalRotinas = rts(u).length;
    const anam = getAnamneseList(u)[0];
    const sessoesSemanais = anam && parseInt(anam.dias) ? parseInt(anam.dias) : 3;
    const aviso = D.avisosCoach && D.avisosCoach[u];
    const rank = D.rankingHabilitado && D.rankingHabilitado[u] ? pontuacaoMesRank(u, mesAtual) : null;
    const diasDesdeUlt = ult ? Math.floor((Date.parse(hojeStr) - Date.parse(ult.d)) / 864e5) : null;
    const treinoAoVivo = activeWorkoutsRealtime.get(u)?.active;

    let statusBadge = '', statusClass = '';
    if (aviso) { statusBadge = '💬 Nova msg'; statusClass = 'pri'; }
    else if (fezHoje) { statusBadge = '✅ Treinou hoje'; statusClass = 'ok'; }
    else if (!totalRotinas) { statusBadge = '⚠️ Sem ficha'; statusClass = 'warn'; }
    else if (diasDesdeUlt === null || diasDesdeUlt >= 7) { statusBadge = '😴 Inativo'; statusClass = 'warn'; }
    else { statusBadge = '🟢 Em dia'; statusClass = 'ok'; }

    let progBadge = '';
    if (rank && rank.exerciciosComProgresso > 0) {
      progBadge = '<span class="bd pri" style="font-size:.65rem">📈 +' + rank.progressaoPct + '% (' + rank.exerciciosComProgresso + ' ex)</span>';
    }

    const inicias = p.n.trim().split(/\s+/).slice(0,2).map(x => x[0]).join('').toUpperCase();
    const ultDisplay = ult ? 'Último: ' + esc(dt(ult.d)) + ' · ' + esc(ult.n) : 'Sem treino registrado';
    const adColor = ad.pct >= 80 ? 'var(--ok)' : ad.pct >= 50 ? 'var(--wn-tx)' : 'var(--danger)';
    const fichasDisplay = totalRotinas < sessoesSemanais ? 'Faltam ' + (sessoesSemanais - totalRotinas) : 'Adequado';
    const rankDisplay = rank ? '<div class="stat"><b style="color:var(--pri)">' + rank.score + '</b><span class="mu">Ranking</span><small class="mu">' + rank.adesaoPct + '% adesao · ' + rank.progressaoPct + '% carga</small></div>' : '<div class="stat"><span class="mu">Ranking desativado</span></div>';
    const montarFichaBtn = !totalRotinas ? '<button class="btn s t" data-c="modelForStudent" data-id="' + esc(u) + '">Montar ficha</button>' : '';
    const avisoBtn = aviso ? '<button class="btn s g" data-c="readPriority" data-id="' + esc(u) + '">Marcar lida</button>' : '';
    const progDisplay = progBadge ? '<div class="coach-student-card-prog">' + progBadge + '</div>' : '';
    const treinoAoVivoBadge = treinoAoVivo ? '<span class="bd ok" style="font-size:.65rem" aria-label="Treino em andamento">🏋️ Ao vivo</span>' : '';

    return '<article class="coach-student-card" data-u="' + esc(u) + '" data-status="' + (aviso ? 'msg' : fezHoje ? 'fezHoje' : !totalRotinas ? 'semFicha' : diasDesdeUlt >= 7 ? 'inativo' : 'emDia') + '" data-ranking="' + (rank ? 'sim' : 'nao') + '">' +
      '<div class="coach-student-card-header">' +
        '<div class="coach-student-avatar">' + esc(inicias) + '</div>' +
        '<div class="coach-student-card-info">' +
          '<div style="display:flex;align-items:center;gap:8px">' +
            '<b style="font-size:.95rem">' + esc(p.n) + '</b>' +
            '<span class="bd ' + statusClass + '" style="font-size:.65rem">' + statusBadge + '</span>' +
            treinoAoVivoBadge +
          '</div>' +
          '<small class="mu">' + ultDisplay + '</small>' +
        '</div>' +
      '</div>' +
      '<div class="coach-student-card-stats">' +
        '<div class="stat">' +
          '<b style="color:' + adColor + '">' + ad.pct + '%</b>' +
          '<span class="mu">Aderencia</span>' +
          '<small class="mu">' + ad.treinosMes + '/' + ad.metaMes + ' treinos</small>' +
        '</div>' +
        '<div class="stat">' +
          '<b>' + totalRotinas + '</b>' +
          '<span class="mu">Fichas</span>' +
          '<small class="mu">' + fichasDisplay + '</small>' +
        '</div>' +
        rankDisplay +
      '</div>' +
      '<div class="coach-student-card-actions">' +
        '<button class="btn s g" data-c="open" data-id="' + esc(u) + '" data-profile-tab="resumo">Abrir</button>' +
        montarFichaBtn + avisoBtn +
      '</div>' +
      progDisplay +
    '</article>';
  }).join('');

  const busca = filtroAlunosBusca;
  const statusFilter = filtroAlunosStatus;

  return '<div class="coach-page-heading coach-students-heading"><div><span class="coach-eyebrow">ACOMPANHAMENTO</span><h1>Equipe</h1><p>' + totalAlunos + ' aluno' + (totalAlunos === 1 ? '' : 's') + ' na sua equipe · ' + new Set(prioridades.map(item => item.u)).size + ' precisam de atencao</p></div><button class="btn t coach-add-student" data-c="novoAluno">⊕ Adicionar aluno</button></div>' +
    '<section class="coach-priority-panel"><div class="coach-panel-heading"><div><span class="coach-section-kicker">ACOMPANHAMENTO</span><h2>Precisa de atencao</h2><p>Mensagens, frequencia e avaliacoes pendentes</p></div><button class="btn s g" onclick="setCoachTab(\'equipe\')">Ver todos</button></div>' +
      '<div class="coach-priority-filters" role="group" aria-label="Filtrar pendencias">' + filtros + '</div>' +
      (prioridadeHTML || '<div class="coach-empty"><b>Nenhuma pendencia neste filtro</b></div>') +
    '</section>' +
    '<div class="dashboard-kpi-grid">' +
      '<div class="kpi-card"><span class="mu">Alunos ativos</span><b>' + totalAlunos + '</b></div>' +
      '<div class="kpi-card"><span class="mu">Treinou hoje</span><b style="color:var(--pri)">' + treinouHoje + '</b></div>' +
      '<div class="kpi-card"><span class="mu">Adesao media</span><b style="color:var(--ok)">' + mediaAderencia + '%</b></div>' +
      '<div class="kpi-card"><span class="mu">Para acompanhar</span><b>' + new Set(prioridades.map(item => item.u)).size + '</b></div>' +
    '</div>' +
    '<section class="coach-students-grid-panel">' +
      '<div class="coach-panel-heading">' +
        '<div><span class="coach-section-kicker">EQUIPE</span><h2>Meus Alunos · ' + mesAtual.replace('-','/') + '</h2><p>Aderencia, fichas e ranking num relance.</p></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<input class="t" id="coachStudentsSearch" type="search" placeholder="Filtrar por nome..." aria-label="Filtrar alunos por nome" style="width:auto;min-width:180px;flex:1" value="' + esc(busca) + '" oninput="filtrarAlunosGrid(this.value)">' +
          '<select class="t" id="coachStudentsFilter" style="width:auto;min-width:140px" onchange="filtrarAlunosGridPorStatus(this.value)" value="' + esc(statusFilter) + '">' +
            '<option value="todos">Todos</option>' +
            '<option value="atencao">Precisam atencao</option>' +
            '<option value="semFicha">Sem ficha</option>' +
            '<option value="inativo">Inativos 7+ dias</option>' +
            '<option value="ranking">No ranking</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div class="coach-students-grid" id="coachStudentsGrid">' + alunosGrid + '</div>' +
    '</section>';
}

function viewC(){
 const ids = Object.keys(D.perfis||{});
 const mesAtual = mesAt();

 let totalAlunos = ids.length;
 let pendenciasCount = 0;
 let somaAderencia = 0;
 let receitaEsperadaTotal = 0;
 let receitaRecebidaTotal = 0;

 ids.forEach(u => {
   somaAderencia += aderenciaAluno(u, mesAtual).pct;
   const valorMensal = parseFloat(D.perfis[u].valor) || 0;
   receitaEsperadaTotal += valorMensal;
   if(pagou(u, mesAtual)) receitaRecebidaTotal += valorMensal;
   else pendenciasCount++;
 });

 const mediaAderencia = totalAlunos > 0 ? Math.round(somaAderencia / totalAlunos) : 0;
 const hojeStr = hoje();
 const ultBkGlobal = localStorage.getItem('reis_ultimo_backup') || '';
 const treinouHoje = ids.filter(u => { const x = hist(u)[0]; return x && x.d === hojeStr; }).length;
 const prioridades = ids.flatMap(u => pendenciasAluno(u, hojeStr));
 const navCoach = [['equipe','Equipe'],['prescricao','Prescrição'],['acompanha','Acompanha'],['gestao','Gestão']];
 const navAtiva = open ? 'alunos' : coachTab;
 const desenharNav = itens => itens.map(([key,label]) =>
   `<button class="coach-nav-tab ${navAtiva===key?'on':''}" data-coach-tab="${key}" ${navAtiva===key?'aria-current="page"':''}>${label}</button>`
 ).join('');
 const navCoachHTML = desenharNav(navCoach);
 const navMobileHTML = desenharNav(navCoach);
 let h = `<div class="coach-app-layout">
  <aside class="coach-sidebar" aria-label="Navegação do treinador">
    <div class="coach-sidebar-label">GESTÃO</div>${navCoachHTML}
    ${cloudStatusHTML('coach-sidebar-foot')}
  </aside>
  <div class="coach-content coach-content-${coachTab}">
    <div class="coach-mobile-nav" aria-label="Navegação do treinador">${navMobileHTML}</div>${cloudStatusHTML('coach-mobile-sync')}`;

 if(coachTab === 'inicio' && !open){
    const tiposPrioridade = [['todos','Todas'],['mensagem','Mensagens'],['semFicha','Sem ficha'],['inativo','Frequência'],['avaliacao','Avaliações']];
    const filtros = tiposPrioridade.map(([tipo,nome]) => `<button class="btn s g" data-c="filterPriority" data-id="${tipo}" aria-pressed="${coachPriorityFilter === tipo}">${nome}</button>`).join('');
    const prioridadeHTML = prioridades.filter(item => coachPriorityFilter === 'todos' || item.tipo === coachPriorityFilter).map(item => `<div class="coach-priority-row">
        <span class="coach-priority-icon ${item.tipo}" aria-hidden="true">${item.tipo==='mensagem'?'<svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-4-.98L3 21l1.98-5.5A8.4 8.4 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>':item.tipo==='avaliacao'?'<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>'}</span>
        <span class="coach-priority-main"><b>${esc(D.perfis[item.u].n)}</b><small>${esc(item.texto)}</small></span>
        <span class="coach-priority-kind">${item.detalhe}</span>
        ${item.tipo==='inativo'?`<button class="btn s g coach-contact" aria-label="Chamar ${esc(D.perfis[item.u].n)} pelo WhatsApp" onclick="abrirWhats('${esc(item.u)}','sumiu')">Chamar</button>`:''}
        <div class="coach-priority-actions">${item.tipo === 'semFicha' ? montarFichaHTML(item.u) : ''}
        ${item.tipo==='avaliacao'?`<button class="btn s t coach-contact" data-toggle-anamnese="${esc(item.u)}" data-toggle-anamnese-value="true">Liberar avaliação</button>`:''}
        ${item.tipo === 'inativo' ? `<button class="btn s g" data-c="deferPriority" data-id="${esc(item.u)}">Lembrar amanhã</button>` : ''}
        ${item.tipo === 'mensagem' ? `<button class="btn s g" data-c="readPriority" data-id="${esc(item.u)}">Marcar lida</button>` : ''}
        <button class="btn s g coach-open" aria-label="Abrir cadastro de ${esc(D.perfis[item.u].n)}" data-c="open" data-id="${esc(item.u)}" data-profile-tab="${item.aba}">Abrir</button>
        </div>
      </div>`).join('');

    // === 3.1: Grade "Meus Alunos" com Score de Aderência ===
    const mesAtual = mesAt();
    const hojeStr = hoje();
    const alunosGrid = ids.map(u => {
      const p = D.perfis[u];
      const ad = aderenciaAluno(u, mesAtual);
      const ult = hist(u)[0];
      const fezHoje = ult && ult.d === hojeStr;
      const totalRotinas = rts(u).length;
      const anam = getAnamneseList(u)[0];
      const sessoesSemanais = anam && parseInt(anam.dias) ? parseInt(anam.dias) : 3;
      const aviso = D.avisosCoach && D.avisosCoach[u];
      const rank = D.rankingHabilitado && D.rankingHabilitado[u] ? pontuacaoMesRank(u, mesAtual) : null;
      const diasDesdeUlt = ult ? Math.floor((Date.parse(hojeStr) - Date.parse(ult.d)) / 864e5) : null;
      const treinoAoVivo = activeWorkoutsRealtime.get(u)?.active;

      // Status badge
      let statusBadge = '', statusClass = '';
      if(aviso) { statusBadge = '💬 Nova msg'; statusClass = 'pri'; }
      else if(fezHoje) { statusBadge = '✅ Treinou hoje'; statusClass = 'ok'; }
      else if(!totalRotinas) { statusBadge = '⚠️ Sem ficha'; statusClass = 'warn'; }
      else if(diasDesdeUlt === null || diasDesdeUlt >= 7) { statusBadge = '😴 Inativo'; statusClass = 'warn'; }
      else { statusBadge = '🟢 Em dia'; statusClass = 'ok'; }

      // Progressão badge
      let progBadge = '';
      if(rank && rank.exerciciosComProgresso > 0) {
        progBadge = `<span class="bd pri" style="font-size:.65rem">📈 +${rank.progressaoPct}% (${rank.exerciciosComProgresso} ex)</span>`;
      }

      return `
        <article class="coach-student-card" data-u="${esc(u)}" data-status="${aviso ? 'msg' : fezHoje ? 'fezHoje' : !totalRotinas ? 'semFicha' : diasDesdeUlt >= 7 ? 'inativo' : 'emDia'}" data-ranking="${rank ? 'sim' : 'nao'}">
          <div class="coach-student-card-header">
            <div class="coach-student-avatar">${esc(p.n.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</div>
            <div class="coach-student-card-info">
              <div style="display:flex;align-items:center;gap:8px">
                <b style="font-size:.95rem">${esc(p.n)}</b>
                <span class="bd ${statusClass}" style="font-size:.65rem">${statusBadge}</span>
                ${treinoAoVivo ? '<span class="bd ok" style="font-size:.65rem" aria-label="Treino em andamento">🏋️ Ao vivo</span>' : ''}
              </div>
              <small class="mu">${ult ? `Último: ${esc(dt(ult.d))} · ${esc(ult.n)}` : 'Sem treino registrado'}</small>
            </div>
          </div>
          <div class="coach-student-card-stats">
            <div class="stat">
              <b style="color:${ad.pct >= 80 ? 'var(--ok)' : ad.pct >= 50 ? 'var(--wn-tx)' : 'var(--danger)'}">${ad.pct}%</b>
              <span class="mu">Aderência</span>
              <small class="mu">${ad.treinosMes}/${ad.metaMes} treinos</small>
            </div>
            <div class="stat">
              <b>${totalRotinas}</b>
              <span class="mu">Fichas</span>
              <small class="mu">${totalRotinas < sessoesSemanais ? `Faltam ${sessoesSemanais - totalRotinas}` : 'Adequado'}</small>
            </div>
            ${rank ? `<div class="stat">
              <b style="color:var(--pri)">${rank.score}</b>
              <span class="mu">Ranking</span>
              <small class="mu">${rank.adesaoPct}% adesão · ${rank.progressaoPct}% carga</small>
            </div>` : `<div class="stat"><span class="mu">Ranking desativado</span></div>`}
          </div>
          <div class="coach-student-card-actions">
            <button class="btn s g" data-c="open" data-id="${esc(u)}" data-profile-tab="resumo">Abrir</button>
            ${!totalRotinas ? `<button class="btn s t" data-c="modelForStudent" data-id="${esc(u)}">Montar ficha</button>` : ''}
            ${aviso ? `<button class="btn s g" data-c="readPriority" data-id="${esc(u)}">Marcar lida</button>` : ''}
          </div>
          ${progBadge ? `<div class="coach-student-card-prog">${progBadge}</div>` : ''}
        </article>
      `;
    }).join('');

    h += `<div class="coach-page-heading coach-dashboard-heading"><div><span class="coach-eyebrow">PAINEL DO TREINADOR · ${dtFull(hojeStr)}</span><h1>Visão do dia</h1><p>Veja quem precisa de atenção e acompanhe a rotina da equipe.</p></div><button class="btn t coach-add-student" data-c="novoAluno">＋ Adicionar aluno</button></div>
      <section class="coach-priority-panel"><div class="coach-panel-heading"><div><span class="coach-section-kicker">ACOMPANHAMENTO</span><h2>Precisa de atenção</h2><p>Mensagens, frequência e avaliações pendentes</p></div><button class="btn s g" onclick="setCoachTab('alunos')">Ver todos</button></div>
        <div class="coach-priority-filters" role="group" aria-label="Filtrar pendências">${filtros}</div>
        ${prioridadeHTML || '<div class="coach-empty"><b>Nenhuma pendência neste filtro</b></div>'}
      </section>
    <div class="dashboard-kpi-grid">
      <div class="kpi-card"><span class="mu">Alunos ativos</span><b>${totalAlunos}</b></div>
      <div class="kpi-card"><span class="mu">Treinaram hoje</span><b style="color:var(--pri)">${treinouHoje}</b></div>
      <div class="kpi-card"><span class="mu">Adesão média</span><b style="color:var(--ok)">${mediaAderencia}%</b></div>
      <div class="kpi-card"><span class="mu">Para acompanhar</span><b>${new Set(prioridades.map(item => item.u)).size}</b></div>
    </div>

    <!-- 3.1: Grade de alunos com aderência -->
    <section class="coach-students-grid-panel">
      <div class="coach-panel-heading">
        <div><span class="coach-section-kicker">EQUIPE</span><h2>Meus Alunos · ${mesAtual.replace('-','/')}</h2><p>Aderência, fichas e ranking num relance.</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input class="t" id="coachStudentsSearch" type="search" placeholder="Filtrar por nome..." aria-label="Filtrar alunos por nome" style="width:auto;min-width:180px;flex:1" oninput="filtrarAlunosGrid(this.value)">
          <select class="t" id="coachStudentsFilter" style="width:auto;min-width:140px" onchange="filtrarAlunosGridPorStatus(this.value)">
            <option value="todos">Todos</option>
            <option value="atencao">Precisam atenção</option>
            <option value="semFicha">Sem ficha</option>
            <option value="inativo">Inativos 7+ dias</option>
            <option value="ranking">No ranking</option>
          </select>
        </div>
      </div>
      <div class="coach-students-grid" id="coachStudentsGrid">${alunosGrid}</div>
    </section>

    <!-- 3.2: Progressão pronta para aprovar -->
    <section class="coach-progression-panel" id="coachProgressionPanel">${renderCoachProgressionPanel()}</section>
    `;
  }

 if(coachTab === 'financeiro'){
   h+=`
    <div class="coach-page-heading"><div><span class="coach-eyebrow">GESTÃO</span><h1>Financeiro</h1><p>Pagamentos e valores da equipe em ${esc(mesAtual)}.</p></div></div>
    <div class="coach-finance-summary"><article><span>Recebido</span><b>R$ ${fmt(receitaRecebidaTotal)}</b><small>neste mês</small></article><article><span>Previsto</span><b>R$ ${fmt(receitaEsperadaTotal)}</b><small>valor mensal cadastrado</small></article><article class="${pendenciasCount?'has-pending':''}"><span>Pendentes</span><b>${pendenciasCount}</b><small>alunos para acompanhar</small></article></div>
   `;

   if(ids.length){
     h += `<div class="card coach-finance-table-wrap" style="overflow-x:auto">
      <button class="btn s t" style="width:auto;margin-bottom:10px" onclick="pagarSelecionados()">✓ Confirmar pagamento dos selecionados</button>
      <table class="coach-finance-table" style="font-size:0.85rem">
        <tr><th><input type="checkbox" title="Selecionar todos os pendentes" onclick="document.querySelectorAll('.chkPg').forEach(c => c.checked = this.checked)"></th><th>Aluno</th><th>Valor Mensal</th><th>Status</th><th>Ação</th></tr>`;
     h += ids.map(u => {
       const pago = pagou(u, mesAtual);
       const val = D.perfis[u].valor || 0;
       return `<tr>
         <td>${pago ? '' : `<input type="checkbox" class="chkPg" data-u="${esc(u)}">`}</td>
         <td><b>${esc(D.perfis[u].n)}</b></td>
         <td><input type="number" style="max-width:90px; text-align:center" value="${val}" data-valor-aluno="${esc(u)}" placeholder="R$"></td>
         <td><span class="bd ${pago ? 'ok' : 'warn'}">${pago ? '✓ Pago' : '⚠️ Pendente'}</span></td>
         <td><button class="btn s ${pago ? 'g' : 't'}" style="padding:4px 10px; font-size:0.75rem" data-toggle-pagamento="${esc(u)}" data-status-pagamento="${!pago}">${pago ? 'Marcar Pendente' : 'Confirmar'}</button>${pago ? '' : ` <button class="btn s g" style="padding:4px 10px; font-size:0.75rem" data-cobrar-aluno="${esc(u)}">💬 Cobrar</button>`}</td>
       </tr>`;
     }).join('');
     h += `</table></div>`;
   }
 }

 if(coachTab === 'dados'){
   const ultBk = ultBkGlobal;
   h += `<section class="coach-rail-panel coach-tools-panel"><h3>Dados e segurança</h3>
     <p class="coach-tools-note">O backup guarda fichas, históricos e dados pessoais dos alunos. Mantenha o arquivo em local privado.</p>
     ${!ultBk || Math.floor((Date.parse(hojeStr) - Date.parse(ultBk)) / 864e5) >= 7 ? `<div role="status" class="coach-backup-reminder"><b>${ultBk ? 'Seu backup está desatualizado.' : 'Ainda não há backup neste navegador.'}</b><span>${ultBk ? 'Faça uma nova cópia para proteger os dados.' : 'Baixe uma cópia para poder recuperar os dados do app.'}</span></div>` : ''}
     <button aria-label="Baixar backup completo dos dados dos alunos" onclick="baixarBackup()">💾 <span>Baixar backup</span><b>›</b></button>
     <button aria-label="Restaurar backup completo; substituirá os dados atuais" onclick="document.getElementById('arqBackup').click()">♻️ <span>Restaurar backup</span><b>›</b></button>
     <button onclick="exportarDadosCSV()">📥 <span>Exportar planilha</span><b>›</b></button>
     <button onclick="abrirModalTrocarSenhaCoach()">🔑 <span>Trocar senha do painel</span><b>›</b></button>
     <input type="file" id="arqBackup" accept=".json,application/json" hidden onchange="restaurarBackup(this)">
     <small>${ultBk ? 'Último backup: '+dtFull(ultBk) : 'Ainda não há backup neste aparelho.'}</small>
   </section>`;
 }

 if(coachTab === 'treinos'){ h += planLibraryHTML(); }

 if(coachTab === 'equipe'){
    h += renderEquipe(ids, mesAtual, hojeStr, prioridades, totalAlunos, coachPriorityFilter, filtroAlunosBusca, filtroAlunosStatus, mediaAderencia, treinouHoje);
  }

if(coachTab === 'ranking' && !open){ h += htmlRankingCoach(); } 
if(open && D.perfis[open]){
  const u = open, R = rts(u);
  const anamList = getAnamneseList(u);
  const cooperList = (D.cooper && D.cooper[u]) || [];

  const abas = [['resumo','Acompanhamento'],['treinos','Treinos'],['avaliacoes','Avaliações'],['chat','Chat'],['comparativo','Comparativo']];
  h = `<div class="coach-app-layout"><aside class="coach-sidebar" aria-label="Navegação do treinador"><div class="coach-sidebar-label">GESTÃO</div>${navCoachHTML}</aside><div class="coach-content coach-profile">
       <div class="coach-mobile-nav" aria-label="Navegação do treinador">${navMobileHTML}</div>${cloudStatusHTML('coach-mobile-sync')}
       <button class="x" data-c="back">← Todos os alunos</button>
       <div class="coach-profile-top"><div><span class="coach-eyebrow">ACOMPANHAMENTO INDIVIDUAL</span><h2>${esc(D.perfis[u].n)}</h2></div>${htmlGerenciarAluno(u)}</div>
       <div class="coach-nav-tabs" style="margin-bottom:16px">
         ${abas.map(([k,t]) => `<button class="coach-nav-tab ${profTab===k?'on':''}" onclick="setProfTab('${k}')">${t}</button>`).join('')}
       </div>`;

  if(profTab === 'resumo')          h += htmlPerfilResumo(u) + htmlPerfilHistorico(u);
  else if(profTab === 'treinos')    h += htmlPerfilTreinos(u, R);
  else if(profTab === 'avaliacoes') h += htmlPerfilAvaliacoes(u, anamList, cooperList);
  else if(profTab === 'chat')       h += htmlPerfilChat(u);
 }
 $('vt').innerHTML = h + '</div></div>';
 if(coachTab === 'treinos' && !edTpl && !open) atualizarTemplatesBusca();
 $('vt').querySelectorAll('[data-coach-tab]').forEach(btn => {
   btn.onclick = () => setCoachTab(btn.dataset.coachTab);
 });
 $('vt').querySelectorAll('[data-calendar-shift]').forEach(btn => btn.onclick = () => {
   perfilMesOffset += Number(btn.dataset.calendarShift) || 0;
   viewC();
 });
  $('vt').querySelectorAll('[data-toggle-anamnese]').forEach(b => {
    if(b.type === 'checkbox') b.onchange = () => toggleAnamneseAluno(b.dataset.toggleAnamnese,b.checked);
    else b.onclick = () => toggleAnamneseAluno(b.dataset.toggleAnamnese,b.dataset.toggleAnamneseValue === 'true');
  });
 $('vt').querySelectorAll('[data-toggle-cooper]').forEach(b => b.onchange = () => toggleCooperAluno(b.dataset.toggleCooper,b.checked));
 $('vt').querySelectorAll('[data-toggle-ranking]').forEach(b => b.onchange = () => toggleRankingAluno(b.dataset.toggleRanking,b.checked));
 $('vt').querySelectorAll('[data-valor-aluno]').forEach(b => b.onchange = () => atualizarValorAluno(b.dataset.valorAluno,b.value));
 $('vt').querySelectorAll('[data-toggle-pagamento]').forEach(b => b.onclick = () => togglePagamentoPin(b.dataset.togglePagamento,b.dataset.statusPagamento==='true'));
 $('vt').querySelectorAll('[data-cobrar-aluno]').forEach(b => b.onclick = () => abrirWhats(b.dataset.cobrarAluno,'cobrar'));
  $('vt').querySelectorAll('[data-c="approveProgression"]').forEach(b => b.onclick = () => aprovarProgressao(b.dataset.u, b.dataset.ex, Number(b.dataset.nova)));
}

async function toggleCheck(u, status){
 const anterior = D.checks[u];
 D.checks[u] = status;
 const salvo = await savePartial('checks', u, status);
 if(!salvo){ if(anterior === undefined) delete D.checks[u]; else D.checks[u] = anterior; }
 viewC();
}

async function togglePagamentoPin(u, status){
  const mesAtual = mesAt();
  if(!D.financeiro[u]) D.financeiro[u] = {};
  const anterior = D.financeiro[u][mesAtual];
  D.financeiro[u][mesAtual] = status;
  const salvo = await savePartial('financeiro', u, D.financeiro[u]);
  if(!salvo){ if(anterior === undefined) delete D.financeiro[u][mesAtual]; else D.financeiro[u][mesAtual] = anterior; }
  view();
}

async function atualizarValorAluno(u, novoValor){
  const val = parseFloat(novoValor);
  if(isNaN(val)) return;
  if(!D.perfis[u]) D.perfis[u] = {};
  const anterior = D.perfis[u].valor;
  D.perfis[u].valor = val;
  const salvo = await savePartial('perfis', u, D.perfis[u]);
  if(!salvo){ if(anterior === undefined) delete D.perfis[u].valor; else D.perfis[u].valor = anterior; view(); }
}

async function salvarTemplateEditado(){
  const nomeInput = $('tplNome').value.trim();
  if(!nomeInput){ alert('Digite um nome para o template.'); return; }
  edTpl.n = nomeInput;
  if(!await sincronizarLinks(edTpl.ex)){
    mostrarAviso('Não foi possível salvar os links dos exercícios. Verifique a conexão e tente novamente.');
    return;
  }
  const anterior = D.templates[edTpl.id];
  const atualizado = { ...anterior, n: edTpl.n, ex: edTpl.ex };
  if(!await savePartial('templates', edTpl.id, atualizado)){
    D.templates[edTpl.id] = anterior;
    mostrarAviso('O modelo não foi salvo. Verifique a conexão e tente novamente.');
    return;
  }
  D.templates[edTpl.id] = atualizado;
  edTpl = null;
  alert('Template atualizado com sucesso!');
  view();
}

['input','change'].forEach(ev => $('vt').addEventListener(ev, e => {
 const t = e.target, d = t.dataset, T = open ? ed : edTpl;
 if(!T) return;
 if(d.ed) T[d.ed] = t.value;
 else if(d.sf !== undefined) T.ex[d.ex].s[d.s][d.sf] = t.value;
 else if(d.f !== undefined && d.ex !== undefined) T.ex[d.ex][d.f] = t.value;
 if(T === ed && (d.ed || d.sf !== undefined || d.f !== undefined)){
   const status = $('vt').querySelector('[data-routine-status]');
   if(status) status.textContent = 'Alterações não salvas';
 }
}));

// Listener global para exclusão unitária de histórico
document.addEventListener('click', async e => {
  const bH = e.target.closest('[data-h]');
  if(bH){
    const hId = bH.dataset.h;
    const hIdx = bH.dataset.hIdx;
    if(confirm('Deseja apagar este registro específico do histórico?')){
      const targetUser = coachView ? open : me;
      if(targetUser && D.treinos[targetUser] && D.treinos[targetUser].h){
        if(hIdx !== undefined && hIdx !== ''){
          const idx = parseInt(hIdx, 10);
          if(!isNaN(idx) && idx >= 0 && idx < D.treinos[targetUser].h.length){
            D.treinos[targetUser].h.splice(idx, 1);
          }
        } else {
          D.treinos[targetUser].h = D.treinos[targetUser].h.filter(w => String(w.id) !== String(hId));
        }
        await savePartial('treinos', targetUser, D.treinos[targetUser]);
        view();
      }
    }
  }
});

/* ========================================================================
   RELATÓRIO PDF — versão minimalista (SVG inline, sem dependências extras)
   - Sem informações financeiras (pode ser enviado direto ao aluno)
   - Elemento NÃO fica fora da tela (left:-9999px causava PDF em branco)
   ======================================================================== */
const PDF_COR = { pri:'#FFD000', dark:'#111111', gris:'#D1D5DB', mid:'#6B7280', linha:'#E5E7EB', claro:'#F3F4F6' };

function pdfParseData(s){ const [y,m,d] = String(s||'').split('-').map(Number); return new Date(y, (m||1)-1, d||1); }

function pdfGrid(w, h, pl, pr, pt, pb, min, max, n=3, fmtY=v=>String(Math.round(v*10)/10).replace('.',',')){
  let g = '';
  for(let i=0;i<=n;i++){
    const y = pt + (h-pt-pb) * (i/n);
    const v = max - (max-min) * (i/n);
    g += `<line x1="${pl}" y1="${y}" x2="${w-pr}" y2="${y}" stroke="${PDF_COR.claro}" stroke-width="1"/>
          <text x="${pl-5}" y="${y+3}" font-size="8" fill="#9CA3AF" text-anchor="end" font-family="Arial">${fmtY(v)}</text>`;
  }
  return g;
}

function pdfBarChart(labels, vals, o={}){
  const w=o.w||330, h=o.h||140, pl=26, pr=4, pt=14, pb=20;
  const max = Math.max(1, ...vals) * 1.15;
  const bw = (w-pl-pr) / vals.length;
  let s = pdfGrid(w,h,pl,pr,pt,pb,0,max,3,v=>Math.round(v));
  vals.forEach((v,i)=>{
    const bh = (h-pt-pb) * (v/max), x = pl + i*bw + bw*0.25, y = h-pb-bh;
    const cor = (o.colors && o.colors[i]) || o.color || PDF_COR.gris;
    s += `<rect x="${x}" y="${y}" width="${bw*0.5}" height="${Math.max(bh,0)}" rx="1.5" fill="${cor}"/>
          <text x="${x+bw*0.25}" y="${y-3}" font-size="8.5" font-weight="700" fill="${PDF_COR.dark}" text-anchor="middle" font-family="Arial">${o.fmtV?o.fmtV(v):v}</text>
          <text x="${x+bw*0.25}" y="${h-pb+11}" font-size="8" fill="${PDF_COR.mid}" text-anchor="middle" font-family="Arial">${esc(labels[i])}</text>`;
  });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

function pdfLineChart(labels, series, o={}){
  const w=o.w||330, h=o.h||140, pl=30, pr=8, pt=14, pb=20;
  const all = series.flatMap(s=>s.vals).filter(v=>v!=null);
  let min = o.min!=null ? o.min : Math.min(...all), max = o.max!=null ? o.max : Math.max(...all);
  if(o.min==null || o.max==null){
    const span = (max-min) || Math.max(1, Math.abs(max)*0.1);
    if(o.min==null) min -= span*0.2;
    if(o.max==null) max += span*0.2;
  }
  const n = labels.length;
  const X = i => n===1 ? (pl+(w-pl-pr)/2) : pl + (w-pl-pr) * (i/(n-1));
  const Y = v => pt + (h-pt-pb) * (1 - (v-min)/(max-min));
  let s = pdfGrid(w,h,pl,pr,pt,pb,min,max,3,o.fmtY);
  const step = n>8 ? Math.ceil(n/8) : 1;
  labels.forEach((l,i)=>{ if(i%step===0 || i===n-1) s += `<text x="${X(i)}" y="${h-pb+11}" font-size="8" fill="${PDF_COR.mid}" text-anchor="middle" font-family="Arial">${esc(l)}</text>`; });
  series.forEach(se=>{
    const pts = se.vals.map((v,i)=> v==null ? null : [X(i), Y(v), v]).filter(Boolean);
    if(!pts.length) return;
    if(pts.length>1) s += `<polyline points="${pts.map(p=>p[0]+','+p[1]).join(' ')}" fill="none" stroke="${se.color}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`;
    pts.forEach((p,pi)=>{
      s += `<circle cx="${p[0]}" cy="${p[1]}" r="2.8" fill="#fff" stroke="${se.color}" stroke-width="1.8"/>`;
      if(series.length===1 && (pts.length<=8 || pi===pts.length-1 || pi===0)){
        s += `<text x="${p[0]}" y="${p[1]-7}" font-size="8" font-weight="700" fill="${PDF_COR.dark}" text-anchor="middle" font-family="Arial">${o.fmtV?o.fmtV(p[2]):fmt(p[2])}</text>`;
      }
    });
  });
  let legenda = '';
  if(series.length>1){
    legenda = `<div style="font-size:9px;color:${PDF_COR.mid};margin-top:2px">` +
      series.map(se=>`<span style="display:inline-block;width:14px;height:2px;background:${se.color};margin-right:4px;vertical-align:middle"></span>${esc(se.name)}`).join('&nbsp;&nbsp;&nbsp;&nbsp;') + `</div>`;
  }
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${s}</svg>${legenda}`;
}

function pdfHBars(items, o={}){
  const w=o.w||330, rowH=19, h=items.length*rowH+2, lw=92, pr=28;
  const max = Math.max(1, ...items.map(i=>i.v));
  let s = '';
  items.forEach((it,i)=>{
    const y = i*rowH+1, bw = (w-lw-pr) * (it.v/max);
    s += `<text x="0" y="${y+11}" font-size="9" fill="${PDF_COR.dark}" font-family="Arial">${esc(it.l.length>16 ? it.l.slice(0,15)+'…' : it.l)}</text>
          <rect x="${lw}" y="${y+4}" width="${w-lw-pr}" height="4" rx="2" fill="${PDF_COR.claro}"/>
          <rect x="${lw}" y="${y+4}" width="${Math.max(bw,3)}" height="4" rx="2" fill="${i===0 ? PDF_COR.pri : PDF_COR.dark}"/>
          <text x="${w-pr+6}" y="${y+11}" font-size="9" font-weight="700" fill="${PDF_COR.dark}" font-family="Arial">${it.v}</text>`;
  });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

function pdfGauge(pct, centro, sub){
  const S=116, r=46, c=2*Math.PI*r, off=c*(1-Math.min(100,pct)/100);
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="${S/2}" cy="${S/2}" r="${r}" fill="none" stroke="${PDF_COR.claro}" stroke-width="8"/>
    <circle cx="${S/2}" cy="${S/2}" r="${r}" fill="none" stroke="${PDF_COR.pri}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${S/2} ${S/2})"/>
    <text x="${S/2}" y="${S/2+6}" font-size="22" font-weight="800" fill="${PDF_COR.dark}" text-anchor="middle" font-family="Arial">${centro}</text>
    <text x="${S/2}" y="${S/2+19}" font-size="8" fill="${PDF_COR.mid}" text-anchor="middle" font-family="Arial">${sub}</text></svg>`;
}

function pdfDonut(segs){
  const S=116, r=46, c=2*Math.PI*r, tot = segs.reduce((t,s)=>t+s.v,0) || 1;
  let acc = 0, arcs = '';
  segs.forEach(sg=>{
    const len = c * (sg.v/tot);
    if(len > 0) arcs += `<circle cx="${S/2}" cy="${S/2}" r="${r}" fill="none" stroke="${sg.cor}" stroke-width="8" stroke-dasharray="${len} ${c-len}" stroke-dashoffset="${-acc}" transform="rotate(-90 ${S/2} ${S/2})"/>`;
    acc += len;
  });
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="${S/2}" cy="${S/2}" r="${r}" fill="none" stroke="${PDF_COR.claro}" stroke-width="8"/>${arcs}
    <text x="${S/2}" y="${S/2+6}" font-size="22" font-weight="800" fill="${PDF_COR.dark}" text-anchor="middle" font-family="Arial">${tot}</text>
    <text x="${S/2}" y="${S/2+19}" font-size="8" fill="${PDF_COR.mid}" text-anchor="middle" font-family="Arial">treinos</text></svg>`;
}

function pdfCard(titulo, sub, corpo){
  return `<div style="width:349px;box-sizing:border-box;border-top:1px solid ${PDF_COR.linha};padding-top:9px">
    <div style="font-size:10.5px;font-weight:700;color:${PDF_COR.dark}">${titulo}</div>
    <div style="font-size:9px;color:${PDF_COR.mid};margin:2px 0 8px;min-height:11px">${sub||''}</div>
    ${corpo}</div>`;
}

function pdfSecao(t){
  return `<div style="margin:22px 0 10px;display:flex;align-items:center;gap:8px">
    <div style="width:14px;height:3px;background:${PDF_COR.pri}"></div>
    <div style="font-size:9.5px;font-weight:700;color:${PDF_COR.dark};letter-spacing:.12em;text-transform:uppercase">${t}</div></div>`;
}

function gerarRelatorioPDF(id, btn){
  const perfil = D.perfis[id];
  const nomeAluno = perfil.n;
  const hList = [...hist(id)].sort((a,b)=> (b.d||'').localeCompare(a.d||''));
  const hAsc = [...hList].reverse();
  const totalTreinos = hList.length;
  const mesAtual = mesAt();
  const musc = hAsc.filter(w => w.tipo !== 'corrida');
  const corr = hAsc.filter(w => w.tipo === 'corrida');
  let totalVolumeKg = 0; musc.forEach(w => totalVolumeKg += volW(w));

  const ad = aderenciaAluno(id, mesAtual);
  const anamList = getAnamneseList(id);
  const anamAtual = anamList[0] || null;
  const anamInicial = anamList.length > 1 ? anamList[anamList.length - 1] : null;
  const cooperList = (D.cooper && D.cooper[id]) || [];
  const cooperAtual = cooperList[0] || null;
  const cooperInicial = cooperList.length > 1 ? cooperList[cooperList.length - 1] : null;
  const paces = calcularPacesCooper(id);

  const seg = new Date(); seg.setHours(0,0,0,0); seg.setDate(seg.getDate() - ((seg.getDay()+6)%7));
  const semLabels = [], semVals = [];
  for(let i=7;i>=0;i--){
    const ini = new Date(seg); ini.setDate(ini.getDate() - i*7);
    const fim = new Date(ini); fim.setDate(fim.getDate() + 7);
    semLabels.push(String(ini.getDate()).padStart(2,'0') + '/' + String(ini.getMonth()+1).padStart(2,'0'));
    semVals.push(hList.filter(w => { if(!w.d) return false; const dd = pdfParseData(w.d); return dd >= ini && dd < fim; }).length);
  }
  let sequencia = 0;
  for(let i = semVals.length-1; i>=0; i--){ if(semVals[i] > 0) sequencia++; else if(i === semVals.length-1) continue; else break; }
  const mediaSem = semVals.reduce((a,b)=>a+b,0) / semVals.length;

  const volSerie = musc.slice(-10).map(w => ({ l: dt(w.d), v: Math.round(volW(w)) }));
  let tendVol = null;
  if(musc.length >= 4){
    const vols = musc.map(w => volW(w));
    const k = Math.min(5, Math.floor(vols.length/2));
    const rec = vols.slice(-k).reduce((a,b)=>a+b,0)/k;
    const ant = vols.slice(-2*k, -k).reduce((a,b)=>a+b,0)/k;
    if(ant > 0) tendVol = Math.round((rec-ant)/ant*100);
  }
  const melhorVol = musc.length ? musc.reduce((m,w)=> volW(w) > volW(m) ? w : m, musc[0]) : null;

  const grp = {};
  musc.slice(-30).forEach(w => (w.ex||[]).forEach(x => {
    const g = String(x.m || ((typeof BANCO_EXER !== 'undefined' && BANCO_EXER.find(b => b.n === x.e)) || {}).m || '').trim(); if(!g) return;
    grp[g] = (grp[g]||0) + work(x.s||[]).length;
  }));
  const grpItens = Object.entries(grp).map(([l,v])=>({l,v})).sort((a,b)=>b.v-a.v).slice(0,7);

  const pseSerie = hAsc.filter(w => w.pse != null).slice(-10);
  const mediaPse = pseSerie.length ? pseSerie.reduce((t,w)=>t+Number(w.pse),0)/pseSerie.length : null;
  const readSerie = hAsc.filter(w => w.readiness).slice(-10);
  const anamAsc = [...anamList].reverse().filter(a => parseFloat(a.peso) > 0);
  const cooperAsc = [...cooperList].reverse().filter(c => c.dist > 0);

  const cards = [];
  if(totalTreinos){
    cards.push(pdfCard('Frequência semanal', `Últimas 8 semanas · média de ${fmt(mediaSem)} treinos por semana`,
      pdfBarChart(semLabels, semVals, {colors: semVals.map((v,i)=> i===semVals.length-1 ? PDF_COR.pri : PDF_COR.gris)})));

    cards.push(pdfCard('Aderência do mês', 'Meta baseada na frequência informada na anamnese',
      `<div style="display:flex;align-items:center;gap:16px">${pdfGauge(ad.pct, ad.pct+'%', 'da meta')}
        <div style="font-size:10px;color:${PDF_COR.mid};line-height:1.8">
          <div><b style="font-size:17px;color:${PDF_COR.dark}">${ad.treinosMes}</b> de ${ad.metaMes} treinos</div>
          <div>Sequência: <b style="color:${PDF_COR.dark}">${sequencia}</b> ${sequencia===1?'semana':'semanas'}</div>
        </div></div>`));

    if(volSerie.length){
      cards.push(pdfCard('Volume por treino (kg)', tendVol!==null ? `Tendência recente: <b style="color:${PDF_COR.dark}">${tendVol>=0?'▲ +':'▼ '}${tendVol}%</b>` : 'Últimos treinos de musculação',
        pdfLineChart(volSerie.map(v=>v.l), [{name:'Volume', color:PDF_COR.dark, vals: volSerie.map(v=>v.v)}], {min:0, fmtV:v=>fmt(v), fmtY:v=>Math.round(v)})));
    }

    cards.push(pdfCard('Tipos de treino', 'Todo o histórico',
      `<div style="display:flex;align-items:center;gap:16px">${pdfDonut([{v:musc.length,cor:PDF_COR.pri},{v:corr.length,cor:PDF_COR.dark}])}
        <div style="font-size:10px;line-height:2;color:${PDF_COR.mid}">
          <div><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${PDF_COR.pri};margin-right:6px"></span>Musculação <b style="color:${PDF_COR.dark}">${musc.length}</b></div>
          <div><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${PDF_COR.dark};margin-right:6px"></span>Corrida <b style="color:${PDF_COR.dark}">${corr.length}</b></div>
        </div></div>`));

    if(grpItens.length) cards.push(pdfCard('Séries por grupo muscular', 'Últimos 30 treinos de musculação', pdfHBars(grpItens)));

    if(pseSerie.length){
      cards.push(pdfCard('Esforço percebido (PSE)', `Média de ${fmt(mediaPse)}/10 · em amarelo, treinos muito intensos (8 ou mais)`,
        pdfBarChart(pseSerie.map(w=>dt(w.d)), pseSerie.map(w=>Number(w.pse)), {colors: pseSerie.map(w => w.pse>=8 ? PDF_COR.pri : PDF_COR.gris)})));
    }

    if(readSerie.length){
      cards.push(pdfCard('Disposição e sono', 'Escala de 1 a 5 antes de cada treino',
        pdfLineChart(readSerie.map(w=>dt(w.d)), [
          {name:'Disposição', color:PDF_COR.dark, vals: readSerie.map(w=>Number(w.readiness.disp)||null)},
          {name:'Sono', color:'#9CA3AF', vals: readSerie.map(w=>Number(w.readiness.sono)||null)}
        ], {min:1, max:5, fmtY:v=>Math.round(v)})));
    }
  }
  if(anamAsc.length >= 2){
    const dp = parseFloat(anamAsc[anamAsc.length-1].peso) - parseFloat(anamAsc[0].peso);
    cards.push(pdfCard('Evolução do peso (kg)', `Variação total: <b style="color:${PDF_COR.dark}">${dp>=0?'+':''}${fmt(dp)} kg</b>`,
      pdfLineChart(anamAsc.map(a=>dt(a.d)), [{name:'Peso', color:PDF_COR.dark, vals: anamAsc.map(a=>parseFloat(a.peso))}])));
  }
  if(cooperAsc.length >= 2){
    const c0 = cooperAsc[0], c1 = cooperAsc[cooperAsc.length-1];
    cards.push(pdfCard('Teste de Cooper (m)', `Evolução: <b style="color:${PDF_COR.dark}">${c1.dist-c0.dist>=0?'+':''}${c1.dist-c0.dist} m</b> · VO₂máx ${fmt(c0.vo2||0)} → ${fmt(c1.vo2||0)}`,
      pdfLineChart(cooperAsc.map(c=>dt(c.d)), [{name:'Distância', color:PDF_COR.dark, vals: cooperAsc.map(c=>c.dist)}], {fmtV:v=>Math.round(v), fmtY:v=>Math.round(v)})));
  }
  const habP = habDias(id,10), hAg = habP.filter(d=>d.agua>0), hSo = habP.filter(d=>d.sono>0), mAg = metaAgua(id);
  if(hAg.length >= 2) cards.push(pdfCard('Hidratação (L)', `Meta ${fmt(mAg)} L/dia · média ${fmt(hAg.reduce((t,d)=>t+d.agua,0)/hAg.length)} L · amarelo = meta batida`,
    pdfBarChart(hAg.map(d=>dt(d.iso)), hAg.map(d=>d.agua), {fmtV:v=>fmt(v), colors: hAg.map(d=>d.agua>=mAg?PDF_COR.pri:PDF_COR.gris)})));
  if(hSo.length >= 2) cards.push(pdfCard('Sono (horas)', `Ideal de 7 a 9 h · média ${fmt(hSo.reduce((t,d)=>t+d.sono,0)/hSo.length)} h`,
    pdfLineChart(hSo.map(d=>dt(d.iso)), [{name:'Sono', color:PDF_COR.dark, vals: hSo.map(d=>d.sono)}], {min:0, max:10, fmtY:v=>Math.round(v)})));
  let graficosHTML = '';
  for(let i=0;i<cards.length;i+=2){
    graficosHTML += `<div class="pdf-avoid" style="display:flex;gap:20px;margin-bottom:16px;align-items:flex-start">${cards[i]}${cards[i+1] || '<div style="width:349px"></div>'}</div>`;
  }

  const destaques = [];
  if(totalTreinos){
    if(sequencia >= 2) destaques.push(`<b>${sequencia} semanas seguidas</b> treinando. Ótima consistência.`);
    if(ad.pct >= 100) destaques.push(`Meta mensal de treinos <b>atingida</b> (${ad.treinosMes}/${ad.metaMes}).`);
    else if(ad.pct < 50) destaques.push(`Aderência do mês em <b>${ad.pct}%</b>. Vamos retomar a rotina.`);
    if(tendVol !== null) destaques.push(tendVol >= 0 ? `Volume de carga <b>subiu ${tendVol}%</b> nos treinos recentes.` : `Volume de carga <b>caiu ${Math.abs(tendVol)}%</b> nos treinos recentes.`);
    if(melhorVol) destaques.push(`Maior volume: <b>${fmt(volW(melhorVol))} kg</b> em "${esc(melhorVol.n)}" (${dtFull(melhorVol.d)}).`);
    if(mediaPse !== null && mediaPse >= 8.5) destaques.push(`PSE médio alto (<b>${fmt(mediaPse)}/10</b>). Atenção à recuperação.`);
  }
  const destaquesHTML = destaques.length ? `
    <div class="pdf-avoid" style="font-size:10.5px;line-height:1.9;color:#333">
      ${destaques.map(d=>`<div style="display:flex;gap:8px"><span style="color:${PDF_COR.pri};font-weight:800">—</span><span>${d}</span></div>`).join('')}</div>` : '';

  const linhaInfo = (rot, val) => `<div style="display:flex;padding:4px 0;border-bottom:1px solid ${PDF_COR.claro}"><div style="width:130px;color:${PDF_COR.mid}">${rot}</div><div style="flex:1;color:${PDF_COR.dark}">${val}</div></div>`;
  let anamneseHTML = '';
  if(anamAtual){
    const imc = calcImcInfo(anamAtual.alt, anamAtual.peso);
    anamneseHTML = `${pdfSecao('Avaliação')}
      <div class="pdf-avoid" style="font-size:10.5px">
        ${linhaInfo('Data', dtFull(anamAtual.d))}
        ${linhaInfo('Peso · Altura', `${anamAtual.peso} kg · ${anamAtual.alt} m`)}
        ${linhaInfo('IMC', imc.text)}
        ${linhaInfo('Objetivo', esc(anamAtual.obj || '-'))}
        ${linhaInfo('Frequência · Tempo', `${esc(anamAtual.dias || '-')} · ${esc(anamAtual.tempo || '-')}`)}
        ${linhaInfo('Dores / limitações', esc(anamAtual.dor || 'Nenhuma'))}
        ${anamInicial ? linhaInfo('Desde ' + dtFull(anamInicial.d), `${anamInicial.peso} kg → ${anamAtual.peso} kg`) : ''}
      </div>`;
  }
  let cooperHTML = '';
  if(cooperAtual){
    const zonas = paces ? ['Z1','Z2','Z3','Z4','Z5'].map(z =>
      `<div style="flex:1;border:1px solid ${PDF_COR.linha};border-radius:4px;padding:6px 4px;text-align:center"><div style="font-size:9px;font-weight:800;color:${PDF_COR.dark}">${z}</div><div style="font-size:9px;color:${PDF_COR.mid};margin-top:1px">${paces[z]}</div></div>`).join('') : '';
    cooperHTML = `${pdfSecao('Teste de Cooper')}
      <div class="pdf-avoid" style="font-size:10.5px">
        ${linhaInfo('Último teste', `${dtFull(cooperAtual.d)} · ${cooperAtual.dist} m · VO₂máx ${fmt(cooperAtual.vo2)}`)}
        ${cooperInicial ? linhaInfo('1º teste', `${dtFull(cooperInicial.d)} · ${cooperInicial.dist} m (${(cooperAtual.dist-cooperInicial.dist)>=0?'+':''}${cooperAtual.dist-cooperInicial.dist} m)`) : ''}
        ${zonas ? `<div style="display:flex;gap:6px;margin-top:10px">${zonas}</div>` : ''}
      </div>`;
  }

  const historicoHTML = hList.slice(0, 15).map(w => {
    const isRun = w.tipo === 'corrida';
    const r = w.readiness;
    const meta = [];
    if(r) meta.push(`Disposição ${r.disp||'-'}/5`, `Sono ${r.sono||'-'}/5`, `Dor: ${esc(r.dor || 'Nenhuma')}`);
    if(w.pse != null) meta.push(`PSE ${w.pse}/10`);
    const cm = (cms(id) || {})[w.id];
    const comentLine = cm ? `<div style="font-size:9.5px;color:${PDF_COR.mid};margin-top:4px;font-style:italic">Treinador: ${esc(cm)}</div>` : '';
    let body = '';
    if(isRun){
      body = (w.ex || []).map(x => `<div style="margin:2px 0">${esc(x.e)} · Zona ${esc(x.zona||'-')} · Alvo ${esc(x.dist||x.alvo||'-')} · Realizado <b>${esc(x.realizado||'Concluído')}</b></div>`).join('') || `<div style="color:${PDF_COR.mid}">Sem blocos registrados</div>`;
    } else {
      body = (w.ex || []).map(x => {
        const seriesTxt = (x.s || []).map((s, si) => {
          if(String(s.rf) === '0') return 'pulada';
          const reps = (s.rf !== undefined && s.rf !== '') ? s.rf : (s.r || 0);
          const rpe = (s.rpef !== undefined && s.rpef !== '') ? s.rpef : (s.rpe || '');
          const tipo = s.t && s.t !== 'N' ? ` [${s.t}]` : '';
          return `${fmt(s.kg||0)}kg × ${reps}${tipo}${rpe ? ' (RPE '+rpe+')' : ''}`;
        }).join('  ·  ');
        const nota = x.nota ? `<div style="font-size:9.5px;color:${PDF_COR.mid}">Nota: ${esc(x.nota)}</div>` : '';
        return `<div style="margin:4px 0"><b>${esc(x.e)}</b><div style="color:${PDF_COR.mid};font-size:9.5px">${seriesTxt || 'Sem séries'}</div>${nota}</div>`;
      }).join('') || `<div style="color:${PDF_COR.mid}">Sem exercícios registrados</div>`;
    }
    return `
      <div class="pdf-avoid" style="padding:9px 0;border-bottom:1px solid ${PDF_COR.linha};font-size:10.5px">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <div style="font-size:11px;font-weight:700">${esc(w.n)} <span style="font-weight:400;color:${PDF_COR.mid}">· ${isRun ? 'Corrida' : 'Musculação'}</span></div>
          <div style="font-size:9.5px;color:${PDF_COR.mid}">${dtFull(w.d)} · ${mmss(w.dur || 0)}${!isRun ? ' · ' + fmt(volW(w)) + ' kg' : ''}</div>
        </div>
        ${meta.length ? `<div style="font-size:9px;color:#9CA3AF;margin:2px 0 4px">${meta.join(' · ')}</div>` : ''}
        <div>${body}</div>
        ${comentLine}
      </div>`;
  }).join('');

  const kpi = (rot, val, sub, primeiro) => `
    <div style="flex:1;padding:2px 0 2px ${primeiro?0:14}px;${primeiro?'':`border-left:1px solid ${PDF_COR.linha};`}">
      <div style="font-size:8.5px;color:${PDF_COR.mid};text-transform:uppercase;letter-spacing:.08em">${rot}</div>
      <div style="font-size:22px;font-weight:800;margin-top:4px;color:${PDF_COR.dark}">${val}</div>
      <div style="font-size:8.5px;color:#9CA3AF;margin-top:1px">${sub||''}</div></div>`;

  const element = document.createElement('div');
  element.style.cssText = 'width:718px;box-sizing:border-box;background:#fff;color:#111;font-family:Arial,Helvetica,sans-serif;font-size:11px;';
  element.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:14px;border-bottom:1px solid ${PDF_COR.dark}">
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
          <div style="width:14px;height:3px;background:${PDF_COR.pri}"></div>
          <div style="font-size:9px;font-weight:700;letter-spacing:.16em;text-transform:uppercase">Reis Personal</div>
        </div>
        <div style="font-size:24px;font-weight:800;letter-spacing:-0.02em">${esc(nomeAluno)}</div>
        <div style="font-size:11px;color:${PDF_COR.mid};margin-top:3px">Relatório de desempenho</div>
      </div>
      <div style="text-align:right;font-size:9.5px;color:${PDF_COR.mid};line-height:1.6;padding-top:2px">
        <div>Gerado em ${new Date().toLocaleDateString('pt-BR')}</div>
        <div>Referência ${mesAtual.split('-').reverse().join('/')}</div>
      </div>
    </div>

    <div style="display:flex;margin:18px 0 18px">
      ${kpi('Treinos no mês', ad.treinosMes, 'meta ' + ad.metaMes, true)}
      ${kpi('Total histórico', totalTreinos, musc.length + ' musc. · ' + corr.length + ' corr.')}
      ${kpi('Volume total', fmt(totalVolumeKg/1000) + ' t', 'musculação')}
      ${kpi('Aderência', ad.pct + '%', 'no mês atual')}
    </div>

    ${destaquesHTML}

    ${totalTreinos ? pdfSecao('Evolução') : ''}
    ${graficosHTML}

    ${anamneseHTML}
    ${cooperHTML}

    ${pdfSecao('Últimos treinos (' + Math.min(15, totalTreinos) + ' de ' + totalTreinos + ')')}
    <div>${historicoHTML || `<p style="color:${PDF_COR.mid}">Nenhum treino registrado ainda.</p>`}</div>
  `;

  const textoOriginal = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = '⏳ Gerando...'; }
  const restaurar = () => { if(btn){ btn.disabled = false; btn.textContent = textoOriginal; } };

  html2pdf().set({
    margin: [10, 10, 14, 10],
    filename: 'Relatorio_' + slugify(nomeAluno) + '.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: (window.innerWidth < 700 ? 1.5 : 2), useCORS: true, logging: false, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'], avoid: '.pdf-avoid' }
  }).from(element).toPdf().get('pdf').then(pdf => {
    const n = pdf.internal.getNumberOfPages();
    for(let i=1;i<=n;i++){
      pdf.setPage(i);
      pdf.setFontSize(8); pdf.setTextColor(150);
      pdf.text('Reis Personal · ' + nomeAluno, 10, 289);
      pdf.text('Página ' + i + ' de ' + n, 200, 289, { align: 'right' });
    }
  }).save().then(restaurar).catch(err => {
    console.error('Erro ao gerar PDF', err);
    alert('Não foi possível gerar o PDF. Tente novamente.');
    restaurar();
  });
}

$('vt').addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c,id=b.dataset.id,i=b.dataset.i,u=open;
 const saveR = async r => {
  const anterior = D.rotinas[u];
  const atualizada = {rt: r};
  if(!await savePartial('rotinas', u, atualizada)){
    if(anterior === undefined) delete D.rotinas[u]; else D.rotinas[u] = anterior;
    mostrarAviso('A rotina não foi salva. Verifique a conexão e tente novamente.');
    return false;
  }
  D.rotinas[u] = atualizada;
  return true;
 };

 if(c==='gerarPDF'){
  gerarRelatorioPDF(id, b);
 }
 else if(c==='duplicarTreinos'){
  const alunoOrigemId = id;
  const rotinasOrigem = rts(alunoOrigemId);
  if(!rotinasOrigem.length){ alert('Este aluno não possui rotinas cadastradas para copiar.'); return; }

  const alunosIds = Object.keys(D.perfis||{}).filter(x => x !== alunoOrigemId);
  if(!alunosIds.length){ alert('Não há outros alunos cadastrados para receber os treinos.'); return; }

  abrirModalDuplicarTreino(alunoOrigemId, alunosIds, rotinasOrigem);
 }
 else if(c==='editarTemplate'){
  const tid = b.dataset.tid;
  const tpl = D.templates[tid];
  edTpl = {
    id: tid,
    n: tpl.n,
    ex: JSON.parse(JSON.stringify(tpl.ex))
  };
  view();
 }
 else if(c==='verCatalogoTemplate'){
  const tid = b.dataset.tid;
  templateExpandido = templateExpandido === tid ? '' : tid;
  atualizarTemplatesBusca();
 }
 else if(c==='salvarCatalogoTemplate'){
  await salvarTemplateCatalogo(b.dataset.tid);
  viewC();
 }
 else if(c==='aplicarCatalogoTemplate'){
  abrirModalAplicarTemplate(idTemplateCatalogo(b.dataset.tid));
 }
 else if(c==='salvarComoTemplate'){
  const lista = rts(u).filter(r => r.tipo !== 'corrida');
  if(!lista.length){ alert('Este aluno não tem rotinas de musculação para salvar como template.'); return; }
  const nomeT = prompt(lista.length > 1 ? 'Nome base dos templates (será criado um para cada rotina):' : 'Nome para o novo Modelo/Template:', 'Treino Padrão');
  if(nomeT && nomeT.trim()){
   let salvos = 0, falhas = 0;
   for(const [i, r] of lista.entries()){
    const tid = Date.now() + i;
    D.templates[tid] = { n: lista.length > 1 ? nomeT.trim() + ' – ' + r.n : nomeT.trim(), diaSemana: r.diaSemana || 'Segunda-feira', ex: JSON.parse(JSON.stringify(r.ex)) };
    if(await savePartial('templates', tid, D.templates[tid])) salvos++;
    else { delete D.templates[tid]; falhas++; }
   }
   alert(falhas ? `${salvos} template(s) salvo(s); ${falhas} não foram salvos. Verifique a conexão.` : salvos + ' template(s) salvo(s) com sucesso!');
   view();
  }
 }
 else if(c==='novoTemplate'){
  const nomeT = prompt('Nome do modelo de treino (ex: Hipertrofia A):');
  if(nomeT && nomeT.trim()){
   const tid = Date.now();
   D.templates[tid] = {
     n: nomeT.trim(),
     ex: [{ ...novoEx(), e: "Supino Reto com Barra", v: "https://www.youtube.com/watch?v=rT7DgCr-3pg" }]
   };
   await savePartial('templates', tid, D.templates[tid]);
   view();
  }
 }
 else if(c==='delTemplate'){
  const tid = b.dataset.tid;
  const copiaTemplate = D.templates[tid];
  if(!copiaTemplate) return;
  delete D.templates[tid];
  view();
  mostrarToastDesfazer('Modelo excluído.',
    async () => { D.templates[tid] = copiaTemplate; if(!await savePartial('templates',tid,copiaTemplate)){ delete D.templates[tid]; mostrarAviso('Não foi possível desfazer. Atualize e tente novamente.'); } view(); },
    () => {}
  );
  if(!await savePartialDelete('templates', tid)){
    D.templates[tid] = copiaTemplate;
    mostrarAviso('O modelo foi mantido porque não foi possível salvar a exclusão.');
    view();
  }
 }
 else if(c==='editarEmail'){
  if(!u || !D.perfis[u]) return;
  const atual = D.perfis[u].email || '';
  const resp = prompt('E-mail do aluno (ele entra no app digitando este e-mail). Deixe vazio para remover:', atual);
  if(resp === null) return;
  const novo = resp.trim().toLowerCase();
  if(novo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(novo)){ alert('E-mail inválido.'); return; }
  const duplicado = novo && Object.keys(D.perfis).some(k => k !== u && String(D.perfis[k].email || '').toLowerCase() === novo);
  if(duplicado){ alert('Esse e-mail já está em uso por outro aluno.'); return; }
  if(novo) D.perfis[u].email = novo; else delete D.perfis[u].email;
  const ok = await savePartial('perfis', u, D.perfis[u]);
  if(!ok) alert('Não foi possível salvar. Verifique a conexão e tente de novo.');
 }
 else if(c==='novoAluno'){
  const nome = prompt('Digite o nome do novo aluno:');
  if(nome && nome.trim()){
   const valorDigitado = prompt('Qual o valor da mensalidade deste aluno (R$)?', '150');
   if(valorDigitado === null) return;
   const valorMensal = valorDigitado.trim() === '' ? 150 : Number(valorDigitado.trim().replace(',', '.'));
   if(!Number.isFinite(valorMensal) || valorMensal < 0){ alert('Digite um valor válido igual ou maior que R$ 0,00.'); return; }
   const emailAluno = (prompt('E-mail do aluno (ele usará este e-mail para criar a conta):', '') || '').trim().toLowerCase();
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAluno)){ alert('Informe um e-mail válido para que o aluno possa criar a conta.'); return; }
   const slug = slugify(nome);
   const baseId = 'aluno_' + (slug || 'novo');
   let novoId = baseId;
   while(D.perfis[novoId]) novoId = baseId + '_' + Math.random().toString(36).slice(2,8);
   D.perfis[novoId] = {n: nome.trim(), valor: valorMensal, ...(emailAluno ? {email: emailAluno} : {})};
   D.anamneseHabilitada[novoId] = true;
   const salvo = await salvarNovoAluno(novoId);
   if(!salvo){
     delete D.perfis[novoId];
     delete D.anamneseHabilitada[novoId];
     mostrarAviso('Não foi possível cadastrar o aluno. Tente novamente.');
   }
   view();
  }
 }
 else if(c==='copiarLink'){
  const link = b.dataset.link;
  await copiarLinkComFeedback(b, link);
  return;
 }
 else if(c==='delAluno'){
  abrirModalConfirmarExclusaoAluno(id);
 }
 else if(c==='openRecentModel'){ abrirModalAplicarTemplate(b.dataset.tid); return; }
 else if(c==='filterPriority') coachPriorityFilter = id;
 else if(c==='readPriority'){ await limparAvisoCoach(id); return; }
 else if(c==='deferPriority'){
  const amanha = new Date();
  amanha.setDate(amanha.getDate() + 1);
  const key = priorityKey(id), data = hoje(amanha.getTime());
  coachPriorityDeferred.set(key, data);
  try { localStorage.setItem(key, data); } catch {}
  mostrarAviso('O alerta volta amanhã neste navegador.');
 }
 else if(['open','startFicha','modelForStudent'].includes(c)){
  if(planState){planSaveDraft();planState=null;}
  if(!D.perfis[id]) return;
  if(!open && coachTab === 'alunos') alunosScroll = window.scrollY;
  open = c === 'modelForStudent' ? null : id;
  ed = edTpl = null;
  alunoParaModelo = c === 'modelForStudent' ? id : null;
  coachTab = alunoParaModelo ? 'treinos' : 'alunos';
  profTab = b.dataset.profileTab || (c === 'startFicha' ? 'treinos' : 'resumo');
  profHistLim = 5;
  perfilMesOffset = 0;
  if(c === 'startFicha') ed = {rid:null, tipo:'musculacao', n:'', diaSemana:'Segunda-feira', ex:[novoEx()]};
  viewC();
  window.scrollTo(0,0);
  return;
 }
 else if(c==='back'){
  setCoachTab('alunos');
  $('buscaAlunosInput')?.focus({preventScroll:true});
  return;
 }
 else if(c==='setTipoEd'){
  const novoTipo = b.dataset.tipo;
  if(ed.tipo !== novoTipo){
    ed.tipo = novoTipo;
    ed.ex = [novoTipo === 'corrida' ? novoExRun('Aquecimento', '10 min', 'Z1') : novoEx()];
  }
 }
 else if(c==='newR'){ ed={rid:null, tipo:'musculacao', n:'', diaSemana:'Segunda-feira', ex:[novoEx()]}; profTab='treinos'; }
 else if(c==='newRRun'){ ed={rid:null, tipo:'corrida', n:'', diaSemana:'Segunda-feira', ex:[novoExRun('Aquecimento', '10 min', 'Z1')]}; profTab='treinos'; }
 else if(c==='editR'){
  const r=rts(u).find(x=>String(x.id)===id);
  if(!r) return;
  ed={...planClone(r),rid:r.id};
  profTab='treinos';
 }
 else if(c==='dupR'){ const o = rts(u).find(x => String(x.id) === id); if(o){ const cp = JSON.parse(JSON.stringify(o)); cp.id = Date.now() + Math.random(); cp.n = o.n + ' (cópia)'; if(await saveR([...rts(u), cp])) alert('Rotina duplicada. Edite a cópia para ajustar.'); } }
 else if(c==='delR'){
  const originalRotinas = rts(u);
  const novasRotinas = originalRotinas.filter(x=>String(x.id)!==id);
  if(novasRotinas.length===originalRotinas.length) return;
  D.rotinas[u] = {rt: novasRotinas};
  view();
  mostrarToastDesfazer('Ficha excluída.',
    async () => { D.rotinas[u] = {rt: originalRotinas}; if(!await saveR(originalRotinas)){ D.rotinas[u]={rt:novasRotinas}; mostrarAviso('Não foi possível desfazer. Atualize e tente novamente.'); } view(); },
    () => {}
  );
  if(!await saveR(novasRotinas)){
    D.rotinas[u] = {rt: originalRotinas};
    mostrarAviso('A ficha foi mantida porque não foi possível salvar a exclusão.');
    view();
  }
 }
 else if(c==='addE') (open ? ed : edTpl).ex.push(novoEx());
 else if(c==='ligar'){ const E = (open ? ed : edTpl).ex[b.dataset.ex]; E.liga = !E.liga; }
 else if(c==='addS') (open ? ed : edTpl).ex[b.dataset.ex].s.push(novaSerie());
 else if(c==='repeatSeries'){
  const series = ed?.ex[b.dataset.ex]?.s;
  if(!series || series.length < 2) return;
  const {kg, r, rpe} = series[0];
  series.slice(1).forEach(serie => Object.assign(serie, {kg, r, rpe}));
 }
 else if(c==='rmS') (open ? ed : edTpl).ex[b.dataset.ex].s.splice(b.dataset.si, 1);
 else if(c==='addERun') ed.ex.push(novoExRun());
 else if(c==='rmE') (open ? ed : edTpl).ex.splice(i,1);
 else if(c==='cancelR') ed=null;
 else if(c==='cancelTpl') edTpl=null;
 else if(c==='enviarCoach'){
  const inp=$('chatCoachInput'), t=(inp?.value||'').trim();
  if(!t||chatSending[u]) return;
  chatSending[u]=true; inp.disabled=true; b.disabled=true; definirStatusChat(u,'Enviando…');
  try{
    const {error}=await supabaseClient.rpc('reis_send_chat_message',{p_student_key:u,p_text:t});
    if(error){console.error('Erro ao enviar mensagem',error);definirStatusChat(u,'Não foi possível enviar. A mensagem continua no campo; tente novamente.');return;}
    inp.value='';
    definirStatusChat(u,'Mensagem enviada ao aluno.');
    const {data,error:refreshError}=await supabaseClient.rpc('reis_get_app_data');
    if(refreshError){console.error('Mensagem enviada, mas a conversa não atualizou',refreshError);definirStatusChat(u,'Mensagem enviada; não foi possível atualizar a conversa.');return;}
    D.mensagens=data?.mensagens||{}; D.avisosCoach=data?.avisosCoach||{};
    open=u; view();
  }catch(error){
    console.error('Não foi possível confirmar o envio da mensagem',error);
    definirStatusChat(u,'Não foi possível confirmar o envio. Confira a conversa antes de tentar novamente.');
  }finally{
    delete chatSending[u];
    const input=$('chatCoachInput'); if(input) input.disabled=false;
    const botao=$('vt').querySelector('[data-c="enviarCoach"]');
    if(botao) botao.disabled=false;
  }
 }
 else if(c==='saveR'){
  const status = $('vt').querySelector('[data-routine-status]');
  if(!ed.n.trim() || !ed.ex.some(x => x.e.trim())){
    if(status) status.textContent = 'Informe o nome da rotina e adicione pelo menos um exercício ou bloco.';
    return;
  }
  b.disabled = true;
  if(status) status.textContent = 'Salvando…';
  try {
  const dSemana = ed.diaSemana || 'Segunda-feira';
  if(ed.tipo === 'corrida'){
    const ex = ed.ex.filter(x=>x.e.trim()).map(x=>({
      e: x.e.trim(),
      dist: String(x.dist||'Livre').trim(),
      zona: x.zona || 'Z2'
    }));
    if(!ex.length) return;
    const r = {id:ed.rid||Date.now(), tipo:'corrida', n:ed.n.trim(), diaSemana:dSemana, ex};
    if(!await saveR(ed.rid?rts(u).map(x=>x.id===ed.rid?r:x):[...rts(u),r])) return;
  } else {
    if(!await sincronizarLinks(ed.ex)){
      mostrarAviso('Não foi possível salvar os links dos exercícios. Verifique a conexão e tente novamente.');
      return;
    }
    const ex=ed.ex.filter(x=>x.e.trim()).map(x=>({
      e: x.e.trim(),
      v: /^https?:\/\//i.test((x.v||'').trim())?(x.v||'').trim():'',
      ...(x.liga !== undefined ? {liga: !!x.liga} : {grupo: String(x.grupo||'').trim()}),
      descanso: descansoDe(x.descanso),
      s: x.s.map(s=>({
        kg: s.kg !== undefined && s.kg !== '' && !isNaN(parseFloat(String(s.kg).replace(',','.'))) ? parseFloat(String(s.kg).replace(',','.')) : 0,
        r: String(s.r||'').trim(),
        rpe: String(s.rpe||'').trim()
      }))
    }));
    if(!ex.length) return;
    const r={id:ed.rid||Date.now(), tipo:'musculacao', n:ed.n.trim(), diaSemana:dSemana, ex};
    if(!await saveR(ed.rid?rts(u).map(x=>x.id===ed.rid?r:x):[...rts(u),r])) return;
  }
  ed=null;
  mostrarAviso('Rotina salva.');
  } finally {
    b.disabled = false;
    if(status && ed) status.textContent = 'Alterações não salvas';
  }
 }
 else if(c==='cm'){
  const w=b.dataset.w;
  const cIdx = b.dataset.cIdx;
  const ta = document.getElementById(cIdx !== undefined ? ('c'+cIdx+'_'+w) : ('c'+w));
  const t = (ta ? ta.value : '').trim();
  const m={...cms(u)};
  if(t) m[w]=t; else delete m[w];
  D.coment[u]={c:m};
  await savePartial('coment', u, D.coment[u]);
  document.activeElement.blur();
 }
 view()});

/* ===== Instalar na tela inicial ===== */
let evInstalar = null;
const ehStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
function mostrarBtnInstalar(){ const b = $('btnInstalar'); if(b) b.hidden = !currentUser || ehStandalone(); }
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); evInstalar = e; mostrarBtnInstalar(); });
window.addEventListener('appinstalled', () => { const b = $('btnInstalar'); if(b) b.hidden = true; });
if(ehIOS) mostrarBtnInstalar();
$('btnInstalar').onclick = async () => {
  if(evInstalar){
    evInstalar.prompt();
    try{ await evInstalar.userChoice; }catch(e){}
    evInstalar = null; $('btnInstalar').hidden = true;
    return;
  }
  const passos = ehIOS
    ? 'Toque no botão <b>Compartilhar</b> (quadrado com seta) do Safari e escolha <b>“Adicionar à Tela de Início”</b>.'
    : 'Abra o menu <b>⋮</b> do navegador e toque em <b>“Instalar app”</b> ou <b>“Adicionar à tela inicial”</b>.';
  $('modalCheckin').innerHTML = `<div class="modal-box"><h3 style="color:var(--pri);margin-bottom:8px">📲 Instalar o app</h3><p class="mu" style="margin-bottom:16px;font-size:.9rem;line-height:1.6">${passos}<br><br>Depois é só abrir pelo ícone, como qualquer aplicativo.</p><button class="btn t" onclick="$('modalCheckin').hidden=true">Entendi</button></div>`;
  $('modalCheckin').hidden = false;
};

loadFromCloud();
