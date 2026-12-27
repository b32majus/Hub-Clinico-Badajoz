#!/usr/bin/env node
// tools/farmacia_reconcil_handoff_browser_check.mjs
// Issue #367 (N4 of train #364) — REAL browser navigation QA for the
// solicitud_id handoff Inicio (farmacia_index.html) → Validación
// (farmacia_validacion.html), with a CIP that has TWO distinct requests.
//
// Supported interaction only (no DOM manipulation, no readonly state changes):
//  1) serve the worktree over http;
//  2) load the synthetic Enfermería v6 handoff workbook (real file input);
//  3) load the synthetic Farmacia FH workbook (real file input), including a
//     pendiente act for request A and an anti-heuristic decoy validado with
//     NO solicitud_id;
//  4) click the supported "Abrir validación" action of request A
//     (SOL-DER-000901) and verify on farmacia_validacion.html that the EXACT
//     request is resolved (origin excel_enfermeria, resolved solicitud_id)
//     and exported via the clipboard TSV (last column = solicitud_id);
//  5) negative case: navigate back, click the OTHER request of the same CIP
//     (SOL-DER-000902) and verify IT resolves its OWN id — never the first;
//  6) manual-origin control: farmacia_validacion.html without context
//     resolves no patient and the exported TSV carries an empty solicitud_id;
//  7) console.error = 0, pageerror = 0.
// All data synthetic — no real patients, no real CIPs, no credentials.

import { libro11 } from './farmacia_enfermeria_11_fixture.mjs';
import { abrirFH } from './lib/entrada_fh.mjs';
import fs from 'fs';
import path from 'path';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadPlaywrightFromNpx() {
  const roots = [];
  for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
    roots.push(path.resolve(binDirectory, '..'));
    roots.push(path.join(path.resolve(binDirectory, '..'), 'lib', 'node_modules'));
  }
  for (const nodeModules of roots) {
    if (existsSync(path.join(nodeModules, 'playwright', 'package.json'))) {
      return createRequire(path.join(nodeModules, '__fh_reconcil_handoff_loader.cjs'))('playwright');
    }
  }
  throw new Error('Playwright not found. Run with: npx --yes --package=playwright node tools/farmacia_reconcil_handoff_browser_check.mjs');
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
    .sort().reverse()
    .map(entry => path.join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  return candidates.find(existsSync) || bundled;
}

const FIX_NURSING = path.join(ROOT, 'tools', 'fixtures', 'farmacia_reconcil_handoff_enfermeria_v6_sintetico_v1.xlsx');
const FIX_FH = path.join(ROOT, 'templates', 'PROMueve_FH_Continuidad_DEMO.xlsx');
const XLSX = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const book = XLSX.read(fs.readFileSync(FIX_FH),{type:'buffer'});
if (!existsSync(FIX_NURSING) || !existsSync(FIX_FH)) {
  console.error('FATAL: faltan fixtures sintéticos N4; ejecutar antes tools/farmacia_reconcil_fixtures_generate.mjs');
  process.exit(1);
}

const SHARED_CIP = 'CIP-RECON-HANDOFF';
const REQUEST_A = 'SOL-REU-000901';
const REQUEST_B = 'SOL-REU-000902';

