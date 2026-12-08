/**
 * Utilitários de data e tempo
 * Funções puras, sem side effects
 */

/**
 * Retorna a data de hoje no formato ISO (YYYY-MM-DD) no timezone local
 */
export function hoje(timestamp = Date.now()) {
  const d = new Date(timestamp);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/**
 * Retorna o mês atual no formato YYYY-MM
 */
export function mesAt() {
  return hoje().slice(0, 7);
}

/**
 * Retorna o mês anterior no formato YYYY-MM
 */
export function mesAnterior(mes) {
  const [y, m] = mes.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

/**
 * Formata data ISO para DD/MM
 */
export function dt(dataISO) {
  if (!dataISO) return '--/--';
  return dataISO.split('-').reverse().slice(0, 2).join('/');
}

/**
 * Formata data ISO para DD/MM/YYYY
 */
export function dtFull(dataISO) {
  if (!dataISO) return 'Data não registrada';
  return dataISO.split('-').reverse().join('/');
}

/**
 * Formata segundos para MM:SS
 */
export function mmss(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

/**
 * Parseia string de tempo para segundos
 * Suporta: "5 min", "5m", "30 seg", "30s", "1:30", "90"
 */
export function parseTempo(texto) {
  if (!texto) return null;
  const t = String(texto).trim().toLowerCase();
  
  // "5 min 30 seg" ou "5m 30s"
  const minSeg = t.match(/^(\d+)\s*(min|m)\s*(?:(\d+)\s*(?:seg?|s|sec))?$/);
  if (minSeg) return parseInt(minSeg[1]) * 60 + (parseInt(minSeg[3]) || 0);
  
  // "30 seg" ou "30s"
  const soSeg = t.match(/^(\d+)\s*(seg?|s|sec)$/);
  if (soSeg) return parseInt(soSeg[1]);
  
  // "1:30"
  const mmss2 = t.match(/^(\d+):(\d+)$/);
  if (mmss2) return parseInt(mmss2[1]) * 60 + parseInt(mmss2[2]);
  
  return null;
}

/**
 * Calcula diferença em dias entre duas datas ISO
 */
export function diffDias(dataInicial, dataFinal = hoje()) {
  if (!dataInicial) return null;
  return Math.floor((Date.parse(dataFinal) - Date.parse(dataInicial)) / 864e5);
}

/**
 * Verifica se uma data está no mês especificado
 */
export function estaNoMes(dataISO, mes) {
  return dataISO && dataISO.startsWith(mes);
}