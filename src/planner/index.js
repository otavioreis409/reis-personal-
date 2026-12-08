/**
 * Training Planner - Editor de prescrições
 * Migrado de training-planner.js para ES Module
 * Rascunhos são locais e nunca entram em rotinas liberadas
 */

import { store, actions } from '../../store/index.js';
import { esc, slugify, norm, clone } from '../../utils/format.js';
import { hoje, mesAt } from '../../utils/date.js';
import { serieFeita, work, novoEx, novoExRun, planNum, descansoDe, repsDe } from '../../utils/exercise.js';
import { BANCO_EXER } from '../../config.js';
import { DIAS_SEMANA } from '../../config.js';
import { mostrarAviso } from '../ui/modals.js';

// ============================================
// Estado do Planner (reactive via store)
// ============================================
// store.planner contém: kind, id, model, copies, students, ri, wi, selected, review, etc.

// ============================================
// Helpers
// ============================================
const planClone = clone;
const planId = () => crypto.randomUUID();
const planButton = (action, text, attrs = '') => `<button type="button" class="btn s g" data-plan="${action}" ${attrs}>${text}</button>`;
const planField = (label, scope, field, value = '', type = 'text', extra = '') => 
  `<label>${esc(label)}<input class="t" type="${type}" data-plan-scope="${scope}" data-plan-field="${field}" value="${esc(String(value ?? ''))}" ${extra}></label>`;
const planSelect = (label, scope, field, value, options, extra = '') => 
  `<label>${esc(label)}<select class="t" data-plan-scope="${scope}" data-plan-field="${field}" ${extra}>${options.map(o => { 
    const [v, n] = Array.isArray(o) ? o : [o, o]; 
    return `<option value="${esc(String(v))}" ${String(v) === String(value) ? 'selected' : ''}>${esc(String(n))}</option>`; 
  }).join('')}</select></label>`;

function planRoutine(r = {}) {
  const copy = planClone(r);
  copy.n ||= ''; copy.tipo ||= 'musculacao'; copy.diaSemana ||= 'Segunda-feira';
  copy.ex ||= []; 
  copy.semanas = copy.semanas?.length ? copy.semanas : [{ ex: planClone(copy.ex) }];
  copy.semanas.forEach(w => { 
    w.ex ||= []; 
    // migrarLiga would go here
    w.ex.forEach(x => { if (copy.tipo !== 'corrida') { x.descanso ??= 90; x.s ||= []; } }); 
  });
  return copy;
}

function planModel(t = {}) {
  return { ...planClone(t), n: t.n || '', rotinas: (t.rotinas?.length ? t.rotinas : [t]).map(planRoutine) };
}

function planModelSessionMatch(user, modelId, routine) {
  const name = norm(routine.n || '');
  if (!name) return null;
  const matches = rts(user).filter(old => old.modeloOrigem === modelId && norm(old.n || '') === name);
  return matches.length === 1 ? matches[0] : null;
}

function planCurrentModel() { 
  const s = store.get('planner');
  return s.kind === 'apply' ? s.copies[s.student] : s.model; 
}

function planCurrentRoutine() { 
  return planCurrentModel().rotinas[store.get('planner').ri || 0]; 
}

function planExercises() { 
  return planCurrentRoutine().semanas[store.get('planner').wi || 0].ex; 
}

function planDraftKey() { 
  return 'reis:planner:v1:' + store.get('currentUser')?.id; 
}

function planReadDrafts() { 
  try { return JSON.parse(localStorage.getItem(planDraftKey()) || '{}'); } 
  catch { return {}; } 
}

function planDraftId(s = store.get('planner')) { 
  return s.kind === 'routine' ? 'routine:' + s.student + ':' + (s.model.rotinas[0].id || s.model.rotinas[0].rid || 'new') : s.kind + ':' + (s.id || 'new'); 
}

function planSaveDraft() {
  const s = store.get('planner');
  if (!s || !store.get('currentUser') || !store.get('coachView')) return false;
  try {
    const drafts = planReadDrafts();
    const { editor, ...draft } = s;
    drafts[planDraftId()] = { ...planClone(draft), review: false, savedAt: new Date().toISOString() };
    localStorage.setItem(planDraftKey(), JSON.stringify(drafts));
    return true;
  } catch { return false; }
}

function planRemoveDraft() { 
  try { 
    const drafts = planReadDrafts(); 
    delete drafts[planDraftId()]; 
    localStorage.setItem(planDraftKey(), JSON.stringify(drafts)); 
  } catch {} 
}

function planDraftList(student) {
  const entries = Object.entries(planReadDrafts()).filter(([, s]) => !student || s.student === student);
  return entries.length ? `<details class="plan-note"><summary>Rascunhos neste navegador (${entries.length})</summary>${entries.map(([id, s]) => 
    `<div class="planner-actions"><span>${esc(s.model?.n || s.copies?.[s.student]?.n || 'Montagem')} · ${esc(s.savedAt?.slice(0,16).replace('T',' ') || '')}</span>${planButton('restore','Retomar',`data-id="${esc(id)}"`)}${planButton('discard','Descartar',`data-id="${esc(id)}"`)}</div>`
  ).join('')}</details>` : '';
}

