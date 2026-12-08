/**
 * Store centralizado - Estado reativo da aplicação
 * Substitui variáveis globais D, planState, W, etc.
 * Usa padrão Observer simples para reatividade
 */

import { clone } from '../utils/format.js';

// ============================================
// Estado Inicial
// ============================================
const initialState = {
  // Dados principais (equivalente ao objeto D)
  perfis: {},
  treinos: {},
  rotinas: {},
  coment: {},
  checks: {},
  anamnese: {},
  anamneseHabilitada: {},
  corrida: {},
  habitos: {},
  cooper: {},
  cooperHabilitado: {},
  templates: {},
  financeiro: {},
  avisosCoach: {},
  biblioteca: {},
  mensagens: {},
  rankingHabilitado: {},
  grupos: {},
  convites: {},
  
  // Auth & Session
  currentUser: null,
  currentProfile: null,
  emailAluno: '',
  me: '',
  coachView: false,
  isLoaded: false,
  urlAluno: null,
  modoCriarConta: false,
  
  // UI State
  tab: 0,
  coachTab: 'treinos',
  open: null, // aluno aberto no perfil
  profTab: 'resumo',
  profHistLim: 5,
  perfilMesOffset: 0,
  
  // Workout ativo (W)
  activeWorkout: null,
  workoutTimer: null,
  restTimer: null,
  restFim: 0,
  
  // Editor de treinos (planState)
  planner: null,
  planBusy: false,
  planFilters: {
    text: '', source: 'mine', folder: '', objective: '', level: '', days: '', equipment: '', favorite: false
  },
  
  // Filtros coach
  filtroMusculoAtual: 'Todos',
  filtroAlunosBusca: '',
  filtroAlunosStatus: 'todos',
  alunosScroll: 0,
  alunoParaModelo: null,
  filtroTemplatesBusca: '',
  filtroTemplatesObjetivo: 'todos',
  filtroTemplatesNivel: 'todos',
  filtroTemplatesDias: 'todos',
  filtroTemplatesEquipamento: 'todos',
  abaTemplatesAtual: 'catalogo',
  templateExpandido: '',
  coachPriorityFilter: 'todos',
  
  // Cloud sync status
  cloudSaveStatus: 'saved',
  cloudSavePending: 0,
  cloudSaveFailed: false,
  
  // Chat
  chatStatus: {},
  chatSending: {},
  
  // Exercícios
  bancoExercicios: [],
  sincronizacaoCatalogoEmAndamento: false,
  
  // UI misc
  detAbertos: new Set(),
  evInstalar: null,
  shareCtx: null,
  recentesModelosSessao: [],
  chaveModelosRecentes: 'recentesModelosSessao',
  
  // Timers de exercício
  exTimers: {},
  
  // Áudio
  audioCtx: null,
  somOn: true,
  vibracaoOn: false,
  wakeLock: null,
  pedindoWL: false,
};

// ============================================
// Store Implementation
// ============================================
class Store {
  constructor() {
    this.state = { ...initialState };
    this.listeners = new Map(); // key -> Set(callbacks)
    this.batch = false;
    this.pendingKeys = new Set();
  }
  
  // Subscribe to key changes
  subscribe(key, callback) {
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    this.listeners.get(key).add(callback);
    return () => this.unsubscribe(key, callback);
  }
  
  unsubscribe(key, callback) {
    this.listeners.get(key)?.delete(callback);
  }
  
  // Notify listeners
  notify(key) {
    if (this.batch) {
      this.pendingKeys.add(key);
      return;
    }
    this.listeners.get(key)?.forEach(cb => cb(this.get(key)));
  }
  
  // Batch multiple updates
  beginBatch() { this.batch = true; }
  endBatch() { 
    this.batch = false; 
    this.pendingKeys.forEach(key => this.notify(key));
    this.pendingKeys.clear();
  }
  
  // Get value (supports dot notation: 'perfis.aluno1.nome')
  get(path) {
    if (!path) return this.state;
    return path.split('.').reduce((obj, key) => obj?.[key], this.state);
  }
  
  // Set value (supports dot notation)
  set(path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    let obj = this.state;
    for (const key of keys) {
      if (!(key in obj)) obj[key] = {};
      obj = obj[key];
    }
    obj[last] = value;
    this.notify(path);
    // Also notify parent paths
    for (let i = keys.length; i > 0; i--) {
      this.notify(keys.slice(0, i).join('.'));
    }
  }
  
  // Merge object into path
  merge(path, partial) {
    const current = this.get(path) || {};
    this.set(path, { ...current, ...partial });
  }
  
