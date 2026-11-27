// SimCo Helper - stores.js
// Data TAKEN FROM THE GAME CODE (index-Bfx9ZisV.js / GamePages-*.js, 2026-11-15).
// It may change if the game is updated.

// Game constants
const SIMCO_C = {
  AVERAGE_SALARY: 345,
  SALARY_MID: { 0: 655, 1: 700, 2: 745 },   // by economy state
  RETAIL_K: 370,                            // jRe
  RETAIL_K_STORE: { B: 2.28 },              // GRe (per-store multiplier)
  QUALITY_WEIGHT: 0.3,                      // RETAIL_MODELING_QUALITY_WEIGHT
  EXCHANGE_FEE: 0.04,
  MIN_WEATHER: 0.3, MAX_WEATHER: 1.7
};

// What each store sells (game SALES table). wage = $/h at level 1.
// tab: "space" = listed in the Space tab instead of the Store tab.
// The Restaurant (r) uses a different model: it is listed but without profits.
const SIMCO_STORES = [
 {
  "id": "H",
  "icon": "👗",
  "name": "Fashion Store",
  "wage": 310.5,
  "kinds": [
   60,
   61,
   62,
   63,
   64,
   65,
   70,
   71
  ]
 },
 {
  "id": "2",
  "icon": "🚗",
  "name": "Car Dealership",
  "wage": 379.5,
  "kinds": [
   53,
   54,
   55,
   56,
   57
  ]
 },
 {
  "id": "A",
  "icon": "⛽",
  "name": "Gas Station",
  "wage": 345.0,
  "kinds": [
   11,
   12
  ]
 },
 {
  "id": "G",
  "icon": "🛒",
  "name": "Grocery Store",
  "wage": 138.0,
  "kinds": [
   3,
   4,
   5,
   7,
   8,
   9,
   119,
   123,
   124,
   125,
   126,
   122,
   127,
   140,
   152
  ]
 },
 {
  "id": "C",
  "icon": "📱",
  "name": "Electronics Store",
  "wage": 172.5,
  "kinds": [
   24,
   25,
   26,
   27,
   28,
   98
  ]
 },
 {
  "id": "d",
  "icon": "🔧",
  "name": "Hardware Store",
  "wage": 172.5,
  "kinds": [
   102,
   103,
   108,
   109,
   110
  ]
 },
 {
  "id": "r",
  "icon": "🍽️",
  "name": "Restaurant",
  "wage": 586.5,
  "kinds": [
   117,
   121,
   134,
   122,
   119,
   123,
   129,
   130,
   131,
   142,
   143,
   132,
   124,
   125,
   126,
   149
  ]
 },
 {
  "id": "B",
  "icon": "🛰️",
  "name": "Sales Office",
  "wage": 586.5,
  "tab": "space",
  "kinds": [
   91,
   94,
   95,
   96,
   97,
   99
  ]
 },
 // Not game stores: products of the Hangar, Vertical Integration Facility, Aerospace Electronics
 // and Aerospace Factory that cannot be sold on the exchange,
 // listed in the Space tab with the Sales Office formula (retail_as) and the wage of the factory that makes them.
 {
  "id": "hangar_retail",
  "icon": "🛩️",
  "name": "Hangar",
  "wage": 759.0,
  "retail_as": "B",
  "tab": "space",
  "kinds": [
   95,
   96,
   97
  ]
 },
 {
  "id": "vif_retail",
  "icon": "🚀",
  "name": "Vertical Integration Facility",
  "wage": 759.0,
  "retail_as": "B",
  "tab": "space",
  "kinds": [
   91,
   94
  ]
 },
 {
  "id": "aerospace_electronics_retail",
  "icon": "📡",
  "name": "Aerospace Electronics",
  "wage": 724.5,
  "retail_as": "B",
  "tab": "space",
  "kinds": [
   99
  ]
 },
 {
  "id": "aerospace_retail",
  "icon": "✈️",
  "name": "Aerospace Factory",
  "wage": 586.5,
  "retail_as": "B",
  "tab": "space",
  "kinds": [
   90,
   92,
   93
  ]
 },
 {
  "id": "t",
  "icon": "🎃",
  "name": "Autumn Market",
  "wage": 207.0,
  "kinds": [
   146,
   147,
   148
  ]
 },
 {
  "id": "z",
  "icon": "🏖️",
  "name": "Beach Market",
  "wage": 241.5,
  "kinds": [
   153,
   154
  ]
 },
 {
  "id": "I",
  "icon": "🐣",
  "name": "Spring Market",
  "wage": 241.5,
  "kinds": [
   151,
   155
  ]
 },
 {
  "id": "u",
  "icon": "🎄",
  "name": "Upkeep",
  "wage": 241.5,
  "kinds": [
   67,
   144,
   150
  ]
 }
];

// What each building produces (producedAt of each resource). wage = $/h at level 1.
const SIMCO_FACTORIES = [
 {
  "id": "T",
  "icon": "🧵",
  "name": "Fashion Factory",
  "wage": 138.0,
  "kinds": [
   41,
   60,
   61,
   62,
   63,
   64,
   65,
   70,
   71,
   148
  ]
 },
 {
  "id": "F",
  "icon": "🐄",
  "name": "Ranch",
  "wage": 138.0,
  "kinds": [
   9,
   46,
   115,
   116,
   117
  ]
 },
 {
  "id": "R",
  "icon": "⚗️",
  "name": "Refinery",
  "wage": 483.0,
  "kinds": [
   11,
   12,
   19,
   75,
   83
  ]
 },
 {
  "id": "Y",
  "icon": "🏭",
  "name": "Factory",
  "wage": 414.0,
  "kinds": [
   16,
   17,
   18,
   43,
   45,
   67,
   69,
   76,
   144
  ]
 },
 {
  "id": "L",
  "icon": "🔌",
  "name": "Electronics Factory",
  "wage": 379.5,
  "kinds": [
   20,
   21,
   22,
   23,
   24,
   25,
   26,
   27,
   28,
   47,
   79,
   114,
   147
  ]
 },
 {
  "id": "D",
  "icon": "🔥",
  "name": "Propulsion Factory",
  "wage": 621.0,
  "kinds": [
   48,
   52,
   85,
   86,
   88,
   89
  ]
 },
 {
  "id": "7",
  "icon": "✈️",
  "name": "Aerospace Factory",
  "wage": 586.5,
  "kinds": [
   77,
   78,
   84,
   87,
   90,
   92,
   93
  ]
 },
 {
  "id": "1",
  "icon": "🚙",
  "name": "Car Factory",
  "wage": 448.5,
  "kinds": [
   49,
   50,
   51,
   53,
   54,
   55,
   56,
   57,
   112
  ]
 },
 {
  "id": "M",
  "icon": "⛏️",
  "name": "Mine",
  "wage": 276.0,
  "kinds": [
   14,
   15,
   42,
   68
  ]
 },
 {
  "id": "E",
  "icon": "⚡",
  "name": "Power Plant",
  "wage": 414.0,
  "kinds": [
   1
  ]
 },
 {
  "id": "W",
  "icon": "💧",
  "name": "Water Reservoir",
  "wage": 345.0,
  "kinds": [
   2
  ]
 },
 {
  "id": "O",
  "icon": "🛢️",
  "name": "Oil Rig",
  "wage": 517.5,
  "kinds": [
   10,
   74
  ]
 },
 {
  "id": "S",
  "icon": "🚚",
  "name": "Shipping Depot",
  "wage": 310.5,
  "kinds": [
   13
  ]
 },
 {
  "id": "P",
  "icon": "🌱",
  "name": "Farm",
  "wage": 103.5,
  "kinds": [
   3,
   4,
   5,
   6,
   40,
   66,
   72,
   106,
   118,
   120,
   136,
   146
  ]
 },
 {
  "id": "Q",
  "icon": "🪨",
  "name": "Quarry",
  "wage": 276.0,
  "kinds": [
   44,
   104,
   105
  ]
 },
 {
  "id": "6",
  "icon": "🥤",
  "name": "Beverage Factory",
  "wage": 241.5,
  "kinds": [
   73,
   124,
   125,
   126
  ]
 },
 {
  "id": "8",
  "icon": "🛩️",
  "name": "Aerospace Electronics",
  "wage": 724.5,
  "kinds": [
   80,
   81,
   82,
   98,
   99
  ]
 },
 {
  "id": "9",
  "icon": "🏢",
  "name": "Vertical Integration Facility",
  "wage": 759.0,
  "kinds": [
   91,
   94
  ]
 },
 {
  "id": "0",
  "icon": "🏗️",
  "name": "Hangar",
  "wage": 759.0,
  "kinds": [
   95,
   96,
   97
  ]
 },
 {
  "id": "x",
  "icon": "🧱",
  "name": "Construction Factory",
  "wage": 483.0,
  "kinds": [
   107,
   108,
   109,
   110
  ]
 },
 {
  "id": "o",
  "icon": "🏗️",
  "name": "Concrete Plant",
  "wage": 379.5,
  "kinds": [
   101,
   102,
   103
  ]
 },
 {
  "id": "g",
  "icon": "👷",
  "name": "General Contractor",
  "wage": 345.0,
  "kinds": [
   111
  ]
 },
 {
  "id": "i",
  "icon": "🌾",
  "name": "Mill",
  "wage": 379.5,
  "kinds": [
   119,
   133,
   139
  ]
 },
 {
  "id": "j",
  "icon": "🥖",
  "name": "Bakery",
  "wage": 448.5,
  "kinds": [
   121,
   123,
   137
  ]
 },
 {
  "id": "k",
  "icon": "🥫",
  "name": "Food Processing Plant",
  "wage": 379.5,
  "kinds": [
   122,
   127,
   128,
   134,
   135,
   140,
   141,
   151,
   152,
   153,
   154,
   155
  ]
 },
 {
  "id": "m",
  "icon": "🍱",
  "name": "Catering",
  "wage": 655.5,
  "kinds": [
   129,
   130,
   131,
   132,
   138,
   142,
   143,
   149
  ]
 },
 {
  "id": "v",
  "icon": "🌳",
  "name": "Forest Nursery",
  "wage": 79.35,
  "kinds": [
   150
  ]
 }
];

