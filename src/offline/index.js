/**
 * Offline-First com IndexedDB (Dexie.js)
 * Permite execução de treino offline + fila de sincronização
 */

import { openDB } from 'idb';

// ============================================
// Configuração do Banco
// ============================================
const DB_NAME = 'reis-personal-offline';
const DB_VERSION = 1;

const STORES = {
  // Treinos ativos sendo executados
  activeWorkouts: 'activeWorkouts',
  // Fila de operações pendentes para sync
  syncQueue: 'syncQueue',
  // Cache de dados do Supabase
  cache: 'cache',
  // Rascunhos do planner
  drafts: 'drafts',
  // Execuções de séries offline
  executions: 'executions',
};

// ============================================
// Inicialização
// ============================================
let dbPromise = null;

export async function initOfflineDB() {
  if (dbPromise) return dbPromise;
  
  dbPromise = openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Active workouts
      if (!db.objectStoreNames.contains(STORES.activeWorkouts)) {
        const store = db.createObjectStore(STORES.activeWorkouts, { keyPath: 'userId' });
        store.createIndex('updatedAt', 'updatedAt');
      }
      
      // Sync queue
      if (!db.objectStoreNames.contains(STORES.syncQueue)) {
        const store = db.createObjectStore(STORES.syncQueue, { keyPath: 'id', autoIncrement: true });
        store.createIndex('type', 'type');
        store.createIndex('status', 'status');
        store.createIndex('createdAt', 'createdAt');
        store.createIndex('userId', 'userId');
      }
      
      // Cache
      if (!db.objectStoreNames.contains(STORES.cache)) {
        const store = db.createObjectStore(STORES.cache, { keyPath: 'key' });
        store.createIndex('expiresAt', 'expiresAt');
      }
      
      // Drafts
      if (!db.objectStoreNames.contains(STORES.drafts)) {
        const store = db.createObjectStore(STORES.drafts, { keyPath: 'id' });
        store.createIndex('userId', 'userId');
        store.createIndex('updatedAt', 'updatedAt');
      }
      
      // Executions (series completadas offline)
      if (!db.objectStoreNames.contains(STORES.executions)) {
        const store = db.createObjectStore(STORES.executions, { keyPath: 'id', autoIncrement: true });
        store.createIndex('userId', 'userId');
        store.createIndex('workoutId', 'workoutId');
        store.createIndex('exerciseIndex', 'exerciseIndex');
        store.createIndex('seriesIndex', 'seriesIndex');
        store.createIndex('synced', 'synced');
        store.createIndex('timestamp', 'timestamp');
      }
    },
  });
  
  return dbPromise;
}

// ============================================
// Active Workout (treino em andamento)
// ============================================
export async function saveActiveWorkoutOffline(userId, workout) {
  const db = await initOfflineDB();
  await db.put(STORES.activeWorkouts, {
    userId,
    ...workout,
    updatedAt: Date.now(),
  });
}

export async function getActiveWorkoutOffline(userId) {
  const db = await initOfflineDB();
  return db.get(STORES.activeWorkouts, userId);
}

export async function clearActiveWorkoutOffline(userId) {
  const db = await initOfflineDB();
  await db.delete(STORES.activeWorkouts, userId);
}

// ============================================
// Sync Queue
// ============================================
export const SYNC_TYPES = {
  SAVE_WORKOUT: 'save_workout',
  SAVE_ROUTINE: 'save_routine',
  SAVE_PROFILE: 'save_profile',
  SEND_MESSAGE: 'send_message',
  SAVE_HABITS: 'save_habits',
  SAVE_COOPER: 'save_cooper',
  SAVE_ANAMNESIS: 'save_anamnesis',
  SAVE_PROGRESSION: 'save_progression',
};

