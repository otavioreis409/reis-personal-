/**
 * Main Entry Point - Reis Personal
 * Inicializa a aplicação e configura event listeners globais
 */

import { store, actions } from './store/index.js';
import { supabase, inicializarSessao } from './supabase/client.js';
import { mostrarAviso, abrirModal, fecharTodosModais, spellSpinnerHTML } from './ui/modals.js';
import { $, delegate, toast } from './utils/dom.js';
import { esc, norm, slugify } from './utils/format.js';
import { hoje, mesAt } from './utils/date.js';
import { 
  planLibraryHTML, 
  renderStudentView, 
  renderW,
  toggleSerieDone,
  toggleSerieTipo,
  iniciarExTimer,
  pararExTimer,
  resetExTimer,
  serieRowHTML,
  planStudentExtras,
  montarBlocos,
  antSeriesDe,
  planStudentExtras
} from './features/student/renderers.js';
import { 
  renderCoachView, 
  renderDashboard, 
  renderStudentsList, 
  renderFinanceiro, 
  renderRankingCoach, 
  renderDados,
  renderStudentProfile,
  filtrarAlunosGrid,
  filtrarAlunosGridPorStatus
} from './features/coach/renderers.js';
import { initOfflineDB, startAutoSync, saveActiveWorkoutOffline, getActiveWorkoutOffline } from './offline/index.js';
import { initRealtimeSubscriptions, cleanupRealtime } from './realtime/index.js';
import { initMonitoring } from './monitoring/index.js';
import { 
  montarFichaHTML, 
  abrirBuscaExercicios, 
  templateDoCatalogo, 
  idTemplateCatalogo, 
  obterTemplate, 
  registrarModeloRecente,
  atualizarTemplatesBusca,
  baixarBackup,
  restaurarBackup,
  exportarDadosCSV
} from './utils/app-helpers.js';

// ============================================
// Variáveis globais para compatibilidade
// (serão removidas gradualmente)
// ============================================
window.esc = esc;
window.norm = norm;
window.slugify = slugify;
window.hoje = hoje;
window.mesAt = mesAt;
window.mostrarAviso = mostrarAviso;
window.abrirModal = abrirModal;
window.fecharTodosModais = fecharTodosModais;
window.spellSpinnerHTML = spellSpinnerHTML;
window.store = store; // Debug access
window.supabase = supabase;

// ============================================
// Service Worker & Notifications
// ============================================
async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('SW registrado:', registration.scope);
      
      // Solicitar permissão de notificação
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        console.log('Permissão notificação:', permission);
      }
      
      // Agendar notificação diária de treino (7h)
      scheduleWorkoutNotification();
      
      return registration;
    } catch (e) {
      console.warn('SW registration failed:', e);
    }
  }
  return null;
}

function scheduleWorkoutNotification() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  
  const now = new Date();
  const targetHour = 7; // 7h da manhã
  const target = new Date();
  target.setHours(targetHour, 0, 0, 0);
  
  if (target <= now) target.setDate(target.getDate() + 1);
  
  const delay = target.getTime() - Date.now();
  
  setTimeout(() => {
    if (Notification.permission === 'granted') {
      new Notification('Reis Personal', {
        body: 'Hora do treino! 💪 Bora treinar?',
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-72.png',
        tag: 'workout-reminder',
        requireInteraction: true
      });
    }
    // Reagendar para o dia seguinte
    scheduleWorkoutNotification();
  }, delay);
}

// ============================================
// Inicialização
// ============================================
async function init() {
  try {
    // Inicializar Monitoring (primeiro para capturar erros de init)
    initMonitoring();
    
    // Registrar Service Worker e notificações
    await registerServiceWorker();
    
    // Inicializar IndexedDB offline
    await initOfflineDB();
    startAutoSync(30000); // Sync a cada 30s
    
    // Restaurar treino ativo do IndexedDB se existir
    const me = store.get('me');
    if (me && !store.get('activeWorkout')) {
      const savedWorkout = await getActiveWorkoutOffline(me);
      if (savedWorkout) {
        actions.setActiveWorkout(savedWorkout);
        console.log('Treino ativo restaurado do IndexedDB');
      }
    }
    
    // Inicializar Realtime subscriptions
    await initRealtimeSubscriptions();
    
    // Configurar event listeners globais
    setupGlobalListeners();
    
    // Render inicial
    view();
    
    console.log('Reis Personal inicializado com sucesso');
  } catch (error) {
    console.error('Erro na inicialização:', error);
    mostrarAviso('Erro ao carregar o app. Recarregue a página.');
  }
}

