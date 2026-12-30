// Simulador de pipelines (js/sim/pipeline.js): qué frena cada control, según las lecciones pipetoken a pipedetectar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const w = loadSite(['data/scenes.js', 'i18n/labels.js', 'i18n/es.js', 'i18n/en.js', 'js/sim/pipeline.js']);
const P = w.CLPL, res = (a, ...on) => P.run(a, P.make(on)), ids = P.CONTROLS.map(c => c.id);
const subsets = (list, max) => list.reduce((acc, x) => acc.concat(acc.filter(s => s.length < max).map(s => [...s, x])), [[]]);

test('sin controles, todo ataque que usa el rol llega a la cuenta entera', () => {
  for (const a of ['branch', 'dep', 'admin', 'key']) assert.equal(res(a).reach.length, 4, a);
  assert.equal(res('foreign').result, 'na', 'sin OIDC el rol no confía en Azure DevOps');
  assert.equal(res('image').reach.join(), 'web');
});

test('cada ataque se detiene con su control', () => {
  for (const [a, by, extra] of [['branch', 'branchCtl'], ['branch', 'approval'], ['dep', 'pinned'], ['admin', 'fewAdmins'], ['key', 'oidc'], ['foreign', 'exactSub', 'oidc'], ['image', 'immutable'], ['image', 'sign']]) {
    const r = res(a, by, ...(extra ? [extra] : []));
    assert.equal(r.result, 'stopped', `${a} con ${by}`); assert.equal(r.by, by); assert.equal(r.reach.length, 0);
  }
});

test('lo que un control no frena: los candados no ven dependencias, y la firma tampoco', () => {
  assert.equal(res('dep', 'branchCtl', 'approval', 'fewAdmins', 'sign').result, 'wide');
  assert.equal(res('admin', 'branchCtl', 'approval').result, 'wide');
  assert.equal(res('key', 'branchCtl', 'approval', 'fewAdmins').result, 'wide');
});

test('un rol por aplicación no limita nada si es administrador', () => {
  assert.equal(res('dep', 'perApp').result, 'wide');
  assert.equal(res('dep', 'noAdmin').reach.join(), 'web,pay,rep');
  assert.equal(res('dep', 'noAdmin', 'perApp').result, 'contained');
});

test('las alertas avisan, pero no detienen; la de roles no ve la imagen cambiada', () => {
  const r = res('dep', 'alerts');
  assert.ok(r.seen); assert.equal(r.result, 'wide');
  assert.equal(res('image', 'alerts').seen, false);
});

test('encender un control nunca empeora un ataque, salvo que OIDC abre el de la conexión ajena', () => {
  for (const on of subsets(ids, 4)) for (const x of ids.filter(i => !on.includes(i))) for (const a of P.ATTACKS) {
    if (a === 'foreign' && x === 'oidc') continue;
    assert.ok(res(a, ...on, x).reach.length <= res(a, ...on).reach.length, `${a}: ${on} + ${x}`);
  }
});

test('cada reto tiene solución con el máximo de controles, y no con uno menos', () => {
  for (const [id, ch] of Object.entries(P.CHALLENGES)) {
    const ok = P.allowed(ch), sols = subsets(ok, ch.max).filter(s => P.check(id, P.make(s)).done);
    assert.ok(sols.length, `${id}: sin solución`);
    assert.ok(sols.every(s => s.length === ch.max), `${id}: sobra algún control`);
    assert.equal(P.check(id, P.none()).done, false);
  }
});

test('todos los textos del simulador existen en los dos idiomas, y las lecciones enlazadas también', () => {
  const steps = new Set(); for (const on of subsets(ids, 3)) for (const a of P.ATTACKS) P.run(a, P.make(on)).steps.forEach(s => steps.add('plS_' + s.k));
  const keys = [...steps, ...P.ATTACKS.flatMap(a => ['plA_' + a, 'plD_' + a]), ...ids.flatMap(i => ['plK_' + i, 'plKD_' + i]),
    ...Object.keys(P.PRESETS).flatMap(p => ['plPre_' + p, `plPre_${p}_ctx`]), ...Object.keys(P.CHALLENGES).flatMap(p => ['', '_t', '_ctx', '_ok', '_h1', '_h2'].map(x => 'plCh_' + p + x))];
  for (const l of ['es', 'en']) for (const k of keys) assert.ok(w.TXT[l].ui[k], `${l}: ${k}`);
  for (const c of P.CONTROLS) assert.ok(w.LESSON_ORDER.includes(c.lesson), c.id);
});
