# Arquitectura

## Sitio

Sitio estático, sin build. Scripts clásicos que se cargan en orden: `js/geometry.js` (geometría isométrica, íconos, ayudantes de escena) → `js/content.js` (idioma activo y armado de lecciones) → `js/renderer.js` (dibujo y animación) → `js/ui.js` (navegación, pasos, búsqueda, progreso). `js/boot.js` carga solo los textos del idioma en uso (español por defecto).

Una lección es la suma de:

- **Escenas** (`data/scenes.js`): por cada paso, las entidades (`e`), las líneas (`l`) y los flujos animados (`f`). Neutras en idioma; las etiquetas usan `tl(clave)`.
- **Textos** (`i18n/es.js`, `i18n/en.js`): título, objetivos, pasos (`n`, `h`, `p`, `key`/`good`/`warn`, `tbl`, `chg`, métricas `m`) y leyendas (`cap`).
- **Etiquetas** (`i18n/labels.js`): textos cortos de los diagramas en los dos idiomas.

`LESSON_ORDER` define el orden; `mod` en la escena define la sección del menú (`mods` en los textos).

### Módulos

`window.COURSES` (en `data/scenes.js`) agrupa las secciones en módulos. Cada módulo es una pestaña con su menú, su numeración, su progreso y su fecha de verificación (`data/meta.js`); Anterior y Siguiente no salen del módulo. Las lecciones de un módulo van seguidas en `LESSON_ORDER`. Para agregar uno: su entrada en `COURSES`, su botón en `#tabs` (`index.html`), sus claves en `ui` (`name`, `tab`, `ref`), su fecha en `data/meta.js` y su descripción en `COURSE` (`scripts/gen-lesson-pages.mjs`). Lo verifica `tests/unit/courses.test.mjs`.

### Flujos de los diagramas

El cuarto valor de cada flujo (`f`) es su tipo: vacío (solicitud), `heavy`, `hc` (verificación), `bad` (se bloquea: estalla con una X al llegar) y `atk` (ataque que pasa: rombo rojo sobre línea gruesa). `atk` y `bad` se distinguen por forma, no solo por color.

### Versión de los archivos

`scripts/stamp-assets.mjs` (`npm run stamp`) agrega `?v=<hash>` a los scripts y estilos de `index.html`, y `js/boot.js` usa esa misma versión en lo que carga después. Sin eso, tras publicar, un navegador podía combinar la página nueva con el código viejo de su caché. Una prueba falla si la versión no está al día.

## Simulador de políticas

- `data/sim.js`: organización de ejemplo, biblioteca de políticas en JSON (basadas en los ejemplos oficiales), escenarios y retos. Las políticas con `param` y `make` (regiones, tipos de instancia, modelos) arman su JSON con el valor guardado en `st.params`; una política es un solo documento, así que el valor vale en todos los niveles donde está adjunta.
- `js/sim/engine.js`: evalúa una solicitud sin DOM (se prueba en `tests/unit/sim.test.mjs`): SCP con Allow en cada nivel y Deny que gana, RCP sobre el camino del recurso y solo para servicios soportados, excepciones (cuenta de administración, service-linked roles), y luego IAM y política del recurso (misma cuenta o entre cuentas). Soporta `Action`/`NotAction`, `Resource`/`NotResource`, comodines y condiciones `String*`, `Arn*`, `Bool` y `…IfExists`.
- `js/sim/ui.js`: la pantalla `#sim`, cargada bajo demanda; dibuja con el mismo motor de las lecciones. El diagrama es el mapa completo de la organización (cada nodo con sus políticas; clic para editarlo) y la solicitud se dibuja como un camino. Rutas: `#sim` (modo libre), `#sim/<escenario>` (con situación y qué observar), `#sim/reto-<id>` (reto guiado: situación, objetivo, pruebas en vivo y tres pistas en `simCh_<id>_h1..3`), `#sim/merge`. Debajo: evaluación paso a paso, matriz cuentas × regiones y tabla de lo configurado.

