// Revisor de SCP (js/sim/reviewer.js): sintaxis y tamaño de la guía de AWS Organizations y errores frecuentes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const { CLRV: R } = loadSite(['js/sim/reviewer.js']);
const keys = list => list.map(f => f.k);
const rv = doc => R.review(typeof doc === 'string' ? doc : JSON.stringify(doc, null, 2));

test('JSON roto y elementos no soportados (Principal) son errores', () => {
  assert.ok(keys(rv('{ "Version": ').errors).includes('json'));
  const r = rv({ Version: '2012-10-17', Statement: [{ Effect: 'Deny', Principal: '*', Action: 's3:*', Resource: '*' }] });
  assert.ok(keys(r.errors).includes('principal'));
  assert.ok(keys(rv({ Version: '2008-10-17', Statement: [{ Effect: 'Deny', Action: 's3:*', Resource: '*' }] }).errors).includes('version'));
});

test('el ejemplo con errores muestra los riesgos de siempre; el bien hecho no', () => {
  const bad = rv(R.samples.bad);
  const all = [...keys(bad.errors), ...keys(bad.warnings)];
  for (const k of ['principal', 'noBreakGlass', 'regionGlobal', 'sourceIpFas']) assert.ok(all.includes(k), k);
  const good = rv(R.samples.good);
  assert.equal(good.errors.length, 0); assert.equal(good.warnings.length, 0);
  assert.ok(keys(good.oks).includes('hasException'));
});

test('Deny de "*" sin condición es un error', () => {
  assert.ok(keys(rv({ Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: '*', Resource: '*' }] }).errors).includes('denyAll'));
});

test('tamaño: 10.240 caracteres; la consola quita espacios y la CLI no', () => {
  assert.equal(R.LIMIT, 10240);
  const many = { Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: Array.from({ length: 600 }, (_, i) => 'ec2:DescribeThing' + i), Resource: '*', Condition: { ArnNotLike: { 'aws:PrincipalARN': 'arn:aws:iam::*:role/BreakGlass' } } }] };
  const r = rv(many);
  assert.ok(r.size.min > R.LIMIT && keys(r.errors).includes('size'));
  const mid = { ...many, Statement: [{ ...many.Statement[0], Action: many.Statement[0].Action.slice(0, 380) }] };
  const r2 = R.review(JSON.stringify(mid, null, 8));
  assert.ok(r2.size.min <= R.LIMIT && r2.size.raw > R.LIMIT, 'el caso intermedio entra sin espacios y no con espacios');
  assert.ok(keys(r2.warnings).includes('sizeCli'));
});

test('operadores mal escritos y acciones inválidas', () => {
  const r = rv({ Version: '2012-10-17', Statement: [{ Effect: 'Deny', Action: ['s3 GetObject'], Resource: '*', Condition: { StringNotEqual: { 'aws:RequestedRegion': 'us-east-1' } } }] });
  assert.ok(keys(r.errors).includes('operator') && keys(r.errors).includes('actionFormat'));
});
