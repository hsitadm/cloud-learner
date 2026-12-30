/* Cloud Learner — js/sim/cases-ui.js
   Pantalla de los retos «¿Qué está mal aquí?» (#sim/errores, #sim/errores-<caso>). La abre SIMUI (js/sim/ui.js).
   Datos y corrección: js/sim/cases.js. Los casos resueltos se guardan en este navegador (cl-cases). */
(function () {
  const E = window.CLCS, u = k => U_(k) || k;
  const fill = (k, o) => Object.entries(o).reduce((t, [a, b]) => t.split('{' + a + '}').join(b), u(k));
  let done = new Set(); try { done = new Set(JSON.parse(localStorage.getItem('cl-cases') || '[]')); } catch (e) {}
  let c = E.CASES[0], tried = [], last = null, solved = null, view = 'fix', first = true; // solved: null | 'self' | 'shown'
  const T = k => u(`cs_${c.id}_${k}`), idx = () => E.CASES.indexOf(c);

  // Tres piezas: quién llega, la configuración del caso y lo que protege.
  function scene() {
    const err = solved && c.fix && view === 'err', fix = solved && c.fix && view === 'fix', clean = solved && !c.fix;
    const thru = c.inv ? fix : err; // ¿llega al final?
    const b = !solved ? ['?'] : [u(err ? 'csB_err' : clean ? 'csB_ok' : 'csB_fix'), err ? 'bad' : 'ok'];
    const evil = c.fix && !c.inv, e = [
      blk('a', ...at(-11, -14), evil ? 'red' : 'orange', T('a'), { ic: evil ? 'key' : 'loop', s: 2.2, h: 34 }),
      blk('b', ...at(9, -14), !solved ? 'grey' : err ? 'yellow' : 'green', T('b'), { ic: 'pol', s: 2.3, h: 36, b }),
      blk('c', ...at(29, -14), !solved ? 'grey' : clean ? 'blue' : c.inv ? (thru ? 'green' : 'grey') : thru ? 'red' : 'blue', T('c'), { ic: c.inv ? 'web' : 'srv', s: 2.2, h: 34, b: !solved || clean ? null : c.inv ? [u(thru ? 'csB_warns' : 'csB_silent'), thru ? 'ok' : 'bad'] : [tl(thru ? 'ppCompromised' : 'ppSafe'), thru ? 'bad' : 'ok'] })];
    if (!solved) return { e, f: [], l: [['a', 'b', 'd'], ['b', 'c', 'd']] };
    if (clean || (c.inv && thru)) return { e, f: [['a', 'b', 1], ['b', 'c', 1]] };
    if (c.inv) return { e, f: [], l: [['a', 'b', 'd'], ['b', 'c', 'd']] }; // el evento nunca llega a la regla
    return thru ? { e, f: [['a', 'b', 1, 'atk'], ['b', 'c', 1, 'atk']] } : { e, f: [['a', 'b', 2, 'bad']], l: [['b', 'c', 'd']] };
  }

  const codeLine = (t, i, cls, tag, extra = '') => `<${tag} class="cl ${cls}"${extra}><i>${i + 1}</i><code>${esc(t) || ' '}</code></${tag.split(' ')[0]}>`;
  function code() {
    const C = $('#check'); C.hidden = false;
    const rows = c.lines.map((t, i) => {
      const hit = solved && c.bad.includes(i), miss = tried.includes(i), cls = hit ? 'hit' : miss ? 'miss' : '';
      return solved || !t ? codeLine(t, i, cls, 'div') : codeLine(t, i, cls, 'button', ` type="button" data-csl="${i}"${miss ? ' aria-disabled="true"' : ''}`);
    }).join('');
    const add = E.added(c);
    C.innerHTML = `<h3 class="csf">${esc(c.file)}</h3><p class="qlede">${esc(u(solved ? (c.fix ? 'csWas' : 'csWasOk') : 'csTap'))}</p>
<div class="cscode" role="group" aria-label="${esc(c.file)}">${rows}</div>
${solved ? '' : `<div class="simbtn"><button type="button" class="pop" data-csa="none">${esc(u('csNone'))}</button></div>`}
${solved && c.fix ? `<h3 class="simrh">${esc(u('csFixT'))}</h3>${c.note ? `<p class="simhint"><b>${esc(T('note'))}</b></p>` : ''}<div class="cscode">${c.fix.map((t, i) => codeLine(t, i, add.includes(i) ? 'add' : '', 'div')).join('')}</div>` : ''}`;
  }
  function panel() {
    const n = idx(), next = E.CASES.find((x, i) => i > n && !done.has(x.id)) || E.CASES.find(x => !done.has(x.id));
    const msg = !last || solved ? '' : `<div class="simbox csno" role="status"><b class="simbt">${esc(u('csNo_' + last.k))}</b>${last.k === 'trap' ? `<p>${esc(T('x' + last.line))}</p>` : last.k === 'fine' ? `<p>${esc(u('csNoFine'))}</p>` : `<p>${esc(u('csNoMissed'))}</p>`}</div>`;
    const res = !solved ? '' : `<div class="simbox ch ok" role="status"><b class="simbt">${esc(u(solved === 'shown' ? 'csShown' : tried.length ? 'csYes' : 'csYesFirst'))}</b><h4>${esc(u(c.fix ? 'csWhy' : 'csWhyOk'))}</h4><p>${esc(T('why'))}</p><h4>${esc(u('csDo'))}</h4><p>${esc(T('do'))}</p>
${c.fix ? `<div class="simbtn">${['err', 'fix'].map(v => `<button type="button" class="pop${view === v ? ' go' : ''}" data-csv="${v}" aria-pressed="${view === v}">${esc(u('csV_' + v))}</button>`).join('')}</div>` : ''}
<div class="simbtn">${next && next !== c ? `<a class="pop go" href="#sim/errores-${next.id}">${esc(u('csNext'))} →</a>` : ''}<button type="button" class="pop" data-csa="again">${esc(u('csAgain'))}</button></div></div>`;
    const les = L.find(x => x.id === c.lesson);
    $('#step').innerHTML = `<div class="sh"><span>${esc(fill('csOf', { n: n + 1, t: E.CASES.length }))}</span><span class="kind conceito">${esc(u('simKind'))}</span></div>
<h2>${esc(T('t'))}</h2><p>${esc(T('ctx'))}</p>${solved ? '' : `<p><b>${esc(u('csAsk'))}</b></p>`}${msg}${res}
${solved ? '' : `<div class="simbtn"><button type="button" class="pop" data-csa="show">${esc(u('csShow'))}</button></div>`}
<p class="note">${esc(u('csLesson'))} <a href="#${c.lesson}-1">${esc(les ? les.title : c.lesson)}</a></p>
${done.size === E.CASES.length ? `<div class="simdone"><b>${esc(u('csAll'))}</b> ${esc(u('csAllTxt'))}</div>` : ''}`;
  }
  function update() {
    $('#cap').innerHTML = `<small>${esc(u('simCapT'))}</small>${esc(!solved ? u('csCap') : c.fix ? T(view) : T('fix'))}`;
    $('#mets').innerHTML = '';
    $('#dots').innerHTML = `<div class="simpre"><b class="simpl">${esc(fill('csProg', { n: done.size, t: E.CASES.length }))}</b>${E.CASES.map((x, i) => `<a class="chip${x === c ? ' on' : ''}${done.has(x.id) ? ' q' : ''}" href="#sim/errores-${x.id}"${x === c ? ' aria-current="true"' : ''}>${done.has(x.id) ? '✓ ' : ''}${esc(fill('csCase', { n: i + 1 }))}</a>`).join('')}</div>
<div class="simpre"><a class="chip q" href="#sim/pipeline">${esc(u('plT'))} →</a></div>`;
    panel(); code(); paint(scene(), first); first = false;
  }
  function solve(how) { solved = how; view = 'fix'; if (how === 'self') { done.add(c.id); try { localStorage.setItem('cl-cases', JSON.stringify([...done])); } catch (e) {} } }
  function reply(a) {
    if (solved) return;
    last = E.answer(c.id, a);
    if (last.ok) solve('self'); else if (a !== 'none' && !tried.includes(a)) tried.push(a);
    update();
    // En el celular el resultado queda encima del código: se acerca para que se vea.
    const box = document.querySelector('#step .simbox'); if (box) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (last.ok) return;
    const b = document.querySelector(a === 'none' ? '[data-csa="none"]' : `[data-csl="${a}"]`); if (b) b.focus({ preventScroll: true });
  }

  const CSUI = window.CSUI = {
    active: false,
    open(id) {
      c = E.get(id) || E.CASES.find(x => !done.has(x.id)) || E.CASES[0]; tried = []; last = null; solved = null; first = true;
      document.body.classList.add('casemode');
      $('#crumb').innerHTML = `<b>${esc(u('plCrumb'))}</b>`; $('#trkn').textContent = '';
      $('#title').textContent = u('csT'); $('#lede').textContent = u('csLede');
      $('#chips').innerHTML = `<span class="chip a">JSON · YAML · CLI</span><span class="chip b">▶ ${esc(u('simTag'))}</span>`;
      $('#learn').innerHTML = u('csGoals').split('|').map(g => `<li><i></i>${esc(g)}</li>`).join('');
      document.title = `${u('csT')} · Cloud Learner`;
      update();
    },
    close() { CSUI.active = false; document.body.classList.remove('casemode'); } };
  const click = e => { if (!CSUI.active) return; const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.csl != null) reply(+d.csl); else if (d.csa === 'none') reply('none');
    else if (d.csa === 'show') { solve('shown'); update(); }
    else if (d.csa === 'again') { tried = []; last = null; solved = null; update(); }
    else if (d.csv) { view = d.csv; update(); const n = document.querySelector(`[data-csv="${view}"]`); if (n) n.focus({ preventScroll: true }); } };
  $('#step').addEventListener('click', click); $('#check').addEventListener('click', click);
})();
