// SimCo Helper - content script
// Sim Companies es una SPA: cambia de página sin recargar,
// así que revisamos la URL cada medio segundo.

const BADGE_ID = 'simco-helper-badge';
let enLandscape = null;

function esLandscape() {
  return location.pathname.startsWith('/landscape');
}

function mostrarBadge() {
  if (document.getElementById(BADGE_ID)) return;
  const badge = document.createElement('div');
  badge.id = BADGE_ID;
  badge.textContent = typeof T === 'function' ? T('badge') : '🏭 SimCo Helper: estás en Landscape';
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

function ocultarBadge() {
  document.getElementById(BADGE_ID)?.remove();
}

function revisar() {
  if (window.__simcoHelperOn === false) {
    if (enLandscape !== null) chrome.runtime.sendMessage({ enLandscape: false }).catch(() => {});
    ocultarBadge(); enLandscape = null; return;
  }
  const ahora = esLandscape();
  if (ahora === enLandscape) return;
  enLandscape = ahora;

  if (ahora) {
    console.log('[SimCo Helper] Entraste a Landscape:', location.href);
    mostrarBadge();
  } else {
    console.log('[SimCo Helper] Saliste de Landscape:', location.href);
    ocultarBadge();
  }
  chrome.runtime.sendMessage({ enLandscape: ahora }).catch(() => {});
}

revisar();
setInterval(revisar, 500);

// Respuestas de la API capturadas por hook.js
window.addEventListener('simco-helper-response', (e) => {
  if (window.__simcoHelperOn === false) return;
  try {
    const { url, method, status, data } = JSON.parse(e.detail);
    console.log(`[SimCo Helper] ${method} ${status} ${url}`, data);
  } catch (err) {
    console.warn('[SimCo Helper] Respuesta ilegible:', err);
  }
});

// Antes de pedirle a hook.js lo que capturó, vemos si la extensión está prendida.
chrome.storage.local.get('simcoHelper', ({ simcoHelper: g }) => {
  // Apagada, o con los dos paneles (helper y CALC) ocultos = inactiva.
  const ocultos = g && g.abierto === false && !(g.calc && g.calc.abierto);
  if (g && (g.encendido === false || ocultos)) {
    window.__simcoHelperOn = false;
    window.dispatchEvent(new CustomEvent('simco-helper-power', { detail: 'off' }));
    ocultarBadge();
    return;
  }
  // Ya estamos escuchando: que hook.js repita lo que capturó antes.
  window.dispatchEvent(new CustomEvent('simco-helper-ready'));
});
