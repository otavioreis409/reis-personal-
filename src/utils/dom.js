/**
 * Utilitários de DOM
 * Helpers para manipulação segura do DOM
 */

/**
 * Shortcut para document.getElementById
 */
export function $(id) {
  return document.getElementById(id);
}

/**
 * Cria elemento com atributos e filhos
 */
export function create(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (key === 'class') el.className = value;
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value);
  });
  children.flat().forEach(child => {
    if (child instanceof Node) el.appendChild(child);
    else if (child != null) el.appendChild(document.createTextNode(String(child)));
  });
  return el;
}

/**
 * Define HTML seguro (escape + innerHTML)
 */
export function setHTML(el, html) {
  if (el) el.innerHTML = html;
}

/**
 * Adiciona/remove classe
 */
export function toggleClass(el, className, force) {
  if (el) el.classList.toggle(className, force);
}

/**
 * Verifica se elemento tem classe
 */
export function hasClass(el, className) {
  return el?.classList.contains(className) ?? false;
}

/**
 * Delega evento para selector
 */
export function delegate(parent, selector, event, handler) {
  parent.addEventListener(event, e => {
    const target = e.target.closest(selector);
    if (target && parent.contains(target)) handler.call(target, e);
  });
}

/**
 * Aguarda elemento aparecer no DOM
 */
export function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const el = document.querySelector(selector);
    if (el) return resolve(el);
    
    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    
    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Timeout waiting for ${selector}`));
    }, timeout);
  });
}

/**
 * Toast notification simples
 */
export function toast(msg, duration = 3000) {
  let container = $('#toast-container');
  if (!container) {
    container = create('div', { id: 'toast-container', style: 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);z-index:1000;display:flex;flex-direction:column;gap:8px;pointer-events:none' });
    document.body.appendChild(container);
  }
  
  const el = create('div', { 
    class: 'toast', 
    style: 'background:var(--btn-w);color:var(--on-btn-w);padding:12px 20px;border-radius:9999px;font-weight:700;box-shadow:var(--sh-float);opacity:0;transform:translateY(16px);transition:all .2s;white-space:nowrap' 
  }, msg);
  container.appendChild(el);
  
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  });
  
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-16px)';
    setTimeout(() => el.remove(), 200);
  }, duration);
}

/**
 * Debounce
 */
export function debounce(fn, ms = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/**
 * Throttle
 */
export function throttle(fn, ms = 300) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= ms) {
      last = now;
      fn(...args);
    }
  };
}

/**
 * Spell UI Spinner HTML (accessible loading indicator)
 */
export function spellSpinnerHTML() {
  return '<span class="spell-spinner" aria-hidden="true">' + Array.from({length:12},(_,i)=>'<i style="--i:'+i+'"></i>').join('') + '</span>';
}