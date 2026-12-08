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
import { planLibraryHTML } from './planner/index.js';
import { initOfflineDB, startAutoSync, saveActiveWorkoutOffline, getActiveWorkoutOffline } from './offline/index.js';
import { initRealtimeSubscriptions, cleanupRealtime } from './realtime/index.js';
import { initMonitoring } from './monitoring/index.js';

// ============================================
// Variáveis globais necessárias para compatibilidade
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
// Inicialização
// ============================================
async function init() {
  try {
    // Inicializar Monitoring (primeiro para capturar erros de init)
    initMonitoring();
    
    // Inicializar IndexedDB offline
    await initOfflineDB();
    startAutoSync(30000); // Sync a cada 30s
    
    // Carregar sessão e dados
    await inicializarSessao();
    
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
  window.initApp = init; // Expor para uso pelo modal de login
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
// View Renderer (simplified)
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
}

function renderDashboard() {
  // Simplified - would use the full dashboard HTML from app.js
  return '<div>Dashboard do Treinador</div>';
}

function renderStudentsList() {
  return '<div>Lista de Alunos</div>';
}

function renderFinanceiro() {
  return '<div>Financeiro</div>';
}

function renderRankingCoach() {
  return '<div>Ranking</div>';
}

function renderDados() {
  return '<div>Dados</div>';
}

function renderStudentProfile(u) {
  return '<div>Perfil do Aluno</div>';
}

function setupPlannerListeners() {
  // Planner event delegation
  delegate(document, '[data-plan]', 'click', async (e) => {
    const action = e.target.dataset.plan;
    // Handle planner actions
  });
}

function setupCoachListeners() {
  // Coach tab navigation
  delegate(document, '[data-coach-tab]', 'click', (e) => {
    actions.setCoachTab(e.target.dataset.coachTab);
    view();
  });
  
  // Open student profile
  delegate(document, '[data-c="open"]', 'click', (e) => {
    actions.setOpen(e.target.dataset.id);
    view();
  });
}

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