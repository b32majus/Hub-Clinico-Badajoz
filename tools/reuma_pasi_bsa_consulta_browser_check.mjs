#!/usr/bin/env node
// REU-24B · Relectura en consulta histórica de primera visita APs: PASI y BSA.
// Recorrido soportado: reuma_index.html -> libro sintético R17 temporal -> consulta
// de un acto cerrado de primera visita APs y de un seguimiento APs.
// Comprueba cero válido, otro valor positivo, ausencia vacía y seguimiento preservado.
// Solo datos sintéticos; el libro se genera en un temporal desde el contrato vigente.
import { createReadStream, existsSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const R17 = require(path.join(ROOT, 'modules', 'reumaR17.js'));

function loadPlaywright() {
  const tryNodeModules = (nodeModules) => {
    const pkg = path.join(nodeModules, 'playwright', 'package.json');
    return existsSync(pkg) ? createRequire(path.join(nodeModules, '__reuma_24b_loader.cjs'))('playwright') : null;
  };
  for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
    if (!binDirectory) continue;
    const prefix = path.resolve(binDirectory, '..');
    for (const nodeModules of [prefix, path.join(prefix, 'lib', 'node_modules')]) {
      const found = tryNodeModules(nodeModules);
      if (found) return found;
    }
  }
  const npxCache = path.join(process.env.HOME || '', '.npm', '_npx');
  if (existsSync(npxCache)) {
    for (const entry of readdirSync(npxCache).sort().reverse()) {
      const found = tryNodeModules(path.join(npxCache, entry, 'node_modules'));
      if (found) return found;
    }
  }
  const local = tryNodeModules(path.join(ROOT, 'node_modules'));
  if (local) return local;
  throw new Error('Playwright not found. Run with a PATH exposing a playwright node_modules.');
}
const { chromium } = loadPlaywright();
function chromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const bundled = chromium.executablePath();
  if (existsSync(bundled)) return bundled;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!existsSync(cache)) return bundled;
  const candidates = readdirSync(cache).filter((e) => e.startsWith('chromium_headless_shell-')).sort().reverse()
    .map((e) => path.join(cache, e, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  return candidates.find(existsSync) || bundled;
}

const mime = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'], ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'], ['.xlsx', 'application/octet-stream'],
]);

const CIP_CERO = 'SYN-24B-001';
const CIP_POS = 'SYN-24B-002';
const CIP_AUS = 'SYN-24B-003';
const PROF = 'Sintetica Profesional Uno';

const tempDir = mkdtempSync(path.join(os.tmpdir(), 'reuma-pasi-bsa-consulta-'));
const workbookPath = path.join(tempDir, 'reuma_pasi_bsa_consulta_sintetico.xlsx');
{
  const wb = R17.crearLibro(XLSX);
  const cabeceras = R17.cabeceras.APS;
  const fila = (datos) => {
    const base = {
      ID_Paciente: '', Nombre_Paciente: 'Sintetico Pasi Bsa', Sexo: 'Mujer',
      Profesional: PROF, Diagnostico_Primario: 'aps', Medicacion_Lineas: '0', ...datos,
    };
    return cabeceras.map((campo) => base[campo] ?? '');
  };
  const filas = [
    // Cero válido + ausencia en primera visita APs; seguimiento APs con valores y descripción/LEI.
    fila({ ID_Paciente: CIP_CERO, Acto_ID: 'APS-CERO-01', Tipo_Visita: 'Primera Visita',
      Fecha_Visita: '2026-01-10', PASI_Score: '0', BSA_Percentage: '',
      Psoriasis_Descripcion: '', LEI_Score: '' }),
    fila({ ID_Paciente: CIP_CERO, Acto_ID: 'APS-CERO-02', Acto_Anterior_ID: 'APS-CERO-01',
      Tipo_Visita: 'Seguimiento', Fecha_Visita: '2026-02-10', PASI_Score: '4.5', BSA_Percentage: '8',
      Psoriasis_Descripcion: 'Control sintético de psoriasis', LEI_Score: '2' }),
    // Otro valor positivo en primera visita APs.
    fila({ ID_Paciente: CIP_POS, Acto_ID: 'APS-POS-01', Tipo_Visita: 'Primera Visita',
      Fecha_Visita: '2026-01-10', PASI_Score: '12.5', BSA_Percentage: '15',
      Psoriasis_Descripcion: '', LEI_Score: '' }),
    fila({ ID_Paciente: CIP_POS, Acto_ID: 'APS-POS-02', Acto_Anterior_ID: 'APS-POS-01',
      Tipo_Visita: 'Seguimiento', Fecha_Visita: '2026-02-10', PASI_Score: '', BSA_Percentage: '',
      Psoriasis_Descripcion: '', LEI_Score: '' }),
    // Ausencia en primera visita APs: sigue vacía, nunca cero.
    fila({ ID_Paciente: CIP_AUS, Acto_ID: 'APS-AUS-01', Tipo_Visita: 'Primera Visita',
      Fecha_Visita: '2026-01-10', PASI_Score: '', BSA_Percentage: '',
      Psoriasis_Descripcion: '', LEI_Score: '' }),
    fila({ ID_Paciente: CIP_AUS, Acto_ID: 'APS-AUS-02', Acto_Anterior_ID: 'APS-AUS-01',
      Tipo_Visita: 'Seguimiento', Fecha_Visita: '2026-02-10', PASI_Score: '', BSA_Percentage: '',
      Psoriasis_Descripcion: '', LEI_Score: '' }),
  ];
  XLSX.utils.sheet_add_aoa(wb.Sheets.APS, filas, { origin: 1 });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
    { Nombre_Completo: PROF, Cargo: 'Reumatologia' },
  ]), 'Profesionales');
  writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

