# Cloud Learner — guía para trabajar en este repositorio

- Sitio estático para aprender la nube con diagramas isométricos animados. Módulos (pestañas, `window.COURSES` en `data/scenes.js`): Gobierno Cloud AWS y Pipelines seguros (Azure DevOps → AWS). Arquitectura en `docs/ARCHITECTURE.md`, temario en `docs/TEMARIO.md`.
- **Idiomas:** español (por defecto) e inglés. Todo texto nuevo va en `i18n/es.js` **y** `i18n/en.js`; las etiquetas de diagramas, en `i18n/labels.js`. La paridad la verifica `npm run test:i18n`.
- **Exactitud:** cada afirmación técnica se verifica contra la documentación oficial antes de escribirla (no de memoria). Si la fuente es nueva, agrégala a `sources/sources.json`. Cuando una lección cubre o retira un tema, actualiza `sources/catalog.json`.
- **Motor de actualización:** `scripts/watch-sources.mjs` propone; no cambia lecciones. Al trabajar un PR de "Revisión de fuentes", resuelve cada punto (escribir, ajustar, retirar o descartar con motivo) y deja `catalog.json` coherente.
- **Lecciones:** escenas en `data/scenes.js` (sin texto, usa `tl()`), textos en `i18n/*.js`, mismo número de pasos y leyendas. Después de cambiar lecciones: `node scripts/gen-lesson-pages.mjs` y `npm test`. El E2E falla si una flecha atraviesa un bloque.
- **Pipelines seguros:** cada lección muestra “mal → ataque → bien → mismo ataque” con las mismas piezas (mismos ids). El flujo `atk` es un ataque que pasa; `bad`, algo que se bloquea. El repositorio es público: solo empresas ficticias y casos ya publicados, nunca datos de clientes, ni anonimizados.
- Estilo del texto: frases cortas, ejemplos concretos, una idea por paso, sin jerga innecesaria; los nombres de servicios y APIs van tal cual en inglés.
- Créditos y licencias: contenido CC BY 4.0 (`LICENSE-CONTENT.md`, crédito “Cloud Learner, por Manchola” con enlace a su LinkedIn); código MIT (`LICENSE`), con el aviso del motor original (Kubernetes Visual, André Luiz). No quitar ninguno de los dos.
