// Dados e convites totalmente fictícios. Este arquivo não acessa o Firebase.
const perfisDemo = {
  'demo-marina-8f4c2a91e76b': {
    nome: 'Marina Exemplo', iniciais: 'MA', cor: '', tipo: 'Musculação',
    treino: 'Treino A · Superior', detalhes: ['Supino com halteres · 3 × 10', 'Remada baixa · 3 × 12', 'Desenvolvimento · 3 × 10'],
    sessoes: '3 / 4', progresso: '75%', frequencia: '3 treinos no mês'
  },
  'demo-caio-2d91b7e54a63': {
    nome: 'Caio Exemplo', iniciais: 'CL', cor: 'blue', tipo: 'Corrida',
    treino: 'Corrida leve · Zona 2', detalhes: ['Aquecimento · 8 min', 'Corrida contínua · 25 min', 'Desaceleração · 5 min'],
    sessoes: '2 / 3', progresso: '67%', frequencia: '2 treinos no mês'
  }
};

const demoHome = document.getElementById('demoHome');
const demoStudent = document.getElementById('demoStudent');
const demoCoach = document.getElementById('demoCoach');
const demoInvalid = document.getElementById('demoInvalid');
const demoIdentity = document.getElementById('demoIdentity');
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function esconderTelas(){
  demoHome.hidden = true;
  demoStudent.hidden = true;
  demoCoach.hidden = true;
  demoInvalid.hidden = true;
}

function voltarAoInicio(){
  history.replaceState(null, '', location.pathname + location.search + '#');
  mostrarRotaDemo();
}

function mostrarRotaDemo(){
  esconderTelas();
  const fragmento = new URLSearchParams(location.hash.slice(1));
  const codigoAluno = fragmento.get('aluno');
  const codigoTreinador = fragmento.get('treinador');

  if(codigoAluno){
    const perfil = perfisDemo[codigoAluno];
    if(!perfil){ demoInvalid.hidden = false; demoIdentity.textContent = 'Convite inválido'; return; }
    demoStudent.innerHTML = `
      <div class="demo-profile-head"><span class="demo-avatar ${perfil.cor}" aria-hidden="true">${perfil.iniciais}</span><div><span class="demo-kicker">ÁREA DO ALUNO · DEMONSTRAÇÃO</span><h2>${escapeHtml(perfil.nome)}</h2><p>Perfil fictício · ${escapeHtml(perfil.tipo)}</p></div></div>
      <p>Este convite abriu somente os dados de demonstração associados a este perfil.</p>
      <div class="demo-stat-grid"><div class="demo-stat"><b>${perfil.sessoes}</b><span>Sessões concluídas</span></div><div class="demo-stat"><b>${perfil.progresso}</b><span>Meta do mês</span></div><div class="demo-stat"><b>${perfil.frequencia.split(' ')[0]}</b><span>Treinos no mês</span></div></div>
      <article class="demo-workout"><h3>${escapeHtml(perfil.treino)}</h3><ul>${perfil.detalhes.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></article>
      <div class="demo-access-note">Teste: o convite do Caio abre outro perfil. Este protótipo ilustra o comportamento esperado, mas não é uma barreira de segurança — os dados de teste estão no código-fonte.</div>
      <a class="btn g" href="#" data-demo-home>Voltar à demonstração</a>`;
    demoStudent.hidden = false;
    demoIdentity.textContent = `Prévia do aluno · ${perfil.nome}`;
    return;
  }

  if(codigoTreinador){
    if(codigoTreinador !== 'demo-painel-4c1a'){ demoInvalid.hidden = false; demoIdentity.textContent = 'Convite inválido'; return; }
    demoCoach.innerHTML = `
      <span class="demo-kicker">PAINEL DO TREINADOR · DEMONSTRAÇÃO</span><h2>Perfis fictícios</h2>
      <p>Esta visão de demonstração lista os dois perfis de exemplo. O app real precisará proteger o painel do treinador separadamente.</p>
      <div class="demo-coach-list">${Object.entries(perfisDemo).map(([codigo, perfil]) => `<a class="demo-coach-row" href="#aluno=${codigo}" data-demo-link><span class="demo-avatar ${perfil.cor}">${perfil.iniciais}</span><span><b>${escapeHtml(perfil.nome)}</b><small>${escapeHtml(perfil.tipo)} · abrir prévia</small></span></a>`).join('')}</div>
      <div class="demo-access-note">O convite do treinador também é fictício e aparece neste arquivo. Não use esse modelo para proteger dados reais.</div>
      <a class="btn g" href="#" data-demo-home>Voltar à demonstração</a>`;
    demoCoach.hidden = false;
    demoIdentity.textContent = 'Prévia do treinador';
    return;
  }

  demoHome.hidden = false;
  demoIdentity.textContent = 'Fluxo de acesso por convite';
}

document.addEventListener('click', event => {
  const homeButton = event.target.closest('[data-demo-home]');
  if(homeButton){ event.preventDefault(); voltarAoInicio(); }
});
window.addEventListener('hashchange', mostrarRotaDemo);
mostrarRotaDemo();
