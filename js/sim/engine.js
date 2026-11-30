/* Cloud Learner — js/sim/engine.js
   Motor del simulador de evaluación: decide si una solicitud se permite y por qué, combinando
   SCP (identidades de las cuentas miembro), RCP (recursos de las cuentas miembro), la política de
   identidad (IAM) y la política del recurso (bucket policy). Sin DOM: se prueba en Node.

   Reglas que modela (documentación de AWS Organizations e IAM):
   - SCP: necesita un Allow en cada nivel (Root, OU, cuenta); un Deny en cualquier nivel gana.
     No afecta a la cuenta de administración ni a los roles vinculados a servicios.
   - RCP: un Deny en cualquier nivel del camino del recurso gana; RCPFullAWSAccess deja pasar el resto.
     Solo para servicios que soportan RCP; no afecta a la cuenta de administración ni a los service-linked roles.
   - Permiso efectivo: sin Deny explícito, hace falta un Allow de IAM o de la política del recurso
     (misma cuenta) o de los dos (entre cuentas).
   Simplificación didáctica: un solo nivel de OU, y las SCP de la organización del externo no se modelan. */
(function (root) {
  const D = () => root.CLSIM_DATA;
  const arr = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const rx = (p, ci) => new RegExp('^' + String(p).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', ci ? 'i' : '');
  const wild = (p, v, ci) => rx(p, ci).test(String(v));

  function condOk(cond, ctx) {
    if (!cond) return true;
    return Object.entries(cond).every(([op0, kv]) => {
      const ifx = op0.endsWith('IfExists'), op = ifx ? op0.slice(0, -8) : op0, neg = /Not/.test(op);
      return Object.entries(kv).every(([k, vals]) => {
        const v = ctx[k], want = arr(vals).map(String);
        if (v == null) return ifx || neg;
        const s = String(v);
        switch (op) {
          case 'StringEquals': case 'ArnEquals': return want.includes(s);
          case 'StringNotEquals': case 'ArnNotEquals': return !want.includes(s);
          case 'StringLike': case 'ArnLike': return want.some(w => wild(w, s));
          case 'StringNotLike': case 'ArnNotLike': return !want.some(w => wild(w, s));
          case 'Bool': return want.includes(s);
          default: return false;
        }
      });
    });
  }
  function stmtMatches(st, action, resource, ctx) {
    const act = st.Action != null ? arr(st.Action).some(a => wild(a, action, true)) : !arr(st.NotAction).some(a => wild(a, action, true));
    const res = st.Resource != null ? arr(st.Resource).some(r => wild(r, resource)) : !arr(st.NotResource).some(r => wild(r, resource));
    return act && res && condOk(st.Condition, ctx);
  }
  // Documento de una política: fijo, o armado con el valor de su parámetro en este estado.
  function docOf(st, n) {
    const p = D().policies[n]; if (!p) return null;
    if (!p.make) return p.doc;
    const v = (st && st.params && st.params[n]) || D().base().params[n];
    return p.make(v);
  }
  // Evalúa las políticas de un tipo (scp/rcp) adjuntas a un nivel.
  function level(st, names, type, action, resource, ctx) {
    const pols = names.map(n => [n, { ...D().policies[n], doc: docOf(st, n) }]).filter(([, p]) => p.type === type);
    for (const [n, p] of pols) for (const [i, st] of arr(p.doc.Statement).entries())
      if (st.Effect === 'Deny' && stmtMatches(st, action, resource, ctx)) return { r: 'deny', policy: n, sid: st.Sid || '#' + (i + 1) };
    const allow = pols.find(([, p]) => arr(p.doc.Statement).some(st => st.Effect === 'Allow' && stmtMatches(st, action, resource, ctx)));
    return allow ? { r: 'allow', policy: allow[0] } : { r: 'implicit', policy: null };
  }

  function principalOf(req) {
    const d = D(), p = req.principal;
    if (p === 'external') return { kind: p, account: d.external.id, orgId: d.external.orgId, arn: `arn:aws:iam::${d.external.id}:role/Partner`, iam: true, member: false };
    if (p === 'mgmt') return { kind: p, account: d.mgmt.id, orgId: d.orgId, arn: `arn:aws:iam::${d.mgmt.id}:role/Admin`, iam: true, member: false };
    const a = req.account, name = { admin: 'role/Admin', noperm: 'user/nuevo', breakglass: 'role/BreakGlass', slr: 'role/aws-service-role/autoscaling.amazonaws.com/AWSServiceRoleForAutoScaling' }[p];
    return { kind: p, account: a, orgId: d.orgId, arn: `arn:aws:iam::${a}:${name}`, iam: p !== 'noperm', member: true, slr: p === 'slr' };
  }
  const path = (st, acct) => { const d = D(), a = d.accounts.find(x => x.id === acct); if (!a) return null; const ou = st.parents[acct] || a.parent; return [['root', 'Root'], [ou, d.ous.find(o => o.id === ou).name], [acct, a.name]]; };

  function evaluate(st, req) {
    const d = D(), A = d.actions[req.action], P = principalOf(req), steps = [];
    const resAcct = A.bucket ? (req.resourceAccount || P.account) : P.account;
    const resource = A.res({ ...req, account: resAcct });
    const ctx = { 'aws:RequestedRegion': A.global ? 'us-east-1' : req.region, 'aws:PrincipalARN': P.arn, 'aws:PrincipalAccount': P.account, 'aws:PrincipalOrgID': P.orgId,
      'aws:PrincipalIsAWSService': 'false', 'aws:SecureTransport': req.https === false ? 'false' : 'true' };
    if (A.svc === 'ec2') ctx['ec2:InstanceType'] = req.instanceType;
    let deny = null;
    // 1. SCP del camino de la cuenta de quien pide
    if (!P.member) steps.push({ layer: 'scp', result: 'skip', why: P.kind === 'mgmt' ? 'scpMgmt' : 'scpExternal' });
    else if (P.slr) steps.push({ layer: 'scp', result: 'skip', why: 'scpSlr' });
    else {
      const lv = path(st, P.account).map(([id, name]) => ({ id, name, ...level(st, st.attach[id] || [], 'scp', req.action, resource, ctx) }));
      const dn = lv.find(l => l.r === 'deny'), miss = lv.find(l => l.r === 'implicit');
      lv.forEach(l => steps.push({ layer: 'scp', level: l.name, levelId: l.id, result: l.r, policy: l.policy, sid: l.sid }));
      if (dn) deny = { layer: 'scp', level: dn.name, levelId: dn.id, policy: dn.policy, why: 'explicitDeny' };
      else if (miss) deny = { layer: 'scp', level: miss.name, levelId: miss.id, policy: null, why: 'noAllow' };
    }
    // 2. RCP del camino de la cuenta dueña del recurso
    const resMember = d.accounts.some(x => x.id === resAcct);
    if (!resMember) steps.push({ layer: 'rcp', result: 'skip', why: resAcct === d.mgmt.id ? 'rcpMgmt' : 'rcpOutside' });
    else if (!d.rcpServices.includes(A.svc)) steps.push({ layer: 'rcp', result: 'skip', why: 'rcpService', svc: A.svc });
    else if (P.slr) steps.push({ layer: 'rcp', result: 'skip', why: 'rcpSlr' });
    else {
      const lv = path(st, resAcct).map(([id, name]) => ({ id, name, ...level(st, st.attach[id] || [], 'rcp', req.action, resource, ctx) }));
      lv.forEach(l => steps.push({ layer: 'rcp', level: l.name, levelId: l.id, result: l.r === 'implicit' ? 'allow' : l.r, policy: l.policy, sid: l.sid }));
      const dn = lv.find(l => l.r === 'deny');
      if (dn && !deny) deny = { layer: 'rcp', level: dn.name, levelId: dn.id, policy: dn.policy, why: 'explicitDeny' };
    }
    // 3. Política de identidad y política del recurso
    const same = P.account === resAcct;
    const resAllow = A.bucket && (st.bucketPolicy === 'public' || (st.bucketPolicy === 'org' && P.orgId === d.orgId));
    steps.push({ layer: 'iam', result: P.iam ? 'allow' : 'implicit', why: P.iam ? 'iamAllow' : 'iamNone' });
    if (!same) steps.push({ layer: 'res', result: resAllow ? 'allow' : 'implicit', why: A.bucket ? (resAllow ? 'resAllow' : 'resNone') : 'resUnsupported' });
    else if (A.bucket) steps.push({ layer: 'res', result: resAllow ? 'allow' : 'implicit', why: resAllow ? 'resAllow' : 'resNone' });
    if (deny) return { decision: 'deny', ...deny, steps, resource, ctx, resAcct };
    const ok = same ? (P.iam || resAllow) : (P.iam && resAllow);
    return ok ? { decision: 'allow', why: same ? (P.iam ? 'okIam' : 'okRes') : 'okCross', steps, resource, ctx, resAcct }
      : { decision: 'deny', layer: same ? 'iam' : 'res', why: same ? 'noIam' : (A.bucket ? 'noCross' : 'crossUnsupported'), steps, resource, ctx, resAcct };
  }

  // Aplica un escenario o un reto sobre el estado base.
  function preset(p) {
    const st = D().base();
    for (const [lv, ns] of Object.entries(p.detach || {})) st.attach[lv] = st.attach[lv].filter(n => !ns.includes(n));
    for (const [lv, ns] of Object.entries(p.add || {})) st.attach[lv] = [...new Set([...st.attach[lv], ...ns])];
    if (p.bucketPolicy) st.bucketPolicy = p.bucketPolicy;
    for (const [n, v] of Object.entries(p.params || {})) st.params[n] = [...v];
    Object.assign(st.req, p.req || {});
    return st;
  }
  const check = (st, ch) => ch.checks.map(c => ({ ...c, got: evaluate(st, { ...D().base().req, ...c.req }).decision })).map(c => ({ ...c, ok: c.got === c.want }));

  root.CLSIM = { evaluate, preset, check, condOk, stmtMatches, wild, docOf };
})(typeof window !== 'undefined' ? window : globalThis);
