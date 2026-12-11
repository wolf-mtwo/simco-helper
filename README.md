# SimCo Helper

Extensión de Chrome (Manifest V3) para **Sim Companies**. Agrega un panel a la derecha del juego que calcula cuánto deja cada producto **por hora y por día**, tanto para venderlo en tus tiendas como para fabricarlo y venderlo en el Exchange, y un panel a la izquierda para planificar la producción.

- Reinos: **Magnates** (`realm = 0`) y **Emprendedores** (`realm = 1`). El reino se detecta solo por la URL de los pedidos del juego (`/market-ticker/{realm}/`, `/weather/{realm}/`, `/market/{realm}/{kind}/`, `/production-modifiers/{realm}/`, `/api/v4/{realm}/resources-retail-info/`) y se muestra junto al nombre del panel. Cada reino tiene sus propios datos; las respuestas sin reino en la URL (almacén, compañía…) esperan hasta saber el reino (máx. 5 s, después usan el último guardado).
- Estado al 16/11/2026: funcionando en Chrome. Los números se validaron contra el Sales calculator y el Production calculator del juego (diferencias de 0–2%).
- La extensión **solo lee**: no compra, no vende, no hace pedidos al servidor y no toca nada de tu compañía. Usa únicamente las respuestas que el juego ya pidió.

> Las capturas de abajo usan datos de ejemplo e íconos de relleno.

---

## Funciones principales

### Tienda: ganancia por producto vendido en tus tiendas

<img src="docs/screenshots/tienda.png" alt="Tab Tienda" width="250" align="right">

- Un producto por fila, ordenado por **$/h** de mayor a menor, con **$/día**, unidades vendidas por hora, precio de compra en el Exchange (▲/▼) y el precio de venta sugerido por el juego.
- Los **íconos de edificios** de arriba filtran qué tiendas se muestran; **All** prende o apaga todas.
- En cada fila podés escribir tu **precio de compra** y la **calidad (★)**; **Limpiar** los borra.
- La tira de abajo marca qué insumos fabricás vos (**Producido**): el cálculo usa tu costo en vez del precio del Exchange.
- Al pasar el mouse se ve el desglose: ventas − producto − sueldos − admin.

<br clear="right">

### Producción: ganancia por fabricar y vender en el Exchange

<img src="docs/screenshots/produccion.png" alt="Tab Producción" width="250" align="right">

- Cada producto que pueden fabricar tus fábricas, con unidades por hora, precio del Exchange y costo por unidad.
- Dos ganancias: **amarillo** = precio − insumos − sueldos − admin; **celeste** = además resta la comisión del Exchange y el transporte.
- El selector **⇅** ordena por una u otra.
- Tiene en cuenta los bonus de producción del servidor por producto (por ejemplo, Cows +25%).

<br clear="right">

### Ajustes y almacén

<img src="docs/screenshots/ajustes_almacen.png" alt="Ajustes y almacén" width="250" align="right">

- **AJUSTES**: nivel de tienda y fábrica, calidad, administración, velocidad de producción y de venta, transporte y comisión del Exchange. Se guardan por reino. El clima del servidor se lee solo.
- **ⓘ**: dónde verificar cada valor en el juego y el estado de los datos.
- **ALMACÉN**: lo que tenés en el almacén con el precio del Exchange y, entre paréntesis, el precio menos la comisión.
- **IA**: arma un prompt con tu situación (caja, edificios, stock y productos) y lo copia al portapapeles para pegarlo en ChatGPT, Claude, Gemini…
- **ES / EN** cambia el idioma; **ON / OFF** apaga la extensión por completo.

<br clear="right">

### CALC: calculadora de producción

<img src="docs/screenshots/calc.png" alt="Panel CALC" width="250" align="right">

- Pestaña **CALC** en el borde izquierdo.
- **+ Edificio** agrega una fábrica o tienda con su nivel y el producto a fabricar o vender; **Cargar mis edificios** usa los tuyos.
- Cada fila muestra lo producido en las horas elegidas, los insumos que necesita y, en las tiendas, ventas, sueldos, admin, insumos y costo de producción.
- El **total** cruza lo que necesitás con lo que producen tus otros edificios y lo que hay en el almacén, y dice cuánto hay que comprar y cuánto cuesta.

<br clear="right">

### CADENA: cadena de producción con precios editables

<img src="docs/screenshots/cadena.png" alt="Panel CADENA" width="250" align="right">

- Pestaña **CADENA**, al lado de CALC.
- Arriba, los insumos a comprar con su **precio editable** (por defecto el del Exchange) y el costo total.
- Lo que sobra se vende en el Exchange (precio editable) y el **resumen** junta ventas en el Exchange, ventas en tienda, costo de insumos, sueldos y admin en un resultado final.

<br clear="right">

---

## Instalación

1. Abrí `chrome://extensions`.
2. Activá el **Modo desarrollador**.
3. Tocá **Cargar descomprimida** y elegí la carpeta `simco-ext`.

Cada vez que cambia el código: tocá ↻ en la tarjeta de SimCo Helper y recargá el juego con **F5**.

## Cómo llegan los datos

La extensión no pide nada: `hook.js` copia las respuestas que el juego ya recibió. Si falta un dato, abrí la página del juego que lo carga:

| Dato | Dónde abrirlo en el juego |
|---|---|
| Precios del Exchange | **EXCHANGE** (o el botón **Cargar datos** del panel) |
| Info de venta (retail) | Una de tus tiendas o el Sales calculator |
| Almacén | **WAREHOUSE** |
| Edificios, caja | Tu compañía / el mapa |

## Documentación

Detalle completo del panel, los datos que se leen, el modelo de cálculo y las fórmulas en [simco-ext/DOCUMENTACION.md](simco-ext/DOCUMENTACION.md).

## Licencia

[Apache License 2.0](LICENSE).
