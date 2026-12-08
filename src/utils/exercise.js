/**
 * Utilitários de exercícios e treino
 * Funções puras, sem side effects
 */

import { toNum } from './format.js';

/**
 * Converte string para número (aceita vírgula) - alias para toNum
 */
export const planNum = toNum;

/**
 * Retorna tempo de descanso padrão (90s) ou valor válido
 */
export function descansoDe(val) {
  const n = parseInt(val);
  return Number.isFinite(n) && n >= 0 ? n : 90;
}

/**
 * Extrai repetições de uma série (usa rf se preenchido, senão r)
 */
export function repsDe(serie) {
  return toNum(serie.rf !== undefined && serie.rf !== '' ? serie.rf : (serie.r || 0)) || 0;
}

/**
 * Verifica se série foi feita (tem rf preenchido e não é '0')
 */
export function serieFeita(serie) {
  return serie.done === true || (serie.rf !== undefined && serie.rf !== '' && String(serie.rf) !== '0');
}

/**
 * Filtra séries de trabalho (remove aquecimento 'A')
 */
export function work(series) {
  return (series || []).filter(s => s.t !== 'A');
}

/**
 * Calcula volume total de um treino (kg × reps apenas séries de trabalho)
 */
export function volW(treino) {
  return (treino.ex || []).reduce((total, ex) => {
    return total + work(ex.s).reduce((soma, s) => soma + (toNum(s.kg) || 0) * repsDe(s), 0);
  }, 0);
}

/**
 * Cria objeto de série padrão
 */
export function novaSerie() {
  return { kg: 0, r: '10', rpe: '' };
}

/**
 * Cria objeto de exercício padrão (musculação)
 */
export function novoEx() {
  return { e: '', v: '', liga: false, descanso: 90, s: [novaSerie(), novaSerie(), novaSerie()] };
}

/**
 * Cria objeto de exercício de corrida
 */
export function novoExRun(e = '', dist = '', zona = 'Z2') {
  return { e, dist, zona };
}

/**
 * Calcula e1RM (Brzycki)
 */
export function calcularRm(kg, reps) {
  if (!kg || !reps || reps <= 0) return 0;
  return kg * (36 / (37 - reps));
}

/**
 * Calcula e1RM efetivo considerando RPE
 * RPE 10 = falha, RPE 9 = 1 repetição na reserva, etc.
 */
export function calcularRmEfetivo(kg, reps, rpe) {
  const base = calcularRm(kg, reps);
  if (!rpe || rpe < 1 || rpe > 10) return base;
  
  // Ajuste baseado no RPE (aproximação)
  const rpeAjuste = { 10: 1.0, 9.5: 1.02, 9: 1.04, 8.5: 1.07, 8: 1.1, 7.5: 1.13, 7: 1.16, 6.5: 1.2, 6: 1.23 };
  return Math.round(base * (rpeAjuste[rpe] || 1) * 100) / 100;
}

/**
 * Calcula carga sugerida baseada em % do 1RM
 */
export function cargaPorPorcentagem(rm, porcentagem) {
  if (!rm || !porcentagem) return 0;
  return Math.round(rm * (porcentagem / 100) * 100) / 100;
}

/**
 * Estima RPE baseado em reps na reserva (RIR)
 * RPE = 10 - RIR
 */
export function rpeDeRir(rir) {
  if (rir === undefined || rir === null || rir === '') return null;
  return Math.max(1, Math.min(10, 10 - Number(rir)));
}

/**
 * Agrupa exercícios por grupo muscular
 */
export function agruparPorMusculo(exercicios, bancoExercicios = []) {
  const grupos = {};
  const bancoMap = new Map(bancoExercicios.map(x => [slugify(x.n), x.m]));
  
  for (const ex of exercicios) {
    const musculo = ex.m || bancoMap.get(slugify(ex.e)) || 'Sem classificação';
    if (!grupos[musculo]) grupos[musculo] = [];
    grupos[musculo].push(ex);
  }
  return grupos;
}

/**
 * Calcula estatísticas de um treino
 */
export function statsTreino(exercicios, bancoExercicios = []) {
  const grupos = {};
  let warmup = 0, workSets = 0, seconds = 0;
  
  for (const ex of exercicios) {
    if (!ex.s) continue;
    const grupo = ex.m || (bancoExercicios.find(b => slugify(b.n) === slugify(ex.e))?.m) || 'Sem classificação';
    
    for (const s of ex.s) {
      if (s.t === 'A') {
        warmup++;
      } else {
        workSets++;
        grupos[grupo] = (grupos[grupo] || 0) + 1;
      }
      seconds += 40 + Math.max(0, toNum(ex.descanso) || 0);
    }
    seconds += 60; // tempo de troca
  }
  
  return { grupos, warmup, workSets, minutes: Math.ceil(seconds / 60) };
}

// Re-export slugify from format for convenience
import { slugify } from './format.js';