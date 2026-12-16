# SimCo Helper – Documentación

Extensión de Chrome (Manifest V3) para **Sim Companies**. Agrega un panel a la derecha del juego que calcula cuánto deja cada producto **por hora y por día**, tanto para venderlo en tus tiendas como para fabricarlo y venderlo en el Exchange.

- Reinos: **Magnates** (`realm = 0`) y **Emprendedores** (`realm = 1`). El reino se detecta solo por la URL de los pedidos del juego (`/market-ticker/{realm}/`, `/weather/{realm}/`, `/market/{realm}/{kind}/`, `/production-modifiers/{realm}/`, `/api/v4/{realm}/resources-retail-info/`) y se muestra junto al nombre del panel. Cada reino tiene sus propios datos; las respuestas sin reino en la URL (almacén, compañía…) esperan hasta saber el reino (máx. 5 s, después usan el último guardado).
- Estado al 16/11/2026: funcionando en Chrome. Los números se validaron contra el Sales calculator y el Production calculator del juego (diferencias de 0–2%).
- La extensión **solo lee**: no compra, no vende y no toca nada de tu compañía.

---

## 1. Instalación

1. Abrí `chrome://extensions`.
2. Activá el **Modo desarrollador**.
3. Tocá **Cargar descomprimida** y elegí la carpeta `simco-ext`.

Cada vez que cambia el código: tocá ↻ en la tarjeta de SimCo Helper y recargá el juego con **F5**.

---

## 2. Archivos

| Archivo | Qué hace |
|---|---|
| `manifest.json` | Configuración de la extensión: permisos (`storage`), íconos y qué scripts se cargan. |
| `hook.js` | Corre **dentro de la página** (`world: MAIN`) antes que el juego. Envuelve `fetch` y `XMLHttpRequest` y copia las respuestas de `/api/` sin modificarlas. Las pasa a la extensión como texto JSON con el evento `simco_helper_response`. |
| `i18n.js` | Textos en español e inglés. Función `T('clave', { variable })`. |
| `stores.js` | Datos sacados del código del juego: constantes, tiendas, fábricas, recetas y modelo de retail (ver sección 5). |
| `panel.js` | El panel: interfaz, cálculos y guardado de la configuración. **No hace pedidos al servidor**: solo usa lo que captura `hook.js`. |
| `content.js` | Cartel verde "estás en Landscape", log de las respuestas en la consola y aviso de "listo" para que `hook.js` entregue lo que capturó antes. |
| `endpoints.js` | **No se carga.** Catálogo de endpoints del juego encontrados, con ejemplos de pedido y respuesta. Incluye el de compra (`market-order/take`), que **no está conectado**. |
| `icons/` | Íconos de 16, 32, 48 y 128 px y el `icon.svg` original. |
| `DOCUMENTACION.md` | Este archivo. |

Orden de carga (en `manifest.json`): `hook.js` al inicio de la página; después `i18n.js` → `stores.js` → `panel.js` → `content.js`.

---

## 3. El panel

Panel fijo a la derecha, de **250 px** de ancho, a **20 px** del borde (para no tapar el scroll de la página), con fondo oscuro al 60% de opacidad. Se esconde con la pestaña **»**.

