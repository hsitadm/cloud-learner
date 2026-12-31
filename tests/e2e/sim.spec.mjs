// Simulador de evaluación (#sim): escenarios, cambio de políticas y retos.
import { test, expect } from '@playwright/test';
import { open, go } from './helpers.mjs';

test('escenario de regiones: bloquea en el Root; al quitar la SCP, se permite', async ({ page }) => {
  const errors = await open(page, 'sim/regions');
  await expect(page.locator('#title')).toHaveText('Regiones bloqueadas');
  await expect(page.locator('#mets')).toContainText('Bloqueado');
  await expect(page.locator('#mets')).toContainText('DenyOtherRegions');
  await expect(page.locator('.simbox')).toContainText('Situación');
  await expect(page.locator('select[data-k="sel"]')).toHaveValue('root');
  await page.locator('input[data-param="DenyOtherRegions"][value="sa-east-1"]').check();
  await expect(page.locator('#mets')).toContainText('Permitido');
  await page.locator('input[data-param="DenyOtherRegions"][value="sa-east-1"]').uncheck();
  await expect(page.locator('#mets')).toContainText('Bloqueado');
  await page.locator('button[data-detach="DenyOtherRegions"]').click();
  await expect(page.locator('#mets')).toContainText('Permitido');
  expect(await page.evaluate(() => window.__audit())).toEqual([]);
  expect(errors).toEqual([]);
});

test('perímetro de datos: el externo queda bloqueado por la RCP', async ({ page }) => {
  await open(page, 'sim/perimeter');
  await expect(page.locator('#mets')).toContainText('RCP');
  await expect(page.locator('#check table').first()).toContainText('DenyOutsideOrg');
});

test('reto 1 guiado: pruebas en vivo, pistas, parámetro de regiones, mapa y matriz', async ({ page }) => {
  const errors = await open(page, 'sim/reto-r1');
  await expect(page.locator('#title')).toHaveText('Reto 1 · Regiones');
  await expect(page.locator('.simbox .simchk li')).toHaveCount(5);
  await expect(page.locator('.simbox .simchk li.bad').first()).toBeVisible();
  await page.locator('button[data-a="hint"]').click();
  await expect(page.locator('.simhint')).toHaveCount(1);
  await page.locator('select[data-k="attach"]').selectOption('DenyOtherRegions');
  await page.locator('input[data-param="DenyOtherRegions"][value="eu-west-1"]').uncheck();
  await page.locator('input[data-param="DenyOtherRegions"][value="sa-east-1"]').check();
  await expect(page.locator('.simdone')).toBeVisible();
  await expect(page.locator('.simbox .simchk li.bad')).toHaveCount(0);
  await expect(page.locator('#check .simov')).toContainText('DenyOtherRegions (us-east-1, sa-east-1)');
  await page.locator('#dia g.ent[data-id="nd-workloads"]').click({ force: true });
  await expect(page.locator('select[data-k="sel"]')).toHaveValue('workloads');
  await page.locator('button[data-mx="333333333333|ap-east-1"]').click();
  await expect(page.locator('#mets')).toContainText('DenyOtherRegions');
  expect(await page.evaluate(() => window.__audit())).toEqual([]);
  await page.locator('#tabs button[data-v="gobierno"]').click();
  await expect(page.locator('#title')).not.toHaveText('Reto 1 · Regiones');
  expect(errors).toEqual([]);
});

test('reto 3: las pruebas muestran que importan los buckets de dev y prod', async ({ page }) => {
  await open(page, 'sim/reto-r3');
  await expect(page.locator('.simbox .simchk')).toContainText('dev');
  await expect(page.locator('.simbox .simchk')).toContainText('prod');
  await page.locator('select[data-k="attach"]').selectOption('DenyOutsideOrg');
  await expect(page.locator('.simdone')).toBeVisible();
});

