# CLAUDE.md

## simco-ext (extensión de Sim Companies)

- **Nunca hacer solicitudes al servidor del juego.** La extensión solo escucha: los datos llegan cuando el juego los pide y `hook.js` copia la respuesta sin modificarla. No agregar `fetch`, `XMLHttpRequest`, `sendBeacon` ni timers que pidan datos, tampoco "solo si falta" ni al abrir/reactivar un panel. Si un dato no llegó, se muestra vacío o `no_data` hasta que el juego lo pida.
- Guardar en `chrome.storage.local` una copia de lo que ya llegó está permitido (no es un pedido).
- `endpoints.js` es solo catálogo: no se carga en `manifest.json` y no debe conectarse.
- **Todo el código fuente en inglés y snake_case**: variables, funciones, claves de objetos, claves de i18n, clases CSS, ids, eventos, claves de `chrome.storage` y comentarios. Constantes en `UPPER_SNAKE_CASE`. Excepciones: APIs del navegador y campos que manda el juego (`averagePrice`, `economyState`…), que se leen tal cual. Los textos visibles en español van solo en `i18n.js`.
