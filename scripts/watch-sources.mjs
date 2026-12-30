// Motor de actualización de contenido.
// Revisa las fuentes oficiales de cada módulo (sources/sources.json), las compara con la última
// revisión (sources/snapshot.json) y con lo que el curso conoce (sources/catalog.json), y escribe
// un informe con propuestas: agregar lo nuevo, revisar lecciones cuyas fuentes cambiaron y retirar
// lo que ya no existe. No cambia lecciones: las propuestas las aprueba una persona (PR).
//
//   node scripts/watch-sources.mjs                    → muestra el informe, no guarda nada
//   node scripts/watch-sources.mjs --write            → además actualiza sources/snapshot.json
//   node scripts/watch-sources.mjs --report out.md    → escribe el informe en un archivo
//
// Código de salida: 0 siempre que pudo revisar; en GITHUB_OUTPUT deja changes=true|false.
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const P = f => resolve(ROOT, 'sources', f);
const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const REPORT = args.includes('--report') ? args[args.indexOf('--report') + 1] : null;
const TODAY = new Date().toISOString().slice(0, 10);

const SOURCES = JSON.parse(readFileSync(P('sources.json'), 'utf8')).courses;
const CATALOG = JSON.parse(readFileSync(P('catalog.json'), 'utf8'));
const SNAP = existsSync(P('snapshot.json')) ? JSON.parse(readFileSync(P('snapshot.json'), 'utf8')) : { checked: null, sources: {} };

const UA = { 'user-agent': 'cloud-learner-source-watcher (+https://github.com)' };
async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: UA, redirect: 'follow' });
      if (r.ok) return await r.text();
      if (r.status < 500) throw new Error(`HTTP ${r.status}`);
    } catch (e) { if (i === 2) throw e; }
    await new Promise(r => setTimeout(r, 2000 * (i + 1)));
  }
}
// Texto principal de una página de la documentación de AWS o de Microsoft Learn (sin menú, scripts ni pie).
export function mainText(html) {
  const m = /<div id="main-col-body">([\s\S]*?)(<awsdocs-page-footer|$)/.exec(html);
  const learn = m ? null : /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html);
  let t = m ? m[1] : learn ? learn[1] : html;
  t = t.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
  t = t.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"');
  return t.replace(/\s+/g, ' ').trim();
}
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 16);
const uniq = a => [...new Set(a)].sort();

// Extrae lo que interesa de cada tipo de fuente.
export function extract(src, body) {
  if (src.type === 'enum') { const m = new RegExp(src.pattern).exec(mainText(body)); if (!m) throw new Error('patrón no encontrado'); return { items: uniq(m[1].match(/[A-Z][A-Z0-9_]+/g) || []) }; }
  if (src.type === 'links') return { items: uniq(body.match(new RegExp(src.pattern, 'g')) || []) };
  if (src.type === 'page') { const t = mainText(body); return { hash: hash(t), chars: t.length }; }
  if (src.type === 'rss') {
    const kw = src.keywords.map(k => k.toLowerCase());
    const items = [...body.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
      const tag = n => (new RegExp(`<${n}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${n}>`).exec(it) || [])[1] || '';
      const text = (tag('title') + ' ' + tag('description')).toLowerCase();
      return { title: tag('title').trim(), link: tag('link').trim(), date: tag('pubDate').trim(), match: kw.filter(k => text.includes(k)) };
    }).filter(i => i.match.length);
    return { items };
  }
  throw new Error(`tipo desconocido: ${src.type}`);
}

// Compara una fuente con la revisión anterior y con el catálogo; devuelve propuestas.
export function compare(course, src, now, before, catalog) {
  const out = { add: [], retire: [], review: [], news: [] };
  if (src.type === 'enum' || src.type === 'links') {
    const prev = new Set(before?.items || []), cur = new Set(now.items);
    const added = before ? now.items.filter(x => !prev.has(x)) : [];
    const gone = before ? [...prev].filter(x => !cur.has(x)) : [];
    if (src.catalog) {
      const known = catalog?.[course]?.[src.catalog] || {};
      for (const x of now.items) if (!known[x]) out.add.push(`\`${x}\` (${src.id}): no está en el catálogo. Proponer agregarlo al temario.`);
      for (const [k, v] of Object.entries(known)) if (!cur.has(k) && v.status !== 'retired') out.retire.push(`\`${k}\` (${v.name}) ya no aparece en ${src.id}.${v.lesson ? ` Revisar o retirar la lección \`${v.lesson}\`.` : ' Proponer quitarlo del temario.'}`);
    } else {
      for (const x of added) out.add.push(`Página nueva en ${src.id}: \`${x}\`. ¿Tema nuevo para el temario?`);
      for (const x of gone) out.retire.push(`Ya no aparece en ${src.id}: \`${x}\`. ¿Contenido obsoleto?`);
    }
  }
  if (src.type === 'page' && before && before.hash !== now.hash)
    out.review.push(`[${src.id}](${src.url}) cambió (${before.chars} → ${now.chars} caracteres).${src.lessons?.length ? ` Revisar las lecciones: ${src.lessons.map(l => '`' + l + '`').join(', ')}.` : ''}`);
  if (src.type === 'rss') {
    const seen = new Set((before?.items || []).map(i => i.link));
    for (const i of now.items) if (!seen.has(i.link)) out.news.push(`[${i.title}](${i.link}) — ${i.date} · coincide: ${(i.match || []).join(', ')}`);
    now.items = [...now.items, ...(before?.items || []).filter(i => !now.items.some(n => n.link === i.link))].slice(0, 200);
  }
  return out;
}

async function main() {
  const report = [`# Revisión de fuentes — ${TODAY}`, ''];
  const next = { checked: TODAY, sources: { ...SNAP.sources } };
  let changes = false;
  for (const [course, def] of Object.entries(SOURCES)) {
    const acc = { add: [], retire: [], review: [], news: [], errors: [] };
    for (const src of def.sources) {
      try {
        const now = extract(src, await get(src.url));
        const before = SNAP.sources[src.id];
        const r = compare(course, src, now, before, CATALOG);
        for (const k of ['add', 'retire', 'review', 'news']) acc[k].push(...r[k]);
        next.sources[src.id] = now;
      } catch (e) { acc.errors.push(`${src.id}: ${e.message}`); }
    }
    const planned = Object.entries(CATALOG[course] || {}).flatMap(([, g]) => Object.entries(g)).filter(([, v]) => v.status === 'planned');
    const sec = (t, a) => a.length ? [`### ${t}`, '', ...a.map(x => `- ${x}`), ''] : [];
    report.push(`## ${def.name} (\`${course}\`)`, '',
      ...sec('Proponer agregar', acc.add), ...sec('Proponer retirar', acc.retire), ...sec('Revisar lecciones (la fuente cambió)', acc.review),
      ...sec('Anuncios relevantes', acc.news), ...sec('Errores al revisar', acc.errors),
      `Temario planificado sin lección: ${planned.length} (${planned.map(([k]) => '`' + k + '`').join(', ') || '—'}).`, '');
    if (acc.add.length || acc.retire.length || acc.review.length || acc.news.length) changes = true;
  }
  if (!changes) report.push('_Sin novedades desde la última revisión._', '');
  const text = report.join('\n');
  console.log(text);
  if (REPORT) writeFileSync(resolve(ROOT, REPORT), text);
  if (WRITE) writeFileSync(P('snapshot.json'), JSON.stringify(next, null, 2) + '\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changes=${changes}\n`);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
