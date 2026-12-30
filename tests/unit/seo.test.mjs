// SEO y vista previa para redes sociales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT } from '../tools/load.mjs';
import { BASE } from '../../scripts/gen-lesson-pages.mjs';

const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]+)"`))?.[1];

test('meta description, Open Graph y Twitter Card presentes', () => {
  assert.ok(meta('name', 'description')?.length > 50);
  for (const p of ['og:title', 'og:description', 'og:url', 'og:type']) assert.ok(meta('property', p), p);
  assert.equal(meta('property', 'og:url'), BASE);
});

test('JSON-LD es válido y de tipo Course', () => {
  const j = JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
  assert.equal(j['@type'], 'Course');
  assert.equal(j.url, BASE);
});

test('robots.txt apunta al sitemap del sitio', () => {
  const robots = readFileSync(resolve(ROOT, 'robots.txt'), 'utf8');
  assert.equal(robots.match(/Sitemap: (\S+)/)[1], BASE + 'sitemap.xml');
  assert.ok(readFileSync(resolve(ROOT, 'sitemap.xml'), 'utf8').includes(`<loc>${BASE}</loc>`));
});

test('index.html carga solo el cargador de idioma, no los dos archivos de texto', () => {
  assert.ok(/src="i18n\/labels\.js(\?v=\w+)?"/.test(html) && /src="js\/boot\.js(\?v=\w+)?"/.test(html));
  assert.ok(!/src="i18n\/(es|en)\.js/.test(html));
});
