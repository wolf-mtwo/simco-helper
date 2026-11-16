// SimCo Helper - hook.js
// Corre DENTRO de la página (world: MAIN) antes de que cargue el juego.
// Envuelve fetch y XMLHttpRequest para LEER las respuestas de la API.
// No modifica nada: la página recibe exactamente lo mismo de siempre.
//
// Los datos se mandan como TEXTO (JSON string): Chrome no deja pasar
// objetos entre la página y la extensión dentro de un CustomEvent.

(() => {
  const FILTRO = /\/api\//;
  // Hasta que la extensión avise que está escuchando, guardamos las respuestas.
  // Después de entregarlas una vez, dejamos de guardar (así no se repiten).
  let pendientes = [];
  let encendido = true;
  window.addEventListener('simco-helper-power', (e) => {
    encendido = e.detail !== 'off';
    if (!encendido) pendientes = null; // descartamos lo guardado
  });

  function avisar(url, method, status, body) {
    if (!encendido) return;
    let data = body;
    try { data = JSON.parse(body); } catch {}
    const msg = JSON.stringify({ url, method, status, data });
    if (pendientes) { pendientes.push(msg); return; }
    window.dispatchEvent(new CustomEvent('simco-helper-response', { detail: msg }));
  }

  window.addEventListener('simco-helper-ready', () => {
    if (!pendientes) return;
    const lista = pendientes;
    pendientes = null;
    for (const msg of lista) {
      window.dispatchEvent(new CustomEvent('simco-helper-response', { detail: msg }));
    }
  });

  // --- fetch ---
  const fetchOriginal = window.fetch;
  window.fetch = async function (input, init) {
    const resp = await fetchOriginal.apply(this, arguments);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      if (encendido && FILTRO.test(url)) {
        const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        resp.clone().text().then(t => avisar(url, method, resp.status, t)).catch(() => {});
      }
    } catch {}
    return resp;
  };

  // --- XMLHttpRequest (axios y similares) ---
  const openOriginal = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    this._simco = { method: String(method).toUpperCase(), url: String(url) };
    return openOriginal.apply(this, arguments);
  };

  const sendOriginal = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () {
    if (encendido && this._simco && FILTRO.test(this._simco.url)) {
      this.addEventListener('load', () => {
        try {
          const body = (this.responseType === '' || this.responseType === 'text')
            ? this.responseText
            : JSON.stringify(this.response);
          avisar(this._simco.url, this._simco.method, this.status, body);
        } catch {}
      });
    }
    return sendOriginal.apply(this, arguments);
  };
})();
