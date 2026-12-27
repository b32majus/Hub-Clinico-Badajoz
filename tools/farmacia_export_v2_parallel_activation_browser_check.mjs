#!/usr/bin/env node
import { abrirFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadPlaywrightFromNpx() {
  for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
    const nodeModules = path.resolve(binDirectory, '..');
    if (existsSync(path.join(nodeModules, 'playwright', 'package.json'))) {
      return createRequire(path.join(nodeModules, '__fh_v2_parallel_activation_loader.cjs'))('playwright');
    }
  }
  throw new Error('Playwright not found. Run with: npx --yes --package=playwright node tools/farmacia_export_v2_parallel_activation_browser_check.mjs');
}

const { chromium } = loadPlaywrightFromNpx();

function chromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const bundled = chromium.executablePath();
  if (existsSync(bundled)) return bundled;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!existsSync(cache)) return bundled;
  const candidates = readdirSync(cache)
    .filter(entry => entry.startsWith('chromium_headless_shell-'))
    .sort()
    .reverse()
    .map(entry => path.join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  return candidates.find(existsSync) || bundled;
}

const mime = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
]);
const server = createServer((request, response) => {
  const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'farmacia_validacion.html';
  const file = path.resolve(ROOT, relative);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    response.writeHead(403).end();
    return;
  }
  try {
    if (!statSync(file).isFile()) throw new Error('not_file');
    response.writeHead(200, {
      'content-type': mime.get(path.extname(file).toLowerCase()) || 'application/octet-stream',
      'cache-control': 'no-store'
    });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const BASE = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ headless: true, executablePath: chromiumExecutable() });
const browserContext = await browser.newContext();
await browserContext.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
const page = await browserContext.newPage();
const consoleErrors = [];
const pageErrors = [];
page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
page.on('pageerror', error => pageErrors.push(error.message));

// Se conserva la prueba del prefijo de integración. Solo 168 llega al portapapeles.
try {
  const prompts=[];
  page.on('dialog',d=>{prompts.push(d.message());return d.accept();});
  for(const [name, api, method, button] of [
    ['validacion','FarmaciaValidacion','buildValidationV2ProjectionFromCurrentContext','fhValExcelExportBtn'],
    ['primera_visita','FarmaciaPrimeraVisita','buildFirstVisitV2ProjectionFromCurrentContext','fhPvExcelExportBtn']
  ]) {
    await abrirFH(page, BASE+'farmacia_'+name+'.html?cip=CIP-DEMO-FH-001');
    await page.waitForFunction(api=>!!window[api],api);
    if(name==='primera_visita'){
      await page.fill('#fhPvFecha','2026-08-04');
      await page.fill('#fhPvFarmaco','Fármaco sintético');
    }
    const names=await page.evaluate(([api,method])=>window[api][method]().rows.map(r=>r.patient_name),[api,method]);
    assert.deepEqual(names,['Paciente Demo FH-001']);
    assert.equal(await page.locator('[data-fh-continuidad]').count(),1);
    assert.equal(await page.isDisabled('#'+button), name==='validacion', 'Validación aún sin resolver, primera con datos cumplimentados');
    assert.equal(await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().metadata.header_column_count),168);
    assert.match(await page.textContent('#fhContinuidadEstado'),/guarda.*cargar/i);
    assert.equal(await page.locator('[data-export-version]').count(),0);
  }
  await abrirFH(page, BASE+'farmacia_seguimiento.html?cip=CIP-DEMO-FH-001');
  assert.equal(await page.locator('#fhSegExportV2Btn').count(),0);
  assert.ok(await page.isVisible('#fhSegExportTxt'));
  assert.ok(await page.isVisible('#fhSegExportBridgeRawBtn'));
  await abrirFH(page, BASE+'farmacia_index.html');
  assert.equal(await page.locator('a[download][href*="PROMueve_FH_"]').count(),1);
  // La carga anterior también tenía 23 actos. Esperar al libro nuevo y al cierre del contexto previo.
  const carga=await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().metadata.imported_at);
  await page.setInputFiles('#inputExcelFarmacia',path.join(ROOT,'templates','PROMueve_FH_Continuidad_DEMO.xlsx'));
  await page.waitForFunction(anterior=>{
      const modelo=window.FarmaciaDataImports.getBridgeReadModel();
      return !document.querySelector('#inputExcelFarmacia').files.length &&
        modelo?.metadata.imported_at!==anterior && modelo.events.length===23 &&
        !window.FarmaciaPatientFlowRuntime.getCurrentEnvelope();
  },carga);
  await abrirFH(page, BASE+'farmacia_validacion.html');
  await page.selectOption('#fhOrigenEntrada','manual_farmacia');
  await page.selectOption('#fhServicioManual','derma');
  await page.selectOption('#fhPatologiaManual','Psoriasis');
  await page.fill('#fhManualCip','DEMO-CIP-REPETIR');
  await page.fill('#fhManualFarmaco','PRUEBA-R11');
  await page.selectOption('#fhTipoValidacion','inicio_nuevo');
  await page.selectOption('#fhValEstado','pending');
  await page.fill('#fhValPendingReason','Pendiente de informe sintético');
  const copy = async () => {
    await page.evaluate(()=>navigator.clipboard.writeText(''));
    await page.click('#fhValExcelExportBtn');
    await page.waitForFunction(()=>document.querySelector('#fhContinuidadEstado').textContent.includes('Copia lista'));
    const tsv=await page.evaluate(()=>navigator.clipboard.readText());
    assert.equal(tsv.split('\t').length,168);
    assert.ok(tsv.includes('PRUEBA-R11'));
    return tsv;
  };
  const first=await copy();
  assert.equal(await copy(),first,'Mismo acto al reintentar');
  await page.fill('#fhManualFarmaco','OTRA-DECISIÓN');
  await page.click('#fhValExcelExportBtn');
  assert.match(prompts.at(-1),/Recuperar copia original/);
  await page.waitForFunction(()=>document.querySelector('#fhContinuidadEstado').textContent.includes('Copia original recuperada'));
  assert.match(await page.textContent('#fhContinuidadEstado'),/No confirma el guardado/);
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),first);
  assert.deepEqual(consoleErrors,[]);
  assert.deepEqual(pageErrors,[]);
  console.log('PASS Una única salida Excel y reintento estable');
} finally {
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
