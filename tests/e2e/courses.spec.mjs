// Módulos en pestañas: menú, numeración, progreso y navegación propios.
import { test, expect } from '@playwright/test';
import { open, go } from './helpers.mjs';

test('la pestaña Pipelines seguros abre su menú y vuelve a donde estabas en Gobierno', async ({ page }) => {
  const errors = await open(page, 'scp-3');
  await expect(page.locator('#side .th')).toContainText('Gobierno Cloud AWS');
  await expect(page.locator('#side .les')).toHaveCount(24);
  await page.locator('#tabs button[data-v="pipelines"]').click();
  await expect(page.locator('#title')).toHaveText('El edificio y el mensajero');
  await expect(page.locator('#side .th')).toContainText('Pipelines seguros');
  await expect(page.locator('#side details')).toHaveCount(1);
  await expect(page.locator('#side .les')).toHaveCount(8);
  await expect(page.locator('#crumb')).toContainText('01. Empezar desde cero');
  await expect(page.locator('#tabs button[data-v="pipelines"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#tabs button[data-v="gobierno"]')).toHaveAttribute('aria-current', 'false');
  await expect(page.locator('#side .refv').first()).toContainText('Microsoft y AWS');
  await page.locator('#tabs button[data-v="gobierno"]').click();
  await expect(page).toHaveURL(/#scp-3$/);
  expect(errors).toEqual([]);
});

test('Anterior y Siguiente no saltan de un módulo a otro, y el progreso es por módulo', async ({ page }) => {
  await open(page, 'pipeedificio-1');
  await expect(page.locator('#prev')).toBeDisabled();
  await go(page, 'pipepermisos-13');
  await expect(page.locator('#next')).toBeDisabled();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#pipepermisos-13$/);
  await expect(page.locator('#side .progc .ph')).toContainText('1 / 8');
  await go(page, 'casos-6');
  await expect(page.locator('#side .progc .ph')).toContainText('/ 24');
  await expect(page.locator('#side .progc .ph')).not.toContainText('2 /');
});

test('el ataque que pasa se rotula distinto de una solicitud bloqueada', async ({ page }) => {
  await open(page, 'pipepiezas-9');
  await expect(page.locator('#leg')).toContainText('ataque que pasa');
  await expect(page.locator('#leg')).not.toContainText('bloqueada');
  await go(page, 'pipepiezas-11');
  await expect(page.locator('#leg')).toContainText('solicitud bloqueada');
});

test('al cambiar de idioma, las etiquetas del diagrama también cambian', async ({ page }) => {
  await open(page, 'pipepiezas-8');
  await expect(page.locator('#sv')).toContainText('abierta a todos');
  await page.locator('#langB').click();
  await page.locator('#langM button[data-l="en"]').click();
  await expect(page.locator('#sv')).toContainText('open to all');
  await expect(page.locator('#sv')).toContainText('repo payments');
});

test('las tres pestañas caben en un celular', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 'pipeviaje-1');
  const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('#tabs span')].some(s => s.scrollWidth > s.clientWidth + 1));
  expect(over).toBe(false);
});

test('todo lo que se carga lleva la misma versión, también el simulador', async ({ page }) => {
  const urls = [];
  page.on('request', r => { const u = new URL(r.url()); if (/^\/(css|data|i18n|js)\//.test(u.pathname)) urls.push(u); });
  await open(page, 'sim');
  await expect(page.locator('#title')).not.toBeEmpty();
  await expect.poll(() => urls.some(u => u.pathname === '/js/sim/ui.js')).toBe(true);
  const v = new Set(urls.map(u => u.searchParams.get('v')));
  expect([...v]).toHaveLength(1);
  expect([...v][0]).toMatch(/^\w{10}$/);
});
