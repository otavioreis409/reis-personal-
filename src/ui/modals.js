/**
 * Sistema de Modais
 * Gerencia modais da aplicação de forma centralizada
 */

import { store } from '../store/index.js';
import { esc } from '../utils/format.js';
import { spellSpinnerHTML, toast } from '../utils/dom.js';

// Referências aos modais do HTML
const MODAL_IDS = [
  'modalRpeInfo',
  'modalCheckin', 
  'modalAplicarTemplate',
  'modalBuscaEx',
  'modalResumo',
  'modalIA'
];

/**
 * Abre modal por ID
 */
export function abrirModal(id, content) {
  const modal = document.getElementById(id);
  if (!modal) return;
  if (content) modal.innerHTML = content;
  modal.hidden = false;
  // Focus first focusable element
  setTimeout(() => {
    const focusable = modal.querySelector('button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
    focusable?.focus();
  }, 50);
}

/**
 * Fecha modal
 */
export function fecharModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.hidden = true;
}

/**
 * Fecha todos os modais
 */
export function fecharTodosModais() {
  MODAL_IDS.forEach(id => fecharModal(id));
}

/**
 * Modal de confirmação genérico
 */
export function confirmar(titulo, mensagem, onConfirm, onCancel) {
  const modal = document.getElementById('modalCheckin');
  modal.innerHTML = `
    <div class="modal-box">
      <h3 style="color:var(--pri);margin-bottom:8px">${esc(titulo)}</h3>
      <p class="mu" style="margin-bottom:16px">${esc(mensagem)}</p>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button class="btn g" id="modalCancel">Cancelar</button>
        <button class="btn t" id="modalConfirm">Confirmar</button>
      </div>
    </div>`;
  modal.hidden = false;
  
  document.getElementById('modalConfirm').onclick = () => {
    modal.hidden = true;
    onConfirm?.();
  };
  document.getElementById('modalCancel').onclick = () => {
    modal.hidden = true;
    onCancel?.();
  };
}

/**
 * Modal de input genérico
 */
export function prompt(titulo, placeholder, onSubmit, valorInicial = '') {
  const modal = document.getElementById('modalCheckin');
  modal.innerHTML = `
    <div class="modal-box" style="max-width:400px">
      <h3 style="color:var(--pri);margin-bottom:8px">${esc(titulo)}</h3>
      <input class="t" id="modalPromptInput" placeholder="${esc(placeholder)}" value="${esc(valorInicial)}" style="margin-bottom:16px">
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button class="btn g" id="modalCancel">Cancelar</button>
        <button class="btn t" id="modalSubmit">OK</button>
      </div>
    </div>`;
  modal.hidden = false;
  
  const input = document.getElementById('modalPromptInput');
  input.focus();
  input.select();
  
  const submit = () => {
    const val = input.value.trim();
    modal.hidden = true;
    onSubmit?.(val);
  };
  
  document.getElementById('modalSubmit').onclick = submit;
  document.getElementById('modalCancel').onclick = () => modal.hidden = true;
  input.onkeydown = e => { if (e.key === 'Enter') submit(); };
}

/**
 * Toast notification (re-export from dom)
 */
export { toast } from '../utils/dom.js';

/**
 * Loading spinner HTML
 */
export { spellSpinnerHTML } from '../utils/dom.js';

/**
 * Mostra aviso (toast)
 */
export function mostrarAviso(msg) {
  toast(msg);
}

/**
 * Modal de nova senha (recovery)
 */
