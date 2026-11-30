/* Cloud Learner — js/sim/merge.js
   Motor de herencia de las políticas declarativas: combina las políticas del Root, la OU y la cuenta
   en la política efectiva, como describe la guía de AWS Organizations ("Inheritance operators" e
   "Inheritance examples"):
   - @@assign reemplaza lo heredado (valores simples o listas); @@append agrega a una lista;
     @@remove quita valores de una lista. @@append y @@remove solo sirven para listas.
   - @@operators_allowed_for_child_policies limita qué operadores pueden usar las políticas de
     niveles inferiores en ese nodo y debajo; un hijo no puede ampliar lo que el padre restringió.
     Un operador no permitido se ignora.
   Simplificación didáctica: una política por nivel (la guía también describe varias por nivel). */
(function (root) {
  const OPS = ['@@assign', '@@append', '@@remove'], CTL = '@@operators_allowed_for_child_policies';
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const clone = v => JSON.parse(JSON.stringify(v));
  const getAt = (o, p) => p.reduce((a, k) => (a == null ? undefined : a[k]), o);
  function setAt(o, p, v) { let a = o; p.slice(0, -1).forEach(k => { if (!isObj(a[k])) a[k] = {}; a = a[k]; }); a[p[p.length - 1]] = v; }

  function effective(levels) {
    const eff = {}, restr = [], notes = [];
    // Operadores permitidos en una ruta para el nivel n: intersección de las restricciones de niveles anteriores
    // definidas en esa ruta o en sus ancestros.
    const allowed = (path, n) => {
      let set = new Set(OPS);
      for (const r of restr) if (r.level < n && r.path.length <= path.length && r.path.every((k, i) => k === path[i]))
        set = new Set([...set].filter(o => r.ops.includes('@@all') || r.ops.includes(o)));
      return set;
    };
    function walk(node, path, n, lv) {
      if (!isObj(node)) { notes.push({ level: lv, path: path.join('.'), result: 'invalid', why: 'noOperator' }); return; }
      if (node[CTL] !== undefined) {
        const ops = Array.isArray(node[CTL]) ? node[CTL] : [node[CTL]];
        restr.push({ path, level: n, ops });
        notes.push({ level: lv, path: path.join('.'), op: CTL, value: ops, result: 'applied', why: 'control' });
      }
      const opKeys = OPS.filter(o => o in node);
      if (opKeys.length) {
        const ok = allowed(path, n);
        for (const op of opKeys) {
          const val = node[op];
          if (!ok.has(op)) { notes.push({ level: lv, path: path.join('.'), op, value: val, result: 'ignored', why: 'notAllowed' }); continue; }
          if (op !== '@@assign' && !Array.isArray(val)) { notes.push({ level: lv, path: path.join('.'), op, value: val, result: 'invalid', why: 'needsList' }); continue; }
          const cur = getAt(eff, path);
          if (op === '@@assign') setAt(eff, path, clone(val));
          else if (op === '@@append') setAt(eff, path, [...(Array.isArray(cur) ? cur : []), ...val.filter(x => !(Array.isArray(cur) && cur.includes(x)))]);
          else setAt(eff, path, (Array.isArray(cur) ? cur : []).filter(x => !val.includes(x)));
          notes.push({ level: lv, path: path.join('.'), op, value: val, result: 'applied', why: op.slice(2) });
        }
        return;
      }
      for (const [k, v] of Object.entries(node)) if (k !== CTL) walk(v, [...path, k], n, lv);
    }
    levels.forEach((l, n) => { if (l.doc && Object.keys(l.doc).length) walk(l.doc, [], n, l.name); });
    return { eff, notes };
  }
  root.CLMERGE = { effective };
})(typeof window !== 'undefined' ? window : globalThis);
