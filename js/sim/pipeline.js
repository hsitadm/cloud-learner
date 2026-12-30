/* Cloud Learner — js/sim/pipeline.js
   Motor del simulador de pipelines (#sim/pipeline): con unos controles encendidos, ¿hasta dónde llega cada ataque?
   Sin DOM: se prueba en tests/unit/pipeline.test.mjs. Resume las reglas de las lecciones pipetoken a pipedetectar;
   es un modelo para aprender, no una evaluación de un entorno real. Los textos son las claves pl* de i18n/*.js. */
(function (root) {
  // Cada control: dónde se configura (g) y qué lección lo explica.
  const CONTROLS = [
    { id: 'branchCtl', g: 'ado', lesson: 'pipecierre' }, { id: 'approval', g: 'ado', lesson: 'pipecierre' },
    { id: 'fewAdmins', g: 'ado', lesson: 'pipecierre' }, { id: 'pinned', g: 'ado', lesson: 'pipeimagen' },
    { id: 'oidc', g: 'id', lesson: 'pipetoken' }, { id: 'exactSub', g: 'id', lesson: 'pipetoken' },
    { id: 'noAdmin', g: 'aws', lesson: 'pipepermisos' }, { id: 'perApp', g: 'aws', lesson: 'pipepermisos' },
    { id: 'immutable', g: 'img', lesson: 'pipeimagen' }, { id: 'sign', g: 'img', lesson: 'pipeimagen' },
    { id: 'alerts', g: 'see', lesson: 'pipedetectar' }];
  const ATTACKS = ['branch', 'dep', 'admin', 'key', 'foreign', 'image'];

  // Lo que abre el rol (o la llave). Un rol administrador lo abre todo aunque haya uno por aplicación.
  const roleReach = c => !c.noAdmin ? ['web', 'pay', 'rep', 'iam'] : c.perApp ? ['web'] : ['web', 'pay', 'rep'];

  /** steps: { at: pieza, r: 'pass' | 'stop', k: texto, by: control }. result: stopped | contained | wide | na. */
  function run(attack, c) {
    const steps = [], pass = (at, k) => steps.push({ at, r: 'pass', k });
    const end = (result, reach = [], seen = false) => ({ attack, steps, result, reach, seen, by: (steps.find(s => s.r === 'stop') || {}).by || null });
    const stop = (at, k, by) => { steps.push({ at, r: 'stop', k, by }); return end('stopped'); };
    const useRole = () => {
      const reach = roleReach(c), one = reach.length === 1;
      pass('role', one ? 'roleWeb' : c.noAdmin ? 'roleApps' : 'roleAdmin');
      if (c.alerts) steps.push({ at: 'alert', r: 'pass', k: 'seen', by: 'alerts' });
      return end(one ? 'contained' : 'wide', reach, !!c.alerts);
    };
    if (attack === 'branch') {
      pass('pipe', 'branchRun');
      if (c.branchCtl) return stop('conn', 'branchStop', 'branchCtl');
      if (c.approval) return stop('conn', 'approvalStop', 'approval');
      pass('conn', 'connOpen'); return useRole();
    }
    if (attack === 'dep') {
      if (c.pinned) return stop('pipe', 'pinnedStop', 'pinned');
      pass('pipe', 'depIn'); pass('conn', c.branchCtl || c.approval ? 'depLocks' : 'connOpen'); return useRole();
    }
    if (attack === 'admin') {
      if (c.fewAdmins) return stop('conn', 'adminStop', 'fewAdmins');
      pass('conn', c.branchCtl || c.approval ? 'adminOff' : 'adminNoLocks'); return useRole();
    }
    if (attack === 'key') {
      if (c.oidc) return stop('role', 'keyNone', 'oidc');
      pass('role', 'keyUse'); return useRole();
    }
    if (attack === 'foreign') {
      if (!c.oidc) { pass('role', 'foreignNa'); return end('na'); }
      if (c.exactSub) return stop('role', 'subStop', 'exactSub');
      pass('role', 'subAny'); return useRole();
    }
    if (attack === 'image') {
      if (c.immutable) return stop('ecr', 'immStop', 'immutable');
      pass('ecr', 'immPass');
      if (c.sign) return stop('web', 'signStop', 'sign');
      pass('web', 'imgRuns'); if (c.alerts) pass('alert', 'imgUnseen');
      return end('contained', ['web']);
    }
    throw new Error('ataque desconocido: ' + attack);
  }
  const all = c => ATTACKS.map(a => run(a, c));
  const none = () => Object.fromEntries(CONTROLS.map(x => [x.id, false]));
  const make = ids => ({ ...none(), ...Object.fromEntries(ids.map(i => [i, true])) });
  const count = c => CONTROLS.filter(x => c[x.id]).length;

  const PRESETS = { open: [], door: ['branchCtl', 'approval', 'fewAdmins', 'oidc', 'exactSub'], full: CONTROLS.map(x => x.id) };
  /* Retos: groups limita qué controles se pueden usar; max, cuántos; tests, lo que debe cumplirse. */
  const CHALLENGES = {
    p1: { max: 2, groups: ['ado'], tests: [{ a: 'branch', want: 'stopped' }, { a: 'admin', want: 'stopped' }] },
    p2: { max: 2, tests: ATTACKS.map(a => ({ a, want: 'small' })) },
    p3: { max: 6, tests: ATTACKS.map(a => ({ a, want: 'stopped' })) } };
  const allowed = ch => CONTROLS.filter(x => !ch.groups || ch.groups.includes(x.g)).map(x => x.id);
  function check(id, c) {
    const ch = CHALLENGES[id], n = count(c);
    const tests = ch.tests.map(t => { const r = run(t.a, c); return { ...t, got: r.result, ok: t.want === 'small' ? r.result !== 'wide' : r.result === 'stopped' }; });
    return { tests, used: n, max: ch.max, within: n <= ch.max, done: n <= ch.max && tests.every(t => t.ok) };
  }
  root.CLPL = { CONTROLS, ATTACKS, PRESETS, CHALLENGES, run, all, none, make, count, allowed, check };
})(typeof window !== 'undefined' ? window : globalThis);
