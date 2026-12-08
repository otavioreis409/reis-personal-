/**
 * Error Tracking & Monitoring (Sentry-compatible)
 * Captura erros JS em produção, associa ao usuário, replay de sessão
 * 
 * Se SENTRY_DSN não configurado, usa console.localStorage fallback
 */

import { store } from '../store/index.js';
import { hoje } from '../utils/date.js';

// ============================================
// Configuração
// ============================================
// SENTRY_DSN pode ser definido via: meta tag <meta name="sentry-dsn" content="..."> ou global SENTRY_DSN
const SENTRY_DSN = (typeof window !== 'undefined' && window.SENTRY_DSN) || 
  (document.querySelector('meta[name="sentry-dsn"]')?.content) || 
  null;
const MAX_BREADCRUMBS = 50;
const MAX_LOCALSTORAGE_LOGS = 100;

// Estado interno
let breadcrumbs = [];
let isInitialized = false;
let originalConsoleError = console.error;
let originalConsoleWarn = console.warn;

// ============================================
// Utilitários
// ============================================
function getUserContext() {
  return {
    id: store.get('me'),
    email: store.get('emailAluno'),
    role: store.get('coachView') ? 'coach' : 'student',
    username: store.get('currentProfile')?.name,
  };
}

function getAppContext() {
  return {
    coachView: store.get('coachView'),
    tab: store.get('tab'),
    coachTab: store.get('coachTab'),
    openStudent: store.get('open'),
    activeWorkout: store.get('activeWorkout') ? true : false,
    plannerActive: store.get('planner') ? true : false,
    isLoaded: store.get('isLoaded'),
    url: window.location.href,
    userAgent: navigator.userAgent,
    online: navigator.onLine,
    date: hoje(),
  };
}

function serializeError(error) {
  if (!error) return null;
  
  const err = error instanceof Error ? error : new Error(String(error));
  
  return {
    message: err.message,
    name: err.name,
    stack: err.stack,
    cause: err.cause ? serializeError(err.cause) : undefined,
  };
}

function addBreadcrumb(category, message, data = {}, level = 'info') {
  breadcrumbs.push({
    timestamp: Date.now(),
    category,
    message,
    data,
    level,
  });
  
  // Manter apenas os últimos N
  if (breadcrumbs.length > MAX_BREADCRUMBS) {
    breadcrumbs = breadcrumbs.slice(-MAX_BREADCRUMBS);
  }
}

// ============================================
// Fallback LocalStorage (quando sem Sentry DSN)
// ============================================
function saveLogLocalStorage(entry) {
  try {
    const logs = JSON.parse(localStorage.getItem('reis_error_logs') || '[]');
    logs.unshift(entry);
    if (logs.length > MAX_LOCALSTORAGE_LOGS) logs.length = MAX_LOCALSTORAGE_LOGS;
    localStorage.setItem('reis_error_logs', JSON.stringify(logs));
  } catch (e) {
    // Ignore quota exceeded
  }
}

function getLocalStorageLogs() {
  try {
    return JSON.parse(localStorage.getItem('reis_error_logs') || '[]');
  } catch {
    return [];
  }
}

function clearLocalStorageLogs() {
  localStorage.removeItem('reis_error_logs');
}

// ============================================
// Captura de erros
// ============================================
function captureException(error, context = {}) {
  const entry = {
    timestamp: Date.now(),
    date: new Date().toISOString(),
    error: serializeError(error),
    user: getUserContext(),
    app: getAppContext(),
    breadcrumbs: [...breadcrumbs],
    context,
    environment: 'production',
    release: '2.0.0',
  };
  
  if (SENTRY_DSN) {
    // Enviar para Sentry (fetch)
    fetch(`${SENTRY_DSN}/api/store/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
      keepalive: true,
    }).catch(() => saveLogLocalStorage(entry));
  } else {
    saveLogLocalStorage(entry);
    console.error('[ErrorTracker]', entry);
  }
  
  return entry;
}

function captureMessage(message, level = 'info', context = {}) {
  const entry = {
    timestamp: Date.now(),
    date: new Date().toISOString(),
    message,
    level,
    user: getUserContext(),
    app: getAppContext(),
    breadcrumbs: [...breadcrumbs],
    context,
  };
  
  if (SENTRY_DSN) {
    fetch(`${SENTRY_DSN}/api/store/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
      keepalive: true,
    }).catch(() => saveLogLocalStorage(entry));
  } else {
    saveLogLocalStorage(entry);
    console.log(`[ErrorTracker:${level}]`, message, context);
  }
  
  return entry;
}