const mime = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'], ['.xlsx', 'application/octet-stream']
]);
const server = createServer((request, response) => {
  const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'farmacia_index.html';
  const file = path.resolve(ROOT, relative);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
  try {
    if (!statSync(file).isFile()) throw new Error('not_file');
    response.writeHead(200, { 'content-type': mime.get(path.extname(file).toLowerCase()) || 'application/octet-stream', 'cache-control': 'no-store' });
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

const consoleErrors = [];
const pageErrors = [];

let passed = 0;
let failed = 0;
function assert(condition, label) {
  if (condition) { passed++; console.log('  \u2713 ' + label); }
  else { failed++; console.log('  \u2717 ' + label); }
}

async function readClipboard(page) {
  return page.evaluate(() => navigator.clipboard.readText());
}

// Exports the FH validation row through the supported button and returns the
// full clipboard TSV. Estado is chosen through the supported result select.
async function exportValidationRow(page, estadoValue) {
  await page.selectOption('#fhTipoValidacion','inicio_nuevo');
  await page.selectOption('#fhValEstado', estadoValue);
  if (estadoValue === 'pending') await page.fill('#fhValPendingReason','Pendiente de informe sintético');
  if (!await page.isVisible('[data-fh-continuidad]')) throw new Error(JSON.stringify([pageErrors,consoleErrors,await page.evaluate(()=>[window.FarmaciaDataImports?.getBridgeReadModel()?.events?.length, !!sessionStorage.getItem('HubClinico_LibroFarmacia')])]));
  await page.click('[data-fh-continuidad]',{timeout:5000});
  await page.waitForFunction(()=>!/sin confirmar/.test(document.querySelector('#fhContinuidadEstado').textContent),null,{timeout:4000});
  const msg = await page.textContent('#fhContinuidadEstado');
  if (!msg.includes('Copia lista')) throw new Error(msg);
  const tsv=await readClipboard(page);
  assert(tsv.split('\t').length===168,'168 columnas en el portapapeles');
  return tsv;
}

async function sidTsvColumn(page, tsv) {
  const index = await page.evaluate(() => window.FarmaciaExportV2Core.ROW_COLUMNS.indexOf('request_id'));
  assert(index>=0,'request_id tiene columna propia');
  return JSON.parse(tsv.split('\t')[index] || 'null') || '';
}

async function openRequestAndVerify(page, requestLabel, expectedSid) {
  // Supported navigation: click the "Abrir validación" link of THIS request card.
  const card = page.locator(`[data-enf-cip="${SHARED_CIP}"][data-pendientes-solicitud="${expectedSid}"]`);
  assert(await card.count() === 1, `${requestLabel}: tarjeta visible en Pendientes`);
  const link = card.locator('[data-enf-action="validar"]');
  assert(await link.count() === 1, `${requestLabel}: ofrece la acción soportada Abrir validación`);
  const href = await link.getAttribute('href');
  assert(href.includes('solicitud_id=' + encodeURIComponent(expectedSid)), `${requestLabel}: el href soportado transporta SU solicitud_id (${href})`);

  await Promise.all([
    page.waitForURL('**/farmacia_validacion.html*', { timeout: 15000 }),
    link.click()
  ]);
  const url = page.url();
  assert(url.includes('farmacia_validacion.html') && url.includes('solicitud_id=' + encodeURIComponent(expectedSid)),
    `${requestLabel}: navegación real a farmacia_validacion.html con la identidad en la URL`);

  // The destination page resolves THIS request through the persisted dataset.
  await page.waitForFunction((sid) => {
    const F = window.FarmaciaDemo;
    if (!F || !F.getQueryContext) return false;
    const ctx = F.getQueryContext();
    return ctx.patient && ctx.patient.solicitud_id === sid;
  }, expectedSid, { timeout: 15000 });
  const resolved = await page.evaluate(() => {
    const ctx = window.FarmaciaDemo.getQueryContext();
    return { sid: ctx.patient.solicitud_id, cip: ctx.patient.cip, estado: ctx.patient.estado };
  });
  assert(resolved.sid === expectedSid, `${requestLabel}: página destino resuelve SU solicitud_id (${resolved.sid})`);
  assert(resolved.cip === SHARED_CIP, `${requestLabel}: el registro resuelto pertenece al CIP compartido`);
  const origin = await page.inputValue('#fhOrigenEntrada');
  assert(origin === 'excel_enfermeria', `${requestLabel}: origen reconocido excel_enfermeria (recibido ${origin})`);

  // Exported FH row via supported button: last TSV column carries the request identity.
  const tsv = await exportValidationRow(page, 'pending');
  const sidColumn = await sidTsvColumn(page, tsv);
  assert(sidColumn === expectedSid, `${requestLabel}: TSV exportado transporta la identidad exacta (solicitud_id=${sidColumn})`);
  XLSX.utils.sheet_add_aoa(book.Sheets['02_REUMA'],[tsv.split('\t')],{origin:-1});
  await abrirFH(page, BASE+'farmacia_index.html');
  await page.setInputFiles('#inputExcelFarmacia',{name:'FH.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(XLSX.write(book,{type:'array',bookType:'xlsx'}))});
  await page.waitForFunction(sid=>window.FarmaciaDataImports?.getBridgeReadModel()?.events.some(e=>e.rows[0].canonical_row.request_id===sid),expectedSid);
  return { url, resolved, tsvColumn: sidColumn };
}

try {
  console.log('\n=== N4 handoff: Inicio (carga) → Pendientes → Validación (navegación soportada real) ===');
  const context = await browser.newContext();
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await context.newPage();
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(11000);
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => pageErrors.push(error.message));

  // 1) Supported import of both synthetic workbooks on farmacia_index.html.
  await abrirFH(page, BASE + 'farmacia_index.html', { waitUntil: 'load' });
  await page.setInputFiles('#inputExcelEnfermeria', FIX_NURSING);
  await page.waitForFunction(()=>window.FarmaciaDemo?.getEnfermeriaVisiblePatients().length>0 && !document.querySelector('#inputExcelEnfermeria').files.length);
  await page.setInputFiles('#inputExcelFarmacia', FIX_FH);
  await page.waitForFunction(()=>window.FarmaciaDataImports?.getBridgeReadModel()?.events.length===23);
  assert(true, 'Carga soportada de los dos Excel sintéticos en farmacia_index.html');

  /* #550 (06-10): el tablero de enfermería salió de Inicio; las tarjetas viven en Pendientes. */
  await abrirFH(page, BASE + 'farmacia_actividad_servicio.html', { waitUntil: 'load' });
  await page.waitForFunction((cip) => {
    return document.querySelectorAll(`[data-enf-cip="${cip}"][data-pendientes-solicitud]`).length >= 2;
  }, SHARED_CIP, { timeout: 15000 });

  // Same CIP with two distinct requests: two independent cards, both openable.
  const sharedCards = page.locator(`[data-enf-cip="${SHARED_CIP}"][data-pendientes-solicitud]`);
  assert(await sharedCards.count() === 2, 'Misma CIP con dos solicitudes → dos tarjetas independientes');
  const cardA = page.locator(`[data-enf-cip="${SHARED_CIP}"][data-pendientes-solicitud="${REQUEST_A}"]`);
  const cardB = page.locator(`[data-enf-cip="${SHARED_CIP}"][data-pendientes-solicitud="${REQUEST_B}"]`);
  assert((await cardA.textContent()).includes('Abrir validación') && (await cardB.textContent()).includes('Abrir validación'),
    'Ambas solicitudes del mismo CIP ofrecen Abrir validación');

  // 2) Open request A of the shared CIP → resolves ITS OWN id.
  await openRequestAndVerify(page, 'Solicitud A (' + REQUEST_A + ')', REQUEST_A);

  // 3) Negative case: navigate back to Pendientes, open the OTHER request → its own id.
  await abrirFH(page, BASE + 'farmacia_actividad_servicio.html', { waitUntil: 'load' });
  await page.waitForFunction(({ cip, sid }) => {
    return !!document.querySelector(`[data-enf-cip="${cip}"][data-pendientes-solicitud="${sid}"]`);
  }, { cip: SHARED_CIP, sid: REQUEST_B }, { timeout: 15000 });
  const counts=await page.evaluate(()=>window.FarmaciaDemo.getEnfermeriaVisiblePatients().map(p=>[p.solicitud_id,p.reconciliacion_fh?.actos_validacion]));
  assert(new Map(counts).get(REQUEST_A)===1 && new Map(counts).get(REQUEST_B)===0,'Solo se concilia la solicitud A del mismo CIP');
  await openRequestAndVerify(page, 'Solicitud B (' + REQUEST_B + ')', REQUEST_B);

  // 4) Manual-origin control: validación without supported context resolves
  //    NO patient and the exported FH row carries an EMPTY solicitud_id.
  // Desde #714 el paciente abierto se recuerda en sessionStorage: el control parte sin él.
  await abrirFH(page, BASE+'farmacia_index.html');
  await page.click('#btnQuitarLibroFarmacia');
  await page.setInputFiles('#inputExcelFarmacia', FIX_FH);
  await page.waitForFunction(()=>window.FarmaciaDataImports?.getBridgeReadModel()?.events.length===23);
  await abrirFH(page, BASE + 'farmacia_validacion.html', { waitUntil: 'load' });
  const manualOrigin = await page.inputValue('#fhOrigenEntrada');
  assert(manualOrigin === 'manual_farmacia', 'Origen manual reconocido sin contexto (control)');
  const manualPatient = await page.evaluate(() => (window.FarmaciaDemo.getQueryContext().patient === null));
  assert(manualPatient, 'Sin contexto no resuelve ningún paciente (la ausencia no se sustituye por heurística)');
  // Supported manual interaction: servicio + patología + CIP sintético, resultado pendiente.
  await page.selectOption('#fhServicioManual', 'derma');
  await page.selectOption('#fhPatologiaManual', 'Psoriasis');
  await page.fill('#fhManualCip', 'CIP-SYN-HANDOFF-MANUAL');
  const manualTsv = await exportValidationRow(page, 'pending');
  const manualSidColumn = await sidTsvColumn(page, manualTsv);
  assert(manualSidColumn === '', 'Origen manual de Farmacia exporta solicitud_id VACÍO (columna solicitud_id sin identidad)');

// Caso de prueba de las tres hojas con fórmulas de la plantilla v11.1.


  const p11=await context.newPage();
  p11.setDefaultTimeout(7500);
  p11.on('pageerror',err=>pageErrors.push(err.message));
  p11.on('dialog',dlg=>dlg.accept());
  await abrirFH(p11, BASE+'farmacia_index.html');
  await p11.setInputFiles('#inputExcelEnfermeria',{name:'v11.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(XLSX.write(libro11(XLSX),{type:'array',bookType:'xlsx'}))});
  await p11.waitForFunction(()=>window.FarmaciaDataImports?.getState('enfermeria')?.format==='enfermeria_v11_1');
  await abrirFH(p11, BASE+'farmacia_actividad_servicio.html');
  const registro=p11.locator('[data-pendientes-solicitud="SOL-DER-000001"]');
  await registro.waitFor();
  assert(await p11.locator('[data-pendientes-solicitud^="SOL-"]').count()===3,'v11.1 tres solicitudes en Pendientes');
  const bloqueado=p11.locator('[data-pendientes-solicitud="SOL-REU-000001"]');
  await bloqueado.locator('button[data-pendientes-toggle]').click();
  assert((await bloqueado.innerText()).includes('Bloqueo vacunal') && !(await bloqueado.locator('[data-enf-action="validar"]').count()),'Consulta de bloqueo sin cierre');
  await registro.locator('[data-enf-action="validar"]').click();
  await p11.locator('#fhOrigenEnf11 summary').click();
  const origen=await p11.locator('#fhOrigenEnf11').innerText();
  assert(origen.includes('PROFILAXIS REALIZADA') && origen.includes('SOL-DER-000001'), 'v11.1 resultado literal y solicitud');
  assert(await p11.inputValue('#fhDermaFecha')==='' && await p11.inputValue('#fhAnaliticaSerologiasVhb')==='', 'Fecha médica y valoración de Farmacia sin inventar');
  await p11.fill('#fhDermaFecha','2025-12-01');
  // Aceptar una vía desde PreSalud y después seleccionar una presentación
  // que propone literalmente la misma vía. Debe cambiar la procedencia.
  await p11.route('https://cima.aemps.es/**',route=>route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{}'}));
  await p11.fill('#fhUnifiedIntake',';ADALIMUMAB (HYRIMOZ);SC;40 MG;CADA 14 DIAS;');
  await p11.click('[data-fh-intake-preview]');
  const viaPropuesta=p11.locator('[data-fh-concept="requested_route"] [data-fh-concept-action="confirm"]:enabled');
  await p11.getByText('Confirmo que estos datos PreSalud corresponden al paciente seleccionado.',{exact:true}).first().click();
  await viaPropuesta.click();
  const origenVia=()=>p11.evaluate(()=>window.FarmaciaValidacion.buildValidationV2Input({}).clinicalObservations
      ?.some(o=>o.code==='procedencia_solicitud_revisada' && JSON.parse(o.value).via?.includes('presalud')));
  assert(await p11.inputValue('#fhDermaVia')==='SC' && await origenVia(),'Vía aceptada desde PreSalud con procedencia');
  await p11.fill('#fhDermaFarmaco','secu');
  await p11.locator('#autocompleteDropdown .autocomplete-item').first().click();
  assert(await p11.inputValue('#fhDermaVia')==='SC' && !await origenVia(),'La vía de CIMA no hereda la procedencia de PreSalud');
  const salida11=await exportValidationRow(p11,'pending');
  assert(salida11.includes('2025-12-01') && salida11.includes('SOL-DER-000001'),'Fecha médica e identidad en fila FH');
  // R28 · Primero se recupera el acto pendiente. La sustitución posterior
  // solo cambia el CIP en el libro de Enfermería, conservando el ID.
  const subir = async (control, datos) => {
    await abrirFH(p11, BASE+'farmacia_index.html');
    await p11.setInputFiles(control, {
      name:'sintetico.xlsx',
      mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer:Buffer.from(XLSX.write(datos,{type:'array',bookType:'xlsx'}))
    });
    await p11.waitForFunction(id => !document.querySelector(id).files.length,control);
    await abrirFH(p11, BASE+'farmacia_actividad_servicio.html');
    await registro.waitFor();
  };
  const vinculo=registro.locator('[data-enf-action="validar"]');
  XLSX.utils.sheet_add_aoa(book.Sheets['01_DERMA'],[salida11.split('\t')],{origin:-1});
  await subir('#inputExcelFarmacia', book);
  assert((await registro.innerText()).includes('Pendiente de informe sintético'),'Un pendiente FH conserva el motivo al importar');
  await vinculo.click();
  // El campo se hace visible antes de que termine de cargar la solicitud.
  await p11.waitForFunction(()=>document.querySelector('#fhOrigenEnfResumen')?.textContent.includes('Pendiente de informe sintético')
      && document.querySelector('#fhDermaFecha')?.value==='2025-12-01');
  assert(await p11.inputValue('#fhDermaFecha')==='2025-12-01','Recupera fecha médica sin usar la de Enfermería');
  await p11.click('#btnValidateRequestedSame');
  const resuelta=await exportValidationRow(p11,'validated');
  XLSX.utils.sheet_add_aoa(book.Sheets['01_DERMA'],[resuelta.split('\t')],{origin:-1});
  await subir('#inputExcelFarmacia',book);
  assert(/Listo para citar/i.test(await registro.innerText()) && await vinculo.count()===0,'El acto terminal compatible resuelve el pendiente');
  for(const [celda,valor] of [['A6','DEMO-CIP-ENF99'],['B6','Psoriasis'],['C6','Ustekinumab']]){
    const copia=libro11(XLSX);
    copia.Sheets['DERMATOLOGÍA'][celda].v=valor;
    await subir('#inputExcelEnfermeria',copia);
    const texto=await registro.innerText();
    assert(/conflicto|correspondencia/i.test(texto) && !/Listo para citar|Validación denegada/i.test(texto) && await vinculo.count()===0,'Aísla cambio de '+celda+' con ID repetido');
  }
  await p11.close();

  await context.close();
} finally {
  await browser.close();
  server.close();
}

console.log(`\nTotal: ${passed} passed, ${failed} failed`);
console.log(`CONSOLE_ERRORS=${consoleErrors.length}`);
console.log(`PAGE_ERRORS=${pageErrors.length}`);
if (consoleErrors.length) console.log(consoleErrors.join('\n'));
if (pageErrors.length) console.log(pageErrors.join('\n'));
process.exitCode = (failed || consoleErrors.length || pageErrors.length) ? 1 : 0;
