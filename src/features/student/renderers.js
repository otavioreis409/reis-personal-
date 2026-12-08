/**
 * Student View Renderers
 * Migrado de app.js - Funções de renderização da visão do aluno
 */

import { store, actions } from '../../store/index.js';
import { esc, fmt, norm } from '../../utils/format.js';
import { hoje, mesAt } from '../../utils/date.js';
import { descansoDe, repsDe, antSeriesDe, planStudentExtras } from '../../utils/exercise.js';
import { montarBlocos, montarFichaHTML } from '../../utils/app-helpers.js';
import { mostrarAviso } from '../../ui/modals.js';

// ============================================
// Render Student View (Main Entry)
// ============================================
export function renderStudentView() {
  const me = store.get('me');
  const R = rts(me);
  const _hoje = R.filter(_ehHoje);
  const _heroR = _hoje[0] || R[0];

  // Hero section com treino de hoje
  const heroHTML = _treinoHTML(_heroR, _hoje.length ? 'Treino de hoje' : 'Próximo treino');
  $('resumoSemana').innerHTML = resumoSemanaHTML(heroHTML);

  // Histórico
  $('hs').innerHTML = histHTML(hist(store.get('me')), { del: 1, cm: cms(store.get('me')), prefixo: 'aluno_' });

  // Bind click handlers
  _bindTreinoClickHandlers(R);
}

// ============================================
// Helper: rts, _ehHoje, cms (from store + local)
// ============================================
function rts(u) {
  const all = (store.get('rotinas')[u]?.rt) || [];
  return store.get('coachView') ? all : all.filter(r => planAvailableRoutine(r, hoje())).map(r => planResolveRoutine(r, hoje()));
}

function cms(u) { return (store.get('coment')[u]?.c) || {}; }

