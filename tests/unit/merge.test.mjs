// Herencia de políticas declarativas (js/sim/merge.js), con los ejemplos de la guía de AWS Organizations.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const { CLMERGE: M } = loadSite(['js/sim/merge.js']);
const A = { tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@assign': ['Development', 'Support'] } } } };
const eff = (...docs) => JSON.parse(JSON.stringify(M.effective(docs.map((doc, i) => ({ name: ['Root', 'OU', 'cuenta'][i], doc })))));

test('ejemplo 1: @@assign en la OU reemplaza los valores del Root', () => {
  const B = { tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@assign': ['Sandbox'] }, enforced_for: { '@@assign': ['redshift:*', 'dynamodb:table'] } } } };
  assert.deepEqual(eff(A, B).eff, { tags: { costcenter: { tag_key: 'CostCenter', tag_value: ['Sandbox'], enforced_for: ['redshift:*', 'dynamodb:table'] } } });
});

test('ejemplo 2: @@append suma a la lista heredada', () => {
  const C = { tags: { costcenter: { tag_key: { '@@assign': 'CostCenter' }, tag_value: { '@@append': ['Marketing'] } } } };
  assert.deepEqual(eff(A, C).eff.tags.costcenter.tag_value, ['Development', 'Support', 'Marketing']);
});

test('@@remove quita solo los valores indicados', () => {
  const C = { tags: { costcenter: { tag_value: { '@@append': ['Marketing'] } } } };
  const D = { tags: { costcenter: { tag_value: { '@@remove': ['Development', 'Marketing'] } } } };
  assert.deepEqual(eff(A, C, D).eff.tags.costcenter.tag_value, ['Support']);
});

test('ejemplo 4: el padre bloquea la clave con @@none y solo permite @@append en los valores', () => {
  const E = { tags: { project: { tag_key: { '@@operators_allowed_for_child_policies': ['@@none'], '@@assign': 'Project' }, tag_value: { '@@operators_allowed_for_child_policies': ['@@append'], '@@assign': ['Maintenance', 'Escalations'] } } } };
  const F = { tags: { project: { tag_key: { '@@assign': 'PROJECT' }, tag_value: { '@@append': ['Escalations - research'] } } } };
  const r = eff(E, F);
  assert.equal(r.eff.tags.project.tag_key, 'Project');
  assert.deepEqual(r.eff.tags.project.tag_value, ['Maintenance', 'Escalations', 'Escalations - research']);
  assert.ok(r.notes.some(n => n.result === 'ignored' && n.path === 'tags.project.tag_key' && n.op === '@@assign'));
});

test('una restricción en un ancestro alcanza a los nodos de abajo; un hijo no puede ampliarla', () => {
  const R = { ec2_attributes: { '@@operators_allowed_for_child_policies': ['@@none'], instance_metadata_defaults: { http_tokens: { '@@assign': 'required' } } } };
  const O = { ec2_attributes: { '@@operators_allowed_for_child_policies': ['@@all'] } };
  const X = { ec2_attributes: { instance_metadata_defaults: { http_tokens: { '@@assign': 'optional' } } } };
  const r = eff(R, O, X);
  assert.equal(r.eff.ec2_attributes.instance_metadata_defaults.http_tokens, 'required');
  assert.ok(r.notes.some(n => n.result === 'ignored' && n.level === 'cuenta'));
});

test('@@append con un valor que no es lista es inválido', () => {
  const r = eff(A, { tags: { costcenter: { tag_key: { '@@append': 'X' } } } });
  assert.ok(r.notes.some(n => n.result === 'invalid' && n.why === 'needsList'));
});
