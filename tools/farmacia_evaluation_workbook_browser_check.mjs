#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createReadStream, existsSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// Sin FH_WORKBOOK_BASE_URL el check sirve el propio worktree en un puerto libre (antes exigía un servidor en 4174).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = new Map([['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'], ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'], ['.svg', 'image/svg+xml'], ['.woff2', 'font/woff2'], ['.xlsx', 'application/octet-stream']]);
let ownServer = null;
async function resolveBaseUrl() {
  if (process.env.FH_WORKBOOK_BASE_URL) return process.env.FH_WORKBOOK_BASE_URL;
  ownServer = createServer((request, response) => {
    const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'farmacia_index.html';
    const file = path.resolve(ROOT, relative);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
    try {
      if (!statSync(file).isFile()) throw new Error('not_file');
      response.writeHead(200, { 'content-type': MIME.get(path.extname(file).toLowerCase()) || 'application/octet-stream', 'cache-control': 'no-store' });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404).end('Not found');
    }
  });
  await new Promise((resolve) => ownServer.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${ownServer.address().port}/`;
}
const BASE_URL = await resolveBaseUrl();

function loadPlaywrightFromNpx() {
  for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
    const nodeModules = path.resolve(binDirectory, '..');
    if (!existsSync(path.join(nodeModules, 'playwright', 'package.json'))) continue;
    return createRequire(path.join(nodeModules, '__fh_workbook_loader.cjs'))('playwright');
  }
  throw new Error('Playwright not found. Run with npx --yes --package=playwright.');
}

const { chromium } = loadPlaywrightFromNpx();

function availableChromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const bundled = chromium.executablePath();
  if (existsSync(bundled)) return bundled;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!existsSync(cache)) return bundled;
  const candidates = readdirSync(cache)
    .filter((entry) => entry.startsWith('chromium_headless_shell-'))
    .sort().reverse()
    .map((entry) => path.join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  return candidates.find(existsSync) || bundled;
}

const browser = await chromium.launch({ headless: true, executablePath: availableChromiumExecutable() });
const context = await browser.newContext({ acceptDownloads: true });
const page = await context.newPage();
const consoleErrors = [];
const pageErrors = [];
page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
page.on('pageerror', (error) => pageErrors.push(error.message));

try {
  await page.goto(new URL('farmacia_index.html', BASE_URL).href, { waitUntil: 'domcontentloaded' });
  assert.equal(await page.evaluate(() => typeof window.FarmaciaEvaluationLedger), 'undefined', 'normal Inicio does not load the ledger');
  assert.equal(await page.evaluate(() => typeof window.FarmaciaEvaluationWorkbook), 'undefined', 'normal Inicio does not load the workbook module');
  assert.equal(await page.locator('#fhEvaluationWorkbookDownload').count(), 0, 'normal Inicio has no workbook UI');
  // #956 (25-11): la librería de Excel ya no se carga al entrar; se pide al usarla.
  assert.equal(await page.evaluate(() => Boolean(window.XLSX)), false, 'SheetJS is not loaded on entry');
  await page.evaluate(() => window.NexusExcel.cargar());

  await page.addScriptTag({ url: new URL('scripts/farmacia_evaluation_ledger.js', BASE_URL).href });
  await page.addScriptTag({ url: new URL('scripts/farmacia_evaluation_workbook.js', BASE_URL).href });
  await page.waitForFunction(() => window.FarmaciaEvaluationLedger && window.FarmaciaEvaluationWorkbook && window.XLSX);
  assert.equal(await page.locator('#fhEvaluationWorkbookDownload').count(), 0, 'explicit technical module load does not create normal UI without a ledger panel');
  await page.evaluate(() => {
    const ledger = window.FarmaciaEvaluationLedger;
    ledger.clearAll();
    const common = {
      synthetic_acknowledged: true,
      patient_id: ledger.patientIdForCip('CIP-LIBRO-001'),
      synthetic_cip: 'CIP-LIBRO-001',
      service_code: 'DERMA',
      service_label: 'Dermatología',
      pathology_code: 'HS',
      pathology_label: 'Hidradenitis supurativa',
      app_context: 'QA navegador libro ficticio',
    };
    ledger.saveEvent({
      ...common,
      event_type: 'pharmacy_validation',
      source_event_id: 'pharmacy_validation:SYN-PAT-QA:2026-08-01',
      occurred_on: '2026-08-01',
      record_status: 'completado',
      line_ids: ['LINE-QA-1'],
      payload: {
        form_state: [
          { key_kind: 'id', key: 'fhManualCip', label: 'CIP', tag: 'INPUT', type: 'text', value: 'CIP-LIBRO-001', visible: true, disabled: false },
          { key_kind: 'id', key: 'fhValidadoJustificacion', label: 'Observaciones de Farmacia Hospitalaria', tag: 'TEXTAREA', type: 'textarea', value: '=QA()', visible: true, disabled: false },
          { key_kind: 'id', key: 'fhHSBioAda', label: 'Adalimumab', tag: 'INPUT', type: 'checkbox', value: 'on', checked: false, visible: true, disabled: false },
        ],
        domain: { validation_export_data: { lineaActual: { line_id: 'LINE-QA-1', farmaco_nombre: 'Fármaco ficticio A', dosis_texto: '100 mg', via: 'SC' } } },
      },
    });
    ledger.saveEvent({
      ...common,
      event_type: 'pharmacy_first_visit',
      source_event_id: 'pharmacy_first_visit:SYN-PAT-QA:2026-08-02',
      occurred_on: '2026-08-02',
      record_status: 'recorded',
      line_ids: ['LINE-QA-1'],
      payload: {
        form_state: [
          { key_kind: 'id', key: 'fhPvCip', label: 'CIP', tag: 'INPUT', type: 'text', value: 'CIP-LIBRO-001', visible: true, disabled: false },
          { key_kind: 'id', key: 'fhPvEvaDolor', label: 'EVA dolor', tag: 'INPUT', type: 'range', value: '0', visible: true, disabled: false },
        ],
        domain: { primary_treatment: { line_id: 'LINE-QA-1', farmaco_nombre: 'Fármaco ficticio A', dosis_texto: '100 mg', via: 'SC' } },
      },
    });
    ledger.saveEvent({
      ...common,
      event_type: 'pharmacy_follow_up',
      source_event_id: 'pharmacy_follow_up:SYN-PAT-QA:VISIT-QA-3',
      occurred_on: '2026-08-03',
      visit_id: 'VISIT-QA-3',
      record_status: 'recorded',
      line_ids: ['LINE-QA-1', 'LINE-QA-2'],
      payload: {
        form_state: [
          { key_kind: 'id', key: 'fhSegCip', label: 'CIP', tag: 'INPUT', type: 'text', value: 'CIP-LIBRO-001', visible: true, disabled: false },
          { key_kind: 'id', key: 'fhSegDispensado', label: 'Dispensado en esta visita', tag: 'SELECT', type: 'select-one', value: 'no', visible: true, disabled: false },
        ],
        domain: {
          current_visit: { visit_id: 'VISIT-QA-3' },
          selected_line: { line_id: 'LINE-QA-1', farmaco_nombre: 'Fármaco ficticio A' },
          canonical_lines: [
            { line_id: 'LINE-QA-1', farmaco_nombre: 'Fármaco ficticio A', estado_linea: 'activa' },
            { line_id: 'LINE-QA-2', farmaco_nombre: 'Fármaco ficticio B', estado_linea: 'activa' },
          ],
          adverse_event: { ea_id: 'EA-QA-1', presente: true, descripcion: 'EA ficticio', sospechosos: [{ suspect_id: 'SUS-QA-1', line_id: 'LINE-QA-1' }] },
        },
      },
    });
  });

  const inspection = await page.evaluate(() => {
    const ledger = window.FarmaciaEvaluationLedger.load();
    const built = window.FarmaciaEvaluationWorkbook.buildWorkbook(ledger.events, ledger);
    const read = (name) => window.XLSX.utils.sheet_to_json(built.workbook.Sheets[name], { defval: '' });
    return {
      names: built.workbook.SheetNames,
      patients: read('PACIENTES'),
      events: read('EVENTOS'),
      validation: read('VALIDACION'),
      firstVisit: read('PRIMERA_VISITA'),
      followUp: read('SEGUIMIENTO'),
      fields: read('CAMPOS_FORMULARIO'),
      dictionary: read('DICCIONARIO_CAMPOS'),
      lines: read('LINEAS_TRATAMIENTO'),
      adverse: read('EFECTOS_ADVERSOS'),
      payload: read('PAYLOAD_JSON'),
    };
  });

  assert.deepEqual(inspection.names, [
    'METADATOS', 'PACIENTES', 'EVENTOS', 'VALIDACION', 'PRIMERA_VISITA', 'SEGUIMIENTO',
    'CAMPOS_FORMULARIO', 'DICCIONARIO_CAMPOS', 'LINEAS_TRATAMIENTO', 'EFECTOS_ADVERSOS', 'PAYLOAD_JSON'
  ]);
  assert.equal(inspection.patients.length, 1);
  assert.equal(inspection.patients[0].numero_actos, 3);
  assert.equal(inspection.events.length, 3);
  assert.equal(inspection.validation.length, 1);
  assert.equal(inspection.firstVisit.length, 1);
  assert.equal(inspection.followUp.length, 1);
  assert.equal(inspection.validation[0].fhValidadoJustificacion, "'=QA()", 'formula-like value is neutralized');
  assert.equal(String(inspection.firstVisit[0].fhPvEvaDolor), '0', 'zero is preserved');
  assert.ok(inspection.fields.some((row) => row.key === 'fhHSBioAda' && row.checked === false));
  assert.ok(inspection.dictionary.some((row) => row.key === 'fhValidadoJustificacion' && row.label === 'Observaciones de Farmacia Hospitalaria'));
  assert.ok(inspection.lines.length >= 5);
  assert.equal(inspection.adverse.length, 1);
  assert.match(inspection.adverse[0].sospechosos_json, /SUS-QA-1/);
  assert.equal(inspection.payload.length, 3);
  assert.match(inspection.payload[0].event_json, /CIP-LIBRO-001/);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(() => window.FarmaciaEvaluationWorkbook.download()),
  ]);
  const suggested = download.suggestedFilename();
  assert.match(suggested, /^PROMueve_FH_evaluacion_ficticia_\d{4}-\d{2}-\d{2}\.xlsx$/);
  const target = path.join('/tmp/opencode', suggested);
  await download.saveAs(target);
  assert.ok(statSync(target).size > 10000, 'downloaded workbook has non-trivial size');

  assert.deepEqual(consoleErrors, [], `console errors: ${consoleErrors.join(' | ')}`);
  assert.deepEqual(pageErrors, [], `page errors: ${pageErrors.join(' | ')}`);
  console.log('farmacia_evaluation_workbook_browser_check: PASSED');
  console.log('no normal UI/runtime workbook; explicit modules; 3 acts; 11 sheets; complete payload; real XLSX download; console/pageerror 0.');
} finally {
  if (ownServer) ownServer.close();
  await browser.close();
}
