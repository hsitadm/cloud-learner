/* Cloud Learner — js/sim/pipeline-ui.js
   Pantalla del simulador de pipelines (#sim/pipeline, #sim/pipeline-<escenario>, #sim/pipeline-reto-<id>).
   La abre SIMUI (js/sim/ui.js); el motor es js/sim/pipeline.js y el dibujo, el de las lecciones (paint). */
(function () {
  const E = window.CLPL, u = k => U_(k) || k;
  const fill = (k, o) => Object.entries(o).reduce((t, [a, b]) => t.split('{' + a + '}').join(b), u(k));
  const LANE = ['orange', 'blue', 'violet']; // los mismos colores por aplicación que en las lecciones
  let c = E.none(), atk = 'branch', mode = null, hints = 0, first = true;
  const RES = { stopped: 'ok', contained: '', wide: 'bad', na: '' };
  const reachTxt = r => r.reach.length ? r.reach.map(x => u('plT_' + x)).join(', ') : '—';
  const lesson = id => { const l = L.find(x => x.id === id); return `<a href="#${id}-1">${esc(l ? l.title : id)}</a>`; };

  /* ---------- Mapa ---------- */
  function scene(r) {
    const stopAt = (r.steps.find(s => s.r === 'stop') || {}).at, hit = x => r.reach.includes(x), out = ['key', 'foreign', 'image', 'admin'].includes(r.attack);
    const viaPipe = !out, locks = ['branchCtl', 'approval', 'fewAdmins'].filter(x => c[x]).length, roleHit = r.reach.length && r.attack !== 'image';
    const here = [tl('ppStopsHere'), 'ok'], Y = { iam: -35, pay: -21, rep: -7, web: 7 }, COL = { web: LANE[0], pay: LANE[1], rep: LANE[2], iam: 'grey' }, IC = { iam: 'user', pay: 'srv', rep: 'srv', web: 'srv' };
    const opens = c.noAdmin ? (c.perApp ? ['web'] : ['web', 'pay', 'rep']) : ['web', 'pay', 'rep', 'iam'];
    const e = [
      blk('pl', ...at(-17, -14), viaPipe ? 'red' : LANE[0], 'pipeline', { ic: 'loop', s: 2.1, h: 32, b: stopAt === 'pipe' ? here : viaPipe ? [tl(r.attack === 'dep' ? 'pmBadDep' : 'ppStolen'), 'bad'] : null }),
      blk('cx', ...at(-3, -14), stopAt === 'conn' ? 'green' : roleHit && ['branch', 'dep', 'admin'].includes(r.attack) ? 'red' : locks ? 'green' : 'yellow', tl('ppConn'), { ic: 'link', s: 2.1, h: 32, b: stopAt === 'conn' ? here : r.attack === 'admin' && locks ? [tl('pcDisabled'), 'bad'] : locks ? [fill('plLocks', { n: locks }), 'ok'] : [tl('ppOpenAll'), 'bad'] }),
      blk('rl', ...at(11, -14), stopAt === 'role' ? 'green' : roleHit ? 'red' : opens.length > 1 ? 'yellow' : LANE[0], tl('ppRole'), { ic: 'key', s: 2.1, h: 32, b: stopAt === 'role' ? here : !c.noAdmin ? [tl('ppAdmin'), 'bad'] : c.perApp ? [tl('peOnly') + ' ' + u('plT_web'), 'ok'] : [u('plThree')] }),
      blk('ec', ...at(11, 7), stopAt === 'ecr' ? 'green' : r.attack === 'image' ? 'red' : 'grey', 'ECR', { ic: 'db', s: 1.9, h: 28, b: stopAt === 'ecr' ? here : c.immutable ? [u('plImm'), 'ok'] : [u('plMut'), 'bad'] }),
      ...['iam', 'pay', 'rep', 'web'].map(x => blk(x, ...at(31, Y[x]), hit(x) ? 'red' : x === 'web' && stopAt === 'web' ? 'green' : COL[x], u('plT_' + x), { ic: IC[x], s: 1.9, h: 28, b: hit(x) ? [tl('ppCompromised'), 'bad'] : x === 'web' && stopAt === 'web' ? here : [tl('ppSafe'), 'ok'] })),
      blk('al', ...at(11, -37), c.alerts ? 'green' : 'grey', tl('pdAlert'), { ic: 'web', s: 1.9, h: 28, b: c.alerts ? [tl(r.seen ? 'pdWarns' : 'pzOn'), 'ok'] : [tl('pdNoRule'), 'bad'] })];
    const AT = { key: [-3, -36], foreign: [-3, -36], admin: [-17, -36], image: [-3, 7] }[r.attack];
    if (AT) e.push(blk('at', ...at(...AT), 'red', tl('attacker'), { ic: r.attack === 'admin' ? 'user' : r.attack === 'foreign' ? 'link' : 'key', s: 1.9, h: 28, b: [u('plAt_' + r.attack), 'bad'] }));
    // Camino del ataque hasta donde llega; lo demás, punteado.
    const chain = { branch: ['pl', 'cx', 'rl'], dep: ['pl', 'cx', 'rl'], admin: ['at', 'cx', 'rl'], key: ['at', 'rl'], foreign: ['at', 'rl'], image: ['at', 'ec', 'web'] }[r.attack];
    const NODE = { pipe: 'pl', conn: 'cx', role: 'rl', ecr: 'ec', web: 'web' }, f = [];
    const na = r.result === 'na', sx = stopAt ? chain.indexOf(NODE[stopAt]) : -1;
    if (!na) for (let i = 1; i < chain.length; i++) { if (sx >= 0 && i > sx) break; f.push([chain[i - 1], chain[i], i === sx ? 2 : 1, i === sx ? 'bad' : 'atk']); }
    if (roleHit) r.reach.forEach(x => f.push(['rl', x, 1, 'atk']));
    if (r.seen) f.push(['rl', 'al', 1, '', 'green']);
    const used = new Set(f.map(x => x[0] + x[1]));
    const l = [['pl', 'cx'], ['cx', 'rl'], ['pl', 'ec'], ['ec', 'web'], ...opens.map(x => ['rl', x]), ['rl', 'al'], ...(na ? [['at', 'rl']] : [])].filter(([a, b]) => !used.has(a + b)).map(x => [...x, 'd']);
    return { e, f, l };
  }

  /* ---------- Resultado ---------- */
  function render() {
    const rs = E.all(c), r = rs.find(x => x.attack === atk), n = x => rs.filter(y => y.result === x).length, wide = n('wide');
    $('#mets').innerHTML = [[u('plM_on'), `${E.count(c)} / ${E.CONTROLS.length}`], [u('plM_res'), u('plR_' + r.result), RES[r.result]], [u('plM_reach'), r.reach.length ? fill('plM_reachN', { n: r.reach.length }) : '—', r.reach.length > 1 ? 'bad' : ''], [u('plM_stopped'), `${n('stopped')} / ${rs.length}`, wide ? '' : 'ok']]
      .map(([a, b, k]) => `<div class="met ${k || ''}"><small>${esc(a)}</small><b>${esc(b)}</b></div>`).join('');
    const last = r.steps.filter(s => s.k !== 'seen').pop();
    $('#cap').innerHTML = `<small>${esc(u('simCapT'))}</small>${esc(u('plS_' + last.k))}`;
    const C = $('#check'); C.hidden = false;
    C.innerHTML = `<h3>${esc(u('plAllT'))}</h3><p class="qlede">${esc(u('plAllNote'))}</p>
<div class="tbl"><table class="simt dzt plt"><thead><tr>${['atk', 'res', 'by', 'reach', 'seen'].map(k => `<th>${esc(u('plC_' + k))}</th>`).join('')}</tr></thead><tbody>
${rs.map(x => `<tr class="${x.result === 'wide' ? 'deny' : ''}"${x.attack === atk ? ' aria-current="true"' : ''}><td><button type="button" class="simlink" data-pla="${x.attack}">${esc(u('plA_' + x.attack))}</button></td><td>${{ stopped: '✓', contained: '◐', wide: '✗', na: '—' }[x.result]} ${esc(u('plR_' + x.result))}</td><td>${x.by ? esc(u('plK_' + x.by)) : '—'}</td><td>${esc(reachTxt(x))}</td><td>${x.reach.length ? esc(u(x.seen ? 'plYes' : 'plNo')) : '—'}</td></tr>`).join('')}</tbody></table></div>
<h3 class="simrh">${esc(u('plStepsT'))}: ${esc(u('plA_' + atk))}</h3><ol class="dzw">${r.steps.map(s => `<li>${s.r === 'stop' ? '✋ ' : ''}${esc(u('plS_' + s.k))}</li>`).join('')}</ol>
<p class="note">${esc(u('plNote'))}</p>`;
    C.querySelectorAll('table').forEach(t => { const h = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim()); t.querySelectorAll('tbody tr').forEach(row => [...row.children].forEach((d, i) => { d.dataset.l = h[i]; })); });
    paint(scene(r), first); first = false;
  }

  /* ---------- Panel ---------- */
  function box() {
    const link = p => `<a class="chip q${mode && mode.k === 'ch' && mode.id === p ? ' on' : ''}" href="#sim/pipeline-reto-${p}">${esc(u('plCh_' + p + '_t'))}</a>`;
    if (!mode) return `<div class="simbox"><p>${esc(u('plStart'))}</p><div class="simpre">${Object.keys(E.CHALLENGES).map(link).join('')}</div></div>`;
    if (mode.k === 'pre') return `<div class="simbox"><b class="simbt">${esc(u('plPre_' + mode.id))}</b><p>${esc(u('plPre_' + mode.id + '_ctx'))}</p></div>`;
    const id = mode.id, k = E.check(id, c), n = k.tests.filter(t => t.ok).length;
    return `<div class="simbox ch${k.done ? ' ok' : ''}"><b class="simbt">${esc(u('plCh_' + id + '_t'))}</b>
<h4>${esc(u('simSit'))}</h4><p>${esc(u('plCh_' + id + '_ctx'))}</p><h4>${esc(u('simChGoal'))}</h4><p><b>${esc(u('plCh_' + id))}</b></p>
<h4>${esc(u('simChTests'))} <span class="simprog">${esc(fill('simChProgress', { n, t: k.tests.length }))}</span></h4>
<ul class="simchk"><li class="${k.within ? 'ok' : 'bad'}">${k.within ? '✓' : '✗'} ${esc(fill('plUsed', { n: k.used, max: k.max }))}</li>${k.tests.map(t => `<li class="${t.ok ? 'ok' : 'bad'}"><button type="button" class="simlink" data-pla="${t.a}">${t.ok ? '✓' : '✗'} ${esc(u('plA_' + t.a))} → ${esc(u('plW_' + t.want))}${t.ok ? '' : ' · ' + esc(u('simNow')) + ': ' + esc(u('plR_' + t.got))}</button></li>`).join('')}</ul>
${k.done ? `<div class="simdone"><b>${esc(u('simChDone'))}</b> ${esc(u('plCh_' + id + '_ok'))}</div>` : ''}
${[1, 2].filter(h => h <= hints).map(h => `<p class="simhint"><b>${esc(u('simChHintT'))} ${h}:</b> ${esc(u('plCh_' + id + '_h' + h))}</p>`).join('')}
<div class="simbtn">${hints < 2 && !k.done ? `<button type="button" class="pop" data-plb="hint">${esc(fill('plHint', { n: hints + 1 }))}</button>` : ''}<button type="button" class="pop" data-plb="reset">${esc(u('simChRestart'))}</button><a class="pop" href="#sim/pipeline">${esc(u('simChExit'))}</a></div></div>`;
  }
  function form() {
    const ok = mode && mode.k === 'ch' ? E.allowed(E.CHALLENGES[mode.id]) : E.CONTROLS.map(x => x.id);
    $('#step').innerHTML = `<div class="sh"><span>${esc(u('simTag'))}</span><span class="kind conceito">${esc(u('simKind'))}</span></div>
<h2>${esc(u('plH'))}</h2>${box()}
<label class="simf2"><span>${esc(u('plPick'))}</span><select data-plk="atk">${E.ATTACKS.map(a => `<option value="${a}"${a === atk ? ' selected' : ''}>${esc(u('plA_' + a))}</option>`).join('')}</select></label>
<p class="note">${esc(u('plD_' + atk))}</p>
${['ado', 'id', 'aws', 'img', 'see'].map(g => `<fieldset class="simparam plg"><legend>${esc(u('plG_' + g))}</legend>${E.CONTROLS.filter(x => x.g === g).map(x => `<label><input type="checkbox" data-plc="${x.id}" ${c[x.id] ? 'checked' : ''} ${ok.includes(x.id) ? '' : 'disabled'}> <span>${esc(u('plK_' + x.id))}<small>${esc(u('plKD_' + x.id))}</small></span></label>`).join('')}</fieldset>`).join('')}
${mode && mode.k === 'ch' ? '' : `<div class="simbtn"><button type="button" class="pop" data-plb="all">${esc(u('plAllOn'))}</button><button type="button" class="pop" data-plb="none">${esc(u('plAllOff'))}</button></div>`}
<p class="note">${esc(u('plLearn'))} ${[...new Set(E.CONTROLS.map(x => x.lesson))].map(lesson).join(' · ')}</p>`;
  }
  // Repinta el panel sin perder el foco del control que se acaba de tocar.
  function update() { const a = document.activeElement, q = a && a.dataset && (a.dataset.plc ? `[data-plc="${a.dataset.plc}"]` : a.dataset.plk ? `[data-plk="${a.dataset.plk}"]` : null); form(); render(); if (q) { const n = document.querySelector('#step ' + q); if (n) n.focus({ preventScroll: true }); } }

  const PLUI = window.PLUI = {
    active: false,
    open(id) {
      hints = 0; first = true; mode = null;
      if (id.startsWith('reto-') && E.CHALLENGES[id.slice(5)]) { mode = { k: 'ch', id: id.slice(5) }; c = E.none(); atk = E.CHALLENGES[mode.id].tests[0].a; }
      else if (E.PRESETS[id]) { mode = { k: 'pre', id }; c = E.make(E.PRESETS[id]); atk = id === 'door' ? 'dep' : 'branch'; }
      $('#crumb').innerHTML = `<b>${esc(u('plCrumb'))}</b>`; $('#trkn').textContent = '';
      $('#title').textContent = u('plT'); $('#lede').textContent = u('plLede');
      $('#chips').innerHTML = `<span class="chip a">Azure DevOps → AWS</span><span class="chip b">▶ ${esc(u('simTag'))}</span>`;
      $('#learn').innerHTML = u('plGoals').split('|').map(g => `<li><i></i>${esc(g)}</li>`).join('');
      const chip = (href, t, on, q) => `<a class="chip${q ? ' q' : ''}${on ? ' on' : ''}" href="#sim/${href}">${esc(t)}</a>`;
      $('#dots').innerHTML = `<div class="simpre"><b class="simpl">${esc(u('simChT'))}</b>${Object.keys(E.CHALLENGES).map(p => chip('pipeline-reto-' + p, u('plCh_' + p + '_t'), mode && mode.k === 'ch' && mode.id === p, 1)).join('')}</div>
<div class="simpre"><b class="simpl">${esc(u('simPresets'))}</b>${Object.keys(E.PRESETS).map(p => chip('pipeline-' + p, u('plPre_' + p), mode && mode.k === 'pre' && mode.id === p)).join('')}</div>
<div class="simpre"><a class="chip" href="#sim/pipeline">${esc(u('simFree'))}</a><a class="chip q" href="#sim/errores">${esc(u('csT'))} →</a><a class="chip q" href="#sim">${esc(u('simT'))} →</a></div>`;
      document.title = `${u('plT')} · Cloud Learner`;
      update();
    } };
  $('#step').addEventListener('change', e => { if (!PLUI.active) return; const t = e.target;
    if (t.dataset.plk) atk = t.value; else if (t.dataset.plc) c = { ...c, [t.dataset.plc]: t.checked }; else return;
    update(); });
  const click = e => { if (!PLUI.active) return; const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pla) atk = b.dataset.pla;
    else if (b.dataset.plb === 'hint') hints++;
    else if (b.dataset.plb === 'reset') { c = E.none(); hints = 0; }
    else if (b.dataset.plb === 'all') c = E.make(E.CONTROLS.map(x => x.id));
    else if (b.dataset.plb === 'none') c = E.none();
    else return; update(); };
  $('#step').addEventListener('click', click); $('#check').addEventListener('click', click);
})();