test('escenarios en inglés', async ({ page }) => {
  await open(page, 'sim/keys', 'en');
  await expect(page.locator('#title')).toHaveText('Create an IAM key');
  await expect(page.locator('.simbox')).toContainText('What to look at');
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

test('diseñador de landing zone: las respuestas cambian la propuesta y se prueba en el simulador', async ({ page }) => {
  const errors = await open(page, 'sim/diseno');
  await expect(page.locator('#title')).toHaveText('Diseñador de landing zone');
  await expect(page.locator('#check')).toContainText('Security Tooling');
  await expect(page.locator('#dia g.ent[data-id="dz-transitional"]')).toHaveCount(0);
  await page.locator('input[data-dz="acquisitions"]').check();
  await expect(page.locator('#dia g.ent[data-id="dz-transitional"]')).toHaveCount(1);
  await page.locator('select[data-dz="size"]').selectOption('large');
  await expect(page.locator('#check')).toContainText('Identity');
  expect(await page.evaluate(() => window.__audit())).toEqual([]);
  await page.locator('button[data-a="dzsim"]').click();
  await expect(page.locator('#check .simov')).toContainText('DenyOtherRegions (us-east-1, sa-east-1)');
  expect(errors).toEqual([]);
});

test('revisor de SCP: detecta errores, corrige con el ejemplo bueno y lo prueba en el simulador', async ({ page }) => {
  const errors = await open(page, 'sim/revisor');
  await expect(page.locator('#title')).toHaveText('Revisor de SCP');
  await expect(page.locator('#check .rvl.err')).toContainText('Principal');
  await expect(page.locator('#check .rvl.warn')).toContainText('aws:ViaAWSService');
  await page.locator('button[data-a="rvgood"]').click();
  await expect(page.locator('#check .rvl.err')).toHaveCount(0);
  await expect(page.locator('#check .rvl.warn')).toHaveCount(0);
  await page.locator('textarea[data-rv]').fill('{ roto');
  await expect(page.locator('#check .rvl.err')).toContainText('JSON');
  await page.locator('button[data-a="rvgood"]').click();
  await page.locator('button[data-a="rvsim"]').click();
  await expect(page.locator('#check .simov')).toContainText('MiSCP');
  expect(await page.evaluate(() => window.__audit())).toEqual([]);
  expect(errors).toEqual([]);
});

test('simulador de pipelines: un reto se resuelve, el mapa cambia y no se mezcla con el de políticas', async ({ page }) => {
  const errors = await open(page, 'pipecaso-1');
  await page.locator('#tabs button[data-v="sim"]').click();
  await expect(page).toHaveURL(/#sim\/pipeline$/);
  await expect(page.locator('#title')).toHaveText('Simulador de pipelines');
  await expect(page.locator('#side .th')).toContainText('Pipelines Seguros');
  await expect(page.locator('#check')).toContainText('daño amplio');
  await go(page, 'sim/pipeline-reto-p2');
  await expect(page.locator('input[data-plc]:checked')).toHaveCount(0);
  await page.locator('input[data-plc="noAdmin"]').check();
  await expect(page.locator('.simdone')).toHaveCount(0);
  await page.locator('input[data-plc="perApp"]').check();
  await expect(page.locator('.simdone')).toBeVisible();
  await expect(page.locator('#check')).not.toContainText('✗');
  await page.locator('#check button[data-pla="key"]').click();
  await expect(page.locator('#dia g.ent[data-id="at"]')).toHaveCount(1);
  await go(page, 'sim/pipeline-reto-p1');
  await expect(page.locator('input[data-plc="oidc"]')).toBeDisabled();
  await go(page, 'sim');
  await expect(page.locator('#title')).toHaveText('Simulador de políticas');
  await expect(page.locator('#side .th')).toContainText('Gobierno Cloud AWS');
  await page.locator('#step select[data-k="action"]').selectOption({ index: 1 });
  await expect(page.locator('#title')).toHaveText('Simulador de políticas');
  expect(errors).toEqual([]);
});

test('simulador de pipelines en inglés', async ({ page }) => {
  const errors = await open(page, 'sim/pipeline-door', 'en');
  await expect(page.locator('#title')).toHaveText('Pipeline simulator');
  await expect(page.locator('#check')).toContainText('wide damage');
  expect(errors).toEqual([]);
});

test('¿qué está mal aquí?: una respuesta equivocada explica, la correcta muestra el arreglo y queda guardada', async ({ page }) => {
  const errors = await open(page, 'sim/errores-ecr');
  await expect(page.locator('#title')).toHaveText('¿Qué está mal aquí?');
  await expect(page.locator('.cscode .add')).toHaveCount(0);
  await page.locator('[data-csl="3"]').click();
  await expect(page.locator('#step .csno')).toContainText('Este asterisco es normal');
  await page.locator('[data-csl="11"]').click();
  await expect(page.locator('.cscode .add')).toHaveCount(1);
  await expect(page.locator('#step .simbox.ok')).toContainText('Eso es');
  await page.locator('[data-csv="err"]').click();
  await expect(page.locator('#cap')).toContainText('se puede cambiar la imagen de pagos');
  await go(page, 'sim/errores-limpia');
  await page.locator('[data-csa="none"]').click();
  await expect(page.locator('#step .simbox.ok')).toContainText('¡A la primera!');
  await expect(page.locator('#dots')).toContainText('Resueltos: 2 de 9');
  await go(page, 'sim/pipeline');
  await expect(page.locator('body')).not.toHaveClass(/casemode/);
  await expect(page.locator('#step input[data-plc]')).toHaveCount(11);
  await go(page, 'pipetoken-1');
  await expect(page.locator('body')).not.toHaveClass(/casemode/);
  expect(errors).toEqual([]);
});