### 3.1 Barra de arriba
- **CONTACTO ▸**: desplegable con un mensaje de proyecto de código abierto que invita a contribuir, el repositorio de GitHub (wolf-mtwo/simco-helper) y el email del autor.
- **AJUSTES ▸** (SETTINGS): desplegable que muestra/oculta todos los ajustes (se recuerda abierto o cerrado).
- **ALMACÉN ▸**: (debajo de AJUSTES) lista lo que hay en tu almacén con ícono, precio del Exchange y, entre paréntesis, el precio menos el Exchange fee. Ej.: `Seeds 🌱 0,3 (0,288)`. Se carga cuando el juego pide `/api/v3/resources/{companyId}/` (al abrir el Warehouse); el tooltip muestra la cantidad.
- **ⓘ** (al lado de AJUSTES): ventana con dónde verificar cada valor en el juego, una prueba rápida contra el Sales calculator y el estado de los datos (estado de la economía, hace cuánto llegaron los precios, la info de retail y los modificadores de producción).
- **IA ▸**: (debajo de ALMACÉN) *Prompt principal*. **Generar** y **Copiar** primero validan que el juego ya haya mandado el almacén y los precios del Exchange; si falta alguno, muestran en rojo qué visitar (WAREHOUSE y/o EXCHANGE) y no hacen nada (el aviso se borra solo cuando llegan los datos). El prompt principal está deshabilitado hasta el primer **Generar** (o **Copiar**), que lo llena con el prompt de análisis en inglés (`AI_BASE_PROMPT` en `panel.js`: reglas de cálculo, qué datos van abajo y los 8 puntos de análisis pedidos; la comisión sale de la configuración) y lo habilita para editarlo. **Copiar** arma un texto con: primero el prompt principal, y en `## My situation`: `cash`, `sales_speed_bonus`, `production_speed_bonus`, `admin_overhead`, `exchange_fee` (de la configuración), `transport_price` (precio de Transport, kind 13, en el Exchange; se guarda el último visto en `chrome.storage.local` para tenerlo después de recargar, y si nunca llegó la validación pide abrir EXCHANGE → Transport) `buildings` (tipos de edificio con cantidad y niveles) y `max_buildings` (siempre la cantidad actual de edificios, para que la IA no sugiera construir nuevos) (una línea cada una; `no_data` si el juego todavía no las mandó) y una tabla Markdown `current_stock` (`product`, `kind`, `quantity`, `exchange_price`, `total_value`). Ese texto va directo al portapapeles (no se muestra en el panel). La caja se toma del campo `money` de las respuestas `/companies/` o `/players/`. También agrega una tabla `products` con una fila por cada tipo de edificio tuyo y producto (los edificios se leen de la respuesta del juego que trae la lista: objetos con `kind` = letra de edificio, o número (se reconoce por número conocido, imagen o nombre), y `size`/`level`): filas `production` para fábricas (`inputs`, `transport_units`, `units_hour`, `unit_worker_cost`, `unit_admin_cost`) y filas `retail` para tiendas (`units_sold_hour`, `retail_price`, `revenue_less_wages_per_unit`); ambas llevan `building_type`, `role`, `product`, `kind` y `exchange_price`. Los valores son los de las calculadoras de producción y venta del juego a nivel 1 (con las bonificaciones y el admin configurados). El prompt de actualización todavía no se usa.
- **ES / EN**: cambia el idioma de todo el panel.
- **ON / OFF**: con OFF la extensión **no hace nada**: no pide nada al servidor, `hook.js` deja de copiar respuestas, no escribe en la consola y desaparecen el cartel de Landscape y el "ON" del ícono. Solo queda el panel con el botón para volver a prenderla.
- **Paneles ocultos = apagada**: si cerrás el panel derecho (») y también CALC, la extensión queda igual que en OFF (no pide nada, `hook.js` no copia respuestas, sin cartel). Al abrir cualquiera de los dos (o al volver a ON) **no pide nada**: solo vuelve a escuchar lo que pida el juego.
- **Estilos**: todo el CSS vive dentro de un Shadow DOM (`#simco_helper_panel`, con `:host { all: initial }`): ni el CSS del juego entra ni el nuestro sale. Lo único fuera es el cartel de Landscape (`#simco_helper_badge`), con estilos inline.

### 3.2 AJUSTES (editables, se guardan)
| Campo | Por defecto | Uso |
|---|---|---|
| Store level | 1 | Nivel de la tienda (tab Tienda). Multiplica unidades/h y sueldos. |
| Production level | 1 | Nivel de la fábrica (tab Producción). Multiplica unidades/h y sueldos. |
| Product quality | Q0 | Calidad del producto vendido (solo tab Tienda). |
| Administration overhead | 5,88% | Se suma a los sueldos. |
| Production speed | 0% | Bonus de velocidad de producción. |
| Sales speed | 0% | Bonus de velocidad de venta (nivel de empresa, CMO, recreación). |
| Transportation | 100% | 100% Exchange, 50% contratos, 0% uso propio. |
| Exchange fees | 4% | Comisión que paga el vendedor en el Exchange. Editable; 0% si vendés por contrato. |
| Server (clima) | — | **Solo lectura.** `sellingSpeedMultiplier` del clima. Solo afecta a los productos de verano. |

### 3.3 Tabs, filtros y orden
- **Tienda / Producción**.
- **Íconos de edificios**: prenden o apagan los productos de cada tienda o fábrica. Checkbox **All** para todos. Cada tab recuerda su selección.
- **Orden**: por `$/h` de mayor a menor. En Producción hay un selector: **⇅ $/h** (amarillo) o **⇅ $/h Exchange** (celeste). Los productos que no se pueden calcular van al final.

