// SimCo Helper - panel.js
// Right side panel (250px): Store / Production tabs, editable settings,
// building icons to filter and a unified product list.
// Left side panel: CALC (production calculator) and CHAIN (production chain with editable input prices).
// The extension NEVER makes requests: it only listens to what the game asks for (via hook.js).

(() => {
  const PANEL_WIDTH = 250;
  const FALLBACK_BASE = 'https://www.simcompanies.com/static/';
  const ENCYCLOPEDIA_URL = 'https://www.simcompanies.com/encyclopedia';
  const ticker = new Map();     // kind -> { price, is_up, image }
  const image_cache = new Map(); // kind -> image path (kept from earlier tickers)
  const warehouse = new Map();  // kind -> total amount in the warehouse (all qualities)
  const retail = new Map();     // kind -> { saturation, average_price } (from resources-retail-info)
  const production_mods = new Map(); // kind -> active speedModifier (%)
  const market_offers = new Map();   // kind -> [{ price, quality, quantity }] (last market page the game loaded)

  // Hidden stores: Restaurant (r), its retail model is not supported yet; Sales Office (B), its products are
  // listed by the building that makes them in the Space tab (its formula is still used through retail_as).
  const HIDDEN_STORES = new Set(['r', 'B']);
  const VISIBLE_STORES = SIMCO_STORES.filter(s => !HIDDEN_STORES.has(s.id) && s.tab !== 'space');
  // Space tab: stores marked "tab": "space" in stores.js (Hangar, Vertical Integration Facility, Aerospace Electronics, Aerospace Factory).
  const SPACE_STORES = SIMCO_STORES.filter(s => !HIDDEN_STORES.has(s.id) && s.tab === 'space');

  // Production tab without the Vertical Integration Facility (9): its products are in the Space tab.
  // It stays in SIMCO_FACTORIES for costs and CALC.
  const HIDDEN_FACTORIES = new Set(['9']);
  const PRODUCTION_FACTORIES = SIMCO_FACTORIES.filter(f => !HIDDEN_FACTORIES.has(f.id));

  // mode: how the rows are calculated ('store' = retail sale, 'production' = make and sell on the exchange).
  const TABS = {
    store:      { label: () => translate('tab_store'),      buildings: VISIBLE_STORES,  mode: 'store' },
    production: { label: () => translate('tab_production'), buildings: PRODUCTION_FACTORIES, mode: 'production' },
    space:      { label: () => translate('tab_space'),      buildings: SPACE_STORES,    mode: 'store' }
  };
  const retail_mode = () => TABS[state.tab].mode === 'store';

  // State (saved in chrome.storage.local under "simco_helper")
  const state = {
    tab: 'store',
    open: true,
    active: {
      store: VISIBLE_STORES.map(s => s.id),
      production: PRODUCTION_FACTORIES.map(s => s.id),
      space: SPACE_STORES.map(s => s.id)
    },
    bonus: { ...SIMCO_BONUS_DEFAULT },
    server: null,          // weather sellingSpeedMultiplier (not editable)
    transport_price: null, // last Transport (kind 13) price seen on the Exchange, kept after a reload
    economy: SIMCO_ECONOMY_DEFAULT,
    enabled: true,
    source: {},            // kind -> 'produced' (if missing, the market price is used)
    quality: {},           // NO_EXCHANGE kind -> quality stars chosen on its row (missing = 0)
    quality_pct: 1.5,      // extra cost per quality star, in % (0 to 9.99, 2 decimals)
    personal_price: {},    // retail kind -> personal buying price typed on its row (missing or 0 = Exchange price / own cost)
    retail_quality: {},    // retail kind -> quality typed on its row (missing or 0 = general quality)
    sell_tries: {},        // Production calculator: kind -> { price, quality } typed on its row (price missing = Exchange price)
    language: 'es',
    sections: { contact: false, settings: false, warehouse: false, ai: false },  // open/closed dropdowns
    fee_version: 2,        // fee migration version (see startup)
    sort: 'hour',          // Production: 'hour' = yellow $/h · 'exchange' = light blue $/h (with fee and transport)
    calc: { open: false, hours: 24, rows: [], view: 'calc' },  // left panel: rows = [{ type, level, kind }]; view = 'calc' | 'chain'
    chain: { rows: [], prices: {} },  // CHAIN view: its own rows and input kind -> price typed (missing = market price)
    purchases: { open: true, x: null, y: null },  // floating window of average buying prices: always starts open, only x, y are saved (null = center of the screen)
    realm: 0,              // current realm (read from the URLs the game requests)
    realms: {},            // realm -> its own settings (see realm_snapshot)
    companies: {}          // company id -> { realm, name, level } (from /players/me/companies/)
  };
  // Active = turned on (ON button) and with at least one panel visible (helper, CALC or purchases).
  // With all of them hidden it behaves like OFF: hook.js does not copy responses, no badge.
  const is_active = () => state.enabled && (state.open || state.calc.open || state.purchases.open);

  // ---------- realms ----------
  // Each realm is a different company: bonus, weather, transport price, economy, "produced" checks,
  // Store/Production tab, building filters, sort, CALC rows and hours are kept per realm.
  // Language, ON/OFF, open panels and dropdowns are shared.
  const is_realm = (r) => Object.prototype.hasOwnProperty.call(SIMCO_REALM_NAMES, r);
  function realm_snapshot() {
    return { bonus: state.bonus, server: state.server, transport_price: state.transport_price,
      economy: state.economy, source: state.source, tab: state.tab, active: state.active, sort: state.sort,
      quality: state.quality, quality_pct: state.quality_pct,
      personal_price: state.personal_price, retail_quality: state.retail_quality,
      sell_tries: state.sell_tries,
      calc_rows: state.calc.rows, calc_hours: state.calc.hours,
      chain_rows: state.chain.rows, chain_prices: state.chain.prices };
  }
  // Building filters: only known ids; a list with only old ids, or an empty one, starts with all of them on.
  function valid_active(saved_active, fallback) {
    const out = { ...fallback };
    if (!saved_active || typeof saved_active !== 'object') return out;
    for (const [tab, ids] of Object.entries(saved_active)) {
      if (!TABS[tab] || !Array.isArray(ids)) continue;
      const valid = ids.filter(id => TABS[tab].buildings.some(e => e.id === id));
      if (valid.length) out[tab] = valid;
    }
    return out;
  }
  function apply_realm_settings(saved) {
    const s = saved && typeof saved === 'object' ? saved : {};
    state.bonus = { ...SIMCO_BONUS_DEFAULT, ...(s.bonus && typeof s.bonus === 'object' ? s.bonus : {}) };
    if (!Number.isFinite(state.bonus.fee_pct)) state.bonus.fee_pct = SIMCO_BONUS_DEFAULT.fee_pct;
    state.server = typeof s.server === 'number' ? s.server : null;
    state.transport_price = typeof s.transport_price === 'number' ? s.transport_price : null;
    state.economy = typeof s.economy === 'number' ? s.economy : SIMCO_ECONOMY_DEFAULT;
    state.source = s.source && typeof s.source === 'object' ? s.source : {};
    // Older versions saved the NO_EXCHANGE unchecked state ('bought' / 'components'): drop it.
    for (const [k, v] of Object.entries(state.source)) if (v === 'bought' || v === 'components') delete state.source[k];
    state.quality = s.quality && typeof s.quality === 'object' ? s.quality : {};
    state.personal_price = s.personal_price && typeof s.personal_price === 'object' ? s.personal_price : {};
    state.retail_quality = s.retail_quality && typeof s.retail_quality === 'object' ? s.retail_quality : {};
    state.sell_tries = s.sell_tries && typeof s.sell_tries === 'object' ? s.sell_tries : {};
    state.quality_pct = Number.isFinite(s.quality_pct) && s.quality_pct >= 0 && s.quality_pct <= 9.99 ? s.quality_pct : 1.5;
    state.calc.rows = Array.isArray(s.calc_rows) ? s.calc_rows.filter(r => r && calc_type_of(r.type)) : [];
    state.chain.rows = Array.isArray(s.chain_rows) ? s.chain_rows.filter(r => r && calc_type_of(r.type)) : [];
    state.chain.prices = s.chain_prices && typeof s.chain_prices === 'object' ? s.chain_prices : {};
    // Saved by an older version (or a realm seen for the first time): keep the current values.
    state.active = valid_active(s.active, state.active);
    if (TABS[s.tab]) state.tab = s.tab;
    if (s.sort === 'hour' || s.sort === 'exchange') state.sort = s.sort;
    if (Number.isFinite(s.calc_hours)) state.calc.hours = s.calc_hours;
  }

  let state_loaded = false;  // false until the saved state is read (do not overwrite it before)
  function save_state() {
    if (!state_loaded) return;
    state.realms[state.realm] = realm_snapshot();
    const { bonus, server, transport_price, economy, source, quality, quality_pct, personal_price, retail_quality, sell_tries, tab, active, sort, calc, chain, purchases: purchases_window, ...shared } = state;
    chrome.storage.local.set({ simco_helper: { ...shared, calc: { open: calc.open, view: calc.view }, purchases: { x: purchases_window.x, y: purchases_window.y } } });  // calc.open is read by content.js
  }

  // ---------- UI (Shadow DOM so the game CSS cannot affect it) ----------
  const host = document.createElement('div');
  host.id = 'simco_helper_panel';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      /* Compact look: no padding or margin anywhere. Only text next to text keeps a 3px gap. */
      button, input, select, textarea { margin: 0; padding: 0; }
      .panel {
        position: fixed; top: 0; right: 20px; width: ${PANEL_WIDTH}px;  /* 20px left free for the page scrollbar */ height: 100vh;
        background: rgba(12, 15, 19, .6); color: #fff; z-index: 2147483646;  /* transparent dark */
        text-shadow: 0 0 3px #000, 0 0 2px #000;
        font: 13px/1.2 system-ui, sans-serif; display: flex; flex-direction: column;
        transition: transform .2s;
      }
      .panel.closed { transform: translateX(${PANEL_WIDTH + 20}px); }
      .toggle {
        position: absolute; left: -24px; top: 50%; width: 24px; height: 48px;
        background: rgba(12, 15, 19, .6); color: #fff; border: 0; border-radius: 6px 0 0 6px;
        text-shadow: 0 0 3px #000;
        cursor: pointer; font-size: 14px;
      }

      .tabs { display: flex; border-bottom: 1px solid rgba(255,255,255,.15); }
      .tab {
        flex: 1; padding: 0; background: transparent; color: #ddd;
        border: 0; border-bottom: 2px solid transparent; text-shadow: inherit; cursor: pointer;
        font: 600 16px system-ui, sans-serif;
      }
      .tab.active { color: #fff; border-bottom-color: #4cd07d; }

      .top { padding: 0; border-bottom: 1px solid rgba(255,255,255,.15); }
      .top_title {
        font-size: 10px; letter-spacing: .08em; color: #ddd; margin-bottom: 0;
        display: flex; align-items: center; justify-content: space-between;
      }
      .power {
        font: 700 10px system-ui, sans-serif; padding: 0; border-radius: 3px;
        border: 1px solid rgba(255,255,255,.35); cursor: pointer; text-shadow: none;
        background: #1f8f4e; color: #fff;
      }
      .power.off { background: #7a2b2b; }
      .ext_name { font-weight: 700; letter-spacing: .04em; color: #fff; }
      .realm_name { color: #7fd7ff; font-weight: 600; letter-spacing: .04em; }
      .drop_row { display: flex; align-items: center; }
      .drop_toggle {
        background: transparent; border: 0; padding: 0; color: #ddd; cursor: pointer;
        font: 600 10px system-ui, sans-serif; letter-spacing: .08em; text-shadow: inherit;
      }
      .drop_toggle .arrow { display: inline-block; width: 10px; }
      .sec_body { margin: 0; }
      .sec_body[hidden] { display: none; }
      .contact_body a { display: block; color: #7fd7ff; font-size: 11px; text-decoration: none; padding: 0; }
      .contact_body a:hover { text-decoration: underline; }
      .contact_note { color: #ddd; font-size: 11px; }
      .warehouse_list { max-height: 160px; overflow-y: auto; }
      .wh_row { display: flex; align-items: center; gap: 3px; font-size: 11px; padding: 0; }
      .wh_row img { width: 16px; height: 16px; object-fit: contain; flex: none; }
      .wh_row .n { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .wh_row .p { flex: none; color: #ffd166; font-weight: 700; }
      .wh_row .p small { color: #7fd7ff; font-weight: 400; font-size: 11px; }
      .warehouse_list .empty_small { font-size: 11px; color: #ccc; }
      .retail_notice { margin: 0; padding: 0; font-size: 11px; line-height: 1.3; color: #ffd166;
        border: 1px solid rgba(255,209,102,.4); border-radius: 4px; }
      .ai_label { font-size: 11px; color: #ddd; margin: 0; }
      .ai_body textarea {
        display: block; width: 100%; box-sizing: border-box; resize: vertical;
        padding: 0; background: transparent; color: #fff;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 11px system-ui, sans-serif;
      }
      .ai_body textarea:disabled { opacity: 0.5; cursor: not-allowed; }
      .ai_buttons { display: flex; gap: 0; margin-top: 0; }
      .ai_hint { font-size: 10px; color: #aaa; margin-top: 0; line-height: 1.3; }
      .ai_warning { font-size: 11px; color: #ff6b6b; margin-top: 0; line-height: 1.3; }
      .ai_warning[hidden] { display: none; }
      .ai_btn {
        flex: 1; padding: 0; background: transparent; color: #fff; cursor: pointer; text-shadow: none;
        border: 1px solid rgba(255,255,255,.35); border-radius: 4px; font: 600 11px system-ui, sans-serif;
      }
      .top_title .right { display: inline-flex; gap: 0; }
      .lang {
        font: 700 10px system-ui, sans-serif; padding: 0; border-radius: 3px;
        border: 1px solid rgba(255,255,255,.35); cursor: pointer; text-shadow: none;
        background: transparent; color: #fff;
      }
      .btn_info {
        width: 15px; height: 15px; margin-left: 0; padding: 0; border-radius: 50%;
        border: 1px solid rgba(255,255,255,.5); background: transparent; color: #fff;
        font: italic 700 10px/13px Georgia, serif; cursor: pointer; text-shadow: none;
      }
      .dialog dl { margin: 0; }
      .dialog dt { font-weight: 700; margin-top: 0; }
      .dialog dd { margin: 0; color: #ccc; font-size: 11px; line-height: 1.35; }
      .dialog .status { margin-top: 0; padding: 0; border-radius: 6px; background: transparent; font-size: 11px; line-height: 1.5; }
      .panel.disabled_ui .settings_body label, .panel.disabled_ui .tabs, .panel.disabled_ui .buildings { opacity: .35; pointer-events: none; }
      .all_toggle {
        display: flex; align-items: center; gap: 0; margin-left: auto;
        font-size: 11px; cursor: pointer; user-select: none;
      }
      .all_toggle input { margin: 0; cursor: pointer; }
      .sort {
        margin-left: auto; padding: 0; font: 11px system-ui, sans-serif;
        background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 4px;
      }
      .sort option { background: #1b1f24; }
      .sort + .all_toggle { margin-left: 0; }
      .quality_pct { display: flex; align-items: center; gap: 0; margin-left: auto; font-size: 11px; color: #ffd75e; }
      .quality_pct input {
        width: 48px; padding: 0; text-align: right; font: 11px system-ui, sans-serif;
        background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 3px;
      }
      .sort + .quality_pct, .quality_pct + .all_toggle { margin-left: 0; }
      /* Store tab: button that puts every row's quality and Buy price back to 0 (general values). */
      .reset_btn + .all_toggle { margin-left: 0; }
      .reset_btn {
        margin-left: auto; padding: 0; background: transparent; color: #fff; cursor: pointer; text-shadow: none;
        border: 1px solid rgba(255,255,255,.3); border-radius: 4px; font: 11px system-ui, sans-serif;
      }
      .sort + .reset_btn { margin-left: 0; }
      .reset_btn[disabled] { opacity: .35; cursor: default; }
      .cost_table { border-collapse: collapse; font-size: 11px; }
      .cost_table td { padding: 0; height: 16px; line-height: 16px; vertical-align: middle; }
      .cost_table { width: 100%; table-layout: fixed; }
      .cost_table .label { padding-right: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .cost_table .label.name { font-size: 12px; font-weight: 600; }
      .cost_table .label.uh_label { color: #4cd07d; }
      .cost_table td.value { width: 50%; }
      .cost_table .value { text-align: right; color: #ffd75e; font-weight: 700; }
      .cost_table .q_btn {
        width: 16px; height: 16px; padding: 0; line-height: 14px; font: 12px system-ui, sans-serif; cursor: pointer;
        background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.3); border-radius: 3px; vertical-align: middle;
      }
      .cost_table .stars { display: inline-block; color: #ffd75e; min-width: 22px; text-align: center; }
      .top select {
        width: 66px; padding: 0; background: transparent; color: #fff;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif;
      }
      .top select option { background: #1b1f24; }
      .top input[type=checkbox] { width: auto; margin: 0; }
      .row:hover { background: transparent; }
      .dialog {
        position: absolute; left: 0; right: 0; top: 60px; z-index: 5;
        background: #000; border: 1px solid rgba(255,255,255,.25);
        border-radius: 8px; padding: 0; text-shadow: 0 0 3px #000, 0 0 2px #000; font-size: 12px;
        max-height: 70vh; overflow-y: auto;
      }
      .dialog .title { display: flex; justify-content: space-between; font-weight: 700; margin-bottom: 0; }
      .dialog .close { background: transparent; border: 0; color: #fff; cursor: pointer; font-size: 14px; }
      .top input.fixed { color: #ffd166; cursor: default; }
      .top label {
        display: flex; align-items: center; justify-content: space-between;
        font-size: 12px; margin: 0;
      }
      .top .field { display: flex; align-items: center; gap: 0; }
      .top input {
        width: 58px; padding: 0; background: transparent; color: #fff;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif;
        text-align: right;
      }

      .buildings {
        display: flex; flex-wrap: wrap; gap: 0; padding: 0;
        border-bottom: 1px solid rgba(255,255,255,.15);
      }
      .building {
        width: 31px; height: 31px; font-size: 23px; line-height: 31px; border: 0; border-radius: 0; overflow: hidden;
        background: transparent; cursor: pointer; padding: 0;
      }
      .building:hover { background: transparent; }
      .building.off { opacity: .25; filter: grayscale(1); }

      .list { overflow-y: auto; flex: 1; }
      .row {
        min-height: 75px; overflow: hidden;  /* grows when the inputs need a second line */
        padding: 0; border-bottom: 1px solid rgba(255,255,255,.12); box-sizing: border-box;
      }
      .main { display: flex; align-items: center; gap: 0; height: 50px; }
      /* Product icon at the full height of the row's top part (50px), no margin or padding. */
      .main > img { width: 50px; height: 50px; margin: 0; padding: 0; object-fit: contain; flex: none; background: transparent; display: block; }
      /* Product icon split in two on hover: left half = encyclopedia, right half = components tree. */
      .icon_wrap { position: relative; width: 50px; height: 50px; flex: none; line-height: 0; }
      .icon_wrap > img { width: 50px; height: 50px; margin: 0; padding: 0; object-fit: contain; display: block; background: transparent; }
      .icon_wrap .half {
        position: absolute; top: 0; bottom: 0; width: 50%; margin: 0; padding: 0; border: 0; box-sizing: border-box;
        display: flex; align-items: center; justify-content: center; cursor: pointer;
        background: transparent; color: #fff; font: 14px/1 system-ui, sans-serif; text-decoration: none; opacity: 0;
      }
      .icon_wrap .half.wiki { left: 0; border-radius: 4px 0 0 4px; }
      .icon_wrap .half.tree { right: 0; border-radius: 0 4px 4px 0; border-left: 1px solid rgba(255,255,255,.35); }
      .icon_wrap:hover .half { opacity: 1; background: rgba(0,0,0,.45); }
      .icon_wrap .half:hover { background: rgba(76,208,125,.45); }

      /* Components tree: dialog in the center of the screen, drawn top-down (parent above its components). */
      .tree_backdrop { position: fixed; inset: 0; z-index: 2147483647; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; }
      .tree_backdrop[hidden] { display: none; }
      .tree_dialog {
        min-width: 320px; max-width: calc(100vw - 40px); max-height: 86vh; display: flex; flex-direction: column;
        background: #0c0f13; color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 8px;
        font: 12px/1.3 system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.7);
      }
      .tree_head { display: flex; align-items: center; gap: 3px; padding: 0; border-bottom: 1px solid rgba(255,255,255,.15); }
      .tree_head img { width: 28px; height: 28px; object-fit: contain; }
      .tree_head .t { flex: 1; font-weight: 700; font-size: 13px; }
      .tree_head input { width: 56px; padding: 0; background: transparent; color: #fff; text-align: right;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif; }
      .tree_head .close { background: transparent; border: 0; color: #fff; cursor: pointer; font-size: 14px; }
      .tree_body { overflow: auto; padding: 0; }
      .tree_wrap { width: max-content; margin: 0 auto; }
      .tnode { display: flex; flex-direction: column; align-items: center; }
      .tkids { display: flex; align-items: flex-start; position: relative; padding-top: 12px; }
      .tkids[hidden] { display: none; }
      /* Lines: down from the parent, across the components, and down to each one. */
      .tkids::before { content: ''; position: absolute; top: 0; left: 50%; height: 12px; border-left: 1px solid rgba(255,255,255,.35); }
      .tkids > .tnode { position: relative; padding: 12px 0 0; }
      .tkids > .tnode::before { content: ''; position: absolute; top: 0; left: 0; right: 0; border-top: 1px solid rgba(255,255,255,.35); }
      .tkids > .tnode:first-child::before { left: 50%; }
      .tkids > .tnode:last-child::before { right: 50%; }
      .tkids > .tnode:only-child::before { display: none; }
      .tkids > .tnode::after { content: ''; position: absolute; top: 0; left: 50%; height: 12px; border-left: 1px solid rgba(255,255,255,.35); }
      .tcard { display: flex; flex-direction: column; align-items: center; width: 62px; }
      .tcard .ico { position: relative; width: 32px; height: 32px; }
      .tcard .ico img { width: 32px; height: 32px; object-fit: contain; display: block; }
      .tcard .ico .amt { position: absolute; right: -14px; bottom: -2px; font: 700 10px system-ui, sans-serif; color: #ffd166; text-shadow: 0 0 3px #000, 0 0 2px #000; white-space: nowrap; }
      .tcard.has_kids .ico { cursor: pointer; }
      .tcard.folded .ico::after { content: '+'; position: absolute; left: -8px; top: -4px; font: 700 12px system-ui, sans-serif; color: #4cd07d; }
      /* Box split in two: price on top, % below. */
      .tbox { margin-top: 0; width: 100%; border: 1px solid rgba(255,255,255,.25); border-radius: 4px; overflow: hidden; text-align: center; font-size: 10px; }
      .tbox .tp { padding: 0; color: #7fd7ff; border-bottom: 1px solid rgba(255,255,255,.25); white-space: nowrap; }
      .tbox .tq { padding: 0; color: #4cd07d; font-weight: 700; }
      .tree_sub { color: #aaa; font-size: 10px; letter-spacing: .06em; margin: 0; border-top: 1px solid rgba(255,255,255,.15); padding-top: 0; }
      .traw { display: flex; flex-wrap: wrap; gap: 0; max-width: 640px; }
      .extras {
        min-height: 25px; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-start; gap: 0;
        padding-left: 0; white-space: nowrap;
      }
      .extra { display: inline-flex; align-items: center; gap: 0; cursor: pointer; flex: none; }
      .extra img { width: 25px; height: 25px; object-fit: contain; border: 0; background: transparent; }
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
      .extras .empty_small { font-size: 11px; color: #ccc; }
      .extras .costs { margin-left: auto; flex: none; font-size: 10px; color: #ddd; padding-left: 0; }
      .info { min-width: 0; flex: 1; }
      .name { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .line1 { display: flex; align-items: baseline; gap: 3px; }
      .line1 .name { flex: 1; min-width: 0; }
      .uh { flex: none; font: 700 12px system-ui, sans-serif; color: #ffd166; }
      .row.tall .uh { font-size: 13px; }  /* same as the best offers below it */
      .uh.neg { color: #e06767; }
      .line1 .net { flex: none; font: 700 12px system-ui, sans-serif; color: #7fd7ff; }
      .line1 .net.neg { color: #e06767; }
      .line1 .net::before { content: '· '; color: #ddd; font-weight: 400; }
      .line2 { display: grid; grid-template-columns: 1fr 1fr; font-size: 11px; color: #4cd07d; margin-top: 0; }
      .line2.neg { color: #e06767; }
      .prices { font-size: 11px; color: #e6e6e6; margin-top: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      /* Retail rows: one more line (price and quality inputs), so the top part grows. */
      .row.tall .main { height: auto; min-height: 50px; padding: 0; }
      .row_inputs { display: flex; align-items: center; gap: 3px; margin-top: 0; font-size: 11px; color: #ddd; }
      /* Best market offers: one per line, using the full width of the row (number, quality, price, $/h). */
      .best_offers { display: flex; flex-direction: column; width: 100%; }
      .best_offer {
        display: grid; grid-template-columns: 1fr 2fr 3fr 4fr; width: 100%; box-sizing: border-box; text-align: left;
        background: rgba(255,255,255,.08); border: 0; border-top: 1px solid rgba(255,255,255,.18);
        color: #eee; font: 700 13px/1.3 system-ui, sans-serif; text-shadow: inherit; cursor: pointer;
      }
      .best_offer:hover { background: rgba(255,255,255,.2); }
      .best_offer .star { color: #ffd166; }
      .best_offer .hour { color: #ffd166; font-weight: 700; text-align: right; }
      .row_label { flex: none; }
      /* Retail row inputs: selling price and quality (empty = suggested price / general quality). */
      .row_input {
        flex: none; height: 16px; padding: 0; margin: 0; box-sizing: border-box; text-align: right;
        background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.3); border-radius: 3px;
        font: 10px system-ui, sans-serif;
      }
      .row_input.personal_price_input { width: 70px; }
      .row_input.quality_input { width: 40px; }
      /* Production calculator: selling price, quality, $/h (yellow) and net $/h (light blue). */
      .calculator { display: flex; flex-wrap: wrap; align-items: center; width: 100%; font: 700 12px/1.3 system-ui, sans-serif; white-space: nowrap; }
      .calculator .row_input { height: 20px; font-size: 12px; }
      .calculator .sell_price_input { width: 58px; }
      .calculator .sell_quality_input { width: 30px; }
      .calculator .result { margin-left: auto; }
      .calculator .hour { color: #ffd166; } .calculator .net_hour { color: #7fd7ff; }
      .calculator .neg { color: #e06767; }
      /* The 3 best qualities to make: sell, inputs, $/h (yellow) and net $/h (light blue). */
      .quality_list { width: 100%; }
      .quality_row {
        display: grid; grid-template-columns: 25px 58px 1fr 38px 38px; align-items: center;
        border-top: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.08);
        font: 700 12px/1.3 system-ui, sans-serif; white-space: nowrap;
      }
      .quality_row > * { text-align: right; min-width: 0; }
      .quality_row > .star { text-align: left; color: #ffd166; }
      .quality_row.titles { background: transparent; color: #aaa; font-weight: 400; font-size: 10px; }
      /* Inputs: one per line = price, icon, quality. */
      .quality_row .input_price { display: flex; align-items: center; justify-content: flex-end; color: #eee; font-size: 11px; }
      .quality_row .input_price img { width: 16px; height: 16px; object-fit: contain; }
      .quality_row .input_price .star { color: #ffd166; }
      .quality_row input::-webkit-inner-spin-button { opacity: 1; }  /* arrows always visible */
      .quality_row .wide { grid-column: 3 / -1; }
      .load_link { display: flex; align-items: center; color: #7fd7ff; text-decoration: none; }
      .load_link img { width: 16px; height: 16px; object-fit: contain; }
      .load_link:hover { text-decoration: underline; }
      .calculator > .load_link { margin-left: 4px; color: #e06767; }  /* NO OFFERS at the quality set */
      .quality_row .hour { color: #ffd166; } .quality_row .net_hour { color: #7fd7ff; }
      .quality_row .neg { color: #e06767; }
      .quality_row .row_input { width: 100%; height: 18px; font-size: 12px; }
      .calculator .row_input.edited, .quality_row .row_input.edited { border-color: #ffd166; color: #ffd166; }
      .row_star { flex: none; color: #ffd166; margin-left: 0; }
      .up { color: #4cd07d; } .down { color: #e06767; }
      .empty { padding: 0; color: #ddd; }
      /* Waiting message: big text and a button that opens the Exchange (product 1) so the game loads the prices. */
      .empty.waiting { padding: 0; font-size: 16px; line-height: 1.4; text-align: center; }
      .load_btn { display: block; width: 100%; margin-top: 0; padding: 0; font-size: 15px; font-weight: 700;
        color: #111; background: #ffd166; border-radius: 5px; text-decoration: none; cursor: pointer; }
      .load_btn:hover { background: #ffe08a; }
      button.load_btn { border: none; font-family: inherit; }

      /* ----- floating purchases window ----- */
      .purchases {
        position: fixed; width: 250px; max-height: 60vh; box-sizing: border-box;
        background: rgba(12, 15, 19, .85); color: #fff; z-index: 2147483646;
        border: 1px solid rgba(255,255,255,.25); border-radius: 6px;
        text-shadow: 0 0 3px #000, 0 0 2px #000; font: 13px/1.2 system-ui, sans-serif;
        display: flex; flex-direction: column;
      }
      .purchases[hidden] { display: none; }
      .purchases_head {
        display: flex; align-items: center; gap: 0; padding: 0;
        border-bottom: 1px solid rgba(255,255,255,.15); font-weight: 700; font-size: 14px; text-align: center;
        cursor: move; user-select: none; touch-action: none;
      }
      .purchases_head .title { flex: 1; min-width: 0; }
      .purchases_head svg { display: block; width: 32px; height: 32px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
      .purchases_move, .purchases_close { flex: none; padding: 0; border-radius: 4px; }
      .purchases_close { background: transparent; color: #fff; border: 0; cursor: pointer; }
      .purchases_head:hover .purchases_move { color: #ffd166; }
      .purchases_close:hover { background: #b23b3b; }
      .purchases_list { overflow-y: auto; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: max-content; gap: 0; }
      .purchases_list .empty_small { grid-column: 1 / -1; }
      .purchase_item {
        aspect-ratio: 1; min-width: 0; box-sizing: border-box; padding: 0; overflow: hidden;
        position: relative;
        background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.2);
      }
      .purchase_item img { display: block; width: 100%; height: 100%; object-fit: contain; }
      .purchase_remove {
        position: absolute; top: 0; right: 0; width: 22px; height: 22px; display: none;
        background: #b23b3b; color: #fff; border: 0; cursor: pointer; font: 700 16px/22px system-ui, sans-serif; text-align: center;
      }
      .purchase_item:hover .purchase_remove, .purchase_remove:focus-visible { display: block; }
      .purchase_remove:hover { background: #e04a4a; }
      .purchase_item .n { display: block; font-size: 12px; text-align: center; }
      .purchase_item .p { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,.6); color: #ffd166; font-weight: 700; font-size: 13px; text-align: center; white-space: nowrap; }
      .purchases_list .empty_small { font-size: 11px; line-height: 1.5; color: #ccc; }  /* 1.5: no scrollbar when empty */

      /* ----- left CALC panel ----- */
      .calc {
        position: fixed; top: 0; left: 0; width: ${PANEL_WIDTH}px; height: 100vh; box-sizing: border-box;
        background: rgba(12, 15, 19, .7); color: #fff; z-index: 2147483646;
        text-shadow: 0 0 3px #000, 0 0 2px #000; font: 13px/1.2 system-ui, sans-serif;
        display: flex; flex-direction: column; transition: transform .2s;
      }
      .calc.closed { transform: translateX(-${PANEL_WIDTH}px); }
      .calc_toggle {
        position: absolute; right: -24px; top: 50%; width: 24px; height: 56px; padding: 0;
        background: rgba(12, 15, 19, .7); color: #fff; border: 0; border-radius: 0 6px 6px 0;
        writing-mode: vertical-rl; font: 700 14px system-ui, sans-serif;
        text-shadow: 0 0 3px #000; cursor: pointer;
      }
      .calc_toggle.chain_toggle { top: calc(50% + 60px); height: 64px; }
      .calc_toggle.purchases_toggle { top: calc(50% + 128px); height: 76px; }
      .calc .purchases_toggle.on { color: #ffd166; }
      .calc:not(.closed) .calc_toggle.on { color: #ffd166; }
      .calc.view_chain .calc_view, .calc:not(.view_chain) .chain_view { display: none; }
      .chain_view { display: flex; flex-direction: column; flex: 1; min-height: 0; }
      .chain_prices { padding: 0; border-bottom: 1px solid rgba(255,255,255,.25); max-height: 45vh; overflow-y: auto; }
      .chain_prices .sub { color: #aaa; font-size: 10px; letter-spacing: .06em; margin: 0; }
      .chain_prices .sum { display: flex; justify-content: space-between; font-weight: 700; margin-top: 0; font-size: 12px; }
      .calc input.chain_price { width: 72px; flex: none; padding: 0; font-size: 11px; }
      .calc input.chain_price.edited { border-color: #ffd166; color: #ffd166; }
      .calc_head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 0; border-bottom: 1px solid rgba(255,255,255,.15);
      }
      .calc_title { font-weight: 700; letter-spacing: .08em; }
      .calc_hours { display: flex; align-items: center; gap: 3px; font-size: 12px; }
      .calc input, .calc select {
        padding: 0; background: transparent; color: #fff; text-align: right;
        border: 1px solid rgba(255,255,255,.25); border-radius: 4px; font: 12px system-ui, sans-serif;
      }
      .calc select { text-align: left; }
      .calc select option { background: #1b1f24; }
      .calc_hours_input { width: 52px; }
      .calc_actions { display: flex; gap: 0; padding: 0; border-bottom: 1px solid rgba(255,255,255,.15); }
      .calc_btn {
        flex: 1; padding: 0; background: transparent; color: #fff; cursor: pointer; text-shadow: none;
        border: 1px solid rgba(255,255,255,.35); border-radius: 4px; font: 600 11px system-ui, sans-serif;
      }
      .calc_btn[disabled] { opacity: .35; cursor: default; }
      .calc_rows { overflow-y: auto; flex: 1; }
      .calc_row { padding: 0; border-bottom: 1px solid rgba(255,255,255,.12); }
      .calc_row .head { display: flex; align-items: center; gap: 3px; }
      .calc_row .head select { flex: 1; min-width: 0; }
      .calc_row .head input { width: 36px; }
      .calc_row .head .row_star { margin-left: 0; }
      .calc_row .head input.quality { width: 32px; }
      .calc_row .head input.quality.edited { border-color: #ffd166; color: #ffd166; }
      .calc_row .remove { background: transparent; border: 0; color: #e06767; cursor: pointer; font-size: 14px; padding: 0; }
      .calc_prods { display: flex; flex-wrap: wrap; gap: 0; margin: 0; }
      .calc_prod { width: 31px; height: 31px; box-sizing: border-box; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; cursor: pointer; }
      .calc_prod img { display: block; width: 100%; height: 100%; object-fit: contain; }
      .calc_item .q.na { color: #888; }
      .calc_item.calc_cols { color: #aaa; font-size: 10px; margin-top: 0; border-bottom: 1px solid #444; }
      .calc_item.calc_cols .q, .calc_item.calc_cols .c { font-weight: 400; color: #aaa; cursor: help; }
      .calc_item .img_slot { width: 16px; flex: none; }
      .calc_prod .no_img { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; box-sizing: border-box; border: 1px dashed #666; border-radius: 3px; font-size: 9px; color: #999; }
      .calc_prod.sel { border-color: #4cd07d; background: rgba(76,208,125,.15); }
      .calc_res { font-size: 11px; color: #ddd; }
      .calc_res b { color: #ffd166; }
      .calc_res b.up { color: #4cd07d; } .calc_res b.down { color: #e06767; }
      .calc_line { display: flex; align-items: center; gap: 3px; font-size: 11px; color: #ddd; padding: 0; }
      .calc_line > span:last-child { margin-left: auto; flex: none; }
      .calc_line .n { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .calc_line img { width: 16px; height: 16px; object-fit: contain; flex: none; }
      .calc_line.bold { font-weight: 700; color: #fff; }
      .calc_line .up { color: #4cd07d; } .calc_line .down { color: #e06767; }
      .calc_item { display: flex; align-items: center; gap: 3px; font-size: 11px; padding: 0; }
      .calc_item img { width: 16px; height: 16px; object-fit: contain; flex: none; }
      .calc_item .n { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .calc_item .q { flex: none; font-weight: 700; }
      .calc_item .q.missing { color: #e06767; } .calc_item .q.ok { color: #4cd07d; }
      .calc_item .c { flex: none; color: #7fd7ff; width: 54px; text-align: right; }
      .calc_total .calc_item .q { min-width: 34px; text-align: right; }
      .calc_total { padding: 0; border-top: 1px solid rgba(255,255,255,.25); max-height: 45vh; overflow-y: auto; }
      .calc_total .sub { color: #aaa; font-size: 10px; letter-spacing: .06em; margin: 0; }
      .chain_sale { padding: 0; border-bottom: 1px solid rgba(255,255,255,.12); background: rgba(76,208,125,.06); }
      .chain_sale .sub { color: #aaa; font-size: 10px; letter-spacing: .06em; margin: 0; }
      .chain_sale .sub.summary { margin-top: 0; padding-top: 0; border-top: 1px solid rgba(255,255,255,.2); }
      .chain_sale .sum { margin-top: 0; }
      .chain_sale .sum { display: flex; justify-content: space-between; font-weight: 700; margin-top: 0; font-size: 12px; }
      .chain_sale .sum .up { color: #4cd07d; } .chain_sale .sum .down { color: #e06767; }
      .calc_total .sum { display: flex; justify-content: space-between; font-weight: 700; margin-top: 0; font-size: 12px; }
      .calc .empty_small { font-size: 11px; color: #ccc; padding: 0; }

      .tip {
        position: fixed; z-index: 2147483647; pointer-events: none; max-width: 320px;
        background: #000; color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 6px;
        padding: 0; font: 12px/1.4 system-ui, sans-serif; text-shadow: none; white-space: pre-line;
        box-shadow: 0 2px 8px rgba(0,0,0,.6);
      }
    </style>
    <div class="tree_backdrop" hidden><div class="tree_dialog"></div></div>
    <div class="tip" hidden></div>
    <div class="panel">
      <button class="toggle" data-i18n_title="toggle_title">»</button>
      <div class="top">
        <div class="top_title"><span><span class="ext_name"></span> <span class="realm_name"></span></span><span class="right"><button class="lang" data-i18n_title="lang_title">ES</button><button class="power" data-i18n_title="power_title">ON</button></span></div>
        <div class="drop_row"><button class="drop_toggle" data-sec="contact"><span class="arrow">▸</span> <span data-i18n="contact">CONTACT</span></button></div>
        <div class="sec_body contact_body">
          <div class="contact_note" data-i18n="open_source">Open source project. Contribute on:</div>
          <a href="https://github.com/wolf-mtwo/simco-helper" target="_blank" rel="noopener">GitHub: wolf-mtwo/simco-helper</a>
          <a href="mailto:wolf.mtwo@outlook.com">wolf.mtwo@outlook.com</a>
        </div>
        <div class="drop_row"><button class="drop_toggle" data-sec="settings" data-i18n_title="settings_toggle"><span class="arrow">▸</span> <span data-i18n="settings">SETTINGS</span></button><button class="btn_info" data-i18n_title="info_title">i</button></div>
        <div class="sec_body settings_body">
        <label><span data-i18n="level_store">Store level</span>
          <span class="field"><input type="number" step="1" min="1" data-key="level_store"> </span></label>
        <label><span data-i18n="level_prod">Production level</span>
          <span class="field"><input type="number" step="1" min="1" data-key="level_prod"> </span></label>
        <label><span data-i18n="quality">Product quality</span>
          <span class="field">Q<input type="number" step="1" min="0" max="12" data-key="quality"></span></label>
        <label><span data-i18n="admin">Administration overhead</span>
          <span class="field"><input type="number" step="1" data-key="admin">%</span></label>
        <label><span data-i18n="prod_speed">Production speed</span>
          <span class="field"><input type="number" step="1" data-key="prod_speed">%</span></label>
        <label><span data-i18n="sales_speed">Sales speed</span>
          <span class="field"><input type="number" step="1" data-key="sales_speed">%</span></label>
        <label><span data-i18n="transport">Transportation</span>
          <span class="field"><select class="transport_select">
            <option value="100">100%</option><option value="50">50%</option><option value="0">0%</option>
          </select></span></label>
        <label><span data-i18n="fees">Exchange fees</span>
          <span class="field"><input type="number" step="1" min="0" max="100" data-key="fee_pct">%</span></label>
        <label><span data-i18n="server">Server (weather)</span>
          <span class="field"><input type="text" class="fixed" readonly data-i18n_title="server_title"></span></label>
        </div>
        <div class="drop_row"><button class="drop_toggle" data-sec="warehouse"><span class="arrow">▸</span> <span data-i18n="warehouse">WAREHOUSE</span></button></div>
        <div class="sec_body warehouse_list"></div>
        <div class="drop_row"><button class="drop_toggle" data-sec="ai"><span class="arrow">▸</span> <span data-i18n="ai">AI</span></button></div>
        <div class="sec_body ai_body">
          <div class="ai_label" data-i18n="main_prompt">Main prompt</div>
          <textarea class="ai_main" rows="3" disabled></textarea>
          <div class="ai_buttons">
            <button class="ai_btn ai_generate" data-i18n="generate">Generate</button>
            <button class="ai_btn ai_copy" data-i18n="copy">Copy</button>
          </div>
          <div class="ai_warning" hidden></div>
          <div class="ai_hint" data-i18n="ai_hint">Copy this prompt and paste it into an AI (ChatGPT, Claude, Gemini…) to get the analysis.</div>
        </div>
      </div>
      <div class="tabs"></div>
      <div class="buildings"></div>
      <div class="list"><div class="empty waiting"><div data-i18n="waiting">Waiting for prices… Navigate to EXCHANGE to load all current prices.</div><a class="load_btn" href="https://www.simcompanies.com/market/resource/1/" data-i18n="load_data">Load data</a></div></div>
      <div class="dialog" hidden></div>
    </div>
    <div class="calc closed">
      <button class="calc_toggle calc_view_toggle" data-i18n_title="calc_title">CALC</button>
      <button class="calc_toggle chain_toggle" data-i18n="chain_short" data-i18n_title="chain_title">CHAIN</button>
      <button class="calc_toggle purchases_toggle" data-i18n="purchases_short" data-i18n_title="purchases_title">BOUGHT</button>
      <div class="calc_head">
        <span class="calc_title">CALC</span>
        <label class="calc_hours"><span data-i18n="hours">Hours</span> <input type="number" min="0" step="1" class="calc_hours_input"></label>
      </div>
      <div class="calc_actions calc_view">
        <button class="calc_btn calc_add" data-i18n="add_building">+ Building</button>
        <button class="calc_btn calc_mine" data-i18n="load_mine">Load my buildings</button>
      </div>
      <div class="calc_rows calc_view"></div>
      <div class="calc_total calc_view"></div>
      <div class="chain_view">
        <div class="chain_prices"></div>
        <div class="calc_actions">
          <button class="calc_btn chain_add" data-i18n="add_building">+ Building</button>
        </div>
        <div class="calc_rows chain_rows"></div>
      </div>
    </div>
    <div class="purchases" hidden>
      <div class="purchases_head">
        <span class="purchases_move" data-i18n_title="move"><svg viewBox="0 0 24 24"><path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/></svg></span>
        <span class="title" data-i18n="purchases_title">Average buying price</span>
        <button class="purchases_close" data-i18n_title="close"><svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg></button>
      </div>
      <div class="purchases_list"></div>
    </div>`;

  const $panel = root.querySelector('.panel');
  const $toggle = root.querySelector('.toggle');
  const $tabs = root.querySelector('.tabs');
  const $buildings = root.querySelector('.buildings');
  const $list = root.querySelector('.list');
  const $inputs = root.querySelectorAll('.top input[data-key]');
  const $power = root.querySelector('.power');
  const $info = root.querySelector('.btn_info');
  const $lang = root.querySelector('.lang');
  const $dialog = root.querySelector('.dialog');
  const $transport = root.querySelector('.transport_select');
  const $server = root.querySelector('.top input.fixed');
  const $sec_toggles = root.querySelectorAll('.drop_toggle');
  const $sec_bodies = {
    contact: root.querySelector('.contact_body'),
    settings: root.querySelector('.settings_body'),
    warehouse: root.querySelector('.warehouse_list'),
    ai: root.querySelector('.ai_body')
  };
  const $warehouse = $sec_bodies.warehouse;
  const $ai_main = root.querySelector('.ai_main');
  const $ai_warning = root.querySelector('.ai_warning');
  root.querySelector('.ext_name').textContent = chrome.runtime.getManifest().name;
  const $tip = root.querySelector('.tip');
  const $tree_backdrop = root.querySelector('.tree_backdrop');
  const $tree_dialog = root.querySelector('.tree_dialog');

  // ---------- custom tooltip (black background) ----------
  // Native `title`s cannot be styled: on hover we move the text to data-tip
  // (so the browser does not show its own) and show it in .tip.
  let tip_el = null;
  function move_tip(e) {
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
    tip_el = el && el.dataset.tip ? el : null;
    if (!tip_el) { $tip.hidden = true; return; }
    $tip.textContent = tip_el.dataset.tip;
    $tip.hidden = false;
    move_tip(e);
  });
  root.addEventListener('mousemove', (e) => { if (tip_el) move_tip(e); });
  host.addEventListener('mouseleave', () => { tip_el = null; $tip.hidden = true; });

  // ---------- helpers ----------
  function name_from_image(img) {
    const slug = (img || '').split('/').pop().replace('.png', '');
    const text = slug.replace(/-/g, ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Detects the image base URL by looking at any <img> of the game itself.
  function image_base() {
    const img = document.querySelector('img[src*="images/resources/"]');
    if (img) return img.src.split('images/resources/')[0];
    return FALLBACK_BASE;
  }

  function fmt(n) {
    // No thousands separator, comma for decimals (686614 · 390,55).
    return n >= 1000 ? n.toLocaleString('es', { maximumFractionDigits: 0, useGrouping: false })
                     : n.toLocaleString('es', { maximumFractionDigits: 3, useGrouping: false });
  }
  const round2 = (n) => fmt(Math.round(n * 100) / 100);
  // Hours as "5h", "3h 20m", "45m" or "2d 4h".
  function fmt_duration(hours) {
    const minutes = Math.round(hours * 60);
    if (minutes < 60) return `${Math.max(minutes, 1)}m`;
    const d = Math.floor(minutes / 1440), h = Math.floor((minutes % 1440) / 60), m = minutes % 60;
    if (d) return h ? `${d}d ${h}h` : `${d}d`;
    return m ? `${h}h ${m}m` : `${h}h`;
  }

  const product_type = (kind) => (SIMCO_SPECIAL_PRODUCTS[kind] || {}).type || SIMCO_PRODUCT_TYPE.EXCHANGE;
  const is_no_exchange = (kind) => product_type(kind) === SIMCO_PRODUCT_TYPE.NO_EXCHANGE;
  // Uses your own production cost (checked by the user, or a product that cannot be bought).
  // Quality stars of a NO_EXCHANGE row and the extra cost per star (%).
  const MAX_QUALITY = 12;
  const quality_stars = (kind) => Math.min(Math.max(parseInt(state.quality[kind], 10) || 0, 0), MAX_QUALITY);
  const MAX_QUALITY_PCT = 9.99;
  const clamp_quality_pct = (v) => Math.round(Math.min(Math.max(Number(v) || 0, 0), MAX_QUALITY_PCT) * 100) / 100;
  const quality_pct = () => clamp_quality_pct(state.quality_pct);
  // NO_EXCHANGE products have no exchange price. Checked (default): cost = components + worker + admin.
  // Unchecked: cost = components only. Kept in memory only (not saved): after a page refresh every
  // NO_EXCHANGE product is checked again.
  const components_only = new Set();
  const is_components_only = (kind) => components_only.has(kind);
  const is_produced = (kind) => is_no_exchange(kind) ? !is_components_only(kind) : state.source[kind] === 'produced';
  // A NO_EXCHANGE product as a ticker-like entry without price (the ticker never brings it).
  const no_exchange_entry = (kind) => is_no_exchange(kind) ? { kind, image: SIMCO_SPECIAL_PRODUCTS[kind].image, price: null } : null;
  const image_of = (kind) => { const t = ticker.get(kind); return (t && t.image) || image_cache.get(kind) || (SIMCO_SPECIAL_PRODUCTS[kind] || {}).image; };
  const name_of = (kind) => { const fixed = (SIMCO_SPECIAL_PRODUCTS[kind] || {}).name; if (fixed) return fixed; const i = image_of(kind); return i ? name_from_image(i) : `kind ${kind}`; };
  const factory_of = (type) => SIMCO_FACTORIES.find(f => String(f.id) === String(type));
  // Stores usable in CALC (the Restaurant uses a different sales model, so it is left out).
  const calc_store_of = (type) => SIMCO_STORES.find(s => s.id !== 'r' && String(s.id) === String(type));
  const calc_type_of = (type) => factory_of(type) || calc_store_of(type);

  // ---------- calculations ----------
  // Sales calculator formula (copied from the game code: TM/NS/Upt/Vpt).
  // Revenue less wages per unit = price − wages/h × (1 + admin) ÷ units sold/h
  // Checked with a real example: 54.69 − 311 × 1.0588 ÷ 15.39 ≈ 33.29 (the game says 33.32).
  function store_units_per_hour(store_id, model, quality, saturation, price, sales_bonus, level, weather) {
    const K = SIMCO_C.RETAIL_K * (SIMCO_C.RETAIL_K_STORE[store_id] || 1);
    const u = Math.min(Math.max(2 - saturation, 0), 2);
    const p = Math.max(0.9, u / 2 + 0.5);
    const h = quality / 12;
    const m = K * (model.building_levels_needed_per_unit_per_hour * model.modeled_units_sold_an_hour + 1) * (u / 2 * (1 + h * SIMCO_C.QUALITY_WEIGHT));
    const v = model.modeled_units_sold_an_hour * p;
    const w = model.modeled_store_wages || 0;
    const pc = model.modeled_production_cost_per_unit;
    const y = pc + (m + w) / v;
    const b = m - (price - y) * (price - y) * ((w + m) / ((y - pc) * (y - pc)));
    const U = (100 * ((price - pc) * 3600) - w) / (b + w);
    if (!(U > 0)) return NaN;
    let sec = U / 1 / level;            // 1 = acceleration multiplier (normal)
    sec = sec - sec * sales_bonus / 100;
    if (weather) sec /= weather;        // weather only matters for summer products
    return 100 * 3600 / sec;
  }

  const admin_mult = () => 1 + state.bonus.admin / 100;
  const store_level = () => Math.max(1, state.bonus.level_store || 1);
  const prod_level = () => Math.max(1, state.bonus.level_prod || 1);

  // Store that sells `kind`: the one in the current tab first (Space buildings have their own wage),
  // then a visible store, then any (hidden stores such as the Sales Office last).
  function store_of(kind) {
    const has = (s) => s.kinds.includes(kind);
    return (TABS[state.tab].mode === 'store' && TABS[state.tab].buildings.find(has))
      || SIMCO_STORES.find(s => has(s) && !HIDDEN_STORES.has(s.id))
      || SIMCO_STORES.find(has);
  }

  // Price and quality typed on a retail row; 0 or empty = the general value.
  const retail_quality_of = (kind) => {
    const q = parseInt(state.retail_quality[kind], 10);
    return q > 0 ? Math.min(q, MAX_QUALITY) : (state.bonus.quality || 0);
  };
  // Personal price (buying price) of a retail product: the one typed on the row, or the Exchange price / own cost.
  const has_personal_price = (kind) => Number(state.personal_price[kind]) > 0;
  const personal_price_of = (kind) => has_personal_price(kind) ? Number(state.personal_price[kind]) : input_cost(kind);

  // Store: selling price that leaves the most money per hour, buying at the Exchange price.
  // opts: { cost, quality } override the buying price and quality; no_optimal skips the optimal price search.
  function calc_store(kind, opts = {}) {
    const store = store_of(kind);
    if (!store || store.id === 'r') return null;       // Restaurant: different model
    const models = SIMCO_RETAIL_MODEL[String(state.economy)];
    let model = models && models[kind];
    if (model && model.quality) model = null;          // products with a per-quality model: not supported
    const r = retail.get(kind), t = ticker.get(kind) || no_exchange_entry(kind);
    if (!model || !r || !t) return null;

    const recipe = SIMCO_RECIPES[kind];
    const weather = recipe && recipe.season === 'z' && state.server ? state.server : null;
    const wages_hour = store.wage * store_level() * admin_mult();
    const cost = opts.cost ?? personal_price_of(kind);
    if (cost == null) return null;
    const quality = opts.quality ?? retail_quality_of(kind);
    const evaluate = (price) => {
      const uh = store_units_per_hour(store.retail_as || store.id, model, quality, r.saturation, price, state.bonus.sales_speed, store_level(), weather);
      if (!(uh > 0)) return null;
      const rlw = price - wages_hour / uh;                       // Revenue less wages per unit
      const worker_hour = store.wage * store_level();             // "Worker wages: $311/hour"
      const admin_hour = worker_hour * (state.bonus.admin || 0) / 100;
      return { hour: (rlw - cost) * uh, price, uh, rlw, cost, worker_hour, admin_hour };
    };

    // Selling price = the one the game suggests (average price, rounded as on the sell screen).
    const res = evaluate(Math.round(r.average_price * 10) / 10);
    if (!res) return null;
    if (opts.no_optimal) return res;

    // Optimal price (the one with the most $/h), only as a reference in the tooltip.
    let optimal = null;
    for (let i = 300; i <= 2500; i++) {          // from 30% to 250% of the average price
      const o = evaluate(r.average_price * i / 1000);
      if (o && (!optimal || o.hour > optimal.hour)) optimal = o;
    }
    res.optimal = optimal;
    return res;
  }

  // Units per hour of a factory producing `kind` (per level 1 when per_level = true).
  function production_units_per_hour(kind, per_level = false) {
    const recipe = SIMCO_RECIPES[kind];
    if (!recipe || !recipe.base_units_per_hour) return null;
    const mid = SIMCO_C.SALARY_MID[state.economy] || SIMCO_C.SALARY_MID[2];
    const server_mod = (production_mods.get(kind) || 0) / 100;
    const speed = 1 / (1 - (state.bonus.prod_speed || 0) / 100);
    return recipe.base_units_per_hour * (1 + server_mod) * Math.pow(SIMCO_C.AVERAGE_SALARY / mid, recipe.salary_modifier) * speed * (per_level ? 1 : prod_level());
  }

  // Cost of making 1 unit yourself: inputs (by their source) + wages. No fee or transport.
  function own_cost(kind, visited = new Set()) {
    const recipe = SIMCO_RECIPES[kind];
    const factory = recipe && SIMCO_FACTORIES.find(f => f.id === recipe.building);
    const uh = production_units_per_hour(kind, true);
    if (!factory || !uh || visited.has(kind)) return null;
    visited.add(kind);
    let inputs = 0;
    for (const [k, q] of Object.entries(recipe.inputs)) {
      const c = input_cost(Number(k), visited);
      if (c == null) return null;
      inputs += q * c;
    }
    return inputs + factory.wage * admin_mult() / uh;
  }

  // Value of the components of 1 unit (inputs only, no worker or admin).
  function components_cost(kind, visited = new Set()) {
    const recipe = SIMCO_RECIPES[kind];
    if (!recipe || visited.has(kind)) return null;
    visited.add(kind);
    let total = 0;
    for (const [k, q] of Object.entries(recipe.inputs)) {
      const c = input_cost(Number(k), visited);
      if (c == null) return null;
      total += q * c;
    }
    return total;
  }

  // $/u of a NO_EXCHANGE row: checked = components + worker + admin; unchecked = components only.
  const unit_cost_of = (kind, pc) => pc ? (is_produced(kind) ? pc.cost_u : pc.inputs) : null;

  // Cost of an input: market price, or the cost of producing it yourself.
  function input_cost(kind, visited = new Set()) {
    // NO_EXCHANGE products cannot be bought: always your own production cost.
    if (is_no_exchange(kind)) return is_produced(kind) ? own_cost(kind, new Set(visited)) : components_cost(kind, new Set(visited));
    if (state.source[kind] === 'produced') {
      const c = own_cost(kind, new Set(visited));
      if (c != null) return c;
    }
    const t = ticker.get(kind);
    return t ? t.price : null;
  }

  // Transport (kind 13): live Exchange price, or the last one seen (saved copy, not a request).
  const transport_price = () => ticker.get(13)?.price ?? state.transport_price ?? null;
  function remember_transport() {
    const t = ticker.get(13);
    if (t && typeof t.price === 'number' && t.price !== state.transport_price) { state.transport_price = t.price; save_state(); }
  }
  const transport_factor = () => (state.bonus.transport ?? 100) / 100;
  const fee_rate = () => Math.min(Math.max(state.bonus.fee_pct ?? SIMCO_C.EXCHANGE_FEE * 100, 0), 100) / 100;
  function transport_cost(kind) {
    const recipe = SIMCO_RECIPES[kind];
    return (transport_price() || 0) * ((recipe && recipe.transport_units) || 0) * transport_factor();
  }

  // Production: make it with bought inputs and sell it on the Exchange.
  //   units/h = base × (1 + server modifier) × (AVERAGE_SALARY / SALARY_MID)^salaryModifier × level
  //   profit/u = price × (1 − 4%) − transport − inputs − wages/u
  function calc_production(kind) {
    const recipe = SIMCO_RECIPES[kind];
    // Products that cannot be sold on the exchange are not in the ticker: no price, but still u/h and cost.
    const t = ticker.get(kind) || no_exchange_entry(kind);
    const factory = recipe && SIMCO_FACTORIES.find(f => f.id === recipe.building);
    const uh = production_units_per_hour(kind);
    if (!t || !factory || !uh) return null;
    const has_price = typeof t.price === 'number';
    let inputs = 0;
    const missing = [];                           // inputs without price or recipe
    for (const [k, q] of Object.entries(recipe.inputs)) {
      const c = input_cost(Number(k));
      if (c == null) {
        if (has_price) return null;
        missing.push(Number(k));
        continue;
      }
      inputs += q * c;
    }
    const transport = transport_cost(kind);
    const worker_u = factory.wage * prod_level() / uh;            // game "Unit worker cost"
    const admin_u = worker_u * (state.bonus.admin || 0) / 100;    // game "Unit admin cost"
    const cost_u = inputs + worker_u + admin_u;                   // cost of producing 1 unit (no transport or fee)
    if (!has_price) {
      const known = !missing.length;
      return { hour: null, uh, per_unit: null, inputs: known ? inputs : null, transport, worker_u, admin_u,
               cost_u: known ? cost_u : null, missing, no_price: true };
    }
    const per_unit = t.price * (1 - fee_rate()) - transport - inputs - worker_u - admin_u;
    return { hour: per_unit * uh, uh, per_unit, inputs, transport, worker_u, admin_u, cost_u };
  }

  // Returns { hour, uh, ... } or null when there is not enough data.
  function profit(kind) {
    return retail_mode() ? calc_store(kind) : calc_production(kind);
  }

  // ---------- render ----------
  function render_tabs() {
    $tabs.innerHTML = '';
    for (const [id, tab] of Object.entries(TABS)) {
      const b = document.createElement('button');
      b.className = 'tab' + (state.tab === id ? ' active' : '');
      b.textContent = tab.label();
      b.onclick = () => { state.tab = id; close_dialog(); save_state(); render_all(); };
      $tabs.appendChild(b);
    }
  }

  function render_buildings() {
    const active = new Set(state.active[state.tab]);
    $buildings.innerHTML = '';
    for (const e of TABS[state.tab].buildings) {
      const b = document.createElement('button');
      b.className = 'building' + (active.has(e.id) ? '' : ' off');
      b.textContent = e.icon;
      b.title = e.name;
      b.onclick = () => {
        active.has(e.id) ? active.delete(e.id) : active.add(e.id);
        state.active[state.tab] = [...active];
        save_state();
        render_buildings();
        render_list();
      };
      $buildings.appendChild(b);
    }

    // "All" checkbox: turns every building of this tab on or off
    const list = TABS[state.tab].buildings;
    const all_label = document.createElement('label');
    all_label.className = 'all_toggle';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = list.every(e => active.has(e.id));
    cb.indeterminate = !cb.checked && list.some(e => active.has(e.id));
    cb.onchange = () => {
      state.active[state.tab] = cb.checked ? list.map(e => e.id) : [];
      save_state();
      render_buildings();
      render_list();
    };
    all_label.append(cb, document.createTextNode(translate('all')));

    // Quality % (space tab only): extra cost per quality star for NO_EXCHANGE products.
    // One integer digit and 2 decimals (0 to 9.99); the browser arrows step by 0.01.
    let q_label = null;
    if (state.tab === 'space') {
      q_label = document.createElement('label');
      q_label.className = 'quality_pct';
      q_label.title = translate('quality_pct_title');
      const q_input = document.createElement('input');
      q_input.type = 'number';
      q_input.min = '0';
      q_input.max = String(MAX_QUALITY_PCT);
      q_input.step = '0.01';
      q_input.value = String(quality_pct());
      q_input.addEventListener('keydown', e => e.stopPropagation());
      q_input.addEventListener('input', () => {
        const v = parseFloat(q_input.value);
        if (!Number.isFinite(v)) return;   // empty while typing: keep the last value
        state.quality_pct = clamp_quality_pct(v);
        save_state();
        render_list();
      });
      // On leaving the box, show the value actually used (clamped, 2 decimals).
      q_input.addEventListener('change', () => { q_input.value = String(quality_pct()); });
      q_label.append(document.createTextNode('★'), q_input, document.createTextNode('%'));
    }

    if (state.tab === 'production') {
      const sel = document.createElement('select');
      sel.className = 'sort';
      sel.title = translate('sort_title');
      sel.innerHTML = `<option value="hour">⇅ $/h</option><option value="exchange">⇅ ${translate('sort_exchange')}</option>`;
      sel.value = state.sort;
      sel.onchange = () => { state.sort = sel.value; save_state(); render_list(); };
      sel.addEventListener('keydown', e => e.stopPropagation());
      $buildings.appendChild(sel);
    }
    if (q_label) $buildings.appendChild(q_label);
    if (CLEAR_KEYS[state.tab]) $buildings.appendChild(build_clear_button());
    $buildings.appendChild(all_label);
  }

  // Store tab: "Clear" puts the quality and the Buy price of every row of this tab back to 0 (general
  // quality, Exchange price / own cost). Only products of this tab; the Space tab keeps its values.
  // Production tab: forgets the calculator values and the prices typed on the lists.
  const CLEAR_KEYS = { store: ['retail_quality', 'personal_price'], production: [] };
  function build_clear_button() {
    const kinds = new Set();
    const keys = CLEAR_KEYS[state.tab];
    for (const e of TABS[state.tab].buildings) e.kinds.forEach(k => kinds.add(String(k)));
    const b = document.createElement('button');
    b.className = 'reset_btn';
    b.textContent = translate('clear');
    b.title = translate(state.tab === 'store' ? 'clear_title' : 'clear_production_title');
    b.disabled = state.tab === 'production' ? !(Object.keys(state.sell_tries).length || list_prices.size)
      : !keys.some(key => Object.keys(state[key]).some(k => kinds.has(k)));
    b.onclick = () => {
      if (state.tab === 'production') { state.sell_tries = {}; list_prices.clear(); }
      for (const key of keys) for (const k of Object.keys(state[key])) if (kinds.has(k)) delete state[key][k];
      save_state();
      render_buildings();
      render_list();
    };
    return b;
  }

  function render_settings() {
    $inputs.forEach(inp => { inp.value = state.bonus[inp.dataset.key]; });
    $transport.value = String(state.bonus.transport ?? 100);
    $sec_toggles.forEach(b => {
      const open = !!state.sections[b.dataset.sec];
      $sec_bodies[b.dataset.sec].hidden = !open;
      b.querySelector('.arrow').textContent = open ? '▾' : '▸';
    });
    render_warehouse();
    $server.value = state.server == null ? '—' : '×' + state.server.toFixed(3);
  }

  // Warehouse: each product with its Exchange price and, in brackets, what is left after the fee.
  function render_warehouse() {
    if (!state.sections.warehouse) return;
    if (!warehouse.size) { $warehouse.innerHTML = `<div class="empty_small">${translate('warehouse_empty')}</div>`; return; }
    const base = image_base();
    const rows = [...warehouse.entries()].map(([kind, amount]) => {
      const t = ticker.get(kind);
      const img = image_of(kind);
      return { kind, amount, t, img, name: name_of(kind) };
    }).sort((a, b) => (b.t ? b.t.price * b.amount : -1) - (a.t ? a.t.price * a.amount : -1));
    $warehouse.innerHTML = '';
    for (const r of rows) {
      const d = document.createElement('div');
      d.className = 'wh_row';
      d.title = translate('warehouse_row', { n: fmt(r.amount), fee: fmt(fee_rate() * 100) });
      if (r.img) { const im = document.createElement('img'); im.src = base + r.img; d.appendChild(im); }
      const n = document.createElement('span'); n.className = 'n'; n.textContent = r.name;
      const p = document.createElement('span'); p.className = 'p';
      p.innerHTML = r.t ? `${fmt(r.t.price)} <small>(${fmt(Math.round(r.t.price * (1 - fee_rate()) * 1000) / 1000)})</small>` : '—';
      d.append(n, p);
      $warehouse.appendChild(d);
    }
  }

  function render_list() {
    render_warehouse();
    render_purchases();
    render_calc();
    if (!is_active()) { $list.innerHTML = `<div class="empty">${translate('off')}</div>`; return; }
    if (!ticker.size) return;
    const base = image_base();
    const active = new Set(state.active[state.tab]);

    // Unified list: every kind of the active buildings, without repeats.
    const kinds = new Set();
    for (const e of TABS[state.tab].buildings) if (active.has(e.id)) e.kinds.forEach(k => kinds.add(k));

    const rows = [...kinds]
      // Products not on the exchange (no ticker) are listed with their fixed image and no price.
      .map(k => ticker.get(k) || no_exchange_entry(k))
      .filter(Boolean)
      // Some NO_EXCHANGE products are listed in retail instead of production.
      .filter(t => !(state.tab === 'production' && (SIMCO_SPECIAL_PRODUCTS[t.kind] || {}).hide_in_production))
      .map(t => {
        const g = profit(t.kind);
        // Sorted by the yellow $/h shown on the row
        const v = !g || g.no_price ? NaN
          : state.tab !== 'production' ? g.hour
          : state.sort === 'exchange' ? g.hour                        // light blue: net with fee and transport
          : (t.price - g.cost_u) * g.uh;                              // yellow
        return { t, name: name_of(t.kind), hour: Number.isFinite(v) ? v : -Infinity };
      })
      // Most $/h first; the ones that cannot be calculated go last, by name.
      .sort((a, b) => (b.hour === a.hour ? a.name.localeCompare(b.name) : b.hour - a.hour));

    if (!rows.length) {
      // No building selected ("All" unchecked): only a button that turns them all back on.
      $list.innerHTML = `<div class="empty waiting"><button class="load_btn show_all_btn">${translate('display_all')}</button></div>`;
      $list.querySelector('.show_all_btn').onclick = () => {
        state.active[state.tab] = TABS[state.tab].buildings.map(e => e.id);
        save_state();
        render_buildings();
        render_list();
      };
      return;
    }

    $list.innerHTML = '';
    // Retail info is per realm and only arrives when the game asks for it.
    if (retail_mode() && !retail.size) {
      $list.innerHTML = `<div class="retail_notice">${translate('retail_missing', { realm: translate('realm_' + state.realm) })}</div>`;
    }
    for (const { t, name } of rows) {
      const row = document.createElement('div');
      row.className = 'row';
      const g = profit(t.kind);
      // NO_EXCHANGE: cost of making 1 unit (inputs + worker + admin) in every tab, as in production.
      const pc = is_no_exchange(t.kind) ? calc_production(t.kind) : null;
      const opt = (v) => v == null ? '—' : round2(v);
      const cost_breakdown = pc
        ? `${translate('inputs')}:          ${opt(pc.inputs)}\n` +
          `Worker:           ${round2(pc.worker_u)}\n` +
          `Admin:            ${round2(pc.admin_u)}\n` +
          `= ${translate('cost')}:    ${opt(unit_cost_of(t.kind, pc))} ${translate('per_unit')} × ${fmt(Math.round(pc.uh * 10) / 10)} u/h` +
          (is_produced(t.kind) ? '' : `
(${translate('components_only')})`) +
          (pc.missing.length ? `\n${translate('no_price_inputs')}: ${pc.missing.map(name_of).join(', ')}` : '')
        : '';
      if (pc && !(g && retail_mode())) {
        row.title = `${translate('exchange_price')}:   —\n` + cost_breakdown;
      } else if (g && retail_mode()) {
        row.title = (pc ? cost_breakdown + '\n\n' : '') + `${translate('exchange_price')}: ${typeof t.price === 'number' ? round2(t.price) : '—'}\n` +
          `Worker wages: $${fmt(Math.round(g.worker_hour))}/hour · Admin: $${round2(g.admin_hour)}/hour\n` +
          `${translate('product_cost')}: ${round2(g.cost)} (${has_personal_price(t.kind) ? translate('src_personal') : is_produced(t.kind) ? translate('src_produced') : translate('src_market')})\n` +
          `${translate('avg_retail')}: ${fmt(retail.get(t.kind).average_price)}\n` +
          (g.optimal ? `${translate('optimal')}: ${round2(g.optimal.price)} → $/h ${fmt(Math.round(g.optimal.hour))}\n` : '') +
          `${translate('rlw')}: ${round2(g.rlw)} ${translate('per_unit')}\n` +
          store_summary(g, translate('hour'), 1) + '\n' +
          store_summary(g, translate('day'), 24);
      } else if (g) {
        const fee_u = t.price * fee_rate();
        // "Hour: $221 − Transport 11.55 − Fee 34.1 (4%) = $176"
        const summary = (label, mult) => {
          const gross = (t.price - g.cost_u) * g.uh * mult;
          const tr = g.transport * g.uh * mult;
          const fe = fee_u * g.uh * mult;
          return `${label}: $${round2(gross)} − ${translate('transport_word')} ${round2(tr)} − Fee ${round2(fe)} (${Math.round(fee_rate() * 100)}%) = $${round2(gross - tr - fe)}`;
        };
        row.title =
          `${translate('exchange_price')}:   ${round2(t.price)}\n` +
          `− ${translate('inputs')}:          −${round2(g.inputs)}\n` +
          `− Worker:           −${round2(g.worker_u)}\n` +
          `− Admin:            −${round2(g.admin_u)}\n` +
          `= ${translate('net_profit')}:    ${round2(t.price - g.cost_u)} ${translate('per_unit')} × ${fmt(Math.round(g.uh * 10) / 10)} u/h\n` +
          `Worker wages: $${fmt(Math.round(g.worker_u * g.uh))}/hour · Admin: $${round2(g.admin_u * g.uh)}/hour\n` +
          summary(translate('hour'), 1) + '\n' +
          summary(translate('day'), 24) +
          (production_mods.get(t.kind) ? `\n${translate('server_bonus')}: ${production_mods.get(t.kind)}%` : '');
      }

      const img = document.createElement('img');
      img.src = base + t.image;
      img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };

      const has_price = typeof t.price === 'number';
      const arrow = !has_price ? '' : t.is_up ? '<span class="up">▲</span>' : '<span class="down">▼</span>';
      const price_text = has_price ? fmt(t.price) : '—';
      const prices = retail_mode()
        ? `${translate('buy')}: ${price_text} ${arrow} · ${translate('sell')}: ${g ? round2(g.price) : '—'}`
        : `${translate('exchange')}: ${price_text} ${arrow} · ${translate('cost')}: ${g && g.cost_u != null ? round2(g.cost_u) : '—'}`;
      const uh = g ? `${fmt(Math.round(g.uh * 10) / 10)} u/h` : '';
      // Without an exchange price there is no profit: only u/h and cost are shown.
      const has_profit = g && !g.no_price;
      // Production, yellow and $/day: price − inputs − worker − admin (no fee or transport), × u/h.
      const hour_value = has_profit ? (state.tab === 'production' ? (t.price - g.cost_u) * g.uh : g.hour) : 0;
      const hour = has_profit ? fmt(Math.round(hour_value)) : '—';
      const day = has_profit ? fmt(Math.round(hour_value * 24)) : '—';
      const neg = has_profit && hour_value < 0 ? ' neg' : '';
      // NO_EXCHANGE products have no price to compare: their row shows a $/u table instead of $/h (see below).
      const unit_cost = pc ? unit_cost_of(t.kind, pc) : null;
      const headline = g ? '$/h: ' + hour : '';
      // Production, light blue: also subtracts fee and transport = net profit
      const net = has_profit && state.tab === 'production'
        ? `<span class="net${g.hour < 0 ? ' neg' : ''}" title="${translate('net_title')}">${fmt(Math.round(g.hour))}</span>`
        : '';

      const info = document.createElement('div');
      info.className = 'info';
      if (is_no_exchange(t.kind)) {
        // NO_EXCHANGE: no u/h, $/day or prices; quality stars (− ★N +) and the $/u at that quality.
        const stars = quality_stars(t.kind);
        const q_cost = unit_cost != null ? unit_cost * (1 + stars * quality_pct() / 100) : null;
        // Table: label | value. Row 1 = name | $/u; row 2 = − ★N + | $/u at that quality;
        // row 3 = u/h (green, like the u/h of other rows) | time to build 1 unit (1 / u/h at your production level).
        const build_hours = pc && pc.uh > 0 ? 1 / pc.uh : null;
        info.innerHTML = `
          <table class="cost_table">
            <tr><td class="label name"></td><td class="value">$/u: ${unit_cost != null ? round2(unit_cost) : '—'}</td></tr>
            <tr class="quality_line" title="${translate('quality_title', { pct: quality_pct() })}">
              <td class="label"><button class="q_btn q_minus">−</button><span class="stars">★${stars}</span><button class="q_btn q_plus">+</button></td>
              <td class="value">$/u: ${q_cost != null ? round2(q_cost) : '—'}</td>
            </tr>
            <tr title="${translate('build_time_title')}"><td class="label uh_label">${pc && pc.uh > 0 ? fmt(Math.round(pc.uh * (pc.uh >= 10 ? 10 : 1000)) / (pc.uh >= 10 ? 10 : 1000)) + ' u/h' : 'u/h: —'}</td><td class="value">${build_hours != null ? fmt_duration(build_hours) : '—'}</td></tr>
          </table>`;
        const set_stars = (n) => {
          state.quality[t.kind] = Math.min(Math.max(n, 0), MAX_QUALITY);
          if (!state.quality[t.kind]) delete state.quality[t.kind];
          save_state();
          render_list();
        };
        info.querySelector('.q_minus').onclick = () => set_stars(stars - 1);
        info.querySelector('.q_plus').onclick = () => set_stars(stars + 1);
      } else {
        info.innerHTML = `
          <div class="line1"><span class="name"></span><span class="uh${neg}">${headline}</span>${net}</div>
          <div class="line2${neg}"><span>${uh || 'u/h: —'}</span><span>${translate('per_day')}: ${day}</span></div>
          <div class="prices">${prices}</div>`;
        // Retail: price and quality inputs on their own line; the row grows past the 50px of the icon.
        if (retail_mode()) {
          const line = document.createElement('div');
          line.className = 'row_inputs';
          line.append(...retail_inputs(t.kind));
          info.appendChild(line);
          row.classList.add('tall');
        }
      }
      info.querySelector('.name').textContent = uses_produced(t.kind) ? '🏭 ' + name : name;

      const main = document.createElement('div');
      main.className = 'main';
      // Icon split on hover: left half opens the encyclopedia (same tab, only on the user's click),
      // right half opens the components tree.
      const icon = document.createElement('div');
      icon.className = 'icon_wrap';
      const link = document.createElement('a');
      link.className = 'half wiki';
      link.href = `${ENCYCLOPEDIA_URL}/${state.realm}/resource/${t.kind}/`;
      link.title = translate('open_encyclopedia');
      link.textContent = '📖';
      const tree_btn = document.createElement('button');
      tree_btn.className = 'half tree';
      tree_btn.title = translate('open_tree');
      tree_btn.textContent = '🌳';
      tree_btn.onclick = (e) => { e.stopPropagation(); open_tree(t.kind); };
      icon.append(img, link, tree_btn);
      main.append(icon, info);
      row.appendChild(main);
      const offers = retail_mode() && best_offers_list(t.kind);
      if (offers) row.appendChild(offers);
      if (state.tab === 'production' && has_profit) row.append(calculator_line(t, g, base), best_qualities_list(t, g, base));
      row.appendChild(build_extras(t.kind, base));
      $list.appendChild(row);
    }
  }

  // Retail row: personal price (buying) and quality inputs on their own line (empty or 0 = Exchange price or own cost / general quality).
  // Saved per realm; the list is recalculated when the value is committed (change: Enter, leaving the box
  // or each click on the arrows), not while typing. Arrows: price ± 1, quality ± 1. Shows 0 when not set.
  function retail_inputs(kind) {
    const make = (cls, key, default_text, title, parse) => {
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.className = 'row_input ' + cls;
      input.title = title + '\n0 = ' + default_text;
      input.dataset.kind = String(kind);
      const v = state[key][kind];
      input.value = v > 0 ? String(v) : '0';
      input.addEventListener('keydown', e => e.stopPropagation());
      input.addEventListener('click', e => e.stopPropagation());
      input.addEventListener('change', () => {
        const n = parse(input.value);
        if (n > 0) state[key][kind] = n;
        else delete state[key][kind];
        save_state();
        if (state.tab === 'store') render_buildings();   // turns the reset buttons on/off
        render_list();
        // The list was rebuilt: keep the focus on the same box so the arrows keep working.
        const again = $list.querySelector(`.${cls}[data-kind="${kind}"]`);
        if (again) again.focus();
      });
      return input;
    };
    const default_cost = input_cost(kind);
    const personal = make('personal_price_input', 'personal_price', default_cost != null ? round2(default_cost) : '—',
      translate('personal_price_title'), (v) => Math.round((parseFloat(v) || 0) * 100) / 100);
    personal.step = '1';
    const quality = make('quality_input', 'retail_quality', '★' + (state.bonus.quality || 0),
      translate('row_quality_title'), (v) => Math.min(parseInt(v, 10) || 0, MAX_QUALITY));
    quality.max = String(MAX_QUALITY);
    quality.step = '1';
    const label = document.createElement('span');
    label.className = 'row_label';
    label.textContent = translate('buy') + ':';
    const star = document.createElement('span');
    star.className = 'row_star';
    star.textContent = '★';
    return [label, personal, star, quality];
  }

  // ---------- Production: $/h by quality ----------
  // Selling prices typed on the lists of best qualities: "kind_quality" -> price.
  // In memory only: a refresh or a realm change forgets them.
  const list_prices = new Map();

  // Best Exchange offer of a product with at least this quality: { price, quality }. Quality 0 is the ticker price;
  // the others need the product's offers, which the game sends when its Exchange page is opened (null without them).
  function best_offer_at(kind, quality) {
    const offers = (market_offers.get(kind) || []).filter(o => o.quality >= quality);
    const best = offers.length ? offers.reduce((a, b) => (b.price < a.price || (b.price === a.price && b.quality > a.quality) ? b : a)) : null;
    if (quality > 0) return best;
    const price = ticker.get(kind)?.price ?? null;
    if (price == null) return null;
    return { price, quality: best && best.price === price ? best.quality : 0 };
  }
  // Inputs to make 1 unit of quality N: quality N − 1 or better (quality 0 and 1 use any), each one at the cheapest
  // Exchange price, also the ones marked "Produced". Products that cannot be bought use your own cost.
  // [{ kind, amount, quality needed, offer: { price, quality } or null }]
  function inputs_at(kind, quality) {
    const needed = Math.max(quality - 1, 0);
    return Object.entries(SIMCO_RECIPES[kind].inputs).map(([k, amount]) => {
      const input = Number(k);
      const own = is_no_exchange(input) ? input_cost(input) : null;
      return { kind: input, amount, needed, offer: own != null ? { price: own, quality: needed } : best_offer_at(input, needed) };
    });
  }
  // Link to the Exchange page of a product whose price is missing (opened only by the player's click).
  // With that page already loaded, it means that nobody sells that quality.
  function load_link(kind, quality, base) {
    const a = document.createElement('a');
    a.className = 'load_link';
    a.href = `https://www.simcompanies.com/market/resource/${kind}/`;
    a.title = translate('quality_open_title', { name: name_of(kind), quality });
    a.append(translate(market_offers.has(kind) ? 'quality_no_offers' : 'quality_load'), product_icon(kind, base));
    return a;
  }
  function product_icon(kind, base) {
    const src = image_of(kind);
    const icon = document.createElement(src ? 'img' : 'span');
    if (src) icon.src = base + src; else icon.textContent = name_of(kind);
    return icon;
  }
  // Number box of the Production rows. `key` finds the same box after the list is rebuilt, to keep the focus on it.
  function number_box(cls, key, value, title, edited, on_change) {
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.className = `row_input ${cls}${edited ? ' edited' : ''}`;
    input.value = value ?? '';
    input.title = title;
    input.dataset.key = key;
    input.addEventListener('keydown', e => e.stopPropagation());
    input.addEventListener('click', e => e.stopPropagation());
    input.addEventListener('change', () => {
      on_change(Math.round((parseFloat(input.value) || 0) * 1000) / 1000);
      render_buildings();   // turns the Clear button on/off
      render_list();
      $list.querySelector(`.row_input[data-key="${key}"]`)?.focus();
    });
    return input;
  }
  // Result of making one quality and selling it at `price`: hour = (price − inputs − wages
  // − admin) × u/h, and net = also less Exchange fee and transport. Both null when a price is missing.
  function quality_result(kind, quality, price, inputs, g) {
    const known = price != null && inputs.every(i => i.offer);
    if (!known) return { quality, price, inputs, hour: null, net: null };
    const per_unit = price - inputs.reduce((sum, i) => sum + i.amount * i.offer.price, 0) - g.worker_u - g.admin_u;
    return { quality, price, inputs, hour: per_unit * g.uh, net: (per_unit - price * fee_rate() - g.transport) * g.uh };
  }
  const round_price = (v) => v == null ? null : Math.round(v * 1000) / 1000;
  const market_price_at = (kind, quality) => round_price(best_offer_at(kind, quality)?.price);
  // Cheapest offer of the highest quality on sale: the calculator's default price when nobody sells the quality set.
  function top_quality_price(kind) {
    const offers = market_offers.get(kind) || [];
    if (!offers.length) return null;
    const top = Math.max(...offers.map(o => o.quality));
    return round_price(Math.min(...offers.filter(o => o.quality === top).map(o => o.price)));
  }
  const hour_value_html = (cls, v) => `<span class="${cls}${v < 0 ? ' neg' : ''}">${fmt(Math.round(v))}</span>`;

  // Calculator of a Production row: selling price and quality (both saved per realm) -> two numbers, buying
  // the inputs at the cheapest Exchange price: $/h less inputs, wages and admin (yellow), and also less fee and transport (light blue).
  function calculator_line(t, g, base) {
    const { kind } = t;
    const saved = state.sell_tries[kind] || {};
    const quality = saved.quality || 0;
    const offer_price = market_price_at(kind, quality);
    const no_offers = offer_price == null && market_offers.has(kind);
    const market = offer_price ?? top_quality_price(kind);
    const save = (value) => {
      if (value.price || value.quality) state.sell_tries[kind] = value; else delete state.sell_tries[kind];
      save_state();
    };
    const price_box = number_box('sell_price_input', `${kind}_price`, saved.price ?? market,
      translate('calculator_price_title', { price: market == null ? '—' : fmt(market) }), saved.price != null,
      (v) => save({ quality, ...(v > 0 ? { price: v } : {}) }));
    price_box.step = '0.1';
    const quality_box = number_box('sell_quality_input', `${kind}_quality`, quality, translate('sell_quality_title'), quality > 0,
      (v) => save({ ...saved, quality: Math.min(Math.trunc(v), MAX_QUALITY) }));
    quality_box.max = String(MAX_QUALITY);

    const line = document.createElement('div');
    line.className = 'calculator';
    const star = document.createElement('span');
    star.className = 'row_star';
    star.textContent = '★';
    line.append('$', price_box, star, quality_box);
    // Nobody sells this quality: the $/h uses the default or typed price, and the warning stays visible.
    if (no_offers && (saved.price ?? market) != null) line.appendChild(load_link(kind, quality, base));
    const r = quality_result(kind, quality, saved.price ?? market, inputs_at(kind, quality), g);
    const result = document.createElement('span');
    result.className = 'result';
    if (r.hour != null) {
      result.title = translate('calculator_title');
      result.innerHTML = `$/h: ${hour_value_html('hour', r.hour)} · ${hour_value_html('net_hour', r.net)}`;
    } else {
      // One missing price at a time: the product's own, then its inputs.
      const missing = r.inputs.find(i => !i.offer);
      result.appendChild(r.price == null ? load_link(kind, quality, base) : load_link(missing.kind, missing.needed, base));
    }
    line.appendChild(result);
    return line;
  }

  // The 3 qualities that earn the most to the producer: net $/h (less fee and transport), selling at the Exchange price of each
  // one. The quality set in the calculator is the highest one the player can make: no line goes above it.
  // The ones without the price of an input go last. The selling price can be edited (not saved): it changes that
  // line only, and the order stays the same.
  const BEST_QUALITIES = 3;
  // Products whose Exchange page has to be opened before ranking up to `max_quality`: the product itself and its inputs.
  // Quality 0 is the ticker price, so only the ones needed at quality 1 or more count. [{ kind, needed }]
  function offers_to_load(kind, max_quality) {
    return [{ kind, needed: max_quality }, ...inputs_at(kind, max_quality).filter(i => !is_no_exchange(i.kind))]
      .filter((p, idx, all) => p.needed > 0 && !market_offers.has(p.kind) && all.findIndex(o => o.kind === p.kind) === idx);
  }
  function best_qualities_list(t, g, base) {
    const { kind } = t;
    const max_quality = (state.sell_tries[kind] || {}).quality || 0;
    const list = document.createElement('div');
    list.className = 'quality_list';
    // Without every price the ranking would be wrong: first ask for the missing ones, one link per product.
    const to_load = offers_to_load(kind, max_quality);
    if (to_load.length) {
      const line = document.createElement('div');
      line.className = 'quality_row';
      line.innerHTML = `<span class="star" style="grid-column: 1 / 3">${translate('quality_best')}</span>`;
      const cell = document.createElement('span');
      cell.className = 'wide';
      for (const p of to_load) {
        const el = document.createElement('span');
        el.className = 'input_price';
        el.appendChild(load_link(p.kind, p.needed, base));
        cell.appendChild(el);
      }
      line.appendChild(cell);
      list.appendChild(line);
      return list;
    }
    list.insertAdjacentHTML('beforeend', `<div class="quality_row titles"><span class="star">★</span><span>${translate('sell')}</span>` +
      `<span title="${translate('quality_inputs_title')}">${translate('inputs')}</span><span title="${translate('quality_hour_title')}">$/h</span>` +
      `<span title="${translate('quality_net_title')}">${translate('quality_net')}</span></div>`);

    // Qualities worth comparing: 0, the ones on sale and the highest the player can make.
    const offers = market_offers.get(kind) || [];
    const results = [...new Set([0, ...offers.map(o => o.quality), max_quality])]
      .filter(q => q <= max_quality && market_price_at(kind, q) != null)
      .map(q => quality_result(kind, q, market_price_at(kind, q), inputs_at(kind, q), g))
      .sort((a, b) => (b.net ?? -Infinity) - (a.net ?? -Infinity) || a.quality - b.quality);
    for (const { quality, price: market, inputs } of results.slice(0, BEST_QUALITIES)) {
      const key = `${kind}_${quality}`;
      const price = list_prices.get(key) ?? market;
      const r = quality_result(kind, quality, price, inputs, g);

      const line = document.createElement('div');
      line.className = 'quality_row';
      const star = document.createElement('span');
      star.className = 'star';
      star.textContent = '★' + quality;
      star.title = translate('quality_best_title');
      // The Exchange price until another is typed; empty or 0 goes back to it.
      const price_box = number_box('sell', `${key}_sell`, price, translate('sell_price_title', { price: fmt(market) }), list_prices.has(key),
        (v) => { if (v > 0 && v !== market) list_prices.set(key, v); else list_prices.delete(key); });
      // Arrows: exactly ± 0.1 from the current price. With a min, the browser would round to multiples of 0.1 instead.
      price_box.step = '0.1';
      price_box.removeAttribute('min');
      price_box.defaultValue = price_box.value;
      line.append(star, price_box);

      const cell = document.createElement('span');
      if (!inputs.length) cell.textContent = '—';
      for (const i of inputs) {
        const el = document.createElement('span');
        el.className = 'input_price';
        if (i.offer) {
          const { price: cost, quality: q } = i.offer;
          el.title = `${name_of(i.kind)}: ${fmt(i.amount)} × $${fmt(cost)} = $${round2(i.amount * cost)} ${translate('per_unit')}`;
          const q_star = document.createElement('span');
          q_star.className = 'star';
          q_star.textContent = '★' + q;
          el.append('$' + (cost >= 1000 ? fmt(cost) : round2(cost)), product_icon(i.kind, base), q_star);
        } else el.append(load_link(i.kind, i.needed, base));
        cell.appendChild(el);
      }
      line.appendChild(cell);
      if (r.hour != null) line.insertAdjacentHTML('beforeend', hour_value_html('hour', r.hour) + hour_value_html('net_hour', r.net));
      else cell.className = 'wide';  // no $/h: the message uses its space
      list.appendChild(line);
    }
    return list;
  }

  // "Hour: Sales $886 − Product $336 − Worker wages $311 − Admin $18.29 = $220"
  function store_summary(g, label, mult) {
    const sales = g.price * g.uh * mult;
    const product = g.cost * g.uh * mult;
    const worker = g.worker_hour * mult;
    const admin = g.admin_hour * mult;
    return `${label}: ${translate('sales')} $${round2(sales)} − ${translate('product')} $${round2(product)} − Worker wages $${round2(worker)} − Admin $${round2(admin)} = $${round2(sales - product - worker - admin)}`;
  }

  // Does the calculation of this product use something you produce?
  function uses_produced(kind) {
    if (retail_mode()) return is_produced(kind);
    const recipe = SIMCO_RECIPES[kind];
    return !!recipe && Object.keys(recipe.inputs).some(k => is_produced(Number(k)));
  }

  // 25px strip under each row: icon + "produced" checkbox for every input
  // (and for the product itself, in Store).
  function build_extras(kind, base) {
    const box = document.createElement('div');
    box.className = 'extras';
    const recipe = SIMCO_RECIPES[kind];
    const items = [];
    if (retail_mode()) items.push({ k: kind, q: null });
    if (recipe) for (const [k, q] of Object.entries(recipe.inputs)) items.push({ k: Number(k), q });
    if (!items.length) {
      box.insertAdjacentHTML('beforeend', `<span class="empty_small">${translate('no_inputs')}</span>`);
    }
    let costs = null;
    if (state.tab === 'production') {
      const g = calc_production(kind);
      if (g) {
        const c = document.createElement('span');
        c.className = 'costs';
        c.title = translate('transport_title', { u: fmt(Math.round(g.transport * 1000) / 1000), uh: fmt(Math.round(g.uh * 10) / 10) });
        c.textContent = `${translate('transport_short')}: ${round2(g.transport * g.uh)}/h`;
        costs = c;
      }
    }
    items.forEach((it, i) => {
      if (retail_mode() && i === 1) box.insertAdjacentHTML('beforeend', '<span class="sep"></span>');
      const t = ticker.get(it.k);
      const cp = own_cost(it.k);
      const item_name = name_of(it.k);
      const label = document.createElement('label');
      label.className = 'extra' + (cp == null ? ' na' : '');
      label.title = `${it.q != null ? fmt(it.q) + ' × ' : ''}${item_name}\n` +
        `${translate('market')}: ${t ? fmt(t.price) : '—'}\n${translate('produced')}: ${cp != null ? round2(cp) : '—'}\n` +
        (cp == null ? translate('cant_produce') : translate('checked_produced'));
      const img = document.createElement('img');
      const img_src = image_of(it.k);
      if (img_src) img.src = base + img_src;
      img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      // NO_EXCHANGE products start checked (components + wages + admin); unchecked = components only.
      cb.checked = is_produced(it.k);
      cb.disabled = cp == null;
      cb.onchange = () => {
        if (is_no_exchange(it.k)) {
          // Not saved: back to checked on the next page refresh.
          if (cb.checked) components_only.delete(it.k);
          else components_only.add(it.k);
          render_list();
          return;
        }
        if (cb.checked) state.source[it.k] = 'produced';
        else delete state.source[it.k];
        save_state();
        render_list();
      };
      label.append(img, cb);
      box.appendChild(label);
    });
    if (costs) box.appendChild(costs);   // on the right, after the icons
    return box;
  }

  function time_ago(t) {
    if (!t) return translate('not_yet');
    const min = Math.round((Date.now() - t) / 60000);
    return min < 1 ? translate('just_now') : translate('ago', { min });
  }

  function open_info() {
    $dialog.innerHTML = `
      <div class="title"><span>${translate('info_header')}</span><button class="close" title="${translate('close')}">✕</button></div>
      <dl>
        <dt>${translate('level_store')} / ${translate('level_prod')}</dt><dd>${translate('info_level')}</dd>
        <dt>${translate('quality')}</dt><dd>${translate('info_quality')}</dd>
        <dt>${translate('admin')}</dt><dd>${translate('info_admin')}</dd>
        <dt>${translate('prod_speed')}</dt><dd>${translate('info_prod')}</dd>
        <dt>${translate('sales_speed')}</dt><dd>${translate('info_sales')}</dd>
        <dt>${translate('transport')}</dt><dd>${translate('info_transport')}</dd>
        <dt>${translate('fees')}</dt><dd>${translate('info_fees')}</dd>
        <dt>${translate('server')}</dt><dd>${translate('info_server')}</dd>
      </dl>
      <div class="status">${translate('info_test')}</div>
      <div class="status">
        ${translate('info_realm')}: <b>${translate('realm_' + state.realm)}</b>${company_of_realm(state.realm) ? ` · ${company_of_realm(state.realm).name}` : ''}<br>
        ${translate('info_economy')}: <b>${state.economy}</b><br>
        ${translate('info_prices')}: ${time_ago(last_ticker)}<br>
        ${translate('info_retail')}: ${time_ago(retail_loaded)}<br>
        ${translate('info_mods', { n: production_mods.size })}
      </div>`;
    $dialog.querySelector('.close').onclick = close_dialog;
    $dialog.hidden = false;
  }

  function close_dialog() { $dialog.hidden = true; }

  // ---------- components tree (centered dialog) ----------
  // Drawn top-down: the product on top, its components side by side below it, down to the raw
  // resources. Each card: amount needed for `units` units, its cost (market price or own production
  // cost, as the panel's checkboxes say) and its share of its parent: the components of a card add up to 100%.
  // At the end, every resource used, added up (share of the product's total).
  const TREE_MAX_DEPTH = 15;
  const TREE_FOLD_NODES = 60;   // more nodes than this: deep branches start folded
  let tree_kind = null, tree_units = 1;

  function build_tree(kind, qty, unit_cost, path = new Set()) {
    const recipe = SIMCO_RECIPES[kind];
    const children = [];
    if (recipe && path.size < TREE_MAX_DEPTH && !path.has(kind)) {
      const next = new Set(path).add(kind);
      for (const [k, q] of Object.entries(recipe.inputs)) children.push(build_tree(Number(k), qty * q, unit_cost, next));
    }
    const c = unit_cost(kind);
    return { kind, qty, cost: c == null ? null : c * qty, children };
  }

  function open_tree(kind) {
    tree_kind = kind;
    tree_units = 1;
    render_tree();
    $tree_backdrop.hidden = false;
  }
  function close_tree() { $tree_backdrop.hidden = true; tree_kind = null; }

  function render_tree() {
    if (tree_kind == null) return;
    const base = image_base();
    // input_cost can be recursive: one value per kind for this render.
    const cost_cache = new Map();
    const unit_cost = (k) => { if (!cost_cache.has(k)) cost_cache.set(k, input_cost(k)); return cost_cache.get(k); };
    const root_node = build_tree(tree_kind, tree_units, unit_cost);
    // Total = sum of the direct components; the product itself is shown as 100%.
    const total = root_node.children.length && root_node.children.every(n => n.cost != null)
      ? root_node.children.reduce((s, n) => s + n.cost, 0) : null;
    root_node.cost = total;
    const pct = (c, of) => c != null && of ? `${fmt(Math.round(c / of * 1000) / 10)}%` : '—';
    const money = (c) => c != null ? '$' + round2(c) : '—';
    const amount = (q) => fmt(q >= 100 ? Math.round(q * 10) / 10 : Math.round(q * 1000) / 1000);

    // Card: icon (amount on its corner) and a box split in two: price on top, % below.
    const card = (n, of, show_amount = true) => {
      const c = document.createElement('div');
      c.className = 'tcard';
      const unit = unit_cost(n.kind);
      c.title = `${name_of(n.kind)}\n${translate('tree_amount')}: ${amount(n.qty)}\n` +
        `${translate('per_unit')}: ${unit != null ? '$' + round2(unit) : '—'}`;
      const ico = document.createElement('div');
      ico.className = 'ico';
      const im = document.createElement('img');
      const src = image_of(n.kind);
      if (src) im.src = base + src;
      im.alt = '';
      im.onerror = () => { im.style.visibility = 'hidden'; };
      ico.appendChild(im);
      if (show_amount) {
        const a = document.createElement('span');
        a.className = 'amt';
        a.textContent = '×' + amount(n.qty);
        ico.appendChild(a);
      }
      const box = document.createElement('div');
      box.className = 'tbox';
      box.innerHTML = `<div class="tp">${money(n.cost)}</div><div class="tq">${pct(n.cost, of)}</div>`;
      c.append(ico, box);
      return c;
    };

    // Node: its card and, below, its components side by side. Clicking the icon folds the branch.
    // Big trees start with the branches below the second level folded.
    const count = (n) => 1 + n.children.reduce((s, k) => s + count(k), 0);
    const fold_from = count(root_node) > TREE_FOLD_NODES ? 2 : Infinity;
    // Sum of a node's components: the 100% its components are divided into (null if a price is missing).
    const children_sum = (n) => n.children.every(k => k.cost != null) ? n.children.reduce((s, k) => s + k.cost, 0) : null;
    // `of` = the parent's 100%; the product itself is 100% of its own components.
    const node_el = (n, is_root = false, depth = 0, of = total) => {
      const el = document.createElement('div');
      el.className = 'tnode';
      const c = card(n, of, !is_root);
      el.appendChild(c);
      if (n.children.length) {
        const kids = document.createElement('div');
        kids.className = 'tkids';
        const kids_of = children_sum(n);
        n.children.forEach(k => kids.appendChild(node_el(k, false, depth + 1, kids_of)));
        el.appendChild(kids);
        if (!is_root) {
          c.classList.add('has_kids');
          if (depth >= fold_from) { kids.hidden = true; c.classList.add('folded'); }
          c.querySelector('.ico').onclick = () => { kids.hidden = !kids.hidden; c.classList.toggle('folded', kids.hidden); };
        }
      }
      return el;
    };

    // Every resource used anywhere in the tree (components and raw resources), added up by kind.
    // Their prices are not summed: a component's price already includes its own inputs.
    const used = new Map();
    const collect = (n) => { used.set(n.kind, (used.get(n.kind) || 0) + n.qty); n.children.forEach(collect); };
    root_node.children.forEach(collect);
    const used_nodes = [...used.entries()].map(([k, q]) => { const c = unit_cost(k); return { kind: k, qty: q, cost: c == null ? null : c * q, children: [] }; })
      .sort((a, b) => (b.cost ?? -1) - (a.cost ?? -1));

    $tree_dialog.innerHTML = `
      <div class="tree_head">
        <img alt=""><span class="t"></span>
        <label title="${translate('tree_units_title')}">${translate('tree_units')} <input type="number" class="tree_units" min="1" step="1" value="${tree_units}"></label>
        <button class="close" title="${translate('close')}">✕</button>
      </div>
      <div class="tree_body"><div class="tree_wrap"></div></div>`;
    const head_img = $tree_dialog.querySelector('.tree_head img');
    if (image_of(tree_kind)) head_img.src = base + image_of(tree_kind);
    head_img.onerror = () => { head_img.style.visibility = 'hidden'; };
    $tree_dialog.querySelector('.tree_head .t').textContent = `${name_of(tree_kind)} · ${translate('tree_title')}`;

    const wrap = $tree_dialog.querySelector('.tree_wrap');
    if (!root_node.children.length) {
      wrap.innerHTML = `<div class="empty_small">${translate('no_inputs')}</div>`;
    } else {
      wrap.appendChild(node_el(root_node, true));
      const sub = document.createElement('div');
      sub.className = 'tree_sub';
      sub.textContent = `${translate('tree_resources')} (${used_nodes.length})`;
      const list = document.createElement('div');
      list.className = 'traw';
      used_nodes.forEach(n => list.appendChild(card(n, total)));
      wrap.append(sub, list);
    }

    $tree_dialog.querySelector('.close').onclick = close_tree;
    const units_input = $tree_dialog.querySelector('.tree_units');
    units_input.addEventListener('keydown', e => e.stopPropagation());
    units_input.addEventListener('change', () => {
      const v = parseFloat(units_input.value);
      tree_units = Number.isFinite(v) && v > 0 ? v : 1;
      render_tree();
    });
  }
  $tree_backdrop.addEventListener('click', (e) => { if (e.target === $tree_backdrop) close_tree(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$tree_backdrop.hidden) close_tree(); });

  let was_active = null;
  function render_power() {
    $power.textContent = state.enabled ? 'ON' : 'OFF';
    $power.classList.toggle('off', !state.enabled);
    $panel.classList.toggle('disabled_ui', !state.enabled);
    window.__simco_helper_on = is_active();             // read by content.js
    window.dispatchEvent(new CustomEvent('simco_helper_power', { detail: is_active() ? 'on' : 'off' })); // read by hook.js
  }

  // Call after changing enabled / open / calc.open.
  function update_activity() {
    render_power();
    const now = is_active();
    if (now === was_active) return;
    const first = was_active === null;
    was_active = now;
    if (first) return;
    // When reactivated we request nothing: we only listen to what the game asks for.
    render_list();
    console.log('[SimCo Helper]', now ? 'Active' : 'Inactive (off or panels hidden)');
  }

  $power.onclick = () => {
    state.enabled = !state.enabled;
    save_state();
    update_activity();
  };

  function apply_language() {
    SIMCO_LANG = state.language;
    window.__simco_helper_lang = state.language;       // read by content.js
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = translate(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n_title]').forEach(el => { el.title = translate(el.dataset.i18n_title); });
    $lang.textContent = state.language.toUpperCase();
    root.querySelector('.realm_name').textContent = translate('realm_' + state.realm);
    const badge = document.getElementById('simco_helper_badge');
    if (badge) badge.textContent = translate('badge');
  }

  $lang.onclick = () => {
    state.language = state.language === 'es' ? 'en' : 'es';
    save_state();
    const info_open = !$dialog.hidden;
    render_all();
    if (info_open) open_info();
  };

  // ---------- CALC (left panel) ----------
  // Per building: chosen product × units/h × hours = produced, and the inputs it needs.
  // Total: inputs needed − warehouse stock = what to buy (own production is future output and is not subtracted).
  const $calc = root.querySelector('.calc');
  const $calc_hours = root.querySelector('.calc_hours_input');
  const $calc_rows = root.querySelector('.calc_rows');
  const $calc_total = root.querySelector('.calc_total');
  const $calc_mine = root.querySelector('.calc_mine');
  const $calc_title = root.querySelector('.calc_title');
  const $calc_view_toggle = root.querySelector('.calc_view_toggle');
  const $chain_toggle = root.querySelector('.chain_toggle');
  const $chain_rows = root.querySelector('.chain_rows');
  const $chain_prices = root.querySelector('.chain_prices');

  // Quality a store row sells at: the one typed on the row (1 to 12), or the general quality (empty or 0).
  const calc_row_quality = (row) => {
    const q = parseInt(row.quality, 10);
    return q > 0 ? Math.min(q, MAX_QUALITY) : (state.bonus.quality || 0);
  };

  // Store rows produce nothing: they sell the chosen product, so the units sold count as a need.
  function calc_row_result(row) {
    const hours = Math.max(0, Number(state.calc.hours) || 0);
    const level = Math.max(1, row.level || 1);
    const building = calc_type_of(row.type);
    const wages = (building && building.wage || 0) * level * hours;
    const admin = wages * (state.bonus.admin || 0) / 100; // administration overhead
    const labor = wages + admin;
    const store = calc_store_of(row.type);
    if (store) {
      if (row.kind == null) return null;
      const sales = store_sales_level_1(row.kind, calc_row_quality(row));
      if (!sales) return { is_store: true, no_data: true, produced: 0, uh: 0, inputs: [], labor };
      const sold = sales.uh * level * hours;
      const revenue = sold * sales.price;
      return { is_store: true, produced: 0, sold, uh: sales.uh * level, price: sales.price, revenue, wages, admin, labor,
               net: revenue - labor, inputs: [{ kind: row.kind, amount: sold }] };
    }
    const uh = row.kind != null ? production_units_per_hour(row.kind, true) : null;
    if (!uh) return null;
    const produced = uh * level * hours;
    const inputs = Object.entries(SIMCO_RECIPES[row.kind].inputs).map(([k, q]) => ({ kind: Number(k), amount: q * produced }));
    return { produced, uh: uh * level, inputs, wages, admin, labor };
  }

  // Store row: sales, wages, admin, the items needed to make the units sold (recipe inputs × units sold, at their
  // price: Exchange by default, or the one typed in CHAIN) and what is left after each step.
  function store_breakdown(base, row, r) {
    const money = (v) => (v < 0 ? '−$' : '$') + fmt(Math.round(Math.abs(v)));
    const line = (label, value, css = '', bold = false) =>
      `<div class="calc_line ${bold ? 'bold' : ''}"><span>${label}</span><span class="${css}">${money(value)}</span></div>`;
    const recipe_inputs = Object.entries((SIMCO_RECIPES[row.kind] || {}).inputs || {});
    let inputs_cost = 0, missing_price = false;
    const input_lines = recipe_inputs.map(([k, q]) => {
      const kind = Number(k);
      const amount = q * r.sold;
      const price = chain_price_of(kind);
      if (price != null) inputs_cost += amount * price; else missing_price = true;
      const i = image_of(kind);
      return `<div class="calc_line">${i ? `<img src="${base + i}">` : ''}<span class="n">${name_of(kind)} · ${round2(amount)} × ` +
        `${price != null ? '$' + round2(price) : 'no_data'}</span><span class="down">${price != null ? money(-amount * price) : ''}</span></div>`;
    }).join('');
    let html = line(`${translate('calc_store_sales_total')} ($${round2(r.price)}/u)`, r.revenue, 'up', true) +
      line(translate('calc_total_wages'), -r.wages, 'down') +
      line(translate('calc_total_admin'), -r.admin, 'down') +
      line(translate('calc_store_net'), r.net, r.net >= 0 ? 'up' : 'down', true) +
      `<div class="calc_res">${translate('calc_input_prices')}:</div>` +
      (input_lines || `<div class="calc_line">${translate('no_inputs')}</div>`);
    if (!missing_price) {
      const left = r.net - inputs_cost;
      html += line(translate('calc_store_net_inputs'), left, left >= 0 ? 'up' : 'down', true);
      // Production cost of the units sold: wages and admin of the factory that makes them (per unit × units sold).
      const recipe = SIMCO_RECIPES[row.kind];
      const factory = recipe && SIMCO_FACTORIES.find(f => f.id === recipe.building);
      const uh = production_units_per_hour(row.kind, true);
      if (factory && uh && r.sold > 0) {
        // Inputs are already subtracted in the line above: production cost = factory wages + admin only.
        const cost_u = factory.wage * admin_mult() / uh;
        const production_cost = cost_u * r.sold;
        const final = left - production_cost;
        html += `<div class="calc_line" title="${translate('calc_production_cost_title')}">` +
          `<span class="n">${translate('calc_production_cost')} · ${round2(r.sold)} × $${round2(cost_u)}</span>` +
          `<span class="down">${money(-production_cost)}</span></div>` +
          line(translate('calc_store_net_production'), final, final >= 0 ? 'up' : 'down', true);
      }
    }
    return html;
  }

  function item_html(base, kind, amount, css_class = '') {
    const i = image_of(kind);
    return `<div class="calc_item">${i ? `<img src="${base + i}">` : ''}<span class="n">${name_of(kind)}</span>` +
      `<span class="q ${css_class}">${round2(amount)}</span></div>`;
  }

  // One building row (CALC and CHAIN share it): building, level, product to make/sell and its result.
  function calc_row_el(row, rows, base) {
    const factory = factory_of(row.type);
    const store = calc_store_of(row.type);
    const d = document.createElement('div');
    d.className = 'calc_row';
    const option = (x) => `<option value="${x.id}" ${String(x.id) === String(row.type) ? 'selected' : ''}>${x.icon} ${x.name}</option>`;
    const options = `<optgroup label="${translate('calc_group_factories')}">${SIMCO_FACTORIES.map(option).join('')}</optgroup>` +
      `<optgroup label="${translate('calc_group_stores')}">${SIMCO_STORES.filter(x => x.id !== 'r').map(option).join('')}</optgroup>`;
    const kinds = factory ? factory.kinds.filter(k => SIMCO_RECIPES[k] && SIMCO_RECIPES[k].base_units_per_hour)
                : store ? store.kinds : [];
    const prods = kinds.map(k => {
      const i = image_of(k);
      return `<button class="calc_prod ${k === row.kind ? 'sel' : ''}" data-kind="${k}" title="${name_of(k)}">${i ? `<img src="${base + i}">` : `<span class="no_img">${k}</span>`}</button>`;
    }).join('');
    const r = calc_row_result(row);
    let res = `<div class="calc_res">${translate(store ? 'calc_pick_store' : 'calc_pick')}</div>`;
    if (r && r.is_store) {
      res = r.no_data ? `<div class="calc_res">${name_of(row.kind)}: ${translate('calc_no_sales_data')}</div>`
        : `<div class="calc_res">${name_of(row.kind)}: ${translate('calc_sells')} <b>${round2(r.sold)}</b> (${round2(r.uh)} u/h)</div>` +
          store_breakdown(base, row, r);
    } else if (r) {
      res = `<div class="calc_res">${name_of(row.kind)}: <b>${round2(r.produced)}</b> (${round2(r.uh)} u/h)</div>`;
      res += r.inputs.length ? `<div class="calc_res">${translate('calc_needs')}:</div>` + r.inputs.map(x => item_html(base, x.kind, x.amount)).join('')
                             : `<div class="calc_res">${translate('no_inputs')}</div>`;
      const money = (v) => '−$' + fmt(Math.round(v));
      res += `<div class="calc_line"><span>${translate('calc_total_wages')}</span><span class="down">${money(r.wages)}</span></div>` +
        `<div class="calc_line"><span>${translate('calc_total_admin')}</span><span class="down">${money(r.admin)}</span></div>`;
    }
    d.innerHTML = `<div class="head"><select class="type">${options}</select>` +
      (store ? `<span class="row_star">★</span><input type="number" min="0" max="${MAX_QUALITY}" step="1" class="quality ${row.quality > 0 ? 'edited' : ''}" ` +
        `value="${calc_row_quality(row)}" title="${translate('row_quality_title')}">` : '') +
      `<span>Lv</span><input type="number" min="1" step="1" class="level" value="${row.level || 1}">` +
      `<button class="remove" title="${translate('remove')}">✕</button></div>` +
      `<div class="calc_prods">${prods}</div>${res}`;
    d.querySelector('.type').onchange = (e) => { row.type = e.target.value; row.kind = null; save_state(); render_calc(); };
    const level_input = d.querySelector('.level');
    level_input.addEventListener('keydown', e => e.stopPropagation());
    level_input.addEventListener('change', () => { row.level = Math.max(1, parseInt(level_input.value, 10) || 1); save_state(); level_input.blur(); render_calc(); });
    const quality_input = d.querySelector('.quality');
    if (quality_input) {
      quality_input.addEventListener('keydown', e => e.stopPropagation());
      quality_input.addEventListener('change', () => {
        const q = Math.min(Math.max(parseInt(quality_input.value, 10) || 0, 0), MAX_QUALITY);
        // 0, empty or the general quality: follow SETTINGS.
        if (q > 0 && q !== (state.bonus.quality || 0)) row.quality = q; else delete row.quality;
        save_state(); quality_input.blur(); render_calc();
      });
    }
    d.querySelector('.remove').onclick = () => { rows.splice(rows.indexOf(row), 1); save_state(); render_calc(); };
    // Clicking the selected product again unselects it (the row then produces/sells nothing).
    d.querySelectorAll('.calc_prod').forEach(b => { b.onclick = () => { const k = Number(b.dataset.kind); row.kind = row.kind === k ? null : k; save_state(); render_calc(); }; });
    return d;
  }

  function render_calc() {
    $calc.classList.toggle('closed', !state.calc.open);
    $calc.classList.toggle('view_chain', state.calc.view === 'chain');
    $calc_view_toggle.classList.toggle('on', state.calc.view !== 'chain');
    $chain_toggle.classList.toggle('on', state.calc.view === 'chain');
    if (!state.calc.open) return;
    // Do not redraw while typing (focus would be lost)
    if (root.activeElement && $calc.contains(root.activeElement) && root.activeElement.tagName === 'INPUT') return;
    $calc_title.textContent = state.calc.view === 'chain' ? translate('chain_short') : 'CALC';
    $calc_hours.value = state.calc.hours;
    if (state.calc.view === 'chain') { render_chain(); return; }
    $calc_mine.disabled = !my_buildings.some(b => calc_type_of(b.kind));
    const base = image_base();

    $calc_rows.innerHTML = '';
    if (!state.calc.rows.length) $calc_rows.innerHTML = `<div class="empty_small">${translate('calc_empty')}</div>`;
    for (const row of state.calc.rows) $calc_rows.appendChild(calc_row_el(row, state.calc.rows, base));

    // Totals
    const produced = new Map(), needed = new Map();
    for (const row of state.calc.rows) {
      const r = calc_row_result(row);
      if (!r) continue;
      if (!r.is_store) produced.set(row.kind, (produced.get(row.kind) || 0) + r.produced);
      for (const x of r.inputs) needed.set(x.kind, (needed.get(x.kind) || 0) + x.amount);
    }
    if (!produced.size && !needed.size) { $calc_total.innerHTML = ''; return; }
    let html = '';
    if (produced.size) {
      html += `<div class="sub">${translate('calc_total_produced')}</div>`;
      html += [...produced.entries()].map(([k, c]) => item_html(base, k, c, 'ok')).join('');
    }
    let total_cost = 0, missing_price = false;
    if (needed.size) {
      html += `<div class="calc_item calc_cols"><span class="img_slot"></span><span class="n">${translate('calc_col_name')}</span>` +
        `<span class="q" title="${translate('calc_col_need_title')}">${translate('calc_col_need')}</span>` +
        `<span class="q" title="${translate('calc_col_stock_title')}">${translate('calc_col_stock')}</span>` +
        `<span class="q" title="${translate('calc_col_buy_title')}">${translate('calc_col_buy')}</span>` +
        `<span class="c" title="${translate('calc_col_cost_title')}">${translate('calc_col_cost')}</span></div>`;
      html += [...needed.entries()].map(([k, c]) => {
        // need = total inputs of all buildings; own production is future output, so only warehouse stock covers it
        const need = c;
        const in_stock = warehouse.get(k) || 0;             // everything in the warehouse
        const to_buy = Math.max(0, need - in_stock);        // what is missing to cover the need
        const t = ticker.get(k);
        if (to_buy > 0) { if (t) total_cost += to_buy * t.price; else missing_price = true; }
        const i = image_of(k);
        return `<div class="calc_item" title="${translate('calc_row_title')}">${i ? `<img src="${base + i}">` : ''}<span class="n">${name_of(k)}</span>` +
          `<span class="q">${round2(need)}</span>` +
          (warehouse.size ? `<span class="q ok">${in_stock > 0 ? '+' + round2(in_stock) : ''}</span>`
                          : `<span class="q na">N/A</span>`) +
          `<span class="q missing">${to_buy > 0 ? '−' + round2(to_buy) : ''}</span>` +
          `<span class="c">${to_buy > 0 && t ? '$' + fmt(Math.round(to_buy * t.price)) : ''}</span></div>`;
      }).join('');
      if (!warehouse.size) html += `<div class="empty_small">${translate('warehouse_empty')}</div>`;
      html += `<div class="sum"><span>${translate('calc_buy_cost')}</span><span>$${fmt(Math.round(total_cost))}${missing_price ? ' *' : ''}</span></div>`;
    }
    $calc_total.innerHTML = html;
  }

  // Best 3 market offers to buy and resell in a store: ranked by retail $/h with the offer's price as cost
  // and its quality. Offers beaten by a cheaper one of the same or higher quality are skipped.
  function best_retail_offers(kind, n = 3) {
    const offers = market_offers.get(kind) || [];
    const useful = offers.filter(a => !offers.some(b => b.price <= a.price && b.quality >= a.quality
      && (b.price < a.price || b.quality > a.quality)));
    const seen = new Set();
    return useful
      .filter(o => { const key = o.price + '|' + o.quality; if (seen.has(key)) return false; seen.add(key); return true; })
      .map(o => ({ o, g: calc_store(kind, { cost: o.price, quality: Math.min(o.quality, MAX_QUALITY), no_optimal: true }) }))
      .filter(x => x.g && Number.isFinite(x.g.hour))
      .sort((a, b) => b.g.hour - a.g.hour)
      .slice(0, n);
  }

  // Retail row: best 3 market offers of the product (only once the game loaded its market page).
  // Clicking one fills the row's buying price and quality with it.
  function best_offers_list(kind) {
    const best = best_retail_offers(kind);
    if (!best.length) return null;
    const box = document.createElement('div');
    box.className = 'best_offers';
    best.forEach(({ o, g }, idx) => {
      const b = document.createElement('button');
      b.className = 'best_offer';
      b.title = translate('best_offer_title', { price: round2(g.price), uh: round2(g.uh), rlw: round2(g.rlw), qty: fmt(o.quantity) });
      b.innerHTML = `<span>${idx + 1}.</span><span class="star">★${o.quality}</span><span>$${round2(o.price)}</span><span class="hour">$${fmt(Math.round(g.hour))}/h</span>`;
      b.onclick = (e) => {
        e.stopPropagation();
        state.personal_price[kind] = o.price;
        if (o.quality > 0) state.retail_quality[kind] = Math.min(o.quality, MAX_QUALITY);
        else delete state.retail_quality[kind];
        save_state();
        if (state.tab === 'store') render_buildings();
        render_list();
      };
      box.appendChild(b);
    });
    return box;
  }

  // CHAIN: its own building rows, in order. What a building produces goes to the next ones: their inputs are taken
  // from it first and only the rest is bought. Above the rows: what has to be bought, with its price (Exchange price
  // by default, editable; an empty box goes back to it). After the last row: what is left over and its sale.
  const chain_price_of = (kind) => {
    const p = Number(state.chain.prices[kind]);
    return p > 0 ? p : (ticker.get(kind)?.price ?? null);
  };

  // Price box of CHAIN (to buy and left over): number box with its arrows, step 0.1 (the keyboard arrows too);
  // any price with 2 decimals can be typed. Empty or 0 = back to the Exchange price.
  const parse_price = (text) => {
    const v = parseFloat(String(text).trim().replace(',', '.'));
    return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
  };
  function chain_price_input(kind) {
    const market = ticker.get(kind)?.price;
    const market_2 = market != null ? Math.round(market * 100) / 100 : null;
    const price = chain_price_of(kind);
    const input = document.createElement('input');
    input.type = 'number'; input.min = '0'; input.step = '0.1';
    input.className = 'chain_price' + (Number(state.chain.prices[kind]) > 0 ? ' edited' : '');
    input.dataset.kind = String(kind);
    input.value = price != null ? String(Math.round(price * 100) / 100) : '';
    input.title = translate('chain_price_title', { price: market != null ? '$' + market : 'no_data' });
    // Keys stay in the box (the game has keyboard shortcuts).
    for (const type of ['keydown', 'keypress', 'keyup']) input.addEventListener(type, e => e.stopPropagation());
    input.addEventListener('change', () => {
      const v = parse_price(input.value);
      if (v > 0 && v !== market_2) state.chain.prices[kind] = v; else delete state.chain.prices[kind];
      save_state(); input.blur(); render_calc();
      // The panel was rebuilt: put the focus back on the same box so the arrows keep working.
      const again = $calc.querySelector(`.chain_price[data-kind="${kind}"]`);
      if (again) again.focus();
    });
    return input;
  }

  // Walks the rows in order: each one first takes its inputs from what the earlier ones produced, the rest is
  // bought; then its own production is added for the next ones. Returns { to_buy, remaining } (kind -> amount).
  function chain_flow() {
    const pool = new Map(), to_buy = new Map();
    for (const row of state.chain.rows) {
      const r = calc_row_result(row);
      if (!r) continue;
      for (const x of r.inputs) {
        const take = Math.min(pool.get(x.kind) || 0, x.amount);
        if (take > 0) pool.set(x.kind, pool.get(x.kind) - take);
        if (x.amount - take > 1e-9) to_buy.set(x.kind, (to_buy.get(x.kind) || 0) + x.amount - take);
      }
      if (!r.is_store && r.produced) pool.set(row.kind, (pool.get(row.kind) || 0) + r.produced);
    }
    const remaining = new Map([...pool].filter(([, amount]) => amount > 1e-6));
    return { to_buy, remaining };
  }

  // After the last row: what is left over is sold on the Exchange, also when the last building is a store
  // (whatever the store does not sell). Sell price = Exchange price by default, editable:
  // earned = amount × (price × (1 − fee) − transport).
  // Then the summary: Exchange sales + store (retail) sales = sales total, minus the inputs bought.
  function render_chain_remaining(base, remaining, inputs_cost, missing_price) {
    if (!state.chain.rows.length) return;
    let retail_sales = 0, has_retail = false, no_retail_data = false, labor = 0, any_row = false;
    for (const row of state.chain.rows) {
      const r = calc_row_result(row);
      if (!r) continue;
      any_row = true;
      labor += r.labor;                                  // wages + admin of every building
      if (!r.is_store) continue;
      if (r.no_data) { no_retail_data = true; continue; }
      has_retail = true;
      retail_sales += r.revenue;
    }
    if (!any_row) return;
    const box = document.createElement('div');
    box.className = 'chain_sale';
    let exchange_sales = 0, no_price = false;
    if (remaining.size) {
      box.insertAdjacentHTML('beforeend', `<div class="sub">${translate('chain_sale')}</div>` +
        `<div class="calc_item calc_cols"><span class="img_slot"></span><span class="n">${translate('chain_col_item')}</span>` +
        `<span class="q">${translate('chain_col_amount')}</span>` +
        `<span class="q" style="width:72px">${translate('chain_col_sell_price')}</span>` +
        `<span class="c">${translate('chain_col_earned')}</span></div>`);
      for (const [kind, amount] of remaining) {
        const price = chain_price_of(kind);
        const transport_u = transport_cost(kind);
        const value = price != null ? amount * (price * (1 - fee_rate()) - transport_u) : null;
        if (value != null) exchange_sales += value; else no_price = true;
        const i = image_of(kind);
        const d = document.createElement('div');
        d.className = 'calc_item';
        d.title = translate('chain_sale_title', { fee: round2(fee_rate() * 100), transport: round2(transport_u) });
        d.innerHTML = `${i ? `<img src="${base + i}">` : '<span class="img_slot"></span>'}<span class="n">${name_of(kind)}</span>` +
          `<span class="q ok">${round2(amount)}</span>`;
        d.appendChild(chain_price_input(kind));
        d.insertAdjacentHTML('beforeend', `<span class="c">${value != null ? '$' + fmt(Math.round(value)) : ''}</span>`);
        box.appendChild(d);
      }
    }
    const star = (flag) => flag ? ' *' : '';
    const line = (key, value, css = '', flag = false) =>
      `<div class="sum"><span>${translate(key)}</span><span class="${css}">$${fmt(Math.round(value))}${star(flag)}</span></div>`;
    const sales_total = exchange_sales + retail_sales;
    const result = sales_total - inputs_cost - labor;
    box.insertAdjacentHTML('beforeend', `<div class="sub summary">${translate('chain_summary')}</div>` +
      (remaining.size ? line('chain_exchange_sales', exchange_sales, '', no_price) : '') +
      (has_retail || no_retail_data ? line('chain_retail_sales', retail_sales, '', no_retail_data) : '') +
      line('chain_sales_total', sales_total, 'up', no_price || no_retail_data) +
      line('chain_total_cost', -inputs_cost, 'down', missing_price) +
      line('chain_labor', -labor, 'down') +
      line('chain_result', result, result >= 0 ? 'up' : 'down', missing_price || no_price || no_retail_data));
    $chain_rows.appendChild(box);  // right after the last building row
  }

  function render_chain() {
    const base = image_base();
    $chain_rows.innerHTML = '';
    if (!state.chain.rows.length) $chain_rows.innerHTML = `<div class="empty_small">${translate('chain_empty')}</div>`;
    for (const row of state.chain.rows) $chain_rows.appendChild(calc_row_el(row, state.chain.rows, base));

    const { to_buy, remaining } = chain_flow();
    $chain_prices.innerHTML = '';
    let total = 0, missing_price = false;
    if (!to_buy.size) {
      $chain_prices.innerHTML = `<div class="empty_small">${translate('chain_prices_empty')}</div>`;
    } else {
      $chain_prices.insertAdjacentHTML('beforeend', `<div class="sub">${translate('chain_prices')}</div>` +
        `<div class="calc_item calc_cols"><span class="img_slot"></span><span class="n">${translate('calc_col_name')}</span>` +
        `<span class="q" title="${translate('chain_col_buy_title')}">${translate('calc_col_buy')}</span>` +
        `<span class="q" style="width:72px">${translate('chain_col_price')}</span>` +
        `<span class="c">${translate('calc_col_cost')}</span></div>`);
      for (const [k, amount] of to_buy) {
        const price = chain_price_of(k);
        if (price != null) total += amount * price; else missing_price = true;
        const i = image_of(k);
        const d = document.createElement('div');
        d.className = 'calc_item';
        d.innerHTML = `${i ? `<img src="${base + i}">` : '<span class="img_slot"></span>'}<span class="n">${name_of(k)}</span>` +
          `<span class="q">${round2(amount)}</span>`;
        d.appendChild(chain_price_input(k));
        d.insertAdjacentHTML('beforeend', `<span class="c">${price != null ? '$' + fmt(Math.round(amount * price)) : ''}</span>`);
        $chain_prices.appendChild(d);
      }
      $chain_prices.insertAdjacentHTML('beforeend',
        `<div class="sum"><span>${translate('chain_total_cost')}</span><span>$${fmt(Math.round(total))}${missing_price ? ' *' : ''}</span></div>`);
    }
    render_chain_remaining(base, remaining, total, missing_price);
  }

  // Each vertical button opens its view; clicking the one already open closes the panel.
  function toggle_view(view) {
    state.calc.open = !(state.calc.open && state.calc.view === view);
    state.calc.view = view;
    save_state(); render_calc(); update_activity();
  }
  $calc_view_toggle.onclick = () => toggle_view('calc');
  $chain_toggle.onclick = () => toggle_view('chain');
  root.querySelector('.chain_add').onclick = () => {
    state.chain.rows.push({ type: SIMCO_FACTORIES[0].id, level: 1, kind: null });
    save_state(); render_calc();
  };
  $calc_hours.addEventListener('keydown', e => e.stopPropagation());
  $calc_hours.addEventListener('change', () => {
    state.calc.hours = Math.max(0, Number($calc_hours.value) || 0);
    save_state(); $calc_hours.blur(); render_calc();
  });
  root.querySelector('.calc_add').onclick = () => {
    state.calc.rows.push({ type: SIMCO_FACTORIES[0].id, level: 1, kind: null });
    save_state(); render_calc();
  };
  $calc_mine.onclick = () => {
    const mine = my_buildings.filter(b => calc_type_of(b.kind));
    if (!mine.length) return;
    state.calc.rows = mine.map(b => ({ type: b.kind, level: b.level, kind: null }));
    save_state(); render_calc();
  };

  // ---------- purchases (floating window) ----------
  // Average buying price per product. Only the average is kept: new = (old + current) / 2.
  // It has its own storage key, { realm: { kind: average } }, always re-read before writing
  // so two tabs of the game do not overwrite each other's purchases.
  const $purchases = root.querySelector('.purchases');
  const $purchases_head = root.querySelector('.purchases_head');
  const $purchases_list = root.querySelector('.purchases_list');
  const $purchases_toggle = root.querySelector('.purchases_toggle');
  const as_object = (v) => (v && typeof v === 'object' ? v : {});
  let purchases = {};
  let purchases_queue = Promise.resolve();  // one write at a time

  // Reads the saved averages of a realm, lets `change` edit them and saves them again.
  function update_purchases(realm, change) {
    purchases_queue = purchases_queue.then(async () => {
      const all = as_object((await chrome.storage.local.get('simco_purchases')).simco_purchases);
      all[realm] = as_object(all[realm]);
      change(all[realm]);
      await chrome.storage.local.set({ simco_purchases: all });
      purchases = all;
      render_purchases();
    }).catch(err => console.warn('[SimCo Helper] Could not save the purchases:', err));
  }

  // Exchange purchase (POST /api/v2/market-order/take/, sent by the game when the player buys).
  // One purchase can take several offers: its current price is the average weighted by quantity.
  function load_purchase(data) {
    if (!data || !Array.isArray(data.trades)) return;
    const bought = new Map();
    for (const t of data.trades) {
      if (!t || typeof t.kind !== 'number' || !(t.quantity > 0) || !(t.price > 0)) continue;
      const b = bought.get(t.kind) || { quantity: 0, cost: 0 };
      b.quantity += t.quantity;
      b.cost += t.quantity * t.price;
      bought.set(t.kind, b);
    }
    if (!bought.size) return;
    // The URL has no realm: the buyer's company tells it.
    const company = state.companies[data.trades[0].buyer];
    const realm = company ? company.realm : state.realm;
    update_purchases(realm, (averages) => {
      for (const [kind, b] of bought) {
        const current = b.cost / b.quantity;
        averages[kind] = averages[kind] > 0 ? (averages[kind] + current) / 2 : current;
      }
    });
  }

  // In the center of the screen until the player drags it; always kept inside the screen.
  function place_purchases() {
    const x = state.purchases.x ?? (innerWidth - $purchases.offsetWidth) / 2;
    const y = state.purchases.y ?? (innerHeight - $purchases.offsetHeight) / 2;
    $purchases.style.left = Math.max(0, Math.min(x, innerWidth - $purchases.offsetWidth)) + 'px';
    $purchases.style.top = Math.max(0, Math.min(y, innerHeight - $purchases_head.offsetHeight)) + 'px';
  }
  window.addEventListener('resize', () => { if (state.purchases.open) place_purchases(); });

  function render_purchases() {
    if (!state_loaded) return;  // wait for the saved position
    $purchases.hidden = !state.purchases.open;
    $purchases_toggle.classList.toggle('on', state.purchases.open);
    if (!state.purchases.open) return;
    const rows = Object.entries(as_object(purchases[state.realm]))
      .map(([kind, average]) => ({ kind, average, img: image_of(Number(kind)), name: name_of(Number(kind)) }))
      .sort((a, b) => a.name.localeCompare(b.name));
    $purchases_list.innerHTML = rows.length ? '' : `<div class="empty_small">${translate('purchases_empty')}</div>`;
    const base = image_base();
    for (const r of rows) {
      const d = document.createElement('div');
      d.className = 'purchase_item';
      d.title = `${r.name}: $${fmt(r.average)}`;
      // The name is shown only when there is no icon; otherwise it is in the tooltip.
      const icon = document.createElement(r.img ? 'img' : 'span');
      if (r.img) icon.src = base + r.img; else { icon.className = 'n'; icon.textContent = r.name; }
      const p = document.createElement('span'); p.className = 'p';
      p.textContent = '$' + (r.average >= 1000 ? fmt(r.average) : round2(r.average));
      const remove = document.createElement('button');
      remove.className = 'purchase_remove';
      remove.title = translate('purchases_remove', { name: r.name });
      remove.textContent = '✕';
      const realm = state.realm;
      remove.onclick = () => update_purchases(realm, (averages) => { delete averages[r.kind]; });
      d.append(icon, p, remove);
      $purchases_list.appendChild(d);
    }
    place_purchases();  // after filling it: the center depends on its height
  }

  function toggle_purchases() {
    state.purchases.open = !state.purchases.open;
    save_state(); render_purchases(); update_activity();
  }
  $purchases_toggle.onclick = toggle_purchases;
  root.querySelector('.purchases_close').onclick = toggle_purchases;

  // Drag by the header.
  let drag = null;  // pointer position inside the window
  $purchases_head.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    drag = { x: e.clientX - $purchases.offsetLeft, y: e.clientY - $purchases.offsetTop };
    $purchases_head.setPointerCapture(e.pointerId);
  });
  $purchases_head.addEventListener('pointermove', (e) => {
    if (!drag) return;
    state.purchases.x = e.clientX - drag.x;
    state.purchases.y = e.clientY - drag.y;
    place_purchases();
  });
  $purchases_head.addEventListener('lostpointercapture', () => { drag = null; save_state(); });

  chrome.storage.local.get('simco_purchases').then(({ simco_purchases: saved }) => { purchases = as_object(saved); render_purchases(); });
  // Purchases saved by another tab.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.simco_purchases) return;
    purchases = as_object(changes.simco_purchases.newValue);
    render_purchases();
  });

  // ---------- Exchange page: offers at or below the average buying price, in green ----------
  // Only reads the rows the game already drew (no requests). The product is in the page URL
  // (/market/resource/{kind}/) and the price in each row: aria-label="market order, price $6.3, quantity 9590, ...".
  const OFFER_ROWS = '.container .col-sm-8 table tr[aria-label]';
  const GOOD_OFFER_CLASS = 'simco_helper_good_offer';
  const offer_style = document.createElement('style');
  offer_style.textContent = `.${GOOD_OFFER_CLASS} > * { background-color: rgba(76, 208, 125, .35) !important; }`;
  document.head.appendChild(offer_style);
  function mark_offers() {
    const page = location.pathname.match(/\/market\/resource\/(\d+)/);
    const average = page && is_active() ? as_object(purchases[state.realm])[page[1]] : null;
    for (const row of document.querySelectorAll(page ? OFFER_ROWS : '.' + GOOD_OFFER_CLASS)) {
      const label = (row.getAttribute('aria-label') || '').match(/\$\s*([\d.,]+)/);
      const price = label ? parseFloat(label[1].replace(/,/g, '')) : NaN;
      // Same price counts too; the margin covers rounding in the decimals.
      const good = average > 0 && price <= average + 1e-6;
      if (row.classList.contains(GOOD_OFFER_CLASS) !== good) row.classList.toggle(GOOD_OFFER_CLASS, good);
    }
  }
  // The game redraws the rows on its own: local check, like the URL one in content.js.
  setInterval(mark_offers, 500);

  function render_all() {
    render_calc();
    apply_language();
    update_activity();
    render_tabs();
    render_settings();
    render_buildings();
    render_list();
  }

  // ---------- events ----------
  $sec_toggles.forEach(b => {
    b.onclick = () => { state.sections[b.dataset.sec] = !state.sections[b.dataset.sec]; save_state(); render_settings(); };
  });
  // AI: the main prompt stays disabled until the first Generate, which fills it with the base prompt
  // (editable afterwards). Copy builds the text (prompt + data) and copies it to the clipboard.
  $ai_main.addEventListener('keydown', e => e.stopPropagation());
  // The text needs the warehouse and the Exchange prices: both arrive only when the player opens them in the game.
  function ai_data_ready() {
    const missing = [];
    if (!warehouse_loaded) missing.push('WAREHOUSE');
    if (!last_ticker) missing.push('EXCHANGE');
    else if (transport_price() == null) missing.push('EXCHANGE → Transport');
    $ai_warning.textContent = missing.length ? translate('ai_need_data', { missing: missing.join(' + ') }) : '';
    $ai_warning.hidden = !missing.length;
    return !missing.length;
  }
  function run_generate() {
    if (!ai_data_ready()) return false;
    if (!$ai_main.disabled) return true;
    if (!$ai_main.value.trim()) $ai_main.value = base_prompt();
    $ai_main.disabled = false;
    return true;
  }
  root.querySelector('.ai_generate').onclick = run_generate;
  root.querySelector('.ai_copy').onclick = async (e) => {
    if (!run_generate()) return;
    const text = generate_text();
    const btn = e.currentTarget;
    try { await navigator.clipboard.writeText(text); }
    catch {
      const tmp = document.createElement('textarea');
      tmp.value = text;
      root.appendChild(tmp);
      tmp.select();
      document.execCommand('copy');
      tmp.remove();
    }
    btn.textContent = translate('copied');
    setTimeout(() => { btn.textContent = translate('copy'); }, 1200);
  };
  $info.onclick = (e) => { e.stopPropagation(); $dialog.hidden ? open_info() : close_dialog(); };
  $transport.addEventListener('change', () => {
    state.bonus.transport = Number($transport.value);
    save_state();
    render_list();
  });
  $transport.addEventListener('keydown', e => e.stopPropagation());
  $inputs.forEach(inp => {
    inp.addEventListener('change', () => {
      const v = parseFloat(inp.value);
      state.bonus[inp.dataset.key] = Number.isFinite(v) ? v : (inp.dataset.key === 'fee_pct' ? SIMCO_BONUS_DEFAULT.fee_pct : 0);
      inp.value = state.bonus[inp.dataset.key];
      save_state();
      render_list();
    });
    // Keep keystrokes from reaching the game while typing
    inp.addEventListener('keydown', e => e.stopPropagation());
  });

  $toggle.onclick = () => {
    state.open = !state.open;
    $panel.classList.toggle('closed', !state.open);
    $toggle.textContent = state.open ? '»' : '«';
    save_state();
    update_activity();
  };

  // ---------- data (only what the game asks for) ----------
  let last_ticker = 0;     // when the last ticker from the game arrived
  let warehouse_loaded = false;  // true once the game sent the warehouse (it can be empty)
  let retail_loaded = 0;   // when the last retail info arrived

  // Warehouse (GET /api/v3/resources/{companyId}/, requested by the game): adds up amounts per product.
  function load_warehouse(list) {
    if (!Array.isArray(list)) return;
    warehouse.clear();
    warehouse_loaded = true;
    for (const r of list) {
      const k = r && (typeof r.kind === 'number' ? r.kind : r.kind && (r.kind.db_letter ?? r.kind.dbLetter ?? r.kind.kind));
      const amount = Number(r && (r.amount ?? r.quantity));
      if (typeof k !== 'number' || !(amount > 0)) continue;
      warehouse.set(k, (warehouse.get(k) || 0) + amount);
    }
    console.log(`[SimCo Helper] Warehouse loaded: ${warehouse.size} products`);
    render_calc();
    render_warehouse();
    if (!$ai_warning.hidden) ai_data_ready();
  }

  function load_ticker(list) {
    if (!Array.isArray(list)) return;
    for (const r of list) {
      ticker.set(r.kind, r);
      if (r.image) image_cache.set(r.kind, r.image);
    }
    last_ticker = Date.now();
    remember_transport();
    // Local copy of kind -> image (not a request) so icons show after a reload before the game sends the ticker again.
    chrome.storage.local.set({ simco_images: Object.fromEntries(image_cache) });
    console.log(`[SimCo Helper] Ticker loaded: ${list.length} products`);
    render_list();
    render_calc();
    if (!$ai_warning.hidden) ai_data_ready();
  }

  // Market offers of one product (GET /api/v3/market/{realm}/{kind}/, requested by the game when you open its market page).
  // The cheapest offer updates that product's price, like the ticker does.
  function load_market(url, list) {
    if (!Array.isArray(list)) return;
    const m = url.match(/\/market\/\d+\/(\d+)\/?(\?|$)/);
    if (!m) return;
    const kind = Number(m[1]);
    const offers = list.filter(o => o && o.kind === kind && typeof o.price === 'number')
      .map(o => ({ price: o.price, quality: Number(o.quality) || 0, quantity: Number(o.quantity) || 0 }));
    if (!offers.length) {
      // Nobody sells it: loaded with no offers, so the lists stop asking to load it.
      if (!list.length) { market_offers.set(kind, []); render_list(); }
      return;
    }
    market_offers.set(kind, offers);
    render_list();
    const price = Math.min(...offers.map(o => o.price));
    const old = ticker.get(kind);
    if (old && old.price === price) return;
    ticker.set(kind, { ...(old || { kind, image: image_cache.get(kind) }), price, is_up: old ? price > old.price : false });
    console.log(`[SimCo Helper] Market price ${name_of(kind)}: ${price}`);
    remember_transport();
    if (!$ai_warning.hidden) ai_data_ready();
    render_list();
    render_calc();
  }

  async function images_from_cache() {
    const { simco_images: c } = await chrome.storage.local.get('simco_images');
    if (!c) return;
    for (const [k, img] of Object.entries(c)) if (!image_cache.has(Number(k))) image_cache.set(Number(k), img);
    render_calc();
    render_purchases();
  }

  // Retail info changes once a day. We keep a local copy (not a request) to have it after a reload.
  function load_retail(list, save_cache = true) {
    if (!Array.isArray(list)) return;
    if (save_cache) {
      const data = list.map(x => ({ dbLetter: x.dbLetter, quality: x.quality, saturation: x.saturation, averagePrice: x.averagePrice }));
      const realm = state.realm;
      chrome.storage.local.get('simco_retail', ({ simco_retail: c }) => {
        const by_realm = c && typeof c === 'object' && !c.t ? c : {};  // old shape { t, data } is dropped
        by_realm[realm] = { t: Date.now(), data };
        chrome.storage.local.set({ simco_retail: by_realm });
      });
    }
    for (const r of list) if (r.quality === null) retail.set(r.dbLetter, { saturation: r.saturation, average_price: r.averagePrice });
    retail_loaded = Date.now();
    console.log(`[SimCo Helper] Retail info loaded: ${retail.size} products`);
    render_list();
  }

  // On startup (and on a realm change) we use that realm's last local copy (less than 24 h old)
  // until the game asks for it again. Stored as simco_retail = { realm: { t, data } }.
  async function retail_from_cache() {
    const realm = state.realm;
    const { simco_retail: c } = await chrome.storage.local.get('simco_retail');
    if (!c || typeof c !== 'object') return;
    const entry = c.t ? (realm === 0 ? c : null) : c[realm];  // old shape = Magnates
    if (entry && Date.now() - entry.t < 24 * 60 * 60 * 1000 && !retail_loaded && state.realm === realm) load_retail(entry.data, false);
  }

  function load_modifiers(data) {
    const list = data && data.resourceProductionModifiers;
    if (!Array.isArray(list)) return;
    const now = Date.now();
    production_mods.clear();
    for (const m of list) {
      if (Date.parse(m.since) <= now && Date.parse(m.until) >= now) production_mods.set(m.kind, m.speedModifier);
    }
    render_list();
  }

  // If any game response has "economyState", we use it (0, 1 or 2).
  function find_economy(data, depth = 0) {
    if (!data || typeof data !== 'object' || depth > 3) return;
    if (typeof data.economyState === 'number' && SIMCO_C.SALARY_MID[data.economyState] !== undefined) {
      if (state.economy !== data.economyState) {
        state.economy = data.economyState;
        console.log('[SimCo Helper] Economy state:', state.economy);
        save_state(); render_list();
      }
      return;
    }
    for (const v of Object.values(data)) if (v && typeof v === 'object' && !Array.isArray(v)) find_economy(v, depth + 1);
  }

  // Company cash: read from the responses the game asks for
  // (/companies/... or /players/me/...), from the `money` field.
  const finances = { cash: null, cash_url: '' };
  function find_finances(data, url, depth = 0) {
    if (!data || typeof data !== 'object' || depth > 4) return;
    if (Array.isArray(data)) return;
    if (typeof data.money === 'number' && /\/(companies|players)\//.test(url)) {
      if (finances.cash !== data.money) console.log('[SimCo Helper] Cash:', data.money, url);
      finances.cash = data.money; finances.cash_url = url;
    }
    for (const v of Object.values(data)) if (v && typeof v === 'object') find_finances(v, url, depth + 1);
  }

  // Company buildings: read from any game response with a list of objects
  // that are known buildings and whose `size`/`level` is a number.
  const BUILDING_TYPES = new Map([...SIMCO_STORES, ...SIMCO_FACTORIES].map(e => [String(e.id), e]));
  // /api/v2/companies/me/buildings/ sends `kind` as a number instead of our letter.
  // Numbers seen so far; any other one is matched by its image file or its name.
  const BUILDING_KIND_NUMBERS = new Map([[18, 'r'], [38, 'H'], [41, 'T'], [50, 'u']]);
  const building_slug = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  // Factories go last so they win over the stores with the same name (Hangar, Aerospace Factory...).
  const BUILDING_SLUGS = new Map([...SIMCO_STORES, ...SIMCO_FACTORIES].map(e => [building_slug(e.name), String(e.id)]));
  // Our building letter for an object sent by the game, or null.
  function building_type_id(o) {
    const k = o.kind ?? o.buildingKind;
    if (typeof k === 'string') return BUILDING_TYPES.has(k) ? k : null;
    // Products also have a numeric `kind`: only objects with a building image count.
    const image = typeof o.image === 'string' && o.image.match(/\/buildings\/(?:.*\/)?([^/]+?)(?:_tier\d+.*)?(?:\.\w+)?$/);
    if (typeof k !== 'number' || !image) return null;
    return BUILDING_KIND_NUMBERS.get(k) ?? BUILDING_SLUGS.get(building_slug(image[1]))
      ?? BUILDING_SLUGS.get(building_slug(o.name)) ?? null;
  }
  let my_buildings = [];
  function is_building(o) {
    if (!o || typeof o !== 'object') return false;
    return building_type_id(o) !== null && typeof (o.size ?? o.level) === 'number';
  }
  function find_buildings(data, url, depth = 0) {
    if (!data || typeof data !== 'object' || depth > 2) return;
    if (Array.isArray(data)) {
      const list = data.filter(is_building);
      if (list.length && list.length >= data.length / 2) {
        my_buildings = list.map(o => ({ id: o.id, kind: building_type_id(o), level: o.size ?? o.level, name: o.name }));
        const unknown = data.filter(o => !is_building(o));
        if (unknown.length) console.warn('[SimCo Helper] Unknown buildings skipped:', unknown);
        console.log(`[SimCo Helper] Buildings loaded: ${my_buildings.length} (${url})`, data.find(is_building));
        render_calc();
        return;
      }
    }
    for (const v of Object.values(data)) if (v && typeof v === 'object') find_buildings(v, url, depth + 1);
  }

  // ---------- realm switch ----------
  // The game reloads the whole page when you change realm, so each realm's data
  // (ticker, warehouse, retail, ...) is copied to this tab's sessionStorage and comes back
  // after the reload. Only a local copy of what the game already sent (not a request).
  const SESSION_KEY = (realm) => `simco_helper_realm_${realm}`;
  const empty_finances = () => ({ cash: null, cash_url: '' });
  function stash_realm(realm) {
    try {
      sessionStorage.setItem(SESSION_KEY(realm), JSON.stringify({
        ticker: [...ticker], warehouse: [...warehouse], retail: [...retail],
        production_mods: [...production_mods], market_offers: [...market_offers], finances: { ...finances }, my_buildings,
        last_ticker, warehouse_loaded, retail_loaded
      }));
    } catch (err) { console.warn('[SimCo Helper] Could not save the session copy:', err); }
  }
  function restore_realm(realm) {
    let m = null;
    try { m = JSON.parse(sessionStorage.getItem(SESSION_KEY(realm)) || 'null'); } catch {}
    for (const [map, key] of [[ticker, 'ticker'], [warehouse, 'warehouse'], [retail, 'retail'], [production_mods, 'production_mods'], [market_offers, 'market_offers']]) {
      map.clear();
      if (m && Array.isArray(m[key])) for (const [k, v] of m[key]) map.set(k, v);
    }
    Object.assign(finances, empty_finances(), m && m.finances);
    my_buildings = m && Array.isArray(m.my_buildings) ? m.my_buildings : [];
    last_ticker = m && m.last_ticker || 0;
    warehouse_loaded = !!(m && m.warehouse_loaded);
    retail_loaded = m && m.retail_loaded || 0;
    for (const [k, t] of ticker) if (t && t.image && !image_cache.has(k)) image_cache.set(k, t.image);
    if (m) console.log(`[SimCo Helper] Realm ${realm} data restored from the session`);
  }
  // Saves the current realm's data a moment after the last response (local timer, not a request).
  let session_timer = null;
  function save_session() {
    if (!realm_known) return;
    clearTimeout(session_timer);
    session_timer = setTimeout(() => stash_realm(state.realm), 500);
  }
  function render_realm() {
    if (!state_loaded) return;  // the saved settings of this realm are applied on load
    apply_realm_settings(state.realms[state.realm]);
    save_state();
    if (!retail_loaded) retail_from_cache();
    render_all();
    render_warehouse();
  }
  function switch_realm(realm) {
    if (realm === state.realm) return;
    console.log(`[SimCo Helper] Realm: ${state.realm} -> ${realm}`);
    save_state();  // keeps the settings of the realm we leave
    if (realm_known) { clearTimeout(session_timer); stash_realm(state.realm); }
    state.realm = realm;
    list_prices.clear();
    if (realm_known) { restore_realm(realm); render_realm(); }
  }

  // Companies of the player (GET /api/v2/players/me/companies/): one per realm,
  // [{ id, company, realmId, level: { level, ... } }]. Kept in state.companies
  // so URLs with a company id (/resources/{id}/, /companies/{id}/...) tell the realm too.
  function load_companies(list) {
    if (!Array.isArray(list)) return;
    const companies = {};
    for (const c of list) {
      if (!c || typeof c.id !== 'number' || !is_realm(c.realmId) || c.deleted) continue;
      companies[c.id] = { realm: c.realmId, name: c.company, level: c.level && c.level.level };
    }
    state.companies = companies;
    console.log('[SimCo Helper] Companies:', companies);
    save_state();
  }
  const company_of_realm = (realm) => Object.values(state.companies).find(c => c.realm === realm) || null;

  // The realm comes in the URL of several requests of the game (ticker, weather, market, ...).
  const REALM_URLS = [
    /\/market-ticker\/(\d+)\//, /\/api\/v\d+\/market\/(\d+)\/\d+/, /\/weather\/(\d+)\//,
    /\/production-modifiers\/(\d+)\//, /\/api\/v\d+\/(\d+)\/resources-retail-info\//
  ];
  const COMPANY_URLS = [/\/resources\/(\d+)\//, /\/companies\/(\d+)\//, /\/recent-resources\/(\d+)\//];
  function realm_of(url) {
    for (const re of REALM_URLS) {
      const m = url.match(re);
      if (m && is_realm(m[1])) return Number(m[1]);
    }
    for (const re of COMPANY_URLS) {
      const m = url.match(re);
      const c = m && state.companies[m[1]];
      if (c) return c.realm;
    }
    return null;
  }

  // Responses without the realm in their URL wait until one tells which realm this page is,
  // so they are not stored under the wrong one.
  let realm_known = false;
  let waiting = [];
  function realm_now_known() {
    if (realm_known) return;
    realm_known = true;
    restore_realm(state.realm);
    render_realm();
    const list = waiting;
    waiting = [];
    list.forEach(handle_response);
    save_session();
  }
  // If no response tells the realm, use the saved one.
  setTimeout(realm_now_known, 5000);

  window.addEventListener('simco_helper_response', (e) => {
    if (!is_active()) return;
    let msg;
    try { msg = JSON.parse(e.detail); } catch { return; }
    const url = String(msg.url || '');
    if (/\/players\/me\/companies\/?(\?|$)/.test(url)) load_companies(msg.data);
    const realm = realm_of(url);
    if (realm !== null) {
      switch_realm(realm);
      realm_now_known();
    } else if (!realm_known) { waiting.push(msg); return; }
    handle_response(msg);
    save_session();
  });

  function handle_response(msg) {
    try {
      if (/\/market-ticker\//.test(msg.url)) load_ticker(msg.data);
      if (/\/api\/v\d+\/market\/\d+\/\d+\/?(\?|$)/.test(msg.url)) load_market(msg.url, msg.data);
      if (/\/resources-retail-info\//.test(msg.url)) load_retail(msg.data);
      if (/\/production-modifiers\//.test(msg.url)) load_modifiers(msg.data);
      if (/\/api\/v\d+\/resources\/\d+\/?(\?|$)/.test(msg.url)) load_warehouse(msg.data);
      if (/\/market-order\/take\/?(\?|$)/.test(msg.url)) load_purchase(msg.data);
      find_economy(msg.data);
      find_finances(msg.data, msg.url);
      find_buildings(msg.data, msg.url);
      if (/\/weather\//.test(msg.url) && msg.data && typeof msg.data.sellingSpeedMultiplier === 'number') {
        state.server = msg.data.sellingSpeedMultiplier;
        save_state();
        render_settings();
        render_list();
      }
    } catch {}
  }

  // ---------- AI: builds the text (prompt + data) ----------
  const num = (n, d = 2) => (Number.isFinite(n) ? String(Math.round(n * 10 ** d) / 10 ** d) : '');
  const cell = (v) => String(v ?? '').replace(/\|/g, '\\|');

  // Base analysis prompt, always placed first. {fee} is replaced with the Exchange fee from the settings.
  const AI_BASE_PROMPT = `You are my Sim Companies analyst ({realm} realm). I want to know what to produce and sell in each of my buildings to earn the most per hour without running out of cash. All my data is below this prompt.

## Calculation rules
- Exchange fee: {fee}% of the selling price (only the seller pays it).
- Transport: transport_price × the product's transport_units (100% when selling on the Exchange, 50% for contracts, 0% for own use).
- Selling on the Exchange:
  profit/h = (price × (1 − fee) − transport − inputs − unit_worker_cost − unit_admin_cost) × units_hour
- Selling in my store:
  profit/h = (revenue_less_wages_per_unit − product cost) × units_sold_hour
- Product cost = Exchange price if I buy it, or the cost of making it (inputs + worker + admin) if I make it myself.
- My own production used as an input or sold in my own store pays no Exchange fee and no transport.
- An input I make myself is worth what I save versus buying it, not what I would get by selling it.
- I can have at most max_buildings buildings, and I already have that many: I cannot build new ones, only swap one (replace it with another building type) or upgrade its level.
- Building level multiplies units/h and wages. The products table is at level 1: multiply units_hour and units_sold_hour by each building's level (unit_worker_cost and unit_admin_cost stay the same).

## Data I provide (below)
- cash, sales_speed_bonus, production_speed_bonus, admin_overhead, exchange_fee, transport_price, max_buildings (the number of buildings I have now).
- buildings: my building types with how many I have and their levels.
- current_stock: product, quantity, Exchange price and total value. I don't have the cost per unit: use the Exchange price as its value.
- products: one row per building type I own and product. production rows = the game's production calculator (inputs with their Exchange price, transport_units, units_hour, unit_worker_cost, unit_admin_cost). retail rows = the game's sales calculator (retail_price, units_sold_hour, revenue_less_wages_per_unit). exchange_price is the current Exchange price of the product.
- no_data means the game has not sent that value yet: say which conclusions depend on it.

## What I need
1. A table per building with ALL possible products: $/h and $/day, buying the inputs and making them myself (if I own the building).
2. For my stores: compare reselling (bought) versus my own product.
3. The best allocation: what each building should do, respecting capacity (my own inputs must be enough; if not, how much I need to buy).
4. Break-even price: how much the selling price can drop (or each input rise) before I stop making money, in $ and in %.
5. Cash: how much I spend on inputs per hour and per day, and how many hours my current cash lasts.
6. My stock: where to sell it (store or Exchange), how much it brings in and in how many hours it runs out.
7. Final summary: total profit per hour and per day (ideal and realistic at 70–85%).
8. The 3 best investments with my cash (level upgrades, swapping a building for another type, quality research), with cost, extra $/h and days to pay back.
9. Global profit of the whole company for the best allocation, per hour and per day, as one table with these rows:
   - Production used as my own input: count it only as the savings versus buying that input on the Exchange (no fee, no transport), so it is not counted twice.
   - Production sold on the Exchange: profit after fee and transport.
   - Sales in my stores: profit per store (revenue less wages − product cost).
   - Total per factory and per store, then the grand total.`;

  const base_prompt = () => AI_BASE_PROMPT.replace('{fee}', num(fee_rate() * 100)).replace('{realm}', SIMCO_REALM_NAMES[state.realm]);

  // Building types the player owns: "Fashion Factory: 2 (levels 1, 3)".
  function buildings_line() {
    if (!my_buildings.length) return translate('buildings_no_data');
    const by_type = new Map();
    for (const b of my_buildings) {
      const name = BUILDING_TYPES.get(String(b.kind))?.name || b.kind;
      if (!by_type.has(name)) by_type.set(name, []);
      by_type.get(name).push(b.level);
    }
    return [...by_type.entries()].sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, levels]) => `${name}: ${levels.length} (levels ${levels.sort((x, y) => x - y).join(', ')})`).join('; ');
  }

  // Sales calculator of the game at building level 1: units sold/h and revenue less wages per unit
  // at the suggested retail price (average price rounded as on the sell screen).
  // quality: the one to sell at (missing = general quality from SETTINGS).
  function store_sales_level_1(kind, quality = state.bonus.quality || 0) {
    const store = store_of(kind);
    if (!store || store.id === 'r') return null;
    const models = SIMCO_RETAIL_MODEL[String(state.economy)];
    let model = models && models[kind];
    if (model && model.quality) model = null;
    const r = retail.get(kind);
    if (!model || !r) return null;
    const recipe = SIMCO_RECIPES[kind];
    const weather = recipe && recipe.season === 'z' && state.server ? state.server : null;
    const price = Math.round(r.average_price * 10) / 10;
    const uh = store_units_per_hour(store.retail_as || store.id, model, quality, r.saturation, price, state.bonus.sales_speed, 1, weather);
    if (!(uh > 0)) return null;
    return { price, uh, rlw: price - store.wage * admin_mult() / uh };
  }

  // One row per (owned building type, product): production rows for factories, retail rows for stores
  // (game calculators at level 1).
  function products_table() {
    if (!my_buildings.length) return translate('buildings_no_data');
    const owned = [...new Set(my_buildings.map(b => String(b.kind)))].map(id => BUILDING_TYPES.get(id)).filter(Boolean);
    const or_no_data = (v, d = 2) => (v == null || !Number.isFinite(v) ? 'no_data' : num(v, d));
    const rows = [];
    for (const type of owned) {
      const is_store = SIMCO_STORES.includes(type);
      for (const kind of type.kinds) {
        const recipe = SIMCO_RECIPES[kind];
        const t = ticker.get(kind);
        const base = [type.name, is_store ? 'retail' : 'production', name_of(kind), kind, t ? num(t.price, 3) : 'no_data'];
        if (is_store) {
          const sales = store_sales_level_1(kind);
          rows.push([...base, '-', '-', '-', '-', '-', or_no_data(sales?.uh), or_no_data(sales?.price), or_no_data(sales?.rlw)]);
        } else {
          const inputs = recipe ? Object.entries(recipe.inputs).map(([k, q]) => {
            const p = ticker.get(Number(k));
            return `${q}x ${name_of(Number(k))} ${p ? '$' + num(p.price, 3) : 'no_data'}`;
          }).join(', ') : '';
          const uh = production_units_per_hour(kind, true);
          const worker_u = uh ? type.wage / uh : null;
          const admin_u = worker_u == null ? null : worker_u * (state.bonus.admin || 0) / 100;
          rows.push([...base, inputs || '-', recipe ? recipe.transport_units : 'no_data',
            or_no_data(uh), or_no_data(worker_u), or_no_data(admin_u), '-', '-', '-']);
        }
      }
    }
    rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || String(a[2]).localeCompare(String(b[2])));
    const cols = ['building_type', 'role', 'product', 'kind', 'exchange_price', 'inputs', 'transport_units',
      'units_hour', 'unit_worker_cost', 'unit_admin_cost', 'units_sold_hour', 'retail_price', 'revenue_less_wages_per_unit'];
    const lines = [`| ${cols.join(' | ')} |`, `|---|---|---|---:|---:|---|${cols.slice(6).map(() => '---:').join('|')}|`];
    for (const r of rows) lines.push(`| ${r.map(cell).join(' | ')} |`);
    return lines.join('\n');
  }

  function stock_table() {
    if (!warehouse.size) return translate('warehouse_empty');
    const rows = [...warehouse.entries()].map(([kind, amount]) => {
      const t = ticker.get(kind);
      const price = t ? t.price : null;
      return {
        product: name_of(kind),
        kind,
        quantity: amount,
        exchange_price: price,
        total_value: price == null ? null : price * amount
      };
    }).sort((a, b) => (b.total_value ?? -1) - (a.total_value ?? -1));
    const cols = ['product', 'kind', 'quantity', 'exchange_price', 'total_value'];
    const right = new Set(['kind', 'quantity', 'exchange_price', 'total_value']);
    const lines = [
      `| ${cols.join(' | ')} |`,
      `|${cols.map(c => (right.has(c) ? '---:' : '---')).join('|')}|`
    ];
    for (const r of rows) {
      lines.push(`| ${cols.map(c => cell(typeof r[c] === 'number' && c !== 'kind' && c !== 'quantity' ? num(r[c], 3) : r[c])).join(' | ')} |`);
    }
    return lines.join('\n');
  }

  function generate_text() {
    const parts = [];
    parts.push($ai_main.value.trim() || base_prompt());
    parts.push('## My situation\n\n' + [
      `cash: ${finances.cash == null ? 'no_data' : num(finances.cash)}`,
      `sales_speed_bonus: ${num(state.bonus.sales_speed || 0)}%`,
      `production_speed_bonus: ${num(state.bonus.prod_speed || 0)}%`,
      `admin_overhead: ${num(state.bonus.admin || 0)}%`,
      `exchange_fee: ${num(fee_rate() * 100)}%`,
      `transport_price: ${transport_price() == null ? 'no_data' : num(transport_price(), 3)}`,
      `buildings: ${buildings_line()}`,
      `max_buildings: ${my_buildings.length || 'no_data'}`  // always the current amount: the AI must not suggest new buildings
    ].join('\n'));
    parts.push('## current_stock\n\n' + stock_table());
    parts.push('## products (building level 1)\n\n' + products_table());
    return parts.join('\n\n');
  }

  // ---------- startup ----------
  // Converts the state saved by older versions (Spanish keys, "simcoHelper") to the current shape.
  function migrate_legacy(old) {
    const out = {};
    const tab_map = { tienda: 'store', produccion: 'production' };
    if (tab_map[old.tab]) out.tab = tab_map[old.tab];
    if (typeof old.abierto === 'boolean') out.open = old.abierto;
    if (old.activos) {
      out.active = {};
      for (const [tab, ids] of Object.entries(old.activos)) if (tab_map[tab]) out.active[tab_map[tab]] = ids;
    }
    if (old.bonus) {
      const key_map = { levelStore: 'level_store', levelProd: 'level_prod', quality: 'quality', admin: 'admin',
        prodSpeed: 'prod_speed', salesSpeed: 'sales_speed', transporte: 'transport', feePct: 'fee_pct' };
      out.bonus = {};
      for (const [k, v] of Object.entries(old.bonus)) if (key_map[k]) out.bonus[key_map[k]] = v;
      if (typeof old.bonus.level === 'number') { out.bonus.level_store = old.bonus.level; out.bonus.level_prod = old.bonus.level; }
    }
    if (typeof old.server === 'number') out.server = old.server;
    if (typeof old.economia === 'number') out.economy = old.economia;
    if (typeof old.encendido === 'boolean') out.enabled = old.encendido;
    if (old.fuente) {
      out.source = {};
      for (const [k, v] of Object.entries(old.fuente)) if (v === 'producido') out.source[k] = 'produced';
    }
    if (old.idioma) out.language = old.idioma;
    if (old.secciones) {
      const s = old.secciones;
      out.sections = { contact: !!s.contacto, settings: !!s.bonus, warehouse: !!s.almacen, ai: !!s.ia };
    } else if (typeof old.bonusAbierto === 'boolean') out.sections = { settings: old.bonusAbierto };
    if (typeof old.feeV === 'number') out.fee_version = old.feeV;
    if (old.orden) out.sort = old.orden === 'hora' ? 'hour' : old.orden;
    if (old.calc) {
      out.calc = {
        open: old.calc.abierto,
        hours: old.calc.horas,
        rows: (old.calc.filas || []).map(f => f && { type: f.tipo, level: f.nivel, kind: f.kind })
      };
    }
    return out;
  }

  chrome.storage.local.get(['simco_helper', 'simcoHelper'], ({ simco_helper, simcoHelper: legacy }) => {
    let saved = simco_helper;
    if (!saved && legacy) saved = migrate_legacy(legacy);
    if (legacy) chrome.storage.local.remove(['simcoHelper', 'simcoRetail']);
    if (saved) {
      if (TABS[saved.tab]) state.tab = saved.tab;
      if (typeof saved.open === 'boolean') state.open = saved.open;
      // Older versions saved these at the top level: used as the starting value of each realm.
      state.active = valid_active(saved.active, state.active);
      if (typeof saved.enabled === 'boolean') state.enabled = saved.enabled;
      if (saved.language === 'es' || saved.language === 'en') state.language = saved.language;
      if (saved.sort === 'hour' || saved.sort === 'exchange') state.sort = saved.sort;
      if (saved.sections && typeof saved.sections === 'object') Object.assign(state.sections, saved.sections);
      if (saved.calc && typeof saved.calc === 'object') {
        if (typeof saved.calc.open === 'boolean') state.calc.open = saved.calc.open;
        if (saved.calc.view === 'calc' || saved.calc.view === 'chain') state.calc.view = saved.calc.view;
        if (Number.isFinite(saved.calc.hours)) state.calc.hours = saved.calc.hours;
      }
      if (saved.purchases && typeof saved.purchases === 'object') {
        const { x, y } = saved.purchases;
        if (Number.isFinite(x) && Number.isFinite(y)) Object.assign(state.purchases, { x, y });
      }
      if (saved.realms && typeof saved.realms === 'object') {
        for (const [r, v] of Object.entries(saved.realms)) if (is_realm(r) && v && typeof v === 'object') state.realms[r] = v;
      } else {
        // Before realms existed everything was Magnates, saved at the top level.
        state.realms[0] = { bonus: saved.bonus, server: saved.server, transport_price: saved.transport_price,
          economy: saved.economy, source: saved.source, calc_rows: saved.calc && saved.calc.rows };
        // Fee: once, go back to the default 4% (an old "fee off" was saved as 0%).
        if (saved.fee_version !== 2 && state.realms[0].bonus) state.realms[0].bonus = { ...state.realms[0].bonus, fee_pct: SIMCO_BONUS_DEFAULT.fee_pct };
      }
      if (saved.companies && typeof saved.companies === 'object') state.companies = saved.companies;
      // If a response already told the realm of this page, it wins over the saved one.
      if (!realm_known && is_realm(saved.realm)) state.realm = Number(saved.realm);
    }
    apply_realm_settings(state.realms[state.realm]);
    state_loaded = true;
    if (saved) save_state();
    retail_from_cache();
    if (realm_known) render_warehouse();  // data restored from the session before the state loaded
    if (!state.open) {
      $panel.classList.add('closed');
      $toggle.textContent = '«';
    }
    render_all();
  });

  document.body.appendChild(host);
  console.log('[SimCo Helper] Panel created');
  // If the game removes the panel when redrawing the page, put it back.
  setInterval(() => { if (!host.isConnected) document.body.appendChild(host); }, 1000);
  // No requests of our own: data arrives when the game asks for it.
  images_from_cache();
  // Retry icons once the game has loaded its images
  setTimeout(render_list, 3000);
})();
