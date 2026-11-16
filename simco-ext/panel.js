// SimCo Helper - panel.js
// Panel lateral derecho (250px): tabs Tienda / Producción, bonus editables,
// íconos de edificios para filtrar y lista unificada de productos.
// Usa solo el market-ticker público. No lee datos de tu compañía.

(() => {
  const ANCHO = 250;
  const FALLBACK_BASE = 'https://www.simcompanies.com/static/';
  const ticker = new Map(); // kind -> { price, is_up, image }
  const retail = new Map(); // kind -> { saturation, averagePrice } (de resources-retail-info)

  const TABS = {
    tienda:     { label: 'Tienda',     edificios: SIMCO_STORES },
    produccion: { label: 'Producción', edificios: SIMCO_FACTORIES }
  };

  // Estado (se guarda en chrome.storage.local)
  const estado = {
    tab: 'tienda',
    abierto: true,
    activos: {
      tienda: SIMCO_STORES.map(s => s.id),
      produccion: SIMCO_FACTORIES.map(s => s.id)
    },
    bonus: { ...SIMCO_BONUS_DEFAULT },
    server: null, // sellingSpeedMultiplier del clima (no editable)
    economia: SIMCO_ECONOMIA_DEFAULT,
    encendido: true,
    fuente: {} // kind -> 'producido' (si no está, se usa el precio del mercado)
  };
  const on = () => estado.encendido;
  const modProduccion = new Map(); // kind -> speedModifier (%) vigente

  function guardar() {
    chrome.storage.local.set({ simcoHelper: estado });
  }

  // ---------- UI (Shadow DOM para que el CSS del juego no lo afecte) ----------
  const host = document.createElement('div');
  host.id = 'simco-helper-panel';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      .panel {
        position: fixed; top: 0; right: 0; width: ${ANCHO}px; height: 100vh;
        background: transparent; color: #fff; z-index: 2147483646;
        text-shadow: 0 0 3px #000, 0 0 2px #000;
        font: 13px/1.2 system-ui, sans-serif; display: flex; flex-direction: column;
        transition: transform .2s;
      }
      .panel.cerrado { transform: translateX(${ANCHO}px); }
      .toggle {
        position: absolute; left: -24px; top: 50%; width: 24px; height: 48px;
        background: transparent; color: #fff; border: 0; border-radius: 6px 0 0 6px;
        text-shadow: 0 0 3px #000;
        cursor: pointer; font-size: 14px;
      }

      .tabs { display: flex; border-bottom: 1px solid rgba(255,255,255,.15); }
      .tab {
        flex: 1; padding: 8px 0; background: transparent; color: #ddd;
        border: 0; border-bottom: 2px solid transparent; text-shadow: inherit; cursor: pointer;
        font: 600 13px system-ui, sans-serif;
      }
      .tab.activa { color: #fff; border-bottom-color: #4cd07d; }

      .bonus { padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,.15); }
      .bonus-titulo {
        font-size: 10px; letter-spacing: .08em; color: #ddd; margin-bottom: 4px;
        display: flex; align-items: center; justify-content: space-between;
      }
      .power {
        font: 700 10px system-ui, sans-serif; padding: 2px 8px; border-radius: 10px;
        border: 1px solid rgba(255,255,255,.35); cursor: pointer; text-shadow: none;
        background: #1f8f4e; color: #fff;
      }
      .power.off { background: #7a2b2b; }
      .btn-info {
        width: 15px; height: 15px; margin-left: 4px; padding: 0; border-radius: 50%;
        border: 1px solid rgba(255,255,255,.5); background: transparent; color: #fff;
        font: italic 700 10px/13px Georgia, serif; cursor: pointer; text-shadow: none;
      }
      .dialogo dl { margin: 0; }
      .dialogo dt { font-weight: 700; margin-top: 6px; }
      .dialogo dd { margin: 1px 0 0; color: #ccc; font-size: 11px; line-height: 1.35; }
      .dialogo .estado { margin-top: 8px; padding: 6px; border-radius: 6px; background: transparent; font-size: 11px; line-height: 1.5; }
      .panel.apagado .bonus label, .panel.apagado .tabs, .panel.apagado .edificios { opacity: .35; pointer-events: none; }
      .todos {
        display: flex; align-items: center; gap: 3px; margin-left: auto;
        font-size: 11px; cursor: pointer; user-select: none;
      }
      .todos input { margin: 0; cursor: pointer; }
      .bonus select {
        width: 66px; padding: 1px 2px; background: transparent; color: #fff;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif;
      }
      .bonus select option { background: #1b1f24; }
      .bonus input[type=checkbox] { width: auto; margin: 0; }
      .fila:hover { background: transparent; }
      .dialogo {
        position: absolute; left: 6px; right: 6px; top: 60px; z-index: 5;
        background: transparent; border: 1px solid rgba(255,255,255,.25);
        border-radius: 8px; padding: 8px; text-shadow: 0 0 3px #000, 0 0 2px #000; font-size: 12px;
        max-height: 70vh; overflow-y: auto;
      }
      .dialogo .titulo { display: flex; justify-content: space-between; font-weight: 700; margin-bottom: 6px; }
      .dialogo .cerrar { background: transparent; border: 0; color: #fff; cursor: pointer; font-size: 14px; }
      .dialogo .sub { color: #aaa; font-size: 10px; letter-spacing: .06em; margin: 6px 0 2px; }
      .dialogo .fuente { padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,.1); }
      .dialogo .fuente .n { font-weight: 600; }
      .dialogo .fuente label { display: inline-flex; align-items: center; gap: 3px; margin-right: 8px; font-size: 11px; cursor: pointer; }
      .dialogo .fuente input { margin: 0; }
      .dialogo .fuente label.na { opacity: .35; cursor: default; }
      .bonus input.fijo { color: #ffd166; cursor: default; }
      .bonus label {
        display: flex; align-items: center; justify-content: space-between;
        font-size: 12px; margin: 3px 0;
      }
      .bonus .campo { display: flex; align-items: center; gap: 3px; }
      .bonus input {
        width: 58px; padding: 2px 4px; background: transparent; color: #fff;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif;
        text-align: right;
      }

      .edificios {
        display: flex; flex-wrap: wrap; gap: 2px; padding: 6px 8px;
        border-bottom: 1px solid rgba(255,255,255,.15);
      }
      .edificio {
        width: 28px; height: 28px; font-size: 18px; border: 0; border-radius: 6px;
        background: transparent; cursor: pointer; padding: 0;
      }
      .edificio:hover { background: transparent; }
      .edificio.off { opacity: .25; filter: grayscale(1); }

      .lista { overflow-y: auto; flex: 1; }
      .fila {
        max-height: 75px; height: 75px; overflow: hidden;
        padding: 0 8px; border-bottom: 1px solid rgba(255,255,255,.12); box-sizing: border-box;
      }
      .principal { display: flex; align-items: center; gap: 8px; height: 50px; }
      .principal > img { width: 32px; height: 32px; object-fit: contain; flex: none; background: transparent; }
      .extras {
        height: 25px; display: flex; align-items: center; justify-content: flex-start; gap: 10px;
        padding-left: 0; overflow-x: auto; overflow-y: hidden; white-space: nowrap;
      }
      .extra { display: inline-flex; align-items: center; gap: 2px; cursor: pointer; flex: none; }
      .extra img { width: 20px; height: 20px; object-fit: contain; border: 0; background: transparent; }
      .extra input {
        appearance: none; -webkit-appearance: none; margin: 0; cursor: pointer;
        width: 13px; height: 13px; border: 0; border-radius: 3px;
        background: rgba(255,255,255,.3); position: relative;
      }
      .extra input:checked { background: #4cd07d; }
      .extra input:checked::after {
        content: '✓'; position: absolute; inset: 0; color: #000;
        font: 700 11px/13px system-ui, sans-serif; text-align: center; text-shadow: none;
      }
      .extra.na { opacity: .35; cursor: default; }
      .extra.na input { cursor: default; }
      .extras .sep { width: 1px; height: 16px; background: rgba(255,255,255,.3); flex: none; }
      .extras .vacio-ex { font-size: 11px; color: #ccc; }
      .extras .costos { margin-left: auto; flex: none; font-size: 10px; color: #ddd; padding-left: 6px; }
      .info { min-width: 0; flex: 1; }
      .nombre { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .linea1 { display: flex; align-items: baseline; gap: 6px; }
      .linea1 .nombre { flex: 1; min-width: 0; }
      .uh { flex: none; font: 700 12px system-ui, sans-serif; color: #ffd166; }
      .uh.neg { color: #e06767; }
      .linea2 { display: grid; grid-template-columns: 1fr 1fr; font-size: 11px; color: #4cd07d; margin-top: 1px; }
      .linea2.neg { color: #e06767; }
      .precios, .ganancia { font-size: 11px; color: #e6e6e6; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .up { color: #4cd07d; } .down { color: #e06767; }
      .vacio { padding: 12px; color: #ddd; }
    </style>
    <div class="panel">
      <button class="toggle" title="Mostrar/ocultar">»</button>
      <div class="bonus">
        <div class="bonus-titulo"><span>BONUS <button class="btn-info" title="Cómo verificar estos valores">i</button></span><button class="power" title="Prender / apagar la extensión">ON</button></div>
        <label>Building level
          <span class="campo"><input type="number" step="1" min="1" data-k="level"> </span></label>
        <label>Product quality
          <span class="campo">Q<input type="number" step="1" min="0" max="12" data-k="quality"></span></label>
        <label>Administration overhead
          <span class="campo"><input type="number" step="0.01" data-k="admin">%</span></label>
        <label>Production speed
          <span class="campo"><input type="number" step="0.01" data-k="prodSpeed">%</span></label>
        <label>Sales speed
          <span class="campo"><input type="number" step="0.01" data-k="salesSpeed">%</span></label>
        <label>Transportation
          <span class="campo"><select data-k2="transporte">
            <option value="100">100%</option><option value="50">50%</option><option value="0">0%</option>
          </select></span></label>
        <label>Exchange fees (4%)
          <span class="campo"><input type="checkbox" data-k2="fee"></span></label>
        <label>Server (clima)
          <span class="campo"><input type="text" class="fijo" readonly title="sellingSpeedMultiplier de /api/v2/weather/"></span></label>
      </div>
      <div class="tabs"></div>
      <div class="edificios"></div>
      <div class="lista"><div class="vacio">Esperando precios…</div></div>
      <div class="dialogo" hidden></div>
    </div>`;

  const $panel = root.querySelector('.panel');
  const $toggle = root.querySelector('.toggle');
  const $tabs = root.querySelector('.tabs');
  const $edificios = root.querySelector('.edificios');
  const $lista = root.querySelector('.lista');
  const $inputs = root.querySelectorAll('.bonus input[data-k]');
  const $power = root.querySelector('.power');
  const $info = root.querySelector('.btn-info');
  const $dialogo = root.querySelector('.dialogo');
  const $extra = root.querySelectorAll('.bonus [data-k2]');
  const $server = root.querySelector('.bonus input.fijo');

  // ---------- helpers ----------
  function nombreDesdeImagen(img) {
    const slug = (img || '').split('/').pop().replace('.png', '');
    const t = slug.replace(/-/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  // Detecta la URL base de las imágenes mirando algún <img> del propio juego.
  function baseImagenes() {
    const img = document.querySelector('img[src*="images/resources/"]');
    if (img) return img.src.split('images/resources/')[0];
    return FALLBACK_BASE;
  }

  function fmt(n) {
    return n >= 1000 ? n.toLocaleString('es', { maximumFractionDigits: 0 })
                     : n.toLocaleString('es', { maximumFractionDigits: 3 });
  }

  // ---------- cálculos ----------
  // Revenue less wages por unidad (fórmula del Sales calculator del juego):
  //   precio − sueldos/h × (1 + admin) ÷ unidades vendidas/h
  // Comprobado con tu ejemplo: 54,69 − 311 × 1,0588 ÷ 15,39 ≈ 33,29 (el juego dice 33,32).
  function revenueLessWages(precio, sueldosHora, unidadesHora) {
    return precio - sueldosHora * (1 + estado.bonus.admin / 100) / unidadesHora;
  }

  // ----- Fórmula del Sales calculator (copiada del código del juego: TM/NS/Upt/Vpt) -----
  function unidadesHora(tiendaId, mod, calidad, saturacion, precio, ventasBonus, nivel, clima) {
    const K = SIMCO_C.RETAIL_K * (SIMCO_C.RETAIL_K_TIENDA[tiendaId] || 1);
    const u = Math.min(Math.max(2 - saturacion, 0), 2);
    const p = Math.max(0.9, u / 2 + 0.5);
    const h = calidad / 12;
    const m = K * (mod.buildingLevelsNeededPerUnitPerHour * mod.modeledUnitsSoldAnHour + 1) * (u / 2 * (1 + h * SIMCO_C.QUALITY_WEIGHT));
    const v = mod.modeledUnitsSoldAnHour * p;
    const w = mod.modeledStoreWages || 0;
    const pc = mod.modeledProductionCostPerUnit;
    const y = pc + (m + w) / v;
    const b = m - (precio - y) * (precio - y) * ((w + m) / ((y - pc) * (y - pc)));
    const U = (100 * ((precio - pc) * 3600) - w) / (b + w);
    if (!(U > 0)) return NaN;
    let seg = U / 1 / nivel;            // 1 = multiplicador de aceleración (normal)
    seg = seg - seg * ventasBonus / 100;
    if (clima) seg /= clima;            // el clima solo cuenta para productos de verano
    return 100 * 3600 / seg;
  }

  const adminMult = () => 1 + estado.bonus.admin / 100;
  const nivel = () => Math.max(1, estado.bonus.level || 1);

  // Tienda: precio de venta que deja más plata por hora, comprando al precio del Exchange.
  function calcularTienda(kind) {
    const tienda = SIMCO_STORES.find(s => s.kinds.includes(kind));
    if (!tienda || tienda.id === 'r') return null;       // Restaurant: otro modelo
    const modelos = SIMCO_RETAIL_MODELO[String(estado.economia)];
    let mod = modelos && modelos[kind];
    if (mod && mod.quality) mod = null;                   // productos con modelo por calidad: no soportados
    const r = retail.get(kind), t = ticker.get(kind);
    if (!mod || !r || !t) return null;

    const receta = SIMCO_RECETAS[kind];
    const clima = receta && receta.season === 'z' && estado.server ? estado.server : null;
    const sueldosHora = tienda.sueldo * nivel() * adminMult();
    const costo = costoInsumo(kind);
    if (costo == null) return null;
    const evaluar = (precio) => {
      const uh = unidadesHora(tienda.id, mod, estado.bonus.quality || 0, r.saturation, precio, estado.bonus.salesSpeed, nivel(), clima);
      if (!(uh > 0)) return null;
      const rlw = precio - sueldosHora / uh;     // Revenue less wages por unidad
      return { hora: (rlw - costo) * uh, precio, uh, rlw, costo };
    };

    // Precio de venta = el que propone el juego (Average price, redondeado como en la pantalla de venta).
    const res = evaluar(Math.round(r.averagePrice * 10) / 10);
    if (!res) return null;

    // Precio óptimo (el que deja más $/h), solo como referencia en el tooltip.
    let optimo = null;
    for (let i = 300; i <= 2500; i++) {          // de 30% a 250% del precio promedio
      const o = evaluar(r.averagePrice * i / 1000);
      if (o && (!optimo || o.hora > optimo.hora)) optimo = o;
    }
    res.optimo = optimo;
    return res;
  }

  // ----- Costo de un insumo: precio del mercado o costo de fabricarlo vos -----
  function unidadesHoraProduccion(kind, porNivel = false) {
    const rc = SIMCO_RECETAS[kind];
    if (!rc || !rc.raw) return null;
    const mid = SIMCO_C.SALARY_MID[estado.economia] || SIMCO_C.SALARY_MID[2];
    const modServ = (modProduccion.get(kind) || 0) / 100;
    const velocidad = 1 / (1 - (estado.bonus.prodSpeed || 0) / 100);
    return rc.raw * (1 + modServ) * Math.pow(SIMCO_C.AVERAGE_SALARY / mid, rc.sm) * velocidad * (porNivel ? 1 : nivel());
  }

  // Costo de fabricar 1 unidad vos mismo: insumos (según su fuente) + sueldos. Sin comisión ni transporte.
  function costoPropio(kind, visitados = new Set()) {
    const rc = SIMCO_RECETAS[kind];
    const fabrica = rc && SIMCO_FACTORIES.find(f => f.id === rc.b);
    const uh = unidadesHoraProduccion(kind, true);
    if (!fabrica || !uh || visitados.has(kind)) return null;
    visitados.add(kind);
    let insumos = 0;
    for (const [k, q] of Object.entries(rc.de)) {
      const c = costoInsumo(Number(k), visitados);
      if (c == null) return null;
      insumos += q * c;
    }
    return insumos + fabrica.sueldo * adminMult() / uh;
  }

  function puedeProducirse(kind) { return costoPropio(kind) != null; }

  function costoInsumo(kind, visitados = new Set()) {
    if (estado.fuente[kind] === 'producido') {
      const c = costoPropio(kind, new Set(visitados));
      if (c != null) return c;
    }
    const t = ticker.get(kind);
    return t ? t.price : null;
  }

  const factorTransporte = () => (estado.bonus.transporte ?? 100) / 100;
  const comision = () => (estado.bonus.fee === false ? 0 : SIMCO_C.EXCHANGE_FEE);
  function costoTransporte(kind) {
    const rc = SIMCO_RECETAS[kind];
    return (ticker.get(13) || { price: 0 }).price * ((rc && rc.tr) || 0) * factorTransporte();
  }

  // Producción: fabricar con insumos comprados y vender en el Exchange.
  //   unidades/h = base × (1 + modificador del servidor) × (AVERAGE_SALARY / SALARY_MID)^salaryModifier × nivel
  //   ganancia/u = precio × (1 − 4%) − transporte − insumos − sueldos/u
  function calcularProduccion(kind) {
    const rc = SIMCO_RECETAS[kind], t = ticker.get(kind);
    const fabrica = rc && SIMCO_FACTORIES.find(f => f.id === rc.b);
    const uh = unidadesHoraProduccion(kind);
    if (!t || !fabrica || !uh) return null;
    let insumos = 0;
    for (const [k, q] of Object.entries(rc.de)) {
      const c = costoInsumo(Number(k));
      if (c == null) return null;                // insumo sin precio ni receta
      insumos += q * c;
    }
    const transporte = costoTransporte(kind);
    const workerU = fabrica.sueldo * nivel() / uh;            // "Unit worker cost" del juego
    const adminU = workerU * (estado.bonus.admin || 0) / 100;   // "Unit admin cost" del juego
    const porUnidad = t.price * (1 - comision()) - transporte - insumos - workerU - adminU;
    const costoU = insumos + workerU + adminU;                  // costo de producir 1 unidad (sin transporte ni comisión)
    return { hora: porUnidad * uh, uh, porUnidad, insumos, transporte, workerU, adminU, costoU };
  }

  // Devuelve { hora, uh, ... } o null si no hay datos para calcularlo.
  function ganancia(kind) {
    return estado.tab === 'tienda' ? calcularTienda(kind) : calcularProduccion(kind);
  }

  // ---------- render ----------
  function renderTabs() {
    $tabs.innerHTML = '';
    for (const [id, t] of Object.entries(TABS)) {
      const b = document.createElement('button');
      b.className = 'tab' + (estado.tab === id ? ' activa' : '');
      b.textContent = t.label;
      b.onclick = () => { estado.tab = id; cerrarDialogo(); guardar(); renderTodo(); };
      $tabs.appendChild(b);
    }
  }

  function renderEdificios() {
    const activos = new Set(estado.activos[estado.tab]);
    $edificios.innerHTML = '';
    for (const e of TABS[estado.tab].edificios) {
      const b = document.createElement('button');
      b.className = 'edificio' + (activos.has(e.id) ? '' : ' off');
      b.textContent = e.icon;
      b.title = e.name;
      b.onclick = () => {
        activos.has(e.id) ? activos.delete(e.id) : activos.add(e.id);
        estado.activos[estado.tab] = [...activos];
        guardar();
        renderEdificios();
        renderLista();
      };
      $edificios.appendChild(b);
    }

    // Checkbox "All": prende o apaga todos los edificios de esta tab
    const lista = TABS[estado.tab].edificios;
    const todos = document.createElement('label');
    todos.className = 'todos';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = lista.every(e => activos.has(e.id));
    cb.indeterminate = !cb.checked && lista.some(e => activos.has(e.id));
    cb.onchange = () => {
      estado.activos[estado.tab] = cb.checked ? lista.map(e => e.id) : [];
      guardar();
      renderEdificios();
      renderLista();
    };
    todos.append(cb, document.createTextNode('All'));
    $edificios.appendChild(todos);
  }

  function renderBonus() {
    $inputs.forEach(inp => { if (inp.dataset.k) inp.value = estado.bonus[inp.dataset.k]; });
    $extra.forEach(el => {
      if (el.dataset.k2 === 'transporte') el.value = String(estado.bonus.transporte ?? 100);
      if (el.dataset.k2 === 'fee') el.checked = estado.bonus.fee !== false;
    });
    $server.value = estado.server == null ? '—' : '×' + estado.server.toFixed(3);
  }

  function renderLista() {
    if (!on()) { $lista.innerHTML = '<div class="vacio">Extensión apagada.</div>'; return; }
    if (!ticker.size) return;
    const base = baseImagenes();
    const activos = new Set(estado.activos[estado.tab]);

    // Lista unificada: todos los kinds de los edificios activos, sin repetir.
    const kinds = new Set();
    for (const e of TABS[estado.tab].edificios) if (activos.has(e.id)) e.kinds.forEach(k => kinds.add(k));

    const filas = [...kinds]
      .map(k => ticker.get(k))
      .filter(Boolean)
      .map(t => {
        const g = ganancia(t.kind);
        return { t, nombre: nombreDesdeImagen(t.image), hora: g && Number.isFinite(g.hora) ? g.hora : -Infinity };
      })
      // Más $/h arriba; los que no se pueden calcular, al final por nombre.
      .sort((a, b) => (b.hora === a.hora ? a.nombre.localeCompare(b.nombre) : b.hora - a.hora));

    if (!filas.length) {
      $lista.innerHTML = '<div class="vacio">No hay edificios activos.</div>';
      return;
    }

    $lista.innerHTML = '';
    for (const { t, nombre } of filas) {
      const fila = document.createElement('div');
      fila.className = 'fila';
      const g0 = ganancia(t.kind);
      if (g0 && estado.tab === 'tienda') {
        fila.title = `Costo del producto: ${fmt(Math.round(g0.costo * 100) / 100)} (${estado.fuente[t.kind] === 'producido' ? 'producido' : 'mercado'})\n` +
          `Precio promedio retail: ${fmt(retail.get(t.kind).averagePrice)}\n` +
          (g0.optimo ? `Precio óptimo: ${fmt(Math.round(g0.optimo.precio * 100) / 100)} → $/h ${fmt(Math.round(g0.optimo.hora))}\n` : '') +
          `Revenue less wages: ${fmt(Math.round(g0.rlw * 100) / 100)} por unidad`;
      } else if (g0) {
        fila.title = `Insumos: ${fmt(Math.round(g0.insumos * 100) / 100)} por unidad\n` +
          `Unit worker cost: ${fmt(Math.round(g0.workerU * 100) / 100)} · Unit admin cost: ${fmt(Math.round(g0.adminU * 100) / 100)}\n` +
          `Costo de producción: ${fmt(Math.round(g0.costoU * 100) / 100)} por unidad · Transporte: ${fmt(Math.round(g0.transporte * 1000) / 1000)} por unidad\n` +
          `Ganancia: ${fmt(Math.round(g0.porUnidad * 100) / 100)} por unidad` +
          (modProduccion.get(t.kind) ? `\nBonus servidor: ${modProduccion.get(t.kind)}%` : '');
      }

      const img = document.createElement('img');
      img.src = base + t.image;
      img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };

      const flecha = t.is_up ? '<span class="up">▲</span>' : '<span class="down">▼</span>';
      const g = ganancia(t.kind);
      const precios = estado.tab === 'tienda'
        ? `Compra: ${fmt(t.price)} ${flecha} · Venta: ${g ? fmt(Math.round(g.precio * 100) / 100) : '—'}`
        : `Exchange: ${fmt(t.price)} ${flecha} · Costo: ${g ? fmt(Math.round(g.costoU * 100) / 100) : '—'}`;
      const uh = g ? `${fmt(Math.round(g.uh * 10) / 10)} u/h` : '';
      const hora = g ? fmt(Math.round(g.hora)) : '—';
      const dia = g ? fmt(Math.round(g.hora * 24)) : '—';
      const neg = g && g.hora < 0 ? ' neg' : '';

      const info = document.createElement('div');
      info.className = 'info';
      info.innerHTML = `
        <div class="linea1"><span class="nombre"></span><span class="uh${neg}">${g ? '$/h: ' + hora : ''}</span></div>
        <div class="linea2${neg}"><span>${uh || 'u/h: —'}</span><span>$/día: ${dia}</span></div>
        <div class="precios">${precios}</div>`;
      info.querySelector('.nombre').textContent = usaProducido(t.kind) ? '🏭 ' + nombre : nombre;


      const principal = document.createElement('div');
      principal.className = 'principal';
      principal.append(img, info);
      fila.appendChild(principal);
      fila.appendChild(crearExtras(t.kind, base));
      $lista.appendChild(fila);
    }
  }

  // ¿El cálculo de este producto usa algo producido por vos?
  function usaProducido(kind) {
    if (estado.tab === 'tienda') return estado.fuente[kind] === 'producido';
    const rc = SIMCO_RECETAS[kind];
    return !!rc && Object.keys(rc.de).some(k => estado.fuente[k] === 'producido');
  }

  let dialogoKind = null;

  // Tira de 25px debajo de cada fila: ícono + checkbox "producido" de cada insumo
  // (y del producto mismo, en Tienda).
  function crearExtras(kind, base) {
    const cont = document.createElement('div');
    cont.className = 'extras';
    const rc = SIMCO_RECETAS[kind];
    const items = [];
    if (estado.tab === 'tienda') items.push({ k: kind, q: null });
    if (rc) for (const [k, q] of Object.entries(rc.de)) items.push({ k: Number(k), q });
    if (!items.length) {
      cont.insertAdjacentHTML('beforeend', '<span class="vacio-ex">Sin insumos</span>');
    }
    let costos = null;
    if (estado.tab === 'produccion') {
      const g = calcularProduccion(kind);
      if (g) {
        const c = document.createElement('span');
        c.className = 'costos';
        c.title = `Transporte total por hora: ${fmt(Math.round(g.transporte * 1000) / 1000)} por unidad × ${fmt(Math.round(g.uh * 10) / 10)} u/h`;
        c.textContent = `Transp: ${fmt(Math.round(g.transporte * g.uh * 100) / 100)}/h`;
        costos = c;
      }
    }
    items.forEach((it, i) => {
      if (estado.tab === 'tienda' && i === 1) cont.insertAdjacentHTML('beforeend', '<span class="sep"></span>');
      const t = ticker.get(it.k);
      const cp = costoPropio(it.k);
      const nombreK = t ? nombreDesdeImagen(t.image) : (SIMCO_RECETAS[it.k] ? `kind ${it.k}` : `kind ${it.k}`);
      const lab = document.createElement('label');
      lab.className = 'extra' + (cp == null ? ' na' : '');
      lab.title = `${it.q != null ? fmt(it.q) + ' × ' : ''}${nombreK}\n` +
        `Mercado: ${t ? fmt(t.price) : '—'}\nProducido: ${cp != null ? fmt(Math.round(cp * 100) / 100) : '—'}\n` +
        (cp == null ? '(no se puede producir)' : 'Marcado = usar costo producido');
      const img = document.createElement('img');
      const imgSrc = t ? t.image : (SIMCO_RECETAS[it.k] && SIMCO_RECETAS[it.k].img);
      if (imgSrc) img.src = base + imgSrc;
      img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = estado.fuente[it.k] === 'producido';
      cb.disabled = cp == null;
      cb.onchange = () => {
        if (cb.checked) estado.fuente[it.k] = 'producido';
        else delete estado.fuente[it.k];
        guardar();
        renderLista();
      };
      lab.append(img, cb);
      cont.appendChild(lab);
    });
    if (costos) cont.appendChild(costos);   // a la derecha, después de los íconos
    return cont;
  }
  function hace(t) {
    if (!t) return 'todavía no';
    const min = Math.round((Date.now() - t) / 60000);
    return min < 1 ? 'recién' : `hace ${min} min`;
  }

  function abrirInfo() {
    dialogoKind = null;
    const nombresEconomia = { 0: '0', 1: '1', 2: '2' };
    $dialogo.innerHTML = `
      <div class="titulo"><span>¿Cómo verifico los BONUS?</span><button class="cerrar" title="Cerrar">✕</button></div>
      <dl>
        <dt>Building level</dt>
        <dd>El nivel de tu tienda o fábrica. Lo ves al abrir el edificio en tu mapa.</dd>
        <dt>Product quality</dt>
        <dd>La calidad (Q) del producto que vendés. Solo cuenta en la tab Tienda.</dd>
        <dt>Administration overhead</dt>
        <dd>En el juego: Encyclopedia → un producto → <b>Sales calculator</b> o <b>Production calculator</b>, fila "Administration overhead". Sube con la cantidad de edificios.</dd>
        <dt>Production speed</dt>
        <dd>Encyclopedia → producto → <b>Production calculator</b>, fila "Production speed bonus". Los bonus del servidor por producto (por ejemplo Cows +25%) se suman solos.</dd>
        <dt>Sales speed</dt>
        <dd>Encyclopedia → producto → <b>Sales calculator</b>, fila "Sales speed bonus". Incluye el bonus por nivel de empresa, el del CMO y el de recreación.</dd>
        <dt>Transportation</dt>
        <dd>100% si vendés en el Exchange, 50% con contratos y 0% si el producto es para uso propio.</dd>
        <dt>Exchange fees (4%)</dt>
        <dd>La comisión que paga el que vende en el Exchange. Apagala si vendés por contrato.</dd>
        <dt>Server (clima)</dt>
        <dd>Se lee solo del juego. Solo afecta a los productos de temporada de verano.</dd>
      </dl>
      <div class="estado">
        <b>Prueba rápida:</b> abrí el Sales calculator de un producto, poné los mismos valores que acá y el mismo precio de venta.
        Las "Units sold an hour" y el "Revenue less wages per unit" tienen que coincidir con el tooltip de la fila.
      </div>
      <div class="estado">
        Estado de la economía: <b>${nombresEconomia[estado.economia] ?? estado.economia}</b><br>
        Precios del Exchange: ${hace(ultimoTicker)}<br>
        Info de retail: ${hace(retailCargado)}<br>
        Modificadores de producción: ${modProduccion.size} vigentes
      </div>`;
    $dialogo.querySelector('.cerrar').onclick = cerrarDialogo;
    $dialogo.hidden = false;
  }

  function cerrarDialogo() { $dialogo.hidden = true; dialogoKind = null; }

  function renderPower() {
    $power.textContent = on() ? 'ON' : 'OFF';
    $power.classList.toggle('off', !on());
    $panel.classList.toggle('apagado', !on());
    window.__simcoHelperOn = on();                      // lo lee content.js
    window.dispatchEvent(new CustomEvent('simco-helper-power', { detail: on() ? 'on' : 'off' })); // lo lee hook.js
  }

  $power.onclick = () => {
    estado.encendido = !estado.encendido;
    guardar();
    renderPower();
    if (on()) { ultimoTicker = 0; pedirTicker(); pedirRetail(); pedirModificadores(); }
    renderLista();
    console.log('[SimCo Helper]', on() ? 'Encendido' : 'Apagado');
  };

  function renderTodo() {
    renderPower();
    renderTabs();
    renderBonus();
    renderEdificios();
    renderLista();
  }

  // ---------- eventos ----------
  $info.onclick = (e) => { e.stopPropagation(); $dialogo.hidden || dialogoKind !== null ? abrirInfo() : cerrarDialogo(); };
  $extra.forEach(el => {
    el.addEventListener('change', () => {
      if (el.dataset.k2 === 'transporte') estado.bonus.transporte = Number(el.value);
      if (el.dataset.k2 === 'fee') estado.bonus.fee = el.checked;
      guardar();
      renderLista();
    });
    el.addEventListener('keydown', e => e.stopPropagation());
  });
  $inputs.forEach(inp => {
    inp.addEventListener('change', () => {
      const v = parseFloat(inp.value);
      estado.bonus[inp.dataset.k] = Number.isFinite(v) ? v : 0;
      inp.value = estado.bonus[inp.dataset.k];
      guardar();
      renderLista();
    });
    // Que las teclas no lleguen al juego mientras escribís
    inp.addEventListener('keydown', e => e.stopPropagation());
  });

  $toggle.onclick = () => {
    estado.abierto = !estado.abierto;
    $panel.classList.toggle('cerrado', !estado.abierto);
    $toggle.textContent = estado.abierto ? '»' : '«';
    guardar();
  };

  // ---------- datos ----------
  function cargarTicker(lista) {
    if (!Array.isArray(lista)) return;
    for (const r of lista) ticker.set(r.kind, r);
    ultimoTicker = Date.now();
    console.log(`[SimCo Helper] Ticker cargado: ${lista.length} productos`);
    renderLista();
  }

  // 1) Cuando el juego pide el ticker, lo aprovechamos (via hook.js)
  window.addEventListener('simco-helper-response', (e) => {
    if (!on()) return;
    try {
      const msg = JSON.parse(e.detail);
      if (/\/market-ticker\//.test(msg.url)) cargarTicker(msg.data);
      if (/\/resources-retail-info\//.test(msg.url)) cargarRetail(msg.data);
      if (/\/production-modifiers\//.test(msg.url)) cargarModificadores(msg.data);
      buscarEconomia(msg.data);
      if (/\/weather\//.test(msg.url) && msg.data && typeof msg.data.sellingSpeedMultiplier === 'number') {
        estado.server = msg.data.sellingSpeedMultiplier;
        guardar();
        renderBonus();
        renderLista();
      }
    } catch {}
  });

  // 2) Y lo pedimos nosotros al abrir y cada 5 minutos (solo lectura, dato público)
  let retailCargado = 0;
  function cargarRetail(lista) {
    if (!Array.isArray(lista)) return;
    for (const r of lista) if (r.quality === null) retail.set(r.dbLetter, { saturation: r.saturation, averagePrice: r.averagePrice });
    retailCargado = Date.now();
    console.log(`[SimCo Helper] Retail info cargada: ${retail.size} productos`);
    renderLista();
  }

  // La info de retail cambia una vez al día: la pedimos como mucho 1 vez por hora y la guardamos.
  async function pedirRetail() {
    if (!on()) return;
    const { simcoRetail: c } = await chrome.storage.local.get('simcoRetail');
    if (c && Date.now() - c.t < 60 * 60 * 1000) { cargarRetail(c.data); return; }
    try {
      const r = await fetch(`${location.origin}/api/v4/${SIMCO_REALM}/resources-retail-info/`, { credentials: 'include' });
      console.log(`[SimCo Helper] Retail info propia: ${r.status}`);
      if (!r.ok) return;
      const data = (await r.json()).map(x => ({ dbLetter: x.dbLetter, quality: x.quality, saturation: x.saturation, averagePrice: x.averagePrice }));
      chrome.storage.local.set({ simcoRetail: { t: Date.now(), data } });
      cargarRetail(data);
    } catch (err) {
      console.warn('[SimCo Helper] No pude pedir la info de retail:', err);
    }
  }

  function cargarModificadores(data) {
    const lista = data && data.resourceProductionModifiers;
    if (!Array.isArray(lista)) return;
    const ahora = Date.now();
    modProduccion.clear();
    for (const m of lista) {
      if (Date.parse(m.since) <= ahora && Date.parse(m.until) >= ahora) modProduccion.set(m.kind, m.speedModifier);
    }
    renderLista();
  }

  async function pedirModificadores() {
    if (!on()) return;
    try {
      const r = await fetch(`${location.origin}/api/v2/production-modifiers/${SIMCO_REALM}/`, { credentials: 'include' });
      if (r.ok) cargarModificadores(await r.json());
    } catch {}
  }

  // Si alguna respuesta del juego trae "economyState", la usamos (0, 1 o 2).
  function buscarEconomia(data, prof = 0) {
    if (!data || typeof data !== 'object' || prof > 3) return;
    if (typeof data.economyState === 'number' && SIMCO_C.SALARY_MID[data.economyState] !== undefined) {
      if (estado.economia !== data.economyState) {
        estado.economia = data.economyState;
        console.log('[SimCo Helper] Estado de la economía:', estado.economia);
        guardar(); renderLista();
      }
      return;
    }
    for (const v of Object.values(data)) if (v && typeof v === 'object' && !Array.isArray(v)) buscarEconomia(v, prof + 1);
  }

  let ultimoTicker = 0; // cuándo llegó el último ticker (del juego o nuestro)

  async function pedirTicker() {
    if (!on()) return;
    // Si el juego ya nos dio precios hace menos de 5 min, no pedimos nada.
    if (Date.now() - ultimoTicker < 5 * 60 * 1000) return;
    const url = `${location.origin}/api/v3/market-ticker/${SIMCO_REALM}/`;
    try {
      const r = await fetch(url, { credentials: 'include' });
      console.log(`[SimCo Helper] Ticker propio: ${r.status}`);
      if (r.ok) cargarTicker(await r.json());
    } catch (err) {
      console.warn('[SimCo Helper] No pude pedir el ticker:', err);
    }
  }

  // ---------- arranque ----------
  chrome.storage.local.get('simcoHelper', ({ simcoHelper: g }) => {
    if (g) {
      if (TABS[g.tab]) estado.tab = g.tab;
      if (typeof g.abierto === 'boolean') estado.abierto = g.abierto;
      if (g.activos) {
        for (const [tab, ids] of Object.entries(g.activos)) {
          if (!TABS[tab] || !Array.isArray(ids)) continue;
          const validos = ids.filter(id => TABS[tab].edificios.some(e => e.id === id));
          if (validos.length || !ids.length) estado.activos[tab] = validos;  // ids viejos -> se queda con todos
        }
      }
      if (typeof g.economia === 'number') estado.economia = g.economia;
      if (typeof g.encendido === 'boolean') estado.encendido = g.encendido;
      if (g.fuente && typeof g.fuente === 'object') estado.fuente = g.fuente;
      if (g.bonus) Object.assign(estado.bonus, g.bonus);
      if (typeof g.server === 'number') estado.server = g.server;
    }
    if (!estado.abierto) {
      $panel.classList.add('cerrado');
      $toggle.textContent = '«';
    }
    renderTodo();
  });

  document.body.appendChild(host);
  console.log('[SimCo Helper] Panel creado');
  // Si el juego borra el panel al redibujar la página, lo volvemos a poner.
  setInterval(() => { if (!host.isConnected) document.body.appendChild(host); }, 1000);
  // Le damos 5 s al juego para que pida el ticker él mismo; solo si no lo hizo, lo pedimos.
  setTimeout(pedirTicker, 5000);
  pedirRetail();
  setInterval(pedirRetail, 60 * 60 * 1000);
  setTimeout(() => { if (!modProduccion.size) pedirModificadores(); }, 5000);
  setInterval(pedirModificadores, 60 * 60 * 1000);
  setInterval(pedirTicker, 60 * 1000);
  // Reintenta íconos cuando el juego ya cargó sus imágenes
  setTimeout(renderLista, 3000);
})();