// ============================================
// Render Functions
// ============================================
function planLibraryHTML() {
  const s = store.get('planner');
  if (s && ['model','apply','choose'].includes(s.kind)) return s.kind === 'choose' ? planChooseHTML() : planEditorHTML();
  return `<section class="planner"><div class="planner-header"><div><h2>Modelos e programas</h2><p class="mu">Organize suas sessões, adapte para cada aluno e revise antes de liberar.</p></div>${planButton('new-model','＋ Criar modelo ou programa')}</div>${planDraftList()}
    <nav class="planner-tabs library-tabs" aria-label="Biblioteca de modelos">${[["mine","Meus modelos"],["favorites","Favoritos"],["catalog","Catálogo"]].map(([id,label])=>planButton("library-tab",label,`data-id="${id}" aria-pressed="${store.get('planFilters').source===id}"`)).join("")}</nav><p class="mu">${store.get('planFilters').source==='catalog'?'Modelos de referência. Salve uma cópia para personalizar na sua biblioteca.':store.get('planFilters').source==='favorites'?'Seus modelos marcados com estrela, reunidos aqui.':'Seus modelos salvos, prontos para editar ou adaptar para um aluno.'}</p>
    <div class="planner-grid">${planField('Buscar nome, exercício ou pasta','filter','text',store.get('planFilters').text)}</div><details class="library-filters"><summary>Mais filtros</summary><div class="planner-grid">${planField('Pasta','filter','folder',store.get('planFilters').folder)}${planSelect('Objetivo','filter','objective',store.get('planFilters').objective,['','Geral','Hipertrofia','Força','Condicionamento'])}${planSelect('Nível','filter','level',store.get('planFilters').level,['','Iniciante','Intermediário','Avançado'])}${planSelect('Dias por semana','filter','days',store.get('planFilters').days,['',1,2,3,4,5,6,7])}${planSelect('Equipamento','filter','equipment',store.get('planFilters').equipment,['','Academia','Casa · peso corporal/elástico'])}</div></details>
    <div id="planLibraryResults">${planLibraryCards()}</div></section>`;
}

function planLibraryCards() {
  const mine = Object.entries(store.get('templates') || {}).map(([id, t]) => ({ id, t, mine: true }));
  const catalog = (window.CATALOGO_TREINOS_PRONTOS || []).map(t => ({ id: idTemplateCatalogo(t.id), t: templateDoCatalogo(t), mine: false }));
  const f = store.get('planFilters');
  const entries = [...mine, ...catalog].filter(({ t, mine }) => {
    const ex = (t.rotinas || [t]).flatMap(r => (r.semanas || [{ ex: r.ex }]).flatMap(w => w.ex || []));
    const text = [t.n, t.resumo, t.pasta, t.objetivo, t.nivel, t.equipamentos, ...ex.map(x => x.e)].join(' ');
    return (!f.text || norm(text).includes(norm(f.text))) && 
           (!f.folder || norm(t.pasta || '').includes(norm(f.folder))) && 
           (!f.favorite || t.favorito) && 
           (!f.objective || t.objetivo === f.objective) && 
           (!f.level || t.nivel === f.level) && 
           (!f.days || String(t.dias) === f.days) && 
           (!f.equipment || t.equipamentos === f.equipment) && 
           ((f.source === 'mine' && mine) || (f.source === 'favorites' && mine && t.favorito) || (f.source === 'catalog' && !mine));
  }).sort((a, b) => Number(!!b.t.favorito) - Number(!!a.t.favorito));
  
  return `<p class="mu">${entries.length} ${entries.length===1?'modelo':'modelos'}</p><div class="plan-list">${entries.map(({ id, t, mine }) => 
    `<article class="plan-card"><h3>${t.favorito?'★ ':''}${esc(t.n)}</h3><p class="mu">${esc(t.resumo||'Modelo de treino')}<br>${esc([t.pasta,t.objetivo,t.nivel,t.equipamentos,t.dias?t.dias+' dias/semana':''].filter(Boolean).join(' · '))}</p><p>${t.rotinas?.length||1} sessão(ões)</p><details><summary>Prévia completa</summary>${planPreview(planModel(t))}</details><div class="planner-actions">${planButton('apply-model','Adaptar sessão',`data-id="${esc(id)}"`)}${t.rotinas && t.rotinas.length > 1 ? planButton('apply-program','Aplicar programa completo',`data-id="${esc(id)}"`) : ''}${planButton(mine?'edit-model':'copy-model',mine?'Editar':'Salvar uma cópia',`data-id="${esc(id)}"`)}${mine?planButton('copy-model','Duplicar',`data-id="${esc(id)}"`)+planButton('favorite',t.favorito?'☆ Desfavoritar':'★ Favoritar',`data-id="${esc(id)}"`)+planButton('delete-model','Excluir',`data-id="${esc(id)}"`):''}</div></article>`
  ).join('')||'<p class="plan-note">'+(f.source==='favorites'?'Você ainda não tem favoritos com estes filtros. Use ★ Favoritar em Meus modelos.':f.source==='mine'?'Nenhum modelo encontrado. Crie um modelo ou salve uma cópia do Catálogo.':'Nenhum modelo corresponde aos filtros.')+'</p>'}</div>`;
}

// ... (continua com as demais funções do planner)
// This is a partial migration - the full planner would be split into multiple files

export { planLibraryHTML, planSaveDraft, planRemoveDraft, planReadDrafts };