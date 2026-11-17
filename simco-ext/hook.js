// SimCo Helper - hook.js
// Runs INSIDE the page (world: MAIN) before the game loads.
// Wraps fetch and XMLHttpRequest to READ the API responses.
// It changes nothing: the page gets exactly the same as always.
//
// Data is sent as TEXT (JSON string): Chrome does not let objects
// pass between the page and the extension inside a CustomEvent.

(() => {
  const API_FILTER = /\/api\//;
  // Until the extension says it is listening, we buffer the responses.
  // After delivering them once, we stop buffering (so they are not repeated).
  let pending = [];
  let enabled = true;
  window.addEventListener('simco_helper_power', (e) => {
    enabled = e.detail !== 'off';
    if (!enabled) pending = null; // drop the buffer
  });

  function notify(url, method, status, body) {
    if (!enabled) return;
    let data = body;
    try { data = JSON.parse(body); } catch {}
    const msg = JSON.stringify({ url, method, status, data });
    if (pending) { pending.push(msg); return; }
    window.dispatchEvent(new CustomEvent('simco_helper_response', { detail: msg }));
  }

  window.addEventListener('simco_helper_ready', () => {
    if (!pending) return;
    const list = pending;
    pending = null;
    for (const msg of list) {
      window.dispatchEvent(new CustomEvent('simco_helper_response', { detail: msg }));
    }
  });

  // --- fetch ---
  const original_fetch = window.fetch;
  window.fetch = async function (input, init) {
    const resp = await original_fetch.apply(this, arguments);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      if (enabled && API_FILTER.test(url)) {
        const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        resp.clone().text().then(t => notify(url, method, resp.status, t)).catch(() => {});
      }
    } catch {}
    return resp;
  };

  // --- XMLHttpRequest (axios and similar) ---
  const original_open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    this._simco = { method: String(method).toUpperCase(), url: String(url) };
    return original_open.apply(this, arguments);
  };

  const original_send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () {
    if (enabled && this._simco && API_FILTER.test(this._simco.url)) {
      this.addEventListener('load', () => {
        try {
          const body = (this.responseType === '' || this.responseType === 'text')
            ? this.responseText
            : JSON.stringify(this.response);
          notify(this._simco.url, this._simco.method, this.status, body);
        } catch {}
      });
    }
    return original_send.apply(this, arguments);
  };
})();