  // Delete key
  delete(path) {
    const keys = path.split('.');
    const last = keys.pop();
    let obj = this.state;
    for (const key of keys) {
      obj = obj[key];
      if (!obj) return;
    }
    delete obj[last];
    this.notify(path);
  }
  
  // Reset to initial
  reset() {
    this.state = { ...initialState };
    this.listeners.forEach((_, key) => this.notify(key));
  }
  
  // Snapshot for persistence
  snapshot() {
    return clone(this.state);
  }
  
  // Hydrate from snapshot
  hydrate(data) {
    this.state = { ...initialState, ...data };
    this.listeners.forEach((_, key) => this.notify(key));
  }
}

// Singleton
export const store = new Store();

// Convenience selectors (memoized)
export const select = {
  perfis: () => store.get('perfis'),
  treinos: () => store.get('treinos'),
  rotinas: () => store.get('rotinas'),
  currentUser: () => store.get('currentUser'),
  currentProfile: () => store.get('currentProfile'),
  coachView: () => store.get('coachView'),
  isLoaded: () => store.get('isLoaded'),
  me: () => store.get('me'),
  tab: () => store.get('tab'),
  coachTab: () => store.get('coachTab'),
  open: () => store.get('open'),
  activeWorkout: () => store.get('activeWorkout'),
  planner: () => store.get('planner'),
  bancoExercicios: () => store.get('bancoExercicios'),
};

// Action helpers (will be moved to actions/)
export const actions = {
  setPerfis: (v) => store.set('perfis', v),
  setTreinos: (v) => store.set('treinos', v),
  setRotinas: (v) => store.set('rotinas', v),
  setCoachView: (v) => store.set('coachView', v),
  setLoaded: (v) => store.set('isLoaded', v),
  setMe: (v) => store.set('me', v),
  setCurrentUser: (v) => store.set('currentUser', v),
  setCurrentProfile: (v) => store.set('currentProfile', v),
  setTab: (v) => store.set('tab', v),
  setCoachTab: (v) => store.set('coachTab', v),
  setOpen: (v) => store.set('open', v),
  setActiveWorkout: async (v) => {
    store.set('activeWorkout', v);
    const me = store.get('me');
    if (me && v) {
      // Save to IndexedDB for offline support
      const { saveActiveWorkoutOffline } = await import('../offline/index.js');
      await saveActiveWorkoutOffline(me, v);
    } else if (me && !v) {
      const { clearActiveWorkoutOffline } = await import('../offline/index.js');
      await clearActiveWorkoutOffline(me);
    }
  },
  setPlanner: (v) => store.set('planner', v),
  mergePlanner: (p) => store.merge('planner', p),
  setBancoExercicios: (v) => store.set('bancoExercicios', v),
  setCloudSaveStatus: (v) => store.set('cloudSaveStatus', v),
  setEmailAluno: (v) => store.set('emailAluno', v),
  incrementCloudPending: () => store.set('cloudSavePending', store.get('cloudSavePending') + 1),
  decrementCloudPending: () => store.set('cloudSavePending', Math.max(0, store.get('cloudSavePending') - 1)),
  setCloudSaveFailed: (v) => store.set('cloudSaveFailed', v),
};

// Helper functions that were global
export function hist(u) { return (store.get('treinos')[u]?.h) || []; }
export function rts(u) { 
  const all = (store.get('rotinas')[u]?.rt) || [];
  return store.get('coachView') ? all : all.filter(r => planAvailableRoutine(r, hoje())).map(r => planResolveRoutine(r, hoje()));
}
export function cms(u) { return (store.get('coment')[u]?.c) || {}; }

// Import these from date/exercise utils (circular dep prevention)
import { hoje, mesAt, mesAnterior } from '../utils/date.js';
import { norm, slugify } from '../utils/format.js';
import { serieFeita, work, volW, descansoDe, repsDe } from '../utils/exercise.js';

// Re-export for convenience
export { hoje, mesAt, mesAnterior, norm, slugify, serieFeita, work, volW, descansoDe, repsDe };

// Plan helpers (need to be imported from planner)
export function planAvailableRoutine(r, date) {
  if (r.inicio && date < r.inicio || r.fim && date > r.fim) return false;
  return true;
}

export function planResolveRoutine(r, date) {
  if (!r.semanas?.length) return r;
  const days = r.inicio ? Math.floor((Date.parse(date + 'T12:00:00Z') - Date.parse(r.inicio + 'T12:00:00Z')) / 86400000) : 0;
  const wi = Math.max(0, Math.min(r.semanas.length - 1, Math.floor(days / 7)));
  return { ...r, semanaAtual: wi + 1, ex: r.semanas[wi].ex };
}