/**
 * Utilitários de formatação e strings
 * Funções puras, sem side effects
 */

/**
 * Escape HTML para prevenir XSS
 */
export function esc(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

/**
 * Formata número com uma casa decimal, vírgula como separador
 */
export function fmt(num) {
  return (Math.round(num * 10) / 10).toString().replace('.', ',');
}

/**
 * Normaliza string: lowercase, remove acentos, remove não-alfanuméricos
 * Usado para slugs e buscas
 */
export function slugify(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Normaliza para busca: lowercase, remove acentos
 * Mantém espaços e pontuação para busca textual
 */
export function norm(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Converte string para número (aceita vírgula)
 */
export function toNum(str) {
  return Number(String(str ?? '').replace(',', '.'));
}

/**
 * Verifica se valor é número finito
 */
export function isValidNum(val) {
  return Number.isFinite(toNum(val));
}

/**
 * Formata valor monetário brasileiro
 */
export function fmtMoeda(val) {
  const num = toNum(val);
  if (!Number.isFinite(num)) return 'R$ 0,00';
  return 'R$ ' + num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Capitaliza primeira letra
 */
export function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Trunca string com reticências
 */
export function truncate(str, maxLen = 30) {
  if (!str || str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + '…';
}

/**
 * Extrai iniciais do nome (máx 2)
 */
export function iniciais(nome) {
  return nome.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
}

/**
 * Gera ID único simples
 */
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/**
 * Deep clone via JSON
 */
export function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Verifica se string é URL válida http/https
 */
export function isValidUrl(str) {
  return /^https?:\/\//i.test((str || '').trim());
}