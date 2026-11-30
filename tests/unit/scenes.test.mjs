// Cada lección tiene el mismo número de pasos en las escenas y en los textos (ES y EN).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const w = loadSite(['data/scenes.js', 'i18n/labels.js', 'i18n/es.js', 'i18n/en.js']);
const H = new Proxy({}, { get: () => () => [0, 0] });
const S = w.buildScenes(H);

test('escenas y textos tienen el mismo número de pasos', () => {
  for (const id of w.LESSON_ORDER) for (const lang of ['es', 'en']) {
    const tx = w.TXT[lang].les[id];
    assert.ok(tx, `${lang}.les.${id}`);
    assert.equal(tx.steps.length, S[id].steps.length, `${lang}.${id}: pasos`);
    assert.equal(w.TXT[lang].cap[id].length, S[id].steps.length, `${lang}.${id}: leyendas`);
    for (const [, at] of tx.goals) assert.ok(at >= 1 && at <= tx.steps.length, `${lang}.${id}: objetivo fuera de rango`);
  }
});

test('cada lección pertenece a un módulo existente', () => {
  for (const id of w.LESSON_ORDER) for (const lang of ['es', 'en']) assert.ok(w.TXT[lang].mods[S[id].mod], `${lang}.${id}.mod`);
});

test('etiquetas de los diagramas en i18n/labels.js, con las mismas claves en ES y EN', () => {
  const lab = loadSite(['i18n/labels.js']);
  assert.deepEqual(Object.keys(lab.TXT.es.lbl).sort(), Object.keys(lab.TXT.en.lbl).sort());
  for (const lang of ['es', 'en']) assert.deepEqual(Object.keys(lab.TXT[lang]), ['lbl'], `${lang}: labels.js solo tiene etiquetas`);
});

test('cada lección cubierta en sources/catalog.json existe en el curso', async () => {
  const { readFileSync } = await import('node:fs');
  const cat = JSON.parse(readFileSync(new URL('../../sources/catalog.json', import.meta.url), 'utf8'));
  for (const [, course] of Object.entries(cat)) if (typeof course === 'object') for (const [, group] of Object.entries(course)) for (const [k, v] of Object.entries(group)) {
    if (v.status === 'covered') assert.ok(w.LESSON_ORDER.includes(v.lesson), `${k}: lección ${v.lesson}`);
  }
});
