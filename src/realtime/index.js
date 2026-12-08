/**
 * Supabase Realtime - Subscriptions em tempo real
 * Chat ao vivo, treino ao vivo, sincronização automática
 */

import { supabase } from '../supabase/client.js';
import { store, actions } from '../store/index.js';
import { mostrarAviso } from '../ui/modals.js';

// ============================================
// Canais Realtime
// ============================================
const channels = new Map();

/**
 * Inscreve no canal de mensagens do chat
 */
export function subscribeToChat(studentKey, onMessage) {
  const channelName = `chat:${studentKey}`;
  
  if (channels.has(channelName)) {
    return channels.get(channelName);
  }
  
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'mensagens',
        filter: `aluno=eq.${studentKey}`,
      },
      (payload) => {
        const novaMsg = payload.new;
        // Atualizar store local
        const mensagens = store.get('mensagens') || {};
        if (!mensagens[studentKey]) mensagens[studentKey] = [];
        mensagens[studentKey].push(novaMsg);
        store.set('mensagens', mensagens);
        
        // Notificar se for do coach (aluno recebe)
        if (novaMsg.de === 'coach' && !store.get('coachView')) {
          onMessage?.(novaMsg);
          // Toast notification
          if (document.visibilityState === 'hidden') {
            new Notification('Nova mensagem do treinador', { body: novaMsg.texto });
          } else {
            mostrarAviso(`💬 ${novaMsg.texto}`);
          }
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'mensagens',
        filter: `aluno=eq.${studentKey}`,
      },
      (payload) => {
        // Handle message updates if needed
      }
    )
    .subscribe((status) => {
      console.log(`Realtime chat ${studentKey}:`, status);
    });
  
  channels.set(channelName, channel);
  return channel;
}

/**
 * Inscreve no canal de treinos do aluno (para coach ver ao vivo)
 */
export function subscribeToStudentWorkout(studentKey, onWorkoutUpdate) {
  const channelName = `workout:${studentKey}`;
  
  if (channels.has(channelName)) {
    return channels.get(channelName);
  }
  
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'treinos_ativos', // Tabela para treino em andamento
        filter: `aluno=eq.${studentKey}`,
      },
      (payload) => {
        onWorkoutUpdate?.(payload);
      }
    )
    .subscribe();
  
  channels.set(channelName, channel);
  return channel;
}

/**
 * Inscreve no canal de rotinas/fichas do aluno
 */
export function subscribeToStudentRoutines(studentKey, onRoutineUpdate) {
  const channelName = `routines:${studentKey}`;
  
  if (channels.has(channelName)) {
    return channels.get(channelName);
  }
  
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'rotinas',
        filter: `aluno=eq.${studentKey}`,
      },
      (payload) => {
        const rotinas = store.get('rotinas') || {};
        if (!rotinas[studentKey]) rotinas[studentKey] = { rt: [] };
        
        if (payload.eventType === 'INSERT') {
          rotinas[studentKey].rt.push(payload.new);
        } else if (payload.eventType === 'UPDATE') {
          const idx = rotinas[studentKey].rt.findIndex(r => r.id === payload.new.id);
          if (idx >= 0) rotinas[studentKey].rt[idx] = payload.new;
        } else if (payload.eventType === 'DELETE') {
          rotinas[studentKey].rt = rotinas[studentKey].rt.filter(r => r.id !== payload.old.id);
        }
        
        store.set('rotinas', rotinas);
        onRoutineUpdate?.(payload);
      }
    )
    .subscribe();
  
  channels.set(channelName, channel);
  return channel;
}

/**
 * Inscreve no canal de avisos do coach
 */
export function subscribeToCoachAlerts(coachId, onAlert) {
  const channelName = `alerts:${coachId}`;
  
  if (channels.has(channelName)) {
    return channels.get(channelName);
  }
  
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'avisos_coach',
        filter: `coach=eq.${coachId}`,
      },
      (payload) => {
        const avisos = store.get('avisosCoach') || {};
        avisos[payload.new.aluno] = payload.new;
        store.set('avisosCoach', avisos);
        onAlert?.(payload.new);
      }
    )
    .subscribe();
  
  channels.set(channelName, channel);
  return channel;
}

/**
 * Inscreve no canal de ranking (atualizações de pontuação)
 */
export function subscribeToRankingUpdates(onRankingUpdate) {
  const channelName = 'ranking:updates';
  
  if (channels.has(channelName)) {
    return channels.get(channelName);
  }
  
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'ranking_pontuacoes',
      },
      (payload) => {
        onRankingUpdate?.(payload);
      }
    )
    .subscribe();
  
  channels.set(channelName, channel);
  return channel;
}

/**
 * Inscreve no canal de presença (quem está online)
 */
export function subscribeToPresence(onPresenceChange) {
  const channelName = 'presence:global';
  
  if (channels.has(channelName)) {
    return channels.get(channelName);
  }
  
  const channel = supabase
    .channel(channelName, {
      config: { presence: { key: store.get('me') } },
    })
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      onPresenceChange?.(state);
    })
    .on('presence', { event: 'join' }, ({ key, newPresences }) => {
      console.log('User joined:', key, newPresences);
    })
    .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
      console.log('User left:', key, leftPresences);
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ user_id: store.get('me'), online_at: Date.now() });
      }
    });
  
  channels.set(channelName, channel);
  return channel;
}

/**
 * Publica presença do usuário
 */
export async function publishPresence(data = {}) {
  const channelName = 'presence:global';
  const channel = channels.get(channelName);
  if (channel) {
    await channel.track({ 
      user_id: store.get('me'), 
      ...data, 
      last_seen: Date.now() 
    });
  }
}

/**
 * Remove inscrição de um canal
 */
export function unsubscribe(channelName) {
  const channel = channels.get(channelName);
  if (channel) {
    supabase.removeChannel(channel);
    channels.delete(channelName);
  }
}

/**
 * Remove todas as inscrições
 */
export function unsubscribeAll() {
  channels.forEach((channel, name) => {
    supabase.removeChannel(channel);
  });
  channels.clear();
}

/**
 * Inicializa subscriptions baseadas no role
 */
export async function initRealtimeSubscriptions() {
  const me = store.get('me');
  const coachView = store.get('coachView');
  
  if (!me) return;
  
  if (coachView) {
    // Coach: subscribes to all students' alerts + presence
    await subscribeToCoachAlerts(me, (alerta) => {
      console.log('Novo aviso do aluno:', alerta);
    });
    
    // Subscribe to presence to see who's online
    await subscribeToPresence((state) => {
      console.log('Presence update:', state);
    });
    
    // Publish own presence
    await publishPresence({ role: 'coach', name: store.get('currentProfile')?.name });
  } else {
    // Aluno: subscribe to own chat + routines
    await subscribeToChat(me, (msg) => {
      // Render will handle display
      console.log('Nova mensagem:', msg);
    });
    
    await subscribeToStudentRoutines(me, (payload) => {
      console.log('Rotina atualizada:', payload);
    });
    
    // Publish presence
    await publishPresence({ role: 'student', name: store.get('currentProfile')?.name });
  }
}

/**
 * Cleanup no logout
 */
export function cleanupRealtime() {
  unsubscribeAll();
}

export { channels };