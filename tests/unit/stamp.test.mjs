// Versión de los archivos: evita mezclar una página nueva con código viejo del caché del navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT } from '../tools/load.mjs';
import { stamp, version } from '../../scripts/stamp-assets.mjs';

const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');

test('index.html tiene la versión actual (corre npm run stamp)', () => assert.equal(html, stamp(html)));
test('todos los scripts y estilos propios llevan la versión', () => {
  const own = [...html.matchAll(/(?:src|href)="((?:css|data|i18n|js)\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(own.length >= 6);
  for (const u of own) assert.ok(u.endsWith(`?v=${version()}`), u);
});
test('volver a poner la versión reemplaza la anterior', () => {
  assert.equal(stamp('<script src="js/boot.js?v=viejo"></script>', 'abc'), '<script src="js/boot.js?v=abc"></script>');
});
