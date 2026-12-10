/* Editor de prescrições. Os rascunhos são locais e nunca entram em rotinas liberadas. */
let planState = null, planBusy = false;
const planFilters = { text:'', source:'mine', folder:'', objective:'', level:'', days:'', equipment:'', favorite:false };
const planClone = value => JSON.parse(JSON.stringify(value));

// Series Presets
const SERIES_PRESETS = {
  hipertrofia: { count: 3, reps: '8-12', rest: 90, rpe: '8', rir: '2', icon: '📈', desc: '3×8-12 · 90s · RPE 8' },
  forca: { count: 5, reps: '3-5', rest: 180, rpe: '9', rir: '1', icon: '💪', desc: '5×3-5 · 180s · RPE 9' },
  condicionamento: { count: 4, reps: '12-15', rest: 60, rpe: '7', rir: '3', icon: '⚡', desc: '4×12-15 · 60s · RPE 7' },
  piramide: { count: 4, reps: ['12','10','8','6'], rest: 120, rpe: '8', rir: '2', icon: '🔺', desc: '12/10/8/6 · 120s' },
  'drop-set': { count: 3, reps: '8-10', rest: 0, rpe: '9', rir: '0', icon: '💧', desc: '3×8-10 · sem descanso' }
};

// Toast system
let toastTimer = null;
function showToast(message, type = 'saved', duration = 3000) {
  try {
    const container = document.getElementById('planToastContainer');
    if (!container) return;
    const icons = { saving: '⏳', saved: '✅', error: '❌' };
    container.innerHTML = `
      <div class="plan-toast ${type}" role="status" aria-live="polite">
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-text">${esc(message)}</span>
        <button class="toast-dismiss" aria-label="Fechar" onclick="this.closest('.plan-toast').classList.remove('show')">×</button>
      </div>`;
    const toast = container.querySelector('.plan-toast');
    requestAnimationFrame(() => toast.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.classList.remove('show'); }, duration);
  } catch (e) {
    // Silently fail in test environments without proper DOM
  }
}
const planId = () => crypto.randomUUID();
const planNum = value => Number(String(value ?? '').replace(',', '.'));
const planHasRecordedSet = s => s.done === true || (s.rf !== undefined && s.rf !== '' && String(s.rf) !== '0');
const planButton = (action, text, attrs='') => `<button type="button" class="btn s g" data-plan="${action}" ${attrs}>${text}</button>`;
function planField(label, scope, field, value='', type='text', extra='') {
  return `<label>${esc(label)}<input class="t" type="${type}" data-plan-scope="${scope}" data-plan-field="${field}" value="${esc(String(value ?? ''))}" ${extra}></label>`;
}
function planSelect(label, scope, field, value, options, extra='') {
  return `<label>${esc(label)}<select class="t" data-plan-scope="${scope}" data-plan-field="${field}" ${extra}>${options.map(o => { const [v,n] = Array.isArray(o) ? o : [o,o]; return `<option value="${esc(String(v))}" ${String(v)===String(value)?'selected':''}>${esc(String(n))}</option>`; }).join('')}</select></label>`;
}
function planRoutine(r={}) {
  const copy = planClone(r);
  copy.n ||= ''; copy.tipo ||= 'musculacao'; copy.diaSemana ||= 'Segunda-feira';
  copy.ex ||= []; copy.semanas = copy.semanas?.length ? copy.semanas : [{ex:planClone(copy.ex)}];
  copy.semanas.forEach(w => { w.ex ||= []; migrarLiga(w.ex); w.ex.forEach(x=>{if(copy.tipo!=='corrida'){x.descanso ??= 90;x.s ||= [];} }); });
  return copy;
}
function planModel(t={}) {
  return {...planClone(t), n:t.n || '', rotinas:(t.rotinas?.length ? t.rotinas : [t]).map(planRoutine)};
}
function planModelSessionMatch(user,modelId,routine) {
  const name=norm(routine.n||'');if(!name)return null;
  const matches=rts(user).filter(old=>old.modeloOrigem===modelId&&norm(old.n||'')===name);
  return matches.length===1?matches[0]:null;
}
function planCurrentModel() { return planState.kind==='apply' ? planState.copies[planState.student] : planState.model; }
function planCurrentRoutine() { return planCurrentModel().rotinas[planState.ri || 0]; }
function planExercises() { return planCurrentRoutine().semanas[planState.wi || 0].ex; }
function planDraftKey() { return 'reis:planner:v1:' + currentUser?.id; }
function planReadDrafts() { try { return JSON.parse(localStorage.getItem(planDraftKey()) || '{}'); } catch { return {}; } }
function planDraftId(s=planState) { return s.kind==='routine' ? 'routine:'+s.student+':'+(s.model.rotinas[0].id || s.model.rotinas[0].rid || 'new') : s.kind+':'+(s.id || 'new'); }
function planSaveDraft() {
  if(!planState || !currentUser || !coachView) return false;
  try {
    const drafts=planReadDrafts();
    const {editor,...draft}=planState;
    drafts[planDraftId()]={...planClone(draft),review:false,savedAt:new Date().toISOString()};
    localStorage.setItem(planDraftKey(),JSON.stringify(drafts));
    showToast('Rascunho salvo localmente', 'saved', 2500);
    return true;
  } catch { showToast('Não foi possível salvar o rascunho', 'error', 4000); return false; }
}
function planRemoveDraft() { try { const drafts=planReadDrafts(); delete drafts[planDraftId()]; localStorage.setItem(planDraftKey(),JSON.stringify(drafts)); } catch {} }

function planVolumePanelHTML() {
  const exercises = planExercises();
  if (!exercises.length) {
    return `<details class="volume-panel" open><summary>Volume por grupo muscular</summary><div class="volume-empty">Adicione exercícios para ver a distribuição</div></details>`;
  }
  const groups = {};
  let totalWorkSets = 0;
  for (const x of exercises) {
    if (!x.s) continue;
    const group = x.m || BANCO_EXER.find(b=>norm(b.n)===norm(x.e))?.m || 'Sem classificação';
    const workSets = x.s.filter(s => s.t !== 'A').length;
    if (workSets > 0) {
      groups[group] = (groups[group] || 0) + workSets;
      totalWorkSets += workSets;
    }
  }
  const sortedGroups = Object.entries(groups).sort((a,b) => b[1] - a[1]);
  const maxSets = sortedGroups[0]?.[1] || 1;
  
  return `<details class="volume-panel" open><summary>Volume por grupo muscular <span class="mu">(${totalWorkSets} séries de trabalho)</span></summary>
    ${sortedGroups.length ? sortedGroups.map(([group, count]) => `
      <div class="volume-group">
        <div class="volume-group-header">
          <span class="volume-group-name">${esc(group)}</span>
          <span class="volume-group-count">${count} séries</span>
        </div>
        <div class="volume-bar"><div class="volume-bar-fill" style="width: ${(count/maxSets)*100}%"></div></div>
      </div>
    `).join('') : '<div class="volume-empty">Nenhuma série de trabalho configurada</div>'}
  </details>`;
}

// ============================================
// Planner Exercise Search Modal
// ============================================
let planExSearchIdx = null;

function openPlanExerciseSearch(index) {
  planExSearchIdx = index;
  const modal = document.getElementById('modalPlanExSearch');
  if (!modal) return;
  
  const musculos = [...new Set(BANCO_EXER.map(x => x.m).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'pt-BR'));
  const chips = musculos.map(m => `<button class="muscle-chip" data-musculo="${esc(m)}">${esc(m)}</button>`).join('');
  
  modal.innerHTML = `
    <div class="modal-box" style="max-width:480px;">
      <h3 style="color:var(--pri); margin-bottom:6px">🔎 Buscar Exercício</h3>
      <p class="mu" style="margin-bottom:12px">Selecione o grupo muscular ou busque pelo nome.</p>
      
      <div class="muscle-chips-container" role="group" aria-label="Grupos musculares" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;max-height:120px;overflow:auto;">
        <button class="muscle-chip on" data-musculo="Todos">Todos</button>
        ${chips}
      </div>
      
      <input class="t" id="planExSearchInput" type="search" placeholder="Buscar exercício..." style="margin-bottom:12px" oninput="filterPlanExSearch(this.value)">
      
      <div id="planExSearchResults" style="max-height:300px; overflow:auto;">
        ${renderPlanExSearchResults('')}
      </div>
      
      <div style="display:flex; gap:8px; margin-top:12px; justify-content:flex-end">
        <button class="btn g" onclick="closePlanExSearch()">Cancelar</button>
      </div>
    </div>`;
  
  modal.hidden = false;
  document.getElementById('planExSearchInput').focus();
  
  // Chips filter
  document.querySelectorAll('#modalPlanExSearch .muscle-chip').forEach(chip => {
    chip.onclick = () => {
      document.querySelectorAll('#modalPlanExSearch .muscle-chip').forEach(c => c.classList.remove('on'));
      chip.classList.add('on');
      filterPlanExSearch(document.getElementById('planExSearchInput').value);
    };
  });
}

function renderPlanExSearchResults(filtro) {
  const q = norm(filtro);
  const selectedMuscle = document.querySelector('#modalPlanExSearch .muscle-chip.on')?.dataset.musculo || 'Todos';
  let lista = BANCO_EXER.filter(x => {
    const matchesText = !q || norm(x.n).includes(q) || norm(x.m || '').includes(q);
    const matchesMuscle = selectedMuscle === 'Todos' || norm(x.m || '') === norm(selectedMuscle);
    return matchesText && matchesMuscle;
  });
  return lista.map(x => `<button class="btn s g" style="width:100%;text-align:left;padding:12px;margin:4px 0" onclick="selectPlanExSearch('${esc(x.n)}','${esc(x.m)}','${esc(x.v||'')}')">
    <b>${esc(x.n)}</b><br><small class="mu">${esc(x.m||'Sem grupo')}</small>
  </button>`).join('') || '<p class="mu" style="padding:12px;text-align:center;">Nenhum exercício encontrado.</p>';
}

window.filterPlanExSearch = function(filtro) {
  const lista = document.getElementById('planExSearchResults');
  if (lista) lista.innerHTML = renderPlanExSearchResults(filtro);
};

window.selectPlanExSearch = function(nome, musculo, video) {
  if (planExSearchIdx === null || !planState) return;
  const r = planCurrentRoutine();
  const x = r.semanas[planState.wi].ex[planExSearchIdx];
  if (!x) return;
  x.e = nome;
  x.m = musculo;
  x.v = video || '';
  // Auto-fill muscle from BANCO_EXER if not set
  const found = BANCO_EXER.find(b => norm(b.n) === norm(nome));
  if (found && !x.m) x.m = found.m || '';
  planExSearchIdx = null;
  closePlanExSearch();
  planSaveDraft();
  planRender();
};