// Per resource: building, base units/h, inputs per unit, transport units,
// building salaryModifier, retail season.
const SIMCO_RECIPES = {"1":{"building":"E","base_units_per_hour":6000,"inputs":{},"transport_units":0,"salary_modifier":1.2,"season":null},"2":{"building":"W","base_units_per_hour":3300,"inputs":{"1":0.2},"transport_units":0,"salary_modifier":1.0,"season":null},"3":{"building":"P","base_units_per_hour":250,"inputs":{"2":3,"66":1},"transport_units":1,"salary_modifier":0.3,"season":null},"4":{"building":"P","base_units_per_hour":230,"inputs":{"2":3,"66":1},"transport_units":1,"salary_modifier":0.3,"season":null},"5":{"building":"P","base_units_per_hour":200,"inputs":{"2":4,"66":1},"transport_units":1,"salary_modifier":0.3,"season":null},"6":{"building":"P","base_units_per_hour":1000,"inputs":{"2":0.5,"66":1},"transport_units":0.1,"salary_modifier":0.3,"season":null},"7":{"building":"e","base_units_per_hour":60,"inputs":{"115":0.125},"transport_units":1,"salary_modifier":1.2,"season":null},"8":{"building":"e","base_units_per_hour":180,"inputs":{"116":0.0625},"transport_units":0.1,"salary_modifier":1.2,"season":null},"9":{"building":"F","base_units_per_hour":420,"inputs":{"2":0.4,"6":0.5},"transport_units":0.1,"salary_modifier":0.4,"season":null},"10":{"building":"O","base_units_per_hour":120,"inputs":{"1":25},"transport_units":1,"salary_modifier":1.5,"season":null},"11":{"building":"R","base_units_per_hour":300,"inputs":{"1":15,"10":0.75,"73":0.25},"transport_units":1,"salary_modifier":1.4,"season":null},"12":{"building":"R","base_units_per_hour":310,"inputs":{"1":15,"10":0.75,"73":0.25},"transport_units":1,"salary_modifier":1.4,"season":null},"13":{"building":"S","base_units_per_hour":6000,"inputs":{"1":0.01,"12":0.005},"transport_units":0,"salary_modifier":0.9,"season":null},"14":{"building":"M","base_units_per_hour":210,"inputs":{"1":20,"2":1},"transport_units":1,"salary_modifier":0.8,"season":null},"15":{"building":"M","base_units_per_hour":170,"inputs":{"1":14,"2":0.5},"transport_units":1,"salary_modifier":0.8,"season":null},"16":{"building":"Y","base_units_per_hour":360,"inputs":{"1":3,"44":2},"transport_units":1,"salary_modifier":1.2,"season":null},"17":{"building":"Y","base_units_per_hour":500,"inputs":{"1":0.2,"14":1},"transport_units":1,"salary_modifier":1.2,"season":null},"18":{"building":"Y","base_units_per_hour":280,"inputs":{"1":15,"15":1},"transport_units":1,"salary_modifier":1.2,"season":null},"19":{"building":"R","base_units_per_hour":550,"inputs":{"1":5,"10":0.2},"transport_units":1,"salary_modifier":1.4,"season":null},"20":{"building":"L","base_units_per_hour":20,"inputs":{"16":4,"17":1},"transport_units":1,"salary_modifier":1.1,"season":null},"21":{"building":"L","base_units_per_hour":90,"inputs":{"16":3,"17":1},"transport_units":1,"salary_modifier":1.1,"season":null},"22":{"building":"L","base_units_per_hour":55,"inputs":{"17":4},"transport_units":1,"salary_modifier":1.1,"season":null},"23":{"building":"L","base_units_per_hour":70,"inputs":{"16":5,"17":4},"transport_units":1,"salary_modifier":1.1,"season":null},"24":{"building":"L","base_units_per_hour":25,"inputs":{"18":2,"20":2,"21":1,"22":1,"23":1},"transport_units":2,"salary_modifier":1.1,"season":null},"25":{"building":"L","base_units_per_hour":25,"inputs":{"18":3,"20":2,"21":1,"22":1,"23":2},"transport_units":2,"salary_modifier":1.1,"season":null},"26":{"building":"L","base_units_per_hour":20,"inputs":{"19":3,"20":4,"21":3,"22":2,"23":2},"transport_units":2,"salary_modifier":1.1,"season":null},"27":{"building":"L","base_units_per_hour":40,"inputs":{"19":3,"21":2,"23":3},"transport_units":2,"salary_modifier":1.1,"season":null},"28":{"building":"L","base_units_per_hour":35,"inputs":{"19":5,"20":1,"21":4,"23":4},"transport_units":2,"salary_modifier":1.1,"season":null},"29":{"building":"p","base_units_per_hour":12,"inputs":{},"transport_units":0,"salary_modifier":1.3,"season":null},"30":{"building":"h","base_units_per_hour":11,"inputs":{},"transport_units":0,"salary_modifier":1.7,"season":null},"31":{"building":"h","base_units_per_hour":10,"inputs":{},"transport_units":0,"salary_modifier":1.7,"season":null},"32":{"building":"h","base_units_per_hour":8,"inputs":{},"transport_units":0,"salary_modifier":1.7,"season":null},"33":{"building":"b","base_units_per_hour":9,"inputs":{},"transport_units":0,"salary_modifier":1.2,"season":null},"34":{"building":"c","base_units_per_hour":11,"inputs":{},"transport_units":0,"salary_modifier":1.2,"season":null},"35":{"building":"s","base_units_per_hour":19,"inputs":{},"transport_units":0,"salary_modifier":1.7,"season":null},"40":{"building":"P","base_units_per_hour":320,"inputs":{"2":1,"66":1},"transport_units":0.5,"salary_modifier":0.3,"season":null},"41":{"building":"T","base_units_per_hour":320,"inputs":{"1":1,"40":2},"transport_units":0.5,"salary_modifier":0.4,"season":null},"42":{"building":"M","base_units_per_hour":320,"inputs":{"1":7,"2":0.5},"transport_units":1,"salary_modifier":0.8,"season":null},"43":{"building":"Y","base_units_per_hour":450,"inputs":{"1":5,"17":0.1,"42":1},"transport_units":1,"salary_modifier":1.2,"season":null},"44":{"building":"Q","base_units_per_hour":2500,"inputs":{"1":2},"transport_units":1,"salary_modifier":0.8,"season":null},"45":{"building":"Y","base_units_per_hour":300,"inputs":{"1":2,"16":1},"transport_units":1,"salary_modifier":1.2,"season":null},"46":{"building":"F","base_units_per_hour":40,"inputs":{"115":0.125},"transport_units":1,"salary_modifier":0.4,"season":null},"47":{"building":"L","base_units_per_hour":30,"inputs":{"20":2,"21":3},"transport_units":1,"salary_modifier":1.1,"season":null},"48":{"building":"D","base_units_per_hour":110,"inputs":{"21":3,"43":2},"transport_units":2,"salary_modifier":1.8,"season":null},"49":{"building":"1","base_units_per_hour":50,"inputs":{"18":2,"23":6,"46":5},"transport_units":2,"salary_modifier":1.3,"season":null},"50":{"building":"1","base_units_per_hour":80,"inputs":{"19":2,"23":2,"41":5},"transport_units":2,"salary_modifier":1.3,"season":null},"51":{"building":"1","base_units_per_hour":60,"inputs":{"18":30,"43":5,"45":5},"transport_units":2,"salary_modifier":1.3,"season":null},"52":{"building":"D","base_units_per_hour":20,"inputs":{"17":5,"21":5,"43":6},"transport_units":2,"salary_modifier":1.8,"season":null},"53":{"building":"1","base_units_per_hour":50,"inputs":{"22":15,"47":1,"48":2,"50":1,"51":1},"transport_units":5,"salary_modifier":1.3,"season":null},"54":{"building":"1","base_units_per_hour":10,"inputs":{"22":30,"47":2,"48":4,"49":1,"51":1},"transport_units":5,"salary_modifier":1.3,"season":null},"55":{"building":"1","base_units_per_hour":35,"inputs":{"47":1,"50":1,"51":1,"52":1},"transport_units":5,"salary_modifier":1.3,"season":null},"56":{"building":"1","base_units_per_hour":5,"inputs":{"47":2,"49":1,"51":1,"52":2},"transport_units":5,"salary_modifier":1.3,"season":null},"57":{"building":"1","base_units_per_hour":12,"inputs":{"43":10,"47":1,"50":1,"51":1,"52":6},"transport_units":5,"salary_modifier":1.3,"season":null},"58":{"building":"a","base_units_per_hour":13,"inputs":{},"transport_units":0,"salary_modifier":1.6,"season":null},"59":{"building":"f","base_units_per_hour":17,"inputs":{},"transport_units":0,"salary_modifier":1.3,"season":null},"60":{"building":"T","base_units_per_hour":220,"inputs":{"41":1},"transport_units":1,"salary_modifier":0.4,"season":null},"61":{"building":"T","base_units_per_hour":190,"inputs":{"41":0.5,"46":0.5},"transport_units":1,"salary_modifier":0.4,"season":null},"62":{"building":"T","base_units_per_hour":200,"inputs":{"19":0.5,"41":3},"transport_units":1,"salary_modifier":0.4,"season":null},"63":{"building":"T","base_units_per_hour":130,"inputs":{"19":0.2,"46":1},"transport_units":1,"salary_modifier":0.4,"season":null},"64":{"building":"T","base_units_per_hour":90,"inputs":{"46":1.5},"transport_units":1,"salary_modifier":0.4,"season":null},"65":{"building":"T","base_units_per_hour":230,"inputs":{"19":1},"transport_units":1,"salary_modifier":0.4,"season":null},"66":{"building":"P","base_units_per_hour":1100,"inputs":{"2":0.1},"transport_units":0.1,"salary_modifier":0.3,"season":null},"67":{"building":"Y","base_units_per_hour":520,"inputs":{"17":0.5,"19":0.1},"transport_units":0.5,"salary_modifier":1.2,"season":"Xmas"},"68":{"building":"M","base_units_per_hour":100,"inputs":{"1":80,"2":2},"transport_units":10,"salary_modifier":0.8,"season":null},"69":{"building":"Y","base_units_per_hour":70,"inputs":{"1":40,"68":200},"transport_units":1000,"salary_modifier":1.2,"season":null},"70":{"building":"T","base_units_per_hour":25,"inputs":{"21":2,"45":0.5,"69":0.1},"transport_units":1,"salary_modifier":0.4,"season":null},"71":{"building":"T","base_units_per_hour":55,"inputs":{"69":0.25},"transport_units":1,"salary_modifier":0.4,"season":null},"72":{"building":"P","base_units_per_hour":800,"inputs":{"2":3,"66":1},"transport_units":0.1,"salary_modifier":0.3,"season":null},"73":{"building":"6","base_units_per_hour":100,"inputs":{"1":20,"72":10},"transport_units":1,"salary_modifier":0.7,"season":null},"74":{"building":"O","base_units_per_hour":160,"inputs":{"1":20},"transport_units":1,"salary_modifier":1.5,"season":null},"75":{"building":"R","base_units_per_hour":660,"inputs":{"1":0.5,"10":0.1},"transport_units":0.1,"salary_modifier":1.4,"season":null},"76":{"building":"Y","base_units_per_hour":160,"inputs":{"75":8},"transport_units":1,"salary_modifier":1.2,"season":null},"77":{"building":"7","base_units_per_hour":11,"inputs":{"76":40},"transport_units":2,"salary_modifier":1.7,"season":null},"78":{"building":"7","base_units_per_hour":27,"inputs":{"18":5,"76":30},"transport_units":2,"salary_modifier":1.7,"season":null},"79":{"building":"L","base_units_per_hour":4,"inputs":{"16":4,"17":3,"69":0.0625},"transport_units":1,"salary_modifier":1.1,"season":null},"80":{"building":"8","base_units_per_hour":10,"inputs":{"47":2,"79":4},"transport_units":1,"salary_modifier":2.1,"season":null},"81":{"building":"8","base_units_per_hour":10,"inputs":{"23":8,"50":1,"79":4},"transport_units":1,"salary_modifier":2.1,"season":null},"82":{"building":"8","base_units_per_hour":12,"inputs":{"22":5,"43":3,"48":3},"transport_units":1,"salary_modifier":2.1,"season":null},"83":{"building":"R","base_units_per_hour":210,"inputs":{"1":5,"74":1},"transport_units":1,"salary_modifier":1.4,"season":null},"84":{"building":"7","base_units_per_hour":15,"inputs":{"18":50,"83":250},"transport_units":1,"salary_modifier":1.7,"season":null},"85":{"building":"D","base_units_per_hour":1,"inputs":{"17":50,"18":30,"83":100},"transport_units":1,"salary_modifier":1.8,"season":null},"86":{"building":"D","base_units_per_hour":1,"inputs":{"18":10,"43":20,"79":8},"transport_units":1,"salary_modifier":1.8,"season":null},"87":{"building":"7","base_units_per_hour":40,"inputs":{"16":30,"43":20},"transport_units":1,"salary_modifier":1.7,"season":null},"88":{"building":"D","base_units_per_hour":2,"inputs":{"17":15,"22":30,"79":8},"transport_units":1,"salary_modifier":1.8,"season":null},"89":{"building":"D","base_units_per_hour":3,"inputs":{"18":5,"79":4},"transport_units":1,"salary_modifier":1.8,"season":null},"90":{"building":"7","base_units_per_hour":10,"inputs":{"77":8,"80":2,"82":2,"84":2,"88":4},"transport_units":20,"salary_modifier":1.7,"season":null},"91":{"building":"9","base_units_per_hour":3,"inputs":{"85":1,"90":1},"transport_units":20,"salary_modifier":2.2,"season":null},"92":{"building":"7","base_units_per_hour":5,"inputs":{"77":40,"84":16,"86":34},"transport_units":100,"salary_modifier":1.7,"season":null},"93":{"building":"7","base_units_per_hour":1,"inputs":{"81":2,"82":4,"84":6,"86":7,"87":10},"transport_units":100,"salary_modifier":1.7,"season":null},"94":{"building":"9","base_units_per_hour":1,"inputs":{"92":1,"93":1},"transport_units":2000,"salary_modifier":2.2,"season":null},"95":{"building":"0","base_units_per_hour":0.3,"inputs":{"50":140,"77":40,"78":10,"81":2,"89":4},"transport_units":2000,"salary_modifier":2.2,"season":null},"96":{"building":"0","base_units_per_hour":0.8,"inputs":{"69":2,"77":14,"78":2,"81":1,"89":2},"transport_units":1000,"salary_modifier":2.2,"season":null},"97":{"building":"0","base_units_per_hour":7,"inputs":{"52":1,"77":8,"78":2,"81":1},"transport_units":100,"salary_modifier":2.2,"season":null},"98":{"building":"8","base_units_per_hour":55,"inputs":{"19":2,"21":3,"22":1,"47":1},"transport_units":2,"salary_modifier":2.1,"season":null},"99":{"building":"8","base_units_per_hour":0.5,"inputs":{"79":8,"80":4,"82":2,"88":1},"transport_units":10,"salary_modifier":2.1,"season":null},"100":{"building":"l","base_units_per_hour":1,"inputs":{"91":1,"94":1},"transport_units":0,"salary_modifier":1.5,"season":null},"101":{"building":"o","base_units_per_hour":410,"inputs":{"2":20,"43":5,"44":20,"103":15},"transport_units":10,"salary_modifier":1.1,"season":null},"102":{"building":"o","base_units_per_hour":800,"inputs":{"104":0.5},"transport_units":1,"salary_modifier":1.1,"season":null},"103":{"building":"o","base_units_per_hour":650,"inputs":{"105":3},"transport_units":1,"salary_modifier":1.1,"season":null},"104":{"building":"Q","base_units_per_hour":1900,"inputs":{"1":1},"transport_units":1,"salary_modifier":0.8,"season":null},"105":{"building":"Q","base_units_per_hour":1400,"inputs":{"1":2},"transport_units":1,"salary_modifier":0.8,"season":null},"106":{"building":"P","base_units_per_hour":95,"inputs":{"2":4,"66":1},"transport_units":1,"salary_modifier":0.3,"season":null},"107":{"building":"x","base_units_per_hour":350,"inputs":{"1":4,"43":1},"transport_units":5,"salary_modifier":1.4,"season":null},"108":{"building":"x","base_units_per_hour":310,"inputs":{"106":0.5},"transport_units":1,"salary_modifier":1.4,"season":null},"109":{"building":"x","base_units_per_hour":45,"inputs":{"18":2,"45":1},"transport_units":1,"salary_modifier":1.4,"season":null},"110":{"building":"x","base_units_per_hour":70,"inputs":{"21":1,"22":1,"43":0.5,"108":0.5},"transport_units":1,"salary_modifier":1.4,"season":null},"111":{"building":"g","base_units_per_hour":2,"inputs":{"12":5,"107":8,"109":4,"110":4,"112":0.125},"transport_units":0,"salary_modifier":1.0,"season":null},"112":{"building":"1","base_units_per_hour":14,"inputs":{"43":4,"51":1,"52":2},"transport_units":5,"salary_modifier":1.3,"season":null},"113":{"building":"c","base_units_per_hour":8,"inputs":{},"transport_units":0,"salary_modifier":1.2,"season":null},"114":{"building":"L","base_units_per_hour":5,"inputs":{"19":10,"20":2,"48":1},"transport_units":2,"salary_modifier":1.1,"season":null},"115":{"building":"F","base_units_per_hour":50,"inputs":{"2":16,"139":12},"transport_units":1,"salary_modifier":0.4,"season":null},"116":{"building":"F","base_units_per_hour":110,"inputs":{"2":4,"139":4},"transport_units":1,"salary_modifier":0.4,"season":null},"117":{"building":"F","base_units_per_hour":160,"inputs":{"2":2,"139":0.5},"transport_units":1,"salary_modifier":0.4,"season":null},"118":{"building":"P","base_units_per_hour":510,"inputs":{"2":0.5,"66":1},"transport_units":0.1,"salary_modifier":0.3,"season":null},"119":{"building":"i","base_units_per_hour":50,"inputs":{"118":10},"transport_units":1,"salary_modifier":1.1,"season":null},"120":{"building":"P","base_units_per_hour":350,"inputs":{"2":2,"66":5},"transport_units":0.2,"salary_modifier":0.3,"season":null},"121":{"building":"j","base_units_per_hour":30,"inputs":{"137":1},"transport_units":1,"salary_modifier":1.3,"season":null},"122":{"building":"k","base_units_per_hour":12,"inputs":{"117":1},"transport_units":1,"salary_modifier":1.1,"season":null},"123":{"building":"j","base_units_per_hour":15,"inputs":{"3":2,"135":2,"137":1},"transport_units":2,"salary_modifier":1.3,"season":null},"124":{"building":"6","base_units_per_hour":150,"inputs":{"4":5,"135":1},"transport_units":1,"salary_modifier":0.7,"season":null},"125":{"building":"6","base_units_per_hour":60,"inputs":{"3":8},"transport_units":1,"salary_modifier":0.7,"season":null},"126":{"building":"6","base_units_per_hour":120,"inputs":{"2":1,"120":3,"135":2},"transport_units":1,"salary_modifier":0.7,"season":null},"127":{"building":"k","base_units_per_hour":20,"inputs":{"8":1,"120":2,"122":1,"137":2},"transport_units":1,"salary_modifier":1.1,"season":null},"128":{"building":"k","base_units_per_hour":40,"inputs":{"9":2,"133":2},"transport_units":1,"salary_modifier":1.1,"season":null},"129":{"building":"m","base_units_per_hour":2,"inputs":{"7":4,"120":3,"121":0.5,"134":1,"141":0.5},"transport_units":2,"salary_modifier":1.9,"season":null},"130":{"building":"m","base_units_per_hour":6,"inputs":{"7":1,"122":0.5,"128":1,"138":1},"transport_units":2,"salary_modifier":1.9,"season":null},"131":{"building":"m","base_units_per_hour":4,"inputs":{"8":2,"121":1,"138":1,"141":0.5},"transport_units":2,"salary_modifier":1.9,"season":null},"132":{"building":"m","base_units_per_hour":2,"inputs":{"119":8,"124":1,"125":1,"126":2},"transport_units":2,"salary_modifier":1.9,"season":null},"133":{"building":"i","base_units_per_hour":190,"inputs":{"6":15},"transport_units":0.1,"salary_modifier":1.1,"season":null},"134":{"building":"k","base_units_per_hour":30,"inputs":{"117":0.5},"transport_units":1,"salary_modifier":1.1,"season":null},"135":{"building":"k","base_units_per_hour":90,"inputs":{"1":0.5,"72":1},"transport_units":1,"salary_modifier":1.1,"season":null},"136":{"building":"P","base_units_per_hour":210,"inputs":{"2":1,"66":1},"transport_units":0.1,"salary_modifier":0.3,"season":null},"137":{"building":"j","base_units_per_hour":30,"inputs":{"9":1,"133":2,"134":0.5},"transport_units":1,"salary_modifier":1.3,"season":null},"138":{"building":"m","base_units_per_hour":3,"inputs":{"2":0.5,"120":2,"134":0.5},"transport_units":2,"salary_modifier":1.9,"season":null},"139":{"building":"i","base_units_per_hour":620,"inputs":{"6":10,"120":0.5},"transport_units":1,"salary_modifier":1.1,"season":null},"140":{"building":"k","base_units_per_hour":7,"inputs":{"117":0.5,"135":1,"136":10},"transport_units":1,"salary_modifier":1.1,"season":null},"141":{"building":"k","base_units_per_hour":80,"inputs":{"1":1,"120":10},"transport_units":1,"salary_modifier":1.1,"season":null},"142":{"building":"m","base_units_per_hour":8,"inputs":{"120":5,"122":2,"141":0.5},"transport_units":2,"salary_modifier":1.9,"season":null},"143":{"building":"m","base_units_per_hour":7,"inputs":{"120":5,"133":4,"141":1},"transport_units":2,"salary_modifier":1.9,"season":null},"144":{"building":"Y","base_units_per_hour":420,"inputs":{"14":0.25,"18":0.125,"45":0.5},"transport_units":0.5,"salary_modifier":1.2,"season":"Xmas"},"145":{"building":"q","base_units_per_hour":11,"inputs":{},"transport_units":0,"salary_modifier":1.5,"season":null},"146":{"building":"P","base_units_per_hour":170,"inputs":{"2":8,"66":2},"transport_units":1,"salary_modifier":0.3,"season":null},"147":{"building":"L","base_units_per_hour":620,"inputs":{"21":0.5,"146":1},"transport_units":1,"salary_modifier":1.1,"season":"Halloween"},"148":{"building":"T","base_units_per_hour":160,"inputs":{"19":1,"41":4},"transport_units":1,"salary_modifier":0.4,"season":"Halloween"},"149":{"building":"m","base_units_per_hour":8,"inputs":{"121":0.5,"134":2,"146":10},"transport_units":2,"salary_modifier":1.9,"season":null},"150":{"building":"v","base_units_per_hour":11.7672277,"inputs":{"2":12},"transport_units":1,"salary_modifier":0.23,"season":"Xmas"},"151":{"building":"k","base_units_per_hour":8,"inputs":{"18":0.0625,"117":0.25,"135":0.25,"136":8},"transport_units":1,"salary_modifier":1.1,"season":"Easter"},"152":{"building":"k","base_units_per_hour":11,"inputs":{"117":0.5,"133":2,"134":1,"135":0.25},"transport_units":1,"salary_modifier":1.1,"season":"Ramadan"},"153":{"building":"k","base_units_per_hour":70,"inputs":{"117":2,"135":0.5,"140":0.0625},"transport_units":1,"salary_modifier":1.1,"season":"Summer"},"154":{"building":"k","base_units_per_hour":70,"inputs":{"3":4,"117":2,"135":0.5},"transport_units":1,"salary_modifier":1.1,"season":"Summer"},"155":{"building":"k","base_units_per_hour":25,"inputs":{"134":0.5,"135":0.75,"140":0.1},"transport_units":1,"salary_modifier":1.1,"season":"Easter"}};

