// Simulador de evaluación (#sim): escenarios, cambio de políticas y retos.
import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

test('escenario de regiones: bloquea en el Root; al quitar la SCP, se permite', async ({ page }) => {
  const errors = await open(page, 'sim/regions');
  await expect(page.locator('#title')).toHaveText('Simulador de políticas');
  await expect(page.locator('#mets')).toContainText('Bloqueado');
  await expect(page.locator('#mets')).toContainText('DenyOtherRegions');
  await page.locator('input[data-lv="root"][data-p="DenyOtherRegions"]').uncheck();
  await expect(page.locator('#mets')).toContainText('Permitido');
  expect(await page.evaluate(() => window.__audit())).toEqual([]);
  expect(errors).toEqual([]);
});

test('perímetro de datos: el externo queda bloqueado por la RCP', async ({ page }) => {
  await open(page, 'sim/perimeter');
  await expect(page.locator('#mets')).toContainText('RCP');
  await expect(page.locator('#check table')).toContainText('DenyOutsideOrg');
});

test('reto 1: sin la SCP falla; con la SCP en el Root se cumple', async ({ page }) => {
  const errors = await open(page, 'sim');
  await page.locator('button[data-ch="r1"][data-a="load"]').click();
  await page.locator('button[data-ch="r1"][data-a="check"]').click();
  await expect(page.locator('.simchk li.bad').first()).toBeVisible();
  await page.locator('input[data-lv="root"][data-p="DenyOtherRegions"]').check();
  await page.locator('button[data-ch="r1"][data-a="check"]').click();
  await expect(page.locator('.simchk li.bad')).toHaveCount(0);
  await page.locator('#tabs button[data-v="learn"]').click();
  await expect(page.locator('#title')).not.toHaveText('Simulador de políticas');
  expect(errors).toEqual([]);
});

test('escenarios en inglés', async ({ page }) => {
  await open(page, 'sim/keys', 'en');
  await expect(page.locator('#title')).toHaveText('Policy simulator');
  await expect(page.locator('#mets')).toContainText('DenyIAMUserActions');
});

test('herencia declarativa: el Root bloquea a los hijos y editar el JSON recalcula la efectiva', async ({ page }) => {
  const errors = await open(page, 'sim/merge-m4');
  await expect(page.locator('#title')).toHaveText('Simulador de herencia declarativa');
  await expect(page.locator('#check pre')).toContainText('"CostCenter"');
  await expect(page.locator('#check pre')).toContainText('"Marketing"');
  await expect(page.locator('#check table')).toContainText('Ignorado');
  await page.locator('textarea[data-m="ou"]').fill('{"tags":{"costcenter":{"tag_value":{"@@append":["Finanzas"]}}}}');
  await expect(page.locator('#check pre')).toContainText('"Finanzas"');
  await page.locator('textarea[data-m="ou"]').fill('{ roto');
  await expect(page.locator('#mets')).toContainText('con errores');
  expect(await page.evaluate(() => window.__audit())).toEqual([]);
  expect(errors).toEqual([]);
});
