// Recorre todos los pasos de todas las lecciones en los dos idiomas.
import { test, expect } from '@playwright/test';
import { open, allSteps, go } from './helpers.mjs';
import { textFit } from './textfit.mjs';

for (const lang of ['es', 'en']) {
  test(`todos los pasos abren sin errores ni flechas sobre bloques (${lang})`, async ({ page }) => {
    const errors = await open(page, 'org-1', lang);
    const steps = await allSteps(page);
    expect(steps.length).toBeGreaterThan(10);
    const overlaps = [], squeezed = [];
    for (const h of steps) {
      await go(page, h);
      await expect(page.locator('#title')).not.toBeEmpty();
      const bad = await page.evaluate(() => window.__audit());
      if (bad.length) overlaps.push(`${h}: ${JSON.stringify(bad)}`);
      const fit = await page.evaluate(textFit);
      if (fit.length) squeezed.push(`${h}: ${fit.slice(0, 3).join(' | ')}`);
    }
    expect(overlaps, 'flechas que atraviesan bloques').toEqual([]);
    expect(squeezed, 'texto partido letra por letra o tablas recortadas').toEqual([]);
    expect(errors, 'errores de consola').toEqual([]);
  });
}

// Las mismas lecciones y las pantallas del simulador en un celular.
test('en el celular el texto no se parte ni las tablas se recortan', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'nube-1', 'es');
  const steps = await allSteps(page), squeezed = [];
  for (const h of [...steps.filter(x => /-(1|2|\d{2})$/.test(x) || /resum/.test(x)), 'sim', 'sim/perimeter', 'sim/merge', 'sim/diseno', 'sim/revisor', 'sim/pipeline', 'sim/pipeline-reto-p3', 'sim/errores']) {
    await go(page, h);
    if (h.startsWith('sim')) await page.waitForTimeout(600);
    const fit = await page.evaluate(textFit);
    if (fit.length) squeezed.push(`${h}: ${fit.slice(0, 3).join(' | ')}`);
  }
  expect(squeezed).toEqual([]);
});
