/* Cloud Learner — js/sim/reviewer.js
   Revisor de SCP (#sim/revisor): analiza el JSON de una SCP y devuelve errores, advertencias y notas.
   Sin DOM: se prueba en Node. Los textos están en i18n (claves rv_*).
   Reglas de sintaxis y tamaño: guía de AWS Organizations (SCP syntax, quotas). Reglas de riesgo:
   errores frecuentes al operar SCP (sin excepción para un rol de emergencia, bloqueo de regiones que
   rompe los servicios globales, filtro por IP que rompe los servicios que actúan en tu nombre). */
(function (root) {
  const arr = v => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const LIMIT = 10240; // caracteres de una SCP (cuotas de AWS Organizations)
  const OPS = /^(ForAllValues:|ForAnyValue:)?(String(Not)?Equals(IgnoreCase)?|String(Not)?Like|Numeric(Not)?Equals|Numeric(LessThan|GreaterThan)(Equals)?|Date(Not)?Equals|Date(LessThan|GreaterThan)(Equals)?|Bool|BinaryEquals|(Not)?IpAddress|Arn(Not)?(Equals|Like)|Null)(IfExists)?$/;
  const ACTION = /^([a-z0-9-]+:[A-Za-z0-9*?]+|\*)$/;

  function review(text) {
    const out = { errors: [], warnings: [], infos: [], oks: [], size: { raw: text.length, min: null, limit: LIMIT }, doc: null, stmts: 0 };
    const E = (k, p = {}) => out.errors.push({ k, p }), W = (k, p = {}) => out.warnings.push({ k, p });
    const I = (k, p = {}) => out.infos.push({ k, p }), OK = (k, p = {}) => out.oks.push({ k, p });
    let doc;
    try { doc = JSON.parse(text); } catch (e) { E('json', { m: e.message }); return out; }
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) { E('notObject'); return out; }
    out.doc = doc;
    // La consola quita los espacios fuera de las comillas; la CLI y los SDK guardan el texto tal cual.
    out.size.min = JSON.stringify(doc).length;
    if (out.size.min > LIMIT) E('size', { n: out.size.min, l: LIMIT });
    else if (out.size.raw > LIMIT) W('sizeCli', { n: out.size.raw, l: LIMIT });
    if (doc.Version !== '2012-10-17') E('version');
    const st = arr(doc.Statement);
    out.stmts = st.length;
    if (!st.length) { E('noStatement'); return out; }
    const sids = {};
    let denies = 0, withException = 0;
    st.forEach((s, i) => {
      const n = s && s.Sid ? s.Sid : '#' + (i + 1);
      if (!s || typeof s !== 'object') { E('badStatement', { s: n }); return; }
      if (s.Sid) { if (sids[s.Sid]) E('dupSid', { s: n }); sids[s.Sid] = 1; }
      if (s.Principal !== undefined || s.NotPrincipal !== undefined) E('principal', { s: n });
      if (!['Allow', 'Deny'].includes(s.Effect)) E('effect', { s: n });
      const hasA = s.Action !== undefined, hasNA = s.NotAction !== undefined;
      if (hasA === hasNA) E('actionBoth', { s: n });
      const hasR = s.Resource !== undefined, hasNR = s.NotResource !== undefined;
      if (hasR && hasNR) E('resourceBoth', { s: n }); else if (!hasR && !hasNR) W('noResource', { s: n });
      [...arr(s.Action), ...arr(s.NotAction)].forEach(a => { if (typeof a !== 'string' || !ACTION.test(a)) E('actionFormat', { s: n, a: String(a) }); });
      const cond = s.Condition && typeof s.Condition === 'object' ? s.Condition : {};
      Object.keys(cond).forEach(op => { if (!OPS.test(op)) E('operator', { s: n, o: op }); });
      const keys = Object.values(cond).flatMap(o => Object.keys(o || {})).map(k => k.toLowerCase());
      const has = k => keys.includes(k.toLowerCase());
      if (s.Effect === 'Deny') {
        denies++;
        const exception = has('aws:PrincipalArn') || keys.some(k => k.startsWith('aws:principaltag/'));
        if (exception) withException++;
        if (arr(s.Action).includes('*') && !Object.keys(cond).length) E('denyAll', { s: n });
        else if (!exception) W('noBreakGlass', { s: n });
        if (has('aws:RequestedRegion') && arr(s.Action).includes('*')) W('regionGlobal', { s: n });
        if (has('aws:SourceIp')) {
          if (!has('aws:ViaAWSService')) W('sourceIpFas', { s: n });
          if (!has('aws:SourceVpc') && !has('aws:SourceVpce') && !has('aws:VpceOrgID')) I('sourceIpVpce', { s: n });
        }
      }
      if (s.Effect === 'Allow') { I('allowInfo', { s: n }); if (hasNA) I('allowNotAction', { s: n }); }
    });
    if (denies && withException === denies) OK('hasException');
    if (!out.errors.length) OK('syntaxOk');
    if (out.size.min <= LIMIT) OK('sizeOk', { n: out.size.min, l: LIMIT, p: Math.round(out.size.min / LIMIT * 100) });
    I('notMgmt');
    return out;
  }

  // Ejemplos: uno con los errores de siempre y uno bien hecho (basado en el ejemplo oficial de regiones).
  const samples = {
    bad: { Version: '2012-10-17', Statement: [
      { Sid: 'SoloMisRegiones', Effect: 'Deny', Action: '*', Resource: '*', Condition: { StringNotEquals: { 'aws:RequestedRegion': ['us-east-1', 'sa-east-1'] } } },
      { Sid: 'SoloDesdeLaOficina', Effect: 'Deny', Action: '*', Resource: '*', Condition: { NotIpAddress: { 'aws:SourceIp': ['203.0.113.0/24'] } } },
      { Sid: 'NadieSaleDeLaOrg', Effect: 'Deny', Principal: '*', Action: 'organizations:LeaveOrganization', Resource: '*' }] },
    good: { Version: '2012-10-17', Statement: [
      { Sid: 'DenyOtherRegions', Effect: 'Deny',
        NotAction: ['iam:*', 'organizations:*', 'sts:*', 'support:*', 'cloudfront:*', 'route53:*', 'budgets:*', 'ce:*', 'health:*', 'kms:*', 'waf:*', 'globalaccelerator:*'],
        Resource: '*', Condition: { StringNotEquals: { 'aws:RequestedRegion': ['us-east-1', 'sa-east-1'] }, ArnNotLike: { 'aws:PrincipalARN': 'arn:aws:iam::*:role/BreakGlass' } } },
      { Sid: 'DenyLeaveOrg', Effect: 'Deny', Action: 'organizations:LeaveOrganization', Resource: '*', Condition: { ArnNotLike: { 'aws:PrincipalARN': 'arn:aws:iam::*:role/BreakGlass' } } }] }
  };

  root.CLRV = { review, samples, LIMIT };
})(typeof window !== 'undefined' ? window : globalThis);