### 3.4 Filas (75 px)
**Tienda**
```
Gloves                         $/h: 193
16,2 u/h              $/día: 4.643
Compra: 20,75 ▼ · Venta: 54,7
[ícono ☐] | [insumo ☐] [insumo ☐]
```
- **Venta** = el precio que propone el juego (*Average price*, redondeado a 1 decimal).
- **$/h** = ganancia neta a ese precio: ventas − costo del producto − sueldos − admin.

**Producción**
```
Leather                 $/h: 221 · 176
29,4 u/h              $/día: 5.313
Exchange: 29 ▲ · Costo: 21,47
[insumo ☐]                 Transp: 11,55/h
```
- **Amarillo** = (precio − insumos − worker − admin) × u/h. **No** resta fee ni transporte.
- **Celeste** = ganancia neta: también resta fee y transporte.
- **$/día** = amarillo × 24.
- **Calculadora** (solo Producción): casillas de precio de venta (`$`) y calidad (`★`), que **se guardan** por reino, con dos `$/h` a ese precio: amarillo = (precio − insumos − salarios − administración) × u/h y celeste = también menos fee y transporte. Sin precio escrito usa el primer precio del Exchange a esa calidad o mejor; si nadie vende esa calidad, usa el más barato de la calidad más alta en venta y sigue mostrando **SIN OFERTAS**. Los insumos van al mejor precio de compra del Exchange.
- **3 mejores calidades para fabricar** (solo Producción): las que más ganancia neta dejan por hora (celeste), vendiendo cada una al precio del Exchange de esa calidad. La calidad de la calculadora es la máxima que podés fabricar: nunca muestra una mayor (con 0, solo ★0). Cada línea tiene precio de venta, precio de cada insumo (con ícono y calidad de esa oferta) y los dos `$/h`, con la misma fórmula de la calculadora (amarillo y celeste). El **precio de venta se edita** y solo cambia su línea, sin cambiar el orden; **no se guarda** (se pierde al recargar). Si falta abrir la página del Exchange del producto o de algún insumo que haga falta para esas calidades, en lugar de la lista muestra un **CARGAR EXCHANGE** por cada uno (con calidad 0 alcanza el ticker).
- Para hacer ★N se usan insumos ★N−1 (★0 y ★1 usan ★0). ★0 usa el precio del ticker; las demás calidades, la oferta más barata de esa calidad o más, que llega al abrir la página del Exchange de cada producto. Los insumos van siempre a precio del Exchange, también los marcados **Producido**. Si falta un precio dice **CARGAR EXCHANGE** (o **SIN OFERTAS** si la página ya se abrió y nadie vende esa calidad), con un enlace a su página. **Limpiar** borra lo escrito en la calculadora y en las listas.
- **Costo** = costo de producir 1 unidad (insumos + worker + admin).
- **Transp** = transporte total por hora.

**Tira de abajo**: ícono de cada insumo (y del producto mismo en Tienda) con un checkbox **Producido**. Marcado, el cálculo usa el costo de fabricarlo vos en vez del precio de mercado. La elección vale para todos los productos que usen ese insumo, y las filas que la usan llevan 🏭 delante del nombre. Gris = no se puede producir.

### 3.5 Hover (tooltip)
**Tienda**: Worker wages y Admin por hora, costo del producto (mercado o producido), precio promedio retail, precio óptimo (el que deja más $/h, solo de referencia), Revenue less wages por unidad y:
```
Hora: Ventas $841 − Producto $319 − Worker wages $310,5 − Admin $18,26 = $193
Día:  Ventas $20.193 − Producto $7.660 − Worker wages $7.452 − Admin $438 = $4.643
```
**Producción**: Worker wages y Admin por hora, desglose por unidad (precio, insumos, worker, admin = ganancia) y:
```
Hora: $221,37 − Transporte 11,55 − Fee 34,1 (4%) = $175,71
Día:  $5.313 − Transporte 277 − Fee 818 (4%) = $4.217
```
Ojo: el fee es el 4% **del precio de venta**, no de la ganancia. En productos caros con poco margen (oro, autos) se come casi todo.


