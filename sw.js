// Service Worker para Reis Personal - Notificações e Cache Offline
const CACHE_NAME = 'reis-personal-v2';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/app.js',
  '/estilo.css',
  '/layout-v2.css',
  '/spell-ui.css',
  '/training-planner.js',
  '/catalogo-treinos.js',
  '/importador-exercicios.js',
  '/src/main.js',
  '/src/store/index.js',
  '/src/planner/index.js',
  '/src/features/student/renderers.js',
  '/src/features/coach/renderers.js',
  '/src/supabase/client.js',
  '/src/offline/index.js',
  '/src/realtime/index.js',
  '/src/monitoring/index.js',
  '/src/ui/modals.js',
  '/src/utils/date.js',
  '/src/utils/format.js',
  '/src/utils/exercise.js',
  '/src/utils/dom.js',
  '/src/utils/app-helpers.js',
  '/banco-exercicios/exercicios.json',
  '/reis-workout-library-seed.json',
  '/tokens.json',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Barlow+Condensed:wght@600;700;800&display=swap',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
  'https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js',
  'https://cdn.jsdelivr.net/npm/idb@8.0.0/build/index.js'
];

// Install - cache static assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate - clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => 
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch - network first, fallback to cache
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});

// Push notifications
self.addEventListener('push', event => {
  if (!event.data) return;
  
  const data = event.data.json();
  const options = {
    body: data.body || 'Hora do treino!',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    vibrate: [200, 100, 200],
    data: data.data || {},
    actions: [
      { action: 'open', title: 'Abrir app' },
      { action: 'dismiss', title: 'Depois' }
    ],
    requireInteraction: true
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title || 'Reis Personal', options)
  );
});

// Notification click
self.addEventListener('notificationclick', event => {
  event.notification.close();
  
  if (event.action === 'dismiss') return;
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clients => {
        if (clients.length > 0) {
          clients[0].focus();
          return;
        }
        return clients.openWindow('/');
      })
  );
});

// Background sync for offline workout sync
self.addEventListener('sync', event => {
  if (event.tag === 'sync-workout') {
    event.waitUntil(syncPendingWorkouts());
  }
});

async function syncPendingWorkouts() {
  const db = await openDB();
  const pending = await db.getAll('syncQueue');
  
  for (const item of pending) {
    try {
      await fetch(item.url, {
        method: item.method,
        headers: item.headers,
        body: item.body
      });
      await deleteFromQueue(item.id);
    } catch (e) {
      console.error('Sync failed for', item.id, e);
    }
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('reis-personal-sync', 1);
    request.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('syncQueue')) {
        db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function deleteFromQueue(id) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('reis-personal-sync', 1);
    request.onsuccess = e => {
      const db = e.target.result;
      const tx = db.transaction('syncQueue', 'readwrite');
      tx.objectStore('syncQueue').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
    request.onerror = () => reject(request.error);
  });
}