export function abrirModalNovaSenha() {
  const modal = document.getElementById('modalCheckin');
  modal.innerHTML = `
    <div class="modal-box" style="max-width:360px">
      <h3 style="color:var(--pri);margin-bottom:8px">Criar nova senha</h3>
      <input class="t" id="novaSenhaSupabase" type="password" autocomplete="new-password" placeholder="Nova senha (mínimo 8 caracteres)" style="margin-bottom:8px">
      <input class="t" id="confirmarNovaSenhaSupabase" type="password" autocomplete="new-password" placeholder="Repita a nova senha" style="margin-bottom:8px">
      <div id="erroNovaSenhaSupabase" role="alert" style="color:var(--danger);margin-bottom:10px;display:none"></div>
      <button class="btn t" id="salvarNovaSenhaSupabase">Salvar senha</button>
    </div>`;
  modal.hidden = false;
  
  document.getElementById('salvarNovaSenhaSupabase').onclick = async () => {
    const senha = document.getElementById('novaSenhaSupabase').value;
    const repetida = document.getElementById('confirmarNovaSenhaSupabase').value;
    const erro = document.getElementById('erroNovaSenhaSupabase');
    
    if (senha.length < 8 || senha !== repetida) {
      erro.textContent = senha.length < 8 ? 'Use pelo menos 8 caracteres.' : 'As senhas não coincidem.';
      erro.style.display = 'block';
      return;
    }
    
    const { updatePassword } = await import('../supabase/client.js');
    try {
      await updatePassword(senha);
      modal.hidden = true;
      alert('Senha atualizada. Entre novamente com a nova senha.');
      const { signOut } = await import('../supabase/client.js');
      await signOut();
      location.reload();
    } catch (error) {
      erro.textContent = error.message;
      erro.style.display = 'block';
    }
  };
}

/**
 * Modal de login do coach
 */
export function abrirModalLoginCoach() {
  // Implementation will use the existing login overlay
  import('../features/auth/login.js').then(({ mostrarTelaLogin }) => {
    mostrarTelaLogin();
  });
}

/**
 * Tela de Login/Cadastro (portada do app.js original)
 * Mostra overlay de autenticação
 */