### 3.6 CALC (panel izquierdo)
Pestaña **CALC** en el borde izquierdo: abre una calculadora de producción (se recuerda abierta o cerrada, las horas y los edificios).
- **Horas**: cuántas horas querés producir.
- **+ Edificio**: agrega una fila: tipo de edificio (fábrica o tienda), nivel (Lv) y clic en el ícono del producto a fabricar o vender (otro clic en el mismo ícono lo deselecciona). **✕** la quita.
- **Tiendas**: no producen nada. Lo que venden en las horas elegidas (`unidades vendidas/h a nivel 1 × nivel × horas`, la misma cuenta que el calculador de ventas del juego al precio sugerido) se suma a **necesito** de ese producto. El Restaurante no está (usa otro modelo de venta). Si el juego todavía no mandó los datos de venta del producto, la fila dice "sin datos de venta".
- **Cargar mis edificios**: reemplaza las filas por tus fábricas y tiendas (tipo y nivel) si el juego ya mandó la lista de edificios.
- Cada fila muestra lo producido (`unidades/h × nivel × horas`, con Production speed y el bonus del servidor) y los insumos que necesita.
- **Total**: lo producido por producto y, por insumo: **necesito** (insumos − lo que producen tus otros edificios), **+N en verde** todo lo que tenés en el almacén y **−N en rojo** lo que hay que comprar para cubrir lo necesario (necesito − stock, mínimo 0), con su costo al precio del Exchange (`*` = algún insumo sin precio). El stock se carga al abrir el Warehouse en el juego.

### 3.7 COMPRAS (ventana flotante)
Pestaña **COMPRAS** en el borde izquierdo: abre una ventana en el centro de la pantalla, que se arrastra desde el título (se recuerda su posición; al recargar la página siempre aparece abierta). Muestra una grilla de íconos cuadrados, uno por producto comprado en el Exchange, con su precio promedio (el nombre aparece al pasar el mouse).
- Solo se guarda el promedio: `nuevo = (anterior + actual) / 2`. La primera compra guarda su precio. No pondera por cantidad entre compras.
- Si una compra toma varias ofertas, `actual` es el promedio de esas ofertas ponderado por cantidad.
- En la página de un producto del Exchange (`/market/resource/{kind}/`), las ofertas con precio **menor o igual** a tu promedio se pintan de verde. Lee las filas que el juego ya dibujó (`aria-label`), sin pedir nada.
- Al pasar el mouse por un ícono aparece una **✕** que lo quita de la lista y borra su promedio; la próxima compra de ese producto empieza de cero.
- Un promedio por producto (todas las calidades juntas) y por reino. Solo cuenta lo comprado con la extensión activa.

---

## 4. Datos (solo escucha)

La extensión **no hace ningún pedido al servidor**. Todo llega cuando el juego lo pide y `hook.js` copia la respuesta; si el juego todavía no pidió algo, ese dato queda vacío hasta que lo haga.

| Endpoint | Para qué | ¿Lo pide la extensión? |
|---|---|---|
| `/api/v3/market-ticker/0/` | Precios del Exchange (y transporte = kind 13) | No, lo toma cuando lo pide el juego |
| `/api/v4/0/resources-retail-info/` | `saturation` y `averagePrice` de retail | No, lo toma cuando lo pide el juego (se guarda copia local por 24 h) |
| `/api/v2/production-modifiers/0/` | Bonus de producción del servidor por producto | No, lo toma cuando lo pide el juego |
| `/api/v2/weather/0/` | `sellingSpeedMultiplier` | No, lo toma cuando lo pide el juego |
| `/api/v2/market-order/take/` | `trades` de tus compras (precio promedio) | No, lo toma cuando comprás en el juego |

Además lee el `economyState` (0, 1 o 2) de cualquier respuesta del juego que lo traiga. Si no aparece, usa **2**.

Se guarda en `chrome.storage.local`:
- `simco_helper`: paneles abiertos, desplegables, ON/OFF, idioma, reino actual (`realm`) y, en `realms[realm]`, lo que es de cada reino: configuración (bonus, niveles, calidad, admin, velocidades, transporte, comisión), clima, precio de transporte, estado de la economía, costos "producido", pestaña Tienda/Producción, edificios activos (filtros), orden, filas y horas de CALC. Un reino que todavía no tiene nada guardado arranca con los valores del reino anterior.
- `simco_purchases`: `{ realm: { kind: promedio } }`, precio promedio de compra por producto.
- `simco_retail`: `{ realm: { t, data } }`, copia de la última info de retail que pidió el juego en cada reino (se usa al recargar, si tiene menos de 24 h).
- `sessionStorage` de la pestaña (`simco_helper_realm_{realm}`), por reino: precios del ticker, almacén, retail, modificadores de producción, caja y edificios. El juego recarga la página al cambiar de reino; con esta copia los datos vuelven después de la recarga (se borra al cerrar la pestaña).
- `simco_helper.companies`: compañías del jugador de `/api/v2/players/me/companies/` (`id` → `realmId`, nombre, nivel). Con esto las URLs con id de compañía (`/resources/{id}/`, `/companies/{id}/…`) también dicen el reino.

