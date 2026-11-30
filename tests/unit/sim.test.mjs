// Motor del simulador de evaluación (js/sim/engine.js): reglas de SCP, RCP, IAM y políticas de recurso.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const w = loadSite(['data/sim.js', 'js/sim/engine.js']);
const { CLSIM: S, CLSIM_DATA: D } = w;
const run = (p, req = {}) => { const st = S.preset(p); return S.evaluate(st, { ...st.req, ...req }); };
const DEV = '111111111111', ML = '333333333333';

test('sin políticas propias, un administrador puede todo (FullAWSAccess y RCPFullAWSAccess)', () => {
  assert.equal(run({}).decision, 'allow');
  assert.equal(run({}, { action: 's3:GetObject' }).decision, 'allow');
});

test('SCP: Deny de regiones bloquea sa-east-1 pero no IAM (global, en NotAction) ni a BreakGlass', () => {
  const p = { add: { root: ['DenyOtherRegions'] } };
  const r = run(p, { region: 'sa-east-1' });
  assert.equal(r.decision, 'deny'); assert.equal(r.layer, 'scp'); assert.equal(r.level, 'Root'); assert.equal(r.policy, 'DenyOtherRegions');
  assert.equal(run(p, { action: 'iam:CreateRole', region: 'sa-east-1' }).decision, 'allow');
  assert.equal(run(p, { region: 'sa-east-1', principal: 'breakglass' }).decision, 'allow');
  assert.equal(run(p, { region: 'eu-west-1' }).decision, 'allow');
});

test('SCP: sin Allow en la OU todo se bloquea (deny implícito en ese nivel)', () => {
  const r = run({ detach: { workloads: ['FullAWSAccess'] } });
  assert.equal(r.decision, 'deny'); assert.equal(r.why, 'noAllow'); assert.equal(r.level, 'Workloads');
});

test('SCP: lista de permitidos — la OU solo permite ec2 y s3, IAM queda bloqueado', () => {
  const p = { detach: { workloads: ['FullAWSAccess'] }, add: { workloads: ['AllowOnlyEC2S3'] } };
  assert.equal(run(p).decision, 'allow');
  assert.equal(run(p, { action: 'iam:CreateRole' }).why, 'noAllow');
});

test('SCP: no afecta a la cuenta de administración ni a los service-linked roles', () => {
  const p = { add: { root: ['DenyOtherRegions'] } };
  assert.equal(run(p, { principal: 'mgmt', region: 'sa-east-1' }).decision, 'allow');
  assert.equal(run(p, { principal: 'slr', region: 'sa-east-1' }).decision, 'allow');
});

test('SCP: tipos de instancia por OU', () => {
  const p = { add: { workloads: ['DenyLargeInstances'], ml: ['AllowMLInstanceTypes'] } };
  assert.equal(run(p, { instanceType: 'p5.48xlarge' }).decision, 'deny');
  assert.equal(run(p, { instanceType: 't3.medium' }).decision, 'allow');
  assert.equal(run(p, { account: ML, instanceType: 'g6.12xlarge' }).decision, 'allow');
  assert.equal(run(p, { account: ML, instanceType: 'p5.48xlarge' }).decision, 'deny');
});

test('SCP: Bedrock solo con modelos aprobados (NotResource)', () => {
  const p = { add: { workloads: ['DenyUnapprovedModels'] } };
  assert.equal(run(p, { action: 'bedrock:InvokeModel', model: 'meta.llama3-70b-instruct-v1:0' }).decision, 'deny');
  assert.equal(run(p, { action: 'bedrock:InvokeModel', model: 'amazon.nova-pro-v1:0' }).decision, 'allow');
});

test('SCP: sin permisos IAM no hay acceso aunque la SCP permita (no otorga)', () => {
  const r = run({}, { principal: 'noperm' });
  assert.equal(r.decision, 'deny'); assert.equal(r.why, 'noIam');
});

test('RCP: el externo necesita bucket policy; el perímetro lo bloquea aunque sea pública', () => {
  assert.equal(run({}, { principal: 'external', action: 's3:GetObject' }).why, 'noCross');
  assert.equal(run({ bucketPolicy: 'public' }, { principal: 'external', action: 's3:GetObject' }).decision, 'allow');
  const r = run({ bucketPolicy: 'public', add: { root: ['DenyOutsideOrg'] } }, { principal: 'external', action: 's3:GetObject' });
  assert.equal(r.decision, 'deny'); assert.equal(r.layer, 'rcp'); assert.equal(r.policy, 'DenyOutsideOrg');
  assert.equal(run({ bucketPolicy: 'public', add: { root: ['DenyOutsideOrg'] } }, { action: 's3:GetObject' }).decision, 'allow');
});