// ============================================
// Setup Global Handlers
// ============================================
function setupGlobalHandlers() {
  // Unhandled promise rejections
  window.addEventListener('unhandledrejection', (event) => {
    addBreadcrumb('error', 'Unhandled Promise Rejection', { reason: event.reason }, 'error');
    captureException(event.reason, { type: 'unhandledrejection' });
    // Don't prevent default to avoid console noise in dev
  });
  
  // Global error handler
  window.addEventListener('error', (event) => {
    addBreadcrumb('error', 'Global Error', { 
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    }, 'error');
    captureException(event.error || new Error(event.message), { 
      type: 'global_error',
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });
  });
  
  // Console error/warn interception
  console.error = (...args) => {
    addBreadcrumb('console', 'console.error', { args: args.map(String) }, 'error');
    originalConsoleError.apply(console, args);
  };
  
  console.warn = (...args) => {
    addBreadcrumb('console', 'console.warn', { args: args.map(String) }, 'warning');
    originalConsoleWarn.apply(console, args);
  };
}

// ============================================
// Session Replay (simplificado)
// ============================================
let sessionReplayEvents = [];
const MAX_REPLAY_EVENTS = 200;

function recordReplayEvent(type, data) {
  sessionReplayEvents.push({
    timestamp: Date.now(),
    type,
    data,
    url: window.location.href,
  });
  
  if (sessionReplayEvents.length > MAX_REPLAY_EVENTS) {
    sessionReplayEvents = sessionReplayEvents.slice(-MAX_REPLAY_EVENTS);
  }
}

function setupReplayRecording() {
  // Clicks
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button, a, input, select, [data-c], [data-plan]');
    if (target) {
      recordReplayEvent('click', {
        tag: target.tagName,
        id: target.id,
        class: target.className,
        text: target.textContent?.slice(0, 50),
        'data-c': target.dataset.c,
        'data-plan': target.dataset.plan,
        x: e.clientX,
        y: e.clientY,
      });
    }
  }, true);
  
  // Input changes
  document.addEventListener('input', (e) => {
    if (e.target.matches('input, textarea, select')) {
      recordReplayEvent('input', {
        id: e.target.id,
        name: e.target.name,
        type: e.target.type,
        value: e.target.type === 'password' ? '[hidden]' : e.target.value?.slice(0, 100),
      });
    }
  }, true);
  
  // Navigation
  document.addEventListener('click', (e) => {
    if (e.target.matches('[data-v], [data-coach-tab], [data-c="open"]')) {
      recordReplayEvent('navigation', {
        target: e.target.dataset.v || e.target.dataset.coachTab || e.target.dataset.c,
      });
    }
  }, true);
  
  // Errors
  window.addEventListener('error', (e) => {
    recordReplayEvent('error', { message: e.message });
  });
  
  // Network (fetch/XHR)
  const originalFetch = window.fetch;
  window.fetch = async (...args) => {
    const start = Date.now();
    try {
      const response = await originalFetch(...args);
      recordReplayEvent('fetch', {
        url: args[0],
        method: args[1]?.method || 'GET',
        status: response.status,
        duration: Date.now() - start,
      });
      return response;
    } catch (error) {
      recordReplayEvent('fetch_error', {
        url: args[0],
        error: error.message,
        duration: Date.now() - start,
      });
      throw error;
    }
  };
}

function getReplayData() {
  return [...sessionReplayEvents];
}

// ============================================
// Inicialização
// ============================================
export function initMonitoring() {
  if (isInitialized) return;
  
  setupGlobalHandlers();
  setupReplayRecording();
  isInitialized = true;
  
  console.log('[Monitoring] Initialized', SENTRY_DSN ? 'with Sentry' : 'localStorage fallback');
}

// ============================================
// API Pública
// ============================================
export const monitoring = {
  init: initMonitoring,
  captureException,
  captureMessage,
  addBreadcrumb,
  getReplayData,
  getLocalStorageLogs,
  clearLocalStorageLogs,
  
  // Helpers para uso no código
  trackError: (error, context) => {
    addBreadcrumb('manual', 'trackError', context, 'error');
    return captureException(error, context);
  },
  
  trackEvent: (name, data) => {
    addBreadcrumb('event', name, data);
    return captureMessage(name, 'info', data);
  },
  
  trackUserAction: (action, details) => {
    addBreadcrumb('user_action', action, details);
    recordReplayEvent('user_action', { action, ...details });
  },
  
  setUserContext: (context) => {
    // Store additional user context
  },
  
  setTag: (key, value) => {
    addBreadcrumb('tag', key, { value });
  },
};

export default monitoring;