---

## 5. Modelo de cálculo

Las constantes **no están en el DOM**: están escritas dentro del código del juego y están copiadas en `stores.js`.

### 5.1 Constantes
| Constante | Valor | Uso |
|---|---|---|
| `jRe` (`SIMCO_C.RETAIL_K`) | `370` | Factor base del modelo de retail. Calibrado antes con datos propios: 370,14 |
| `GRe` (`SIMCO_C.RETAIL_K_STORE`) | `{ B: 2.28 }` | Multiplicador por tienda. Solo afecta a la Sales Office (`B`) |
| `RETAIL_MODELING_QUALITY_WEIGHT` | `0.3` | Peso de la calidad en la velocidad de venta |
| `AVERAGE_SALARY` | `345` | Sueldo de un edificio = 345 × `salaryModifier` (Fashion Store: $310,5/h) |
| `SALARY_MID` | `{ 0: 655, 1: 700, 2: 745 }` | Según el estado de la economía. Afecta a las unidades/h de producción |
| Comisión del Exchange | `4%` | Se puede apagar desde el panel |

Tablas en `stores.js`:
- **`SIMCO_STORES`**: qué vende cada tienda (tabla `SALES` del juego) y su sueldo.
- **`SIMCO_FACTORIES`**: qué fabrica cada edificio y su sueldo.
- **`SIMCO_RECIPES`**: los 151 recursos: edificio, unidades/h base, insumos, transporte y temporada.
- **`SIMCO_RETAIL_MODEL`**: modelo de retail de cada producto por estado de la economía (tabla `pUt`).

### 5.2 De qué archivo sale cada cosa
Archivos del juego (versión del 15/11/2026). **Los nombres cambian cuando el juego se actualiza.**
- `https://www.simcompanies.com/static/bundle/assets/index-Bfx9ZisV.js`
- `https://www.simcompanies.com/static/bundle/assets/GamePages-Dabhu5X5.js`

Las líneas son del archivo formateado con `{}` (Pretty print) en DevTools.

**`index-Bfx9ZisV.js`**
| Línea | Variable del juego | Qué es | En la extensión |
|---|---|---|---|
| 54294 | `vIr = 370` (exportado `ci` → `jRe`) | Factor base de retail | `SIMCO_C.RETAIL_K` |
| 54400 | `RIr = { B: 2.28 }` (exportado `cj` → `GRe`) | Multiplicador por tienda | `SIMCO_C.RETAIL_K_STORE` |
| 54295 | `Y0` | Configuración de los reinos (`exchangeFee: .04`) | `SIMCO_C.EXCHANGE_FEE` |
| 67394 | `dHe = 345` | `AVERAGE_SALARY` | `SIMCO_C.AVERAGE_SALARY` |
| 67395 | `gHe` | `SALARY_MID` | `SIMCO_C.SALARY_MID` |
| 67401 | `pHe` | `SALES`: qué vende cada tienda | `SIMCO_STORES` |
| 67418 | `yHe = .3` | `RETAIL_MODELING_QUALITY_WEIGHT` | `SIMCO_C.QUALITY_WEIGHT` |
| 67426 | `s1e` (alias `tu`) | Objeto con las constantes de arriba | `SIMCO_C` |
| 64010 | `aHe` (alias `Rt`) | Los 151 recursos | `SIMCO_RECIPES`, `SIMCO_FACTORIES` |
| 71740 | `d$e` (alias `ys` / `Fr`) | Edificios con su `salaryModifier` | `wage` |
| 52906 | `zr` | Letra de cada edificio (`H` = Fashion Store, `T` = Fashion Factory…) | `id` y `name` |
| 72040 | `s9r` | Sueldo = `AVERAGE_SALARY × salaryModifier` | `wage` |
| 72052 | `o9r` | Unidades/h de producción | `production_units_per_hour()` |
| 70532 | `a9r` | En qué tienda se vende un producto | `calc_store()` |
| 141484 | `export { … vIr as ci, RIr as cj … }` | Para seguir los alias | — |

