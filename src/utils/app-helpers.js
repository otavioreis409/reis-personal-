/**
 * App Helpers - Utilitários globais migrados de app.js
 * Funções que eram globais e precisam estar disponíveis
 */

import { store, actions } from '../store/index.js';
import { esc, fmt, norm, slugify } from './format.js';
import { hoje, mesAt, mesAnterior } from './date.js';
import { serieFeita, work, repsDe, descansoDe } from './exercise.js';
import { DIAS_SEMANA } from '../config.js';
import { supabase, savePartial, savePartialDelete } from '../supabase/client.js';
import { mostrarAviso } from '../ui/modals.js';
import { BANCO_EXER } from '../config.js';

// ============================================
// Globals para compatibilidade (window.*)
// ============================================
window.esc = esc;
window.fmt = fmt;
window.norm = norm;
window.slugify = slugify;
window.hoje = hoje;
window.mesAt = mesAt;
window.mostrarAviso = mostrarAviso;

// ============================================
// Funções de dados globais
// ============================================

// Histórico de treinos do aluno
export function hist(u) { return (store.get('treinos')[u]?.h) || []; }

// Rotinas do aluno (com resolução de semanas)
export function rts(u) {
  const all = (store.get('rotinas')[u]?.rt) || [];
  return store.get('coachView') ? all : all.filter(r => planAvailableRoutine(r, hoje())).map(r => planResolveRoutine(r, hoje()));
}

// Comentários do coach
export function cms(u) { return (store.get('coment')[u]?.c) || {}; }

// Dias da semana
export const DIAS_SEMANA = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo', 'Livre / Outro'];

// ============================================
// Funções de renderização globais
// ============================================

// Letra do exercício (A, B, C...)
export function letraEx(k) { return k < 26 ? String.fromCharCode(65 + k) : String(k + 1); }

