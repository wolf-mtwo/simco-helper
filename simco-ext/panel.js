// SimCo Helper - panel.js
// Panel lateral derecho (250px): tabs Tienda / Producción, bonus editables,
// íconos de edificios para filtrar y lista unificada de productos.
// Usa solo el market-ticker público. No lee datos de tu compañía.

(() => {
  const ANCHO = 250;
  const FALLBACK_BASE = 'https://www.simcompanies.com/static/';
  const ticker = new Map(); // kind -> { price, is_up, image }
  const almacen = new Map(); // kind -> cantidad total en el almacén (todas las calidades)
  const retail = new Map(); // kind -> { saturation, averagePrice } (de resources-retail-info)

  const TABS = {
    tienda:     { label: () => T('tabTienda'),     edificios: SIMCO_STORES },
    produccion: { label: () => T('tabProduccion'), edificios: SIMCO_FACTORIES }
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
    fuente: {}, // kind -> 'producido' (si no está, se usa el precio del mercado)
    idioma: 'es',
    secciones: { contacto: false, bonus: false, almacen: false, ia: false },  // desplegables abiertos/cerrados
    feeV: 2,          // versión de la migración del fee (ver arranque)
    orden: 'hora',  // Producción: 'hora' = $/h amarillo · 'exchange' = $/h celeste (con fee y transporte)
    calc: { abierto: false, horas: 24, filas: [] }  // panel izquierdo CALC: filas = [{ tipo, nivel, kind }]
  };
  // Activa = prendida (botón ON) y con al menos un panel visible (helper o CALC).
  // Con los dos ocultos se comporta como OFF: no pide nada, hook.js no copia respuestas, sin cartel.
  const on = () => estado.encendido && (estado.abierto || estado.calc.abierto);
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
        position: fixed; top: 0; right: 20px; width: ${ANCHO}px;  /* 20px libres para el scroll de la página */ height: 100vh;
        background: rgba(12, 15, 19, .6); color: #fff; z-index: 2147483646;  /* oscuro transparente */
        text-shadow: 0 0 3px #000, 0 0 2px #000;
        font: 13px/1.2 system-ui, sans-serif; display: flex; flex-direction: column;
        transition: transform .2s;
      }
      .panel.cerrado { transform: translateX(${ANCHO + 20}px); }
      .toggle {
        position: absolute; left: -24px; top: 50%; width: 24px; height: 48px;
        background: rgba(12, 15, 19, .6); color: #fff; border: 0; border-radius: 6px 0 0 6px;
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
      .ext-nombre { font-weight: 700; letter-spacing: .04em; color: #fff; }
      .bonus-drop { display: flex; align-items: center; }
      .bonus-toggle {
        background: transparent; border: 0; padding: 2px 0; color: #ddd; cursor: pointer;
        font: 600 10px system-ui, sans-serif; letter-spacing: .08em; text-shadow: inherit;
      }
      .bonus-toggle .flecha { display: inline-block; width: 10px; }
      .sec-campos { margin: 2px 0 4px; }
      .sec-campos[hidden] { display: none; }
      .contacto-campos a { display: block; color: #7fd7ff; font-size: 11px; text-decoration: none; padding: 1px 0; }
      .contacto-campos a:hover { text-decoration: underline; }
      .almacen-lista { max-height: 160px; overflow-y: auto; }
      .alm-fila { display: flex; align-items: center; gap: 5px; font-size: 11px; padding: 1px 0; }
      .alm-fila img { width: 16px; height: 16px; object-fit: contain; flex: none; }
      .alm-fila .n { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .alm-fila .p { flex: none; color: #ffd166; font-weight: 700; }
      .alm-fila .p small { color: #7fd7ff; font-weight: 400; font-size: 11px; }
      .almacen-lista .vacio-ex { font-size: 11px; color: #ccc; }
      .ia-label { font-size: 11px; color: #ddd; margin: 4px 0 2px; }
      .ia-campos textarea {
        display: block; width: 100%; box-sizing: border-box; resize: vertical;
        padding: 3px 4px; background: transparent; color: #fff;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 11px system-ui, sans-serif;
      }
      .ia-campos textarea[hidden] { display: none; }
      .ia-salida { margin-top: 4px; color: #ffd166 !important; }
      .ia-botones { display: flex; gap: 4px; margin-top: 4px; }
      .ia-btn {
        flex: 1; padding: 3px 0; background: transparent; color: #fff; cursor: pointer; text-shadow: none;
        border: 1px solid rgba(255,255,255,.35); border-radius: 4px; font: 600 11px system-ui, sans-serif;
      }
      .bonus-titulo .derecha { display: inline-flex; gap: 4px; }
      .lang {
        font: 700 10px system-ui, sans-serif; padding: 2px 6px; border-radius: 10px;
        border: 1px solid rgba(255,255,255,.35); cursor: pointer; text-shadow: none;
        background: transparent; color: #fff;
      }
      .btn-info {
        width: 15px; height: 15px; margin-left: 4px; padding: 0; border-radius: 50%;
        border: 1px solid rgba(255,255,255,.5); background: transparent; color: #fff;
        font: italic 700 10px/13px Georgia, serif; cursor: pointer; text-shadow: none;
      }
      .dialogo dl { margin: 0; }
      .dialogo dt { font-weight: 700; margin-top: 6px; }
      .dialogo dd { margin: 1px 0 0; color: #ccc; font-size: 11px; line-height: 1.35; }
      .dialogo .estado { margin-top: 8px; padding: 6px; border-radius: 6px; background: transparent; font-size: 11px; line-height: 1.5; }
      .panel.apagado .bonus-campos label, .panel.apagado .tabs, .panel.apagado .edificios { opacity: .35; pointer-events: none; }
      .todos {
        display: flex; align-items: center; gap: 3px; margin-left: auto;
        font-size: 11px; cursor: pointer; user-select: none;
      }
      .todos input { margin: 0; cursor: pointer; }
      .orden {
        margin-left: auto; padding: 1px 2px; font: 11px system-ui, sans-serif;
        background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 4px;
      }
      .orden option { background: #1b1f24; }
      .orden + .todos { margin-left: 6px; }
      .bonus select {
        width: 66px; padding: 1px 2px; background: transparent; color: #fff;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif;
      }
      .bonus select option { background: #1b1f24; }
      .bonus input[type=checkbox] { width: auto; margin: 0; }
      .fila:hover { background: transparent; }
      .dialogo {
        position: absolute; left: 6px; right: 6px; top: 60px; z-index: 5;
        background: #000; border: 1px solid rgba(255,255,255,.25);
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
      .linea1 .sinft { flex: none; font: 700 12px system-ui, sans-serif; color: #7fd7ff; }
      .linea1 .sinft.neg { color: #e06767; }
      .linea1 .sinft::before { content: '· '; color: #ddd; font-weight: 400; }
      .linea2 { display: grid; grid-template-columns: 1fr 1fr; font-size: 11px; color: #4cd07d; margin-top: 1px; }
      .linea2.neg { color: #e06767; }
      .precios, .ganancia { font-size: 11px; color: #e6e6e6; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .up { color: #4cd07d; } .down { color: #e06767; }
      .vacio { padding: 12px; color: #ddd; }
      /* ----- panel izquierdo CALC ----- */
      .calc {
        position: fixed; top: 0; left: 0; width: ${ANCHO}px; height: 100vh; box-sizing: border-box;
        background: #000; color: #fff; z-index: 2147483646;
        text-shadow: 0 0 3px #000, 0 0 2px #000; font: 13px/1.2 system-ui, sans-serif;
        display: flex; flex-direction: column; transition: transform .2s;
      }
      .calc.cerrado { transform: translateX(-${ANCHO}px); }
      .calc-toggle {
        position: absolute; right: -24px; top: 50%; width: 24px; height: 56px; padding: 0;
        background: #000; color: #fff; border: 0; border-radius: 0 6px 6px 0;
        writing-mode: vertical-rl; font: 700 10px system-ui, sans-serif; letter-spacing: .1em;
        text-shadow: 0 0 3px #000; cursor: pointer;
      }
      .calc-cab {
        display: flex; align-items: center; justify-content: space-between;
        padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,.15);
      }
      .calc-titulo { font-weight: 700; letter-spacing: .08em; }
      .calc-horas { display: flex; align-items: center; gap: 4px; font-size: 12px; }
      .calc input, .calc select {
        padding: 2px 4px; background: transparent; color: #fff; text-align: right;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif;
      }
      .calc select { text-align: left; }
      .calc select option { background: #1b1f24; }
      .calc-h { width: 52px; }
      .calc-acciones { display: flex; gap: 4px; padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,.15); }
      .calc-btn {
        flex: 1; padding: 3px 0; background: transparent; color: #fff; cursor: pointer; text-shadow: none;
        border: 1px solid rgba(255,255,255,.35); border-radius: 4px; font: 600 11px system-ui, sans-serif;
      }
      .calc-btn[disabled] { opacity: .35; cursor: default; }
      .calc-filas { overflow-y: auto; flex: 1; }
      .calc-fila { padding: 6px 8px; border-bottom: 1px solid rgba(255,255,255,.12); }
      .calc-fila .cab { display: flex; align-items: center; gap: 4px; }
      .calc-fila .cab select { flex: 1; min-width: 0; }
      .calc-fila .cab input { width: 36px; }
      .calc-fila .quitar { background: transparent; border: 0; color: #e06767; cursor: pointer; font-size: 14px; padding: 0 2px; }
      .calc-prods { display: flex; flex-wrap: wrap; gap: 2px; margin: 4px 0; }
      .calc-prod { width: 26px; height: 26px; padding: 1px; border: 1px solid transparent; border-radius: 4px; background: transparent; cursor: pointer; }
      .calc-prod img { width: 22px; height: 22px; object-fit: contain; }
      .calc-prod.sel { border-color: #4cd07d; background: rgba(76,208,125,.15); }
      .calc-res { font-size: 11px; color: #ddd; }
      .calc-res b { color: #ffd166; }
      .calc-item { display: flex; align-items: center; gap: 4px; font-size: 11px; padding: 1px 0; }
      .calc-item img { width: 16px; height: 16px; object-fit: contain; flex: none; }
      .calc-item .n { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .calc-item .q { flex: none; font-weight: 700; }
      .calc-item .q.falta { color: #e06767; } .calc-item .q.sobra { color: #4cd07d; }
      .calc-item .c { flex: none; color: #7fd7ff; width: 54px; text-align: right; }
      .calc-total .calc-item .q { min-width: 34px; text-align: right; }
      .calc-total { padding: 6px 8px; border-top: 1px solid rgba(255,255,255,.25); max-height: 45vh; overflow-y: auto; }
      .calc-total .sub { color: #aaa; font-size: 10px; letter-spacing: .06em; margin: 4px 0 2px; }
      .calc-total .suma { display: flex; justify-content: space-between; font-weight: 700; margin-top: 4px; font-size: 12px; }
      .calc .vacio-ex { font-size: 11px; color: #ccc; padding: 6px 8px; }

      .tip {
        position: fixed; z-index: 2147483647; pointer-events: none; max-width: 320px;
        background: #000; color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 6px;
        padding: 6px 8px; font: 12px/1.4 system-ui, sans-serif; text-shadow: none; white-space: pre-line;
        box-shadow: 0 2px 8px rgba(0,0,0,.6);
      }
    </style>
    <div class="tip" hidden></div>
    <div class="panel">
      <button class="toggle" data-i18n-title="toggleTitle">»</button>
      <div class="bonus">
        <div class="bonus-titulo"><span class="ext-nombre"></span><span class="derecha"><button class="lang" data-i18n-title="langTitle">ES</button><button class="power" data-i18n-title="powerTitle">ON</button></span></div>
        <div class="bonus-drop"><button class="bonus-toggle sec-toggle" data-sec="contacto"><span class="flecha">▸</span> <span data-i18n="contact">CONTACT</span></button></div>
        <div class="sec-campos contacto-campos">
          <a href="https://github.com/wolf-mtwo" target="_blank" rel="noopener">GitHub: wolf-mtwo</a>
          <a href="mailto:wolf.mtwo@outlook.com">wolf.mtwo@outlook.com</a>
        </div>
        <div class="bonus-drop"><button class="bonus-toggle sec-toggle" data-sec="bonus" data-i18n-title="bonusToggle"><span class="flecha">▸</span> <span data-i18n="settings">SETTINGS</span></button><button class="btn-info" data-i18n-title="infoTitle">i</button></div>
        <div class="sec-campos bonus-campos">
        <label><span data-i18n="levelStore">Store level</span>
          <span class="campo"><input type="number" step="1" min="1" data-k="levelStore"> </span></label>
        <label><span data-i18n="levelProd">Production level</span>
          <span class="campo"><input type="number" step="1" min="1" data-k="levelProd"> </span></label>
        <label><span data-i18n="quality">Product quality</span>
          <span class="campo">Q<input type="number" step="1" min="0" max="12" data-k="quality"></span></label>
        <label><span data-i18n="admin">Administration overhead</span>
          <span class="campo"><input type="number" step="0.01" data-k="admin">%</span></label>
        <label><span data-i18n="prodSpeed">Production speed</span>
          <span class="campo"><input type="number" step="0.01" data-k="prodSpeed">%</span></label>
        <label><span data-i18n="salesSpeed">Sales speed</span>
          <span class="campo"><input type="number" step="0.01" data-k="salesSpeed">%</span></label>
        <label><span data-i18n="transport">Transportation</span>
          <span class="campo"><select data-k2="transporte">
            <option value="100">100%</option><option value="50">50%</option><option value="0">0%</option>
          </select></span></label>
        <label><span data-i18n="fees">Exchange fees</span>
          <span class="campo"><input type="number" step="1" min="0" max="100" data-k="feePct">%</span></label>
        <label><span data-i18n="server">Server (clima)</span>
          <span class="campo"><input type="text" class="fijo" readonly data-i18n-title="serverTitle"></span></label>
        </div>
        <div class="bonus-drop"><button class="bonus-toggle sec-toggle" data-sec="almacen"><span class="flecha">▸</span> <span data-i18n="warehouse">WAREHOUSE</span></button></div>
        <div class="sec-campos almacen-lista"></div>
        <div class="bonus-drop"><button class="bonus-toggle sec-toggle" data-sec="ia"><span class="flecha">▸</span> <span data-i18n="ia">IA</span></button></div>
        <div class="sec-campos ia-campos">
          <div class="ia-label" data-i18n="mainPrompt">Main prompt</div>
          <textarea class="ia-main" rows="3"></textarea>
          <div class="ia-label" data-i18n="updatePrompt">Update prompt</div>
          <textarea class="ia-update" rows="3"></textarea>
          <div class="ia-botones">
            <button class="ia-btn ia-generar" data-i18n="generate">Generate</button>
            <button class="ia-btn ia-copiar" data-i18n="copy">Copy</button>
          </div>
          <textarea class="ia-salida" rows="6" readonly hidden></textarea>
        </div>
      </div>
      <div class="tabs"></div>
      <div class="edificios"></div>
      <div class="lista"><div class="vacio" data-i18n="waiting">Esperando precios…</div></div>
      <div class="dialogo" hidden></div>
    </div>
    <div class="calc cerrado">
      <button class="calc-toggle" data-i18n-title="calcTitle">CALC</button>
      <div class="calc-cab">
        <span class="calc-titulo">CALC</span>
        <label class="calc-horas"><span data-i18n="hours">Horas</span> <input type="number" min="0" step="1" class="calc-h"></label>
      </div>
      <div class="calc-acciones">
        <button class="calc-btn calc-add" data-i18n="addBuilding">+ Edificio</button>
        <button class="calc-btn calc-mios" data-i18n="loadMine">Cargar mis edificios</button>
      </div>
      <div class="calc-filas"></div>
      <div class="calc-total"></div>
    </div>`;

  const $panel = root.querySelector('.panel');
  const $toggle = root.querySelector('.toggle');
  const $tabs = root.querySelector('.tabs');
  const $edificios = root.querySelector('.edificios');
  const $lista = root.querySelector('.lista');
  const $inputs = root.querySelectorAll('.bonus input[data-k]');
  const $power = root.querySelector('.power');
  const $info = root.querySelector('.btn-info');
  const $lang = root.querySelector('.lang');
  const $dialogo = root.querySelector('.dialogo');
  const $extra = root.querySelectorAll('.bonus [data-k2]');
  const $server = root.querySelector('.bonus input.fijo');
  const $secToggles = root.querySelectorAll('.sec-toggle');
  const $secCampos = { contacto: root.querySelector('.contacto-campos'), bonus: root.querySelector('.bonus-campos'), almacen: root.querySelector('.almacen-lista'), ia: root.querySelector('.ia-campos') };
  const $almacen = $secCampos.almacen;
  const $iaMain = root.querySelector('.ia-main');
  const $iaUpdate = root.querySelector('.ia-update');
  const $iaSalida = root.querySelector('.ia-salida');
  root.querySelector('.ext-nombre').textContent = chrome.runtime.getManifest().name;
  const $tip = root.querySelector('.tip');

  // ---------- tooltip propio (fondo negro) ----------
  // Los `title` nativos no se pueden estilar: al pasar el mouse movemos el texto a data-tip
  // (así el navegador no muestra el suyo) y lo mostramos en .tip.
  let tipEl = null;
  function moverTip(e) {
    const w = $tip.offsetWidth, h = $tip.offsetHeight;
    let x = e.clientX + 12, y = e.clientY + 14;
    if (x + w > innerWidth - 4) x = Math.max(4, e.clientX - w - 12);
    if (y + h > innerHeight - 4) y = Math.max(4, e.clientY - h - 10);
    $tip.style.left = x + 'px';
    $tip.style.top = y + 'px';
  }
  root.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[title], [data-tip]');
    if (el && el.hasAttribute('title')) {
      if (el.title) el.dataset.tip = el.title;
      el.removeAttribute('title');
    }
    tipEl = el && el.dataset.tip ? el : null;
    if (!tipEl) { $tip.hidden = true; return; }
    $tip.textContent = tipEl.dataset.tip;
    $tip.hidden = false;
    moverTip(e);
  });
  root.addEventListener('mousemove', (e) => { if (tipEl) moverTip(e); });
  host.addEventListener('mouseleave', () => { tipEl = null; $tip.hidden = true; });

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
  const nivelTienda = () => Math.max(1, estado.bonus.levelStore || 1);
  const nivelProd = () => Math.max(1, estado.bonus.levelProd || 1);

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
    const sueldosHora = tienda.sueldo * nivelTienda() * adminMult();
    const costo = costoInsumo(kind);
    if (costo == null) return null;
    const evaluar = (precio) => {
      const uh = unidadesHora(tienda.id, mod, estado.bonus.quality || 0, r.saturation, precio, estado.bonus.salesSpeed, nivelTienda(), clima);
      if (!(uh > 0)) return null;
      const rlw = precio - sueldosHora / uh;     // Revenue less wages por unidad
      const workerHora = tienda.sueldo * nivelTienda();                     // "Worker wages: $311/hour"
      const adminHora = workerHora * (estado.bonus.admin || 0) / 100;
      return { hora: (rlw - costo) * uh, precio, uh, rlw, costo, workerHora, adminHora };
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
    return rc.raw * (1 + modServ) * Math.pow(SIMCO_C.AVERAGE_SALARY / mid, rc.sm) * velocidad * (porNivel ? 1 : nivelProd());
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
  const comision = () => Math.min(Math.max(estado.bonus.feePct ?? SIMCO_C.EXCHANGE_FEE * 100, 0), 100) / 100;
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
    const workerU = fabrica.sueldo * nivelProd() / uh;            // "Unit worker cost" del juego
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
      b.textContent = t.label();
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
    todos.append(cb, document.createTextNode(T('all')));

    if (estado.tab === 'produccion') {
      const sel = document.createElement('select');
      sel.className = 'orden';
      sel.title = T('sortTitle');
      sel.innerHTML = `<option value="hora">⇅ $/h</option><option value="exchange">⇅ ${T('sortExchange')}</option>`;
      sel.value = estado.orden;
      sel.onchange = () => { estado.orden = sel.value; guardar(); renderLista(); };
      sel.addEventListener('keydown', e => e.stopPropagation());
      $edificios.appendChild(sel);
    }
    $edificios.appendChild(todos);
  }

  function renderBonus() {
    $inputs.forEach(inp => { if (inp.dataset.k) inp.value = estado.bonus[inp.dataset.k]; });
    $extra.forEach(el => {
      if (el.dataset.k2 === 'transporte') el.value = String(estado.bonus.transporte ?? 100);
    });
    $secToggles.forEach(b => {
      const abierto = !!estado.secciones[b.dataset.sec];
      $secCampos[b.dataset.sec].hidden = !abierto;
      b.querySelector('.flecha').textContent = abierto ? '▾' : '▸';
    });
    renderAlmacen();
    $server.value = estado.server == null ? '—' : '×' + estado.server.toFixed(3);
  }

  // Almacén: cada producto con su precio del Exchange y, entre paréntesis, lo que queda tras el fee.
  function renderAlmacen() {
    if (!estado.secciones.almacen) return;
    if (!almacen.size) { $almacen.innerHTML = `<div class="vacio-ex">${T('whEmpty')}</div>`; return; }
    const base = baseImagenes();
    const filas = [...almacen.entries()].map(([kind, cant]) => {
      const t = ticker.get(kind);
      const img = t ? t.image : (SIMCO_RECETAS[kind] && SIMCO_RECETAS[kind].img);
      return { kind, cant, t, img, nombre: img ? nombreDesdeImagen(img) : `kind ${kind}` };
    }).sort((a, b) => (b.t ? b.t.price * b.cant : -1) - (a.t ? a.t.price * a.cant : -1));
    $almacen.innerHTML = '';
    for (const f of filas) {
      const d = document.createElement('div');
      d.className = 'alm-fila';
      d.title = T('whRow', { n: fmt(f.cant), fee: fmt(comision() * 100) });
      if (f.img) { const im = document.createElement('img'); im.src = base + f.img; d.appendChild(im); }
      const n = document.createElement('span'); n.className = 'n'; n.textContent = f.nombre;
      const p = document.createElement('span'); p.className = 'p';
      p.innerHTML = f.t ? `${fmt(f.t.price)} <small>(${fmt(Math.round(f.t.price * (1 - comision()) * 1000) / 1000)})</small>` : '—';
      d.append(n, p);
      $almacen.appendChild(d);
    }
  }

  function renderLista() {
    renderAlmacen();
    renderCalc();
    if (!on()) { $lista.innerHTML = `<div class="vacio">${T('off')}</div>`; return; }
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
        // Orden por el $/h amarillo que se ve en la fila
        const v = !g ? NaN
          : estado.tab !== 'produccion' ? g.hora
          : estado.orden === 'exchange' ? g.hora                       // celeste: neto con fee y transporte
          : (t.price - g.costoU) * g.uh;                               // amarillo
        return { t, nombre: nombreDesdeImagen(t.image), hora: Number.isFinite(v) ? v : -Infinity };
      })
      // Más $/h arriba; los que no se pueden calcular, al final por nombre.
      .sort((a, b) => (b.hora === a.hora ? a.nombre.localeCompare(b.nombre) : b.hora - a.hora));

    if (!filas.length) {
      $lista.innerHTML = `<div class="vacio">${T('noBuildings')}</div>`;
      return;
    }

    $lista.innerHTML = '';
    for (const { t, nombre } of filas) {
      const fila = document.createElement('div');
      fila.className = 'fila';
      const g0 = ganancia(t.kind);
      if (g0 && estado.tab === 'tienda') {
        fila.title = `Worker wages: $${fmt(Math.round(g0.workerHora))}/hour · Admin: $${fmt(Math.round(g0.adminHora * 100) / 100)}/hour\n` +
          `${T('productCost')}: ${fmt(Math.round(g0.costo * 100) / 100)} (${estado.fuente[t.kind] === 'producido' ? T('srcProduced') : T('srcMarket')})\n` +
          `${T('avgRetail')}: ${fmt(retail.get(t.kind).averagePrice)}\n` +
          (g0.optimo ? `${T('optimal')}: ${fmt(Math.round(g0.optimo.precio * 100) / 100)} → $/h ${fmt(Math.round(g0.optimo.hora))}\n` : '') +
          `${T('rlw')}: ${fmt(Math.round(g0.rlw * 100) / 100)} ${T('perUnit')}\n` +
          resumenTienda(g0, T('hour'), 1) + '\n' +
          resumenTienda(g0, T('day'), 24);
      } else if (g0) {
        const r2 = n => fmt(Math.round(n * 100) / 100);
        const feeU = t.price * comision();
        // "Hora: $221 − Transporte 11,55 − Fee 34,1 (4%) = $176"
        const resumen = (etiqueta, mult) => {
          const base = (t.price - g0.costoU) * g0.uh * mult;
          const tr = g0.transporte * g0.uh * mult;
          const fe = feeU * g0.uh * mult;
          return `${etiqueta}: $${r2(base)} − ${T('transportWord')} ${r2(tr)} − Fee ${r2(fe)} (${Math.round(comision() * 100)}%) = $${r2(base - tr - fe)}`;
        };
        fila.title =
          `Worker wages: $${fmt(Math.round(g0.workerU * g0.uh))}/hour · Admin: $${r2(g0.adminU * g0.uh)}/hour\n` +
          `${T('exchangePrice')}:   ${r2(t.price)}\n` +
          `− ${T('inputs')}:          −${r2(g0.insumos)}\n` +
          `− Worker:           −${r2(g0.workerU)}\n` +
          `− Admin:            −${r2(g0.adminU)}\n` +
          `= ${T('netProfit')}:    ${r2(t.price - g0.costoU)} ${T('perUnit')} × ${fmt(Math.round(g0.uh * 10) / 10)} u/h\n` +
          resumen(T('hour'), 1) + '\n' +
          resumen(T('day'), 24) +
          (modProduccion.get(t.kind) ? `\n${T('serverBonus')}: ${modProduccion.get(t.kind)}%` : '');
      }

      const img = document.createElement('img');
      img.src = base + t.image;
      img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };

      const flecha = t.is_up ? '<span class="up">▲</span>' : '<span class="down">▼</span>';
      const g = ganancia(t.kind);
      const precios = estado.tab === 'tienda'
        ? `${T('buy')}: ${fmt(t.price)} ${flecha} · ${T('sell')}: ${g ? fmt(Math.round(g.precio * 100) / 100) : '—'}`
        : `${T('exchange')}: ${fmt(t.price)} ${flecha} · ${T('cost')}: ${g ? fmt(Math.round(g.costoU * 100) / 100) : '—'}`;
      const uh = g ? `${fmt(Math.round(g.uh * 10) / 10)} u/h` : '';
      // Producción, amarillo y $/día: precio − insumos − worker − admin (sin restar fee ni transporte), × u/h.
      const valorHora = g ? (estado.tab === 'produccion' ? (t.price - g.costoU) * g.uh : g.hora) : 0;
      const hora = g ? fmt(Math.round(valorHora)) : '—';
      const dia = g ? fmt(Math.round(valorHora * 24)) : '—';
      const neg = g && valorHora < 0 ? ' neg' : '';
      // Producción, celeste: además resta fee y transporte = ganancia neta
      const sinFT = g && estado.tab === 'produccion'
        ? `<span class="sinft${g.hora < 0 ? ' neg' : ''}" title="${T('netTitle')}">${fmt(Math.round(g.hora))}</span>`
        : '';

      const info = document.createElement('div');
      info.className = 'info';
      info.innerHTML = `
        <div class="linea1"><span class="nombre"></span><span class="uh${neg}">${g ? '$/h: ' + hora : ''}</span>${sinFT}</div>
        <div class="linea2${neg}"><span>${uh || 'u/h: —'}</span><span>${T('perDay')}: ${dia}</span></div>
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

  // "Hora: Ventas $886 − Producto $336 − Worker wages $311 − Admin $18,29 = $220"
  function resumenTienda(g, etiqueta, mult) {
    const r2 = n => fmt(Math.round(n * 100) / 100);
    const ventas = g.precio * g.uh * mult;
    const producto = g.costo * g.uh * mult;
    const worker = g.workerHora * mult;
    const admin = g.adminHora * mult;
    return `${etiqueta}: ${T('sales')} $${r2(ventas)} − ${T('product')} $${r2(producto)} − Worker wages $${r2(worker)} − Admin $${r2(admin)} = $${r2(ventas - producto - worker - admin)}`;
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
      cont.insertAdjacentHTML('beforeend', `<span class="vacio-ex">${T('noInputs')}</span>`);
    }
    let costos = null;
    if (estado.tab === 'produccion') {
      const g = calcularProduccion(kind);
      if (g) {
        const c = document.createElement('span');
        c.className = 'costos';
        c.title = T('transpTitle', { u: fmt(Math.round(g.transporte * 1000) / 1000), uh: fmt(Math.round(g.uh * 10) / 10) });
        c.textContent = `${T('transpShort')}: ${fmt(Math.round(g.transporte * g.uh * 100) / 100)}/h`;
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
        `${T('market')}: ${t ? fmt(t.price) : '—'}\n${T('produced')}: ${cp != null ? fmt(Math.round(cp * 100) / 100) : '—'}\n` +
        (cp == null ? T('cantProduce') : T('checkedProduced'));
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
    if (!t) return T('notYet');
    const min = Math.round((Date.now() - t) / 60000);
    return min < 1 ? T('justNow') : T('ago', { min });
  }

  function abrirInfo() {
    dialogoKind = null;
    const nombresEconomia = { 0: '0', 1: '1', 2: '2' };
    $dialogo.innerHTML = `
      <div class="titulo"><span>${T('infoHeader')}</span><button class="cerrar" title="${T('close')}">✕</button></div>
      <dl>
        <dt>${T('levelStore')} / ${T('levelProd')}</dt><dd>${T('infoLevel')}</dd>
        <dt>${T('quality')}</dt><dd>${T('infoQuality')}</dd>
        <dt>${T('admin')}</dt><dd>${T('infoAdmin')}</dd>
        <dt>${T('prodSpeed')}</dt><dd>${T('infoProd')}</dd>
        <dt>${T('salesSpeed')}</dt><dd>${T('infoSales')}</dd>
        <dt>${T('transport')}</dt><dd>${T('infoTransport')}</dd>
        <dt>${T('fees')}</dt><dd>${T('infoFees')}</dd>
        <dt>${T('server')}</dt><dd>${T('infoServer')}</dd>
      </dl>
      <div class="estado">${T('infoTest')}</div>
      <div class="estado">
        ${T('infoEconomy')}: <b>${nombresEconomia[estado.economia] ?? estado.economia}</b><br>
        ${T('infoPrices')}: ${hace(ultimoTicker)}<br>
        ${T('infoRetail')}: ${hace(retailCargado)}<br>
        ${T('infoMods', { n: modProduccion.size })}
      </div>`;
    $dialogo.querySelector('.cerrar').onclick = cerrarDialogo;
    $dialogo.hidden = false;
  }

  function cerrarDialogo() { $dialogo.hidden = true; dialogoKind = null; }

  let activoAntes = null;
  function renderPower() {
    $power.textContent = estado.encendido ? 'ON' : 'OFF';
    $power.classList.toggle('off', !estado.encendido);
    $panel.classList.toggle('apagado', !estado.encendido);
    window.__simcoHelperOn = on();                      // lo lee content.js
    window.dispatchEvent(new CustomEvent('simco-helper-power', { detail: on() ? 'on' : 'off' })); // lo lee hook.js
  }

  // Llamar después de cambiar encendido / abierto / calc.abierto.
  function actualizarActividad() {
    renderPower();
    const ahora = on();
    if (ahora === activoAntes) return;
    const primera = activoAntes === null;
    activoAntes = ahora;
    if (primera) return;
    // Al reactivarse no pedimos nada: solo escuchamos lo que pida el juego.
    // Reiniciamos la espera del ticker para que el intervalo no lo pida enseguida.
    if (ahora) ultimoTicker = Date.now();
    renderLista();
    console.log('[SimCo Helper]', ahora ? 'Activa' : 'Inactiva (apagada o paneles ocultos)');
  }

  $power.onclick = () => {
    estado.encendido = !estado.encendido;
    guardar();
    actualizarActividad();
  };

  function aplicarIdioma() {
    SIMCO_LANG = estado.idioma;
    window.__simcoHelperLang = estado.idioma;          // lo lee content.js
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = T(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = T(el.dataset.i18nTitle); });
    $lang.textContent = estado.idioma.toUpperCase();
    const badge = document.getElementById('simco-helper-badge');
    if (badge) badge.textContent = T('badge');
  }

  $lang.onclick = () => {
    estado.idioma = estado.idioma === 'es' ? 'en' : 'es';
    guardar();
    const infoAbierto = !$dialogo.hidden;
    renderTodo();
    if (infoAbierto) abrirInfo();
  };

  // ---------- CALC (panel izquierdo) ----------
  // Por cada edificio: producto elegido × unidades/h × horas = producido, y los insumos que necesita.
  // Total: insumos necesarios − lo que producen tus otros edificios = lo que falta comprar.
  const $calc = root.querySelector('.calc');
  const $calcH = root.querySelector('.calc-h');
  const $calcFilas = root.querySelector('.calc-filas');
  const $calcTotal = root.querySelector('.calc-total');
  const $calcMios = root.querySelector('.calc-mios');

  const imgDe = (kind) => { const t = ticker.get(kind); return t ? t.image : (SIMCO_RECETAS[kind] && SIMCO_RECETAS[kind].img); };
  const nombreDe = (kind) => { const i = imgDe(kind); return i ? nombreDesdeImagen(i) : `kind ${kind}`; };
  const fabricaDe = (tipo) => SIMCO_FACTORIES.find(f => String(f.id) === String(tipo));

  function calcFila(f) {
    const horas = Math.max(0, Number(estado.calc.horas) || 0);
    const uh = f.kind != null ? unidadesHoraProduccion(f.kind, true) : null;
    if (!uh) return null;
    const producido = uh * Math.max(1, f.nivel || 1) * horas;
    const insumos = Object.entries(SIMCO_RECETAS[f.kind].de).map(([k, q]) => ({ kind: Number(k), cant: q * producido }));
    return { producido, uh: uh * Math.max(1, f.nivel || 1), insumos };
  }

  function itemHtml(base, kind, cant, clase = '', costo = null) {
    const i = imgDe(kind);
    return `<div class="calc-item">${i ? `<img src="${base + i}">` : ''}<span class="n">${nombreDe(kind)}</span>` +
      `<span class="q ${clase}">${fmt(Math.round(cant * 100) / 100)}</span>` +
      (costo == null ? '' : `<span class="c">$${fmt(Math.round(costo))}</span>`) + `</div>`;
  }

  function renderCalc() {
    $calc.classList.toggle('cerrado', !estado.calc.abierto);
    if (!estado.calc.abierto) return;
    // No redibujar mientras escribís (se perdería el foco)
    if (root.activeElement && $calc.contains(root.activeElement) && root.activeElement.tagName === 'INPUT') return;
    $calcH.value = estado.calc.horas;
    $calcMios.disabled = !edificios.some(e => fabricaDe(e.kind));
    const base = baseImagenes();

    $calcFilas.innerHTML = '';
    if (!estado.calc.filas.length) $calcFilas.innerHTML = `<div class="vacio-ex">${T('calcEmpty')}</div>`;
    estado.calc.filas.forEach((f, idx) => {
      const fab = fabricaDe(f.tipo);
      const d = document.createElement('div');
      d.className = 'calc-fila';
      const opciones = SIMCO_FACTORIES.map(x => `<option value="${x.id}" ${String(x.id) === String(f.tipo) ? 'selected' : ''}>${x.icon} ${x.name}</option>`).join('');
      const prods = fab ? fab.kinds.filter(k => SIMCO_RECETAS[k] && SIMCO_RECETAS[k].raw).map(k => {
        const i = imgDe(k);
        return `<button class="calc-prod ${k === f.kind ? 'sel' : ''}" data-k="${k}" title="${nombreDe(k)}">${i ? `<img src="${base + i}">` : k}</button>`;
      }).join('') : '';
      const r = calcFila(f);
      let res = `<div class="calc-res">${T('calcPick')}</div>`;
      if (r) {
        res = `<div class="calc-res">${nombreDe(f.kind)}: <b>${fmt(Math.round(r.producido * 100) / 100)}</b> (${fmt(Math.round(r.uh * 100) / 100)} u/h)</div>`;
        res += r.insumos.length ? `<div class="calc-res">${T('calcNeeds')}:</div>` + r.insumos.map(x => itemHtml(base, x.kind, x.cant)).join('')
                                : `<div class="calc-res">${T('noInputs')}</div>`;
      }
      d.innerHTML = `<div class="cab"><select class="tipo">${opciones}</select>` +
        `<span>Lv</span><input type="number" min="1" step="1" class="nivel" value="${f.nivel || 1}">` +
        `<button class="quitar" title="${T('remove')}">✕</button></div>` +
        `<div class="calc-prods">${prods}</div>${res}`;
      d.querySelector('.tipo').onchange = (e) => { f.tipo = e.target.value; f.kind = null; guardar(); renderCalc(); };
      const niv = d.querySelector('.nivel');
      niv.addEventListener('keydown', e => e.stopPropagation());
      niv.addEventListener('change', () => { f.nivel = Math.max(1, parseInt(niv.value, 10) || 1); guardar(); niv.blur(); renderCalc(); });
      d.querySelector('.quitar').onclick = () => { estado.calc.filas.splice(idx, 1); guardar(); renderCalc(); };
      d.querySelectorAll('.calc-prod').forEach(b => { b.onclick = () => { f.kind = Number(b.dataset.k); guardar(); renderCalc(); }; });
      $calcFilas.appendChild(d);
    });

    // Totales
    const producido = new Map(), necesario = new Map();
    for (const f of estado.calc.filas) {
      const r = calcFila(f);
      if (!r) continue;
      producido.set(f.kind, (producido.get(f.kind) || 0) + r.producido);
      for (const x of r.insumos) necesario.set(x.kind, (necesario.get(x.kind) || 0) + x.cant);
    }
    if (!producido.size) { $calcTotal.innerHTML = ''; return; }
    let html = `<div class="sub">${T('calcTotalProduced')}</div>`;
    html += [...producido.entries()].map(([k, c]) => itemHtml(base, k, c, 'sobra')).join('');
    let costoTotal = 0, sinPrecio = false;
    if (necesario.size) {
      html += `<div class="sub">${T('calcTotalNeeded')}</div>`;
      html += [...necesario.entries()].map(([k, c]) => {
        // necesito = insumos − lo que producen tus edificios; luego se descuenta el stock del almacén
        const necesito = Math.max(0, c - (producido.get(k) || 0));
        const enStock = almacen.get(k) || 0;                 // todo lo que hay en el almacén
        const comprar = Math.max(0, necesito - enStock);      // lo que falta para cubrir lo necesario
        const t = ticker.get(k);
        if (comprar > 0) { if (t) costoTotal += comprar * t.price; else sinPrecio = true; }
        const r2 = (n) => fmt(Math.round(n * 100) / 100);
        const i = imgDe(k);
        return `<div class="calc-item" title="${T('calcRowTitle')}">${i ? `<img src="${base + i}">` : ''}<span class="n">${nombreDe(k)}</span>` +
          `<span class="q">${r2(necesito)}</span>` +
          `<span class="q sobra">${enStock > 0 ? '+' + r2(enStock) : ''}</span>` +
          `<span class="q falta">${comprar > 0 ? '−' + r2(comprar) : ''}</span>` +
          `<span class="c">${comprar > 0 && t ? '$' + fmt(Math.round(comprar * t.price)) : ''}</span></div>`;
      }).join('');
      if (!almacen.size) html += `<div class="vacio-ex" style="padding:2px 0">${T('whEmpty')}</div>`;
      html += `<div class="suma"><span>${T('calcBuyCost')}</span><span>$${fmt(Math.round(costoTotal))}${sinPrecio ? ' *' : ''}</span></div>`;
    }
    $calcTotal.innerHTML = html;
  }

  root.querySelector('.calc-toggle').onclick = () => { estado.calc.abierto = !estado.calc.abierto; guardar(); renderCalc(); actualizarActividad(); };
  $calcH.addEventListener('keydown', e => e.stopPropagation());
  $calcH.addEventListener('change', () => {
    estado.calc.horas = Math.max(0, Number($calcH.value) || 0);
    guardar(); $calcH.blur(); renderCalc();
  });
  root.querySelector('.calc-add').onclick = () => {
    estado.calc.filas.push({ tipo: SIMCO_FACTORIES[0].id, nivel: 1, kind: null });
    guardar(); renderCalc();
  };
  $calcMios.onclick = () => {
    const mios = edificios.filter(e => fabricaDe(e.kind));
    if (!mios.length) return;
    estado.calc.filas = mios.map(e => ({ tipo: e.kind, nivel: e.nivel, kind: null }));
    guardar(); renderCalc();
  };

  function renderTodo() {
    renderCalc();
    aplicarIdioma();
    actualizarActividad();
    renderTabs();
    renderBonus();
    renderEdificios();
    renderLista();
  }

  // ---------- eventos ----------
  $secToggles.forEach(b => {
    b.onclick = () => { estado.secciones[b.dataset.sec] = !estado.secciones[b.dataset.sec]; guardar(); renderBonus(); };
  });
  // IA: Generar arma el texto; Copiar lo copia al portapapeles.
  [$iaMain, $iaUpdate].forEach(el => el.addEventListener('keydown', e => e.stopPropagation()));
  root.querySelector('.ia-generar').onclick = () => {
    $iaSalida.value = generarTexto();
    $iaSalida.hidden = false;
  };
  root.querySelector('.ia-copiar').onclick = async (e) => {
    if ($iaSalida.hidden) { $iaSalida.value = generarTexto(); $iaSalida.hidden = false; }
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText($iaSalida.value); }
    catch { $iaSalida.select(); document.execCommand('copy'); }
    btn.textContent = T('copied');
    setTimeout(() => { btn.textContent = T('copy'); }, 1200);
  };
  $info.onclick = (e) => { e.stopPropagation(); $dialogo.hidden || dialogoKind !== null ? abrirInfo() : cerrarDialogo(); };
  $extra.forEach(el => {
    el.addEventListener('change', () => {
      if (el.dataset.k2 === 'transporte') estado.bonus.transporte = Number(el.value);
      guardar();
      renderLista();
    });
    el.addEventListener('keydown', e => e.stopPropagation());
  });
  $inputs.forEach(inp => {
    inp.addEventListener('change', () => {
      const v = parseFloat(inp.value);
      estado.bonus[inp.dataset.k] = Number.isFinite(v) ? v : (inp.dataset.k === 'feePct' ? SIMCO_BONUS_DEFAULT.feePct : 0);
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
    actualizarActividad();
  };

  // ---------- datos ----------
  // Almacén (GET /api/v3/resources/{companyId}/, lo pide el juego): suma las cantidades por producto.
  function cargarAlmacen(lista) {
    if (!Array.isArray(lista)) return;
    almacen.clear();
    for (const r of lista) {
      const k = r && (typeof r.kind === 'number' ? r.kind : r.kind && (r.kind.db_letter ?? r.kind.dbLetter ?? r.kind.kind));
      const cant = Number(r && (r.amount ?? r.quantity));
      if (typeof k !== 'number' || !(cant > 0)) continue;
      almacen.set(k, (almacen.get(k) || 0) + cant);
    }
    console.log(`[SimCo Helper] Almacén cargado: ${almacen.size} productos`);
    renderCalc();
    renderAlmacen();
  }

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
      if (/\/api\/v\d+\/resources\/\d+\/?(\?|$)/.test(msg.url)) cargarAlmacen(msg.data);
      buscarEconomia(msg.data);
      buscarFinanzas(msg.data, msg.url);
      buscarEdificios(msg.data, msg.url);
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
  // Caja y deuda de la compañía: se leen de las respuestas que pide el juego
  // (/companies/... o /players/me/...). Buscamos campos con esos nombres.
  const finanzas = { caja: null, deuda: null, cajaUrl: '', deudaUrl: '' };
  const CLAVES_DEUDA = ['debt', 'loan', 'loans', 'totalDebt', 'debtAmount'];
  function buscarFinanzas(data, url, prof = 0) {
    if (!data || typeof data !== 'object' || prof > 4) return;
    if (Array.isArray(data)) return;
    if (typeof data.money === 'number' && /\/(companies|players)\//.test(url)) {
      if (finanzas.caja !== data.money) console.log('[SimCo Helper] Caja:', data.money, url);
      finanzas.caja = data.money; finanzas.cajaUrl = url;
    }
    for (const k of CLAVES_DEUDA) {
      if (typeof data[k] === 'number') {
        if (finanzas.deuda !== data[k]) console.log(`[SimCo Helper] Deuda (${k}):`, data[k], url);
        finanzas.deuda = data[k]; finanzas.deudaUrl = url;
      }
    }
    for (const v of Object.values(data)) if (v && typeof v === 'object') buscarFinanzas(v, url, prof + 1);
  }

  // Edificios de la compañía: se leen de cualquier respuesta del juego que traiga una lista
  // de objetos con `kind` = letra de edificio conocida y `size`/`level` numérico.
  const TIPOS_EDIFICIO = new Map([...SIMCO_STORES, ...SIMCO_FACTORIES].map(e => [String(e.id), e]));
  const CLAVES_COSTO_MEJORA = ['upgradeCost', 'upgrade_cost', 'costToUpgrade', 'nextLevelCost', 'upgradePrice'];
  let edificios = [];
  function esEdificio(o) {
    if (!o || typeof o !== 'object') return false;
    const k = o.kind ?? o.buildingKind;
    const nivel = o.size ?? o.level;
    return typeof k === 'string' && TIPOS_EDIFICIO.has(k) && typeof nivel === 'number';
  }
  function buscarEdificios(data, url, prof = 0) {
    if (!data || typeof data !== 'object' || prof > 2) return;
    if (Array.isArray(data)) {
      const lista = data.filter(esEdificio);
      if (lista.length && lista.length >= data.length / 2) {
        edificios = lista.map(o => {
          const k = o.kind ?? o.buildingKind;
          const costo = CLAVES_COSTO_MEJORA.map(c => o[c]).find(v => typeof v === 'number');
          return { id: o.id, kind: k, nivel: o.size ?? o.level, nombre: o.name, costoMejora: costo ?? null };
        });
        console.log(`[SimCo Helper] Edificios cargados: ${edificios.length} (${url})`, data.find(esEdificio));
        renderCalc();
        return;
      }
    }
    for (const v of Object.values(data)) if (v && typeof v === 'object') buscarEdificios(v, url, prof + 1);
  }

  function tablaEdificios() {
    if (!edificios.length) return 'sin_dato (abrí tu mapa / la lista de edificios en el juego)';
    const cols = ['edificio', 'tipo', 'nivel', 'costo_mejora', 'wages_hora', 'wages_hora_con_admin', 'wages_dia_con_admin'];
    const lineas = [`| ${cols.join(' | ')} |`, `|---|---|${cols.slice(2).map(() => '---:').join('|')}|`];
    const filas = edificios.map(e => {
      const tipo = TIPOS_EDIFICIO.get(e.kind);
      const hora = tipo.sueldo * e.nivel;
      return [e.nombre || tipo.name, tipo.name, e.nivel,
        e.costoMejora == null ? 'sin_dato' : num(e.costoMejora),
        num(hora), num(hora * adminMult()), num(hora * adminMult() * 24)];
    }).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    for (const f of filas) lineas.push(`| ${f.map(celda).join(' | ')} |`);
    return lineas.join('\n');
  }

  // ---------- IA: arma el texto (prompt + datos) ----------
  const num = (n, d = 2) => (Number.isFinite(n) ? String(Math.round(n * 10 ** d) / 10 ** d) : '');
  const celda = (v) => String(v ?? '').replace(/\|/g, '\\|');

  function tablaStock() {
    if (!almacen.size) return T('whEmpty');
    const filas = [...almacen.entries()].map(([kind, cant]) => {
      const t = ticker.get(kind);
      const img = t ? t.image : (SIMCO_RECETAS[kind] && SIMCO_RECETAS[kind].img);
      const precio = t ? t.price : null;
      return {
        producto: img ? nombreDesdeImagen(img) : `kind ${kind}`,
        kind,
        cantidad: cant,
        precio_exchange: precio,
        precio_menos_fee: precio == null ? null : precio * (1 - comision()),
        valor_total: precio == null ? null : precio * cant
      };
    }).sort((a, b) => (b.valor_total ?? -1) - (a.valor_total ?? -1));
    const cols = ['producto', 'kind', 'cantidad', 'precio_exchange', 'precio_menos_fee', 'valor_total'];
    const der = new Set(['kind', 'cantidad', 'precio_exchange', 'precio_menos_fee', 'valor_total']);
    const lineas = [
      `| ${cols.join(' | ')} |`,
      `|${cols.map(c => (der.has(c) ? '---:' : '---')).join('|')}|`
    ];
    for (const f of filas) {
      lineas.push(`| ${cols.map(c => celda(typeof f[c] === 'number' && c !== 'kind' && c !== 'cantidad' ? num(f[c], 3) : f[c])).join(' | ')} |`);
    }
    return lineas.join('\n');
  }

  function generarTexto() {
    const partes = [];
    const main = $iaMain.value.trim();
    if (main) partes.push(main);
    partes.push([
      `caja: ${finanzas.caja == null ? 'sin_dato' : num(finanzas.caja)}`,
      `deuda: ${finanzas.deuda == null ? 'sin_dato' : num(finanzas.deuda)}`
    ].join('\n'));
    partes.push('## stock_actual\n\n' + tablaStock());
    partes.push('## edificios\n\n' + tablaEdificios());
    return partes.join('\n\n');
  }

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
      if (g.idioma === 'es' || g.idioma === 'en') estado.idioma = g.idioma;
      if (g.orden === 'hora' || g.orden === 'exchange') estado.orden = g.orden;
      if (g.bonus) {
        const { level, fee, ...resto } = g.bonus;   // migración: level único y fee on/off de versiones viejas
        if (typeof level === 'number') { estado.bonus.levelStore = level; estado.bonus.levelProd = level; }
        Object.assign(estado.bonus, resto);
      }
      // Fee: una sola vez volvemos al 4% por defecto (antes un "fee apagado" quedaba guardado como 0%).
      if (g.feeV !== 2) estado.bonus.feePct = SIMCO_BONUS_DEFAULT.feePct;
      if (!Number.isFinite(estado.bonus.feePct)) estado.bonus.feePct = SIMCO_BONUS_DEFAULT.feePct;
      if (g.secciones && typeof g.secciones === 'object') Object.assign(estado.secciones, g.secciones);
      else if (typeof g.bonusAbierto === 'boolean') estado.secciones.bonus = g.bonusAbierto;
      if (typeof g.server === 'number') estado.server = g.server;
      if (g.calc && typeof g.calc === 'object') {
        if (typeof g.calc.abierto === 'boolean') estado.calc.abierto = g.calc.abierto;
        if (Number.isFinite(g.calc.horas)) estado.calc.horas = g.calc.horas;
        if (Array.isArray(g.calc.filas)) estado.calc.filas = g.calc.filas.filter(f => f && fabricaDe(f.tipo));
      }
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
