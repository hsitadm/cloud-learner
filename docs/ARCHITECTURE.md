# Arquitectura

## Sitio

Sitio estático, sin build. Scripts clásicos que se cargan en orden: `js/geometry.js` (geometría isométrica, íconos, ayudantes de escena) → `js/content.js` (idioma activo y armado de lecciones) → `js/renderer.js` (dibujo y animación) → `js/ui.js` (navegación, pasos, búsqueda, progreso). `js/boot.js` carga solo los textos del idioma en uso (español por defecto).

Una lección es la suma de:

- **Escenas** (`data/scenes.js`): por cada paso, las entidades (`e`), las líneas (`l`) y los flujos animados (`f`). Neutras en idioma; las etiquetas usan `tl(clave)`.
- **Textos** (`i18n/es.js`, `i18n/en.js`): título, objetivos, pasos (`n`, `h`, `p`, `key`/`good`/`warn`, `tbl`, `chg`, métricas `m`) y leyendas (`cap`).
- **Etiquetas** (`i18n/labels.js`): textos cortos de los diagramas en los dos idiomas.

`LESSON_ORDER` define el orden; `mod` en la escena define el módulo (sección del menú, `mods` en los textos).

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
