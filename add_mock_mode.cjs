const fs = require('fs');
const path = 'C:\\Users\\otavi\\Documents\\Repositorios\\App personal trainer\\app.js';
const c = fs.readFileSync(path, 'utf8');

const old = `async function carregarSessaoAtual(){
  const {data:{session},error:sessionError}=await supabaseClient.auth.getSession();
  if(sessionError) throw sessionError;
  if(!session){ currentUser=null; currentProfile=null; isLoaded=false; mostrarTelaLogin(); return false; }`;

const newStr = `async function carregarSessaoAtual(){
  // Mock mode for E2E tests - bypass Supabase auth when localStorage flag is set
  if(localStorage.getItem('reis_mock_coach') === 'true'){
    currentUser = { id: 'mock-coach-id', email: 'coach@test.com' };
    currentProfile = { app_key: 'mock-coach', email: 'coach@test.com', name: 'Treinador Teste', role: 'trainer', profile: { n: 'Treinador Teste', email: 'coach@test.com', valor: 0 } };
    emailAluno = 'coach@test.com';
    me = 'mock-coach';
    coachView = true;
    urlAluno = null;
    D.perfis = {
      'aluno1': { n: 'João Silva', email: 'joao@test.com', tel: '11999999999', valor: 150 },
      'aluno2': { n: 'Maria Santos', email: 'maria@test.com', tel: '11888888888', valor: 200 },
      'aluno3': { n: 'Pedro Oliveira', email: 'pedro@test.com', tel: '11777777777', valor: 180 }
    };
    D.rotinas = {};
    D.treinos = {};
    D.anamnese = {};
    D.cooper = {};
    D.cooperHabilitado = {};
    D.rankingHabilitado = { aluno1: true, aluno2: true };
    D.financeiro = { aluno1: { '2025-12': true }, aluno2: { '2025-12': true } };
    D.avisosCoach = {};
    D.mensagens = {};
    D.templates = {};
    D.biblioteca = {};
    D.habitos = {};
    D.corridas = {};
    D.checks = {};
    D.coment = {};
    D.cliente = {};
    D.grupos = {};
    D.convites = {};
    isLoaded = true;
    D_cloudSnapshot = JSON.parse(JSON.stringify(D));
    $('seg').style.display = '';
    montarBanco();
    view();
    mostrarBtnInstalar();
    if(supabaseClient?.realtime){
      initRealtime().catch(error=>console.error('[Realtime] Falha ao iniciar após autenticação',error));
    }
    return true;
  }

  const {data:{session},error:sessionError}=await supabaseClient.auth.getSession();
  if(sessionError) throw sessionError;
  if(!session){ currentUser=null; currentProfile=null; isLoaded=false; mostrarTelaLogin(); return false; }`;

const result = c.replace(old, newStr);
fs.writeFileSync(path, result);
console.log('Done:', result === c ? 'NO CHANGE' : 'CHANGED');