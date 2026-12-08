/**
 * Coach View Renderers
 * Migrado de app.js - Funções de renderização da visão do treinador
 */

import { store, actions } from '../../store/index.js';
import { esc, fmt, norm } from '../../utils/format.js';
import { hoje, mesAt, mesAnterior } from '../../utils/date.js';
import { serieFeita, work, repsDe } from '../../utils/exercise.js';
import { DIAS_SEMANA } from '../../config.js';
import { rts, cms, hist, aderenciaAluno, pontuacaoMesRank, calcularRankingMes } from '../../store/index.js';
import { mostrarAviso } from '../../ui/modals.js';
import { montarFichaHTML, abrirBuscaExercicios } from '../../utils/app-helpers.js';
import { planLibraryHTML, renderCoachProgressionPanel, filtrarAlunosGrid, filtrarAlunosGridPorStatus } from '../../features/student/renderers.js';
import { renderStudentProfile } from './student-profile.js';

// ============================================
// Coach Dashboard & Views
// ============================================

export function renderCoachView() {
  const coachTab = store.get('coachTab');
  const open = store.get('open');

  if (coachTab === 'treinos') {
    $('#vt').innerHTML = planLibraryHTML();
    setupPlannerListeners();
  } else if (coachTab === 'inicio') {
    $('#vt').innerHTML = renderDashboard();
  } else if (coachTab === 'alunos') {
    $('#vt').innerHTML = renderStudentsList();
  } else if (coachTab === 'financeiro') {
    $('#vt').innerHTML = renderFinanceiro();
  } else if (coachTab === 'ranking') {
    $('#vt').innerHTML = renderRankingCoach();
  } else if (coachTab === 'dados') {
    $('#vt').innerHTML = renderDados();
  }

  if (open && store.get('perfis')[open]) {
    renderStudentProfile(open);
  }

  setupCoachListeners();
}

