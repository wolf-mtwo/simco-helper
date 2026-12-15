// SimCo Helper - endpoints.js
// Catalog of the game endpoints we have found.
// ⚠️ This file is NOT loaded in manifest.json: it only keeps the information.
//    Nothing here runs, and the extension must never make requests (it only listens).

const SIMCO_ENDPOINTS = {
  // ---------- Read ----------
  company:       '/api/v2/players/me/companies/',
  my_buildings:  '/api/v2/companies/me/buildings/',   // buildings of the current company: [{ id, kind: 38 (number, not our letter), name, image, size = level, ... }]
  ticker:        (realm) => `/api/v3/market-ticker/${realm}/`,
  resources:     (company_id) => `/api/v3/resources/${company_id}/`,
  market:        (realm, kind) => `/api/v3/market/${realm}/${kind}/`,   // Exchange offers for one product
  weather:       (realm) => `/api/v2/weather/${realm}/`,                // sellingSpeedMultiplier
  notifications: (company_id) => `/api/v2/companies/${company_id}/game-notifications/`,
  recent:        (company_id) => `/api/v3/market/recent-resources/${company_id}/`,

  // Temporary production speed bonus/penalty per product (from the server).
  // GET /api/v2/production-modifiers/{realm}/
  // Response: { resourceProductionModifiers: [
  //   { id: 1154, realm: 0, kind: 115, speedModifier: 25,      // +25% = faster; negative = slower
  //     since: "2026-11-09T00:00:00+00:00", until: "2026-11-30T00:00:00+00:00" }, ... ] }
  // Example 2026-11-15: Cows (115) +25%, Sugar (135) +21%, Fodder (139) +13%,
  //   Pizza (127) +29%, Jet engine (89) +27% (until 11-16), Monitors (27) −29%,
  //   Chemistry research (34) −27%, Automotive research (58) −20%, kind 91 −26%.
  production_modifiers: (realm) => `/api/v2/production-modifiers/${realm}/`,

  // Retail info for every product sold in stores (80 entries).
  // GET /api/v4/{realm}/resources-retail-info/
  // Response: [ { dbLetter: 61,            // = product kind
  //               quality: null,           // null = valid for every quality
  //                                        // (only Tree (150) has one entry per quality 0–12)
  //               saturation: 1.1359,      // market saturation TODAY (higher = sells slower)
  //               averagePrice: 54.6925,   // average retail price TODAY = price suggested by the Sales calculator
  //               retailData: [            // 28-day history
  //                 { date: "2026-11-14", averagePrice, saturation, demand: 0.432,
  //                   amountSoldRestaurant, amountSold? } ] }, ... ]
  // Verified: Gloves averagePrice 54.69 = the "Retail price" shown by the Sales calculator.
  retail_info: (realm) => `/api/v4/${realm}/resources-retail-info/`,

  // ---------- Action (spends in-game money) ----------
  // Buy from the Exchange ("take" sell orders).
  // POST /api/v2/market-order/take/
  // Request:  { resource: 10, quantity: 600, quality: 0, maxPrice: 30, money: 22456 }
  //   resource = product kind, quality = minimum quality,
  //   maxPrice = max price per unit (never buys higher),
  //   money    = the company's current cash (the game sends it as is).
  // Response: { amountBought: 600, trades: [{ id, kind, quantity, price, quality,
  //             seller, buyer, datetime }], moneyDelta: -18000 }
  take_order:    '/api/v2/market-order/take/'
};
