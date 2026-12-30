// Retos «¿Qué está mal aquí?» (js/sim/cases.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const w = loadSite(['data/scenes.js', 'i18n/labels.js', 'i18n/es.js', 'i18n/en.js', 'js/sim/cases.js']);
const E = w.CLCS;

test('cada caso acepta su línea, rechaza las demás y tiene arreglo', () => {
  for (const c of E.CASES) {
    c.lines.forEach((_, i) => assert.equal(E.answer(c.id, i).ok, c.bad.includes(i), `${c.id}:${i + 1}`));
    assert.equal(E.answer(c.id, 'none').ok, c.bad.length === 0, c.id);
    assert.ok(c.traps.every(t => !c.bad.includes(t)), `${c.id}: una trampa es también la respuesta`);
    assert.equal(!!c.fix, c.bad.length > 0, `${c.id}: arreglo`);
    if (c.fix) assert.ok(c.bad.some(i => !c.fix.includes(c.lines[i])), `${c.id}: el arreglo deja la línea mala`);
  }
  assert.equal(E.CASES.filter(c => !c.bad.length).length, 1, 'un caso está bien a propósito');
});

test('los JSON son válidos, también los corregidos, y solo hay datos ficticios', () => {
  for (const c of E.CASES) {
    if (c.file.endsWith('.json')) for (const l of [c.lines, c.fix || c.lines]) JSON.parse(Array.from(l).join('\n'));
    const all = [...c.lines, ...(c.fix || [])].join('\n');
    for (const n of all.match(/\b\d{12}\b/g) || []) assert.equal(n, '111122223333', c.id);
  }
});

test('las trust policy corregidas exigen aud y sub exactos', () => {
  for (const c of E.CASES.filter(c => c.file === 'trust-policy.json')) {
    const k = JSON.parse(Array.from(c.fix || c.lines).join('\n')).Condition;
    assert.deepEqual(Object.keys(k), ['StringEquals']);
    assert.ok(Object.keys(k.StringEquals).some(x => x.endsWith(':sub')) && Object.values(k.StringEquals).every(v => !v.includes('*')), c.id);
  }
});

test('todos los textos existen en los dos idiomas y la lección enlazada también', () => {
  for (const c of E.CASES) {
    const keys = ['t', 'ctx', 'why', 'do', 'a', 'b', 'c', 'fix', ...(c.fix ? ['err'] : []), ...(c.note ? ['note'] : []), ...c.traps.map(t => 'x' + t)];
    for (const l of ['es', 'en']) for (const k of keys) assert.ok(w.TXT[l].ui[`cs_${c.id}_${k}`], `${l}: cs_${c.id}_${k}`);
    assert.ok(w.LESSON_ORDER.includes(c.lesson), c.id);
  }
});
