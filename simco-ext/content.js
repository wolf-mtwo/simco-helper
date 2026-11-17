// SimCo Helper - content script
// Sim Companies is a SPA: it changes pages without reloading,
// so we check the URL every half second.

const BADGE_ID = 'simco_helper_badge';
let on_landscape = null;

function is_landscape() {
  return location.pathname.startsWith('/landscape');
}

function show_badge() {
  if (document.getElementById(BADGE_ID)) return;
  const badge = document.createElement('div');
  badge.id = BADGE_ID;
  badge.textContent = typeof translate === 'function' ? translate('badge') : '🏭 SimCo Helper: Landscape';
  Object.assign(badge.style, {
    position: 'fixed',
    bottom: '16px',
    left: '16px',
    zIndex: '999999',
    padding: '8px 12px',
    background: '#1f8f4e',
    color: '#fff',
    font: '600 13px/1.2 system-ui, sans-serif',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,.3)',
    pointerEvents: 'none'
  });
  document.body.appendChild(badge);
}

function hide_badge() {
  document.getElementById(BADGE_ID)?.remove();
}

function check() {
  if (window.__simco_helper_on === false) {
    if (on_landscape !== null) chrome.runtime.sendMessage({ on_landscape: false }).catch(() => {});
    hide_badge(); on_landscape = null; return;
  }
  const now = is_landscape();
  if (now === on_landscape) return;
  on_landscape = now;

  if (now) {
    console.log('[SimCo Helper] Entered Landscape:', location.href);
    show_badge();
  } else {
    console.log('[SimCo Helper] Left Landscape:', location.href);
    hide_badge();
  }
  chrome.runtime.sendMessage({ on_landscape: now }).catch(() => {});
}

check();
setInterval(check, 500);

// API responses captured by hook.js
window.addEventListener('simco_helper_response', (e) => {
  if (window.__simco_helper_on === false) return;
  try {
    const { url, method, status, data } = JSON.parse(e.detail);
    console.log(`[SimCo Helper] ${method} ${status} ${url}`, data);
  } catch (err) {
    console.warn('[SimCo Helper] Unreadable response:', err);
  }
});

// Before asking hook.js for what it captured, check whether the extension is on.
chrome.storage.local.get('simco_helper', ({ simco_helper: saved }) => {
  // Off, or with both panels (helper and CALC) hidden = inactive.
  const hidden = saved && saved.open === false && !(saved.calc && saved.calc.open);
  if (saved && (saved.enabled === false || hidden)) {
    window.__simco_helper_on = false;
    window.dispatchEvent(new CustomEvent('simco_helper_power', { detail: 'off' }));
    hide_badge();
    return;
  }
  // We are listening now: let hook.js replay what it captured earlier.
  window.dispatchEvent(new CustomEvent('simco_helper_ready'));
});
