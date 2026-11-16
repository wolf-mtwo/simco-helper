# SimCo Helper – Documentación del modelo de cálculo

Las dos tabs del panel (Tienda y Producción) calculan las ganancias con datos sacados del código del juego. Fue probado en una simulación con los precios del 15/11/2026, no dentro de Chrome.

## ¿De dónde salen las constantes?

No están en el DOM. Están escritas dentro del código del juego (`index-Bfx9ZisV.js` y `GamePages-*.js`), así que no hay que capturarlas: están copiadas directo en `stores.js`.

| Constante | Valor | Uso |
|---|---|---|
| `jRe` (`SIMCO_C.RETAIL_K`) | `370` | Factor base del modelo de retail. Calibrado antes con datos propios: 370,14 |
| `GRe` (`SIMCO_C.RETAIL_K_TIENDA`) | `{ B: 2.28 }` | Multiplicador por tienda. Solo afecta a la Sales Office (`B`) |
| `RETAIL_MODELING_QUALITY_WEIGHT` | `0.3` | Peso de la calidad en la velocidad de venta |
| `AVERAGE_SALARY` | `345` | Sueldo base. Sueldo de un edificio = 345 × `salaryModifier` |
| `SALARY_MID` | `{ 0: 655, 1: 700, 2: 745 }` | Según el estado de la economía. Afecta a las unidades/h de producción |
| Comisión del Exchange | `4%` | Se puede apagar desde el panel |

Además, `stores.js` contiene:

- **`SIMCO_STORES`:** la tabla oficial de qué vende cada tienda (tabla `SALES` del juego). Ya no queda nada armado de memoria.
- **`SIMCO_FACTORIES`:** qué fabrica cada edificio (`producedAt` de cada recurso).
- **`SIMCO_RECETAS`:** la receta de los 151 recursos: en qué edificio se hacen, cuántas unidades por hora salen (`producedPerHourRaw`), qué insumos llevan (`producedFrom`) y cuánto transporte usan.
- **`salaryModifier` de cada edificio:** sueldo = 345 × modificador. Por ejemplo, la Fashion Store da $310,5/h.
- **`SIMCO_RETAIL_MODELO`:** el modelo de retail de cada producto (tabla `pUt` del juego), por estado de la economía.

## Estado de la economía

Es lo único que cambia mientras se juega (0, 1 o 2). El juego lo guarda en memoria (`user.temporals.economyState`), no en el DOM.

- Por defecto la extensión usa **2**, que es el que encaja con los datos reales: las Sneakers dan 169,04 u/h.
- `panel.js` revisa cada respuesta de la API. Si alguna trae `economyState`, lo toma de ahí y lo guarda.

## Fórmulas

### Tienda (copiada del Sales calculator del juego: `TM` / `NS` / `Upt` / `Vpt`)

Datos de entrada: el modelo del producto (`SIMCO_RETAIL_MODELO`), `saturation` y `averagePrice` (de `/api/v4/{realm}/resources-retail-info/`), el precio de venta, la calidad, el nivel y el bonus de ventas.

```
K  = 370 × (GRe[tienda] || 1)
u  = clamp(2 − saturación, 0, 2)
p  = max(0,9; u/2 + 0,5)
m  = K × (buildingLevelsNeededPerUnitPerHour × modeledUnitsSoldAnHour + 1) × (u/2 × (1 + calidad/12 × 0,3))
v  = modeledUnitsSoldAnHour × p
y  = modeledProductionCostPerUnit + (m + modeledStoreWages) / v
b  = m − (precio − y)² × (modeledStoreWages + m) / (y − modeledProductionCostPerUnit)²
U  = (100 × (precio − modeledProductionCostPerUnit) × 3600 − modeledStoreWages) / (b + modeledStoreWages)
seg = U / nivel × (1 − bonusVentas/100)      (÷ clima, solo productos de verano)
unidades/h = 100 × 3600 / seg

Revenue less wages/u = precio − sueldo × nivel × (1 + admin) / unidades/h
$/h = (Revenue less wages/u − costo del producto) × unidades/h
```

El panel prueba precios entre el 30% y el 250% del `averagePrice` y muestra el que deja más $/h.

### Producción

```
unidades/h = producedPerHourRaw × (1 + modificador del servidor) × (345 / SALARY_MID)^salaryModifier
             ÷ (1 − bonus de producción) × nivel
ganancia/u = precio × (1 − comisión) − transporte − insumos − sueldo × nivel × (1 + admin) / unidades/h
transporte = precio de Transport (kind 13) × unidades de transporte × (100% | 50% | 0%)
```

- El modificador del servidor sale de `/api/v2/production-modifiers/{realm}/`.
- El bonus de producción se aplica como `÷ (1 − bonus)`, según una función del juego que no está confirmada del todo.

### Costo "producido"

Si un insumo o producto está marcado como **Producido** en el diálogo de la fila, su costo es:

```
insumos (cada uno según su propia elección) + sueldo × (1 + admin) / unidades/h por nivel
```

No suma comisión ni transporte. El cálculo es en cadena y tiene protección contra ciclos. No revisa si alcanza la capacidad de los edificios.

## Endpoints usados

Ver `endpoints.js`. Los que la extensión pide sola (como mucho, 1 vez por hora, y solo si el juego no los pidió antes):

- `/api/v3/market-ticker/{realm}/`: precios del Exchange.
- `/api/v4/{realm}/resources-retail-info/`: saturación y precio promedio de retail (con caché).
- `/api/v2/production-modifiers/{realm}/`: bonus de producción del servidor.
