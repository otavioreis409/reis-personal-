/**
 * Cliente Supabase e helpers de autenticação
 * Centraliza toda comunicação com o backend
 */

import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../../config.js';
import { store, actions } from '../../store/index.js';
import { mostrarAviso } from '../../ui/modals.js'; // Will be created

// Initialize Supabase client using global from UMD build
const { createClient } = window.supabase;
export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { 
    autoRefreshToken: true, 
    persistSession: true, 
    detectSessionInUrl: true 
  }
});

// ============================================
// Auth State Listener
// ============================================
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') {
    setTimeout(abrirModalNovaSenha, 0);
  }
});

// ============================================
// Auth Helpers
// ============================================
export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  return session;
}

export async function signUp(email, password, nome) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { 
      data: { name: nome },
      emailRedirectTo: window.location.origin + window.location.pathname
    }
  });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  if (error) throw error;
}

export async function updatePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// ============================================
// RPC Wrappers
// ============================================
export async function getCurrentProfile() {
  const { data, error } = await supabase.rpc('reis_get_current_profile');
  if (error) throw error;
  return data;
}

export async function getAppData() {
  const { data, error } = await supabase.rpc('reis_get_app_data');
  if (error) throw error;
  return data;
}

export async function getStudents() {
  const { data, error } = await supabase.rpc('reis_get_students');
  if (error) throw error;
  return data;
}

export async function saveAppData(payload) {
  const { error } = await supabase.rpc('reis_save_app_data', { p_payload: payload });
  if (error) throw error;
  return true;
}

export async function saveAppSection(section, key, payload) {
  const { error } = await supabase.rpc('reis_save_app_section', { 
    p_section: section, 
    p_key: String(key), 
    p_payload: payload 
  });
  if (error) throw error;
  return true;
}

export async function deleteAppSection(section, key) {
  const { error } = await supabase.rpc('reis_delete_app_section', { 
    p_section: section, 
    p_key: String(key) 
  });
  if (error) throw error;
  return true;
}

export async function createStudent(key, profile) {
  const { error } = await supabase.rpc('reis_create_student', { p_key: String(key), p_profile: profile });
  if (error) throw error;
  return true;
}

export async function deleteStudent(key) {
  const { error } = await supabase.rpc('reis_delete_student', { p_key: String(key) });
  if (error) throw error;
  return true;
}

export async function sendChatMessage(studentKey, text) {
  const { error } = await supabase.rpc('reis_send_chat_message', { 
    p_student_key: studentKey, 
    p_text: text 
  });
  if (error) throw error;
  return true;
}

// ============================================
// Cloud Sync Helpers
// ============================================
const cloudSaveLabels = {
  saving: 'Salvando…',
  saved: 'Dados salvos',
  error: 'Falha ao salvar'
};

export function beginCloudSave() {
  if (!store.get('cloudSavePending')) store.set('cloudSaveFailed', false);
  actions.incrementCloudPending();
  actions.setCloudSaveStatus('saving');
}

export function finishCloudSave(ok) {
  if (!ok) store.set('cloudSaveFailed', true);
  actions.decrementCloudPending();
  const pending = store.get('cloudSavePending');
  actions.setCloudSaveStatus(pending ? 'saving' : store.get('cloudSaveFailed') ? 'error' : 'saved');
}

export async function savePartial(section, key, data) {
  if (!store.get('isLoaded') || !key) return false;
  beginCloudSave();
  try {
    await saveAppSection(section, key, data);
    // Update local store
    const current = store.get(section) || {};
    if (data === null) delete current[key];
    else current[key] = data;
    store.set(section, current);
    finishCloudSave(true);
    return true;
  } catch (e) {
    console.error('Erro ao salvar no Supabase:', e);
    finishCloudSave(false);
    mostrarAviso('Não foi possível salvar na nuvem. Verifique a internet e tente novamente.');
    return false;
  }
}

export async function savePartialDelete(section, key) {
  if (!store.get('isLoaded')) return false;
  beginCloudSave();
  try {
    await deleteAppSection(section, key);
    const current = store.get(section) || {};
    delete current[key];
    store.set(section, current);
    finishCloudSave(true);
    return true;
  } catch (e) {
    console.error('Erro ao excluir no Supabase:', e);
    finishCloudSave(false);
    mostrarAviso('Não foi possível salvar na nuvem. Verifique a internet e tente novamente.');
    return false;
  }
}

// ============================================
// Real-time Subscriptions (para Sprint 4.3)
// ============================================
export function subscribeToMessages(callback) {
  return supabase
    .channel('messages')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'mensagens' }, callback)
    .subscribe();
}

export function subscribeToWorkouts(studentKey, callback) {
  return supabase
    .channel(`workouts-${studentKey}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'treinos', filter: `aluno=eq.${studentKey}` }, callback)
    .subscribe();
}

export function subscribeToRoutines(studentKey, callback) {
  return supabase
    .channel(`routines-${studentKey}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'rotinas', filter: `aluno=eq.${studentKey}` }, callback)
    .subscribe();
}

// ============================================
// Inicialização completa
// ============================================
export async function inicializarSessao() {
  const session = await getSession();
  if (!session) {
    actions.setCurrentUser(null);
    actions.setCurrentProfile(null);
    actions.setLoaded(false);
    // Mostrar tela de login
    const { mostrarTelaLogin } = await import('../ui/modals.js');
    mostrarTelaLogin();
    return false;
  }
  
  const [profile, appData] = await Promise.all([
    getCurrentProfile(),
    getAppData()
  ]);
  
  actions.setCurrentUser(session.user);
  actions.setCurrentProfile(profile);
  actions.setMe(profile.app_key);
  actions.setCoachView(profile.role === 'trainer');
  actions.setEmailAluno(profile.email || session.user.email || '');
  
  // Load all data into store
  Object.keys(appData || {}).forEach(k => {
    store.set(k, appData[k] || {});
  });
  
  if (store.get('coachView')) {
    const students = await getStudents();
    store.set('perfis', students || {});
  } else if (profile.profile) {
    const perfis = store.get('perfis') || {};
    perfis[store.get('me')] = profile.profile;
    store.set('perfis', perfis);
  }
  
  actions.setLoaded(true);
  return true;
}

// Re-export store actions for convenience
export { store, actions } from '../../store/index.js';