export function mostrarTelaLogin() {
  if (document.getElementById('loginOverlay')) { 
    document.getElementById('loginOverlay').style.display = 'flex'; 
    hideSegmentedControl();
    return; 
  }
  
  const ov = document.createElement('div');
  ov.id = 'loginOverlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:10000;overflow:auto;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:24px;padding-top:max(24px,env(safe-area-inset-top));padding-bottom:max(24px,env(safe-area-inset-bottom))';
  ov.innerHTML = `<div style="width:100%;max-width:360px">
    <h1 style="font-family:var(--fd);font-size:clamp(1.75rem,5vw,2rem);font-weight:800;color:var(--pri);text-align:center;margin-bottom:4px">Reis <span style="color:var(--tx)">Personal</span></h1>
    <p style="text-align:center;color:var(--mu);margin-bottom:24px;font-size:.9rem">Entre com seu e-mail e senha. Alunos precisam ser cadastrados pelo treinador.</p>
    <input class="t" id="loginEmail" type="email" autocomplete="email" placeholder="Seu e-mail" style="margin-bottom:8px;font-size:16px">
    <input class="t" id="loginSenha" type="password" autocomplete="current-password" placeholder="Senha" style="margin-bottom:8px;font-size:16px">
    <input class="t" id="loginNome" type="text" autocomplete="name" placeholder="Seu nome" style="margin-bottom:8px;display:none;font-size:16px">
    <div id="loginErro" role="alert" style="color:var(--danger);font-size:.82rem;margin-bottom:10px;display:none"></div>
    <button class="btn t" id="btnEntrar" style="margin:10px 0;width:100%;min-height:48px">Entrar</button>
    <button class="btn g" id="btnAlternarCriar" style="width:100%;min-height:48px">Primeiro acesso / criar conta</button>
    <button class="btn g" id="btnRecuperarSenha" style="width:100%;margin-top:8px;min-height:48px">Esqueci minha senha</button>
  </div>`;
  document.body.appendChild(ov);
  hideSegmentedControl();
  
  const erro = document.getElementById('loginErro');
  const mostrarErro = msg => { erro.textContent = msg; erro.style.display = 'block'; };
  
  const entrar = async () => {
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginSenha').value;
    const nome = document.getElementById('loginNome').value.trim();
    const btn = document.getElementById('btnEntrar');
    erro.style.display = 'none';
    
    if (!email || !password) { mostrarErro('Informe seu e-mail e senha.'); return; }
    const modoCriar = btn.textContent === 'Criar conta';
    if (modoCriar && (!nome || password.length < 8)) { 
      mostrarErro(!nome ? 'Informe seu nome.' : 'Use uma senha com pelo menos 8 caracteres.'); 
      return; 
    }
    if (btn.disabled) return;
    
    btn.disabled = true; 
    btn.setAttribute('aria-busy', 'true'); 
    btn.innerHTML = spellSpinnerHTML() + (modoCriar ? 'Criando conta…' : 'Entrando…');
    
    try {
      const { signUp, signIn, resetPassword } = await import('../supabase/client.js');
      
      if (modoCriar) {
        const result = await signUp(email, password, nome);
        if (result.error) throw result.error;
        if (!result.data.session) { 
          mostrarErro('Conta criada. Confirme o link enviado ao seu e-mail e depois entre no app.'); 
          return; 
        }
      } else {
        const result = await signIn(email, password);
        if (result.error) throw result.error;
      }
      
      // Fechar overlay e reinicializar app
      fecharLoginOverlay();
      // Trigger app re-initialization
      if (window.initApp) {
        window.initApp();
      } else {
        location.reload();
      }
    } catch (e) {
      console.error('Erro de autenticação Supabase', e);
      const msg = String(e.message || '');
      mostrarErro(
        /over_email_send_rate_limit|email rate limit exceeded/i.test(msg) 
          ? 'O Supabase atingiu o limite de envio de e-mails. O treinador precisa configurar o SMTP para liberar a confirmação. Esta tentativa não criou a conta.'
          : /invalid login credentials/i.test(msg) 
            ? 'E-mail ou senha incorretos.'
            : /already registered/i.test(msg) 
              ? 'Este e-mail já tem uma conta. Entre com sua senha.'
              : msg || 'Não foi possível autenticar. Tente novamente.'
      );
    } finally { 
      btn.disabled = false; 
      btn.removeAttribute('aria-busy'); 
      btn.textContent = modoCriar ? 'Criar conta' : 'Entrar'; 
    }
  };
  
  document.getElementById('btnEntrar').onclick = entrar;
  document.getElementById('btnAlternarCriar').onclick = () => {
    const modoCriar = document.getElementById('btnEntrar').textContent === 'Entrar';
    document.getElementById('loginNome').style.display = modoCriar ? 'block' : 'none';
    document.getElementById('loginSenha').autocomplete = modoCriar ? 'new-password' : 'current-password';
    document.getElementById('btnEntrar').textContent = modoCriar ? 'Criar conta' : 'Entrar';
    document.getElementById('btnAlternarCriar').textContent = modoCriar ? 'Voltar para entrar' : 'Primeiro acesso / criar conta';
    erro.style.display = 'none';
  };
  document.getElementById('btnRecuperarSenha').onclick = async () => {
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    if (!email) { mostrarErro('Digite seu e-mail para receber a recuperação.'); return; }
    const { resetPassword } = await import('../supabase/client.js');
    const { error } = await resetPassword(email, { redirectTo: window.location.origin + window.location.pathname });
    if (error) mostrarErro(error.message); else mostrarErro('Se a conta existir, enviaremos um link para redefinir a senha.');
  };
  ov.addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });
}

function hideSegmentedControl() {
  const seg = document.getElementById('seg');
  if (seg) seg.style.display = 'none';
}

function showSegmentedControl() {
  const seg = document.getElementById('seg');
  if (seg) seg.style.display = 'flex';
}

function fecharLoginOverlay() {
  const ov = document.getElementById('loginOverlay');
  if (ov) ov.style.display = 'none';
  showSegmentedControl();
}