// ============================================
// Global Event Listeners
// ============================================
function setupGlobalListeners() {
  // Segmented control (Aluno/Treinador)
  delegate(document, '#seg button', 'click', (e) => {
    const mode = Number(e.target.dataset.m);
    actions.setCoachView(mode === 1);
    view();
  });
  
  // Bottom tabs (aluno)
  delegate(document, '#tabs [data-v]', 'click', (e) => {
    actions.setTab(Number(e.target.dataset.v));
    view();
  });
  
  // More menu toggle
  const moreToggle = $('#studentMoreToggle');
  const moreMenu = $('#studentMoreMenu');
  if (moreToggle && moreMenu) {
    moreToggle.onclick = () => {
      const open = moreMenu.dataset.open === 'true';
      moreMenu.dataset.open = String(!open);
      moreToggle.setAttribute('aria-expanded', String(!open));
    };
  }
  
  // Close more menu on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.tabs-more')) {
      if (moreMenu) moreMenu.dataset.open = 'false';
      if (moreToggle) moreToggle.setAttribute('aria-expanded', 'false');
    }
  });
  
  // Escape key closes more menu
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && moreMenu?.dataset.open === 'true') {
      moreMenu.dataset.open = 'false';
      moreToggle?.setAttribute('aria-expanded', 'false');
      moreToggle?.focus();
    }
  });
  
  // Before unload - save drafts & cleanup realtime
  window.addEventListener('beforeunload', () => {
    const planner = store.get('planner');
    if (planner) {
      // Save draft logic here
    }
    cleanupRealtime();
  });
  
  // Online/offline sync
  window.addEventListener('online', () => {
    const me = store.get('me');
    if (me && localStorage.getItem('reis_pend_' + me)) {
      // sincronizarTreinoPendente()
    }
  });
}

// ============================================
// View Renderer
// ============================================
function view() {
  const coachView = store.get('coachView');
  const isLoaded = store.get('isLoaded');
  const currentUser = store.get('currentUser');
  const invalidLink = !coachView && (!store.get('urlAluno') || !store.get('perfis')[store.get('me')]);
  
  // Update segmented control
  const btnCoach = $('#btnCoach');
  const btnAluno = $('#btnAluno');
  if (btnCoach) btnCoach.classList.toggle('on', coachView);
  if (btnAluno) btnAluno.classList.toggle('on', !coachView);
  document.body.classList.toggle('is-coach', coachView);
  
  // Show/hide main sections
  const vn = $('#vn');
  const vt = $('#vt');
  const tabs = $('#tabs');
  if (vn) vn.hidden = !invalidLink;
  if (vt) vt.hidden = !coachView;
  if (tabs) tabs.hidden = coachView || invalidLink;
  
  // Render appropriate view
  if (coachView) {
    // Coach view requires authentication
    if (currentUser) {
      renderCoachView();
    } else {
      // Show login screen for coach
      import('./ui/modals.js').then(({ mostrarTelaLogin }) => mostrarTelaLogin());
    }
  } else if (isLoaded && !invalidLink) {
    renderStudentView();
  }
}

function renderCoachView() {
  const vt = $('#vt');
  if (!vt) return;
  
  const coachTab = store.get('coachTab');
  const open = store.get('open');
  
  if (coachTab === 'treinos') {
    vt.innerHTML = planLibraryHTML();
    setupPlannerListeners();
  } else if (coachTab === 'inicio') {
    vt.innerHTML = renderDashboard();
  } else if (coachTab === 'alunos') {
    vt.innerHTML = renderStudentsList();
  } else if (coachTab === 'financeiro') {
    vt.innerHTML = renderFinanceiro();
  } else if (coachTab === 'ranking') {
    vt.innerHTML = renderRankingCoach();
  } else if (coachTab === 'dados') {
    vt.innerHTML = renderDados();
  }
  
  if (open && store.get('perfis')[open]) {
    renderStudentProfile(open);
  }
  
  setupCoachListeners();
}

function renderStudentView() {
  const tab = store.get('tab');
  // Render student tabs content
  // This would call specific render functions for each tab
  renderStudentView();
}

// ============================================
// Global Helpers (for onclick handlers)
// ============================================
window.renderW = renderW;
window.toggleSerieDone = toggleSerieDone;
window.toggleSerieTipo = toggleSerieTipo;
window.iniciarExTimer = iniciarExTimer;
window.pararExTimer = pararExTimer;
window.resetExTimer = resetExTimer;
window.serieRowHTML = serieRowHTML;
window.planStudentExtras = planStudentExtras;
window.montarBlocos = montarBlocos;
window.antSeriesDe = antSeriesDe;
window.planStudentExtras = planStudentExtras;
window.montarFichaHTML = montarFichaHTML;
window.abrirBuscaExercicios = abrirBuscaExercicios;
window.templateDoCatalogo = templateDoCatalogo;
window.idTemplateCatalogo = idTemplateCatalogo;
window.obterTemplate = obterTemplate;
window.registrarModeloRecente = registrarModeloRecente;
window.atualizarTemplatesBusca = atualizarTemplatesBusca;
window.baixarBackup = baixarBackup;
window.restaurarBackup = restaurarBackup;
window.exportarDadosCSV = exportarDadosCSV;
window.saveActiveWorkout = saveActiveWorkout;

// ============================================
// Export for debugging
// ============================================
export { store, actions, view, init };

// Auto-init when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}