- `js/sim/designer.js`: el diseñador de landing zone (`#sim/diseno`), sin DOM: `CLDZ.plan(respuestas)` propone OUs, cuentas, delegaciones, políticas base y fases según la guía de AWS de organización multicuenta; `CLDZ.simSeed` lleva las SCP y RCP base al simulador. Se prueba en `tests/unit/designer.test.mjs`; los textos son las claves `dz*` de `i18n/*.js`.

- `js/sim/pipeline.js`: motor del simulador de pipelines (`#sim/pipeline`), sin DOM: `CLPL.run(ataque, controles)` devuelve los pasos, dónde se detiene y qué alcanza; `CLPL.check(reto, controles)` revisa un reto. Resume las reglas de las lecciones `pipetoken` a `pipedetectar`: si cambia una lección, cambia aquí también. Se prueba en `tests/unit/pipeline.test.mjs` (incluye que cada reto tenga solución); los textos son las claves `pl*`.
- `js/sim/pipeline-ui.js`: su pantalla. La abre `SIMUI`; rutas `#sim/pipeline`, `#sim/pipeline-<escenario>` y `#sim/pipeline-reto-<id>`.
- `js/sim/cases.js` y `js/sim/cases-ui.js`: los retos «¿Qué está mal aquí?» (`#sim/errores`, `#sim/errores-<caso>`). `CLCS.answer(caso, línea)` corrige una respuesta. Se prueba en `tests/unit/cases.test.mjs`; los textos son las claves `cs*`. Los casos resueltos quedan en `localStorage` (`cl-cases`).
- `js/sim/reviewer.js`: el revisor de SCP (`#sim/revisor`), sin DOM: `CLRV.review(texto)` devuelve errores, advertencias, notas y tamaño (sin espacios, como la consola, y con espacios, como la CLI). Se prueba en `tests/unit/reviewer.test.mjs`; los textos son las claves `rv_*`.

Si agregas una política o una condición nueva al simulador, agrega también su prueba en `tests/unit/sim.test.mjs`.

## Motor de actualización

```
sources/sources.json   fuentes oficiales por módulo (qué revisar y cómo)
sources/catalog.json   lo que el curso conoce: tema → estado (covered, planned, retired) y lección
sources/snapshot.json  la última revisión (valores, enlaces, hashes de páginas, anuncios vistos)
scripts/watch-sources.mjs
.github/workflows/watch-sources.yml   cada lunes; abre un PR si hay novedades
docs/updates/AAAA-MM-DD.md            el informe de cada revisión
```

Tipos de fuente:

| Tipo | Qué detecta | Propuesta |
|---|---|---|
| `enum` | Valores válidos de un parámetro de la API (p. ej. los tipos de política de `EnablePolicyType`) | Agregar lo que no está en el catálogo; retirar lo del catálogo que ya no aparece |
| `links` | Enlaces de una página índice | Páginas nuevas (¿tema nuevo?) o que desaparecieron (¿obsoleto?) |
| `page` | Cambios en el texto principal de una página (hash) | Revisar las lecciones que dependen de esa página |
| `rss` | Anuncios de AWS What's New con palabras clave | Leer y decidir |

El motor **no modifica lecciones**: propone. Un PR de revisión se acepta cuando una persona decidió qué hacer con cada punto (escribir o ajustar la lección, actualizar `catalog.json`, o descartar). Si se quiere, una sesión de Claude Code puede tomar ese PR y redactar los cambios de contenido para revisión.

### Agregar un módulo nuevo

1. Agrega el módulo en `sources/sources.json` (con sus fuentes oficiales) y en `sources/catalog.json` (sus temas).
2. Escribe las escenas y los textos de sus lecciones.
3. Corre `make watch` para crear la primera revisión y `make test`.

## Pruebas

- `tests/unit/`: escenas × textos, catálogo × lecciones, SEO, páginas generadas, motor de actualización (sin red).
- `tests/tools/i18n-parity.mjs`: mismas claves, lecciones y pasos en ES y EN.
- `tests/e2e/`: todos los pasos en los dos idiomas, sin errores y sin flechas atravesando bloques; idioma por defecto.
