// Motor de actualización (scripts/watch-sources.mjs), sin red: extracción y comparación.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extract, compare, mainText } from '../../scripts/watch-sources.mjs';

const CAT = { c: { policyTypes: { A_POLICY: { name: 'A', status: 'covered', lesson: 'a' }, B_POLICY: { name: 'B', status: 'planned', lesson: null } } } };
const ENUM = { id: 'api', type: 'enum', pattern: 'Valid Values:\\s*([A-Z0-9_ |]+)', catalog: 'policyTypes' };
const page = s => `<html><nav>menú</nav><div id="main-col-body">${s}</div><awsdocs-page-footer>pie</awsdocs-page-footer></html>`;

test('enum: lee los valores válidos y no se lleva la palabra siguiente', () => {
  assert.deepEqual(extract(ENUM, page('<p>Valid Values: A_POLICY | B_POLICY</p><p>Required: Yes</p>')).items, ['A_POLICY', 'B_POLICY']);
});

test('enum: un tipo nuevo se propone agregar; uno que desaparece se propone retirar', () => {
  const now = extract(ENUM, page('Valid Values: A_POLICY | C_POLICY Required'));
  const r = compare('c', ENUM, now, { items: ['A_POLICY', 'B_POLICY'] }, CAT);
  assert.equal(r.add.length, 1); assert.match(r.add[0], /C_POLICY/);
  assert.equal(r.retire.length, 1); assert.match(r.retire[0], /B_POLICY/);
});

test('page: solo cuenta el texto principal; un cambio pide revisar las lecciones', () => {
  const src = { id: 'p', type: 'page', url: 'u', lessons: ['scp'] };
  assert.equal(mainText(page('<p>Hola</p>')), 'Hola');
  const a = extract(src, page('Hola')), b = extract(src, page('Hola mundo'));
  assert.deepEqual(compare('c', src, a, a, CAT).review, []);
  assert.match(compare('c', src, b, a, CAT).review[0], /scp/);
});

test('rss: solo anuncios con palabras clave, y cada uno una sola vez', () => {
  const src = { id: 'r', type: 'rss', keywords: ['AWS Organizations'] };
  const xml = '<item><title>Nuevo en AWS Organizations</title><link>l1</link><pubDate>d</pubDate></item><item><title>Otra cosa</title><link>l2</link></item>';
  const now = extract(src, xml);
  assert.equal(now.items.length, 1);
  assert.equal(compare('c', src, structuredClone(now), null, CAT).news.length, 1);
  assert.equal(compare('c', src, structuredClone(now), now, CAT).news.length, 0);
});