// Retail model (pUt table) by economy state and kind.
const SIMCO_RETAIL_MODEL = {"0":{"1":{"building_levels_needed_per_unit_per_hour":0.00035971238877671166,"modeled_production_cost_per_unit":0.14892092895355866,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"2":{"building_levels_needed_per_unit_per_hour":0.0006472608791607003,"modeled_production_cost_per_unit":0.22826903427556022,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"3":{"building_levels_needed_per_unit_per_hour":0.007956656285975621,"modeled_production_cost_per_unit":1.3234742787740026,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":110},"4":{"building_levels_needed_per_unit_per_hour":0.008378244840992382,"modeled_production_cost_per_unit":1.3671086942182373,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":90},"5":{"building_levels_needed_per_unit_per_hour":0.009815984260809504,"modeled_production_cost_per_unit":1.6771922574517373,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":80},"6":{"building_levels_needed_per_unit_per_hour":0.0027023028010543172,"modeled_production_cost_per_unit":0.37645485987857846,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"7":{"building_levels_needed_per_unit_per_hour":0.093871423707193,"modeled_production_cost_per_unit":24.42435003892025,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":35},"8":{"building_levels_needed_per_unit_per_hour":0.021782310884529647,"modeled_production_cost_per_unit":6.560739232246618,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":110},"9":{"building_levels_needed_per_unit_per_hour":0.004686999747628333,"modeled_production_cost_per_unit":0.7041533150198044,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":340},"10":{"building_levels_needed_per_unit_per_hour":0.031939943947957385,"modeled_production_cost_per_unit":15.598165187108206,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"11":{"building_levels_needed_per_unit_per_hour":0.05480224882248012,"modeled_production_cost_per_unit":22.019145846634075,"modeled_store_wages":379.5,"modeled_units_sold_an_hour":103},"12":{"building_levels_needed_per_unit_per_hour":0.05453842856592886,"modeled_production_cost_per_unit":21.891720662719823,"modeled_store_wages":379.5,"modeled_units_sold_an_hour":105},"13":{"building_levels_needed_per_unit_per_hour":0.0005730652373388453,"modeled_production_cost_per_unit":0.20309675148108994,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"14":{"building_levels_needed_per_unit_per_hour":0.016392875165325393,"modeled_production_cost_per_unit":5.56686477028074,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"15":{"building_levels_needed_per_unit_per_hour":0.015923056630880176,"modeled_production_cost_per_unit":5.1145404810531385,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"16":{"building_levels_needed_per_unit_per_hour":0.00994982277483476,"modeled_production_cost_per_unit":3.920971747599134,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"17":{"building_levels_needed_per_unit_per_hour":0.020781366308401276,"modeled_production_cost_per_unit":7.383700103514156,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"18":{"building_levels_needed_per_unit_per_hour":0.029026865079174673,"modeled_production_cost_per_unit":10.53951717864706,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"19":{"building_levels_needed_per_unit_per_hour":0.012647511435159827,"modeled_production_cost_per_unit":6.018881701103188,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"20":{"building_levels_needed_per_unit_per_hour":0.16179322207042274,"modeled_production_cost_per_unit":61.47775538339865,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"21":{"building_levels_needed_per_unit_per_hour":0.07312251566905718,"modeled_production_cost_per_unit":27.68220829953111,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"22":{"building_levels_needed_per_unit_per_hour":0.11993003420185322,"modeled_production_cost_per_unit":43.502134337506796,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"23":{"building_levels_needed_per_unit_per_hour":0.16179245472568812,"modeled_production_cost_per_unit":60.11399294904886,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"24":{"building_levels_needed_per_unit_per_hour":0.8174552306259395,"modeled_production_cost_per_unit":306.0610153417686,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":2},"25":{"building_levels_needed_per_unit_per_hour":1.0082745504308024,"modeled_production_cost_per_unit":376.7145254694643,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":0.8},"26":{"building_levels_needed_per_unit_per_hour":1.5691405121121074,"modeled_production_cost_per_unit":592.6567143980969,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1.2},"27":{"building_levels_needed_per_unit_per_hour":0.7201712121519996,"modeled_production_cost_per_unit":272.96812469426237,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":2},"28":{"building_levels_needed_per_unit_per_hour":1.2225264120610222,"modeled_production_cost_per_unit":464.7056364772277,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1.8},"29":{"building_levels_needed_per_unit_per_hour":0.19176423856665117,"modeled_production_cost_per_unit":86.00626099714304,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"30":{"building_levels_needed_per_unit_per_hour":0.2703491840801648,"modeled_production_cost_per_unit":158.55979646301665,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"31":{"building_levels_needed_per_unit_per_hour":0.2973841024881812,"modeled_production_cost_per_unit":174.4157761093183,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"32":{"building_levels_needed_per_unit_per_hour":0.3717301281102266,"modeled_production_cost_per_unit":218.0197201366479,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"33":{"building_levels_needed_per_unit_per_hour":0.23980825918447443,"modeled_production_cost_per_unit":99.28061930237241,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"34":{"building_levels_needed_per_unit_per_hour":0.19620675751457,"modeled_production_cost_per_unit":81.22959761103198,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"35":{"building_levels_needed_per_unit_per_hour":0.15651794867799013,"modeled_production_cost_per_unit":91.7977768996412,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"40":{"building_levels_needed_per_unit_per_hour":0.005601575818940184,"modeled_production_cost_per_unit":0.7571683838709796,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"41":{"building_levels_needed_per_unit_per_hour":0.015601353020668004,"modeled_production_cost_per_unit":2.2205691778690246,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"42":{"building_levels_needed_per_unit_per_hour":0.008453451433618569,"modeled_production_cost_per_unit":2.7054472790506323,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"43":{"building_levels_needed_per_unit_per_hour":0.017126315192031748,"modeled_production_cost_per_unit":6.17403432021729,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"44":{"building_levels_needed_per_unit_per_hour":0.001437739564446382,"modeled_production_cost_per_unit":0.49609673908957386,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"45":{"building_levels_needed_per_unit_per_hour":0.01786349532792241,"modeled_production_cost_per_unit":7.197232184577424,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"46":{"building_levels_needed_per_unit_per_hour":0.09020809678160922,"modeled_production_cost_per_unit":13.99074899295244,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"47":{"building_levels_needed_per_unit_per_hour":0.6104290342564718,"modeled_production_cost_per_unit":231.60891452504933,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"48":{"building_levels_needed_per_unit_per_hour":0.28244504250558594,"modeled_production_cost_per_unit":113.29493477503979,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"49":{"building_levels_needed_per_unit_per_hour":1.5258723596765205,"modeled_production_cost_per_unit":472.3582396556638,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"50":{"building_levels_needed_per_unit_per_hour":0.45565133321003354,"modeled_production_cost_per_unit":156.2695343392206,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"51":{"building_levels_needed_per_unit_per_hour":1.0841078526883412,"modeled_production_cost_per_unit":400.2431000828141,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"52":{"building_levels_needed_per_unit_per_hour":0.7308140591684127,"modeled_production_cost_per_unit":310.8250747345954,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"53":{"building_levels_needed_per_unit_per_hour":4.560052235449811,"modeled_production_cost_per_unit":1687.8849361990797,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":2},"54":{"building_levels_needed_per_unit_per_hour":8.788636563235729,"modeled_production_cost_per_unit":3197.2704512105124,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":0.5},"55":{"building_levels_needed_per_unit_per_hour":2.9467500182603947,"modeled_production_cost_per_unit":1128.4344845949863,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":2},"56":{"building_levels_needed_per_unit_per_hour":5.752700571774589,"modeled_production_cost_per_unit":2163.8843446509118,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":0.5},"57":{"building_levels_needed_per_unit_per_hour":6.89809996565229,"modeled_production_cost_per_unit":2800.8186015539704,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":1},"58":{"building_levels_needed_per_unit_per_hour":0.2145518064862712,"modeled_production_cost_per_unit":118.43259718042171,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"59":{"building_levels_needed_per_unit_per_hour":0.13536299192940082,"modeled_production_cost_per_unit":60.71030188033625,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"60":{"building_levels_needed_per_unit_per_hour":0.02147551883013843,"modeled_production_cost_per_unit":3.031204059575944,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":25},"61":{"building_levels_needed_per_unit_per_hour":0.059706390575262266,"modeled_production_cost_per_unit":9.0442889484398,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":20},"62":{"building_levels_needed_per_unit_per_hour":0.0595893971700014,"modeled_production_cost_per_unit":10.562846754036281,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":45},"63":{"building_levels_needed_per_unit_per_hour":0.10267849505389884,"modeled_production_cost_per_unit":16.566368979138637,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":30},"64":{"building_levels_needed_per_unit_per_hour":0.14967121715111928,"modeled_production_cost_per_unit":22.967675422490018,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":20},"65":{"building_levels_needed_per_unit_per_hour":0.018266278731175024,"modeled_production_cost_per_unit":6.794271587953286,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":30},"66":{"building_levels_needed_per_unit_per_hour":0.0011666052658007827,"modeled_production_cost_per_unit":0.1368713983386238,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"67":{"building_levels_needed_per_unit_per_hour":0.01580596186052483,"modeled_production_cost_per_unit":6.012056632869996,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":400},"68":{"building_levels_needed_per_unit_per_hour":0.0480293825327823,"modeled_production_cost_per_unit":17.326584414397228,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"69":{"building_levels_needed_per_unit_per_hour":9.651097492574104,"modeled_production_cost_per_unit":3484.03837109075,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"70":{"building_levels_needed_per_unit_per_hour":1.171979187382826,"modeled_production_cost_per_unit":414.50045675944665,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":3},"71":{"building_levels_needed_per_unit_per_hour":2.4362710363814073,"modeled_production_cost_per_unit":874.2521322995151,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":2},"72":{"building_levels_needed_per_unit_per_hour":0.004623471772874365,"modeled_production_cost_per_unit":0.9784896816680227,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"73":{"building_levels_needed_per_unit_per_hour":0.06909270830709047,"modeled_production_cost_per_unit":16.546109282630642,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"74":{"building_levels_needed_per_unit_per_hour":0.024404598446938926,"modeled_production_cost_per_unit":11.8847750515231,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"75":{"building_levels_needed_per_unit_per_hour":0.007091317840588088,"modeled_production_cost_per_unit":3.429813665615728,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"76":{"building_levels_needed_per_unit_per_hour":0.0702197573038314,"modeled_production_cost_per_unit":33.02304416068427,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"77":{"building_levels_needed_per_unit_per_hour":3.07913947623342,"modeled_production_cost_per_unit":1479.4815628903875,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"78":{"building_levels_needed_per_unit_per_hour":2.361869304691623,"modeled_production_cost_per_unit":1107.9873463098074,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"79":{"building_levels_needed_per_unit_per_hour":1.2113998066238363,"modeled_production_cost_per_unit":447.63822694155067,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"80":{"building_levels_needed_per_unit_per_hour":6.450771670973834,"modeled_production_cost_per_unit":2532.206502203341,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"81":{"building_levels_needed_per_unit_per_hour":6.979904573476434,"modeled_production_cost_per_unit":2706.1701510848534,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"82":{"building_levels_needed_per_unit_per_hour":1.8186262240734092,"modeled_production_cost_per_unit":807.9473834625043,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"83":{"building_levels_needed_per_unit_per_hour":0.03788662889523503,"modeled_production_cost_per_unit":18.27249498392215,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"84":{"building_levels_needed_per_unit_per_hour":11.121256546092946,"modeled_production_cost_per_unit":5211.376788985771,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"85":{"building_levels_needed_per_unit_per_hour":8.869272319897402,"modeled_production_cost_per_unit":4481.64655488864,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"86":{"building_levels_needed_per_unit_per_hour":13.494728570201662,"modeled_production_cost_per_unit":5779.008209684527,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"87":{"building_levels_needed_per_unit_per_hour":0.715367012707723,"modeled_production_cost_per_unit":284.71378285964937,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"88":{"building_levels_needed_per_unit_per_hour":15.186187554961595,"modeled_production_cost_per_unit":5981.438615190975,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"89":{"building_levels_needed_per_unit_per_hour":6.047645272750748,"modeled_production_cost_per_unit":2499.5926723132065,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"90":{"building_levels_needed_per_unit_per_hour":124.45655901448232,"modeled_production_cost_per_unit":53039.08408929955,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"91":{"building_levels_needed_per_unit_per_hour":134.69169576712605,"modeled_production_cost_per_unit":58557.42174864268,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"92":{"building_levels_needed_per_unit_per_hour":760.5212233786567,"modeled_production_cost_per_unit":339396.4018208805,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"93":{"building_levels_needed_per_unit_per_hour":192.55246446317497,"modeled_production_cost_per_unit":84956.74362741587,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"94":{"building_levels_needed_per_unit_per_hour":957.1712811400706,"modeled_production_cost_per_unit":427463.2187616599,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"95":{"building_levels_needed_per_unit_per_hour":262.3844933110772,"modeled_production_cost_per_unit":117914.49282217186,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"96":{"building_levels_needed_per_unit_per_hour":91.33107300357611,"modeled_production_cost_per_unit":41489.74045268213,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"97":{"building_levels_needed_per_unit_per_hour":37.652943523072466,"modeled_production_cost_per_unit":17513.118609185498,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"98":{"building_levels_needed_per_unit_per_hour":1.0448969794204614,"modeled_production_cost_per_unit":420.8201217791812,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1},"99":{"building_levels_needed_per_unit_per_hour":62.00401265930539,"modeled_production_cost_per_unit":26875.980514202518,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"100":{"building_levels_needed_per_unit_per_hour":1094.4789502092506,"modeled_production_cost_per_unit":487374.40669411514,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"101":{"building_levels_needed_per_unit_per_hour":0.26907811342796484,"modeled_production_cost_per_unit":94.29300320910632,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"102":{"building_levels_needed_per_unit_per_hour":0.0031827458286481517,"modeled_production_cost_per_unit":1.1651455145971734,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":80},"103":{"building_levels_needed_per_unit_per_hour":0.009120622021295741,"modeled_production_cost_per_unit":3.1374566263259,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":60},"104":{"building_levels_needed_per_unit_per_hour":0.0013048634241621833,"modeled_production_cost_per_unit":0.4097826147199488,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"105":{"building_levels_needed_per_unit_per_hour":0.002002129754147992,"modeled_production_cost_per_unit":0.6518684314472183,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"106":{"building_levels_needed_per_unit_per_hour":0.01651424978952973,"modeled_production_cost_per_unit":2.3704627396742812,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"107":{"building_levels_needed_per_unit_per_hour":0.025575245849786113,"modeled_production_cost_per_unit":10.155587208610278,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"108":{"building_levels_needed_per_unit_per_hour":0.0161717325913024,"modeled_production_cost_per_unit":5.007986887264768,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":120},"109":{"building_levels_needed_per_unit_per_hour":0.13044007850686368,"modeled_production_cost_per_unit":54.61080455081742,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":30},"110":{"building_levels_needed_per_unit_per_hour":0.24475197927581513,"modeled_production_cost_per_unit":93.70469910367272,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":40},"111":{"building_levels_needed_per_unit_per_hour":3.2746640254695074,"modeled_production_cost_per_unit":1251.5039454899588,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"112":{"building_levels_needed_per_unit_per_hour":2.7786105791361364,"modeled_production_cost_per_unit":1120.309039116139,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"113":{"building_levels_needed_per_unit_per_hour":0.26978429158253375,"modeled_production_cost_per_unit":111.69069671516897,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"114":{"building_levels_needed_per_unit_per_hour":1.1373568596487593,"modeled_production_cost_per_unit":450.0799357108209,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"115":{"building_levels_needed_per_unit_per_hour":0.4632014786361744,"modeled_production_cost_per_unit":76.25805714851508,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"116":{"building_levels_needed_per_unit_per_hour":0.15667036680489477,"modeled_production_cost_per_unit":25.547332274047974,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"117":{"building_levels_needed_per_unit_per_hour":0.02716312370500713,"modeled_production_cost_per_unit":4.447784327589622,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"118":{"building_levels_needed_per_unit_per_hour":0.0038668378537599253,"modeled_production_cost_per_unit":0.49698423783360896,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"119":{"building_levels_needed_per_unit_per_hour":0.07915340440267221,"modeled_production_cost_per_unit":20.333909694131275,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":100},"120":{"building_levels_needed_per_unit_per_hour":0.010590596932105841,"modeled_production_cost_per_unit":1.499320615679024,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"121":{"building_levels_needed_per_unit_per_hour":0.3010036854630962,"modeled_production_cost_per_unit":102.80449463965789,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"122":{"building_levels_needed_per_unit_per_hour":0.19585073147614443,"modeled_production_cost_per_unit":68.46473147673622,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":30},"123":{"building_levels_needed_per_unit_per_hour":0.44821271146853675,"modeled_production_cost_per_unit":159.03103379479182,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"124":{"building_levels_needed_per_unit_per_hour":0.07962872841025133,"modeled_production_cost_per_unit":18.945949161708363,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"125":{"building_levels_needed_per_unit_per_hour":0.08975948829249263,"modeled_production_cost_per_unit":16.89245070832409,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"126":{"building_levels_needed_per_unit_per_hour":0.10006218868465078,"modeled_production_cost_per_unit":27.05564531910737,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"127":{"building_levels_needed_per_unit_per_hour":0.7886227809604395,"modeled_production_cost_per_unit":253.23826071143023,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"128":{"building_levels_needed_per_unit_per_hour":0.1623572742082658,"modeled_production_cost_per_unit":39.99338778998053,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"129":{"building_levels_needed_per_unit_per_hour":2.3949330469904724,"modeled_production_cost_per_unit":1301.8137012401812,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"130":{"building_levels_needed_per_unit_per_hour":2.106519892672926,"modeled_production_cost_per_unit":1223.6913011426147,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"131":{"building_levels_needed_per_unit_per_hour":2.444440664728491,"modeled_production_cost_per_unit":1438.0083529777407,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"132":{"building_levels_needed_per_unit_per_hour":2.693072531528546,"modeled_production_cost_per_unit":1360.6340543764206,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"133":{"building_levels_needed_per_unit_per_hour":0.051188496190833946,"modeled_production_cost_per_unit":9.689998507598462,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"134":{"building_levels_needed_per_unit_per_hour":0.08105660496095848,"modeled_production_cost_per_unit":27.830671023453462,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"135":{"building_levels_needed_per_unit_per_hour":0.02729500900341436,"modeled_production_cost_per_unit":9.588543099364351,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"136":{"building_levels_needed_per_unit_per_hour":0.007585614219595696,"modeled_production_cost_per_unit":0.962516358338825,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"137":{"building_levels_needed_per_unit_per_hour":0.22429799003643594,"modeled_production_cost_per_unit":68.40199024080067,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"138":{"building_levels_needed_per_unit_per_hour":1.18892159494102,"modeled_production_cost_per_unit":755.7035021369716,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"139":{"building_levels_needed_per_unit_per_hour":0.03558324791732778,"modeled_production_cost_per_unit":5.753246593382974,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"140":{"building_levels_needed_per_unit_per_hour":0.4059114692309673,"modeled_production_cost_per_unit":131.18093681651303,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"141":{"building_levels_needed_per_unit_per_hour":0.13156882287550573,"modeled_production_cost_per_unit":24.744669158115787,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"142":{"building_levels_needed_per_unit_per_hour":0.9330220346093517,"modeled_production_cost_per_unit":433.8016721897065,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"143":{"building_levels_needed_per_unit_per_hour":0.8722279929379774,"modeled_production_cost_per_unit":387.57643378551154,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"144":{"building_levels_needed_per_unit_per_hour":0.021797073001285274,"modeled_production_cost_per_unit":8.435213774383472,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":70},"145":{"building_levels_needed_per_unit_per_hour":0.23781575473213756,"modeled_production_cost_per_unit":123.06965307388118,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"146":{"building_levels_needed_per_unit_per_hour":0.014641104010023547,"modeled_production_cost_per_unit":2.837830037953344,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":50},"147":{"building_levels_needed_per_unit_per_hour":0.054467283285283837,"modeled_production_cost_per_unit":17.917971874476574,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":40},"148":{"building_levels_needed_per_unit_per_hour":0.08312990150585367,"modeled_production_cost_per_unit":16.015781374926302,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":12},"149":{"building_levels_needed_per_unit_per_hour":0.881609268312481,"modeled_production_cost_per_unit":412.44516132505004,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"150":{"modeled_store_wages":265.65,"quality":{"0":{"building_levels_needed_per_unit_per_hour":0.9941841180091202,"modeled_production_cost_per_unit":81.62062060639829,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":5},"1":{"building_levels_needed_per_unit_per_hour":2.9527268304870873,"modeled_production_cost_per_unit":242.41324320100298,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":2.5},"2":{"building_levels_needed_per_unit_per_hour":6.820103049542564,"modeled_production_cost_per_unit":559.9174573598923,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":1.25},"3":{"building_levels_needed_per_unit_per_hour":14.4653789170327,"modeled_production_cost_per_unit":1187.5800298230952,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.625},"4":{"building_levels_needed_per_unit_per_hour":29.586919351951416,"modeled_production_cost_per_unit":2429.029669246413,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.3125},"5":{"building_levels_needed_per_unit_per_hour":59.501919462845855,"modeled_production_cost_per_unit":4884.994143292937,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.15625},"6":{"building_levels_needed_per_unit_per_hour":118.68570000792876,"modeled_production_cost_per_unit":9743.869687991828,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.078125},"7":{"building_levels_needed_per_unit_per_hour":235.77076358586285,"modeled_production_cost_per_unit":19356.330176807358,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.0390625},"8":{"building_levels_needed_per_unit_per_hour":467.3858375584476,"modeled_production_cost_per_unit":38371.486159479966,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.01953125},"9":{"building_levels_needed_per_unit_per_hour":925.5158209782302,"modeled_production_cost_per_unit":75983.08434111437,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.009765625},"10":{"building_levels_needed_per_unit_per_hour":1831.5854006082022,"modeled_production_cost_per_unit":150369.6693431676,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.0048828125},"11":{"building_levels_needed_per_unit_per_hour":3623.353727290139,"modeled_production_cost_per_unit":297470.43283104885,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.00244140625},"12":{"building_levels_needed_per_unit_per_hour":7166.1586573391805,"modeled_production_cost_per_unit":588327.9629805675,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.001220703125}}},"151":{"building_levels_needed_per_unit_per_hour":0.32914503765802516,"modeled_production_cost_per_unit":107.89335327083445,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":30},"152":{"building_levels_needed_per_unit_per_hour":0.38786175628722414,"modeled_production_cost_per_unit":121.66836559453718,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":40},"153":{"building_levels_needed_per_unit_per_hour":0.12226109435656624,"modeled_production_cost_per_unit":32.862982552890024,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":22},"154":{"building_levels_needed_per_unit_per_hour":0.1287182526735332,"modeled_production_cost_per_unit":29.95807111695399,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":18},"155":{"building_levels_needed_per_unit_per_hour":0.18256075788628257,"modeled_production_cost_per_unit":64.95297114949169,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":70}},"1":{"1":{"building_levels_needed_per_unit_per_hour":0.0003895681864071938,"modeled_production_cost_per_unit":0.1612812291725782,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"2":{"building_levels_needed_per_unit_per_hour":0.0006927577303864013,"modeled_production_cost_per_unit":0.24437745795572777,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"3":{"building_levels_needed_per_unit_per_hour":0.008217493995122272,"modeled_production_cost_per_unit":1.3858094303634345,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":110},"4":{"building_levels_needed_per_unit_per_hour":0.008647570615670862,"modeled_production_cost_per_unit":1.4303223605902136,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":90},"5":{"building_levels_needed_per_unit_per_hour":0.010146722009585872,"modeled_production_cost_per_unit":1.7581615627211524,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":80},"6":{"building_levels_needed_per_unit_per_hour":0.002776188816924674,"modeled_production_cost_per_unit":0.3909417622681449,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"7":{"building_levels_needed_per_unit_per_hour":0.09873545210512771,"modeled_production_cost_per_unit":26.107063782608222,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":35},"8":{"building_levels_needed_per_unit_per_hour":0.02309206140870684,"modeled_production_cost_per_unit":7.046581956294532,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":110},"9":{"building_levels_needed_per_unit_per_hour":0.004825017092868805,"modeled_production_cost_per_unit":0.7292769680471267,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":340},"10":{"building_levels_needed_per_unit_per_hour":0.035091282876724146,"modeled_production_cost_per_unit":17.151731206376134,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"11":{"building_levels_needed_per_unit_per_hour":0.05923092127223874,"modeled_production_cost_per_unit":24.00011652274248,"modeled_store_wages":379.5,"modeled_units_sold_an_hour":103},"12":{"building_levels_needed_per_unit_per_hour":0.05894138193606232,"modeled_production_cost_per_unit":23.86026902336927,"modeled_store_wages":379.5,"modeled_units_sold_an_hour":105},"13":{"building_levels_needed_per_unit_per_hour":0.0006136673297947944,"modeled_production_cost_per_unit":0.21874175863532477,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"14":{"building_levels_needed_per_unit_per_hour":0.01750234326356938,"modeled_production_cost_per_unit":5.959031259598084,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"15":{"building_levels_needed_per_unit_per_hour":0.01694048982229516,"modeled_production_cost_per_unit":5.4548090892767025,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"16":{"building_levels_needed_per_unit_per_hour":0.01073484167488349,"modeled_production_cost_per_unit":4.235145999073738,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"17":{"building_levels_needed_per_unit_per_hour":0.02225507513773714,"modeled_production_cost_per_unit":7.926662255503538,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"18":{"building_levels_needed_per_unit_per_hour":0.031131902327128647,"modeled_production_cost_per_unit":11.330053866277764,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"19":{"building_levels_needed_per_unit_per_hour":0.013861944464545807,"modeled_production_cost_per_unit":6.601446467448817,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"20":{"building_levels_needed_per_unit_per_hour":0.17408164523862016,"modeled_production_cost_per_unit":66.18993994261048,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"21":{"building_levels_needed_per_unit_per_hour":0.07865675647379852,"modeled_production_cost_per_unit":29.814921072905186,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"22":{"building_levels_needed_per_unit_per_hour":0.12861564724234822,"modeled_production_cost_per_unit":46.73308309140033,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"23":{"building_levels_needed_per_unit_per_hour":0.1738051384686086,"modeled_production_cost_per_unit":64.6888629290434,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"24":{"building_levels_needed_per_unit_per_hour":0.8786144000373325,"modeled_production_cost_per_unit":329.33500966377494,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":2},"25":{"building_levels_needed_per_unit_per_hour":1.0835514408330698,"modeled_production_cost_per_unit":405.3539264590962,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":0.8},"26":{"building_levels_needed_per_unit_per_hour":1.6876114585927768,"modeled_production_cost_per_unit":638.1754481232036,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1.2},"27":{"building_levels_needed_per_unit_per_hour":0.774758363447735,"modeled_production_cost_per_unit":294.1621171806931,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":2},"28":{"building_levels_needed_per_unit_per_hour":1.3154602064174634,"modeled_production_cost_per_unit":500.8252761109699,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1.8},"29":{"building_levels_needed_per_unit_per_hour":0.20906502387778717,"modeled_production_cost_per_unit":93.76566320918754,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"30":{"building_levels_needed_per_unit_per_hour":0.30267846389621533,"modeled_production_cost_per_unit":177.52091907513025,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"31":{"building_levels_needed_per_unit_per_hour":0.33294631028583677,"modeled_production_cost_per_unit":195.27301098264326,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"32":{"building_levels_needed_per_unit_per_hour":0.416182887857296,"modeled_production_cost_per_unit":244.0912637283041,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"33":{"building_levels_needed_per_unit_per_hour":0.2597121242714625,"modeled_production_cost_per_unit":107.52081944838548,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"34":{"building_levels_needed_per_unit_per_hour":0.21249173804028748,"modeled_production_cost_per_unit":87.97157954867903,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"35":{"building_levels_needed_per_unit_per_hour":0.17523490015044044,"modeled_production_cost_per_unit":102.77526893823331,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"40":{"building_levels_needed_per_unit_per_hour":0.005750067035781922,"modeled_production_cost_per_unit":0.7850766743502376,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"41":{"building_levels_needed_per_unit_per_hour":0.016036965472801666,"modeled_production_cost_per_unit":2.3037569015196806,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"42":{"building_levels_needed_per_unit_per_hour":0.008991564229600466,"modeled_production_cost_per_unit":2.8845827576236185,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"43":{"building_levels_needed_per_unit_per_hour":0.018359155160839396,"modeled_production_cost_per_unit":6.634071518004573,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"44":{"building_levels_needed_per_unit_per_hour":0.0015366670044376723,"modeled_production_cost_per_unit":0.5316409126731829,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"45":{"building_levels_needed_per_unit_per_hour":0.019305341775841752,"modeled_production_cost_per_unit":7.783333040870458,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"46":{"building_levels_needed_per_unit_per_hour":0.09295673918305337,"modeled_production_cost_per_unit":14.557519454523423,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"47":{"building_levels_needed_per_unit_per_hour":0.6567250288328685,"modeled_production_cost_per_unit":249.37310556447778,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"48":{"building_levels_needed_per_unit_per_hour":0.30517556532849976,"modeled_production_cost_per_unit":122.88732430327396,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"49":{"building_levels_needed_per_unit_per_hour":1.620053937111845,"modeled_production_cost_per_unit":506.084641749638,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"50":{"building_levels_needed_per_unit_per_hour":0.48687874681198523,"modeled_production_cost_per_unit":168.16425278196093,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"51":{"building_levels_needed_per_unit_per_hour":1.1640925592728224,"modeled_production_cost_per_unit":430.7417714245457,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"52":{"building_levels_needed_per_unit_per_hour":0.7933925097425543,"modeled_production_cost_per_unit":339.47164501709165,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"53":{"building_levels_needed_per_unit_per_hour":4.897457779940566,"modeled_production_cost_per_unit":1817.5537839187427,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":2},"54":{"building_levels_needed_per_unit_per_hour":9.427646261288189,"modeled_production_cost_per_unit":3441.633210109271,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":0.5},"55":{"building_levels_needed_per_unit_per_hour":3.172768281418329,"modeled_production_cost_per_unit":1219.8990021740833,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":2},"56":{"building_levels_needed_per_unit_per_hour":6.186137630842201,"modeled_production_cost_per_unit":2339.553506039372,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":0.5},"57":{"building_levels_needed_per_unit_per_hour":7.460707968859187,"modeled_production_cost_per_unit":3045.215378262768,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":1},"58":{"building_levels_needed_per_unit_per_hour":0.23861786719825268,"modeled_production_cost_per_unit":131.71706269343548,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"59":{"building_levels_needed_per_unit_per_hour":0.14757531097255566,"modeled_production_cost_per_unit":66.1875269711912,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"60":{"building_levels_needed_per_unit_per_hour":0.022069348330737128,"modeled_production_cost_per_unit":3.136225735914774,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":25},"61":{"building_levels_needed_per_unit_per_hour":0.06148171668974752,"modeled_production_cost_per_unit":9.394549459952708,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":20},"62":{"building_levels_needed_per_unit_per_hour":0.0616774897944069,"modeled_production_cost_per_unit":11.127709656118052,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":45},"63":{"building_levels_needed_per_unit_per_hour":0.10593777598939177,"modeled_production_cost_per_unit":17.286602160066415,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":30},"64":{"building_levels_needed_per_unit_per_hour":0.15418093353842224,"modeled_production_cost_per_unit":23.87120299919537,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":20},"65":{"building_levels_needed_per_unit_per_hour":0.019632049806918853,"modeled_production_cost_per_unit":7.3977210046962965,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":30},"66":{"building_levels_needed_per_unit_per_hour":0.001193339667654275,"modeled_production_cost_per_unit":0.140778358888291,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"67":{"building_levels_needed_per_unit_per_hour":0.01700874955079077,"modeled_production_cost_per_unit":6.484413034180247,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":400},"68":{"building_levels_needed_per_unit_per_hour":0.05148923616393041,"modeled_production_cost_per_unit":18.618214607918375,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"69":{"building_levels_needed_per_unit_per_hour":10.346821519077272,"modeled_production_cost_per_unit":3743.918276108228,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"70":{"building_levels_needed_per_unit_per_hour":1.254733304893077,"modeled_production_cost_per_unit":445.2390620197452,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":3},"71":{"building_levels_needed_per_unit_per_hour":2.6108349112010596,"modeled_production_cost_per_unit":939.3094443646374,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":2},"72":{"building_levels_needed_per_unit_per_hour":0.004817200713909978,"modeled_production_cost_per_unit":1.033879075757962,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"73":{"building_levels_needed_per_unit_per_hour":0.07237286758847418,"modeled_production_cost_per_unit":17.527308799208352,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"74":{"building_levels_needed_per_unit_per_hour":0.026805422390552103,"modeled_production_cost_per_unit":13.065399941247822,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"75":{"building_levels_needed_per_unit_per_hour":0.007783784845180185,"modeled_production_cost_per_unit":3.7663921354828185,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"76":{"building_levels_needed_per_unit_per_hour":0.07687908575171126,"modeled_production_cost_per_unit":36.179183177834226,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"77":{"building_levels_needed_per_unit_per_hour":3.377841893964666,"modeled_production_cost_per_unit":1624.6882461884995,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"78":{"building_levels_needed_per_unit_per_hour":2.5853455324409946,"modeled_production_cost_per_unit":1214.3491020673948,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"79":{"building_levels_needed_per_unit_per_hour":1.3008169540618206,"modeled_production_cost_per_unit":481.3289314736296,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"80":{"building_levels_needed_per_unit_per_hour":6.958578989164872,"modeled_production_cost_per_unit":2744.1903150234416,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"81":{"building_levels_needed_per_unit_per_hour":7.5224487860599885,"modeled_production_cost_per_unit":2931.119260108793,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"82":{"building_levels_needed_per_unit_per_hour":1.981899993722968,"modeled_production_cost_per_unit":889.0032512541426,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"83":{"building_levels_needed_per_unit_per_hour":0.04157571963897262,"modeled_production_cost_per_unit":20.065052487924447,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"84":{"building_levels_needed_per_unit_per_hour":12.172489232956814,"modeled_production_cost_per_unit":5712.947822616763,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"85":{"building_levels_needed_per_unit_per_hour":9.77785120499478,"modeled_production_cost_per_unit":4961.925962896368,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"86":{"building_levels_needed_per_unit_per_hour":14.658606173379441,"modeled_production_cost_per_unit":6315.799406152318,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"87":{"building_levels_needed_per_unit_per_hour":0.7724649310347518,"modeled_production_cost_per_unit":308.5540630779644,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"88":{"building_levels_needed_per_unit_per_hour":16.385615384029467,"modeled_production_cost_per_unit":6481.116871033805,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"89":{"building_levels_needed_per_unit_per_hour":6.550116799348526,"modeled_production_cost_per_unit":2721.6946570060445,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"90":{"building_levels_needed_per_unit_per_hour":135.12407942981028,"modeled_production_cost_per_unit":57809.529242414545,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"91":{"building_levels_needed_per_unit_per_hour":146.4827870434139,"modeled_production_cost_per_unit":63971.32521944506,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"92":{"building_levels_needed_per_unit_per_hour":828.9320060013681,"modeled_production_cost_per_unit":371522.42084055237,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"93":{"building_levels_needed_per_unit_per_hour":209.67178857161454,"modeled_production_cost_per_unit":92944.80504460703,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"94":{"building_levels_needed_per_unit_per_hour":1043.3463637988102,"modeled_production_cost_per_unit":468066.8359275615,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"95":{"building_levels_needed_per_unit_per_hour":286.1840844922776,"modeled_production_cost_per_unit":129421.73354727181,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"96":{"building_levels_needed_per_unit_per_hour":99.70501453558225,"modeled_production_cost_per_unit":45536.191330114205,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"97":{"building_levels_needed_per_unit_per_hour":41.186777401805664,"modeled_production_cost_per_unit":19211.02508482617,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"98":{"building_levels_needed_per_unit_per_hour":1.1293732190169494,"modeled_production_cost_per_unit":456.9590044458487,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1},"99":{"building_levels_needed_per_unit_per_hour":67.4274892656665,"modeled_production_cost_per_unit":29489.08364542424,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"100":{"building_levels_needed_per_unit_per_hour":1192.7192877589114,"modeled_production_cost_per_unit":533533.8070013912,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"101":{"building_levels_needed_per_unit_per_hour":0.2878856076980508,"modeled_production_cost_per_unit":101.09473647925276,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"102":{"building_levels_needed_per_unit_per_hour":0.003415339593778958,"modeled_production_cost_per_unit":1.2512595715460795,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":80},"103":{"building_levels_needed_per_unit_per_hour":0.009745984419983037,"modeled_production_cost_per_unit":3.3592180214001557,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":60},"104":{"building_levels_needed_per_unit_per_hour":0.0013863190174904626,"modeled_production_cost_per_unit":0.43638445855156044,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"105":{"building_levels_needed_per_unit_per_hour":0.002131869643570253,"modeled_production_cost_per_unit":0.6959168410737753,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"106":{"building_levels_needed_per_unit_per_hour":0.016979847263696703,"modeled_production_cost_per_unit":2.4653900265216233,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"107":{"building_levels_needed_per_unit_per_hour":0.0276109016962989,"modeled_production_cost_per_unit":10.99514427518313,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"108":{"building_levels_needed_per_unit_per_hour":0.017176103717141112,"modeled_production_cost_per_unit":5.428119994457215,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":120},"109":{"building_levels_needed_per_unit_per_hour":0.1414072759065603,"modeled_production_cost_per_unit":59.345257310556754,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":30},"110":{"building_levels_needed_per_unit_per_hour":0.26350740210429063,"modeled_production_cost_per_unit":101.15883912297762,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":40},"111":{"building_levels_needed_per_unit_per_hour":3.525184687829361,"modeled_production_cost_per_unit":1351.3528745519184,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"112":{"building_levels_needed_per_unit_per_hour":3.003512791296535,"modeled_production_cost_per_unit":1216.591915995765,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"113":{"building_levels_needed_per_unit_per_hour":0.2921761398053953,"modeled_production_cost_per_unit":120.96092187943366,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"114":{"building_levels_needed_per_unit_per_hour":1.2275071140565947,"modeled_production_cost_per_unit":486.57244362623067,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"115":{"building_levels_needed_per_unit_per_hour":0.4782290677152668,"modeled_production_cost_per_unit":79.83152692280328,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"116":{"building_levels_needed_per_unit_per_hour":0.1617032831221393,"modeled_production_cost_per_unit":26.72865574200417,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"117":{"building_levels_needed_per_unit_per_hour":0.028038477701024404,"modeled_production_cost_per_unit":4.644175593378594,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"118":{"building_levels_needed_per_unit_per_hour":0.003964170070253748,"modeled_production_cost_per_unit":0.513897821987704,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"119":{"building_levels_needed_per_unit_per_hour":0.0831965820630771,"modeled_production_cost_per_unit":21.668055696201822,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":100},"120":{"building_levels_needed_per_unit_per_hour":0.010884986039264744,"modeled_production_cost_per_unit":1.558288637215739,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"121":{"building_levels_needed_per_unit_per_hour":0.3215916763639164,"modeled_production_cost_per_unit":111.10484999328038,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"122":{"building_levels_needed_per_unit_per_hour":0.20951715003660626,"modeled_production_cost_per_unit":73.5153317447319,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":30},"123":{"building_levels_needed_per_unit_per_hour":0.48007095614232465,"modeled_production_cost_per_unit":171.9774151587316,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"124":{"building_levels_needed_per_unit_per_hour":0.08338665867769919,"modeled_production_cost_per_unit":20.09088128559387,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"125":{"building_levels_needed_per_unit_per_hour":0.09308911316302905,"modeled_production_cost_per_unit":17.69129787320276,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"126":{"building_levels_needed_per_unit_per_hour":0.10544057868625505,"modeled_production_cost_per_unit":28.81633560579997,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"127":{"building_levels_needed_per_unit_per_hour":0.8391977205507947,"modeled_production_cost_per_unit":272.1983540854805,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"128":{"building_levels_needed_per_unit_per_hour":0.17030292216285742,"modeled_production_cost_per_unit":42.54766811076815,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"129":{"building_levels_needed_per_unit_per_hour":2.661019290483073,"modeled_production_cost_per_unit":1464.6718224271067,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"130":{"building_levels_needed_per_unit_per_hour":2.3570040173857527,"modeled_production_cost_per_unit":1380.694744516906,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"131":{"building_levels_needed_per_unit_per_hour":2.7388443758727177,"modeled_production_cost_per_unit":1623.0358321055742,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"132":{"building_levels_needed_per_unit_per_hour":2.9707149489812257,"modeled_production_cost_per_unit":1525.8676015591511,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"133":{"building_levels_needed_per_unit_per_hour":0.05310464313822265,"modeled_production_cost_per_unit":10.21388366463396,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"134":{"building_levels_needed_per_unit_per_hour":0.08661070778474494,"modeled_production_cost_per_unit":29.87055025723062,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"135":{"building_levels_needed_per_unit_per_hour":0.029209141118524483,"modeled_production_cost_per_unit":10.297340510524693,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"136":{"building_levels_needed_per_unit_per_hour":0.007774051131741621,"modeled_production_cost_per_unit":0.9945590282820665,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"137":{"building_levels_needed_per_unit_per_hour":0.23796566681280146,"modeled_production_cost_per_unit":73.59858470960538,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"138":{"building_levels_needed_per_unit_per_hour":1.3439452803450094,"modeled_production_cost_per_unit":856.2462448781176,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"139":{"building_levels_needed_per_unit_per_hour":0.036716871621180695,"modeled_production_cost_per_unit":6.021552060347769,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"140":{"building_levels_needed_per_unit_per_hour":0.4320751867188788,"modeled_production_cost_per_unit":140.6298577066403,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"141":{"building_levels_needed_per_unit_per_hour":0.1364612294293919,"modeled_production_cost_per_unit":26.07484102403296,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"142":{"building_levels_needed_per_unit_per_hour":1.0211361858000747,"modeled_production_cost_per_unit":482.13660359234376,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"143":{"building_levels_needed_per_unit_per_hour":0.951243407396712,"modeled_production_cost_per_unit":433.89562047411584,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"144":{"building_levels_needed_per_unit_per_hour":0.023485004300521344,"modeled_production_cost_per_unit":9.10169862822773,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":70},"145":{"building_levels_needed_per_unit_per_hour":0.2627397196987319,"modeled_production_cost_per_unit":135.96780494409376,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"146":{"building_levels_needed_per_unit_per_hour":0.015202095790618575,"modeled_production_cost_per_unit":2.989368583787052,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":50},"147":{"building_levels_needed_per_unit_per_hour":0.05804296445981941,"modeled_production_cost_per_unit":19.229819239298102,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":40},"148":{"building_levels_needed_per_unit_per_hour":0.08630433278541373,"modeled_production_cost_per_unit":16.96111872082079,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":12},"149":{"building_levels_needed_per_unit_per_hour":0.9654845524734763,"modeled_production_cost_per_unit":459.46428775375654,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"150":{"modeled_store_wages":265.65,"quality":{"0":{"building_levels_needed_per_unit_per_hour":1.0100441229107604,"modeled_production_cost_per_unit":83.08402442211386,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":5},"1":{"building_levels_needed_per_unit_per_hour":2.999831045044959,"modeled_production_cost_per_unit":246.7595525336782,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":2.5},"2":{"building_levels_needed_per_unit_per_hour":6.928902683167816,"modeled_production_cost_per_unit":569.956407535701,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":1.25},"3":{"building_levels_needed_per_unit_per_hour":14.696141988351565,"modeled_production_cost_per_unit":1208.8725553417567,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.625},"4":{"building_levels_needed_per_unit_per_hour":30.058913097824234,"modeled_production_cost_per_unit":2472.5805668021085,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.3125},"5":{"building_levels_needed_per_unit_per_hour":60.45114075620902,"modeled_production_cost_per_unit":4972.578861663514,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.15625},"6":{"building_levels_needed_per_unit_per_hour":120.5790673930866,"modeled_production_cost_per_unit":9918.570835511953,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.078125},"7":{"building_levels_needed_per_unit_per_hour":239.53196374828687,"modeled_production_cost_per_unit":19703.376391704303,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.0390625},"8":{"building_levels_needed_per_unit_per_hour":474.84194306280665,"modeled_production_cost_per_unit":39059.46156132416,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.01953125},"9":{"building_levels_needed_per_unit_per_hour":940.2803753413142,"modeled_production_cost_per_unit":77345.41085527845,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.009765625},"10":{"building_levels_needed_per_unit_per_hour":1860.804287638494,"modeled_production_cost_per_unit":153065.69819286038,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.0048828125},"11":{"building_levels_needed_per_unit_per_hour":3681.156308154412,"modeled_production_cost_per_unit":302803.8812076151,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.00244140625},"12":{"building_levels_needed_per_unit_per_hour":7280.478841470594,"modeled_production_cost_per_unit":598876.2947565505,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.001220703125}}},"151":{"building_levels_needed_per_unit_per_hour":0.3506680661576384,"modeled_production_cost_per_unit":115.70671384590469,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":30},"152":{"building_levels_needed_per_unit_per_hour":0.41211825164833177,"modeled_production_cost_per_unit":130.32691085774997,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":40},"153":{"building_levels_needed_per_unit_per_hour":0.1287968546744835,"modeled_production_cost_per_unit":35.03287146034512,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":22},"154":{"building_levels_needed_per_unit_per_hour":0.1346621314850427,"modeled_production_cost_per_unit":31.786743075133828,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":18},"155":{"building_levels_needed_per_unit_per_hour":0.1955294911242329,"modeled_production_cost_per_unit":69.77942123482245,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":70}},"2":{"1":{"building_levels_needed_per_unit_per_hour":0.00041981056397398167,"modeled_production_cost_per_unit":0.1738015734852284,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"2":{"building_levels_needed_per_unit_per_hour":0.0007383318975993639,"modeled_production_cost_per_unit":0.2605178904546215,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"3":{"building_levels_needed_per_unit_per_hour":0.008473295191580672,"modeled_production_cost_per_unit":1.44769772339317,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":110},"4":{"building_levels_needed_per_unit_per_hour":0.00891148604117326,"modeled_production_cost_per_unit":1.4930504763260029,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":90},"5":{"building_levels_needed_per_unit_per_hour":0.010471425781758723,"modeled_production_cost_per_unit":1.8386047785296857,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":80},"6":{"building_levels_needed_per_unit_per_hour":0.0028480693698462022,"modeled_production_cost_per_unit":0.4052355032109343,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"7":{"building_levels_needed_per_unit_per_hour":0.10360149011498175,"modeled_production_cost_per_unit":27.80284566441405,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":35},"8":{"building_levels_needed_per_unit_per_hour":0.024408383699800515,"modeled_production_cost_per_unit":7.537239875561723,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":110},"9":{"building_levels_needed_per_unit_per_hour":0.004958924107641794,"modeled_production_cost_per_unit":0.7538837273750104,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":340},"10":{"building_levels_needed_per_unit_per_hour":0.038330885132251816,"modeled_production_cost_per_unit":18.74997322165764,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"11":{"building_levels_needed_per_unit_per_hour":0.06374553595360781,"modeled_production_cost_per_unit":26.026618391472763,"modeled_store_wages":379.5,"modeled_units_sold_an_hour":103},"12":{"building_levels_needed_per_unit_per_hour":0.06342960723923502,"modeled_production_cost_per_unit":25.874024822430698,"modeled_store_wages":379.5,"modeled_units_sold_an_hour":105},"13":{"building_levels_needed_per_unit_per_hour":0.0006545823695340638,"modeled_production_cost_per_unit":0.23457798854728104,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"14":{"building_levels_needed_per_unit_per_hour":0.018613651775828247,"modeled_production_cost_per_unit":6.352783333413982,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"15":{"building_levels_needed_per_unit_per_hour":0.017956000937008033,"modeled_production_cost_per_unit":5.795299411570548,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"16":{"building_levels_needed_per_unit_per_hour":0.011528006925307442,"modeled_production_cost_per_unit":4.552831213323878,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"17":{"building_levels_needed_per_unit_per_hour":0.02373534065631082,"modeled_production_cost_per_unit":8.47316252993377,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"18":{"building_levels_needed_per_unit_per_hour":0.03324910005320308,"modeled_production_cost_per_unit":12.126642445675298,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"19":{"building_levels_needed_per_unit_per_hour":0.015107297198442237,"modeled_production_cost_per_unit":7.199221042832577,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"20":{"building_levels_needed_per_unit_per_hour":0.1864587389271114,"modeled_production_cost_per_unit":70.9385025143814,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"21":{"building_levels_needed_per_unit_per_hour":0.08423299933658221,"modeled_production_cost_per_unit":31.96588175460587,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"22":{"building_levels_needed_per_unit_per_hour":0.13734549737781446,"modeled_production_cost_per_unit":49.985019258335846,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"23":{"building_levels_needed_per_unit_per_hour":0.1858989317002293,"modeled_production_cost_per_unit":69.30081050954078,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"24":{"building_levels_needed_per_unit_per_hour":0.9401822028309115,"modeled_production_cost_per_unit":352.7852135475178,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":2},"25":{"building_levels_needed_per_unit_per_hour":1.159330234584344,"modeled_production_cost_per_unit":434.2126665027337,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":0.8},"26":{"building_levels_needed_per_unit_per_hour":1.806956074039177,"modeled_production_cost_per_unit":684.0749931167466,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1.2},"27":{"building_levels_needed_per_unit_per_hour":0.8297903706539643,"modeled_production_cost_per_unit":315.558865731908,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":2},"28":{"building_levels_needed_per_unit_per_hour":1.4091580179634662,"modeled_production_cost_per_unit":537.2893854315035,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1.8},"29":{"building_levels_needed_per_unit_per_hour":0.22670290482394245,"modeled_production_cost_per_unit":101.67625281353818,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"30":{"building_levels_needed_per_unit_per_hour":0.33649647329352683,"modeled_production_cost_per_unit":197.3551815866535,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"31":{"building_levels_needed_per_unit_per_hour":0.37014612062287944,"modeled_production_cost_per_unit":217.0906997453188,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"32":{"building_levels_needed_per_unit_per_hour":0.4626826507785994,"modeled_production_cost_per_unit":271.3633746816485,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"33":{"building_levels_needed_per_unit_per_hour":0.27987370931598776,"modeled_production_cost_per_unit":115.86771565681893,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"34":{"building_levels_needed_per_unit_per_hour":0.22898758034944452,"modeled_production_cost_per_unit":94.80085826467004,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"35":{"building_levels_needed_per_unit_per_hour":0.19481374769625234,"modeled_production_cost_per_unit":114.258263023852,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"40":{"building_levels_needed_per_unit_per_hour":0.005894307540375595,"modeled_production_cost_per_unit":0.81257142338727,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"41":{"building_levels_needed_per_unit_per_hour":0.016460343765803787,"modeled_production_cost_per_unit":2.3857091209686176,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"42":{"building_levels_needed_per_unit_per_hour":0.009528504914546748,"modeled_production_cost_per_unit":3.0637735045723677,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"43":{"building_levels_needed_per_unit_per_hour":0.019598565986367496,"modeled_production_cost_per_unit":7.097451938128264,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"44":{"building_levels_needed_per_unit_per_hour":0.0016358662502429005,"modeled_production_cost_per_unit":0.5673668007238595,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"45":{"building_levels_needed_per_unit_per_hour":0.02076383933273504,"modeled_production_cost_per_unit":8.376465829998903,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"46":{"building_levels_needed_per_unit_per_hour":0.09563577868621252,"modeled_production_cost_per_unit":15.116805921562005,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"47":{"building_levels_needed_per_unit_per_hour":0.7033573895770164,"modeled_production_cost_per_unit":267.2773270466818,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"48":{"building_levels_needed_per_unit_per_hour":0.3282385827480974,"modeled_production_cost_per_unit":132.66121230752154,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"49":{"building_levels_needed_per_unit_per_hour":1.7144793808965904,"modeled_production_cost_per_unit":540.0444782316547,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"50":{"building_levels_needed_per_unit_per_hour":0.5183196123499535,"modeled_production_cost_per_unit":180.18004663162057,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"51":{"building_levels_needed_per_unit_per_hour":1.2446256091563936,"modeled_production_cost_per_unit":461.5041127736023,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"52":{"building_levels_needed_per_unit_per_hour":0.8573165860935565,"modeled_production_cost_per_unit":368.9075804724285,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"53":{"building_levels_needed_per_unit_per_hour":5.237370934404523,"modeled_production_cost_per_unit":1948.4615006172346,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":2},"54":{"building_levels_needed_per_unit_per_hour":10.071182507322568,"modeled_production_cost_per_unit":3688.3101754550285,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":0.5},"55":{"building_levels_needed_per_unit_per_hour":3.4013459074022707,"modeled_production_cost_per_unit":1312.729496460404,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":2},"56":{"building_levels_needed_per_unit_per_hour":6.624539912971594,"modeled_production_cost_per_unit":2517.941412795971,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":0.5},"57":{"building_levels_needed_per_unit_per_hour":8.032890692332312,"modeled_production_cost_per_unit":3295.057741481298,"modeled_store_wages":417.45000000000005,"modeled_units_sold_an_hour":1},"58":{"building_levels_needed_per_unit_per_hour":0.2636307905547629,"modeled_production_cost_per_unit":145.52419638622914,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"59":{"building_levels_needed_per_unit_per_hour":0.16002557987572405,"modeled_production_cost_per_unit":71.77147257426223,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"60":{"building_levels_needed_per_unit_per_hour":0.02264495194191814,"modeled_production_cost_per_unit":3.239185049272398,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":25},"61":{"building_levels_needed_per_unit_per_hour":0.06320918648256162,"modeled_production_cost_per_unit":9.739492806669688,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":20},"62":{"building_levels_needed_per_unit_per_hour":0.06373774889035827,"modeled_production_cost_per_unit":11.695561405456298,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":45},"63":{"building_levels_needed_per_unit_per_hour":0.10912349811624834,"modeled_production_cost_per_unit":18.000994008796457,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":30},"64":{"building_levels_needed_per_unit_per_hour":0.15857159912648722,"modeled_production_cost_per_unit":24.761483373752256,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":20},"65":{"building_levels_needed_per_unit_per_hour":0.02102300936689944,"modeled_production_cost_per_unit":8.015589322079672,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":30},"66":{"building_levels_needed_per_unit_per_hour":0.0012191047284678337,"modeled_production_cost_per_unit":0.14458739330172948,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"67":{"building_levels_needed_per_unit_per_hour":0.018222368093853268,"modeled_production_cost_per_unit":6.961906140233547,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":400},"68":{"building_levels_needed_per_unit_per_hour":0.05496763697049069,"modeled_production_cost_per_unit":19.919253003562584,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"69":{"building_levels_needed_per_unit_per_hour":11.046303579283439,"modeled_production_cost_per_unit":4005.6999413792314,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"70":{"building_levels_needed_per_unit_per_hour":1.3379028282176826,"modeled_production_cost_per_unit":476.2005787312076,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":3},"71":{"building_levels_needed_per_unit_per_hour":2.786314327525317,"modeled_production_cost_per_unit":1004.838889058023,"modeled_store_wages":341.55,"modeled_units_sold_an_hour":2},"72":{"building_levels_needed_per_unit_per_hour":0.0050088487869892825,"modeled_production_cost_per_unit":1.0891275205179614,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"73":{"building_levels_needed_per_unit_per_hour":0.07562569399700918,"modeled_production_cost_per_unit":18.506856930588448,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"74":{"building_levels_needed_per_unit_per_hour":0.029272927054156343,"modeled_production_cost_per_unit":14.279731883099764,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"75":{"building_levels_needed_per_unit_per_hour":0.00849471658864714,"modeled_production_cost_per_unit":4.112080218137468,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"76":{"building_levels_needed_per_unit_per_hour":0.08370062885820144,"modeled_production_cost_per_unit":39.41420075079581,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"77":{"building_levels_needed_per_unit_per_hour":3.684521627621585,"modeled_production_cost_per_unit":1773.9232116184858,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"78":{"building_levels_needed_per_unit_per_hour":2.8143555217983107,"modeled_production_cost_per_unit":1323.4631976208875,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"79":{"building_levels_needed_per_unit_per_hour":1.3907688762232313,"modeled_production_cost_per_unit":515.2571344350594,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"80":{"building_levels_needed_per_unit_per_hour":7.473416203318437,"modeled_production_cost_per_unit":2960.4601703457884,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"81":{"building_levels_needed_per_unit_per_hour":8.07221249011619,"modeled_production_cost_per_unit":3160.4920469603717,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"82":{"building_levels_needed_per_unit_per_hour":2.1499271991520326,"modeled_production_cost_per_unit":973.2652377887845,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"83":{"building_levels_needed_per_unit_per_hour":0.045363108653393304,"modeled_production_cost_per_unit":21.90645495096019,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"84":{"building_levels_needed_per_unit_per_hour":13.249996246423732,"modeled_production_cost_per_unit":6227.672993187358,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"85":{"building_levels_needed_per_unit_per_hour":10.718220703968697,"modeled_production_cost_per_unit":5460.65584338218,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"86":{"building_levels_needed_per_unit_per_hour":15.848283134262962,"modeled_production_cost_per_unit":6867.825487119003,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"87":{"building_levels_needed_per_unit_per_hour":0.8303480576422929,"modeled_production_cost_per_unit":332.8066500986114,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"88":{"building_levels_needed_per_unit_per_hour":17.60138094307381,"modeled_production_cost_per_unit":6989.981565389164,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"89":{"building_levels_needed_per_unit_per_hour":7.06187760656485,"modeled_production_cost_per_unit":2949.179399441685,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"90":{"building_levels_needed_per_unit_per_hour":145.99852221167927,"modeled_production_cost_per_unit":62691.19945689371,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"91":{"building_levels_needed_per_unit_per_hour":158.5298378151299,"modeled_production_cost_per_unit":69527.99432898259,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"92":{"building_levels_needed_per_unit_per_hour":898.9627238538293,"modeled_production_cost_per_unit":404539.94431727397,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"93":{"building_levels_needed_per_unit_per_hour":227.18703497787553,"modeled_production_cost_per_unit":101153.83491247233,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"94":{"building_levels_needed_per_unit_per_hour":1131.5890435301503,"modeled_production_cost_per_unit":509822.1963158665,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"95":{"building_levels_needed_per_unit_per_hour":310.61205045315023,"modeled_production_cost_per_unit":141295.8589481298,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"96":{"building_levels_needed_per_unit_per_hour":108.29969456516848,"modeled_production_cost_per_unit":49712.62344415295,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"97":{"building_levels_needed_per_unit_per_hour":44.811453811985565,"modeled_production_cost_per_unit":20957.48558506819,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"98":{"building_levels_needed_per_unit_per_hour":1.215184828319913,"modeled_production_cost_per_unit":493.89970247489845,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":1},"99":{"building_levels_needed_per_unit_per_hour":72.99356954986705,"modeled_production_cost_per_unit":32197.94936807411,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":1},"100":{"building_levels_needed_per_unit_per_hour":1293.2921421430297,"modeled_production_cost_per_unit":580992.3531076846,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"101":{"building_levels_needed_per_unit_per_hour":0.30675271879844873,"modeled_production_cost_per_unit":107.93033695330517,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"102":{"building_levels_needed_per_unit_per_hour":0.003649035021420298,"modeled_production_cost_per_unit":1.3378325161749713,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":80},"103":{"building_levels_needed_per_unit_per_hour":0.01037250442465246,"modeled_production_cost_per_unit":3.581776732911478,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":60},"104":{"building_levels_needed_per_unit_per_hour":0.001467501514362057,"modeled_production_cost_per_unit":0.4629642757923372,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"105":{"building_levels_needed_per_unit_per_hour":0.002261487417760351,"modeled_production_cost_per_unit":0.7400382429586758,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"106":{"building_levels_needed_per_unit_per_hour":0.017433471188114627,"modeled_production_cost_per_unit":2.5591764780875215,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"107":{"building_levels_needed_per_unit_per_hour":0.029672485509883648,"modeled_production_cost_per_unit":11.847287352329747,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"108":{"building_levels_needed_per_unit_per_hour":0.01819459702524144,"modeled_production_cost_per_unit":5.857395310305694,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":120},"109":{"building_levels_needed_per_unit_per_hour":0.1525539737428541,"modeled_production_cost_per_unit":64.16575499004281,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":30},"110":{"building_levels_needed_per_unit_per_hour":0.2824484645583024,"modeled_production_cost_per_unit":108.7014702384616,"modeled_store_wages":189.75,"modeled_units_sold_an_hour":40},"111":{"building_levels_needed_per_unit_per_hour":3.778244046013953,"modeled_production_cost_per_unit":1452.474843258704,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"112":{"building_levels_needed_per_unit_per_hour":3.231969820852355,"modeled_production_cost_per_unit":1314.8601553111473,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"113":{"building_levels_needed_per_unit_per_hour":0.31485792298048626,"modeled_production_cost_per_unit":130.35118011392132,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"114":{"building_levels_needed_per_unit_per_hour":1.3186745148650265,"modeled_production_cost_per_unit":523.5464882892187,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"115":{"building_levels_needed_per_unit_per_hour":0.4929634697406685,"modeled_production_cost_per_unit":83.38150652712969,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"116":{"building_levels_needed_per_unit_per_hour":0.16663517174401804,"modeled_production_cost_per_unit":27.901665483532415,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"117":{"building_levels_needed_per_unit_per_hour":0.02889457851252995,"modeled_production_cost_per_unit":4.838645440465237,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"118":{"building_levels_needed_per_unit_per_hour":0.0040584641921276865,"modeled_production_cost_per_unit":0.5305113673170679,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"119":{"building_levels_needed_per_unit_per_hour":0.08722919014910514,"modeled_production_cost_per_unit":23.006719725631527,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":100},"120":{"building_levels_needed_per_unit_per_hour":0.011171612273476997,"modeled_production_cost_per_unit":1.6165132179375876,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"121":{"building_levels_needed_per_unit_per_hour":0.3424071927720108,"modeled_production_cost_per_unit":119.52958557615369,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"122":{"building_levels_needed_per_unit_per_hour":0.22324686279514794,"modeled_production_cost_per_unit":78.59533732571877,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":30},"123":{"building_levels_needed_per_unit_per_hour":0.5122997290313998,"modeled_production_cost_per_unit":185.11598993227733,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"124":{"building_levels_needed_per_unit_per_hour":0.08711715207761611,"modeled_production_cost_per_unit":21.23520644406057,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"125":{"building_levels_needed_per_unit_per_hour":0.09635468627870655,"modeled_production_cost_per_unit":18.480832213319133,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"126":{"building_levels_needed_per_unit_per_hour":0.11080211503771163,"modeled_production_cost_per_unit":30.580190541276366,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"127":{"building_levels_needed_per_unit_per_hour":0.8900619032963407,"modeled_production_cost_per_unit":291.3377876697846,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":10},"128":{"building_levels_needed_per_unit_per_hour":0.17821537682062785,"modeled_production_cost_per_unit":45.10847488110718,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"129":{"building_levels_needed_per_unit_per_hour":2.940748198824688,"modeled_production_cost_per_unit":1636.5365742618942,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"130":{"building_levels_needed_per_unit_per_hour":2.621038004532034,"modeled_production_cost_per_unit":1546.62091524684,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"131":{"building_levels_needed_per_unit_per_hour":3.049264590044103,"modeled_production_cost_per_unit":1818.5651502869255,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"132":{"building_levels_needed_per_unit_per_hour":3.2617008038430293,"modeled_production_cost_per_unit":1700.0178184651747,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"133":{"building_levels_needed_per_unit_per_hour":0.05499592166027943,"modeled_production_cost_per_unit":10.736849930390553,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"134":{"building_levels_needed_per_unit_per_hour":0.09218820296931218,"modeled_production_cost_per_unit":31.921999474334033,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"135":{"building_levels_needed_per_unit_per_hour":0.03113239197332533,"modeled_production_cost_per_unit":11.010253891961046,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"136":{"building_levels_needed_per_unit_per_hour":0.00795647801929904,"modeled_production_cost_per_unit":1.0260060679558467,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"137":{"building_levels_needed_per_unit_per_hour":0.25172603084243367,"modeled_production_cost_per_unit":78.85908445073842,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"138":{"building_levels_needed_per_unit_per_hour":1.5080006347927055,"modeled_production_cost_per_unit":962.7160457317293,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"139":{"building_levels_needed_per_unit_per_hour":0.037828156950347976,"modeled_production_cost_per_unit":6.288160516276592,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"140":{"building_levels_needed_per_unit_per_hour":0.4583198059070685,"modeled_production_cost_per_unit":150.1296805236153,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":15},"141":{"building_levels_needed_per_unit_per_hour":0.14128877594113665,"modeled_production_cost_per_unit":27.40243753564914,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"142":{"building_levels_needed_per_unit_per_hour":1.11269397848286,"modeled_production_cost_per_unit":532.7463697389973,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"143":{"building_levels_needed_per_unit_per_hour":1.0339280137263374,"modeled_production_cost_per_unit":482.7431578955248,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"144":{"building_levels_needed_per_unit_per_hour":0.025188763888031845,"modeled_production_cost_per_unit":9.775138675279907,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":70},"145":{"building_levels_needed_per_unit_per_hour":0.2884782543409873,"modeled_production_cost_per_unit":149.2874966214609,"modeled_store_wages":null,"modeled_units_sold_an_hour":0},"146":{"building_levels_needed_per_unit_per_hour":0.01575544518231109,"modeled_production_cost_per_unit":3.1403129966045134,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":50},"147":{"building_levels_needed_per_unit_per_hour":0.061633601965749615,"modeled_production_cost_per_unit":20.5508027491059,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":40},"148":{"building_levels_needed_per_unit_per_hour":0.08945250850381463,"modeled_production_cost_per_unit":17.915586928124746,"modeled_store_wages":227.7,"modeled_units_sold_an_hour":12},"149":{"building_levels_needed_per_unit_per_hour":1.0528322577023512,"modeled_production_cost_per_unit":508.7838319328375,"modeled_store_wages":645.15,"modeled_units_sold_an_hour":0},"150":{"modeled_store_wages":265.65,"quality":{"0":{"building_levels_needed_per_unit_per_hour":1.0251748618841585,"modeled_production_cost_per_unit":84.49085467618023,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":5},"1":{"building_levels_needed_per_unit_per_hour":3.044769339795951,"modeled_production_cost_per_unit":250.93783838825536,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":2.5},"2":{"building_levels_needed_per_unit_per_hour":7.032699552525327,"modeled_production_cost_per_unit":579.6072630785965,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":1.25},"3":{"building_levels_needed_per_unit_per_hour":14.916294240414503,"modeled_production_cost_per_unit":1229.3419355384224,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.625},"4":{"building_levels_needed_per_unit_per_hour":30.509203889672555,"modeled_production_cost_per_unit":2514.4478351631237,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.3125},"5":{"building_levels_needed_per_unit_per_hour":61.356715483766884,"modeled_production_cost_per_unit":5056.777652369387,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.15625},"6":{"building_levels_needed_per_unit_per_hour":122.38537501173082,"modeled_production_cost_per_unit":10086.518231242397,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.078125},"7":{"building_levels_needed_per_unit_per_hour":243.12021849582823,"modeled_production_cost_per_unit":20037.006186456147,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.0390625},"8":{"building_levels_needed_per_unit_per_hour":481.95520606898054,"modeled_production_cost_per_unit":39720.840600365846,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.01953125},"9":{"building_levels_needed_per_unit_per_hour":954.3660341738195,"modeled_production_cost_per_unit":78655.07134369649,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.009765625},"10":{"building_levels_needed_per_unit_per_hour":1888.6796480491848,"modeled_production_cost_per_unit":155657.50156992683,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.0048828125},"11":{"building_levels_needed_per_unit_per_hour":3736.30104287991,"modeled_production_cost_per_unit":307931.1444100727,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.00244140625},"12":{"building_levels_needed_per_unit_per_hour":7389.542418449966,"modeled_production_cost_per_unit":609016.8397742813,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":0.001220703125}}},"151":{"building_levels_needed_per_unit_per_hour":0.3722650619531084,"modeled_production_cost_per_unit":123.56322635748833,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":30},"152":{"building_levels_needed_per_unit_per_hour":0.4364311073023231,"modeled_production_cost_per_unit":139.02943122134178,"modeled_store_wages":151.8,"modeled_units_sold_an_hour":40},"153":{"building_levels_needed_per_unit_per_hour":0.1353178753293631,"modeled_production_cost_per_unit":37.20952718282326,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":22},"154":{"building_levels_needed_per_unit_per_hour":0.140566068226494,"modeled_production_cost_per_unit":33.61721304367,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":18},"155":{"building_levels_needed_per_unit_per_hour":0.2085644725110135,"modeled_production_cost_per_unit":74.63487031342102,"modeled_store_wages":265.65,"modeled_units_sold_an_hour":70}}};

// Product types. Most products trade on the exchange; NO_EXCHANGE ones cannot be sold there,
// so the ticker never brings them (no price): the panel shows their cost per unit ($/u) instead of $/h.
const SIMCO_PRODUCT_TYPE = { EXCHANGE: 'exchange', NO_EXCHANGE: 'no_exchange' };

// Products that are not EXCHANGE, with the image the ticker cannot give.
// name: when the image file name does not give the product name.
// hide_in_production: not listed in the production tab (listed in retail instead; CALC still has them).
const SIMCO_SPECIAL_PRODUCTS = {
  90: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/sub-orbital-second-stage.png', hide_in_production: true },
  92: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/orbital-booster.png', hide_in_production: true },
  93: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/starship.png', hide_in_production: true },
  91: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/sub-orbital-rocket.png' },
  94: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/BFR.png', name: 'BFR' },
  95: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/jumbojet2.png', name: 'Jumbo jet' },
  96: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/private-jet.png', name: 'Luxury jet' },
  97: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/single-engine.png', name: 'Single engine plane' },
  99: { type: SIMCO_PRODUCT_TYPE.NO_EXCHANGE, image: 'images/resources/satellite.png' }
};

// Realms (each one is a separate company with its own market). Game names, used in the AI prompt.
const SIMCO_REALM_NAMES = { 0: 'Magnates', 1: 'Entrepreneurs' };

// Default bonuses (editable in the panel; saved)
const SIMCO_BONUS_DEFAULT = { level_store: 1, level_prod: 1, quality: 0, admin: 5.88, prod_speed: 0, sales_speed: 0, transport: 100, fee_pct: 4 };
const SIMCO_ECONOMY_DEFAULT = 2; // updated automatically when the game sends economyState
