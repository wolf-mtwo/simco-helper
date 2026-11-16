// SimCo Helper - i18n.js
// Textos del panel en español e inglés. Uso: T('clave', { variable: valor }).
// Las variables van entre llaves en el texto: 'hace {min} min'.

const SIMCO_I18N = {
  es: {
    // Panel
    toggleTitle: 'Mostrar/ocultar',
    infoTitle: 'Cómo verificar estos valores',
    powerTitle: 'Prender / apagar la extensión',
    langTitle: 'Cambiar idioma',
    level: 'Building level',
    quality: 'Product quality',
    admin: 'Administration overhead',
    prodSpeed: 'Production speed',
    salesSpeed: 'Sales speed',
    transport: 'Transportation',
    fees: 'Exchange fees (4%)',
    server: 'Server (clima)',
    serverTitle: 'sellingSpeedMultiplier de /api/v2/weather/',
    tabTienda: 'Tienda',
    tabProduccion: 'Producción',
    all: 'All',
    sortTitle: 'Ordenar por',
    sortExchange: '$/h Exchange',
    waiting: 'Esperando precios…',
    off: 'Extensión apagada.',
    noBuildings: 'No hay edificios activos.',

    // Filas
    buy: 'Compra',
    sell: 'Venta',
    exchange: 'Exchange',
    cost: 'Costo',
    perDay: '$/día',
    netTitle: 'Ganancia neta: también resta fee y transporte',
    noInputs: 'Sin insumos',
    transpShort: 'Transp',
    transpTitle: 'Transporte total por hora: {u} por unidad × {uh} u/h',
    market: 'Mercado',
    produced: 'Producido',
    cantProduce: '(no se puede producir)',
    checkedProduced: 'Marcado = usar costo producido',

    // Tooltip Tienda
    productCost: 'Costo del producto',
    srcProduced: 'producido',
    srcMarket: 'mercado',
    avgRetail: 'Precio promedio retail',
    optimal: 'Precio óptimo',
    rlw: 'Revenue less wages',
    perUnit: 'por unidad',
    hour: 'Hora',
    day: 'Día',
    sales: 'Ventas',
    product: 'Producto',

    // Tooltip Producción
    exchangePrice: 'Precio Exchange',
    inputs: 'Insumos',
    netProfit: 'Ganancia neta',
    transportWord: 'Transporte',
    serverBonus: 'Bonus servidor',

    // Info
    ago: 'hace {min} min',
    justNow: 'recién',
    notYet: 'todavía no',
    close: 'Cerrar',
    infoHeader: '¿Cómo verifico los BONUS?',
    infoLevel: 'El nivel de tu tienda o fábrica. Lo ves al abrir el edificio en tu mapa.',
    infoQuality: 'La calidad (Q) del producto que vendés. Solo cuenta en la tab Tienda.',
    infoAdmin: 'En el juego: Encyclopedia → un producto → <b>Sales calculator</b> o <b>Production calculator</b>, fila "Administration overhead". Sube con la cantidad de edificios.',
    infoProd: 'Encyclopedia → producto → <b>Production calculator</b>, fila "Production speed bonus". Los bonus del servidor por producto (por ejemplo Cows +25%) se suman solos.',
    infoSales: 'Encyclopedia → producto → <b>Sales calculator</b>, fila "Sales speed bonus". Incluye el bonus por nivel de empresa, el del CMO y el de recreación.',
    infoTransport: '100% si vendés en el Exchange, 50% con contratos y 0% si el producto es para uso propio.',
    infoFees: 'La comisión que paga el que vende en el Exchange. Apagala si vendés por contrato.',
    infoServer: 'Se lee solo del juego. Solo afecta a los productos de temporada de verano.',
    infoTest: '<b>Prueba rápida:</b> abrí el Sales calculator de un producto, poné los mismos valores que acá y el mismo precio de venta. Las "Units sold an hour" y el "Revenue less wages per unit" tienen que coincidir con el tooltip de la fila.',
    infoEconomy: 'Estado de la economía',
    infoPrices: 'Precios del Exchange',
    infoRetail: 'Info de retail',
    infoMods: 'Modificadores de producción: {n} vigentes',

    // content.js
    badge: '🏭 SimCo Helper: estás en Landscape'
  },

  en: {
    toggleTitle: 'Show/hide',
    infoTitle: 'How to check these values',
    powerTitle: 'Turn the extension on / off',
    langTitle: 'Change language',
    level: 'Building level',
    quality: 'Product quality',
    admin: 'Administration overhead',
    prodSpeed: 'Production speed',
    salesSpeed: 'Sales speed',
    transport: 'Transportation',
    fees: 'Exchange fees (4%)',
    server: 'Server (weather)',
    serverTitle: 'sellingSpeedMultiplier from /api/v2/weather/',
    tabTienda: 'Store',
    tabProduccion: 'Production',
    all: 'All',
    sortTitle: 'Sort by',
    sortExchange: '$/h Exchange',
    waiting: 'Waiting for prices…',
    off: 'Extension is off.',
    noBuildings: 'No active buildings.',

    buy: 'Buy',
    sell: 'Sell',
    exchange: 'Exchange',
    cost: 'Cost',
    perDay: '$/day',
    netTitle: 'Net profit: also subtracts fee and transport',
    noInputs: 'No inputs',
    transpShort: 'Transp',
    transpTitle: 'Total transport per hour: {u} per unit × {uh} u/h',
    market: 'Market',
    produced: 'Produced',
    cantProduce: '(cannot be produced)',
    checkedProduced: 'Checked = use produced cost',

    productCost: 'Product cost',
    srcProduced: 'produced',
    srcMarket: 'market',
    avgRetail: 'Average retail price',
    optimal: 'Optimal price',
    rlw: 'Revenue less wages',
    perUnit: 'per unit',
    hour: 'Hour',
    day: 'Day',
    sales: 'Sales',
    product: 'Product',

    exchangePrice: 'Exchange price',
    inputs: 'Inputs',
    netProfit: 'Net profit',
    transportWord: 'Transport',
    serverBonus: 'Server bonus',

    ago: '{min} min ago',
    justNow: 'just now',
    notYet: 'not yet',
    close: 'Close',
    infoHeader: 'How do I check the BONUS values?',
    infoLevel: 'The level of your store or factory. You can see it by opening the building on your map.',
    infoQuality: 'The quality (Q) of the product you sell. Only used in the Store tab.',
    infoAdmin: 'In the game: Encyclopedia → a product → <b>Sales calculator</b> or <b>Production calculator</b>, row "Administration overhead". It grows with the number of buildings.',
    infoProd: 'Encyclopedia → product → <b>Production calculator</b>, row "Production speed bonus". Server bonuses per product (e.g. Cows +25%) are added automatically.',
    infoSales: 'Encyclopedia → product → <b>Sales calculator</b>, row "Sales speed bonus". Includes the company level bonus, the CMO and recreation.',
    infoTransport: '100% when selling on the Exchange, 50% with contracts and 0% if the product is for your own use.',
    infoFees: 'The fee paid by the seller on the Exchange. Turn it off if you sell by contract.',
    infoServer: 'Read automatically from the game. Only affects summer seasonal products.',
    infoTest: '<b>Quick test:</b> open the Sales calculator of a product, enter the same values as here and the same selling price. "Units sold an hour" and "Revenue less wages per unit" should match the row tooltip.',
    infoEconomy: 'Economy state',
    infoPrices: 'Exchange prices',
    infoRetail: 'Retail info',
    infoMods: 'Production modifiers: {n} active',

    badge: '🏭 SimCo Helper: you are on Landscape'
  }
};

let SIMCO_LANG = 'es';

function T(clave, vars) {
  let txt = (SIMCO_I18N[SIMCO_LANG] && SIMCO_I18N[SIMCO_LANG][clave]) ?? SIMCO_I18N.es[clave] ?? clave;
  if (vars) for (const [k, v] of Object.entries(vars)) txt = txt.replace(`{${k}}`, v);
  return txt;
}
