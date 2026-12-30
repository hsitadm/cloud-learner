/* Cloud Learner — js/sim/ui.js
   Pantalla del simulador de evaluación (#sim, #sim/<escenario>, #sim/reto-<id>, #sim/merge). Usa el motor
   (js/sim/engine.js), los datos (data/sim.js) y el mismo dibujo de las lecciones (paint). Se carga bajo demanda.
   El diagrama es el mapa completo de la organización: cada nodo muestra sus políticas y la solicitud que se
   prueba se dibuja como un camino. Al hacer clic en un nodo (o elegirlo en el panel) se editan sus políticas.
   Script clásico: usa las funciones globales de geometry.js, content.js, renderer.js y ui.js. */
(function () {
  const D = window.CLSIM_DATA, S = window.CLSIM;
  const other = () => PLUI.active || CSUI.active; // otra pantalla de #sim usa el mismo panel
  let st = null, first = true, mode = null, hints = 0; // mode: { k: 'preset' | 'ch', id }
  const u = k => U_(k) || k;
  const fill = (k, o) => Object.entries(o).reduce((t, [a, b]) => t.split('{' + a + '}').join(b), u(k));
  const P = n => D.policies[n];
  const acc = id => D.accounts.find(a => a.id === id);
  const ouOf = id => D.ous.find(o => o.id === id);
  const lvName = id => id === 'root' ? 'Root' : ouOf(id) ? 'OU ' + ouOf(id).name : (acc(id) || {}).name;
  const LEVELS = () => ['root', ...D.ous.map(o => o.id), ...D.accounts.map(a => a.id)];
  const custom = id => (st.attach[id] || []).filter(n => !P(n).aws);
  const noFull = id => !(st.attach[id] || []).includes('FullAWSAccess');
  const where = n => LEVELS().filter(id => (st.attach[id] || []).includes(n));
  const above = id => id === 'root' ? [] : ouOf(id) ? ['root'] : ['root', st.parents[id]];
  const docOf = n => S.docOf(st, n);
  const tag = n => `<i class="${P(n).type}">${P(n).type.toUpperCase()}</i>`;
  const opts = n => D[D.paramOptions[P(n).param]];
  const withParam = n => P(n).param ? `${n} (${(st.params[n] || []).join(', ')})` : n;
  const member = q => !['external', 'mgmt'].includes(q.principal);

  // Etiqueta cada celda con el nombre de su columna, para apilar las tablas como tarjetas en pantallas angostas.
  const lab = el => el.querySelectorAll('table').forEach(t => { const h = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim());
    t.querySelectorAll('tbody tr').forEach(r => [...r.children].forEach((c, i) => { if (h[i]) c.dataset.l = h[i]; })); });

  /* ---------- Mapa de la organización ---------- */
  function layout() {
    // Cada OU ocupa tantos lugares como cuentas tiene (al menos uno); los lugares se reparten de arriba abajo.
    const slots = [];
    D.ous.forEach(o => { const as = D.accounts.filter(a => st.parents[a.id] === o.id); (as.length ? as : [null]).forEach(a => slots.push([o.id, a && a.id])); });
    const n = slots.length, top = -34, step = n > 1 ? Math.max(9.5, 38 / (n - 1)) : 0, mid = top + step * (n - 1) / 2, pos = { root: [-1, mid] };
    slots.forEach(([o, a], i) => { const b = top + step * i; if (a) pos[a] = [21, b]; (pos[o] = pos[o] || []).push(b); });
    D.ous.forEach(o => { const bs = pos[o.id]; pos[o.id] = [10, bs.reduce((x, y) => x + y, 0) / bs.length]; });
    return { pos, mid, top };
  }
  function scene(r) {
    const q = st.req, ext = q.principal === 'external', mg = q.principal === 'mgmt', { pos, mid, top } = layout();
    const pathAcct = ext ? r.resAcct : q.account, path = mg ? [] : ['root', st.parents[pathAcct], pathAcct];
    const stopId = r.decision === 'deny' ? r.levelId : null;
    const badge = id => {
      if (id === stopId) { const s = r.steps.find(x => x.levelId === id && (x.result === 'deny' || x.result === 'implicit')); if (s) return [s.layer.toUpperCase() + ': ' + (s.policy || u('simNoAllowShort')), 'bad']; }
      const c = custom(id), miss = noFull(id) ? [u('simOverMissing')] : [], all = [...miss, ...c];
      if (!all.length) return null;
      return [all.length > 2 ? all.slice(0, 2).join(' · ') + ' +' + (all.length - 2) : all.join(' · '), miss.length ? 'bad' : (path.includes(id) ? 'ok' : undefined)];
    };
    const node = (id, c, ic, s) => blk('nd-' + id, ...at(...pos[id]), c, lvName(id), { ic, s, h: s > 1.9 ? 32 : 28, b: badge(id), st: st.sel === id ? 'hi' : '' });
    const e = [node('root', 'violet', 'org', 2), ...D.ous.map(o => node(o.id, 'violet', 'ou', 1.9)), ...D.accounts.map(a => node(a.id, a.id === pathAcct && !mg ? 'blue' : 'paper', 'acct', 1.8))];
    const l = [...D.ous.map(o => ['nd-root', 'nd-' + o.id]), ...D.accounts.map(a => ['nd-' + st.parents[a.id], 'nd-' + a.id])];
    const tgtOk = r.decision === 'allow', act = q.action;
    e.push(blk('tgt', ...at(33, mid), tgtOk ? 'green' : 'red', act.split(':')[1], { ic: act.startsWith('s3') ? 'db' : act.startsWith('bedrock') ? 'loop' : act.startsWith('iam') ? 'key' : act.startsWith('cloudtrail') ? 'log' : act.startsWith('organizations') ? 'org' : 'srv', s: 2, h: 32, b: [tgtOk ? u('simAllow') : u('simDeny'), tgtOk ? 'ok' : 'bad'] }));
    if (mg) {
      e.push(blk('who', ...at(33, top), 'orange', u('simPS_mgmt'), { ic: 'acct', s: 1.9, h: 30, b: [u('simNoScp'), 'bad'] }));
      return { e, l, f: [['who', 'tgt', 2, tgtOk ? undefined : 'bad']] };
    }
    e.push(blk('who', ...at(-12, mid), ext ? 'red' : 'orange', u('simPS_' + q.principal), { ic: ext ? 'globe' : q.principal === 'slr' ? 'loop' : 'user', s: 2, h: 30 }));
    const chain = [['who', 'nd-root'], ['nd-root', 'nd-' + path[1]], ['nd-' + path[1], 'nd-' + path[2]], ['nd-' + path[2], 'tgt']];
    const stop = r.decision === 'deny' ? (r.levelId ? path.indexOf(r.levelId) : 3) : 4;
    return { e, l, f: chain.slice(0, Math.min(stop + 1, 4)).map((c, i) => [...c, 1, i === stop ? 'bad' : undefined]) };
  }

  /* ---------- Textos de la decisión ---------- */
  const why = r => u('simWhy_' + r.why).replace('{lv}', r.level || '').replace('{p}', r.policy || '').replace('{layer}', (r.layer || '').toUpperCase());
  const stepTxt = s => {
    const L = { scp: 'SCP', rcp: 'RCP', iam: 'IAM', res: u('simResPol') }[s.layer];
    const res = { allow: '✓', deny: '✗ Deny', implicit: '✗ ' + u('simImplicit'), skip: '—' }[s.result];
    const what = s.why ? u('simStep_' + s.why).replace('{svc}', s.svc || '') : (s.policy ? s.policy + (s.sid ? ' (' + s.sid + ')' : '') : (s.result === 'implicit' ? u('simNoAllowShort') : ''));
    return `<tr class="${s.result}"><td>${L}</td><td>${esc(s.level || '')}</td><td>${res}</td><td>${esc(what)}</td></tr>`;
  };
  // La solicitud como una frase: "Ana, desde la cuenta dev, pide RunInstances en sa-east-1, tipo t3.micro."
  function sentence(q, short) {
    const A = D.actions[q.action], who = u((short ? 'simPS_' : 'simP_') + q.principal);
    let x = A.global ? '' : fill('simS_reg', { r: q.region });
    if (q.action === 'ec2:RunInstances') x += fill('simS_type', { t: q.instanceType });
    if (q.action === 'bedrock:InvokeModel') x += fill('simS_model', { m: q.model });
    if (q.principal === 'external') return fill('simS_ext', { who, act: q.action, o: acc(q.resourceAccount).name, x });
    if (q.principal === 'mgmt') return fill('simS_mgmt', { who, act: q.action, x });
    if (A.bucket) x = fill('simS_bucket', { o: acc(q.resourceAccount || q.account).name }) + x;
    return fill('simS_member', { who, acc: acc(q.account).name, act: q.action, x });
  }
  const reqTxt = q => sentence({ ...D.base().req, ...q }, true);

  /* ---------- Vista completa: lo configurado y la matriz ---------- */
  function overview() {
    const rows = LEVELS().map(id => { const c = custom(id).map(n => tag(n) + ' ' + esc(withParam(n))), miss = noFull(id) ? [`<span class="bad">${esc(u('simOverMissing'))}</span>`] : [];
      const all = [...miss, ...c]; return `<tr class="${all.length ? 'chg' : ''}"><td><button type="button" class="simlink" data-go="${id}">${esc(lvName(id))}</button>${acc(id) ? ' <small>(' + esc(lvName(st.parents[id])) + ')</small>' : ''}</td><td class="simpols">${all.length ? all.join('<br>') : `<span class="muted">${esc(u('simOverDefault'))}</span>`}</td></tr>`; }).join('');
    return `<h3 class="simrh">${esc(u('simOverT'))}</h3><p class="qlede">${esc(u('simOverNote'))}</p>
<div class="tbl"><table class="simt simov"><thead><tr><th>${esc(u('simCol_level'))}</th><th>${esc(u('simOv_pols'))}</th></tr></thead><tbody>${rows}
<tr><td>${esc(u('simBucketPolicy'))}</td><td>${esc(u('simBP_' + st.bucketPolicy))}</td></tr></tbody></table></div>`;
  }
  function matrix() {
    const q = st.req, A = D.actions[q.action];
    if (q.principal === 'mgmt') return `<h3 class="simrh">${esc(u('simMxT'))}</h3><p class="qlede">${esc(u('simMxMgmt'))}</p>`;
    const cols = A.global ? [null] : D.regions;
    const cell = (a, rg) => { const rq = { ...q, region: rg || q.region }; if (q.principal === 'external') rq.resourceAccount = a; else { rq.account = a; if (A.bucket) rq.resourceAccount = a; }
      const ok = S.evaluate(st, rq).decision === 'allow', cur = (q.principal === 'external' ? q.resourceAccount : q.account) === a && (!rg || rg === q.region);
      return `<td class="mx ${ok ? 'ok' : 'bad'}${cur ? ' cur' : ''}"><button type="button" data-mx="${a}|${rg || ''}" aria-label="${esc(acc(a).name + ' ' + (rg || ''))}">${ok ? '✓' : '✗'}</button></td>`; };
    return `<h3 class="simrh">${esc(u('simMxT'))}</h3><p class="qlede">${esc(u(q.principal === 'external' ? 'simMxNoteExt' : 'simMxNote'))}</p>
<div class="tbl"><table class="simt simmx"><thead><tr><th>${esc(u(q.principal === 'external' ? 'simBucketOwner' : 'simAccount'))}</th>${cols.map(c => `<th>${esc(c || u('simMxGlobal'))}</th>`).join('')}</tr></thead><tbody>
${D.accounts.map(a => `<tr><th>${esc(a.name)} <small>${esc(lvName(st.parents[a.id]))}</small></th>${cols.map(c => cell(a.id, c)).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  function render() {
    const q = st.req, r = S.evaluate(st, q);
    $('#mets').innerHTML = [[u('simM_dec'), r.decision === 'allow' ? u('simAllow') : u('simDeny'), r.decision === 'allow' ? 'ok' : 'bad'], [u('simM_layer'), r.decision === 'allow' ? '—' : (r.layer || '').toUpperCase()], [u('simM_level'), r.level || '—'], [u('simM_pol'), r.policy || '—']]
      .map(([lb, v, c]) => `<div class="met ${c || ''}"><small>${esc(lb)}</small><b>${esc(v)}</b></div>`).join('');
    $('#cap').innerHTML = `<small>${esc(u('simCapT'))}</small>${esc(sentence(q))} ${esc(why(r))}`;
    const path = q.principal === 'mgmt' ? [] : ['root', st.parents[q.principal === 'external' ? r.resAcct : q.account], q.principal === 'external' ? r.resAcct : q.account];
    const json = [...new Set(path.flatMap(id => st.attach[id] || []))];
    const C = $('#check'); C.hidden = false;
    C.innerHTML = `<h3>${esc(u('simTrace'))}<span class="qsc">${esc(r.decision === 'allow' ? u('simAllow') : u('simDeny'))}</span></h3>
<p class="qlede"><b>${esc(sentence(q))}</b> ${esc(why(r))}</p>
<div class="tbl"><table class="simt"><thead><tr><th>${esc(u('simCol_layer'))}</th><th>${esc(u('simCol_level'))}</th><th>${esc(u('simCol_res'))}</th><th>${esc(u('simCol_why'))}</th></tr></thead><tbody>${r.steps.map(stepTxt).join('')}</tbody></table></div>
<p class="note simctx"><b>${esc(u('simCtx'))}</b> ${esc(r.resource)} · aws:RequestedRegion=${esc(r.ctx['aws:RequestedRegion'])}${r.ctx['ec2:InstanceType'] ? ' · ec2:InstanceType=' + esc(r.ctx['ec2:InstanceType']) : ''} · aws:PrincipalOrgID=${esc(r.ctx['aws:PrincipalOrgID'])} · aws:PrincipalARN=${esc(r.ctx['aws:PrincipalARN'])}</p>
<details class="simjson"><summary>${esc(u('simJson'))} (${json.length})</summary>${json.map(n => `<h4>${tag(n)} ${esc(n)}</h4><pre><code>${esc(JSON.stringify(docOf(n), null, 2))}</code></pre>`).join('')}</details>
${matrix()}${overview()}`;
    lab($('#check'));
    paint(scene(r), first); first = false;
  }

  /* ---------- Panel: contexto, solicitud y configuración del nodo elegido ---------- */
  const sel = (k, op, v, lb) => `<label class="simf2"><span>${esc(lb)}</span><select data-k="${k}">${op.map(([val, t]) => `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  function context() {
    if (!mode) return `<div class="simbox"><p>${esc(u('simStartHint'))}</p><div class="simpre">${Object.keys(D.challenges).map(id => `<a class="chip q" href="#sim/reto-${id}">${esc(u('simCh_' + id + '_t'))}</a>`).join('')}</div></div>`;
    if (mode.k === 'preset') return `<div class="simbox"><b class="simbt">${esc(u('simPre_' + mode.id))}</b><h4>${esc(u('simSit'))}</h4><p>${esc(u('simPre_' + mode.id + '_ctx'))}</p><h4>${esc(u('simSee'))}</h4><p>${esc(u('simPre_' + mode.id + '_see'))}</p></div>`;
    const id = mode.id, ch = D.challenges[id], res = S.check(st, ch), done = res.every(x => x.ok), n = res.filter(x => x.ok).length;
    return `<div class="simbox ch${done ? ' ok' : ''}"><b class="simbt">${esc(u('simCh_' + id + '_t'))}</b>
<h4>${esc(u('simSit'))}</h4><p>${esc(u('simCh_' + id + '_ctx'))}</p>
<h4>${esc(u('simChGoal'))}</h4><p><b>${esc(u('simCh_' + id))}</b></p>
<h4>${esc(u('simChTests'))} <span class="simprog">${esc(fill('simChProgress', { n, t: res.length }))}</span></h4><p class="note">${esc(u('simChTestsNote'))}</p>
<ul class="simchk">${res.map((x, i) => `<li class="${x.ok ? 'ok' : 'bad'}"><button type="button" class="simlink" data-try="${i}">${x.ok ? '✓' : '✗'} ${esc(reqTxt(x.req))} → ${esc(u(x.want === 'allow' ? 'simWantAllow' : 'simWantDeny'))}${x.ok ? '' : ' · ' + esc(u('simNow')) + ': ' + esc(u(x.got === 'allow' ? 'simAllow' : 'simDeny'))}</button></li>`).join('')}</ul>
${done ? `<div class="simdone"><b>${esc(u('simChDone'))}</b> ${esc(u('simCh_' + id + '_ok'))}</div>` : ''}
${[1, 2, 3].filter(h => h <= hints).map(h => `<p class="simhint"><b>${esc(u('simChHintT'))} ${h}:</b> ${esc(u('simCh_' + id + '_h' + h))}</p>`).join('')}
<div class="simbtn">${hints < 3 && !done ? `<button type="button" class="pop" data-a="hint">${esc(fill('simChHint', { n: hints + 1 }))}</button>` : ''}<button type="button" class="pop" data-a="reset">${esc(u('simChRestart'))}</button><a class="pop" href="#sim">${esc(u('simChExit'))}</a></div></div>`;
  }
  function policyItem(n, lv) {
    const p = P(n), shared = where(n).filter(x => x !== lv);
    const param = p.param ? `<fieldset class="simparam"><legend>${esc(u('simPar_' + p.param))}</legend>${opts(n).map(o => `<label><input type="checkbox" data-param="${n}" value="${esc(o)}" ${(st.params[n] || []).includes(o) ? 'checked' : ''}> ${esc(o)}</label>`).join('')}</fieldset>${shared.length ? `<p class="note">${esc(fill('simParShared', { lv: shared.map(lvName).join(', ') }))}</p>` : ''}` : '';
    return `<div class="simpi"><div class="simpih">${tag(n)}<b>${esc(n)}</b>${p.fixed ? `<span class="muted">${esc(u('simFixed'))}</span>` : `<button type="button" class="simx" data-detach="${n}">${esc(u('simDetach'))}</button>`}</div>
<p>${esc(u('simPD_' + n))}</p>${param}<details class="simjson"><summary>${esc(u('simSeeJson'))}</summary><pre><code>${esc(JSON.stringify(docOf(n), null, 2))}</code></pre></details></div>`;
  }
  function form() {
    const q = st.req, A = D.actions[q.action], mem = D.accounts.map(a => [a.id, `${a.name} (${lvName(st.parents[a.id])})`]), lv = st.sel;
    const here = st.attach[lv] || [], up = above(lv), free = Object.keys(D.policies).filter(n => !here.includes(n));
    $('#step').innerHTML = `<div class="sh"><span>${esc(u('simTag'))}</span><span class="kind conceito">${esc(u('simKind'))}</span></div>
${context()}
<h3>${esc(u('simReq'))}</h3><p class="simsent">${esc(sentence(q))}</p>
${sel('principal', ['admin', 'noperm', 'breakglass', 'slr', 'mgmt', 'external'].map(p => [p, u('simP_' + p)]), q.principal, u('simWho'))}
${member(q) ? sel('account', mem, q.account, u('simAccount')) : ''}
${sel('action', Object.keys(D.actions).map(a => [a, a]), q.action, u('simAction'))}
${A.global ? `<p class="note">${esc(u('simGlobal'))}</p>` : sel('region', D.regions.map(x => [x, x]), q.region, u('simRegion'))}
${q.action === 'ec2:RunInstances' ? sel('instanceType', D.instanceTypes.map(x => [x, x]), q.instanceType, u('simType')) : ''}
${q.action === 'bedrock:InvokeModel' ? sel('model', D.models.map(x => [x, x]), q.model, u('simModel')) : ''}
${A.bucket ? sel('resourceAccount', mem, q.resourceAccount, u('simBucketOwner')) + sel('bucketPolicy', ['none', 'org', 'public'].map(x => [x, u('simBP_' + x)]), st.bucketPolicy, u('simBucketPolicy')) : ''}
<label class="simf2 chk"><input type="checkbox" data-k="https" ${q.https !== false ? 'checked' : ''}> <span>${esc(u('simHttps'))}</span></label>
<h3>${esc(u('simNodeT'))}</h3><p class="note">${esc(u('simNodeHint'))}</p>
${sel('sel', LEVELS().map(id => [id, (acc(id) ? '    ' : ouOf(id) ? '  ' : '') + lvName(id) + (custom(id).length ? ` · ${custom(id).length}` : '') + (noFull(id) ? ' · !' : '')]), lv, u('simNodePick'))}
${acc(lv) ? sel('parent:' + lv, D.ous.map(o => [o.id, 'OU ' + o.name]), st.parents[lv], u('simMove')) : ''}
<h4 class="simsub">${esc(fill('simHere', { lv: lvName(lv) }))}</h4>
${here.length ? here.map(n => policyItem(n, lv)).join('') : `<p class="note">${esc(u('simNone'))}</p>`}
${sel('attach', [['', u('simAttach')], ...free.map(n => [n, P(n).type.toUpperCase() + ' · ' + n])], '', u('simAttachLb'))}
${up.length ? `<h4 class="simsub">${esc(u('simAbove'))}</h4><ul class="simup">${up.map(id => `<li><button type="button" class="simlink" data-go="${id}">${esc(lvName(id))}</button>: ${(st.attach[id] || []).map(n => tag(n) + ' ' + esc(withParam(n))).join(', ') || esc(u('simNone'))}</li>`).join('')}</ul><p class="note">${esc(u('simAboveNote'))}</p>` : ''}
<div class="simbtn"><button type="button" class="pop" data-a="reset">${esc(u(mode && mode.k === 'ch' ? 'simChRestart' : 'simReset'))}</button></div>`;
  }

  /* ---------- Modo herencia declarativa (#sim/merge) ---------- */
  const MG = window.CLMERGE, LV = () => [['root', 'Root'], ['ou', 'OU Workloads'], ['acct', u('simAccountWord') + ' dev']];
  let mdocs = null;
  function mergeScene(r) {
    const by = name => r.notes.filter(n => n.level === name), names = LV().map(l => l[1]);
    const badge = name => { const ns = by(name), ig = ns.filter(n => n.result !== 'applied').length, ap = ns.filter(n => n.result === 'applied').length;
      return ns.length ? [`${ap} ✓${ig ? ' · ' + ig + ' ✗' : ''}`, ig ? 'bad' : 'ok'] : ['—']; };
    return { e: [blk('gr', ...at(-1, -14), 'violet', 'Root', { ic: 'org', s: 2, h: 32, b: badge(names[0]) }), blk('go', ...at(9, -14), 'violet', 'OU Workloads', { ic: 'ou', s: 2, h: 32, b: badge(names[1]) }),
      blk('ga', ...at(19, -14), 'blue', 'dev', { ic: 'acct', s: 2, h: 32, b: badge(names[2]) }), blk('eff', ...at(31, -14), 'green', u('simEffective'), { ic: 'pol', s: 2, h: 32, b: [Object.keys(r.eff).join(', ') || '{}', 'ok'] })],
      f: [['gr', 'go', 1], ['go', 'ga', 1], ['ga', 'eff', 1]] };
  }
  function mergeRender() {
    const parsed = [...document.querySelectorAll('#step textarea[data-m]')].map((t, i) => { try { const d = t.value.trim() ? JSON.parse(t.value) : {}; t.classList.remove('bad'); return { name: LV()[i][1], doc: d }; } catch (e) { t.classList.add('bad'); return { name: LV()[i][1], doc: {}, err: e.message }; } });
    const r = MG.effective(parsed), cnt = k => r.notes.filter(n => n.result === k).length;
    $('#mets').innerHTML = [[u('simMg_applied'), cnt('applied'), 'ok'], [u('simMg_ignored'), cnt('ignored'), cnt('ignored') ? 'bad' : ''], [u('simMg_invalid'), cnt('invalid'), cnt('invalid') ? 'bad' : ''], [u('simMg_json'), parsed.filter(p => p.err).length ? u('simMg_jsonBad') : 'OK', parsed.some(p => p.err) ? 'bad' : 'ok']]
      .map(([lb, v, c]) => `<div class="met ${c || ''}"><small>${esc(lb)}</small><b>${esc(String(v))}</b></div>`).join('');
    $('#cap').innerHTML = `<small>${esc(u('simCapT'))}</small>${esc(u(cnt('ignored') ? 'simMg_capIgn' : 'simMg_capOk'))}`;
    const C = $('#check'); C.hidden = false;
    C.innerHTML = `<h3>${esc(u('simEffective'))}</h3><p class="qlede">${esc(u('simMg_effNote'))}</p><div class="simjson"><pre><code>${esc(JSON.stringify(r.eff, null, 2))}</code></pre></div>
<h3 class="simrh">${esc(u('simMg_steps'))}</h3><div class="tbl"><table class="simt"><thead><tr><th>${esc(u('simCol_level'))}</th><th>${esc(u('simMg_path'))}</th><th>${esc(u('simMg_op'))}</th><th>${esc(u('simCol_res'))}</th></tr></thead><tbody>${r.notes.map(n => `<tr class="${n.result === 'applied' ? 'allow' : 'deny'}"><td>${esc(n.level)}</td><td><code>${esc(n.path || '/')}</code></td><td><code>${esc((n.op || '') + (n.value !== undefined ? ' ' + JSON.stringify(n.value) : ''))}</code></td><td>${esc(u('simMg_' + n.result + '_' + n.why))}</td></tr>`).join('')}</tbody></table></div>
${parsed.filter(p => p.err).map(p => `<p class="note" style="color:var(--redink)">${esc(p.name)}: ${esc(p.err)}</p>`).join('')}`;
    lab($('#check'));
    paint(mergeScene(r), first); first = false;
  }
  function mergeForm() {
    $('#step').innerHTML = `<div class="sh"><span>${esc(u('simTag'))}</span><span class="kind conceito">${esc(u('simKind'))}</span></div>
<h2>${esc(u('simMg_h'))}</h2><p>${esc(u('simMg_intro'))}</p>
${sel('mpreset', [['', u('simPresetPick')], ...Object.keys(D.merge).map(id => [id, u('simMg_pre_' + id)])], '', u('simPresets'))}
${LV().map(([id, name], i) => `<label class="simf2"><span>${esc(name)}</span><textarea data-m="${id}" rows="9" spellcheck="false">${esc(Object.keys(mdocs[i]).length ? JSON.stringify(mdocs[i], null, 2) : '')}</textarea></label>`).join('')}`;
  }
  function openMerge(id) {
    mdocs = JSON.parse(JSON.stringify(D.merge[id] || D.merge.m2));
    $('#title').textContent = u('simMg_t'); $('#lede').textContent = u('simMg_lede');
    $('#learn').innerHTML = u('simMg_goals').split('|').map(g => `<li><i></i>${esc(g)}</li>`).join('');
    $('#dots').innerHTML = `<div class="simpre"><a class="chip" href="#sim">← ${esc(u('simMg_back'))}</a>${Object.keys(D.merge).map(p => `<a class="chip" href="#sim/merge-${p}">${esc(u('simMg_pre_' + p))}</a>`).join('')}</div>`;
    document.title = `${u('simMg_t')} · Cloud Learner`;
    mergeForm(); mergeRender();
  }
  let mq = 0;
  $('#step').addEventListener('input', e => { if (!SIMUI.active || !e.target.dataset.m) return; clearTimeout(mq); mq = setTimeout(mergeRender, 250); });

  /* ---------- Diseñador de landing zone (#sim/diseno) ---------- */
  const DZ = () => window.CLDZ;
  let dz = { size: 'medium', teams: 2, regulated: false, sandbox: true, onprem: false, cicd: true, acquisitions: false, regions: ['us-east-1', 'sa-east-1'] };
  const lessonLink = id => { const l = (typeof L !== 'undefined' ? L : []).find(x => x.id === id); return `<a href="#${id}-1">${esc(l ? l.title : id)}</a>`; };
  // Mapa: el Root al centro y las OUs en dos columnas; cada OU muestra sus cuentas (o cuántas son) como insignia.
  function dzScene(p) {
    const col = { foundational: 'red', applications: 'green', experimental: 'orange', procedural: 'grey', advanced: 'violet' };
    const accts = o => [...o.accounts, ...(o.kids || []).flatMap(k => k.accounts)];
    const badge = o => { const a = accts(o);
      if (o.kids && o.kids.length) return [o.kids.map(k => k.name).join(' · ') + ' · ' + fill('dzNAcc', { n: a.length }), 'ok'];
      if (!a.length) return [u('dzEmpty')];
      return [a.length <= 2 ? a.map(x => x.name).join(' · ') : fill('dzNAcc', { n: a.length }), 'ok']; };
    const n = p.ous.length, left = Math.ceil(n / 2), stp = 12, e = [], f = [];
    const yAt = (i, k) => -14 - stp * (k - 1) / 2 + stp * i;
    e.push(blk('dz-root', ...at(13, -14), 'violet', 'Root', { ic: 'org', s: 2, h: 32, b: [fill('dzRootBadge', { n: p.policies.filter(x => x.lv === 'root').length }), 'ok'] }));
    p.ous.forEach((o, i) => { const L0 = i < left, k = L0 ? left : n - left, row = L0 ? i : i - left;
      e.push(blk('dz-' + o.id, ...at(L0 ? -3 : 29, yAt(row, k)), col[o.type] || 'violet', 'OU ' + o.name, { ic: 'ou', s: 1.8, h: 28, b: badge(o) }));
      f.push(['dz-root', 'dz-' + o.id, 1]); });
    return { e, f };
  }
  function dzRender() {
    const p = DZ().plan(dz), c = p.counts;
    $('#mets').innerHTML = [[u('dzM_ous'), c.ous], [u('dzM_acc'), c.accounts], [u('dzM_deleg'), c.deleg], [u('dzM_pol'), c.policies, 'ok']]
      .map(([lb, v, k]) => `<div class="met ${k || ''}"><small>${esc(lb)}</small><b>${esc(String(v))}</b></div>`).join('');
    $('#cap').innerHTML = `<small>${esc(u('simCapT'))}</small>${esc(fill('dz_cap', { ous: c.ous, acc: c.accounts }))}`;
    const lv = x => u('dzL_' + x), kind = x => u('dzK_' + x);
    const C = $('#check'); C.hidden = false;
    C.innerHTML = `<h3>${esc(u('dz_accT'))}</h3><p class="qlede">${esc(u('dz_accNote'))}</p>
<div class="tbl"><table class="simt dzt"><thead><tr><th>${esc(u('dz_col_acc'))}</th><th>${esc(u('dz_col_ou'))}</th><th>${esc(u('dz_col_deleg'))}</th><th>${esc(u('dz_col_why'))}</th></tr></thead><tbody>
<tr><td><b>${esc(u('simPS_mgmt'))}</b></td><td>Root</td><td>${esc(u('dzS_mgmt'))}</td><td>${esc(u('dzR_mgmt'))}</td></tr>
${p.accounts.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.ou)}</td><td>${x.deleg.map(d => esc(u('dzS_' + d))).join(', ') || '—'}</td><td>${esc(u('dzR_' + x.role))}</td></tr>`).join('')}</tbody></table></div>
<h3 class="simrh">${esc(u('dz_ouT'))}</h3><ul class="dzw">${p.ous.map(o => `<li><b>OU ${esc(o.name)}</b> <small>${esc(u('dzT_' + o.type))}</small> — ${esc(u('dzO_' + o.id))}</li>`).join('')}</ul>
<h3 class="simrh">${esc(u('dz_polT'))}</h3>
<div class="tbl"><table class="simt dzt"><thead><tr><th>${esc(u('dz_col_lv'))}</th><th>${esc(u('dz_col_kind'))}</th><th>${esc(u('dz_col_pol'))}</th><th>${esc(u('dz_col_lesson'))}</th></tr></thead><tbody>
${p.policies.map(x => `<tr><td>${esc(lv(x.lv))}</td><td>${esc(kind(x.kind))}</td><td><b>${esc(fill('dzP_' + x.key, { r: (x.regions || []).join(', ') }))}</b><br><small>${esc(u('dzPW_' + x.key))}</small></td><td>${lessonLink(x.lesson)}</td></tr>`).join('')}</tbody></table></div>
<h3 class="simrh">${esc(u('dz_phT'))}</h3>${p.phases.map((ph, i) => `<div class="qq"><p class="qn"><b>${esc(u('dz_ph' + (i + 1)))}</b></p><ul class="dzw">${ph.map(k => `<li>${esc(u('dzPh_' + k))}</li>`).join('')}</ul></div>`).join('')}
<p class="note">${esc(u('dz_note'))}</p>`;
    lab($('#check'));
    paint(dzScene(p), first); first = false;
  }
  function dzForm() {
    const ck = (k, lb) => `<label class="simf2 chk"><input type="checkbox" data-dz="${k}" ${dz[k] ? 'checked' : ''}> <span>${esc(u(lb))}</span></label>`;
    $('#step').innerHTML = `<div class="sh"><span>${esc(u('simTag'))}</span><span class="kind conceito">${esc(u('simKind'))}</span></div>
<h2>${esc(u('dz_h'))}</h2><p>${esc(u('dz_intro'))}</p>
<label class="simf2"><span>${esc(u('dz_size'))}</span><select data-dz="size">${['small', 'medium', 'large'].map(x => `<option value="${x}"${dz.size === x ? ' selected' : ''}>${esc(u('dz_size_' + x))}</option>`).join('')}</select></label>
<label class="simf2"><span>${esc(u('dz_teams'))}</span><select data-dz="teams">${[1, 2, 3, 4, 5].map(x => `<option value="${x}"${+dz.teams === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
${ck('regulated', 'dz_regulated')}${ck('sandbox', 'dz_sandbox')}${ck('onprem', 'dz_onprem')}${ck('cicd', 'dz_cicd')}${ck('acquisitions', 'dz_acq')}
<fieldset class="simparam"><legend>${esc(u('dz_regions'))}</legend>${D.regions.map(r => `<label><input type="checkbox" data-dz="region" value="${r}" ${dz.regions.includes(r) ? 'checked' : ''}> ${r}</label>`).join('')}</fieldset>
<div class="simbtn"><button type="button" class="pop go" data-a="dzsim">${esc(u('dz_toSim'))}</button></div><p class="note">${esc(u('dz_toSimNote'))}</p>`;
  }
  function openDesigner() {
    mode = null;
    $('#title').textContent = u('dz_t'); $('#lede').textContent = u('dz_lede');
    $('#chips').innerHTML = `<span class="chip a">OUs · ${esc(u('dzM_acc'))} · SCP</span><span class="chip b">▶ ${esc(u('simTag'))}</span>`;
    $('#learn').innerHTML = u('dz_goals').split('|').map(g => `<li><i></i>${esc(g)}</li>`).join('');
    $('#dots').innerHTML = `<div class="simpre"><a class="chip" href="#sim">← ${esc(u('simMg_back'))}</a><a class="chip" href="#ous-1">${esc(u('dz_lessons'))}</a></div>`;
    document.title = `${u('dz_t')} · Cloud Learner`;
    dzForm(); dzRender();
  }


  /* ---------- Revisor de SCP (#sim/revisor) ---------- */
  const RV = () => window.CLRV;
  let rvText = null;
  const RT = (id, pos, lb, c, ic, b) => blk(id, ...at(31, pos === 'up' ? -28 : pos === 'dn' ? 0 : -14), c, lb, { ic, s: 1.8, h: 28, b });
  const rvMsg = f => fill('rv_' + f.k, Object.fromEntries(Object.entries(f.p).map(([k, v]) => [k, String(v)])));
  function rvScene(r) {
    const n = (r.errors.length), w = r.warnings.length, ok = r.oks.length;
    return { e: [blk('sc', ...at(1, -14), 'violet', 'SCP', { ic: 'pol', s: 2, h: 32, b: [r.size.min != null ? `${r.size.min} / ${r.size.limit}` : 'JSON ✗', r.size.min != null && r.size.min <= r.size.limit ? 'ok' : 'bad'] }),
      RT('re', 'up', u('rvM_err'), n ? 'red' : 'green', 'deny', [String(n), n ? 'bad' : 'ok']),
      RT('rw', 'mid', u('rvM_warn'), w ? 'yellow' : 'green', 'shield', [String(w), w ? 'bad' : 'ok']),
      RT('ro', 'dn', u('rvM_ok'), 'green', 'key', [String(ok), 'ok'])],
      f: [['sc', 're', 1, n ? 'bad' : undefined], ['sc', 'rw', 1, w ? 'bad' : undefined], ['sc', 'ro', 1]] };
  }
  function rvRender() {
    const r = RV().review(rvText);
    $('#mets').innerHTML = [[u('rvM_err'), r.errors.length, r.errors.length ? 'bad' : 'ok'], [u('rvM_warn'), r.warnings.length, r.warnings.length ? 'bad' : 'ok'], [u('rvM_size'), r.size.min != null ? `${r.size.min} / ${r.size.limit}` : '—'], [u('rvM_stmts'), r.stmts]]
      .map(([lb, v, c]) => `<div class="met ${c || ''}"><small>${esc(lb)}</small><b>${esc(String(v))}</b></div>`).join('');
    $('#cap').innerHTML = `<small>${esc(u('simCapT'))}</small>${esc(u(r.errors.length ? 'rv_capErr' : r.warnings.length ? 'rv_capWarn' : 'rv_capOk'))}`;
    const sec = (cls, title, list) => list.length ? `<h3 class="simrh">${esc(u(title))}</h3><ul class="rvl ${cls}">${list.map(f => `<li>${esc(rvMsg(f))}</li>`).join('')}</ul>` : '';
    const C = $('#check'); C.hidden = false;
    C.innerHTML = `<h3>${esc(u('rv_resT'))}</h3><p class="qlede">${esc(u('rv_resNote'))}</p>${sec('err', 'rv_errT', r.errors)}${sec('warn', 'rv_warnT', r.warnings)}${sec('ok', 'rv_okT', r.oks)}${sec('info', 'rv_infoT', r.infos)}
<p class="note">${esc(u('rv_note'))}</p>`;
    paint(rvScene(r), first); first = false;
    const b = document.querySelector('#step button[data-a="rvsim"]'); if (b) b.disabled = !r.doc || r.errors.length > 0;
  }
  function rvForm() {
    $('#step').innerHTML = `<div class="sh"><span>${esc(u('simTag'))}</span><span class="kind conceito">${esc(u('simKind'))}</span></div>
<h2>${esc(u('rv_h'))}</h2><p>${esc(u('rv_intro'))}</p>
<div class="simbtn"><button type="button" class="pop" data-a="rvbad">${esc(u('rv_sampleBad'))}</button><button type="button" class="pop" data-a="rvgood">${esc(u('rv_sampleGood'))}</button></div>
<label class="simf2"><span>${esc(u('rv_label'))}</span><textarea data-rv="1" rows="18" spellcheck="false">${esc(rvText)}</textarea></label>
<div class="simbtn"><button type="button" class="pop go" data-a="rvsim">${esc(u('rv_toSim'))}</button></div><p class="note">${esc(u('rv_toSimNote'))}</p>`;
  }
  function openReviewer() {
    mode = null;
    if (rvText == null) rvText = JSON.stringify(RV().samples.bad, null, 2);
    $('#title').textContent = u('rv_t'); $('#lede').textContent = u('rv_lede');
    $('#chips').innerHTML = `<span class="chip a">SCP · JSON</span><span class="chip b">▶ ${esc(u('simTag'))}</span>`;
    $('#learn').innerHTML = u('rv_goals').split('|').map(g => `<li><i></i>${esc(g)}</li>`).join('');
    $('#dots').innerHTML = `<div class="simpre"><a class="chip" href="#sim">← ${esc(u('simMg_back'))}</a><a class="chip" href="#politicascodigo-1">${esc(u('rv_lesson'))}</a></div>`;
    document.title = `${u('rv_t')} · Cloud Learner`;
    rvForm(); rvRender();
  }
  let rq = 0;
  $('#step').addEventListener('input', e => { if (!SIMUI.active || !e.target.dataset.rv) return; rvText = e.target.value; clearTimeout(rq); rq = setTimeout(rvRender, 250); });

  function update() { form(); render(); }
  function start(id) {
    hints = 0; mode = null;
    if ((id || '').startsWith('reto-') && D.challenges[id.slice(5)]) { const ch = D.challenges[id.slice(5)]; mode = { k: 'ch', id: id.slice(5) }; st = S.preset({ bucketPolicy: ch.bucketPolicy, req: ch.checks[0].req }); st.sel = 'root'; }
    else if (D.presets[id]) { const p = D.presets[id]; mode = { k: 'preset', id }; st = S.preset(p); st.sel = Object.keys({ ...(p.add || {}), ...(p.detach || {}) })[0] || 'root'; }
    else { st = st || D.base(); st.sel = st.sel || 'root'; }
  }
  const SIMUI = {
    active: false,
    open(id) {
      SIMUI.active = true; document.body.classList.add('simmode'); CSUI.close(); first = true;
      const pl = id === 'pipeline' || (id || '').startsWith('pipeline-'); PLUI.active = pl;
      if (pl) { PLUI.open(id.slice(9)); applyUI(); return; }
      if (/^errores(-|$)/.test(id || '')) { CSUI.active = true; CSUI.open(id.slice(8)); applyUI(); return; }
      if (id === 'merge' || (id || '').startsWith('merge-')) { $('#crumb').innerHTML = `<b>${esc(u('simCrumb'))}</b>`; $('#chips').innerHTML = `<span class="chip a">@@assign · @@append · @@remove</span><span class="chip b">▶ ${esc(u('simTag'))}</span>`; openMerge((id || '').slice(6)); applyUI(); return; }
      if (id === 'revisor') { $('#crumb').innerHTML = `<b>${esc(u('simCrumb'))}</b>`; $('#trkn').textContent = ''; openReviewer(); applyUI(); return; }
      if (id === 'diseno') { $('#crumb').innerHTML = `<b>${esc(u('simCrumb'))}</b>`; $('#trkn').textContent = ''; openDesigner(); applyUI(); return; }
      start(id);
      $('#crumb').innerHTML = `<b>${esc(u('simCrumb'))}</b>`;
      $('#title').textContent = mode ? u(mode.k === 'ch' ? 'simCh_' + mode.id + '_t' : 'simPre_' + mode.id) : u('simT'); $('#lede').textContent = u('simLede');
      $('#chips').innerHTML = `<span class="chip a">SCP · RCP · IAM</span><span class="chip b">▶ ${esc(u('simTag'))}</span>`;
      $('#learn').innerHTML = u('simGoals').split('|').map(g => `<li><i></i>${esc(g)}</li>`).join('');
      $('#trkn').textContent = '';
      $('#dots').innerHTML = `<div class="simpre"><b class="simpl">${esc(u('simChT'))}</b>${Object.keys(D.challenges).map(p => `<a class="chip q${mode && mode.k === 'ch' && mode.id === p ? ' on' : ''}" href="#sim/reto-${p}">${esc(u('simCh_' + p + '_t'))}</a>`).join('')}</div>
<div class="simpre"><b class="simpl">${esc(u('simPresets'))}</b>${Object.keys(D.presets).map(p => `<a class="chip${mode && mode.k === 'preset' && mode.id === p ? ' on' : ''}" href="#sim/${p}">${esc(u('simPre_' + p))}</a>`).join('')}</div>
<div class="simpre"><a class="chip" href="#sim">${esc(u('simFree'))}</a><a class="chip" href="#sim/merge">${esc(u('simMg_go'))} →</a><a class="chip q" href="#sim/pipeline">${esc(u('plT'))} →</a><a class="chip q" href="#sim/diseno">${esc(u('dz_t'))} →</a><a class="chip q" href="#sim/revisor">${esc(u('rv_t'))} →</a></div>`;
      document.title = `${$('#title').textContent} · Cloud Learner`;
      update(); applyUI();
    },
    close() { SIMUI.active = false; PLUI.active = false; CSUI.close(); document.body.classList.remove('simmode'); },
    key() { return false; }
  };
  const setReq = r => { st.req = { ...D.base().req, ...r }; if (D.actions[st.req.action].bucket && !r.resourceAccount) st.req.resourceAccount = st.req.account; };
  $('#step').addEventListener('change', e => {
    if (!SIMUI.active || other()) return;
    const t = e.target, k = t.dataset.k;
    if (t.dataset.m || t.dataset.rv) return;
    if (k === 'mpreset') { if (t.value) location.hash = 'sim/merge-' + t.value; return; }
    if (t.dataset.dz) { const z = t.dataset.dz;
      if (z === 'region') { const v = new Set(dz.regions); t.checked ? v.add(t.value) : v.delete(t.value); dz.regions = D.regions.filter(r => v.has(r)); }
      else dz[z] = t.type === 'checkbox' ? t.checked : t.value;
      dzRender(); return; }
    if (t.dataset.param) { const n = t.dataset.param, v = new Set(st.params[n] || []); t.checked ? v.add(t.value) : v.delete(t.value); st.params[n] = opts(n).filter(o => v.has(o)); }
    else if (k === 'sel') st.sel = t.value;
    else if (k === 'attach') { if (!t.value) return; const a = st.attach[st.sel] = st.attach[st.sel] || []; a.push(t.value); }
    else if (k && k.startsWith('parent:')) st.parents[k.slice(7)] = t.value;
    else if (k === 'bucketPolicy') st.bucketPolicy = t.value;
    else if (k === 'https') st.req.https = t.checked;
    else if (k) { st.req[k] = t.value; if (k === 'action' && D.actions[t.value].bucket && !st.req.resourceAccount) st.req.resourceAccount = st.req.account; }
    update();
  });
  function onClick(e) {
    if (!SIMUI.active || other()) return;
    const b0 = e.target.closest('button');
    if (b0 && (b0.dataset.a === 'rvbad' || b0.dataset.a === 'rvgood')) { rvText = JSON.stringify(RV().samples[b0.dataset.a === 'rvbad' ? 'bad' : 'good'], null, 2); rvForm(); rvRender(); return; }
    if (b0 && b0.dataset.a === 'rvsim') { const r = RV().review(rvText); if (!r.doc || r.errors.length) return; D.policies.MiSCP = { type: 'scp', doc: r.doc }; st = D.base(); st.attach.root.push('MiSCP'); st.sel = 'root'; mode = null; location.hash = 'sim'; return; }
    if (b0 && b0.dataset.a === 'dzsim') { st = DZ().simSeed(DZ().plan(dz), D.base); st.sel = 'root'; mode = null; location.hash = 'sim'; return; }
    if (!st) return;
    const b = b0; if (!b) return;
    if (b.dataset.a === 'reset') { start(mode ? (mode.k === 'ch' ? 'reto-' + mode.id : mode.id) : ''); if (!mode) { st = D.base(); st.sel = 'root'; } first = true; update(); }
    else if (b.dataset.a === 'hint') { hints = Math.min(3, hints + 1); form(); }
    else if (b.dataset.detach) { const a = st.attach[st.sel]; a.splice(a.indexOf(b.dataset.detach), 1); update(); }
    else if (b.dataset.go) { st.sel = b.dataset.go; update(); }
    else if (b.dataset.try != null) { setReq(D.challenges[mode.id].checks[+b.dataset.try].req); update(); }
    else if (b.dataset.mx) { const [a, rg] = b.dataset.mx.split('|'); if (st.req.principal === 'external') st.req.resourceAccount = a; else { st.req.account = a; if (D.actions[st.req.action].bucket) st.req.resourceAccount = a; } if (rg) st.req.region = rg; update(); }
  }
  $('#step').addEventListener('click', onClick);
  $('#check').addEventListener('click', onClick);
  // Clic en un nodo del mapa: elegirlo para editar sus políticas.
  $('#dia').addEventListener('click', e => {
    if (!SIMUI.active || other() || !st || !mode && !st) return;
    const g = e.target.closest && e.target.closest('g.ent[data-id^="nd-"]'); if (!g) return;
    st.sel = g.dataset.id.slice(3); update();
    const pn = document.querySelector('#step select[data-k="sel"]'); if (pn) pn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  window.SIMUI = SIMUI;
})();
