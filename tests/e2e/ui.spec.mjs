// Idioma: español por defecto; el inglés se carga solo al elegirlo.
import { test, expect } from '@playwright/test';
import { hermetic } from './helpers.mjs';

test('sin preferencia guardada abre en español, y el menú cambia a inglés', async ({ page }) => {
  await hermetic(page);
  const loaded = [];
  page.on('request', r => { const m = r.url().match(/i18n\/(\w+)\.js/); if (m) loaded.push(m[1]); });
  await page.goto('/#scp-1');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('#title')).toHaveText('SCP: el techo de permisos');
  expect(loaded.sort()).toEqual(['es', 'labels']);
  await page.locator('#langB').click();
  await page.locator('#langM button[data-l="en"]').click();
  await expect(page.locator('#title')).toHaveText('SCPs: the permissions ceiling');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('página estática de la lección abre la versión interactiva en su idioma', async ({ page }) => {
  await hermetic(page);
  await page.goto('/en/lesson/org/');
  await expect(page.locator('h1')).toHaveText('The organization: root, OUs and accounts');
  await page.locator('a.cta').first().click();
  await expect(page.locator('#title')).toHaveText('The organization: root, OUs and accounts');
});
