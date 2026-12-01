// Diseñador de landing zone (js/sim/designer.js): reglas de la guía de AWS de organización multicuenta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const w = loadSite(['data/sim.js', 'js/sim/engine.js', 'js/sim/designer.js']);
const { CLDZ: Z, CLSIM: S, CLSIM_DATA: D } = w;
const ids = p => p.ous.map(o => o.id);
const roles = p => p.accounts.map(a => a.role);

test('siempre: OU Security con Log Archive y Security Tooling, y Workloads con Prod y Test', () => {
  const p = Z.plan({ size: 'small', teams: 1 });
  assert.equal(ids(p).join(), 'security,workloads');
  assert.ok(roles(p).includes('logArchive') && roles(p).includes('secTooling'));
  assert.equal(p.ous[1].kids.map(k => k.id).join(), 'prod,test');
  assert.equal(p.counts.accounts, 5, 'administración + 2 de Security + prod + test');
});

test('GuardDuty, Security Hub CSPM, Macie y Detective van a la misma cuenta Security Tooling', () => {
  const st = Z.plan({ size: 'medium' }).accounts.find(a => a.role === 'secTooling');
  for (const s of ['guardduty', 'securityhub', 'macie', 'detective']) assert.ok(st.deleg.includes(s), s);
});

test('mediana: Infrastructure, Policy Staging y Suspended; grande: Identity y Monitoring aparte', () => {
  const m = Z.plan({ size: 'medium', teams: 2 });
  assert.ok(['infrastructure', 'policystaging', 'suspended'].every(x => ids(m).includes(x)));
  assert.ok(roles(m).includes('operationsMon') && !roles(m).includes('identity'));
  const g = Z.plan({ size: 'large', teams: 2 });
  assert.ok(roles(g).includes('identity') && roles(g).includes('monitoring') && roles(g).includes('operations'));
});

test('las respuestas agregan OUs y políticas', () => {
  const p = Z.plan({ size: 'small', sandbox: true, cicd: true, acquisitions: true, onprem: true, regulated: true });
  assert.ok(['sandbox', 'deployments', 'transitional', 'infrastructure'].every(x => ids(p).includes(x)));
  assert.ok(roles(p).includes('network') && roles(p).includes('backup'));
  const keys = p.policies.map(x => x.key);
  assert.ok(keys.includes('publicNet') && keys.includes('sandboxLimits') && keys.includes('lockCompliance') && keys.includes('packsRegulated'));
  assert.ok(Z.plan({ size: 'large', regulated: true }).ous.some(o => o.id === 'continuity'));
  assert.ok(!Z.plan({ size: 'large' }).ous.some(o => o.id === 'continuity'));
});

test('las SCP base llegan al simulador con las regiones elegidas', () => {
  const st = Z.simSeed(Z.plan({ regions: ['us-east-1', 'sa-east-1'] }), D.base);
  assert.ok(st.attach.root.includes('DenyOtherRegions') && st.attach.root.includes('DenyOutsideOrg'));
  const q = { ...st.req, region: 'sa-east-1' };
  assert.equal(S.evaluate(st, q).decision, 'allow');
  assert.equal(S.evaluate(st, { ...q, region: 'eu-west-1' }).decision, 'deny');
});