const server = createServer((request, response) => {
  const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '');
  const file = path.resolve(ROOT, relative || 'reuma_index.html');
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
  try {
    if (!existsSync(file) || !statSync(file).isFile()) throw new Error('not_file');
    response.writeHead(200, {
      'content-type': mime.get(path.extname(file).toLowerCase()) || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end('Not found');
  }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const baseUrl = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const results = [];
function check(name, pass, detail) {
  results.push({ name, pass: !!pass });
  console.log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : ` -> ${detail || ''}`}`);
}

async function abrirConsulta(cip, destino, historico) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errores = [];
  page.on('console', (m) => { if (m.type() === 'error' && m.text().indexOf('Failed to load resource') === -1) errores.push(m.text()); });
  page.on('pageerror', (e) => errores.push(String(e)));
  await page.goto(baseUrl + 'reuma_index.html', { waitUntil: 'load' });
  await page.setInputFiles('#gateExcelInput', workbookPath);
  await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
  const prof = await page.evaluate(() => {
    const s = document.getElementById('gateProfessionalSelect');
    return s ? (Array.from(s.options).map((o) => o.value).find(Boolean) || '') : '';
  });
  await page.selectOption('#gateProfessionalSelect', prof);
  await page.click('#gateConfirmBtn');
  await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });

  await page.locator('#patientId').fill(cip);
  await page.locator('.nx-sugerencias__opcion[data-id="' + cip + '"]:visible').click({ timeout: 8000 });
  await page.locator('#quickViewUltimaLink').waitFor({ timeout: 10000 });

  if (historico) {
    const revisar = page.locator('#quickViewHistoricoR17');
    await revisar.waitFor({ timeout: 8000 });
    await revisar.click();
    const opcion = page.locator('dialog.nx-dialogo button').filter({ hasText: 'Primera Visita' }).first();
    await opcion.waitFor({ timeout: 8000 });
    await Promise.all([page.waitForURL(/primera_visita\.html\?consulta=/, { timeout: 10000 }), opcion.click()]);
  } else {
    await Promise.all([page.waitForURL(new RegExp(destino + '\\.html\\?consulta='), { timeout: 10000 }),
      page.locator('#quickViewUltimaLink').click()]);
  }
  await page.locator('.reu-consulta-lista #idPaciente').waitFor({ timeout: 10000 });
  return { context, page, errores };
}

try {
  // Primera visita APs histórica: cero válido con BSA ausente.
  {
    const { context, page, errores } = await abrirConsulta(CIP_CERO, 'primera_visita', true);
    try {
      const v = await page.evaluate(() => ({
        cip: document.getElementById('idPaciente')?.value,
        fecha: document.getElementById('fechaVisita')?.value,
        acto: document.getElementById('lab_Acto_ID')?.value,
        pasi: document.getElementById('pasiValue')?.value,
        bsa: document.getElementById('bsaValue')?.value,
        soloLectura: document.getElementById('pasiValue')?.readOnly === true && document.getElementById('bsaValue')?.readOnly === true,
        borrador: sessionStorage.getItem('HubClinico_BorradorPrimeraVisita'),
      }));
      const salidas = await page.locator('#btnExportarTXT:visible, #btnEstructurarCSV:visible, #btnSolicitudFH:visible').count();
      check('PV APs histórica (cero): PASI 0 visible, BSA ausente vacía, acto correcto y solo lectura',
        v.cip === CIP_CERO && v.fecha === '2026-01-10' && v.acto === 'APS-CERO-01' &&
        v.pasi === '0' && v.bsa === '' && v.soloLectura && salidas === 0 && v.borrador === null,
        JSON.stringify(v));
      check('PV APs histórica (cero): consola limpia', errores.length === 0, JSON.stringify(errores.slice(0, 3)));
    } finally { await context.close(); }
  }

  // Primera visita APs histórica: otro valor positivo.
  {
    const { context, page, errores } = await abrirConsulta(CIP_POS, 'primera_visita', true);
    try {
      const v = await page.evaluate(() => ({
        cip: document.getElementById('idPaciente')?.value,
        fecha: document.getElementById('fechaVisita')?.value,
        acto: document.getElementById('lab_Acto_ID')?.value,
        pasi: document.getElementById('pasiValue')?.value,
        bsa: document.getElementById('bsaValue')?.value,
        soloLectura: document.getElementById('pasiValue')?.readOnly === true && document.getElementById('bsaValue')?.readOnly === true,
      }));
      check('PV APs histórica (positivo): PASI 12.5 y BSA 15 visibles sin edición',
        v.cip === CIP_POS && v.fecha === '2026-01-10' && v.acto === 'APS-POS-01' &&
        v.pasi === '12.5' && v.bsa === '15' && v.soloLectura,
        JSON.stringify(v));
      check('PV APs histórica (positivo): consola limpia', errores.length === 0, JSON.stringify(errores.slice(0, 3)));
    } finally { await context.close(); }
  }

  // Primera visita APs histórica: ausencia sigue vacía.
  {
    const { context, page, errores } = await abrirConsulta(CIP_AUS, 'primera_visita', true);
    try {
      const v = await page.evaluate(() => ({
        cip: document.getElementById('idPaciente')?.value,
        fecha: document.getElementById('fechaVisita')?.value,
        acto: document.getElementById('lab_Acto_ID')?.value,
        pasi: document.getElementById('pasiValue')?.value,
        bsa: document.getElementById('bsaValue')?.value,
      }));
      check('PV APs histórica (ausencia): PASI y BSA permanecen vacíos, nunca cero',
        v.cip === CIP_AUS && v.fecha === '2026-01-10' && v.acto === 'APS-AUS-01' &&
        v.pasi === '' && v.bsa === '',
        JSON.stringify(v));
      check('PV APs histórica (ausencia): consola limpia', errores.length === 0, JSON.stringify(errores.slice(0, 3)));
    } finally { await context.close(); }
  }

  // Seguimiento APs preservado: PASI/BSA y descripción/LEI siguen recuperándose.
  {
    const { context, page, errores } = await abrirConsulta(CIP_CERO, 'seguimiento', false);
    try {
      const v = await page.evaluate(() => ({
        cip: document.getElementById('idPaciente')?.value,
        fecha: document.getElementById('fechaVisita')?.value,
        acto: document.getElementById('lab_Acto_ID')?.value,
        pasi: document.getElementById('pasiValue')?.value,
        bsa: document.getElementById('bsaValue')?.value,
        descripcion: document.getElementById('descripcionPsoriasis')?.value,
        lei: document.getElementById('leiTotal')?.textContent,
      }));
      const salidas = await page.locator('#btnExportarTXT:visible, #btnEstructurarCSV:visible, #btnSolicitudFH:visible').count();
      check('Seguimiento APs preservado: PASI, BSA, descripción y LEI recuperados en solo lectura',
        v.cip === CIP_CERO && v.fecha === '2026-02-10' && v.acto === 'APS-CERO-02' &&
        v.pasi === '4.5' && v.bsa === '8' && v.descripcion === 'Control sintético de psoriasis' &&
        v.lei === '2' && salidas === 0,
        JSON.stringify(v));
      check('Seguimiento APs preservado: consola limpia', errores.length === 0, JSON.stringify(errores.slice(0, 3)));
    } finally { await context.close(); }
  }
} finally {
  await browser.close();
  server.close();
  rmSync(tempDir, { recursive: true, force: true });
}

const passed = results.filter((r) => r.pass).length;
const failed = results.length - passed;
console.log(`\nRESULTADO: ${passed} OK / ${failed} FALLIDO`);
console.log(failed === 0 ? 'reuma_pasi_bsa_consulta_browser_check PASS' : 'reuma_pasi_bsa_consulta_browser_check FAILED');
if (failed > 0) process.exit(1);
