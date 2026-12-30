// Pone una versión (?v=…) en los scripts y estilos de index.html, para que el navegador no mezcle una página
// nueva con archivos viejos de su caché. La versión es un hash del contenido: solo cambia si algo cambió.
// js/boot.js lee esa versión de su propia dirección y la usa en lo que carga después (textos, motor, simulador).
//
//   node scripts/stamp-assets.mjs          → actualiza index.html
//   node scripts/stamp-assets.mjs --check  → solo comprueba
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { ROOT } from '../tests/tools/load.mjs';

const DIRS = ['css', 'data', 'i18n', 'js', 'js/sim'];
export function version() {
  const h = createHash('sha256');
  for (const d of DIRS) for (const f of readdirSync(resolve(ROOT, d)).filter(f => /\.(js|css)$/.test(f)).sort()) {
    h.update(`${d}/${f}\n`); h.update(readFileSync(resolve(ROOT, d, f), 'utf8').replace(/\r\n/g, '\n'));
  }
  return h.digest('hex').slice(0, 10);
}
export const stamp = (html, v = version()) => html.replace(/((?:src|href)="(?:css|data|i18n|js)\/[\w/-]+\.(?:js|css))(?:\?v=\w+)?"/g, `$1?v=${v}"`);

if (import.meta.url === `file://${process.argv[1]}`) {
  const p = resolve(ROOT, 'index.html'), now = readFileSync(p, 'utf8'), next = stamp(now);
  if (process.argv.includes('--check')) { if (now !== next) { console.error('✗ index.html tiene una versión vieja. Corre: npm run stamp'); process.exit(1); } console.log('✓ versión de los archivos al día'); }
  else { writeFileSync(p, next); console.log(`✓ index.html con v=${version()}`); }
}
