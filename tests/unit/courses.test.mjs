// Módulos del sitio (window.COURSES): cada sección pertenece a un solo módulo y sus lecciones van seguidas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadSite, ROOT } from '../tools/load.mjs';
import { mainText } from '../../scripts/watch-sources.mjs';

const w = loadSite(['data/meta.js', 'data/scenes.js', 'i18n/labels.js', 'i18n/es.js', 'i18n/en.js']);
const calls = [], H = new Proxy({}, { get: (_, k) => (...a) => { if (k === 'tl') calls.push(a[0]); return k === 'at' ? [0, 0] : k === 'tl' ? a[0] : { id: a[0], c: a[3] }; } });
const S = w.buildScenes(H);
const course = id => w.COURSES.find(c => c.mods.includes(S[id].mod))?.id;

test('cada sección está en un solo módulo, con lecciones, textos, pestaña y fecha de verificación', () => {
  const mods = Array.from(w.COURSES).flatMap(c => Array.from(c.mods));
  assert.deepEqual([...mods].sort((a, b) => a - b), Array.from(w.TXT.es.mods, (_, i) => i));
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
  for (const c of w.COURSES) {
    for (const m of c.mods) assert.ok(w.LESSON_ORDER.some(id => S[id].mod === m), `${c.id}: sección ${m} sin lecciones`);
    for (const lang of ['es', 'en']) for (const k of [c.name, c.tab, c.ref]) assert.ok(w.TXT[lang].ui[k], `${lang}.ui.${k}`);
    assert.ok(html.includes(`data-v="${c.id}"`), `pestaña ${c.id}`);
    assert.match(w.K8S_REF[c.id].checked, /^\d{4}-\d\d-\d\d$/);
  }
});

test('las lecciones de un módulo van seguidas en LESSON_ORDER', () => {
  const seq = Array.from(w.LESSON_ORDER, id => course(id)).filter((c, i, a) => c !== a[i - 1]);
  assert.deepEqual(seq, [...new Set(seq)]);
});

test('las escenas no fijan el idioma al cargar: tl() solo se llama al dibujar cada paso', () => {
  assert.deepEqual(calls, []);
});

test('las etiquetas de las escenas de pipelines existen', () => {
  for (const id of w.LESSON_ORDER.filter(x => course(x) === 'pipelines')) S[id].steps.forEach(s => s.s());
  for (const k of new Set(calls)) assert.ok(k in w.TXT.es.lbl, `falta la etiqueta ${k}`);
});

test('en pipelines, todo paso de ataque usa el flujo "atk" y el siguiente ataque queda bloqueado', () => {
  for (const id of w.LESSON_ORDER.filter(x => course(x) === 'pipelines')) {
    const st = S[id].steps, i = st.findIndex(s => s.k === 'problema') + 1, atk = st[i].s().f;
    assert.equal(st[i].k, 'ataque', `${id}: después de "problema" va el ataque`);
    assert.ok(atk.length && atk.every(f => f[3] === 'atk'), `${id}: ataque`);
    // Otros pasos de ataque (catálogo de puertas de entrada) también muestran un ataque que pasa.
    for (const s of st.filter(s => s.k === 'ataque')) assert.ok(s.s().f.some(f => f[3] === 'atk'), `${id}: ataque sin flujo atk`);
    // En el mismo ataque un tramo queda bloqueado, y ningún ataque sale de la pieza que bloquea.
    // El caso completo pone primero la capa que solo avisa: su primer ataque se repite, ya bloqueado, en el paso 6.
    const same = st[id === 'pipecaso' ? 5 : i + 2].s().f, stop = same.filter(f => f[3] === 'bad').map(f => f[1]);
    assert.ok(stop.length, `${id}: mismo ataque`);
    assert.ok(!same.some(f => stop.includes(f[0]) && f[3] === 'atk'), `${id}: el ataque sigue después del bloqueo`);
  }
});

test('en pipelines, cada llave lleva el color de la puerta que abre y ninguna se repite', () => {
  // [lección, paso, prefijo de la llave, prefijo de la puerta]
  for (const [id, n, key, door] of [['pipeedificio', 6, 'k', 'o'], ['pipepiezas', 10, 'i', 'k'], ['pipepiezas', 10, 'c', 'k']]) {
    const e = S[id].steps[n - 1].s().e, col = k => [0, 1, 2].map(i => e.find(b => b.id === k + i).c);
    assert.equal(new Set(col(key)).size, 3, `${id}-${n}: llaves del mismo color`);
    assert.deepEqual(col(key), col(door), `${id}-${n}: la llave no coincide con su puerta`);
    // Los puntos que viajan también: lo que entra y sale de cada llave lleva su color.
    for (const [i, c] of col(key).entries()) for (const f of S[id].steps[n - 1].s().f.filter(f => f[0] === key + i || f[1] === key + i)) assert.equal(f[4], c, `${id}-${n}: el punto ${f[0]}→${f[1]} no lleva el color de su carril`);
  }
});

test('el motor de fuentes lee solo el contenido principal de Microsoft Learn', () => {
  const page = n => `<html><nav>menú ${n}</nav><main id="main" role="main"><h1>Approvals</h1><p>texto</p></main><footer>${n}</footer></html>`;
  assert.equal(mainText(page(1)), 'Approvals texto');
  assert.equal(mainText(page(1)), mainText(page(2)));
});

test('caso completo: cada capa reduce lo que alcanza el ataque', () => {
  const st = S.pipecaso.steps, hit = n => st[n - 1].s().e.filter(b => /^o\d$/.test(b.id) && b.c === 'red').length;
  assert.deepEqual([2, 4, 6, 7, 9].map(hit), [3, 3, 0, 3, 1]);
});

test('todo color de carril tiene su estilo: sin él, la flecha no se ve', () => {
  const css = readFileSync(new URL('../../css/app.css', import.meta.url), 'utf8');
  for (const id of w.LESSON_ORDER) S[id].steps.forEach((s, n) => (s.s().f || []).forEach(f => { if (f[4]) assert.ok(css.includes(`.ln-${f[4]}{`), `${id}-${n + 1}: falta .ln-${f[4]}`); }));
});

test('ninguna sección junta demasiadas lecciones: el menú se lee igual en todos los módulos', () => {
  for (const c of w.COURSES) for (const m of c.mods) {
    const n = w.LESSON_ORDER.filter(id => S[id].mod === m).length;
    assert.ok(n <= 4, `${c.id}: la sección "${w.TXT.es.mods[m]}" tiene ${n} lecciones; divídela`);
  }
});