// ============================================
// Dashboard (Inicio)
// ============================================
function renderDashboard() {
  const ids = Object.keys(store.get('perfis') || {});
  const mesAtual = mesAt();
  const hojeStr = store.get('hoje') || hoje();
  
  let totalAlunos = ids.length;
  let pendenciasCount = 0;
  let somaAderencia = 0;
  let receitaEsperadaTotal = 0;
  let receitaRecebidaTotal = 0;

  ids.forEach(u => {
    somaAderencia += aderenciaAluno(u, mesAtual).pct;
    const valorMensal = parseFloat(store.get('perfis')[u]?.valor) || 0;
    receitaEsperadaTotal += valorMensal;
    if (pagou(u, mesAtual)) receitaRecebidaTotal += valorMensal;
    else pendenciasCount++;
  });

  const mediaAderencia = totalAlunos > 0 ? Math.round(somaAderencia / totalAlunos) : 0;
  const treinouHoje = ids.filter(u => { const x = hist(u)[0]; return x && x.d === hojeStr; }).length;
  const prioridades = ids.flatMap(u => pendenciasAluno(u, hojeStr));

  return `
    <div class="coach-page-heading coach-dashboard-heading">
      <div><span class="coach-eyebrow">PAINEL DO TREINADOR · ${dtFull(hojeStr)}</span><h1>Visão do dia</h1><p>Veja quem precisa de atenção e acompanhe a rotina da equipe.</p></div>
      <button class="btn t coach-add-student" data-c="novoAluno">＋ Adicionar aluno</button>
    </div>
    <section class="coach-priority-panel">
      <div class="coach-panel-heading"><div><span class="coach-section-kicker">ACOMPANHAMENTO</span><h2>Precisa de atenção</h2><p>Mensagens, frequência e avaliações pendentes</p></div><button class="btn s g" onclick="setCoachTab('alunos')">Ver todos</button></div>
      <div class="coach-priority-filters" role="group" aria-label="Filtrar pendências">${['todos','mensagem','semFicha','inativo','avaliacao'].map(([tipo,nome])=>`<button class="btn s g" data-c="filterPriority" data-id="${tipo}" aria-pressed="${store.get('coachPriorityFilter')===tipo}">${nome}</button>`).join('')}</div>
      ${prioridades.map(item => `<div class="coach-priority-row">
        <span class="coach-priority-icon ${item.tipo}" aria-hidden="true">${item.tipo==='mensagem'?'<svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-4-.98L3 21l1.98-5.5A8.4 8.4 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3h.5a8.48 8.48 0 0 1 8 8v.5Z"/></svg>':item.tipo==='avaliacao'?'<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>'}</span>
        <span class="coach-priority-main"><b>${esc(store.get('perfis')[item.u].n)}</b><small>${esc(item.texto)}</small></span>
        <span class="coach-priority-kind">${item.detalhe}</span>
        ${item.tipo==='inativo'?`<button class="btn s g coach-contact" aria-label="Chamar ${esc(store.get('perfis')[item.u].n)} pelo WhatsApp" onclick="abrirWhats('${esc(item.u)}','sumiu')">Chamar</button>`:''}
        <div class="coach-priority-actions">${item.tipo === 'semFicha' ? montarFichaHTML(item.u) : ''}
        ${item.tipo==='avaliacao'?`<button class="btn s t coach-contact" data-toggle-anamnese="${esc(item.u)}" data-toggle-anamnese-value="true">Liberar avaliação</button>`:''}
        ${item.tipo === 'inativo' ? `<button class="btn s g" data-c="deferPriority" data-id="${esc(item.u)}">Lembrar amanhã</button>` : ''}
        ${item.tipo === 'mensagem' ? `<button class="btn s g" data-c="readPriority" data-id="${esc(item.u)}">Marcar lida</button>` : ''}
        <button class="btn s g coach-open" aria-label="Abrir cadastro de ${esc(store.get('perfis')[item.u].n)}" data-c="open" data-id="${esc(item.u)}" data-profile-tab="${item.aba}">Abrir</button>
        </div>
      </div>`).join('') || '<div class="coach-empty"><b>Nenhuma pendência neste filtro</b></div>'}
      </section>
    <div class="dashboard-kpi-grid">
      <div class="kpi-card"><span class="mu">Alunos ativos</span><b>${totalAlunos}</b></div>
      <div class="kpi-card"><span class="mu">Treinaram hoje</span><b style="color:var(--pri)">${treinouHoje}</b></div>
      <div class="kpi-card"><span class="mu">Adesão média</span><b style="color:var(--ok)">${mediaAderencia}%</b></div>
      <div class="kpi-card"><span class="mu">Para acompanhar</span><b>${new Set(prioridades.map(item => item.u)).size}</b></div>
    </div>
    ${renderCoachProgressionPanel()}
    ${renderStudentsGridPanel()}
  `;
}