function _ehHoje(r) { return r.diaSemana === diasDaSemana()[new Date().getDay()]; }
function diasDaSemana() { return ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado']; }

function _treinoHTML(r, titulo) {
  if (!r) return '<div class="card vazio"><b>Nenhum treino por aqui ainda</b><span class="mu">Assim que seu treinador montar sua ficha, ela aparece nesta tela.</span></div>';
  const isRun = r.tipo === 'corrida';
  return `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px">
        <h3>${esc(r.n)}</h3>
        <button class="btn s g" data-r="${r.id}">Iniciar treino</button>
      </div>
      <div class="mu" style="margin-bottom:8px">${esc(r.diaSemana)} ${r.inicio ? '· A partir de ' + esc(r.inicio) : ''} ${r.fim ? '· Até ' + esc(r.fim) : ''}</div>
      ${r.instrucao ? `<p class="mu" style="margin-bottom:12px">${esc(r.instrucao)}</p>` : ''}
      <div class="sets">
        ${montarBlocos(r.ex).map(b => b.label ? blocoHTML(b) : exercicioHTML(b.xis[0])).join('')}
      </div>
    </div>`;
}

function resumoSemanaHTML(treinoHTML) {
  return `<div class="card"><h3>Treino de Hoje</h3>${treinoHTML}</div>`;
}

// ============================================
// Exercício / Bloco Renderers
// ============================================
function exercicioHTML(xi) {
  const w = store.get('activeWorkout') || window.W;
  if (!w) return '';
  const x = w.ex[xi];
  if (!x) return '';
  const descansoSeg = descansoDe(x.descanso);
  const antS = antSeriesDe(x.e);
  let h = `<div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center">
          <h3>${esc(x.e)}</h3>
          ${x.v ? '<a class="vd" href="'+esc(x.v)+'" target="_blank" rel="noopener">▶ Vídeo</a>' : ''}
        </div>
        <div class="mu" style="margin-top:2px">⏱️ ${descansoSeg > 0 ? 'Descanso sugerido: <b>' + descansoSeg + 's</b> após cada série' : '<b>Sem descanso</b> entre as séries'} (💡 Carga e repetições sugeridas baseadas no último treino)</div>
        ${planStudentExtras(x,xi)}
        <div class="sets">`;
  (x.s || []).forEach((s, si) => { h += serieRowHTML(xi, si, descansoSeg, antS); });
  return h + `</div>${notasHTML(xi)}</div>`;
}

function blocoHTML(b) {
  const w = store.get('activeWorkout') || window.W;
  if (!w) return '';
  const xs = b.xis.map(i => ({ i, x: w.ex[i] }));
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

// ============================================
// Serie Row / Notas / Plan Extras
// ============================================
function serieRowHTML(xi, si, descansoSeg, antS) {
  const w = store.get('activeWorkout') || window.W;
  if (!w) return '';
  const s = w.ex[xi].s[si];
  const kgV = s.kg!==undefined&&s.kg!==null ? s.kg : '';
  const rTxt = String(s.r === undefined || s.r === null ? '' : s.r).trim();
  const ehTempo = /\d\s*(seg|s|min|m)\b/i.test(rTxt), soNumero = /^\d+([\-–]\d+)?$/.test(rTxt);
  const totalSeg = parseTempo(rTxt);
  const ch = chaveTimer(xi, si);
  const metaTxt = [
    rTxt ? 'Meta: ' + esc(rTxt) + (soNumero ? ' reps' : '') : '',
    (s.rpe!==undefined&&s.rpe!=='') ? 'RPE ' + esc(s.rpe) : '',
    (s.rir!==undefined&&s.rir!=='') ? 'RIR ' + esc(String(s.rir)) : '',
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
          <label class="sf"><span>RIR</span><input type="text" inputmode="numeric" value="${esc(s.rirf!==undefined?s.rirf:'')}" placeholder="${esc(s.rir||'')}" onfocus="this.select()" oninput="W.ex[${xi}].s[${si}].rirf=this.value;saveActiveWorkout()"></label>
          <button class="ck" aria-pressed="${s.done ? 'true' : 'false'}" aria-label="${s.done ? 'Série concluída' : 'Concluir série'}" onclick="toggleSerieDone(${xi}, ${si}, ${descansoSeg})">✓</button>
          ${metaTxt ? `<div class="sr-meta">${metaTxt}</div>` : ''}
          ${timerHTML}
        </div>`;
}

function notasHTML(xi, titulo){
  const w = store.get('activeWorkout') || window.W;
  if (!w) return '';
  const x = w.ex[xi];
  const temRegistro=!!(x.nota||x.videoAluno);
  return `<details class="workout-ex-notes" style="margin-top:10px" ${temRegistro?'open':''}>
          <summary>${titulo?'<b>'+titulo+'</b> · ':''}${temRegistro?'Nota e vídeo registrados':'Adicionar nota ou vídeo'}<span>${temRegistro?'Editar':'Opcional'}</span></summary>
          <div class="workout-ex-notes-fields">
            <input class="t" aria-label="Nota ou observação para o treinador" placeholder="Nota ou observação para o treinador..." value="${esc(x.nota||'')}" oninput="W.ex[${xi}].nota=this.value;saveActiveWorkout()">
            <input class="t" aria-label="Link do seu vídeo executando (opcional)" type="url" placeholder="Link do seu vídeo executando (opcional)" value="${esc(x.videoAluno||'')}" oninput="W.ex[${xi}].videoAluno=this.value;saveActiveWorkout()">
          </div>
        </details>`;
}

export function planStudentExtras(x,xi) {
  return `${x.instrucao?'<p class="plan-note">'+esc(x.instrucao)+'</p>':''}${x.originalExercicio?'<p class="mu">Substituição de '+esc(x.originalExercicio)+'</p>':''}${x.alternativas?.length?`<div class="plan-substitute"><label>Alternativa autorizada<select data-plan-student="${xi}" ${(x.s||[]).some(serieFeita)?'disabled':''}><option value="">Exercício original</option>${x.alternativas.map((a,i)=>`<option value="${i}" ${x.alternativaIndex===i?'selected':''}>${esc(a.e)}</option>`).join('')}</select></label><small>Escolha antes de concluir as séries. A troca reinicia os campos desta execução.</small></div>`:''}`;
}

// ============================================
// Utils locais (precisam estar disponíveis globalmente para onclick)
// ============================================
function letraEx(k) { return k < 26 ? String.fromCharCode(65 + k) : String(k + 1); }
function chaveTimer(xi, si){ return xi + '_' + si; }
function mmss(s){ const secs = Math.max(0, Math.floor(s)); return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'); }
function parseTempo(rTxt){ if(!rTxt) return null; const t = String(rTxt).trim().toLowerCase(); const soMin = t.match(/^(\d+)\s*(min|m)\s*(?:(\d+)\s*(?:seg?|s|sec))?$/); if(soMin) return parseInt(soMin[1])*60 + (parseInt(soMin[3])||0); const soSeg = t.match(/^(\d+)\s*(seg?|s|sec)$/); if(soSeg) return parseInt(soSeg[1]); const mmss2 = t.match(/^(\d+):(\d+)$/); if(mmss2) return parseInt(mmss2[1])*60 + parseInt(mmss2[2]); return null; }
function timerHTMLIdle(xi, si, totalSeg){ return `<span>⏱ ${mmss(totalSeg)}</span><button class="start" onclick="iniciarExTimer(${xi},${si},${totalSeg})">▶ Iniciar</button>`; }
function chaveTimer(xi, si){ return xi + '_' + si; }
function mmss(s){ const secs = Math.max(0, Math.floor(s)); return Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'); }

// Expor globalmente para onclick handlers
window.letraEx = k => k < 26 ? String.fromCharCode(65 + k) : String(k + 1);
window.chaveTimer = chaveTimer;
window.mmss = mmss;
window.parseTempo = parseTempo;
window.timerHTMLIdle = timerHTMLIdle;
window.chaveTimer = chaveTimer;
window.mmss = mmss;

import { store, actions } from '../../store/index.js';
import { esc, fmt, norm } from '../../utils/format.js';
import { hoje, mesAt } from '../../utils/date.js';
import { serieFeita, work, novoEx, novoExRun, planNum, descansoDe, repsDe } from '../../utils/exercise.js';
import { BANCO_EXER } from '../../config.js';
import { DIAS_SEMANA } from '../../config.js';
import { mostrarAviso } from '../ui/modals.js';
import { saveActiveWorkout } from '../../offline/index.js';

// Re-export para uso global
window.saveActiveWorkout = saveActiveWorkout;
window.toggleSerieDone = toggleSerieDone;
window.toggleSerieTipo = toggleSerieTipo;
window.iniciarExTimer = iniciarExTimer;
window.pararExTimer = pararExTimer;
window.resetExTimer = resetExTimer;
window.toggleSerieTipo = toggleSerieTipo;
window.serieRowHTML = serieRowHTML;