test('RCP: no aplica a servicios sin soporte (EC2) ni exige HTTPS fuera de los soportados', () => {
  const r = run({ add: { root: ['DenyInsecureTransport'] } }, { https: false });
  assert.equal(r.decision, 'allow'); assert.ok(r.steps.some(s => s.layer === 'rcp' && s.why === 'rcpService'));
  assert.equal(run({ add: { root: ['DenyInsecureTransport'] } }, { action: 's3:GetObject', https: false }).decision, 'deny');
});

test('condiciones: operadores negados e IfExists con clave ausente', () => {
  assert.equal(S.condOk({ StringNotEquals: { k: 'a' } }, {}), true);
  assert.equal(S.condOk({ StringEquals: { k: 'a' } }, {}), false);
  assert.equal(S.condOk({ StringEqualsIfExists: { k: 'a' } }, {}), true);
  assert.equal(S.condOk({ StringNotLike: { k: ['t3.*', 'g6.*'] } }, { k: 'g6.12xlarge' }), false);
});

test('escenarios y retos: el estado base no cumple los retos y cada reto tiene una solución', () => {
  for (const [id, ch] of Object.entries(D.challenges)) assert.ok(S.check(S.preset(ch), ch).some(c => !c.ok), `${id} ya resuelto`);
  const sol = { r1: { add: { root: ['DenyOtherRegions'] }, params: { DenyOtherRegions: ['us-east-1', 'sa-east-1'] } }, r2: { add: { workloads: ['DenyLargeInstances'], ml: ['AllowMLInstanceTypes'] } }, r3: { add: { root: ['DenyOutsideOrg'] } } };
  for (const [id, ch] of Object.entries(D.challenges)) {
    const st = S.preset({ ...sol[id], bucketPolicy: ch.bucketPolicy });
    assert.equal(S.check(st, ch).filter(c => !c.ok).length, 0, id);
  }
  for (const id of Object.keys(D.presets)) assert.ok(S.evaluate(S.preset(D.presets[id]), S.preset(D.presets[id]).req).decision, id);
});

test('parámetros: las regiones permitidas de DenyOtherRegions cambian la decisión', () => {
  const st = S.preset({ add: { root: ['DenyOtherRegions'] } });
  assert.equal(S.evaluate(st, { ...st.req, region: 'sa-east-1' }).decision, 'deny');
  st.params.DenyOtherRegions = ['us-east-1', 'sa-east-1'];
  assert.equal(S.evaluate(st, { ...st.req, region: 'sa-east-1' }).decision, 'allow');
  assert.equal(S.evaluate(st, { ...st.req, region: 'eu-west-1' }).decision, 'deny');
  const doc = S.docOf(st, 'DenyOtherRegions');
  assert.equal(doc.Statement[0].Condition.StringNotEquals['aws:RequestedRegion'].length, 2);
});

test('parámetros: modelos aprobados de Bedrock', () => {
  const st = S.preset({ add: { workloads: ['DenyUnapprovedModels'] } });
  const q = { ...st.req, action: 'bedrock:InvokeModel', model: 'meta.llama3-70b-instruct-v1:0' };
  assert.equal(S.evaluate(st, q).decision, 'deny');
  st.params.DenyUnapprovedModels = ['amazon.nova-pro-v1:0', 'meta.llama3-70b-instruct-v1:0'];
  assert.equal(S.evaluate(st, q).decision, 'allow');
});

test('retos: el estado inicial no cumple y la solución sí', () => {
  const ok = (st, id) => S.check(st, D.challenges[id]).every(x => x.ok);
  const r1 = S.preset({ add: { root: ['DenyOtherRegions'] } });
  assert.equal(ok(r1, 'r1'), false, 'con las regiones por defecto (eu-west-1) no alcanza');
  r1.params.DenyOtherRegions = ['us-east-1', 'sa-east-1'];
  assert.equal(ok(r1, 'r1'), true);
  assert.equal(ok(S.preset({}), 'r2'), false);
  assert.equal(ok(S.preset({ add: { workloads: ['DenyLargeInstances'], ml: ['AllowMLInstanceTypes'] } }), 'r2'), true);
  assert.equal(ok(S.preset({ bucketPolicy: 'public' }), 'r3'), false);
  assert.equal(ok(S.preset({ bucketPolicy: 'public', add: { root: ['DenyOutsideOrg'] } }), 'r3'), true);
});