function renderStudentsGridPanel() {
  const ids = Object.keys(store.get('perfis') || {});
  const mesAtual = mesAt();
  const hojeStr = store.get('hoje') || hoje();
  
  const alunosGrid = ids.map(u => {
    const p = store.get('perfis')[u];
    const ad = aderenciaAluno(u, mesAtual);
    const ult = hist(u)[0];
    const fezHoje = ult && ult.d === hojeStr;
    const totalRotinas = rts(u).length;
    const anam = getAnamneseList(u)[0];
    const sessoesSemanais = anam && parseInt(anam.dias) ? parseInt(anam.dias) : 3;
    const aviso = store.get('avisosCoach') && store.get('avisosCoach')[u];
    const rank = store.get('rankingHabilitado') && store.get('rankingHabilitado')[u] ? pontuacaoMesRank(u, mesAtual) : null;
    const diasDesdeUlt = ult ? Math.floor((Date.parse(hojeStr) - Date.parse(ult.d)) / 864e5) : null;

    let statusBadge = '', statusClass = '';
    if(aviso) { statusBadge = '💬 Nova msg'; statusClass = 'pri'; }
    else if(fezHoje) { statusBadge = '✅ Treinou hoje'; statusClass = 'ok'; }
    else if(!totalRotinas) { statusBadge = '⚠️ Sem ficha'; statusClass = 'warn'; }
    else if(diasDesdeUlt === null || diasDesdeUlt >= 7) { statusBadge = '😴 Inativo'; statusClass = 'warn'; }
    else { statusBadge = '🟢 Em dia'; statusClass = 'ok'; }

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
            </div>
            <small class="mu">${ult ? `Último: ${esc(dt(ult.d))} · ${esc(ult.n)}` : 'Sem treino registrado'}</small>
          </div>
        </div>
        <div class="coach-student-card-stats">
          <div class="stat"><b style="color:${ad.pct >= 80 ? 'var(--ok)' : ad.pct >= 50 ? 'var(--wn-tx)' : 'var(--danger)'}">${ad.pct}%</b><span class="mu">Aderência</span><small class="mu">${ad.treinosMes}/${ad.metaMes} treinos</small></div>
          <div class="stat"><b>${totalRotinas}</b><span class="mu">Fichas</span><small class="mu">${totalRotinas < sessoesSemanais ? `Faltam ${sessoesSemanais - totalRotinas}` : 'Adequado'}</small></div>
          ${rank ? `<div class="stat"><b style="color:var(--pri)">${rank.score}</b><span class="mu">Ranking</span><small class="mu">${rank.adesaoPct}% adesão · ${rank.progressaoPct}% carga</small></div>` : `<div class="stat"><span class="mu">Ranking desativado</span></div>`}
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

  return `
    <section class="coach-students-grid-panel">
      <div class="coach-panel-heading">
        <div><span class="coach-section-kicker">EQUIPE</span><h2>Meus Alunos · ${mesAtual.replace('-','/')}</h2><p>Aderência, fichas e ranking num relance.</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input class="t" id="coachStudentsSearch" type="search" placeholder="Filtrar por nome..." style="width:auto;min-width:180px;flex:1" oninput="filtrarAlunosGrid(this.value)">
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
  `;
}

// ============================================
// Students List (Alunos tab)
// ============================================
function renderStudentsList() {
  const totalAlunos = Object.keys(store.get('perfis') || {}).length;
  const alunosAtencao = new Set(pendenciasAluno(store.get('me'), store.get('hoje') || hoje()).map(item => item.u)).size;
  
  return `
    <div class="coach-page-heading coach-students-heading">
      <div><span class="coach-eyebrow">ACOMPANHAMENTO</span><h1>Alunos</h1><p>${totalAlunos} aluno${totalAlunos===1?'':'s'} na sua equipe · ${alunosAtencao} precisam de atenção</p></div>
      <button class="btn t coach-add-student" data-c="novoAluno">＋ Adicionar aluno</button>
    </div>
    <div class="coach-student-filters">
      <input class="t" id="buscaAlunosInput" aria-label="Buscar aluno por nome" autocomplete="off" placeholder="🔍 Pesquisar aluno por nome..." value="${esc(store.get('filtroAlunosBusca') || '')}" oninput="store.set('filtroAlunosBusca', this.value); atualizarListaAlunos()">
      <div class="coach-student-filter-chips">
        ${[['todos','Todos'],['atencao','Precisam de atenção'],['semFicha','Sem ficha']].map(([k, t]) => `<button class="muscle-chip ${store.get('filtroAlunosStatus')===k?'on':''}" onclick="store.set('filtroAlunosStatus','${k}'); viewC()">${t}</button>`).join('')}
      </div>
    </div>
    <div class="coach-student-list" id="listaAlunos">${htmlListaAlunos()}</div>
  `;
}

function htmlListaAlunos() {
  const busca = norm(store.get('filtroAlunosBusca') || ''), hojeStr = store.get('hoje') || hoje();
  const lista = Object.keys(store.get('perfis') || {}).filter(u => norm(store.get('perfis')[u].n).includes(busca))
    .map(u => ({u, pendencia: pendenciasAluno(u, hojeStr)[0]}))
    .filter(({u, pendencia}) => store.get('filtroAlunosStatus') === 'atencao' ? Boolean(pendencia) :
      store.get('filtroAlunosStatus') === 'semFicha' ? !rts(u).length : true)
    .sort((a,b) => Number(Boolean(b.pendencia)) - Number(Boolean(a.pendencia)) ||
      store.get('perfis')[a.u].n.localeCompare(store.get('perfis')[b.u].n,'pt-BR'));
  
  return lista.map(({u,pendencia}) => {
    const nome = store.get('perfis')[u].n, ultima = hist(u)[0]?.d;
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

function atualizarListaAlunos() {
  $('#listaAlunos').innerHTML = htmlListaAlunos();
}

// ============================================
// Financeiro
// ============================================
function renderFinanceiro() {
  const ids = Object.keys(store.get('perfis') || {});
  const mesAtual = mesAt();
  let receitaEsperadaTotal = 0, receitaRecebidaTotal = 0, pendenciasCount = 0;
  ids.forEach(u => {
    const valorMensal = parseFloat(store.get('perfis')[u]?.valor) || 0;
    receitaEsperadaTotal += valorMensal;
    if (pagou(u, mesAtual)) receitaRecebidaTotal += valorMensal;
    else pendenciasCount++;
  });
  
  return `
    <div class="coach-page-heading"><div><span class="coach-eyebrow">GESTÃO</span><h1>Financeiro</h1><p>Pagamentos e valores da equipe em ${esc(mesAtual)}.</p></div></div>
    <div class="coach-finance-summary">
      <article><span>Recebido</span><b>R$ ${fmt(receitaRecebidaTotal)}</b><small>neste mês</small></article>
      <article><span>Previsto</span><b>R$ ${fmt(receitaEsperadaTotal)}</b><small>valor mensal cadastrado</small></article>
      <article class="${pendenciasCount?'has-pending':''}"><span>Pendentes</span><b>${pendenciasCount}</b><small>alunos para acompanhar</small></article>
    </div>
    ${ids.length ? `<div class="card coach-finance-table-wrap" style="overflow-x:auto">
      <button class="btn s t" style="width:auto;margin-bottom:10px" onclick="pagarSelecionados()">✓ Confirmar pagamento dos selecionados</button>
      <table class="coach-finance-table" style="font-size:0.85rem">
        <tr><th><input type="checkbox" title="Selecionar todos os pendentes" onclick="document.querySelectorAll('.chkPg').forEach(c => c.checked = this.checked)"></th><th>Aluno</th><th>Valor Mensal</th><th>Status</th><th>Ação</th></tr>
        ${ids.map(u => {
          const pago = pagou(u, mesAtual);
          const val = store.get('perfis')[u]?.valor || 0;
          return `<tr>
            <td>${pago ? '' : `<input type="checkbox" class="chkPg" data-u="${esc(u)}">`}</td>
            <td><b>${esc(store.get('perfis')[u].n)}</b></td>
            <td><input type="number" style="max-width:90px; text-align:center" value="${val}" data-valor-aluno="${esc(u)}" placeholder="R$"></td>
            <td><span class="bd ${pago ? 'ok' : 'warn'}">${pago ? '✓ Pago' : '⚠️ Pendente'}</span></td>
            <td><button class="btn s ${pago ? 'g' : 't'}" style="padding:4px 10px; font-size:0.75rem" data-toggle-pagamento="${esc(u)}" data-status-pagamento="${!pago}">${pago ? 'Marcar Pendente' : 'Confirmar'}</button>${pago ? '' : ` <button class="btn s g" style="padding:4px 10px; font-size:0.75rem" data-cobrar-aluno="${esc(u)}">💬 Cobrar</button>`}</td>
          </tr>`;
        }).join('')}
      </table></div>` : ''}
  `;
}

// ============================================
// Ranking Coach
// ============================================
function renderRankingCoach() {
  const ids = Object.keys(store.get('perfis') || {});
  const mes = mesAt();
  const geral = calcularRankingMes(mes);
  const liberar = ids.map(u => `<label style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--ln);cursor:pointer">
      <input type="checkbox" ${store.get('rankingHabilitado') && store.get('rankingHabilitado')[u] ? 'checked' : ''} data-toggle-ranking="${esc(u)}" style="width:20px;height:20px;accent-color:var(--pri)">
      <b>${esc(store.get('perfis')[u].n)}</b></label>`).join('') || '<p class="mu">Nenhum aluno cadastrado.</p>';
  
  const rk = geral.length
    ? geral.map(r => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--ln)">
        <span>${r.posicao}º <b>${esc(store.get('perfis')[r.u].n)}</b></span>
        <span class="mu">${r.score} pts · adesão ${r.adesaoPct}% · carga +${r.progressaoPct}%</span></div>`).join('')
    : '<p class="mu">Nenhum aluno com ranking liberado.</p>';
  
  const grps = Object.values(store.get('grupos') || {}).map(g => {
    const rg = calcularRankingGrupo(g.id, mes);
    return `<div class="card">
      <h3>${esc(g.nome)}</h3>
      <div class="mu">${(g.membros || []).length} alunos · criado por ${esc((store.get('perfis')[g.criador] || {}).n || '—')}</div>
      ${rg.map(r => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--ln)">
        <span>${r.posicao}º <b>${esc((store.get('perfis')[r.u] || {}).n || '—')}</b></span>
        <span class="mu">${r.score} pts</span></div>`).join('')}
    </div>`;
  }).join('') || '<p class="mu">Nenhum grupo criado ainda.</p>';

  return `<div class="coach-page-heading"><div><span class="coach-eyebrow">ENGAJAMENTO · ${esc(mes)}</span><h1>Ranking</h1><p>Gerencie a participação e acompanhe os grupos dos alunos.</p></div></div>
    <div class="coach-ranking-grid">
      <section class="coach-ranking-panel"><h2>Liberar participação</h2><p class="mu">Escolha quem pode aparecer no ranking.</p><div class="coach-ranking-permissions">${liberar}</div></section>
      <section class="coach-ranking-panel"><h2>Classificação geral</h2><p class="mu">Pontuação do mês por aluno.</p><div class="coach-ranking-list">${rk}</div></section>
      <section class="coach-ranking-panel coach-ranking-groups"><h2>Grupos</h2><p class="mu">Disputas criadas pelos alunos.</p><div class="coach-ranking-group-list">${grps}</div></section>
    </div>`;
}

// ============================================
// Dados
// ============================================
function renderDados() {
  const ultBk = localStorage.getItem('reis_ultimo_backup') || '';
  return `<section class="coach-rail-panel coach-tools-panel"><h3>Dados e segurança</h3>
    <p class="coach-tools-note">O backup guarda fichas, históricos e dados pessoais dos alunos. Mantenha o arquivo em local privado.</p>
    ${!ultBk || Math.floor((Date.parse(hoje()) - Date.parse(ultBk)) / 864e5) >= 7 ? `<div role="status" class="coach-backup-reminder"><b>${ultBk ? 'Seu backup está desatualizado.' : 'Ainda não há backup neste navegador.'}</b><span>${ultBk ? 'Faça uma nova cópia para proteger os dados.' : 'Baixe uma cópia para poder recuperar os dados do app.'}</span></div>` : ''}
    <button aria-label="Baixar backup completo dos dados dos alunos" onclick="baixarBackup()">💾 <span>Baixar backup</span><b>›</b></button>
    <button aria-label="Restaurar backup completo; substituirá os dados atuais" onclick="document.getElementById('arqBackup').click()">♻️ <span>Restaurar backup</span><b>›</b></button>
    <button onclick="exportarDadosCSV()">📥 <span>Exportar planilha</span><b>›</b></button>
    <button onclick="abrirModalTrocarSenhaCoach()">🔑 <span>Trocar senha do painel</span><b>›</b></button>
    <input type="file" id="arqBackup" accept=".json,application/json" hidden onchange="restaurarBackup(this)">
    <small>${ultBk ? 'Último backup: '+dtFull(ultBk) : 'Ainda não há backup neste aparelho.'}</small>
  </section>`;
}

// ============================================
// Helpers (re-export from store or define locally)
// ============================================
function pagou(u, m) { return Boolean(store.get('financeiro')[u] && store.get('financeiro')[u][m]); }
function dt(d) { return d ? d.split('-').reverse().slice(0,2).join('/') : '--/--'; }
function dtFull(d) { return d ? d.split('-').reverse().join('/') : 'Data não registrada'; }
function getAnamneseList(u) { const raw = store.get('anamnese')[u]; if(!raw) return []; if(Array.isArray(raw)) return raw; const dataIso = raw.d || hoje(raw.data); return [{ ...raw, d: dataIso }]; }
function pendenciasAluno(u, hojeStr) { const diasDesde = data => data ? Math.floor((Date.parse(hojeStr) - Date.parse(data)) / 864e5) : null; const aviso = store.get('avisosCoach')?.[u]; const dias = diasDesde(hist(u)[0]?.d); const avaliacao = diasDesde(getAnamneseList(u)[0]?.d); const itens = []; if(aviso) itens.push({u, tipo:'mensagem', texto:String(aviso.texto).slice(0,90), detalhe:'Mensagem nova', aba:'chat'}); if(!rts(u).length) itens.push({u, tipo:'semFicha', texto:'Sem ficha de treino', detalhe:'Prescrição', aba:'treinos'}); else if((dias === null || dias >= 7) && priorityDeferredUntil(u) <= hojeStr) itens.push({u, tipo:'inativo', texto:dias === null ? 'Ainda não treinou' : 'Sem treinar há '+dias+' dias', detalhe:'Frequência', aba:'resumo'}); if(!store.get('anamneseHabilitada')?.[u] && (avaliacao === null || avaliacao >= 60)) itens.push({u, tipo:'avaliacao', texto:avaliacao === null ? 'Sem avaliação registrada' : 'Última avaliação há '+avaliacao+' dias', detalhe:'Avaliação', aba:'avaliacoes'}); return itens; }
const coachPriorityDeferred = new Map();
const priorityKey = u => 'reis:acompanhamento:' + store.get('currentUser')?.id + ':' + u;
function priorityDeferredUntil(u) { try { return localStorage.getItem(priorityKey(u)) || coachPriorityDeferred.get(priorityKey(u)) || ''; } catch { return coachPriorityDeferred.get(priorityKey(u)) || ''; } }
function rts(u) { const all = (store.get('rotinas')[u]?.rt) || []; return store.get('coachView') ? all : all.filter(r => planAvailableRoutine(r, hoje())).map(r => planResolveRoutine(r, hoje())); }
function cms(u) { return (store.get('coment')[u]?.c) || {}; }
function hist(u) { return (store.get('treinos')[u]?.h) || []; }
function planAvailableRoutine(r,date) { if(r.inicio && date < r.inicio || r.fim && date > r.fim) return false; return true; }
function planResolveRoutine(r,date) { if(!r.semanas?.length) return r; const days = r.inicio ? Math.floor((Date.parse(date+'T12:00:00Z') - Date.parse(r.inicio+'T12:00:00Z')) / 86400000) : 0; const wi = Math.max(0, Math.min(r.semanas.length - 1, Math.floor(days / 7))); return {...r, semanaAtual: wi + 1, ex: r.semanas[wi].ex}; }
function pagou(u, m) { return Boolean(store.get('financeiro')[u] && store.get('financeiro')[u][m]); }
function dt(d) { return d ? d.split('-').reverse().slice(0,2).join('/') : '--/--'; }
function dtFull(d) { return d ? d.split('-').reverse().join('/') : 'Data não registrada'; }
function montarFichaHTML(u) { return `<details class="coach-quick-menu"><summary>Montar ficha</summary><div><button class="btn s t" data-c="startFicha" data-id="${esc(u)}">Começar do zero</button><button class="btn s g" data-c="modelForStudent" data-id="${esc(u)}">Usar modelo</button></div></details>`; }

// Export
export { 
  renderCoachView, 
  renderDashboard, 
  renderStudentsList, 
  renderFinanceiro, 
  renderRankingCoach, 
  renderDados,
  htmlListaAlunos,
  atualizarListaAlunos
};