**`GamePages-Dabhu5X5.js`**
| Línea | Función / variable | Qué es | En la extensión |
|---|---|---|---|
| 9 | `import { … ci as jRe, cj as GRe, cl as ti, cm as Fr, cD as K0 … }` | Trae las constantes de index | — |
| 3899 | `AM` | Sueldo de la tienda | `store.wage` |
| 3905 | `TM` | Unidades vendidas por hora | `store_units_per_hour()` |
| 3909 | `NS` | Nivel, bonus de ventas y clima | `store_units_per_hour()` |
| 3918 | `Upt` | Modelo de retail | `store_units_per_hour()` |
| 3945 | `Vpt` | Paso final del modelo | `store_units_per_hour()` |
| 81213 | `pUt` | Tabla del modelo de retail | `SIMCO_RETAIL_MODEL` |
| 81219 | `Cb` | Elige el modelo según la economía y la calidad | `calc_store()` |
| 81252 | `bUt` | Componente del Sales calculator | `calc_store()` |

**Para actualizar si el juego cambia:** en DevTools → Sources → Ctrl+Shift+F, buscá `RETAIL_MODELING_QUALITY_WEIGHT`, `AVERAGE_SALARY` o `Units sold an hour` y seguí las funciones de esta tabla.

### 5.3 Fórmulas

**Tienda** (copiada del Sales calculator: `TM` / `NS` / `Upt` / `Vpt`)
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

precio de venta       = averagePrice redondeado a 1 decimal (igual que el juego)
Revenue less wages/u  = precio − sueldo × nivel × (1 + admin) / unidades/h
$/h                   = (Revenue less wages/u − costo del producto) × unidades/h
```
El **precio óptimo** del tooltip se busca probando entre el 30% y el 250% del `averagePrice`.

**Producción** (`o9r`)
```
unidades/h = producedPerHourRaw × (1 + modificador del servidor) × (345 / SALARY_MID)^salaryModifier
             ÷ (1 − bonus de producción) × nivel
worker/u   = sueldo × nivel / unidades/h            ("Unit worker cost")
admin/u    = worker/u × admin%                      ("Unit admin cost")
costo/u    = insumos + worker/u + admin/u
transporte = precio de Transport (kind 13) × unidades de transporte × (100% | 50% | 0%)
fee/u      = precio × 4%
amarillo   = (precio − costo/u) × unidades/h
celeste    = (precio − fee/u − transporte − costo/u) × unidades/h
```

**Costo "producido"**: insumos (cada uno según su propia elección) + worker + admin, sin fee ni transporte. Es en cadena, con protección contra ciclos.

### 5.4 Validación
| Prueba | Juego | Panel |
|---|---|---|
| Gloves, Sales calculator (Q0, nivel 1, 2%, admin 5,88%) a $54,69 | 15,39 u/h · $33,32 | 15,39 u/h · $33,33 |
| Leather, Production calculator (nivel 1) | 29,40 u/h · worker $4,69 · admin $0,28 | igual |
| Sneakers en tienda nivel 2 a $34,8 | 50,84 u/h | 51,02 u/h |
| Stiletto en tienda nivel 2 a $62,1 | 37,05 u/h | 37,69 u/h |

---

## 6. Pendientes e ideas

- **Costo "Stock"**: el "Profit per unit" de la pantalla de venta del juego usa lo que **realmente** te costó tu stock (`/api/v3/resources/{companyId}/`). El panel usa precio de mercado o costo producido, por eso los $/h no son idénticos. Falta una tercera opción "Stock" (requiere leer tu inventario).
- **Productos de temporada**: aparecen arriba de todo (Icecream, Tree, Navidad…) aunque estén fuera de temporada. Ocultarlos o marcarlos.
- **Capacidad**: "producido" no revisa si tenés edificios suficientes (ej.: 139 Gloves/h piden ~70 Leather/h, y un Ranch nivel 2 da ~59/h).
- **Restaurant**: usa otro modelo de venta; se lista sin ganancias.
- **Productos con modelo por calidad** (Tree): no soportados en Tienda.
- **Production speed**: se aplica como `÷ (1 − bonus)`, sin confirmar del todo.
- **Admin overhead / Sales speed**: se cargan a mano; se podrían leer de la API.
- **Compra desde el panel** (`market-order/take`, en `endpoints.js`): sin conectar a propósito. Si se conecta, que sea un botón por compra, nunca automático (automatizar puede ir contra las reglas del juego).

---

## 7. Historial (git)
```
docs: add README
feat: add simco-ext browser extension
feat: use game average price for retail and show unit production costs
feat: add ES/EN language toggle, production sort options and extension icons
```
