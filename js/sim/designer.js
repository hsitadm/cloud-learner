/* Cloud Learner — js/sim/designer.js
   Diseñador de landing zone (#sim/diseno): a partir de unas pocas respuestas propone OUs, cuentas,
   administradores delegados, políticas base y un orden para empezar. Sin DOM: se prueba en Node.
   Reglas tomadas de la guía de AWS "Organizing Your AWS Environment Using Multiple Accounts"
   (OUs recomendadas, cuentas de las OUs Security e Infrastructure y qué servicio se delega a cada una)
   y de las lecciones del curso. Es un punto de partida, no un diseño final. Los textos están en i18n (claves dz*). */
(function (root) {
  const acc = (name, role, deleg = []) => ({ name, role, deleg });

  // a = { size: 'small'|'medium'|'large', teams: 1..5, regulated, sandbox, onprem, cicd, acquisitions, regions: [] }
  function plan(a) {
    const size = ['small', 'medium', 'large'].includes(a.size) ? a.size : 'small';
    const med = size !== 'small', big = size === 'large';
    const teams = Math.max(1, Math.min(5, parseInt(a.teams, 10) || 1));
    const T = Array.from({ length: teams }, (_, i) => 'app' + (i + 1));
    const ous = [];

    // Fundacionales. Security siempre: Log Archive y Security Tooling (Control Tower las crea al configurar desde la consola).
    ous.push({ id: 'security', name: 'Security', type: 'foundational', accounts: [
      acc('Log Archive', 'logArchive', ['securityLake']),
      acc('Security Tooling', 'secTooling', ['guardduty', 'securityhub', 'macie', 'detective', 'inspector', 'fms', 'accessAnalyzer', 'config', 'cloudtrail'])] });
    const infra = [];
    if (a.onprem || med) infra.push(acc('Network', 'network', ['ipam', 'networkManager', 'reachability']));
    if (big) infra.push(acc('Identity', 'identity', ['identityCenter', 'orgPolicies', 'rootAccess']));
    if (a.regulated || med) infra.push(acc('Backup', 'backup', ['backup', 'backupPolicies']));
    if (big) { infra.push(acc('Operations Tooling', 'operations', ['accountMgmt', 'systemsManager', 'stacksets'])); infra.push(acc('Monitoring', 'monitoring', ['health', 'storageLens', 'cloudwatch'])); }
    else if (med) infra.push(acc('Operations', 'operationsMon', ['accountMgmt', 'systemsManager', 'health', 'cloudwatch']));
    if (infra.length) ous.push({ id: 'infrastructure', name: 'Infrastructure', type: 'foundational', accounts: infra });

    // Aplicaciones: prod y test separadas, una cuenta por carga.
    ous.push({ id: 'workloads', name: 'Workloads', type: 'applications', accounts: [], kids: [
      { id: 'prod', name: 'Prod', type: 'applications', accounts: T.map(t => acc(t + '-prod', 'workloadProd')) },
      { id: 'test', name: 'Test', type: 'applications', accounts: T.map(t => acc(t + '-test', 'workloadTest')) }] });
    if (a.sandbox) ous.push({ id: 'sandbox', name: 'Sandbox', type: 'experimental', accounts: T.map(t => acc('sbx-' + t, 'sandbox')) });
    if (a.cicd) ous.push({ id: 'deployments', name: 'Deployments', type: 'advanced', accounts: [acc('cicd-prod', 'cicd')] });
    if (med) ous.push({ id: 'policystaging', name: 'Policy Staging', type: 'procedural', accounts: [acc('policy-staging', 'policyStaging')] });
    if (med) ous.push({ id: 'suspended', name: 'Suspended', type: 'procedural', accounts: [] });
    if (a.acquisitions) ous.push({ id: 'transitional', name: 'Transitional', type: 'procedural', accounts: [] });
    if (a.regulated && big) ous.push({ id: 'continuity', name: 'Business Continuity', type: 'advanced', accounts: [acc('data-bunker', 'bunker')] });

    const has = role => ous.some(o => [...o.accounts, ...(o.kids || []).flatMap(k => k.accounts)].some(x => x.role === role));
    const regions = (a.regions && a.regions.length ? a.regions : ['us-east-1']).slice();

    // Políticas base: dónde, qué tipo, cuál y en qué lección se explica.
    const P = [];
    const pol = (lv, kind, key, lesson, extra = {}) => P.push({ lv, kind, key, lesson, ...extra });
    pol('root', 'scp', 'regions', 'recetas', { regions });
    pol('root', 'scp', 'leaveOrg', 'recetas');
    pol('root', 'scp', 'protectSecurity', 'recetas');
    pol('root', 'scp', 'noLongKeys', 'iamataques');
    pol('root', 'scp', 'sessionLimits', 'iamsesiones');
    if (a.regulated) pol('root', 'scp', 'peopleNetwork', 'iamsesiones');
    pol('root', 'rcp', 'outsideOrg', 'perimetro');
    pol('root', 'rcp', 'https', 'rcp');
    pol('root', 'decl', 'ec2', 'declarativas');
    pol('root', 'decl', 's3', 'operativas');
    pol('root', 'decl', 'tags', 'declarativas');
    if (has('backup')) pol('root', 'decl', 'backup', 'backupia');
    if (a.regulated) pol('root', 'decl', 'aiOptOut', 'backupia');
    pol('root', 'svc', 'securityServices', 'segcentral');
    if (has('network')) pol('workloads', 'scp', 'publicNet', 'red');
    if (a.sandbox) pol('sandbox', 'scp', 'sandboxLimits', 'costos');
    if (med) pol('suspended', 'scp', 'suspendAll', 'ous');
    pol('org', 'detect', 'orgTrail', 'detectivos');
    pol('org', 'detect', a.regulated ? 'packsRegulated' : 'packsCis', 'detectivos');
    if (has('monitoring') || has('operationsMon')) pol('org', 'detect', 'crossAccount', 'observabilidad');
    pol('org', 'detect', a.regulated ? 'lockCompliance' : 'lockGovernance', 'observabilidad');
    pol('org', 'identity', 'identityCenter', 'identidad');
    pol('org', 'cost', 'costs', 'costos');

    // Por dónde empezar: tres fases.
    const phases = [
      ['controlTower', 'securityOu', 'orgTrail', 'rootScp', 'identity'],
      ['workloadsOu', 'perimeter', 'securityServices', 'costs'],
      [infra.length ? 'infraOu' : null, 'declarative', has('monitoring') || has('operationsMon') ? 'observability' : null, med ? 'procedural' : null, a.sandbox ? 'sandboxOu' : null, a.cicd ? 'deploymentsOu' : null].filter(Boolean)];

    const accounts = ous.flatMap(o => [...o.accounts.map(x => ({ ...x, ou: o.name })), ...(o.kids || []).flatMap(k => k.accounts.map(x => ({ ...x, ou: o.name + ' / ' + k.name })))]);
    return { size, teams, ous, accounts, policies: P, phases, regions,
      counts: { ous: ous.length + ous.reduce((n, o) => n + (o.kids || []).length, 0), accounts: accounts.length + 1, deleg: accounts.reduce((n, x) => n + x.deleg.length, 0), policies: P.length } };
  }

  // Lleva las políticas base del Root al simulador (organización simplificada del simulador).
  function simSeed(p, base) {
    const st = base();
    const add = n => { if (!st.attach.root.includes(n)) st.attach.root.push(n); };
    ['DenyOtherRegions', 'DenyLeaveOrg', 'DenyStopLogging', 'DenyIAMUserActions', 'DenyOutsideOrg', 'DenyInsecureTransport'].forEach(add);
    st.params.DenyOtherRegions = p.regions.slice();
    return st;
  }

  root.CLDZ = { plan, simSeed };
})(typeof window !== 'undefined' ? window : globalThis);