// Formatação de tempo
export function mmss(s) { const secs = Math.max(0, Math.floor(s)); return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'); }
export function dt(d) { return d ? d.split('-').reverse().slice(0,2).join('/') : '--/--'; }
export function dtFull(d) { return d ? d.split('-').reverse().join('/') : 'Data não registrada'; }

// Pagamento
export function pagou(u, m) { return Boolean(store.get('financeiro')[u] && store.get('financeiro')[u][m]); }

// Anamnese
export function getAnamneseList(u) {
  const raw = store.get('anamnese')[u];
  if(!raw) return [];
  if(Array.isArray(raw)) return raw;
  const dataIso = raw.d || hoje(raw.data);
  return [{ ...raw, d: dataIso }];
}

// ============================================
// Montar Ficha HTML (para quick-menu)
// ============================================
export function montarFichaHTML(u) {
  return `<details class="coach-quick-menu"><summary>Montar ficha</summary><div>
    <button class="btn s t" data-c="startFicha" data-id="${esc(u)}">Começar do zero</button>
    <button class="btn s g" data-c="modelForStudent" data-id="${esc(u)}">Usar modelo</button>
  </div></details>`;
}

// ============================================
// Busca de exercícios (modal)
// ============================================
let exBuscaIdx = 0, exBuscaTpl = false;

export function abrirBuscaExercicios(idx, isTemplate = false) {
  exBuscaIdx = idx;
  exBuscaTpl = isTemplate;
  const modal = document.getElementById('modalBuscaEx');
  if (!modal) return;
  
  const musculos = [...new Set(BANCO_EXER.map(x => x.m).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'pt-BR'));
  const chips = musculos.map(m => `<button class="muscle-chip" data-musculo="${esc(m)}">${esc(m)}</button>`).join('');
  
  modal.innerHTML = `
    <div class="modal-box">
      <h3 style="color:var(--pri); margin-bottom:6px">🔎 Buscar / Cadastrar Exercício</h3>
      <p class="mu" style="margin-bottom:12px">Selecione o grupo muscular ou busque pelo nome.</p>
      
      <div class="muscle-chips-container" role="group" aria-label="Grupos musculares">
        <button class="muscle-chip on" data-musculo="Todos">Todos</button>
        ${chips}
      </div>
      
      <input class="t" id="buscaExercicioInput" type="search" placeholder="Buscar exercício..." style="margin-bottom:12px" oninput="filtrarExerciciosBusca(this.value)">
      
      <div id="listaExerciciosBusca" style="max-height:300px; overflow:auto;">
        ${renderListaExerciciosBusca('')}
      </div>
      
      <div style="display:flex; gap:8px; margin-top:12px; justify-content:flex-end">
        <button class="btn g" onclick="fecharModalBuscaEx()">Cancelar</button>
      </div>
    </div>`;
  
  modal.hidden = false;
  document.getElementById('buscaExercicioInput').focus();
  
  // Chips filter
  document.querySelectorAll('.muscle-chip').forEach(chip => {
    chip.onclick = () => {
      document.querySelectorAll('.muscle-chip').forEach(c => c.classList.remove('on'));
      chip.classList.add('on');
      filtrarExerciciosBusca(document.getElementById('buscaExercicioInput').value);
    };
  });
}

function renderListaExerciciosBusca(filtro) {
  const q = norm(filtro);
  const lista = BANCO_EXER.filter(x => norm(x.n).includes(q) || norm(x.m).includes(q));
  return lista.map(x => `<button class="btn s g" style="width:100%;text-align:left;padding:12px;margin:4px 0" onclick="selecionarExercicioBusca('${esc(x.n)}','${esc(x.m)}','${esc(x.v||'')}')">
    <b>${esc(x.n)}</b><br><small class="mu">${esc(x.m)}</small>
  </button>`).join('') || '<p class="mu">Nenhum exercício encontrado.</p>';
}

window.filtrarExerciciosBusca = function(filtro) {
  const lista = document.getElementById('listaExerciciosBusca');
  if (lista) lista.innerHTML = renderListaExerciciosBusca(filtro);
};

window.selecionarExercicioBusca = function(nome, musculo, video) {
  const w = window.W || store.get('activeWorkout');
  if (!w) return;
  const x = w.ex[exBuscaIdx];
  if (!x) return;
  x.e = nome; x.m = musculo; x.v = video || '';
  saveActiveWorkout();
  document.getElementById('modalBuscaEx').hidden = true;
  renderW();
};

window.fecharModalBuscaEx = function() {
  document.getElementById('modalBuscaEx').hidden = true;
};

// ============================================
// Template Catalog Helpers
// ============================================

// Referência ao catálogo global
const CATALOGO = window.CATALOGO_TREINOS_PRONTOS || [];

export function templateDoCatalogo(item) {
  return {
    n: item.nome,
    resumo: item.resumo,
    pasta: item.grupo,
    objetivo: item.objetivo,
    nivel: item.nivel,
    dias: item.dias,
    equipamentos: item.equipamentos,
    rotinas: [{
      n: item.nome,
      diaSemana: item.diaSemana,
      tipo: 'musculacao',
      ex: item.exercicios.map(e => ({
        e: e[0], m: e[1], s: Array.from({length: e[2]}, () => ({ kg: 0, r: e[3], rpe: '', rir: '' })),
        descanso: 90
      })]
    }]
  };
}

export function idTemplateCatalogo(id) {
  return 'catalogo_' + String(id).replace(/[^A-Za-z0-9_]/g, '_');
}

export function obterTemplate(tid) {
  if (tid.startsWith('catalogo_')) {
    const id = tid.replace('catalogo_', '');
    const item = CATALOGO.find(t => t.id === id);
    return item ? templateDoCatalogo(item) : null;
  }
  return store.get('templates')[tid];
}

export function idsModelosRecentes() {
  try {
    return JSON.parse(localStorage.getItem('recentesModelosSessao') || '[]');
  } catch { return []; }
}

export function registrarModeloRecente(tid) {
  const recentes = idsModelosRecentes().filter(id => id !== tid);
  recentes.unshift(tid);
  if (recentes.length > 5) recentes.pop();
  localStorage.setItem('recentesModelosSessao', JSON.stringify(recentes));
}

export function htmlModelosRecentes() {
  const recentes = idsModelosRecentes();
  if (!recentes.length) return '';
  return `<div class="coach-recent-models"><div>${recentes.map(tid => {
    const t = obterTemplate(tid);
    if (!t) return '';
    return `<button class="btn s g" data-plan="apply-model" data-id="${esc(tid)}" style="margin:4px">${esc(t.n)}</button>`;
  }).join('')}</div></div>`;
}

export function atualizarTemplatesBusca() {
  const input = document.getElementById('buscaTemplatesInput');
  if (!input) return;
  const q = norm(input.value);
  const cards = document.querySelectorAll('.plan-card');
  cards.forEach(card => {
    const text = card.textContent || '';
    card.style.display = norm(text).includes(q) ? '' : 'none';
  });
}

// ============================================
// Funções de dados/backup
// ============================================

export async function baixarBackup() {
  if (!store.get('isLoaded')) return;
  const payload = store.snapshot();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reis-personal-backup-${hoje()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  localStorage.setItem('reis_ultimo_backup', hoje());
  mostrarAviso('Backup baixado com sucesso!');
}

export async function restaurarBackup(input) {
  const file = input.files[0];
  if (!file) return;
  const text = await file.text();
  let payload;
  try { payload = JSON.parse(text); } catch { mostrarAviso('Arquivo JSON inválido.'); return; }
  if (!confirm('Restaurar backup vai substituir TODOS os dados atuais. Continuar?')) return;
  
  Object.keys(payload).forEach(k => {
    if (payload[k] !== undefined) store.set(k, payload[k]);
  });
  
  const ok = await store.get('supabase')?.rpc('reis_save_app_data', { p_payload: payload });
  if (ok) {
    localStorage.setItem('reis_ultimo_backup', hoje());
    mostrarAviso('Backup restaurado! Recarregando...');
    setTimeout(() => location.reload(), 500);
  } else {
    mostrarAviso('Falha ao salvar no servidor.');
  }
}

export async function exportarDadosCSV() {
  if (!store.get('coachView')) return;
  const ids = Object.keys(store.get('perfis') || {});
  const mesAtual = mesAt();
  let csv = 'Aluno,Valor Mensal,Status,Pagos,Aderência %,Treinos Mês,Meta Mês\n';
  ids.forEach(u => {
    const p = store.get('perfis')[u];
    const ad = aderenciaAluno(u, mesAtual);
    const val = p.valor || 0;
    const pago = pagou(u, mesAtual) ? 'Sim' : 'Não';
    csv += `"${esc(p.n)}",${val},${pago},${pago==='Sim'?val:0},${ad.pct}%,${ad.treinosMes},${ad.metaMes}\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `financeiro-${mesAtual}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  mostrarAviso('Planilha exportada!');
}

// ============================================
// Helpers de UI globais
// ============================================

// Toggle switches
window.toggleAnamneseAluno = async function(u, enabled) {
  if (!enabled && !confirm('Desativar anamnese remove a obrigatoriedade. Continuar?')) { 
    viewC(); return; 
  }
  await savePartial('anamneseHabilitada', u, enabled);
  mostrarAviso(enabled ? 'Anamnese liberada para ' + (store.get('perfis')[u]?.n || u) : 'Anamnese bloqueada para ' + (store.get('perfis')[u]?.n || u));
  viewC();
};

window.toggleCooperAluno = async function(u, enabled) {
  await savePartial('cooperHabilitado', u, enabled);
  mostrarAviso(enabled ? 'Teste de Cooper liberado para ' + (store.get('perfis')[u]?.n || u) : 'Teste de Cooper bloqueado para ' + (store.get('perfis')[u]?.n || u));
  viewC();
};

window.toggleRankingAluno = async function(u, enabled) {
  await savePartial('rankingHabilitado', u, enabled);
  mostrarAviso(enabled ? 'Ranking liberado para ' + (store.get('perfis')[u]?.n || u) : 'Ranking bloqueado para ' + (store.get('perfis')[u]?.n || u));
  viewC();
};

window.atualizarValorAluno = async function(u, novoValor) {
  const val = parseFloat(novoValor);
  if (isNaN(val)) return;
  const anterior = store.get('perfis')[u]?.valor;
  store.get('perfis')[u].valor = val;
  await savePartial('perfis', u, store.get('perfis')[u]);
};

window.abrirWhats = function(u, tipo) {
  const p = store.get('perfis')[u];
  const tel = p?.whatsapp || p?.telefone || '';
  if (!tel) { mostrarAviso('Telefone não cadastrado.'); return; }
  const msg = tipo === 'sumiu' ? `Oi ${p.n}, tudo bem? Notei que você não treinou recentemente. Tudo bem?` :
              tipo === 'cobrar' ? `Oi ${p.n}, lembrete sobre o pagamento deste mês.` :
              `Oi ${p.n}, tudo bem?`;
  window.open(`https://wa.me/55${tel.replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`, '_blank');
};

window.abrirModalAplicarTemplate = function(tid) {
  // Delega para o planner
  import('../planner/index.js').then(({ planAction }) => planAction('apply-model', { id: tid }));
};

window.abrirModalDuplicarTreino = function(alunoOrigemId, alunosIds, rotinasOrigem) {
  // Implementação simplificada
  mostrarAviso('Funcionalidade de duplicar treino em desenvolvimento');
};

// Expor globalmente para compatibilidade
window.saveActiveWorkout = async function(workout) {
  const me = store.get('me');
  if (!me) return;
  const key = 'reis_supabase_treino_ativo_' + me;
  localStorage.setItem(key, JSON.stringify(workout));
};

window.renderW = function() {
  // Delega para student renderers
  import('../features/student/renderers.js').then(m => m.renderW?.());
};

window.toggleSerieDone = function(xi, si, tempoDescanso) {
  import('../features/student/renderers.js').then(m => m.toggleSerieDone?.(xi, si, tempoDescanso));
};

window.toggleSerieTipo = function(xi, si) {
  import('../features/student/renderers.js').then(m => m.toggleSerieTipo?.(xi, si));
};

window.iniciarExTimer = function(xi, si, totalSeg) {
  import('../features/student/renderers.js').then(m => m.iniciarExTimer?.(xi, si, totalSeg));
};

window.pararExTimer = function(xi, si) {
  import('../features/student/renderers.js').then(m => m.pararExTimer?.(xi, si));
};

window.resetExTimer = function(xi, si, totalSeg) {
  import('../features/student/renderers.js').then(m => m.resetExTimer?.(xi, si, totalSeg));
};

window.serieRowHTML = function(xi, si, descansoSeg, antS) {
  import('../features/student/renderers.js').then(m => m.serieRowHTML?.(xi, si, descansoSeg, antS));
};

// Export para uso nos módulos
export { 
  saveActiveWorkout,
  montarFichaHTML,
  abrirBuscaExercicios,
  templateDoCatalogo,
  idTemplateCatalogo,
  obterTemplate,
  registrarModeloRecente,
  htmlModelosRecentes,
  atualizarTemplatesBusca,
  baixarBackup,
  restaurarBackup,
  exportarDadosCSV
};