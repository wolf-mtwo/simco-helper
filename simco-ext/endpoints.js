// SimCo Helper - endpoints.js
// Catálogo de endpoints del juego que fuimos encontrando.
// ⚠️ Este archivo NO está cargado en manifest.json: solo guarda la información.
//    Nada de acá se ejecuta hasta que lo conectemos a propósito.

const SIMCO_ENDPOINTS = {
  // ---------- Lectura ----------
  compania:      '/api/v2/players/me/companies/',
  ticker:        (realm) => `/api/v3/market-ticker/${realm}/`,
  recursos:      (companyId) => `/api/v3/resources/${companyId}/`,
  mercado:       (realm, kind) => `/api/v3/market/${realm}/${kind}/`,   // ofertas del Exchange de un producto
  clima:         (realm) => `/api/v2/weather/${realm}/`,                // sellingSpeedMultiplier
  notificaciones:(companyId) => `/api/v2/companies/${companyId}/game-notifications/`,
  recientes:     (companyId) => `/api/v3/market/recent-resources/${companyId}/`,

  // Bonus/castigo temporal de velocidad de producción por producto (del servidor).
  // GET /api/v2/production-modifiers/{realm}/
  // Response: { resourceProductionModifiers: [
  //   { id: 1154, realm: 0, kind: 115, speedModifier: 25,      // +25% = más rápido; negativo = más lento
  //     since: "2026-11-09T00:00:00+00:00", until: "2026-11-30T00:00:00+00:00" }, ... ] }
  // Ejemplo 15/11/2026: Cows (115) +25%, Sugar (135) +21%, Fodder (139) +13%,
  //   Pizza (127) +29%, Jet engine (89) +27% (hasta 16/11), Monitors (27) −29%,
  //   Chemistry research (34) −27%, Automotive research (58) −20%, kind 91 −26%.
  modificadoresProduccion: (realm) => `/api/v2/production-modifiers/${realm}/`,

  // Info de retail de todos los productos que se venden en tiendas (80 entradas).
  // GET /api/v4/{realm}/resources-retail-info/
  // Response: [ { dbLetter: 61,            // = kind del producto
  //               quality: null,           // null = vale para todas las calidades
  //                                        // (solo el Tree (150) trae una entrada por calidad 0–12)
  //               saturation: 1.1359,      // saturación del mercado HOY (más alto = se vende más lento)
  //               averagePrice: 54.6925,   // precio promedio de retail HOY = precio que sugiere el Sales calculator
  //               retailData: [            // historial de 28 días
  //                 { date: "2026-11-14", averagePrice, saturation, demand: 0.432,
  //                   amountSoldRestaurant, amountSold? } ] }, ... ]
  // Comprobado: Gloves averagePrice 54,69 = el "Retail price" que mostraba tu Sales calculator.
  infoRetail: (realm) => `/api/v4/${realm}/resources-retail-info/`,

  // ---------- Acción (gasta plata del juego) ----------
  // Comprar del Exchange ("take" de órdenes de venta).
  // POST /api/v2/market-order/take/
  // Request:  { resource: 10, quantity: 600, quality: 0, maxPrice: 30, money: 22456 }
  //   resource = kind del producto, quality = calidad mínima,
  //   maxPrice = precio máximo por unidad (no compra más caro),
  //   money    = la caja actual de la compañía (el juego la manda tal cual).
  // Response: { amountBought: 600, trades: [{ id, kind, quantity, price, quality,
  //             seller, buyer, datetime }], moneyDelta: -18000 }
  tomarOrden:    '/api/v2/market-order/take/'
};

// Ejemplo de uso (NO se llama en ningún lado).
// Pendiente de verificar: si el juego exige algún header extra (p. ej. CSRF).
// La idea es usarla solo desde un botón que vos aprietes, nunca en automático.
async function simcoComprar({ resource, quantity, quality = 0, maxPrice, money }) {
  const r = await fetch(location.origin + SIMCO_ENDPOINTS.tomarOrden, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resource, quantity, quality, maxPrice, money })
  });
  if (!r.ok) throw new Error(`take falló: ${r.status}`);
  return r.json(); // { amountBought, trades, moneyDelta }
}
