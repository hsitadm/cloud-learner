/* Cloud Learner — js/sim/ui.js
   Pantalla del simulador de evaluación (#sim, #sim/<escenario>). Usa el motor (js/sim/engine.js),
   los datos (data/sim.js) y el mismo dibujo de las lecciones (paint). Se carga bajo demanda.
   Script clásico: usa las funciones globales de geometry.js, content.js, renderer.js y ui.js. */
(function () {
  const D = window.CLSIM_DATA, S = window.CLSIM;
  let st = null, chRes = {}, first = true;
  const u = k => U_(k) || k;
  const pName = id => (D.policies[id] && D.policies[id].type === 'rcp' ? 'RCP · ' : 'SCP · ') + id;
  const acc = id => D.accounts.find(a => a.id === id);
  const lvName = id => id === 'root' ? 'Root' : (D.ous.find(o => o.id === id) || {}).name ? 'OU ' + D.ous.find(o => o.id === id).name : (acc(id) || {}).name;

  function scene(r) {
    const q = st.req, ext = q.principal === 'external', mg = q.principal === 'mgmt';
    const who = blk('dev', ...at(-11, -14), ext ? 'red' : 'orange', u('simPS_' + q.principal), { ic: ext ? 'globe' : q.principal === 'slr' ? 'loop' : 'user', s: 2, h: 30 });
    const tgtOk = r.decision === 'allow';
    const tgt = blk('tgt', ...at(31, -14), tgtOk ? 'green' : 'red', q.action.split(':')[1], { ic: q.action.startsWith('s3') ? 'db' : q.action.startsWith('bedrock') ? 'loop' : q.action.startsWith('iam') ? 'key' : q.action.startsWith('cloudtrail') ? 'log' : q.action.startsWith('organizations') ? 'org' : 'srv', s: 2, h: 32, b: [tgtOk ? '✓' : '✗', tgtOk ? 'ok' : 'bad'] });
    if (mg) return { e: [blk('dev', ...at(-11, -14), 'orange', u('simPS_mgmt'), { ic: 'acct', s: 2, h: 30, b: [u('simNoScp'), 'bad'] }), tgt], f: [['dev', 'tgt', 2, tgtOk ? undefined : 'bad']] };
    const acct = ext ? r.resAcct : q.account, ou = st.parents[acct], ids = ['root', ou, acct], gid = ['gr', 'go', 'ga'];
    const badge = id => { const s = r.steps.filter(x => x.levelId === id); const bad = s.find(x => x.result === 'deny' || x.result === 'implicit');
      if (bad) return [(bad.layer.toUpperCase()) + ': ' + (bad.policy || u('simNoAllowShort')), 'bad'];
      const pol = (st.attach[id] || []).filter(n => !D.policies[n].aws); return [pol.length ? pol.join(' · ') : '✓', 'ok']; };
    const gates = [blk('gr', ...at(-1, -14), 'violet', 'Root', { ic: 'org', s: 2, h: 32, b: badge('root') }), blk('go', ...at(9, -14), 'violet', lvName(ou), { ic: 'ou', s: 2, h: 32, b: badge(ou) }),
      blk('ga', ...at(19, -14), 'blue', acc(acct).name, { ic: 'acct', s: 2, h: 32, b: badge(acct) })];
    const chain = [['dev', 'gr'], ['gr', 'go'], ['go', 'ga'], ['ga', 'tgt']];
    const stop = r.decision === 'deny' ? (r.levelId ? ids.indexOf(r.levelId) : 3) : 4;
    const f = chain.slice(0, Math.min(stop + 1, 4)).map((c, i) => [...c, 1, i === stop ? 'bad' : undefined]);
    return { e: [who, ...gates, tgt], f };
  }

  const why = r => {
    if (r.decision === 'allow') return u('simWhy_' + r.why);
    return u('simWhy_' + r.why).replace('{lv}', r.level || '').replace('{p}', r.policy || '').replace('{layer}', (r.layer || '').toUpperCase());
  };
  const stepTxt = s => {
    const L = { scp: 'SCP', rcp: 'RCP', iam: 'IAM', res: u('simResPol') }[s.layer];
    const res = { allow: '✓', deny: '✗ Deny', implicit: '✗ ' + u('simImplicit'), skip: '—' }[s.result];
    const what = s.why ? u('simStep_' + s.why).replace('{svc}', s.svc || '') : (s.policy ? s.policy + (s.sid ? ' (' + s.sid + ')' : '') : (s.result === 'implicit' ? u('simNoAllowShort') : ''));
    return `<tr class="${s.result}"><td>${L}</td><td>${esc(s.level || '')}</td><td>${res}</td><td>${esc(what)}</td></tr>`;
  };

  function render() {
    const q = st.req, r = S.evaluate(st, q);
    $('#mets').innerHTML = [[u('simM_dec'), r.decision === 'allow' ? u('simAllow') : u('simDeny'), r.decision === 'allow' ? 'ok' : 'bad'], [u('simM_layer'), r.decision === 'allow' ? '—' : (r.layer || '').toUpperCase()], [u('simM_level'), r.level || '—'], [u('simM_pol'), r.policy || '—']]
      .map(([lb, v, c]) => `<div class="met ${c || ''}"><small>${esc(lb)}</small><b>${esc(v)}</b></div>`).join('');
    $('#cap').innerHTML = `<small>${esc(u('simCapT'))}</small>${esc(why(r))}`;
    const path = q.principal === 'mgmt' ? [] : ['root', st.parents[q.principal === 'external' ? r.resAcct : q.account], q.principal === 'external' ? r.resAcct : q.account];
    const json = [...new Set(path.flatMap(id => st.attach[id] || []))];
    const C = $('#check'); C.hidden = false;
    C.innerHTML = `<h3>${esc(u('simTrace'))}<span class="qsc">${esc(r.decision === 'allow' ? u('simAllow') : u('simDeny'))}</span></h3>
<p class="qlede">${esc(why(r))}</p>
<div class="tbl"><table class="simt"><thead><tr><th>${esc(u('simCol_layer'))}</th><th>${esc(u('simCol_level'))}</th><th>${esc(u('simCol_res'))}</th><th>${esc(u('simCol_why'))}</th></tr></thead><tbody>${r.steps.map(stepTxt).join('')}</tbody></table></div>
<p class="note simctx"><b>${esc(u('simCtx'))}</b> ${esc(r.resource)} · aws:RequestedRegion=${esc(r.ctx['aws:RequestedRegion'])}${r.ctx['ec2:InstanceType'] ? ' · ec2:InstanceType=' + esc(r.ctx['ec2:InstanceType']) : ''} · aws:PrincipalOrgID=${esc(r.ctx['aws:PrincipalOrgID'])} · aws:SecureTransport=${esc(r.ctx['aws:SecureTransport'])}</p>
<details class="simjson"><summary>${esc(u('simJson'))} (${json.length})</summary>${json.map(n => `<h4>${esc(pName(n))}</h4><pre><code>${esc(JSON.stringify(D.policies[n].doc, null, 2))}</code></pre>`).join('')}</details>
<h3 class="simrh">${esc(u('simChT'))}</h3><p class="qlede">${esc(u('simChLede'))}</p>
${Object.keys(D.challenges).map(id => { const c = chRes[id]; return `<div class="qq${c ? (c.every(x => x.ok) ? ' ok' : ' bad') : ''}"><p class="qn"><b>${esc(u('simCh_' + id + '_t'))}</b> ${esc(u('simCh_' + id))}</p>
<div class="simbtn"><button type="button" class="pop" data-ch="${id}" data-a="load">${esc(u('simChLoad'))}</button><button type="button" class="pop go" data-ch="${id}" data-a="check">${esc(u('simChCheck'))}</button></div>
${c ? `<ul class="simchk">${c.map(x => `<li class="${x.ok ? 'ok' : 'bad'}">${x.ok ? '✓' : '✗'} ${esc(reqTxt(x.req))} → ${esc(u(x.want === 'allow' ? 'simWantAllow' : 'simWantDeny'))}${x.ok ? '' : ' (' + esc(u(x.got === 'allow' ? 'simAllow' : 'simDeny')) + ')'}</li>`).join('')}</ul>${c.every(x => x.ok) ? `<p class="qe"><b>${esc(u('qRight'))}</b> ${esc(u('simCh_' + id + '_ok'))}</p>` : ''}` : ''}</div>`; }).join('')}`;
    paint(scene(r), first); first = false;
  }
  const reqTxt = q => `${u('simP_' + q.principal)}${q.principal === 'external' ? ' → ' + acc(q.resourceAccount).name : ' @ ' + (acc(q.account) || {}).name} · ${q.action}${D.actions[q.action].global ? '' : ' · ' + q.region}${q.instanceType && q.action === 'ec2:RunInstances' ? ' · ' + q.instanceType : ''}`;

  const sel = (k, opts, v, lb) => `<label class="simf2"><span>${esc(lb)}</span><select data-k="${k}">${opts.map(([val, t]) => `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  function form() {
    const q = st.req, A = D.actions[q.action], mem = D.accounts.map(a => [a.id, `${a.name} (${lvName(st.parents[a.id])})`]);
    const levels = ['root', ...D.ous.map(o => o.id), ...D.accounts.map(a => a.id)];
    const lib = Object.keys(D.policies);
    $('#step').innerHTML = `<div class="sh"><span>${esc(u('simTag'))}</span><span class="kind conceito">${esc(u('simKind'))}</span></div>
<h2>${esc(u('simH'))}</h2><p>${esc(u('simIntro'))}</p>
${sel('preset', [['', u('simPresetPick')], ...Object.keys(D.presets).map(id => [id, u('simPre_' + id)])], '', u('simPresets'))}
<h3>${esc(u('simReq'))}</h3>
${sel('principal', ['admin', 'noperm', 'breakglass', 'slr', 'mgmt', 'external'].map(p => [p, u('simP_' + p)]), q.principal, u('simWho'))}
${['external', 'mgmt'].includes(q.principal) ? '' : sel('account', mem, q.account, u('simAccount'))}
${sel('action', Object.keys(D.actions).map(a => [a, a]), q.action, u('simAction'))}
${A.global ? `<p class="note">${esc(u('simGlobal'))}</p>` : sel('region', D.regions.map(x => [x, x]), q.region, u('simRegion'))}
${q.action === 'ec2:RunInstances' ? sel('instanceType', D.instanceTypes.map(x => [x, x]), q.instanceType, u('simType')) : ''}
${q.action === 'bedrock:InvokeModel' ? sel('model', D.models.map(x => [x, x]), q.model, u('simModel')) : ''}
${A.bucket ? sel('resourceAccount', mem, q.resourceAccount, u('simBucketOwner')) + sel('bucketPolicy', ['none', 'org', 'public'].map(x => [x, u('simBP_' + x)]), st.bucketPolicy, u('simBucketPolicy')) : ''}
<label class="simf2 chk"><input type="checkbox" data-k="https" ${q.https !== false ? 'checked' : ''}> <span>${esc(u('simHttps'))}</span></label>
<h3>${esc(u('simPols'))}</h3><p class="note">${esc(u('simPolsNote'))}</p>
${levels.map(id => { const at0 = st.attach[id] || [], isAcc = !!acc(id);
  return `<details class="simlv"${id === 'root' ? ' open' : ''}><summary>${esc(lvName(id))}<span>${at0.filter(n => !D.policies[n].aws).length || ''}</span></summary>
${isAcc ? sel('parent:' + id, D.ous.map(o => [o.id, 'OU ' + o.name]), st.parents[id], u('simMove')) : ''}
${lib.map(n => { const p = D.policies[n]; return `<label class="simpol"><input type="checkbox" data-lv="${id}" data-p="${n}" ${at0.includes(n) ? 'checked' : ''} ${p.fixed ? 'disabled' : ''}> <i class="${p.type}">${p.type.toUpperCase()}</i> ${esc(n)}</label>`; }).join('')}</details>`; }).join('')}
<div class="simbtn"><button type="button" class="pop" data-a="reset">${esc(u('simReset'))}</button></div>`;
  }

  function update() { form(); render(); }
  const SIMUI = {
    active: false,
    open(id) {
      SIMUI.active = true; document.body.classList.add('simmode'); first = true; chRes = {};
      st = D.presets[id] ? S.preset(D.presets[id]) : (st || D.base());
      $('#crumb').innerHTML = `<b>${esc(u('simCrumb'))}</b>`;
      $('#title').textContent = u('simT'); $('#lede').textContent = u('simLede');
      $('#chips').innerHTML = `<span class="chip a">SCP · RCP · IAM</span><span class="chip b">▶ ${esc(u('simTag'))}</span>`;
      $('#learn').innerHTML = u('simGoals').split('|').map(g => `<li><i></i>${esc(g)}</li>`).join('');
      $('#trkn').textContent = ''; $('#dots').innerHTML = `<div class="simpre">${Object.keys(D.presets).map(p => `<a class="chip" href="#sim/${p}">${esc(u('simPre_' + p))}</a>`).join('')}</div>`;
      document.title = `${u('simT')} · Cloud Learner`;
      update(); applyUI();
    },
    close() { SIMUI.active = false; document.body.classList.remove('simmode'); },
    key() { return false; }
  };
  $('#step').addEventListener('change', e => {
    if (!SIMUI.active) return;
    const t = e.target, k = t.dataset.k;
    if (k === 'preset') { if (t.value) location.hash = 'sim/' + t.value; return; }
    if (t.dataset.p) { const a = st.attach[t.dataset.lv] = st.attach[t.dataset.lv] || []; t.checked ? a.push(t.dataset.p) : a.splice(a.indexOf(t.dataset.p), 1); }
    else if (k && k.startsWith('parent:')) st.parents[k.slice(7)] = t.value;
    else if (k === 'bucketPolicy') st.bucketPolicy = t.value;
    else if (k === 'https') st.req.https = t.checked;
    else if (k) { st.req[k] = t.value; if (k === 'action' && D.actions[t.value].bucket && !st.req.resourceAccount) st.req.resourceAccount = st.req.account; }
    const open = [...document.querySelectorAll('#step details.simlv')].map(d => d.open);
    chRes = {}; update();
    document.querySelectorAll('#step details.simlv').forEach((d, i) => { d.open = open[i]; });
  });
  $('#step').addEventListener('click', e => { if (!SIMUI.active) return; const b = e.target.closest('button[data-a="reset"]'); if (b) { st = D.base(); chRes = {}; first = true; update(); } });
  $('#check').addEventListener('click', e => {
    if (!SIMUI.active) return; const b = e.target.closest('button[data-ch]'); if (!b) return; const ch = D.challenges[b.dataset.ch];
    if (b.dataset.a === 'load') { st = S.preset({ bucketPolicy: ch.bucketPolicy, req: ch.checks[0].req }); chRes = {}; update(); }
    else { chRes[b.dataset.ch] = S.check(st, ch); render(); }
  });
  window.SIMUI = SIMUI;
})();