export async function enqueueSync(userId, type, payload, options = {}) {
  const db = await initOfflineDB();
  const id = await db.add(STORES.syncQueue, {
    userId,
    type,
    payload,
    status: 'pending',
    retryCount: 0,
    maxRetries: options.maxRetries ?? 3,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
  return id;
}

export async function getPendingSync(userId) {
  const db = await initOfflineDB();
  return db.getAllFromIndex(STORES.syncQueue, 'userId', userId);
}

export async function getAllPendingSync() {
  const db = await initOfflineDB();
  return db.getAllFromIndex(STORES.syncQueue, 'status', 'pending');
}

export async function updateSyncStatus(id, status, error = null) {
  const db = await initOfflineDB();
  const item = await db.get(STORES.syncQueue, id);
  if (item) {
    item.status = status;
    item.error = error;
    item.updatedAt = Date.now();
    if (status === 'retry') item.retryCount++;
    await db.put(STORES.syncQueue, item);
  }
}

export async function removeSyncItem(id) {
  const db = await initOfflineDB();
  await db.delete(STORES.syncQueue, id);
}

// ============================================
// Cache
// ============================================
export async function setCache(key, data, ttlMs = 5 * 60 * 1000) {
  const db = await initOfflineDB();
  await db.put(STORES.cache, {
    key,
    data,
    expiresAt: Date.now() + ttlMs,
    createdAt: Date.now(),
  });
}

export async function getCache(key) {
  const db = await initOfflineDB();
  const item = await db.get(STORES.cache, key);
  if (!item) return null;
  if (item.expiresAt < Date.now()) {
    await db.delete(STORES.cache, key);
    return null;
  }
  return item.data;
}

export async function clearExpiredCache() {
  const db = await initOfflineDB();
  const now = Date.now();
  const tx = db.transaction(STORES.cache, 'readwrite');
  const store = tx.store;
  let cursor = await store.index('expiresAt').openCursor(IDBKeyRange.upperBound(now));
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

// ============================================
// Drafts (Planner)
// ============================================
export async function saveDraftOffline(id, draft) {
  const db = await initOfflineDB();
  await db.put(STORES.drafts, {
    id,
    ...draft,
    updatedAt: Date.now(),
  });
}

export async function getDraftOffline(id) {
  const db = await initOfflineDB();
  return db.get(STORES.drafts, id);
}

export async function getAllDraftsOffline(userId) {
  const db = await initOfflineDB();
  return db.getAllFromIndex(STORES.drafts, 'userId', userId);
}

export async function deleteDraftOffline(id) {
  const db = await initOfflineDB();
  await db.delete(STORES.drafts, id);
}

// ============================================
// Executions (Séries completadas offline)
// ============================================
export async function saveExecutionOffline(execution) {
  const db = await initOfflineDB();
  return db.add(STORES.executions, {
    ...execution,
    synced: false,
    timestamp: Date.now(),
  });
}

export async function getUnsyncedExecutions(userId) {
  const db = await initOfflineDB();
  return db.getAllFromIndex(STORES.executions, 'userId', userId);
}

export async function markExecutionSynced(id) {
  const db = await initOfflineDB();
  const item = await db.get(STORES.executions, id);
  if (item) {
    item.synced = true;
    await db.put(STORES.executions, item);
  }
}

// ============================================
// Sync Processor
// ============================================
import { supabase, saveAppSection, savePartial } from '../supabase/client.js';
import { store } from '../store/index.js';

const syncHandlers = {
  [SYNC_TYPES.SAVE_WORKOUT]: async (payload) => {
    const { userId, workout } = payload;
    await saveAppSection('treinos', userId, workout);
  },
  [SYNC_TYPES.SAVE_ROUTINE]: async (payload) => {
    const { userId, routine } = payload;
    await saveAppSection('rotinas', userId, routine);
  },
  [SYNC_TYPES.SEND_MESSAGE]: async (payload) => {
    const { studentKey, text } = payload;
    await supabase.rpc('reis_send_chat_message', { p_student_key: studentKey, p_text: text });
  },
  // Add more handlers as needed
};

export async function processSyncQueue() {
  if (!navigator.onLine) return { processed: 0, failed: 0 };
  
  const db = await initOfflineDB();
  const pending = await db.getAllFromIndex(STORES.syncQueue, 'status', 'pending');
  
  let processed = 0;
  let failed = 0;
  
  for (const item of pending) {
    if (item.retryCount >= item.maxRetries) {
      await updateSyncStatus(item.id, 'failed', 'Max retries exceeded');
      failed++;
      continue;
    }
    
    try {
      await updateSyncStatus(item.id, 'processing');
      const handler = syncHandlers[item.type];
      if (handler) {
        await handler(item.payload);
      }
      await removeSyncItem(item.id);
      processed++;
    } catch (error) {
      console.error(`Sync failed for ${item.type}:`, error);
      await updateSyncStatus(item.id, 'retry', error.message);
      failed++;
    }
  }
  
  return { processed, failed };
}

// Auto-sync when online
let syncInterval = null;

export function startAutoSync(intervalMs = 30000) {
  if (syncInterval) return;
  
  const runSync = async () => {
    if (navigator.onLine) {
      await processSyncQueue();
    }
  };
  
  // Run immediately
  runSync();
  
  // Then interval
  syncInterval = setInterval(runSync, intervalMs);
  
  // Also sync on online event
  window.addEventListener('online', runSync);
}

export function stopAutoSync() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
  window.removeEventListener('online', runSync);
}

// ============================================
// Workout Execution Offline
// ============================================
export async function saveSeriesExecutionOffline(userId, workoutId, exerciseIndex, seriesIndex, seriesData) {
  return saveExecutionOffline({
    userId,
    workoutId,
    exerciseIndex,
    seriesIndex,
    ...seriesData,
  });
}

export async function syncWorkoutExecutions(userId, workoutId) {
  const executions = await getUnsyncedExecutions(userId);
  const workoutExecutions = executions.filter(e => e.workoutId === workoutId && !e.synced);
  
  for (const exec of workoutExecutions) {
    try {
      // Apply to local store first
      const workout = store.get('activeWorkout');
      if (workout && workout.ex[exec.exerciseIndex]?.s[exec.seriesIndex]) {
        workout.ex[exec.exerciseIndex].s[exec.seriesIndex] = {
          ...workout.ex[exec.exerciseIndex].s[exec.seriesIndex],
          ...exec,
        };
        // Save to localStorage as backup
        localStorage.setItem(`reis_supabase_treino_ativo_${userId}`, JSON.stringify(workout));
      }
      await markExecutionSynced(exec.id);
    } catch (error) {
      console.error('Failed to sync execution:', error);
    }
  }
}

// ============================================
// Utility: Check storage quota
// ============================================
export async function getStorageInfo() {
  if (!navigator.storage?.estimate) return null;
  const estimate = await navigator.storage.estimate();
  return {
    usage: estimate.usage,
    quota: estimate.quota,
    usagePercent: estimate.quota ? (estimate.usage / estimate.quota * 100).toFixed(1) : 0,
  };
}

// ============================================
// Clear all offline data (for logout/reset)
// ============================================
export async function clearAllOfflineData() {
  const db = await initOfflineDB();
  await Promise.all(
    Object.values(STORES).map(storeName => db.clear(storeName))
  );
}