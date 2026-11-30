// Recorre todos los pasos de todas las lecciones en los dos idiomas.
import { test, expect } from '@playwright/test';
import { open, allSteps, go } from './helpers.mjs';

for (const lang of ['es', 'en']) {
  test(`todos los pasos abren sin errores ni flechas sobre bloques (${lang})`, async ({ page }) => {
    const errors = await open(page, 'org-1', lang);
    const steps = await allSteps(page);
    expect(steps.length).toBeGreaterThan(10);
    const overlaps = [];
    for (const h of steps) {
      await go(page, h);
      await expect(page.locator('#title')).not.toBeEmpty();
      const bad = await page.evaluate(() => window.__audit());
      if (bad.length) overlaps.push(`${h}: ${JSON.stringify(bad)}`);
    }
    expect(overlaps, 'setas atravessando blocos').toEqual([]);
    expect(errors, 'erros de console').toEqual([]);
  });
}
