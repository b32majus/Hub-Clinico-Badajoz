#!/usr/bin/env node
/**
 * Issue #318 — independent negative-boundary oracle for atomic SES Program DOM writes.
 * Synthetic data only. Faults target the local brownfield boundary; most are
 * injected before page load, while missing-pathology is removed after bootstrap
 * so unrelated page initialization remains valid. They are NOT supported flows.
 */
import { cabeceraFarmacia } from './lib/cabecera_farmacia.mjs';
import { identificarFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
const core = globalThis.FarmaciaExportV2Core;
const CIP = 'CIP-T9-SES-001';
const SEP = '═'.repeat(55);
const SESSION_KEY = 'promueve.fh.currentPatientSession.v1';
const SES_CODE_ID = 'fhDermaSesProgramCode';
const SES_LABEL_ID = 'fhDermaSesProgramLabel';

let activeFault = null;
function faultedValidationHtml(root, fault) {
  let html = readFileSync(path.join(root, 'farmacia_validacion.html'), 'utf8');
  if (!fault) return html;
  if (fault === 'missing-label') return html.replace(/^[^\n]*id="fhDermaSesProgramLabel"[^\n]*\r?\n/m, '');
  if (fault === 'missing-code') return html.replace(/^[^\n]*id="fhDermaSesProgramCode"[^\n]*\r?\n/m, '');
  if (fault === 'missing-pathology') return html.replace(/^[^\n]*id="fhDermaPatologia"[^\n]*\r?\n/m, '');
  if (fault === 'drift-option') return html.replace('<option>Hidradenitis supurativa</option>', '<option>HIDRADENITIS SUPURATIVA</option>');
  throw new Error(`unknown fault ${fault}`);
}

function loadPlaywrightFromNpx() {
  for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
    const nodeModules = path.resolve(binDirectory, '..');
    if (existsSync(path.join(nodeModules, 'playwright', 'package.json'))) {
      return createRequire(path.join(nodeModules, '__fh_t9_oracle_loader.cjs'))('playwright');
    }
  }
  throw new Error('Playwright not found. Run with npx --yes --package=playwright node tools/farmacia_unified_intake_ses_apply_oracle_check.mjs');
}
const { chromium } = loadPlaywrightFromNpx();
function chromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const bundled = chromium.executablePath();
  if (existsSync(bundled)) return bundled;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!existsSync(cache)) return bundled;
  return readdirSync(cache).filter(x => x.startsWith('chromium_headless_shell-')).sort().reverse()
    .map(x => path.join(cache, x, 'chrome-headless-shell-linux64', 'chrome-headless-shell')).find(existsSync) || bundled;
}
function validationWorkbookBuffer() {
  const fixture = JSON.parse(readFileSync(path.join(ROOT, 'data/demo/farmacia/export_v2/validation_event_v2.json'), 'utf8'));
  fixture.event = { ...fixture.event, event_id: 'evt-t9-ses', source_event_id: 'src-t9-ses',
    patient_id: 'patient-t9-ses', identifier_system: 'urn:cip:synthetic', identifier_value: CIP,
    service_code: 'DERM', service_label: 'Dermatología', pathology_code: 'HS',
    pathology_label: 'Hidradenitis supurativa', requested_drug_name: 'Solicitado T9',
    requested_active_ingredient: 'Principio T9', requested_dose_text: '20 mg', requested_route: 'SC' };
  const rows = core.projectEventRows(fixture.event, fixture.rowPayloads);
  const workbook = XLSX.utils.book_new();
  const cells = rows.map(row => core.serializeRowToTsv(row).split('\t'));
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([cabeceraFarmacia(), ...cells]), '01_DERMA');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([cabeceraFarmacia()]), '03_DIGESTIVO');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}
function eordenRaw(code, label, title = 'PSORIASIS') {
  return [
    `SOLICITUD DERMATOLOGÍA → FARMACIA - ${title}`, SEP, `• CIP: ${CIP}`,
    '• Marca comercial solicitada: HYRIMOZ', '• Dosis solicitada: 40 MG',
    '• Vía solicitada: SC', '• Pauta: CADA 14 DIAS', '• Inducción solicitada: NO',
    '• Justificación clínica: Justificación sintética T9.', 'PROGRAMA SES',
    `• Código: ${code}`, `• Denominación: ${label}`
  ].join('\n');
}
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
]);
const server = createServer((request, response) => {
  const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'farmacia_index.html';
  const file = path.resolve(ROOT, relative);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { response.writeHead(403).end(); return; }
  try {
    if (!statSync(file).isFile()) throw new Error('not_file');
    response.writeHead(200, { 'content-type': mime.get(path.extname(file).toLowerCase()) || 'application/octet-stream', 'cache-control': 'no-store' });
    if (path.basename(file) === 'farmacia_validacion.html' && activeFault) {
      response.end(faultedValidationHtml(ROOT, activeFault));
    } else {
      createReadStream(file).pipe(response);
    }
  } catch { response.writeHead(404).end('Not found'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ headless: true, executablePath: chromiumExecutable() });
let passed = 0;

async function selectedPage(fault = null) {
  const context = await browser.newContext();
  const page = await context.newPage();
  page.__errors = [];
  page.on('pageerror', error => page.__errors.push(`pageerror:${error.message}`));
  page.on('console', message => { if (message.type() === 'error') page.__errors.push(`console:${message.text()}`); });
  await page.goto(new URL('farmacia_index.html', BASE).href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.FarmaciaDataImports && window.FarmaciaPatientFlowRuntime);
  await identificarFH(page, {
    name: 'farmacia-t9-ses-sintetico.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from(validationWorkbookBuffer())
  });
  await page.waitForTimeout(1200);
  await page.locator('#fhCipInput').fill(CIP);
  await page.locator('#fhSearchBtn').click();
  await page.locator('#fhQuickViewOverlay:not(.hidden)').waitFor();
  const link = page.locator('#fhQvActions').getByRole('link', { name: 'Validación', exact: true });
  activeFault = fault === 'missing-pathology' ? null : fault;
  try {
    await Promise.all([page.waitForLoadState('domcontentloaded'), link.click()]);
    await page.waitForSelector('#fhUnifiedIntake');
    // La pantalla engancha sus eventos en DOMContentLoaded: quitar un control antes la rompería por culpa de la prueba.
    await page.waitForFunction(() => location.pathname.endsWith('farmacia_validacion.html') && document.readyState === 'complete');
  } finally {
    activeFault = null;
  }
  if (fault === 'missing-pathology') {
    await page.locator('#fhDermaPatologia').evaluate(element => element.remove());
  }
  return { context, page };
}
async function preview(page, raw) {
  await page.locator('#fhUnifiedIntake').fill(raw);
  await page.locator('[data-fh-intake-preview]').click();
  await page.waitForFunction(() => document.querySelector('[data-fh-intake-preview-panel]')?.textContent?.trim().length > 0);
}
function sesRow(page) { return page.locator('[data-fh-concept="ses_program"]'); }
async function confirmSes(page) {
  const row = sesRow(page);
  assert.equal(await row.count(), 1, 'T9 semantic RED: ses_program decision row missing');
  const action = row.locator('[data-fh-concept-action="confirm"]');
  assert.equal(await action.count(), 1, 'ses_program confirm action missing');
  assert.equal(await action.isDisabled(), false, 'ses_program confirm unexpectedly disabled');
  await action.click();
}
async function valueOrNull(page, selector) {
  const loc = page.locator(selector);
  return await loc.count() ? await loc.inputValue() : null;
}
async function assertZeroMutation(page, expectedPathology = '') {
  assert.equal(await valueOrNull(page, '#fhDermaPatologia'), expectedPathology, 'visible pathology mutated on failed atomic preflight');
  const code = await valueOrNull(page, `#${SES_CODE_ID}`);
  const label = await valueOrNull(page, `#${SES_LABEL_ID}`);
  if (code !== null) assert.equal(code, '', 'SES code partially written');
  if (label !== null) assert.equal(label, '', 'SES label partially written');
}
async function runFault(fault, expectedPathology = '') {
  const { context, page } = await selectedPage(fault);
  try {
    if (await page.locator('#fhDermaPatologia').count()) await page.locator('#fhDermaPatologia').selectOption(expectedPathology);
    await preview(page, eordenRaw('SES_HS', 'HIDRADENITIS SUPURATIVA', 'HIDRADENITIS SUPURATIVA'));
    await confirmSes(page);
    await assertZeroMutation(page, expectedPathology);
    assert.deepEqual(page.__errors, [], `browser errors: ${page.__errors.join(' | ')}`);
  } finally { await context.close(); }
}
try {
  {
    const { context, page } = await selectedPage();
    await page.locator('#fhDermaPatologia').selectOption('');
    await preview(page, eordenRaw('SES_HS', 'HIDRADENITIS SUPURATIVA', 'HIDRADENITIS SUPURATIVA'));
    await confirmSes(page);
    assert.equal(await page.locator('#fhDermaPatologia').inputValue(), 'Hidradenitis supurativa');
    assert.equal(await page.locator(`#${SES_CODE_ID}`).inputValue(), 'SES_HS');
    assert.equal(await page.locator(`#${SES_LABEL_ID}`).inputValue(), 'HIDRADENITIS SUPURATIVA');
    assert.deepEqual(page.__errors, []);
    await context.close();
    console.log('OK 1 positive SES_HS write-set'); passed++;
  }
  await runFault('missing-label'); console.log('OK 2 missing label => zero mutation'); passed++;
  await runFault('missing-code'); console.log('OK 3 missing code => zero mutation'); passed++;
  await runFault('missing-pathology', null); console.log('OK 4 missing pathology => zero mutation'); passed++;
  await runFault('drift-option', 'Psoriasis'); console.log('OK 5 drifted exact option => zero mutation / no fuzzy fallback'); passed++;
  console.log(`T9 SES ATOMIC WRITE ORACLE PASS ${passed} scenario groups`);
} catch (error) {
  console.error(`T9 SES ATOMIC WRITE ORACLE FAIL after ${passed} passed scenario groups: ${error?.stack || error}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