window.closePlanExSearch = function() {
  const modal = document.getElementById('modalPlanExSearch');
  if (modal) modal.hidden = true;
  planExSearchIdx = null;
};
function planDraftList(student) {
  const entries=Object.entries(planReadDrafts()).filter(([,s])=>!student || s.student===student);
  return entries.length ? `<details class="plan-note"><summary>Rascunhos neste navegador (${entries.length})</summary>${entries.map(([id,s])=>`<div class="planner-actions"><span>${esc(s.model?.n || s.copies?.[s.student]?.n || 'Montagem')} · ${esc(s.savedAt?.slice(0,16).replace('T',' ') || '')}</span>${planButton('restore','Retomar',`data-id="${esc(id)}"`)}${planButton('discard','Descartar',`data-id="${esc(id)}"`)}</div>`).join('')}</details>` : '';
}
function planOpenRoutine(u, editor) {
  if(planState?.kind!=='routine' || planState.editor!==editor || planState.student!==u) {
    if(planState) planSaveDraft();
    const r=planRoutine(editor); r.id=editor.rid || editor.id; delete r.rid;
    planState={kind:'routine',student:u,model:{n:r.n,rotinas:[r]},ri:0,wi:0,selected:[],review:false,editor};
  }
  return planEditorHTML();
}
function planOpenModel(id, duplicate=false) {
  if(planState) planSaveDraft();
  const raw=id ? obterTemplate(id) : {n:'Novo modelo',ex:[]};
  if(!raw) return;
  planState={kind:'model',id:duplicate?null:id,model:planModel(raw),ri:0,wi:0,selected:[],review:false};
  if(duplicate){planState.model.n+=' (cópia)'; delete planState.model.origemCatalogo;}
  open=null; ed=null; edTpl=null; coachTab='treinos'; viewC();
}
function planLibraryHTML() {
  if(planState && ['model','apply','choose'].includes(planState.kind)) return planState.kind==='choose' ? planChooseHTML() : planEditorHTML();
  return `<section class="planner"><div class="planner-header"><div><h2>Modelos e programas</h2><p class="mu">Escolha um modelo, selecione os alunos e revise antes de liberar.</p></div>${planButton('new-model','＋ Novo modelo')}</div>${planDraftList()}
    <div class="library-toolbar">
      <div class="library-tabs" role="tablist">${[["mine","Meus modelos"],["catalog","Catálogo"]].map(([id,label])=>planButton("library-tab",label,`data-id="${id}" aria-pressed="${planFilters.source===id}" role="tab"`)).join("")}</div>
      <div class="library-search">${planField('Buscar','filter','text',planFilters.text,'search','placeholder="Nome, exercício, pasta..."')}</div>
      <details class="library-filters"><summary>Filtros</summary><div class="planner-grid">${planSelect('Objetivo','filter','objective',planFilters.objective,['','Hipertrofia','Força','Condicionamento'])}${planSelect('Nível','filter','level',planFilters.level,['','Iniciante','Intermediário','Avançado'])}${planSelect('Dias/sem','filter','days',planFilters.days,['',1,2,3,4,5,6,7])}${planSelect('Equipamento','filter','equipment',planFilters.equipment,['','Academia','Casa'])}</div></details>
    </div>
    <div id="planLibraryResults">${planLibraryCards()}</div></section>
    <div id="planToastContainer" aria-live="polite" aria-atomic="true"></div>`;
}
function planLibraryCards() {
  const mine=Object.entries(D.templates||{}).map(([id,t])=>({id,t,mine:true}));
  const catalog=(window.CATALOGO_TREINOS_PRONTOS||[]).map(t=>({id:idTemplateCatalogo(t.id),t:templateDoCatalogo(t),mine:false}));
  const f=planFilters;
  const entries=[...mine,...catalog].filter(({t,mine})=>{
    const ex=(t.rotinas||[t]).flatMap(r=>(r.semanas||[{ex:r.ex}]).flatMap(w=>w.ex||[]));
    const text=[t.n,t.resumo,t.pasta,t.objetivo,t.nivel,t.equipamentos,...ex.map(x=>x.e)].join(' ');
    return (!f.text||norm(text).includes(norm(f.text)))&&(!f.favorite||t.favorito)&&(!f.objective||t.objetivo===f.objective)&&(!f.level||t.nivel===f.level)&&(!f.days||String(t.dias)===f.days)&&(!f.equipment||t.equipamentos===f.equipment)&&((f.source==='mine'&&mine)||(f.source==='catalog'&&!mine));
  }).sort((a,b)=>Number(!!b.t.favorito)-Number(!!a.t.favorito));
  const emptySVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 12h6M12 9v6"/></svg>`;
  const emptyContent = f.source==='catalog' 
    ? {title: 'Nenhum modelo no catálogo', desc: 'Ajuste os filtros ou volte para "Meus modelos"', action: null}
    : {title: 'Nenhum modelo seu ainda', desc: 'Crie seu primeiro modelo ou copie do Catálogo', action: planButton('new-model','＋ Criar modelo',{primary:true})};
  return `<p class="mu">${entries.length} ${entries.length===1?'modelo':'modelos'}</p><div class="plan-list">${entries.map(({id,t,mine})=>`<article class="plan-card"><header><h3>${t.favorito?'★ ':''}${esc(t.n)}</h3><span class="plan-card-meta">${esc([t.objetivo,t.nivel,t.equipamentos,t.dias?t.dias+' dias':''].filter(Boolean).join(' · '))}</span></header>${t.resumo?`<p class="plan-card-desc">${esc(t.resumo)}</p>`:''}<footer class="plan-card-actions">${planButton('apply-model','Aplicar aos alunos',`data-id="${esc(id)}"`,{primary:true})}<details class="plan-card-menu"><summary>Mais</summary>${planButton(mine?'edit-model':'copy-model',mine?'Editar':'Copiar para meus modelos',`data-id="${esc(id)}"`)}${mine?planButton('copy-model','Duplicar',`data-id="${esc(id)}"`)+planButton('favorite',t.favorito?'Desfavoritar':'Favoritar',`data-id="${esc(id)}"`)+planButton('delete-model','Excluir',`data-id="${esc(id)}"`,{danger:true}):''}</details></footer></article>`).join('')||`<div class="plan-empty">${emptySVG}<h3>${emptyContent.title}</h3><p>${emptyContent.desc}</p>${emptyContent.action?'<div class="planner-actions">'+emptyContent.action+'</div>':''}</div>`}</div>`;
}
function planStats(ex) {
  const groups={}; let warmup=0,workSets=0,seconds=0;
  for(const x of ex) {
    if(!x.s) continue;
    const group=x.m || BANCO_EXER.find(b=>norm(b.n)===norm(x.e))?.m || 'Sem classificação';
    for(const s of x.s) { if(s.t==='A') warmup++; else {workSets++;groups[group]=(groups[group]||0)+1;} seconds+=40+Math.max(0,planNum(x.descanso)||0); }
    seconds+=60;
  }
  return {groups,warmup,workSets,minutes:Math.ceil(seconds/60)};
}
function planStatsHTML(routines, week=0) {
  const stats=planStats(routines.flatMap(r=>(r.semanas?.[week]||r.semanas?.[0]||r).ex||[]));
  return `<p><b>${stats.workSets}</b> séries de trabalho · ${stats.warmup} de aquecimento</p>${Object.entries(stats.groups).map(([g,n])=>`<div>${esc(g)}: <b>${n}</b></div>`).join('')}<p class="mu">Tempo estimado: ${stats.minutes} min. Usa 40 s por série, o descanso prescrito e 1 min por troca. Corrida não incluída. Contagem pelo grupo principal, sem somar músculos secundários.</p>`;
}
function planPreview(model) {
  return model.rotinas.map(r=>`<section class="plan-preview"><h4>${esc(r.n||'Sessão sem nome')} · ${esc(r.diaSemana)}</h4><p>${r.inicio?'Início: '+esc(r.inicio):''} ${r.fim?' · Fim: '+esc(r.fim):''} ${r.revisao?' · Revisão: '+esc(r.revisao):''}</p>${(r.semanas||[{ex:r.ex||[]}]).map((w,wi)=>`<details ${wi===0?'open':''}><summary>Semana ${wi+1}</summary><ol>${w.ex.map(x=>`<li><b>${x.liga?'↳ ':''}${esc(x.e)}</b>${r.tipo==='corrida'?` · ${esc(x.dist)} · ${esc(x.zona)}`:`<br>${(x.s||[]).map(s=>`${s.t==='A'?'Aquecimento':s.t==='D'?'Redução':'Trabalho'}: ${esc(String(s.kg??0))} kg × ${esc(s.r||'?')} ${s.rpe?'· RPE '+esc(s.rpe):''} ${s.rir!==''&&s.rir!=null?'· RIR '+esc(String(s.rir)):''}`).join('<br>')}<br>Descanso: ${esc(String(x.descanso??90))} s`}${x.instrucao?'<p>'+esc(x.instrucao)+'</p>':''}${x.alternativas?.length?'<p>Alternativas autorizadas: '+x.alternativas.map(a=>esc(a.e)).join(', ')+'</p>':''}</li>`).join('')}</ol>${r.tipo==='corrida'?'':planStatsHTML([{ex:w.ex}])}</details>`).join('')}</section>`).join('');
}
function planReplacementSource() {
  const x=planExercises()[planState.replacement?.index];
  return x ? BANCO_EXER.find(item=>norm(item.n)===norm(x.e)) || {n:x.e,m:x.m||''} : null;
}
function planSavedReplacements() {
  const source=planReplacementSource();
  return source ? D.biblioteca?.[slugify(source.n)]?.substituicoes || [] : [];
}
function planReplacementResults() {
  const state=planState.replacement,source=planReplacementSource();
  if(!state||!source)return '';
  const saved=planSavedReplacements();
  const query=norm(state.query||'');
  const matches=BANCO_EXER.map((item,index)=>({item,index}))
    .filter(({item})=>norm(item.n)!==norm(source.n)
      && (!state.muscle||norm(item.m)===norm(state.muscle))
      && (!query||norm(item.n+' '+(item.m||'')).includes(query)));
  return `${saved.length?`<section class="plan-swap-saved"><h4>Salvas para ${esc(source.n)}</h4>${saved.map(name=>{const item=BANCO_EXER.find(x=>norm(x.n)===norm(name));return `<div class="plan-swap-row"><span><b>${esc(name)}</b><small>${esc(item?.m||'Exercício fora da biblioteca')}</small></span><div>${item?planButton('replace-use','Usar',`data-choice="${BANCO_EXER.indexOf(item)}"`):''}${planButton('replace-unsave','Remover salva',`data-name="${esc(name)}"`)}</div></div>`;}).join('')}</section>`:''}<section class="plan-swap-results" aria-label="Exercícios encontrados"><p class="mu">${matches.length} opção(ões) · busca em nome, equipamento e movimento</p>${matches.slice(0,60).map(({item,index})=>`<div class="plan-swap-row"><span><b>${esc(item.n)}</b><small>${esc(item.m||'Sem grupo muscular')}</small></span><div>${planButton('replace-use','Trocar',`data-choice="${index}"`)}${saved.some(name=>norm(name)===norm(item.n))?'':planButton('replace-save','Salvar',`data-name="${esc(item.n)}"`)}</div></div>`).join('')||'<p class="mu">Nenhum exercício encontrado. Ajuste os filtros.</p>'}</section>`;
}
function planReplacementHTML(i) {
  const state=planState.replacement;
  if(!state||state.index!==i)return '';
  const x=planExercises()[i],source=planReplacementSource();
  if(!x||!source)return '';
  const muscles=[...new Set(BANCO_EXER.map(item=>item.m).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  return `<section class="plan-swap-panel" aria-label="Trocar exercício"><div class="plan-swap-heading"><div><b>Trocar ${esc(x.e)}</b><small>A prescrição será mantida. Você escolhe o exercício.</small></div>${planButton('replace-cancel','Fechar')}</div><div class="plan-swap-filters">${planField('Buscar nome, equipamento ou movimento','replacement-filter','query',state.query||'')}${planSelect('Grupo muscular','replacement-filter','muscle',state.muscle||'', [['','Todos os grupos'],...muscles])}</div><div id="planReplacementResults">${planReplacementResults()}</div><p class="mu plan-swap-caveat">Equipamento e movimento são buscados no nome: o catálogo não classifica esses campos separadamente.</p></section>`;
}
function planContextHTML(u) {
  if(!u) return '<p class="mu">Modelo reutilizável. As cargas e alternativas podem ser adaptadas por aluno antes de liberar.</p>';
  const a=getAnamneseList(u)[0]||{}, p=D.perfis[u]||{};
  return `<h3>${esc(p.n||'Aluno')}</h3><dl><dt>Objetivo</dt><dd>${esc(a.obj||'Não informado')}</dd><dt>Disponibilidade</dt><dd>${esc(a.dias||'—')} dias · ${esc(a.tempo||'—')} min/sessão</dd><dt>Limitações relatadas</dt><dd>${esc(a.dor||'Não informado')}</dd><dt>Equipamentos</dt><dd>${esc(planCurrentRoutine().equipamentos||p.equipamentos||'Não informado')}</dd></dl>`;
}
function planExerciseHTML(x,i,r) {
  const attrs=`data-x="${i}"`;
  const exInput=(label,key,value,type='text',extra='')=>planField(label,'exercise',key,value,type,attrs+' '+extra);
  const previous=planState.student?hist(planState.student).find(w=>w.ex?.some(e=>norm(e.e)===norm(x.e))):null;
  const old=previous?.ex.find(e=>norm(e.e)===norm(x.e));
  const prog = planProgression(planState.student, x);
  const hasProgressionSuggestion = prog.values && prog.values.length > 0;
  const progBadge = hasProgressionSuggestion ? '<span class="plan-prog-badge">⬆ +' + (prog.values[0]-Math.round(prog.values[0]-1)) + ' kg</span>' : '';

  const searchBtn = '<button type="button" class="btn s g" data-plan="search-ex" ' + attrs + '>Buscar</button>';
  const replaceBtn = '<button type="button" class="btn s g" data-plan="replace-ex" ' + attrs + '>Trocar</button>';
  const ligaLabel = i ? '<label class="plan-check"><input type="checkbox" data-plan-scope="exercise" data-plan-field="liga" ' + attrs + ' ' + (x.liga?'checked':'') + '>Ligar (bi/tri-set)</label>' : '';
  const addSeriesBtn = '<button type="button" class="btn s g" data-plan="add-series" ' + attrs + '>＋ Série</button>';
  const repeatSeriesBtn = '<button type="button" class="btn s g" data-plan="repeat-series" ' + attrs + '>Copiar 1ª</button>';
  const addAltBtn = '<button type="button" class="btn s g" data-plan="add-alternative" ' + attrs + '>＋ Alternativa</button>';
  const progApplyBtn = hasProgressionSuggestion ? '<button type="button" class="btn s g" data-plan="progress-apply" data-user="' + esc(planState.student) + '" data-id="' + esc(String(r.id)) + '" data-x="' + i + '">Aplicar</button>' : '';

  const seriesRows = (x.s||[]).map((s,si)=>{
    const a=attrs+' data-s="' + si + '"';
    return '<div class="plan-series-row"><span class="series-num">' + (si+1) + (s.t==='A'?'A':s.t==='D'?'D':'') + '</span>' +
      planField('kg','series','kg',s.kg,'number',a+' min="0" step="0.5"') +
      planField('Reps','series','r',s.r,'text',a) +
      planField('RPE','series','rpe',s.rpe,'number',a+' min="1" max="10" step="0.5"') +
      planField('RIR','series','rir',s.rir,'number',a+' min="0" max="10" step="0.5"') +
      '<button type="button" class="btn s g" data-plan="remove-series" ' + a + ' aria-label="Remover">×</button></div>';
  }).join('');

  const altRows = (x.alternativas||[]).map((a,ai)=>
    '<div class="planner-grid"><input class="t" data-plan-scope="alternative" data-plan-field="e" ' + attrs + ' data-a="' + ai + '" value="' + esc(a.e) + '" list="planExerciseList" placeholder="Exercício">' +
    '<input class="t" data-plan-scope="alternative" data-plan-field="kg" ' + attrs + ' data-a="' + ai + '" type="number" min="0" step="0.5" value="' + esc(a.kg??0) + '" placeholder="kg">' +
    '<button type="button" class="btn s g" data-plan="remove-alternative" ' + attrs + ' data-a="' + ai + '">Remover</button></div>'
  ).join('');

  let html = '<details class="plan-ex ' + (x.liga?'linked':'') + '" data-plan-ex="' + i + '" ' + (planState.openExercise===i || (planState.openExercise===undefined && i===0) || !x.e ? 'open':'') + '>';
  html += '<summary class="plan-ex-summary"><span class="plan-ex-number">' + (i+1) + '</span><span><b>' + esc(x.e||'Escolher exercício') + '</b><small>' + (x.liga?'Ligado · ':'') + (x.s||[]).length + ' séries · ' + esc(String(x.descanso??90)) + 's' + progBadge + '</small></span></summary>';
  html += '<div class="plan-ex-body"><div class="plan-ex-main">';
  html += '<div class="planner-grid">' + searchBtn + exInput('Exercício','e',x.e,'text','list="planExerciseList"');
  if(r.tipo==='corrida'){
    html += exInput('Distância/tempo','dist',x.dist) + planSelect('Zona','exercise','zona',x.zona||'Z2',['Z1','Z2','Z3','Z4','Z5'],attrs);
  } else {
    html += exInput('Descanso (s)','descanso',x.descanso??90,'number','min="0" step="1"');
  }
  html += '</div>';
  if(r.tipo!=='corrida'){
    html += replaceBtn + planReplacementHTML(i) + ligaLabel;
  }
  html += '<div class="plan-series-grid">' + seriesRows + '</div>';
  html += '<div class="planner-actions">' + addSeriesBtn + repeatSeriesBtn + '</div>';
  html += '</div>';

  html += '<details class="plan-ex-extras"><summary>Mais opções</summary><div class="plan-extras-grid">';
  html += '<details><summary>Séries</summary><div class="planner-grid">' + exInput('Tipo padrão','series','t','',['',['T','Trabalho'],['A','Aquecimento'],['D','Redução']],attrs+' data-s="0"') + '</div></details>';
  html += '<details><summary>Vídeo & Grupo</summary><div class="planner-grid">' + exInput('Grupo','m',x.m||BANCO_EXER.find(b=>norm(b.n)===norm(x.e))?.m||'') + exInput('Vídeo','v',x.v||'','url') + '</div></details>';
  html += '<details><summary>Progressão</summary><div class="planner-grid">' +
    planSelect('Modo','progression','mode',x.progressao?.mode||'strict',[['strict','Estrita'],['auto','Automática (RPE≤7/RIR≥2)']],attrs) +
    planSelect('Ativa','progression','enabled',x.progressao?.enabled?'yes':'no',[['no','Não'],['yes','Sim']],attrs) +
    planField('Incremento (kg)','progression','incremento',x.progressao?.incremento??1,'number',attrs+' min="0.5" step="0.5"') +
    planField('RPE máx','progression','rpeMax',x.progressao?.rpeMax??8,'number',attrs+' min="1" max="10" step="0.5"') + '</div>';
  if(hasProgressionSuggestion){
    html += '<div class="plan-prog-preview"><b>Sugestão:</b> ' + prog.reason + (prog.values?'<br><b>Cargas:</b> ' + prog.values.join(' / ') + ' kg ' + progApplyBtn:'') + '</div>';
  }
  html += '</details>';
  html += '<details><summary>Alternativas (' + (x.alternativas?.length||0) + ')</summary>' + altRows + addAltBtn + '</details>';
  html += '<details><summary>Instrução para o aluno</summary><textarea class="t" data-plan-scope="exercise" data-plan-field="instrucao" ' + attrs + ' placeholder="Opcional">' + esc(x.instrucao||'') + '</textarea></details>';
  html += '</div></details>';

  if(old){
    const histRows = Array.from({length:Math.max(x.s?.length||0,old.s.length)},(_,i)=>{
      const c=x.s?.[i],d=old.s[i];
      return '<tr><td>' + (i+1) + '</td><td>' + (c?esc(String(c.kg??0))+'kg × '+esc(String(c.r||'—'))+(c.rpe?' RPE '+esc(String(c.rpe)):''):'—') + '</td><td>' + (d&&planHasRecordedSet(d)?esc(String(d.kg??0))+'kg × '+esc(String(d.rf!==undefined&&d.rf!==''?d.rf:'?'))+(d.rpef?' RPE '+esc(String(d.rpef)):''):'Não registrado') + '</td></tr>';
    }).join('');
    html += '<details class="plan-ex-history"><summary>Última execução · ' + esc(previous.d) + '</summary><table class="review-series"><thead><tr><th>Série</th><th>Prescrito</th><th>Registrado</th></tr></thead><tbody>' + histRows + '</tbody></table>' + (old.nota?'<p>'+esc(old.nota)+'</p>':'') + '</details>';
  }

  html += '</div></details>';
  return html;
}
function planLastExecutionHTML(x) {
  if(!planState.student||!x.e)return '';
  const previous=hist(planState.student).find(w=>w.ex?.some(e=>norm(e.e)===norm(x.e)&&(e.s||[]).some(planHasRecordedSet)));
  const old=previous?.ex.find(e=>norm(e.e)===norm(x.e)&&(e.s||[]).some(planHasRecordedSet));
  if(!old)return '<p class="mu plan-history-empty">Ainda não há execução registrada deste exercício para este aluno.</p>';
  return `<details class="plan-note"><summary>Comparar com última execução · ${esc(previous.d||'')}</summary><p class="mu">Prescrição atual à esquerda; registro do aluno à direita. Carga é a registrada no treino.</p><table class="review-series"><thead><tr><th>Série</th><th>Prescrição atual</th><th>Última execução</th></tr></thead><tbody>${Array.from({length:Math.max(x.s?.length||0,old.s.length)},(_,i)=>{const current=x.s?.[i],done=old.s[i];return `<tr><td>${i+1}</td><td>${current?esc(String(current.kg??0))+' kg × '+esc(String(current.r||'—'))+(current.rpe?' · RPE '+esc(String(current.rpe)):''):'—'}</td><td>${done&&planHasRecordedSet(done)?esc(String(done.kg??0))+' kg × '+esc(String(done.rf!==undefined&&done.rf!==''?done.rf:'não informado'))+' · RPE '+esc(String(done.rpef||'não informado')):'Não registrada'}</td></tr>`;}).join('')}</tbody></table>${old.nota?'<p>'+esc(old.nota)+'</p>':''}</details>`;
}
function planPickerResults(){
  const picker=planState.picker;
  const matches=BANCO_EXER.map((x,i)=>({x,i})).filter(({x})=>norm(x.n+' '+(x.m||'')).includes(norm(picker.query||'')));
  return `<p class="mu">${picker.ids.length} selecionado(s) · ordem de seleção: ${picker.ids.map(i=>esc(BANCO_EXER[i]?.n||'')).join(' → ')||'nenhum'}</p>${matches.map(({x,i})=>`<label class="plan-check plan-picker-item"><input type="checkbox" data-plan-scope="pick-ex" data-plan-field="selected" data-i="${i}" ${picker.ids.includes(i)?'checked':''}><span>${esc(x.n)}<small>${esc(x.m||'')}</small></span></label>`).join('')||'<p>Nenhum exercício encontrado.</p>'}`;
}
function planPickerHTML(){
  const s = planState;
  const hasStudent = s.student && D.perfis[s.student];
  const activeTab = s.picker?.tab || (hasStudent ? 'library' : 'library');
  
  return `<section class="planner plan-simple"><h2>Adicionar exercícios</h2><p class="mu">Marque na ordem em que devem entrar no treino. Você pode pesquisar sem perder a seleção.</p>
    ${hasStudent ? `<div class="plan-picker-tabs" role="tablist">
      ${planButton('picker-tab','Biblioteca',`data-tab="library" aria-selected="${activeTab==='library'}" role="tab"`,{primary: activeTab==='library'})}
      ${planButton('picker-tab','Do histórico do aluno',`data-tab="history" aria-selected="${activeTab==='history'}" role="tab"`,{primary: activeTab==='history'})}
    </div>` : ''}
    ${planField('Buscar por nome ou músculo','pick-search','query',planState.picker.query)}
    <div class="plan-picker-results" id="planPickerResults">${activeTab==='history' ? planPickerHistoryResults(s.student) : planPickerResults()}</div>
    <div class="plan-savebar">${planButton('cancel-picker','Cancelar')}${planButton('confirm-picker','Adicionar selecionados')}</div></section>`;
}

function planPickerHistoryTab(studentId) {
  // Handled inline in planPickerHTML now
  return '';
}

function planPickerHistoryResults(studentId) {
  if (!studentId) return '<p class="mu">Selecione um aluno primeiro.</p>';
  const history = hist(studentId) || [];
  if (!history.length) return '<p class="mu plan-empty">Este aluno ainda não tem treinos registrados.</p>';
  
  // Aggregate exercises from history, most recent first
  const exerciseMap = new Map();
  for (const workout of history) {
    if (!workout.ex) continue;
    for (const ex of workout.ex) {
      if (!ex.e) continue;
      const key = norm(ex.e);
      if (!exerciseMap.has(key)) {
        exerciseMap.set(key, {
          name: ex.e,
          muscle: ex.m || BANCO_EXER.find(b=>norm(b.n)===norm(ex.e))?.m || '',
          lastDate: workout.d,
          lastLoad: ex.s?.find(s=>s.t!=='A' && s.rf!==undefined && s.rf!=='')?.rf || ex.s?.[0]?.kg || 0,
          lastReps: ex.s?.find(s=>s.t!=='A')?.r || '',
          frequency: 0
        });
      }
      const entry = exerciseMap.get(key);
      entry.frequency++;
      if (!entry.lastDate || workout.d > entry.lastDate) {
        entry.lastDate = workout.d;
        entry.lastLoad = ex.s?.find(s=>s.t!=='A' && s.rf!==undefined && s.rf!=='')?.rf || ex.s?.[0]?.kg || 0;
        entry.lastReps = ex.s?.find(s=>s.t!=='A')?.r || '';
      }
    }
  }
  
  const exercises = Array.from(exerciseMap.values())
    .sort((a,b) => b.frequency - a.frequency || (b.lastDate || '').localeCompare(a.lastDate || ''))
    .slice(0, 50);
  
  if (!exercises.length) return '<p class="mu plan-empty">Nenhum exercício com séries registradas no histórico.</p>';
  
  return `<p class="mu">${exercises.length} exercícios do histórico (ordenados por frequência)</p>
    ${exercises.map((ex, idx) => `
      <label class="plan-check plan-picker-item plan-history-item">
        <input type="checkbox" data-plan-scope="pick-history" data-plan-field="selected" data-idx="${idx}" ${planState.picker.historyIds?.includes(idx)?'checked':''}>
        <span>
          <b>${esc(ex.name)}</b>
          <small>${esc(ex.muscle)}</small>
        </span>
        <span class="plan-history-meta">
          <span class="bd pri">${ex.frequency}x</span>
          <span class="mu">${ex.lastDate ? ex.lastDate.split('-').reverse().join('/') : '—'}</span>
          ${ex.lastLoad ? `<span class="mu">${ex.lastLoad}kg</span>` : ''}
          ${ex.lastReps ? `<span class="mu">${ex.lastReps}</span>` : ''}
        </span>
      </label>
    `).join('')}`;
}
function planSimpleExerciseHTML(x,i,r){
  const attrs=`data-x="${i}"`,series=x.s||[];
  const hasAdvanced = x.descanso!==90 || x.v || x.m || (x.alternativas?.length||0) || x.instrucao || (x.progressao?.enabled) || (x.s?.some(s=>s.t&&s.t!=='T'));
  const muscle = x.m || BANCO_EXER.find(b=>norm(b.n)===norm(x.e))?.m || '';
  const serieCount = series.length;
  const restTime = x.descanso ?? 90;
  
  // Build preset menu
  const presetMenu = `
    <div class="preset-menu" id="presetMenu${i}" role="menu">
      ${Object.entries(SERIES_PRESETS).map(([key, p]) => `
        <div class="preset-item" role="menuitem" tabindex="-1" data-plan="apply-preset" data-preset="${key}" data-x="${i}">
          <span class="preset-icon">${p.icon}</span>
          <div class="preset-info">
            <div class="preset-name">${key.charAt(0).toUpperCase() + key.slice(1)}</div>
            <div class="preset-desc">${p.desc}</div>
          </div>
        </div>
      `).join('')}
    </div>`;

  const corridaHTML = `<div class="planner-grid">${planField('Distância/tempo','exercise','dist',x.dist||'','text',attrs)}${planSelect('Zona','exercise','zona',x.zona||'Z2',['Z1','Z2','Z3','Z4','Z5'],attrs)}</div>`;
  const seriesHead = `<div class="simple-series-head" aria-hidden="true"><span>Série</span><span>kg</span><span>Reps</span><span>RPE</span><span></span></div>`;
  const seriesRows = series.map((st,si)=>{const a=attrs+` data-s="${si}"`;return `<div class="simple-series-row"><span class="simple-series-number">${si+1}${st.t==='A'?' · A':st.t==='D'?' · D':''}</span>${planField('Carga','series','kg',st.kg,'number',a+' min="0" step="0.5"')}${planField('Reps','series','r',st.r,'text',a)}${planField('RPE','series','rpe',st.rpe,'number',a+' min="1" max="10" step="0.5"')}${planButton('remove-series','×',a+' aria-label="Remover série '+(si+1)+'"')}</div>`;}).join('');
  const seriesActions = `<div class="simple-series-actions"><div class="planner-actions">${planButton('add-series','＋ Série',attrs)}${series.length>1?planButton('repeat-series','Copiar 1ª',attrs):''}${planButton('open-presets','Presets',attrs+' aria-haspopup="true" aria-expanded="false" aria-controls="presetMenu'+i+'"')}</div></div>`;
  const musculacaoHTML = seriesHead + seriesRows + seriesActions;

  let extrasHTML = '';
  if(hasAdvanced){
    const avancadas = [];
    if(x.instrucao) avancadas.push(`<label class="full"><span>Instrução</span><textarea class="t" data-plan-scope="exercise" data-plan-field="instrucao" ${attrs} placeholder="Opcional">${esc(x.instrucao||'')}</textarea></label>`);
    if((x.alternativas?.length||0) || x.progressao?.enabled){
      let altHTML = '';
      if(x.alternativas?.length){
        altHTML += `<details><summary>Alternativas (${x.alternativas.length})</summary>` + x.alternativas.map((a,ai)=>`<div class="planner-grid"><input class="t" data-plan-scope="alternative" data-plan-field="e" ${attrs} data-a="${ai}" value="${esc(a.e)}" list="planExerciseList" placeholder="Exercício"><input class="t" data-plan-scope="alternative" data-plan-field="kg" ${attrs} data-a="${ai}" type="number" min="0" step="0.5" value="${esc(a.kg??0)}" placeholder="kg"><button class="btn s g" data-plan="remove-alternative" ${attrs} data-a="${ai}">Remover</button></div>`).join('') + `${planButton('add-alternative','＋ Alternativa',attrs)}</details>`;
      }
      if(x.progressao?.enabled){
        altHTML += `<details><summary>Progressão</summary><div class="planner-grid">${planSelect('Modo','progression','mode',x.progressao.mode||'strict',[['strict','Estrita'],['auto','Automática (RPE≤7/RIR≥2)']],attrs)}${planSelect('Ativa','progression','enabled',x.progressao.enabled?'yes':'no',[['no','Não'],['yes','Sim']],attrs)}${planField('Incremento (kg)','progression','incremento',x.progressao.incremento??1,'number',attrs+' min="0.5" step="0.5"')}${planField('RPE máx','progression','rpeMax',x.progressao.rpeMax??8,'number',attrs+' min="1" max="10" step="0.5"')}</div></details>`;
      }
      if(altHTML) avancadas.push(`<details><summary>Avançadas</summary><div class="simple-extras-grid">${altHTML}</div></details>`);
    }
    extrasHTML = `<details class="simple-extras"><summary>Mais opções</summary><div class="simple-extras-grid">
      ${planField('Descanso (s)','exercise','descanso',x.descanso??90,'number',attrs+' min="0" step="1"')}
      ${planField('Vídeo','exercise','v',x.v||'','url',attrs)}
      ${planField('Grupo muscular','exercise','m',muscle,'text',attrs)}
      ${planSelect('Tipo padrão','series','t','',['',['T','Trabalho'],['A','Aquecimento'],['D','Redução']],attrs+' data-s="0"')}
      ${avancadas.length?`<details class="simple-extras-nested"><summary>Avançadas</summary><div class="simple-extras-grid">${avancadas.join('')}</div></details>`:''}
    </div></details>`;
  }

  const linkedBadge = x.liga ? '<span class="ex-badge">Bi-set</span>' : '';
  const restBadge = `<span class="ex-badge primary">${serieCount} séries · ${restTime}s</span>`;
  const muscleBadge = muscle ? `<span class="ex-badge">${esc(muscle)}</span>` : '';

  return `<article class="simple-ex ${x.liga?'linked':''}" style="position:relative;">
    <header class="simple-ex-header">
      <div class="ex-identity">
        <span class="ex-number">${i+1}</span>
        <label class="simple-ex-name"><span class="sr-only">Exercício ${i+1}</span><input class="t" data-plan-scope="exercise" data-plan-field="e" ${attrs} value="${esc(x.e||'')}" placeholder="Nome do exercício" list="planExerciseList"></label>
      </div>
      <div class="ex-primary-actions">
        ${planButton('search-ex','Buscar',attrs+' aria-label="Buscar exercício '+(i+1)+' na biblioteca"')}
        ${r.tipo==='corrida'?'':planButton('replace-ex','Trocar',attrs+' aria-label="Trocar exercício '+(i+1)+'"')}
        ${planButton('move-up','↑',attrs+' aria-label="Mover para cima"')}
        ${planButton('move-down','↓',attrs+' aria-label="Mover para baixo"')}
        ${planButton('remove-ex','Remover',attrs)}
      </div>
    </header>
    ${r.tipo==='corrida'?'':planReplacementHTML(i)}
    <div class="ex-meta">${restBadge}${muscleBadge}${linkedBadge}</div>
    ${r.tipo==='corrida'?corridaHTML:musculacaoHTML}
    ${extrasHTML}
    ${presetMenu}
    ${r.tipo==='corrida'?'':planLastExecutionHTML(x)}
  </article>`;
}
function planEditorHTML(){
  const s=planState;
  if(s.picker)return planPickerHTML();
  if(s.review)return planReviewHTML();
  if(s.advanced)return `<div class="planner">${planButton('simple-editor','← Voltar à montagem simples')}</div>`+planAdvancedEditorHTML();
  const m=planCurrentModel(),r=planCurrentRoutine(),single=m.rotinas.length===1,routineMode=s.kind==='routine';
  s.ri ||=0;s.wi ||=0;s.selected ||= [];
  const exercises = planExercises();
  const emptyState = exercises.length === 0 ? `
    <div class="simple-empty" style="grid-column: 1 / -1;">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 5v14M5 12h14"/></svg>
      <h3>Nenhum exercício ainda</h3>
      <p>Adicione o primeiro exercício para começar a montar o treino</p>
      <div class="planner-actions">
        ${planButton('add-ex', r.tipo==='corrida' ? '＋ Adicionar bloco' : '＋ Adicionar exercício')}
        ${r.tipo!=='corrida' ? planButton('open-picker', 'Adicionar da biblioteca') : ''}
      </div>
    </div>` : '';
  
  return `<section class="planner planner-simple"><fieldset ${planBusy?'disabled':''}>
    <header class="simple-header">
      <div class="planner-header" style="padding:0;margin:0;">
        <div><span class="coach-eyebrow">${s.kind==='model'?'MODELO DE TREINO':'TREINO DO ALUNO'}</span><h2>${s.kind==='model'?'Montar modelo':'Montar treino'}</h2>${s.student?'<p class="mu">'+esc(D.perfis[s.student]?.n||s.student)+'</p>':''}</div>
        ${planButton('close','Voltar')}
      </div>
      ${s.kind==='apply'?`<div class="planner-tabs">${s.students.filter(u=>!s.done?.includes(u)).map(u=>planButton('student',esc(D.perfis[u]?.n||u),`data-id="${esc(u)}" aria-pressed="${u===s.student}"`)).join('')}</div>`:''}
      ${!single?`<div class="planner-tabs">${m.rotinas.map((rt,i)=>planButton('session',esc(rt.n||'Treino '+(i+1)),`data-i="${i}" aria-pressed="${i===s.ri}"`)).join('')}</div>`:''}
      <div class="simple-basics">${s.kind==='model'&&single?planField('Nome do modelo','simple-model','n',m.n):planField('Nome do treino','routine','n',r.n)}${planSelect('Dia da semana','routine','diaSemana',r.diaSemana,DIAS_SEMANA)}</div>
      ${s.kind==='apply'?planSelect('Aplicar como','routine','substitui',r.substitui||'',[['','Adicionar novo treino'],...rts(s.student).map(rt=>[rt.id,'Substituir: '+rt.n])]):''}
      ${r.semanas.length>1?`<div class="simple-week">${planSelect('Semana em edição','simple-week','index',s.wi,r.semanas.map((_,i)=>[i,'Semana '+(i+1)]))}</div>`:''}
    </header>
    <div class="simple-main">
      <div class="simple-exercises">
        <div class="simple-section-heading"><h3>Exercícios</h3>${planButton('advanced-editor','Configurações adicionais')}</div>
        <p class="simple-help">Preencha as séries abaixo. Carga e esforço podem ser ajustados para cada aluno.</p>
        ${exercises.map((x,i)=>planSimpleExerciseHTML(x,i,r)).join('')}
        ${emptyState}
        <div class="planner-actions" style="margin-top:24px;padding-top:16px;border-top:1px solid var(--ln);">${planButton('add-ex',r.tipo==='corrida'?'＋ Adicionar bloco':'＋ Adicionar exercício')}${r.tipo!=='corrida'?planButton('open-picker','Adicionar da biblioteca'):''}</div>
        <datalist id="planExerciseList">${BANCO_EXER.map(x=>`<option value="${esc(x.n)}">${esc(x.m||'')}</option>`).join('')}</datalist>
      </div>
      <aside class="simple-sidebar">${planVolumePanelHTML()}</aside>
    </div>
    <footer class="simple-footer">
      <div class="simple-save" style="padding:0;margin:0;background:none;border:none;justify-content:space-between;">
        <span class="mu" role="status" data-plan-status>Rascunho · ainda não liberado</span>
        <div class="planner-actions">${routineMode?planButton('apply-current-routine','Aplicar treino ao aluno'):s.kind==='model'?planButton('apply-current-model','Aplicar a aluno(s)'):''}${planButton('save-draft','Salvar rascunho')}${planButton('review',s.kind==='model'?'Revisar modelo':'Revisar treino')}</div>
      </div>
    </footer>
  </fieldset></section>
  <div id="planToastContainer" aria-live="polite" aria-atomic="true"></div>
  <div id="modalPlanExSearch" hidden></div>`;
}
function planAdvancedEditorHTML() {
  const s=planState,m=planCurrentModel(),r=planCurrentRoutine();
  s.ri ||= 0;s.wi ||=0;s.selected ||= [];
  if(s.review) return planReviewHTML();
  const routineMode=s.kind==='routine';
  return `<section class="planner plan-editor"><fieldset ${planBusy?'disabled':''}><div class="planner-header"><div><span class="coach-eyebrow">${s.kind==='apply'?'ADAPTAÇÃO INDIVIDUAL':routineMode?'PRESCRIÇÃO INDIVIDUAL':'MODELO REUTILIZÁVEL'}</span><h2>${esc(m.n||r.n||'Montar treino')}</h2></div>${planButton('close','Voltar e guardar rascunho')}</div>
    ${s.kind==='apply'?`<div class="plan-note">Adapte cada aluno antes de liberar. O modelo original permanece preservado.</div><div class="planner-tabs">${s.students.filter(u=>!s.done?.includes(u)).map(u=>planButton('student',esc(D.perfis[u]?.n||u),`data-id="${esc(u)}" aria-pressed="${u===s.student}"`)).join('')}</div>`:''}
    ${routineMode?'':`<div class="planner-grid">${planField('Nome do modelo / programa','model','n',m.n)}</div><details class="plan-settings"><summary>Detalhes do modelo <small>Descrição, pasta e classificação</small></summary><div class="planner-grid">${planField('Descrição','model','resumo',m.resumo)}${planField('Pasta','model','pasta',m.pasta)}${planSelect('Objetivo','model','objetivo',m.objetivo||'',['','Geral','Hipertrofia','Força','Condicionamento'])}${planSelect('Nível','model','nivel',m.nivel||'',['','Iniciante','Intermediário','Avançado'])}${planSelect('Frequência semanal','model','dias',m.dias||'',['',1,2,3,4,5,6,7])}${planSelect('Equipamentos','model','equipamentos',m.equipamentos||'',['','Academia','Casa · peso corporal/elástico'])}</div></details>`}
    <div class="planner-tabs">${m.rotinas.map((rt,i)=>planButton('session',esc(rt.n||'Sessão '+(i+1)),`data-i="${i}" aria-pressed="${i===s.ri}"`)).join('')}${!routineMode?planButton('add-session','＋ Sessão')+'<details class="plan-tools"><summary>Opções da sessão</summary><div class="planner-actions">'+planButton('duplicate-session','Duplicar sessão')+planButton('remove-session','Remover sessão')+'</div></details>':''}</div>
    <div class="planner-grid">${planField('Nome da sessão','routine','n',r.n)}${planSelect('Modalidade','routine','tipo',r.tipo,[['musculacao','Musculação'],['corrida','Corrida']])}${planSelect('Dia da semana','routine','diaSemana',r.diaSemana,DIAS_SEMANA)}</div><details class="plan-settings"><summary>Agenda e equipamentos <small>Início, término e revisão</small></summary><div class="planner-grid">${planField('Início do bloco','routine','inicio',r.inicio||'','date')}${planField('Fim do bloco','routine','fim',r.fim||'','date')}${planField('Revisar em','routine','revisao',r.revisao||'','date')}${planField('Equipamentos disponíveis','routine','equipamentos',r.equipamentos||'')}</div></details>
    ${s.kind==='apply'?planSelect('Destino desta sessão','routine','substitui',r.substitui||'',[['','Adicionar nova ficha'],...rts(s.student).map(rt=>[rt.id,'Substituir: '+rt.n])]):''}
    <details class="plan-settings"><summary>Planejamento por semanas <small>Semana ${s.wi+1} de ${r.semanas.length}</small></summary><p class="mu">As semanas avançam a partir da data de início. Sem data de fim, a última semana continua disponível.</p><div class="planner-tabs">${r.semanas.map((_,i)=>planButton('week','Semana '+(i+1),`data-i="${i}" aria-pressed="${i===s.wi}"`)).join('')}${planButton('add-week','＋ Copiar semana atual')}${r.semanas.length>1?planButton('remove-week','Remover esta semana'):''}</div></details>
    <div class="plan-layout"><div><div class="planner-header plan-ex-heading"><h3>Exercícios</h3><details class="plan-tools"><summary>Editar em lote</summary><div class="plan-note"><b>${s.selected.length} exercício(s) selecionado(s)</b><div class="planner-actions">${planField('Descanso (s)','batch','rest',s.batchRest??90,'number','min="0"')}${planField('RPE','batch','rpe',s.batchRpe??8,'number','min="1" max="10" step="0.5"')}${planButton('batch-rest','Aplicar descanso')}${planButton('batch-rpe','Aplicar RPE')}</div></div></details></div>
    ${planExercises().map((x,i)=>planExerciseHTML(x,i,r)).join('')||'<p>Nenhum exercício. Adicione o primeiro abaixo.</p>'}${planButton('add-ex','＋ Adicionar '+(r.tipo==='corrida'?'bloco':'exercício'))}
    </div><aside class="plan-aside"><details class="plan-settings"><summary>Resumo e histórico <small>Volume, contexto e versões</small></summary>${planContextHTML(s.student)}<h3>Semana ${s.wi+1} · sessão</h3>${planStatsHTML([{ex:planExercises()}])}<h3>Programa na semana</h3>${planStatsHTML(m.rotinas,s.wi)}${r.versoes?.length?`<details><summary>Versões anteriores (${r.versoes.length})</summary>${r.versoes.map((v,i)=>`<p>${esc(v.em||'Versão anterior')} ${planButton('restore-version','Usar como rascunho',`data-i="${i}"`)}</p>`).join('')}</details>`:''}</details></aside></div>
    <datalist id="planExerciseList">${BANCO_EXER.map(x=>`<option value="${esc(x.n)}">${esc(x.m||'')}</option>`).join('')}</datalist>
    <div class="plan-savebar"><span class="mu" role="status" data-plan-status>Rascunho em edição · ainda não liberado</span><div class="planner-actions">${!routineMode&&s.kind==='model'?planButton('apply-current-model','Aplicar a aluno(s)'):routineMode?planButton('apply-current-routine','Aplicar treino ao aluno'):''}${planButton('save-draft','Salvar rascunho')}${routineMode?'':planButton('review','Revisar treino')}</div></div></fieldset></section>`;
}
function planValidate(model, requireDates=false) {
  const errors=[],warnings=[];
  if(!model.rotinas?.length) errors.push('Adicione pelo menos uma sessão.');
  for(const [ri,r] of model.rotinas.entries()) {
    const prefix='Sessão '+(ri+1);
    if(!r.n?.trim()) errors.push(prefix+': informe o nome.');
    if(r.inicio&&r.fim&&r.fim<r.inicio) errors.push(prefix+': fim anterior ao início.');
    if(requireDates&&r.semanas.length>1&&!r.inicio) errors.push(prefix+': informe a data de início para distribuir as semanas.');
    if(r.semanas.length>52) errors.push(prefix+': limite de 52 semanas.');
    for(const [wi,w] of r.semanas.entries()) {
      const label=prefix+', semana '+(wi+1);
      if(!w.ex.length) errors.push(label+': adicione exercícios.');
      const names=new Set(); let block=0;
      for(const x of w.ex) {
        if(!x.e?.trim()) errors.push(label+': exercício sem nome.');
        if(names.has(norm(x.e||''))) warnings.push(label+': '+x.e+' aparece mais de uma vez.');
        names.add(norm(x.e||''));block=x.liga?block+1:1;
        if(block>3) errors.push(label+': um bloco pode ter até três exercícios.');
        if(r.tipo==='corrida') {if(!x.dist?.trim()) errors.push(label+': informe distância ou tempo.');continue;}
        if(!x.s?.length) errors.push(label+': '+x.e+' está sem séries.');
        if(!Number.isFinite(planNum(x.descanso))||planNum(x.descanso)<0) errors.push(label+': descanso inválido.');
        if(x.v && !/^https?:\/\//i.test(x.v)) errors.push(label+': use um link de vídeo http(s).');
        for(const st of x.s||[]) {
          if(!String(st.r||'').trim()) errors.push(label+': preencha a meta de repetições ou tempo.');
          if(!Number.isFinite(planNum(st.kg))||planNum(st.kg)<0) errors.push(label+': carga inválida.');
          for(const [key,min,max] of [['rpe',1,10],['rir',0,10]]) if(st[key]!==''&&st[key]!=null&&(!Number.isFinite(planNum(st[key]))||planNum(st[key])<min||planNum(st[key])>max)) errors.push(label+': '+key.toUpperCase()+' inválido.');
        }
        for(const a of x.alternativas||[]) if(!a.e?.trim()||!Number.isFinite(planNum(a.kg))||planNum(a.kg)<0) errors.push(label+': complete nome e carga da alternativa.');
        if(x.progressao?.enabled&&(!(planNum(x.progressao.incremento)>0)||!(planNum(x.progressao.rpeMax)>=1&&planNum(x.progressao.rpeMax)<=10))) errors.push(label+': parâmetros de progressão inválidos.');
      }
    }
  }
  return {errors:[...new Set(errors)],warnings:[...new Set(warnings)]};
}
function planStudentPreview(model) {
  return model.rotinas.map(r=>`<section class="review-session"><header><h3>${esc(r.n||'Treino sem nome')}</h3><p class="mu">${esc(r.diaSemana)}${r.inicio?' · A partir de '+esc(r.inicio):''}${r.fim?' · Até '+esc(r.fim):''}</p></header>${r.semanas.map((w,wi)=>`<section class="review-week">${r.semanas.length>1?'<h4>Semana '+(wi+1)+'</h4>':''}${w.ex.map((x,i)=>`<article class="review-ex"><h4><span>${i+1}</span> ${esc(x.e)}</h4>${x.liga?'<p class="mu">Em sequência com o exercício anterior</p>':''}${r.tipo==='corrida'?`<p>${esc(x.dist||'')} · ${esc(x.zona||'')}</p>`:`<p class="mu">${Number(x.descanso??90)>0?'Descanso: '+esc(String(x.descanso??90))+' s':'Sem descanso'}</p><table class="review-series"><thead><tr><th>Série</th><th>Carga</th><th>Reps / tempo</th><th>Esforço</th></tr></thead><tbody>${(x.s||[]).map((st,si)=>`<tr><td>${si+1}${st.t==='A'?'<small>Aquecimento</small>':st.t==='D'?'<small>Redução</small>':''}</td><td>${esc(String(st.kg??0))} kg</td><td>${esc(String(st.r||'—'))}</td><td>${[st.rpe?'RPE '+esc(String(st.rpe)):'',st.rir!==''&&st.rir!=null?'RIR '+esc(String(st.rir)):''].filter(Boolean).join('<br>')||'—'}</td></tr>`).join('')}</tbody></table>`}${x.instrucao?'<p class="review-instruction">'+esc(x.instrucao)+'</p>':''}${x.alternativas?.length?'<p class="mu">Alternativas: '+x.alternativas.map(a=>esc(a.e)).join(', ')+'</p>':''}</article>`).join('')}</section>`).join('')}</section>`).join('');
}
function planReviewHTML() {
  const s=planState,models=s.kind==='apply'?s.students.filter(u=>!s.done?.includes(u)).map(u=>[u,s.copies[u]]):[[s.student,planCurrentModel()]];
  const results=models.map(([u,m])=>({u,m,...planValidate(m,s.kind!=='model')}));
  const missingName=s.kind==='model'&&!planCurrentModel().n.trim();
  const hasErrors=results.some(r=>r.errors.length)||missingName;
  return `<section class="planner plan-review"><header><span class="coach-eyebrow">REVISÃO DA FICHA</span><h2>${s.kind==='model'?'Revisar modelo':'Revisar treino'}</h2><p class="mu">Confira a prescrição organizada por exercício, na ordem do treino.</p></header>${missingName?'<p class="plan-warning" role="alert">Informe o nome do modelo antes de salvar.</p>':''}${results.map(({u,m,errors,warnings})=>`<section class="review-recipient"><h3>${esc(u?D.perfis[u]?.n||u:m.n)}</h3>${errors.map(t=>'<p class="plan-warning" role="alert">'+esc(t)+'</p>').join('')}${warnings.length?'<details class="plan-note"><summary>Pontos para conferir ('+warnings.length+')</summary>'+warnings.map(t=>'<p>'+esc(t)+'</p>').join('')+'</details>':''}${s.kind==='apply'?m.rotinas.map(r=>{const old=rts(u).find(rt=>String(rt.id)===String(r.substitui));return `<p class="review-destination">${old?'Substituir '+esc(old.n)+' por '+esc(r.n)+'. A ficha anterior será guardada no histórico de versões.':'Adicionar '+esc(r.n)+' como novo treino.'}</p>`;}).join(''):''}${planStudentPreview(m)}<details class="plan-note"><summary>Resumo técnico para o treinador</summary>${m.rotinas.map(r=>r.semanas.map((w,i)=>'<h4>'+esc(r.n)+' · Semana '+(i+1)+'</h4>'+(r.tipo==='corrida'?'<p>Treino de corrida</p>':planStatsHTML([{ex:w.ex}]))).join('')).join('')}</details></section>`).join('')}<footer class="plan-savebar"><span role="status" data-plan-status>${hasErrors?'Corrija os campos indicados antes de salvar.':planBusy?'Salvando…':s.kind==='model'?'O modelo ficará na sua biblioteca.':'Ao salvar, o treino ficará disponível para o aluno.'}</span><div class="planner-actions">${planButton('back-edit','Voltar à edição')}${planButton('commit',s.kind==='model'?'Salvar modelo':'Salvar e liberar treino',hasErrors||planBusy?'disabled':'')}</div></footer></section>
    <div id="planToastContainer" aria-live="polite" aria-atomic="true"></div>`;
}
function planUpdateRecipientPicker() {
  const query=norm(planState.recipientQuery||''),rows=[...document.querySelectorAll('[data-plan-recipient]')];let visible=0;
  rows.forEach(row=>{const match=!query||row.dataset.planRecipient.includes(query);row.classList.toggle('plan-filtered',!match);if(match)visible++;});
  const status=document.querySelector('[data-plan-recipient-status]');if(status)status.textContent=`Selecionados: ${planState.students.length} · Mostrando ${visible} de ${rows.length} alunos`;
  const empty=document.querySelector('[data-plan-recipient-empty]');if(empty)empty.classList.toggle('is-visible',visible===0);
}
function planChooseHTML() {
  const students=Object.entries(D.perfis||{}),query=norm(planState.recipientQuery||''),visible=students.filter(([,p])=>!query||norm(p.n).includes(query)).length;
  const emptyText=students.length?'Nenhum aluno encontrado. Limpe a busca ou tente outro nome.':'Cadastre um aluno antes de adaptar o modelo.';
  const isProgram = planState.isProgram;
  const sessCount = planState.model.rotinas?.length || 1;
  return `<section class="planner plan-recipient-picker"><h2>${isProgram ? 'Aplicar programa' : 'Adaptar'} ${esc(planState.model.n)}</h2><p>${isProgram 
    ? `Este programa tem <b>${sessCount} sessões</b>. Selecione os alunos para receber o programa completo (todas as sessões serão criadas).`
    : 'Selecione os alunos. Cada um terá uma cópia independente para revisão.'}</p><label class="plan-recipient-search">Buscar aluno<input class="t" type="search" data-plan-scope="recipient-filter" aria-controls="planRecipientList" placeholder="Digite o nome do aluno" value="${esc(planState.recipientQuery||'')}"></label><p class="mu" data-plan-recipient-status role="status" aria-live="polite">Selecionados: ${planState.students.length} · Mostrando ${visible} de ${students.length} alunos</p><div class="plan-recipient-list" id="planRecipientList" role="group" aria-label="Alunos">${students.map(([u,p])=>`<label class="plan-check plan-note${query&&!norm(p.n).includes(query)?' plan-filtered':''}" data-plan-recipient="${esc(norm(p.n))}"><input type="checkbox" data-plan-scope="recipient" data-id="${esc(u)}" ${planState.students.includes(u)?'checked':''}><span>${esc(p.n)}</span></label>`).join('')}</div><p class="plan-note plan-recipient-empty${visible?'':' is-visible'}" data-plan-recipient-empty role="status">${emptyText}</p><div class="planner-actions">${planButton('prepare-apply',isProgram?'Aplicar programa completo':'Preparar adaptações')}${planButton('close','Cancelar')}</div></section>
    <div id="planToastContainer" aria-live="polite" aria-atomic="true"></div>`;
}
function planCleanRoutine(r) {
  const out=planClone(r); delete out.substitui; delete out.rid;
  out.n=out.n.trim(); out.semanas.forEach(w=>w.ex.forEach(x=>{x.e=x.e.trim(); if(x.s) {x.descanso=planNum(x.descanso);x.s.forEach(st=>{st.kg=planNum(st.kg);});}}));
  out.ex=planClone(out.semanas[0].ex);return out;
}
function planWithVersion(next,old) {
  if(!old) return {...next,version:1,updatedAt:new Date().toISOString()};
  const snapshot=planClone(old);delete snapshot.versoes;
  return {...next,id:old.id,version:(old.version||1)+1,updatedAt:new Date().toISOString(),versoes:[...(old.versoes||[]),{em:new Date().toISOString(),ficha:snapshot}]};
}
function planModelUpdateHTML(u,r) {
  const t=D.templates[r.modeloOrigem];
  if(!t || (t.version||1)<=(r.modeloVersao||1))return '';
  return `<div class="planner plan-note">Há uma versão mais recente de ${esc(t.n)}. Suas adaptações atuais permanecem até você revisar e liberar.${planButton('update-model','Revisar atualização do modelo',`data-id="${esc(r.modeloOrigem)}" data-user="${esc(u)}"`)}</div>`;
}
async function planCommit() {
  const s=planState;
  if(!s.review||planBusy) return;
  const targets=s.kind==='apply'?s.students.filter(u=>!s.done?.includes(u)):[s.student];
  const models=s.kind==='apply'?targets.map(u=>s.copies[u]):[s.model];
  if(models.some(m=>planValidate(m,s.kind!=='model').errors.length)) return;
  planBusy=true;viewC();
  showToast(s.kind==='model' ? 'Salvando modelo…' : 'Liberando treino…', 'saving', 10000);
  try {
    if(s.kind==='model') {
      if(!s.model.n.trim()) throw new Error('Informe o nome do modelo.');
      const id=s.id || planId(), model={...planClone(s.model),rotinas:s.model.rotinas.map(planCleanRoutine)};
      model.ex=planClone(model.rotinas[0].ex); model.version=(D.templates[id]?.version||0)+1;
      if(!await savePartial('templates',id,model)) throw new Error('O modelo não foi salvo. Seu rascunho foi mantido.');
      D.templates[id]=model;
    } else {
      const failures=[];s.done ||= [];
      for(const u of targets) {
        if(!D.perfis[u]) {failures.push(u);continue;}
        const m=s.kind==='apply'?s.copies[u]:s.model, current=rts(u), used=new Set();
        let next=planClone(current);
        const prepared=[];let invalid=false;
        for(const r of m.rotinas) {
          const target=s.kind==='routine'?r.id:r.substitui;
          if(target&&(used.has(String(target))||!current.some(rt=>String(rt.id)===String(target)))) {invalid=true;break;}
          if(target) used.add(String(target));
          const old=target?current.find(rt=>String(rt.id)===String(target)):null;
          const clean=planCleanRoutine(r);delete clean.versoes;
          clean.id=old?.id || r.deliveryId || (r.deliveryId=planId());delete clean.deliveryId;
          if(s.kind==='apply'){clean.modeloOrigem=s.id;clean.modeloVersao=m.version||1;clean.modeloSessao=m.rotinas.indexOf(r);}
          prepared.push(planWithVersion(clean,old));
        }
        if(invalid) {failures.push(u);continue;}
        prepared.forEach(r=>{const ix=next.findIndex(rt=>String(rt.id)===String(r.id));if(ix<0)next.push(r);else next[ix]=r;});
        const payload={...(D.rotinas[u]||{}),rt:next};
        if(await savePartial('rotinas',u,payload)) {D.rotinas[u]=payload;s.done.push(u);} else failures.push(u);
      }
      if(failures.length) throw new Error('Não foi possível liberar para: '+failures.map(u=>D.perfis[u]?.n||u).join(', ')+'. Confira os destinos e tente novamente; os alunos já salvos não serão repetidos.');
      if(s.kind==='apply'&&s.id) registrarModeloRecente(s.id);
    }
    planRemoveDraft();planState=null;ed=null;edTpl=null;alunoParaModelo=null;
    showToast(s.kind==='model' ? 'Modelo salvo com sucesso' : 'Fichas liberadas para os alunos', 'saved', 4000);
  } catch(error) {planSaveDraft();showToast(error.message || 'Falha ao salvar. Rascunho mantido.', 'error', 6000);}
  finally {planBusy=false;viewC();}
}
function planAvailableRoutine(r,date) {
  if(r.inicio&&date<r.inicio || r.fim&&date>r.fim) return false;
  return true;
}
function planResolveRoutine(r,date) {
  if(!r.semanas?.length) return r;
  const days=r.inicio?Math.floor((Date.parse(date+'T12:00:00Z')-Date.parse(r.inicio+'T12:00:00Z'))/86400000):0;
  const wi=Math.max(0,Math.min(r.semanas.length-1,Math.floor(days/7)));
  return {...r,semanaAtual:wi+1,ex:r.semanas[wi].ex};
}
function planProgression(u,x) {
  const cfg=x.progressao;
  if(!cfg?.enabled) return {reason:'Progressão desativada para este exercício.'};
  const last=hist(u).find(w=>w.ex?.some(e=>norm(e.e)===norm(x.e)));
  const done=last?.ex.find(e=>norm(e.e)===norm(x.e))?.s?.filter(s=>s.t!=='A')||[];
  const target=(x.s||[]).filter(s=>s.t!=='A');
  if(!target.length||done.length!==target.length||!done.every(planHasRecordedSet)) return {reason:'Faltam séries de trabalho concluídas na última sessão.'};

  const mode = cfg.mode || 'strict';
  const inc = planNum(cfg.incremento) || 1;

  if (mode === 'auto') {
    const lastSet = done[done.length - 1];
    const lastRpe = planNum(lastSet?.rpef);
    const lastRir = planNum(lastSet?.rirf);
    const rpeOk = lastRpe >= 1 && lastRpe <= 7;
    const rirOk = lastRir >= 2;
    if (!rpeOk && !rirOk) {
      return {reason:`Última série: RPE ${lastRpe||'—'} / RIR ${lastRir||'—'} → precisa RPE ≤ 7 ou RIR ≥ 2 para progredir.`};
    }
    const values = done.map(st => Math.round((planNum(st.kg) + inc) * 100) / 100);
    if (target.every((st,i) => planNum(st.kg) >= values[i])) return {reason:'A sugestão desta sessão já foi aplicada.'};
    return {values, reason:`Última série RPE ${lastRpe} / RIR ${lastRir} → pronto para +${inc} kg.`};
  }

  const ready = target.every((s,i) => {
    const match = String(s.r||'').trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    return match && planNum(done[i].rf) >= Number(match[2]||match[1]) && done[i].rpef!=='' && done[i].rpef!=null && planNum(done[i].rpef) >= 1 && planNum(done[i].rpef) <= planNum(cfg.rpeMax) && planNum(done[i].kg) > 0;
  });
  if (!ready) return {reason:'A última sessão ainda não atingiu todas as metas de repetições e RPE.'};
  if (!(inc > 0)) return {reason:'Configure um incremento válido.'};
  const values = done.map(st => Math.round((planNum(st.kg) + inc) * 100) / 100);
  if (target.every((st,i) => planNum(st.kg) >= values[i])) return {reason:'A sugestão desta sessão já foi aplicada.'};
  return {values, reason:'Todas as séries concluídas no topo da faixa, com RPE dentro do limite; incremento de ' + inc + ' kg.'};
}
function planProgressionHTML(u,r) {
  if(r.tipo==='corrida') return '';
  const actual=planResolveRoutine(r,hoje());
  const rows=actual.ex.map((x,i)=>{if(!x.progressao?.enabled)return '';const p=planProgression(u,x);return `<div class="plan-note"><b>${esc(x.e)}</b><p>${esc(p.reason)}</p>${p.values?`<p>Novas cargas: ${p.values.join(' / ')} kg</p>${planButton('progress','Aprovar este exercício',`data-user="${esc(u)}" data-id="${esc(String(r.id))}" data-x="${i}"`)}`:''}</div>`;}).join('');
  return rows?'<section class="planner"><h4>Progressão para revisão</h4>'+rows+'</section>':'';
}
function planStudentExtras(x,xi) {
  return `${x.instrucao?'<p class="plan-note">'+esc(x.instrucao)+'</p>':''}${x.originalExercicio?'<p class="mu">Substituição de '+esc(x.originalExercicio)+'</p>':''}${x.alternativas?.length?`<div class="plan-substitute"><label>Alternativa autorizada<select data-plan-student="${xi}" ${(x.s||[]).some(planHasRecordedSet)?'disabled':''}><option value="">Exercício original</option>${x.alternativas.map((a,i)=>`<option value="${i}" ${x.alternativaIndex===i?'selected':''}>${esc(a.e)}</option>`).join('')}</select></label><small>Escolha antes de concluir as séries. A troca reinicia os campos desta execução.</small></div>`:''}`;
}
function planRender(){viewC();}
// Remember the expanded exercise when a field or action rebuilds the editor.
document.addEventListener('toggle',event=>{
 const el=event.target;
 if(!planState || !el.matches?.('[data-plan-ex]') || !el.isConnected)return;
 if(el.open)planState.openExercise=Number(el.dataset.planEx);
 else if(planState.openExercise===Number(el.dataset.planEx))planState.openExercise=-1;
},true);
document.addEventListener('input',planHandleInput);
document.addEventListener('change',planHandleInput);
function planHandleInput(event) {
  const el=event.target;
  if(el.dataset.planStudent!==undefined) {
    if(event.type!=='change'||!W)return;
    const i=Number(el.dataset.planStudent),x=W.ex[i];if(!x||x.s.some(planHasRecordedSet))return;
    x.prescricaoOriginal ||= {e:x.e,v:x.v, s:planClone(x.s)};
    const original=x.prescricaoOriginal, a=el.value===''?null:x.alternativas[Number(el.value)];
    x.e=a?.e||original.e;x.v=a?linkDaBiblioteca(a.e):original.v;x.s=planClone(original.s);
    x.s.forEach(st=>{st.kg=a?planNum(a.kg):st.kg;st.rf='';st.rpef='';st.done=false;});
    if(a){x.originalExercicio=original.e;x.alternativaIndex=Number(el.value);}else{delete x.originalExercicio;delete x.alternativaIndex;}
    saveActiveWorkout();renderW();return;
  }
  const scope=el.dataset.planScope;if(!scope||!coachView||planBusy)return;
  const field=el.dataset.planField,value=el.type==='checkbox'?el.checked:el.value;
  if(scope==='exercise'&&field==='e'&&event.type==='input'){planShowExerciseSuggestion(el,value);}
  if(scope==='filter'){planFilters[field]=value;const out=$('planLibraryResults');if(out)out.innerHTML=planLibraryCards();return;}
  if(!planState)return;
  if(scope==='pick-search'){planState.picker.query=value;$('planPickerResults').innerHTML=planPickerResults();return;}
  if(scope==='replacement-filter'){
    planState.replacement[field]=value;
    const results=$('planReplacementResults');if(results)results.innerHTML=planReplacementResults();
    return;
  }
  if(scope==='recipient-filter'){planState.recipientQuery=value;planUpdateRecipientPicker();return;}
  if(scope==='pick-ex'){if(event.type!=='change')return;const ids=planState.picker.ids,i=Number(el.dataset.i);if(value&&!ids.includes(i))ids.push(i);if(!value)planState.picker.ids=ids.filter(n=>n!==i);$('planPickerResults').innerHTML=planPickerResults();return;}
  if(scope==='pick-history'){if(event.type!=='change')return;const ids=planState.picker.historyIds||[],i=Number(el.dataset.idx);if(value&&!ids.includes(i))ids.push(i);if(!value)planState.picker.historyIds=ids.filter(n=>n!==i);planState.picker.historyIds=ids;$('planPickerResults').innerHTML=planPickerHistoryResults(planState.student);return;}
  if(scope==='quick'){planState.quick||={};planState.quick[el.dataset.x]||={};planState.quick[el.dataset.x][field]=value;return;}
  if(scope==='recipient'){const set=new Set(planState.students);value?set.add(el.dataset.id):set.delete(el.dataset.id);planState.students=[...set];planUpdateRecipientPicker();return;}
  const r=planCurrentRoutine(),x=r.semanas[planState.wi].ex[Number(el.dataset.x)];
  if(scope==='simple-model'){const m=planCurrentModel();m.n=value;if(m.rotinas.length===1)m.rotinas[0].n=value;}
  else if(scope==='simple-week'){planState.wi=Number(value);planState.selected=[];planSaveDraft();if(event.type==='change')planRender();return;}
  else if(scope==='model')planCurrentModel()[field]=value;
  else if(scope==='routine') {
    if(field==='tipo'&&r.tipo!==value) {
      if(event.type==='input')return;
      if(r.semanas.some(w=>w.ex.length)&&!confirm('Trocar a modalidade limpa os exercícios desta sessão no rascunho. Continuar?')){el.value=r.tipo;return;}
      r.semanas=[{ex:[]}];planState.wi=0;planState.selected=[];
    }
    r[field]=value;
  } else if(scope==='exercise') {
    x[field]=value;
    if(field==='e')delete planState.replacement;
    if(field==='e'&&event.type==='change'){const found=BANCO_EXER.find(b=>norm(b.n)===norm(value));if(found){x.m=found.m;x.v=found.v||'';}}
  } else if(scope==='series') x.s[Number(el.dataset.s)][field]=value;
  else if(scope==='alternative') x.alternativas[Number(el.dataset.a)][field]=value;
  else if(scope==='progression'){
    x.progressao||={incremento:1,rpeMax:8,mode:'strict'};
    if(field==='enabled') x.progressao[field]=value==='yes';
    else if(field==='mode') x.progressao[field]=value;
    else x.progressao[field]=planNum(value);
  }
  else if(scope==='selection'){const set=new Set(planState.selected);value?set.add(Number(el.dataset.x)):set.delete(Number(el.dataset.x));planState.selected=[...set];}
  else if(scope==='batch')planState[field==='rest'?'batchRest':'batchRpe']=value;
  planState.review=false;planSaveDraft();
  if(event.type==='change'&&(scope==='series'||(scope==='exercise'&&field==='e'))){const box=document.querySelector('[data-history-x="'+el.dataset.x+'"]');if(box){const wasOpen=!!box.querySelector('details[open]');box.innerHTML=planLastExecutionHTML(x);if(wasOpen&&box.querySelector('details'))box.querySelector('details').open=true;}}
  if(event.type==='change'&&(scope==='selection'||(scope==='exercise'&&field==='liga')||(scope==='routine'&&field==='tipo')))planRender();
}

function planShowExerciseSuggestion(input,query) {
  const target=input.parentElement?.querySelector('[data-exercise-suggestion]');
  if(!target)return;
  const term=norm(query),match=term.length>=2?BANCO_EXER.find(item=>norm(item.n).includes(term)||norm(item.m).includes(term)):null;
  target.hidden=!match;
  target.innerHTML=match?'<button type="button" data-exercise-suggestion-pick data-name="'+esc(match.n)+'"><b>'+esc(match.n)+'</b><small>'+esc(match.m||'')+'</small></button>':'';
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-exercise-suggestion-pick]');
  if(!button)return;
  const input=button.closest('.simple-ex-name')?.querySelector('[data-plan-field="e"]');
  if(!input)return;
  input.value=button.dataset.name;
  input.dispatchEvent(new Event('change',{bubbles:true}));
});
window.addEventListener('beforeunload',()=>{if(planState)planSaveDraft();});

// Close preset menus when clicking outside
document.addEventListener('click', event => {
  if (!event.target.closest('.preset-menu') && !event.target.closest('[data-plan="open-presets"]')) {
    document.querySelectorAll('.preset-menu.open').forEach(m => m.classList.remove('open'));
    document.querySelectorAll('[data-plan="open-presets"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  }
});

document.addEventListener('click',async event=>{
  const b=event.target.closest('[data-plan]');if(!b||!coachView||planBusy)return;
  event.preventDefault();
  try{await planAction(b.dataset.plan,b.dataset);}catch(error){mostrarAviso(error.message||'Não foi possível concluir.');}
});
async function planAction(action,d={}) {
  if(action==='apply-current-routine') {
    if(!planState||planState.kind!=='routine')return;
    planState.review=true;planRender();return;
  }
  if(action==='apply-current-model') {
    if(!planState||planState.kind!=='model')return;
    planState.kind='choose';planState.students=alunoParaModelo?[alunoParaModelo]:[];planState.update=false;
    planState.isProgram=planState.model.rotinas.length>1;planState.review=false;
    open=null;coachTab='treinos';planRender();return;
  }
  if(action==='open-picker'){planState.picker={query:'',ids:[]};planRender();return;}
  if(action==='replace-ex'){
    const index=Number(d.x),x=planExercises()[index];if(!x)return;
    const source=BANCO_EXER.find(item=>norm(item.n)===norm(x.e));
    planState.replacement={index,query:'',muscle:x.m||source?.m||''};planRender();
    document.querySelector('.plan-swap-panel [data-plan-field="query"]')?.focus({preventScroll:true});return;
  }
  if(action==='replace-cancel'){delete planState.replacement;planRender();return;}
  if(action==='replace-use'){
    const x=planExercises()[planState.replacement?.index],replacement=BANCO_EXER[Number(d.choice)];
    if(!x||!replacement)return;
    x.e=replacement.n;x.m=replacement.m||'';x.v=replacement.v||'';
    delete planState.replacement;planState.review=false;planSaveDraft();planRender();return;
  }
  if(action==='replace-save'||action==='replace-unsave'){
    const state=planState.replacement,source=planReplacementSource();
    const candidate=d.name;
    if(!state||!source||!BANCO_EXER.some(item=>norm(item.n)===norm(candidate)))return;
    const key=slugify(source.n),base=D.biblioteca?.[key]||source;
    const existing=base.substituicoes||[];
    const names=action==='replace-save'
      ? [...existing.filter(name=>norm(name)!==norm(candidate)),BANCO_EXER.find(item=>norm(item.n)===norm(candidate)).n]
      : existing.filter(name=>norm(name)!==norm(candidate));
    const next={...base};
    if(names.length)next.substituicoes=names;else delete next.substituicoes;
    planBusy=true;planRender();
    try{
      if(!await savePartial('biblioteca',key,next))throw new Error('Não foi possível salvar a substituição.');
      montarBanco();
    }catch(error){mostrarAviso(error.message||'Não foi possível salvar a substituição.');}
    finally{planBusy=false;planSaveDraft();planRender();}
    return;
  }
  if(action==='cancel-picker'){delete planState.picker;planRender();return;}
  if(action==='confirm-picker'){
    const picker = planState.picker;
    const studentId = planState.student;
    let added = 0;
    
    // Library exercises
    const libSelected = picker.ids.map(i=>BANCO_EXER[i]).filter(Boolean);
    libSelected.forEach(item=>{
      const x=novoEx();
      Object.assign(x,{e:item.n,m:item.m||'',v:item.v||''});
      planExercises().push(x);
      added++;
    });
    
    // History exercises
    if (studentId && picker.historyIds?.length) {
      const history = hist(studentId) || [];
      const exerciseMap = new Map();
      for (const workout of history) {
        if (!workout.ex) continue;
        for (const ex of workout.ex) {
          if (!ex.e) continue;
          const key = norm(ex.e);
          if (!exerciseMap.has(key)) {
            exerciseMap.set(key, {
              name: ex.e,
              muscle: ex.m || BANCO_EXER.find(b=>norm(b.n)===norm(ex.e))?.m || '',
              lastLoad: ex.s?.find(s=>s.t!=='A' && s.rf!==undefined && s.rf!=='')?.rf || ex.s?.[0]?.kg || 0,
              lastReps: ex.s?.find(s=>s.t!=='A')?.r || '',
            });
          }
        }
      }
      const exercises = Array.from(exerciseMap.values())
        .sort((a,b) => b.frequency - a.frequency || (b.lastDate || '').localeCompare(a.lastDate || ''));
      
      picker.historyIds.forEach(idx => {
        const ex = exercises[idx];
        if (!ex) return;
        const x = novoEx();
        Object.assign(x, {
          e: ex.name,
          m: ex.muscle,
          v: BANCO_EXER.find(b=>norm(b.n)===norm(ex.name))?.v || '',
          // Pre-fill first series with last recorded load
          s: [{...novaSerie(), kg: ex.lastLoad || 0, r: ex.lastReps || '10', rpe: '8', rir: '2'}]
        });
        planExercises().push(x);
        added++;
      });
    }
    
    if (!added) { mostrarAviso('Selecione pelo menos um exercício.'); return; }
    delete planState.picker;
    planSaveDraft();
    planRender();
    showToast(`${added} exercício${added>1?'s':''} adicionado${added>1?'s':''}`, 'saved', 2000);
    return;
  }
  if(action==='library-tab'){planFilters.source=d.id;planFilters.favorite=false;planRender();return;}
  if(action==='new-model'){planOpenModel();return;}
  if(action==='edit-model'||action==='copy-model'){planOpenModel(d.id,action==='copy-model');return;}
  if(action==='favorite'||action==='delete-model') {
    const t=D.templates[d.id];if(!t)return;
    if(action==='delete-model') {if(!confirm('Excluir este modelo? As fichas dos alunos serão preservadas.'))return;if(await savePartialDelete('templates',d.id))delete D.templates[d.id];}
    else {const next={...t,favorito:!t.favorito};if(await savePartial('templates',d.id,next))D.templates[d.id]=next;}
    planRender();return;
  }
  if(action==='save-program') {
    const routines=rts(d.user);if(!routines.length){mostrarAviso('Cadastre uma ficha antes de criar um programa.');return;}
    planOpenModel();planState.model={n:'Programa de '+(D.perfis[d.user]?.n||'treino'),rotinas:routines.map(r=>{const copy=planRoutine(r);delete copy.id;delete copy.versoes;delete copy.inicio;delete copy.fim;delete copy.revisao;return copy;})};planRender();return;
  }
  if(action==='apply-model'||action==='update-model') {
    if(planState)planSaveDraft();
    const t=obterTemplate(d.id);if(!t)return;
    planState={kind:'choose',id:d.id,model:planModel(t),update:action==='update-model',students:d.user?[d.user]:alunoParaModelo?[alunoParaModelo]:[]};open=null;coachTab='treinos';planRender();return;
  }
  if(action==='apply-program') {
    // Aplicar programa completo (todas as sessões) para um aluno
    if(planState)planSaveDraft();
    const t=obterTemplate(d.id);if(!t)return;
    if(!t.rotinas || t.rotinas.length < 2){ mostrarAviso('Este modelo tem apenas uma sessão. Use "Adaptar sessão".'); return; }
    planState={kind:'choose',id:d.id,model:planModel(t),update:false,isProgram:true,students:d.user?[d.user]:alunoParaModelo?[alunoParaModelo]:[]};open=null;coachTab='treinos';planRender();return;
  }
  if(action==='restore') {
    const saved=planReadDrafts()[d.id];if(!saved)return;
    if(planState)planSaveDraft();planState=saved;
    if(saved.kind==='routine'){open=saved.student;ed=saved.model.rotinas[0];saved.editor=ed;coachTab='alunos';profTab='treinos';}
    else {open=null;ed=null;coachTab='treinos';}
    planRender();return;
  }
  if(action==='discard') {if(!confirm('Descartar este rascunho local?'))return;const drafts=planReadDrafts();delete drafts[d.id];localStorage.setItem(planDraftKey(),JSON.stringify(drafts));planRender();return;}
  if(action==='progress') {
    const old=rts(d.user).find(r=>String(r.id)===d.id);if(!old)return;
    const next=planRoutine(old),actual=planResolveRoutine(next,hoje()),wi=(actual.semanaAtual||1)-1,x=next.semanas[wi].ex[Number(d.x)],p=planProgression(d.user,x);
    if(!p.values){mostrarAviso(p.reason);return;}
    let i=0;x.s.forEach(st=>{if(st.t!=='A')st.kg=p.values[i++];});next.ex=planClone(next.semanas[0].ex);
    const payload={...D.rotinas[d.user],rt:rts(d.user).map(r=>String(r.id)===d.id?planWithVersion(next,old):r)};
    planBusy=true;try{if(await savePartial('rotinas',d.user,payload))D.rotinas[d.user]=payload;}finally{planBusy=false;}planRender();return;
  }
  if(action==='progress-apply') {
    const s=planState; if(!s||!s.student) return;
    const m=planCurrentModel(), r=planCurrentRoutine(), ex=planExercises();
    const x=ex[Number(d.x)]; if(!x) return;
    const p=planProgression(s.student,x); if(!p.values){mostrarAviso(p.reason);return;}
    let idx=0; x.s.forEach(st=>{if(st.t!=='A')st.kg=p.values[idx++];});
    planSaveDraft(); planRender();
    mostrarAviso('Sugestão aplicada ao rascunho. Salve para confirmar.'); return;
  }
  const s=planState;if(!s)return;
  if(action==='search-ex'){openPlanExerciseSearch(i);return;}
  if(action==='picker-tab'){
    planState.picker.tab=d.tab;
    planRender();return;
  }
  if(action==='open-presets'){
    const menu=document.getElementById('presetMenu'+i);
    if(menu)menu.classList.toggle('open');
    const btn=event.target.closest('[data-plan="open-presets"]');
    if(btn)btn.setAttribute('aria-expanded', menu?.classList.contains('open') || 'false');
    return;
  }
  if(action==='apply-preset'){
    const presetKey=d.preset, preset=SERIES_PRESETS[presetKey];
    if(!preset) return;
    const count = preset.count;
    const reps = Array.isArray(preset.reps) ? preset.reps : [preset.reps];
    const rest = preset.rest;
    const rpe = preset.rpe;
    const rir = preset.rir;
    
    const newSeries = Array.from({length: count}, (_, j) => {
      return {
        ...planClone(x.s[j] || novaSerie()),
        r: reps[j % reps.length],
        rpe: rpe,
        rir: rir
      };
    });
    x.s = newSeries;
    x.descanso = rest;
    showToast(`Preset "${presetKey}" aplicado: ${count} séries`, 'saved', 2000);
  }
  if(action==='picker-tab'){
    planState.picker.tab=d.tab;
    planRender();return;
  }
  if(action==='prepare-apply') {
    if(!s.students.length){mostrarAviso('Selecione pelo menos um aluno.');return;}
    s.kind='apply';s.copies={};s.students.forEach(u=>{
      s.copies[u]=planClone(s.model);
      s.copies[u].rotinas.forEach(r=>{
        delete r.id;delete r.versoes;delete r.deliveryId;
        if(s.update && s.model.rotinas.filter(other=>norm(other.n||'')===norm(r.n||'')).length===1){
          const match=planModelSessionMatch(u,s.id,r);
          if(match)r.substitui=match.id;
        }
        // Para programas: manter diaSemana original de cada sessão
        if(s.isProgram && r.diaSemana) r.diaSemana = r.diaSemana;
      });
    });s.student=s.students[0];s.ri=s.wi=0;s.selected=[];s.done=[];
  } else if(action==='close'){planSaveDraft();planState=null;ed=null;edTpl=null;planRender();return;}
  else if(action==='save-draft'){planSaveDraft();return;}
  else if(action==='advanced-editor'){s.advanced=true;}
  else if(action==='simple-editor'){s.advanced=false;}
  else if(action==='commit'){await planCommit();return;}
  else if(action==='review'){s.review=true;}
  else if(action==='back-edit'){s.review=false;if(s.kind==='apply'&&s.done.includes(s.student)){s.student=s.students.find(u=>!s.done.includes(u));s.ri=s.wi=0;}}
  else {
    const m=planCurrentModel(),r=planCurrentRoutine(),ex=planExercises(),i=Number(d.x),x=ex[i];
    if(action==='search-ex'){abrirBuscaExercicios(i,false);return;}
    else if(action==='student'){s.student=d.id;s.ri=s.wi=0;s.selected=[];delete s.replacement;}
    else if(action==='session'){s.ri=Number(d.i);s.wi=0;s.selected=[];delete s.replacement;}
    else if(action==='week'){s.wi=Number(d.i);s.selected=[];delete s.replacement;}
    else if(action==='add-session'){delete s.replacement;m.rotinas.push(planRoutine({n:'Sessão '+(m.rotinas.length+1),ex:[]}));s.ri=m.rotinas.length-1;s.wi=0;s.selected=[];}
    else if(action==='duplicate-session'){delete s.replacement;const copy=planClone(r);delete copy.id;delete copy.substitui;delete copy.deliveryId;delete copy.versoes;copy.n+=' (cópia)';m.rotinas.push(copy);s.ri=m.rotinas.length-1;s.wi=0;s.selected=[];}
    else if(action==='remove-session'){delete s.replacement;if(m.rotinas.length<2){mostrarAviso('Mantenha pelo menos uma sessão.');return;}if(!confirm('Remover esta sessão do rascunho?'))return;m.rotinas.splice(s.ri,1);s.ri=s.wi=0;s.selected=[];}
    else if(action==='add-week'){delete s.replacement;if(r.semanas.length>=52)return;r.semanas.push(planClone(r.semanas[s.wi]));s.wi=r.semanas.length-1;s.selected=[];}
    else if(action==='remove-week'){delete s.replacement;if(r.semanas.length<2||!confirm('Remover esta semana do rascunho?'))return;r.semanas.splice(s.wi,1);s.wi=0;s.selected=[];}
    else if(action==='add-ex'){delete s.replacement;ex.push(r.tipo==='corrida'?novoExRun():novoEx());s.openExercise=ex.length-1;}
    else if(action==='duplicate-ex'){delete s.replacement;const copy=planClone(x);copy.liga=false;ex.splice(i+1,0,copy);s.selected=[];}
    else if(action==='remove-ex'){delete s.replacement;ex.splice(i,1);if(ex[i])ex[i].liga=false;s.selected=[];}
    else if(action==='move-up'||action==='move-down') {
      delete s.replacement;
      const blocks=montarBlocos(ex).map(b=>b.xis.map(j=>ex[j]));const bi=blocks.findIndex(b=>b.includes(x)),target=bi+(action==='move-up'?-1:1);
      if(target<0||target>=blocks.length)return;[blocks[bi],blocks[target]]=[blocks[target],blocks[bi]];r.semanas[s.wi].ex=blocks.flat();s.selected=[];
    }
    else if(action==='copy-block') {
      const options=m.rotinas.map((rt,j)=>`${j+1}: ${rt.n}`).join('\n');const target=Number(prompt('Copiar bloco para qual sessão?\n'+options))-1;
      if(!Number.isInteger(target)||!m.rotinas[target])return;
      const block=montarBlocos(ex).find(b=>b.xis.includes(i));const dest=m.rotinas[target];if(dest.tipo!==r.tipo){mostrarAviso('Escolha uma sessão da mesma modalidade.');return;}
      const wi=Math.min(s.wi,dest.semanas.length-1);dest.semanas[wi].ex.push(...planClone(block.xis.map(j=>ex[j])));
    }
    else if(action==='quick-series'){const q=s.quick?.[i]||{},count=Number(q.count??x.s.length),reps=String(q.reps??x.s[0]?.r??'10').trim(),rest=Number(q.rest??x.descanso??90);if(!Number.isInteger(count)||count<1||count>30||!reps||!Number.isFinite(rest)||rest<0){mostrarAviso('Informe de 1 a 30 séries, repetições e descanso válido.');return;}if(count<x.s.length&&!confirm('Reduzir para '+count+' séries? As séries excedentes serão removidas do rascunho.'))return;x.s=Array.from({length:count},(_,j)=>({...planClone(x.s[j]||novaSerie()),r:reps}));x.descanso=rest;delete s.quick;}
    else if(action==='add-series')x.s.push(novaSerie());
    else if(action==='remove-series')x.s.splice(Number(d.s),1);
    else if(action==='repeat-series'&&x.s.length){const {kg,r:reps,rpe,rir}=x.s[0];x.s.slice(1).forEach(st=>Object.assign(st,{kg,r:reps,rpe,rir}));}
    else if(action==='add-alternative'){x.alternativas||=[];x.alternativas.push({e:'',kg:0});}
    else if(action==='remove-alternative')x.alternativas.splice(Number(d.a),1);
    else if(action==='batch-rest'||action==='batch-rpe') {
      const v=planNum(action==='batch-rest'?s.batchRest??90:s.batchRpe??8);
      if(!Number.isFinite(v)||(action==='batch-rest'?v<0:v<1||v>10)){mostrarAviso('Informe um valor válido.');return;}
      s.selected.forEach(j=>{if(!ex[j])return;if(action==='batch-rest')ex[j].descanso=v;else ex[j].s?.forEach(st=>st.rpe=String(v));});
    }
    else if(action==='restore-version'){const version=r.versoes[Number(d.i)];if(!version)return;const restored=planRoutine(version.ficha);restored.id=r.id;restored.versoes=r.versoes;m.rotinas[s.ri]=restored;s.wi=0;s.selected=[];}
  }
  delete planState.quick;planSaveDraft();planRender();
}
