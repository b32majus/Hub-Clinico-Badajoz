#!/usr/bin/env node
// Check de navegador — issue #1037: ¿qué datos de pacientes quedan en el navegador?
// Auditoría, no arreglo. Con un Excel sintético cargado, recorre Reuma y Farmacia
// (puerta/sesión, panel del paciente y formulario con algo escrito) y vuelca las
// claves de localStorage, sessionStorage, IndexedDB y Cache Storage en tres momentos:
//   (a) con la pestaña abierta,
//   (b) tras recargar la misma pestaña,
//   (c) tras cerrar la pestaña y abrir otra nueva en el MISMO contexto.
// FALLA si en localStorage, IndexedDB o Cache Storage queda algún valor con un CIP,
// nombre, NHC o patient_id sintético del Excel cargado tras (b) o (c). En (c) una
// pestaña nueva tampoco debe ver datos de paciente en sessionStorage. En (b) el
// sessionStorage con el Excel y el paciente actual es esperado: solo se informa.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import { cargarLibroFH } from './lib/entrada_fh.mjs';
import fs, { existsSync, readdirSync, statSync, createReadStream, mkdtempSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));

function loadPlaywrightFromNpx() {
    for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
        const nodeModules = path.resolve(binDirectory, '..');
        for (const candidate of [nodeModules, path.join(nodeModules, 'lib', 'node_modules')]) {
            if (existsSync(path.join(candidate, 'playwright', 'package.json'))) {
                return createRequire(path.join(candidate, '__datos_navegador_loader.cjs'))('playwright');
            }
        }
    }
    throw new Error('Playwright not found. Run with a PATH exposing a playwright node_modules.');
}
const { chromium } = loadPlaywrightFromNpx();
function chromiumExecutable() {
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

const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'],
    ['.svg', 'image/svg+xml'], ['.png', 'image/png'], ['.xlsx', 'application/octet-stream']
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
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const base = `http://127.0.0.1:${server.address().port}/`;

// ─── Libros sintéticos ───────────────────────────────────────────────────────
const tempDir = mkdtempSync(path.join(os.tmpdir(), 'nexus-datos-navegador-'));

// Reuma: mismo corpus sintético que reuma_cip_navegador_browser_check.
const reumaCorpus = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'fixtures', 'reuma_read', 'corpus_v1.json'), 'utf8'));
const reumaWorkbookPath = path.join(tempDir, 'reuma_datos_navegador_sintetico.xlsx');
{
    const workbook = XLSX.utils.book_new();
    for (const [sheetName, rows] of Object.entries(reumaCorpus.sheets)) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), sheetName);
    }
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([
        { Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }
    ]), 'Profesionales');
    writeFileSync(reumaWorkbookPath, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
}
const REUMA_CIP = 'SYN-AR-001';
const REUMA_TOKENS = [];
for (const rows of Object.values(reumaCorpus.sheets)) {
    for (const row of rows) {
        for (const value of [row.ID_Paciente, row.Nombre_Paciente]) {
            if (value && !REUMA_TOKENS.includes(String(value))) REUMA_TOKENS.push(String(value));
        }
    }
}

// Farmacia: libro mixto sintético existente (CIP-MIX-001/002 y CIP-LEGACY-003).
const mixed = require(path.join(ROOT, 'tools', 'fixtures', 'farmacia_ea_mixed_cohort_workbook.cjs'));
mixed.loadModules();
const farmaciaWorkbookPath = path.join(tempDir, 'farmacia_datos_navegador_sintetico.xlsx');
writeFileSync(farmaciaWorkbookPath, mixed.workbookBuffer());
const FARMACIA_CIP = mixed.P1.cip;
const FARMACIA_TOKENS = [mixed.P1.cip, mixed.P2.cip, mixed.LEGACY_CIP, mixed.P1.pid, mixed.P2.pid];
for (const patient of mixed.source().listPatients()) {
    if (patient.patient_id && !FARMACIA_TOKENS.includes(patient.patient_id)) FARMACIA_TOKENS.push(patient.patient_id);
    for (const identifier of patient.identifiers || []) {
        if (identifier.identifier_value && !FARMACIA_TOKENS.includes(identifier.identifier_value)) FARMACIA_TOKENS.push(identifier.identifier_value);
    }
}

// ─── Volcado de almacenes (se ejecuta en la página) ─────────────────────────
async function volcarAlmacenes(page, scenario, tokens) {
    const rows = await page.evaluate(async (patientTokens) => {
        const tokens = patientTokens.map((token) => String(token).toLowerCase()).filter(Boolean);
        const contienePaciente = (text) => {
            const haystack = String(text).toLowerCase();
            return tokens.some((token) => haystack.indexOf(token) !== -1);
        };
        const bytes = (text) => new TextEncoder().encode(String(text)).length;
        const textoDe = (value) => {
            if (typeof value === 'string') return value;
            try { return JSON.stringify(value); } catch (error) { return String(value); }
        };
        const out = [];

        for (const [storeName, storage] of [['localStorage', window.localStorage], ['sessionStorage', window.sessionStorage]]) {
            let found = 0;
            try {
                for (let index = 0; index < storage.length; index += 1) {
                    const key = storage.key(index);
                    const value = storage.getItem(key) == null ? '' : storage.getItem(key);
                    out.push({ store: storeName, key, bytes: bytes(value), patient: contienePaciente(value) });
                    found += 1;
                }
            } catch (error) {
                out.push({ store: storeName, key: '(no disponible: ' + error.message + ')', bytes: 0, patient: false });
                found += 1;
            }
            if (!found) out.push({ store: storeName, key: '(vacío)', bytes: 0, patient: false });
        }

        let databases = [];
        try {
            if (typeof indexedDB.databases === 'function') databases = await indexedDB.databases();
        } catch (error) {
            out.push({ store: 'indexedDB', key: '(no disponible: ' + error.message + ')', bytes: 0, patient: false });
        }
        if (!databases.length) out.push({ store: 'indexedDB', key: '(sin bases de datos)', bytes: 0, patient: false });
        for (const info of databases) {
            const dbName = info.name;
            let db = null;
            try {
                db = await new Promise((resolve, reject) => {
                    const request = indexedDB.open(dbName);
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error || new Error('open failed'));
                    request.onblocked = () => reject(new Error('blocked'));
                });
                const storeNames = Array.from(db.objectStoreNames);
                if (!storeNames.length) out.push({ store: 'indexedDB', key: dbName + ' › (sin almacenes)', bytes: 0, patient: false });
                for (const storeName of storeNames) {
                    const transaction = db.transaction(storeName, 'readonly');
                    const store = transaction.objectStore(storeName);
                    const keys = await new Promise((resolve, reject) => {
                        const request = store.getAllKeys();
                        request.onsuccess = () => resolve(request.result);
                        request.onerror = () => reject(request.error || new Error('keys failed'));
                    });
                    const values = await new Promise((resolve, reject) => {
                        const request = store.getAll();
                        request.onsuccess = () => resolve(request.result);
                        request.onerror = () => reject(request.error || new Error('values failed'));
                    });
                    if (!keys.length) out.push({ store: 'indexedDB', key: dbName + ' › ' + storeName + ' › (vacío)', bytes: 0, patient: false });
                    keys.forEach((key, index) => {
                        const text = textoDe(values[index]);
                        out.push({ store: 'indexedDB', key: dbName + ' › ' + storeName + ' › ' + String(key), bytes: bytes(text), patient: contienePaciente(text) });
                    });
                }
            } catch (error) {
                out.push({ store: 'indexedDB', key: dbName + ' › (error: ' + error.message + ')', bytes: 0, patient: false });
            } finally {
                if (db) db.close();
            }
        }

        let cacheNames = [];
        try {
            if (typeof caches !== 'undefined' && caches) cacheNames = await caches.keys();
        } catch (error) {
            out.push({ store: 'cacheStorage', key: '(no disponible: ' + error.message + ')', bytes: 0, patient: false });
        }
        if (!cacheNames.length) out.push({ store: 'cacheStorage', key: '(sin cachés)', bytes: 0, patient: false });
        for (const cacheName of cacheNames) {
            try {
                const cache = await caches.open(cacheName);
                const requests = await cache.keys();
                if (!requests.length) out.push({ store: 'cacheStorage', key: cacheName + ' › (vacía)', bytes: 0, patient: false });
                for (const request of requests) {
                    const response = await cache.match(request);
                    const text = response ? await response.text() : '';
                    out.push({ store: 'cacheStorage', key: cacheName + ' › ' + request.url, bytes: bytes(text), patient: contienePaciente(text) });
                }
            } catch (error) {
                out.push({ store: 'cacheStorage', key: cacheName + ' › (error: ' + error.message + ')', bytes: 0, patient: false });
            }
        }

        return out;
    }, tokens);
    return rows.map((row) => ({ scenario, ...row }));
}

// ─── Reuma ──────────────────────────────────────────────────────────────────
async function pasarPuertaReuma(page) {
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', reumaWorkbookPath);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const professional = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options]
        .map((option) => option.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', professional);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
}
async function abrirPanelReuma(page, cip) {
    await page.goto(base + 'dashboard_search.html', { waitUntil: 'load' });
    await page.fill('#dashboardSearchInput', cip);
    await Promise.all([
        page.waitForURL('**/dashboard_paciente.html**', { timeout: 20000 }),
        page.click('#dashboardSearchButton')
    ]);
    await page.waitForFunction((value) => {
        const badge = document.getElementById('patientIdBadge');
        const content = document.getElementById('dashboardContent');
        return badge && badge.textContent.trim() === value && content && !content.classList.contains('hidden');
    }, cip, { timeout: 20000 });
}
async function escribirPrimeraVisitaReuma(page, cip) {
    await page.goto(base + 'primera_visita.html', { waitUntil: 'load' });
    // Primera visita no carga sola el paciente actual: el CIP se escribe en su campo.
    await page.fill('#idPaciente', cip);
    await page.locator('#idPaciente').dispatchEvent('change');
    await page.fill('#fechaVisita', '2026-12-05');
    await page.locator('#fechaVisita').dispatchEvent('change');
}

// ─── Farmacia ───────────────────────────────────────────────────────────────
async function abrirPanelFarmacia(page, cip) {
    await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
    if (await page.isVisible('#fhNombreSesion')) {
        await page.fill('#fhNombreSesion','Perfil sintético');
        await page.setInputFiles('#fhExcelSesion', farmaciaWorkbookPath);
        await page.click('#gateConfirmBtn');
        await page.waitForSelector('#sessionGate',{state:'detached'});
    } else await cargarLibroFH(page, farmaciaWorkbookPath, { timeout: 15000 });
    await page.waitForFunction(() => {
        const runtime = window.FarmaciaPatientFlowRuntime;
        const port = runtime && runtime.getDataPort && runtime.getDataPort();
        return !!(port && typeof port.listPatients === 'function' && port.listPatients().length > 0);
    }, null, { timeout: 15000 });
    await page.fill('#fhCipInput', cip);
    await page.click('#fhSearchBtn');
    const panel = page.locator(`a[data-fh-cip="${cip}"]`, { hasText: 'Panel' }).first();
    await panel.waitFor({ state: 'visible', timeout: 15000 });
    await panel.click();
    await page.waitForURL('**/farmacia_dashboard_paciente.html**', { timeout: 15000 });
}
async function escribirSeguimientoFarmacia(page, cip) {
    await Promise.all([
        page.waitForURL('**/farmacia_seguimiento.html**', { timeout: 15000 }),
        page.click('#navToSeguimiento')
    ]);
    await page.waitForFunction((value) => (document.getElementById('fhSegCip') || {}).value === value, cip, { timeout: 15000 });
    await page.fill('#fhSegFecha', '2026-12-05');
    await page.locator('#fhSegFecha').dispatchEvent('change');
}

// ─── Ciclo (a) → (b) → (c) ──────────────────────────────────────────────────
const rows = [];
async function ciclo(browser, { nombre, tokens, abrir, escribir, esperarRecarga }) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('**/*', (route) => {
        const url = route.request().url();
        return url.startsWith(base) || url.startsWith('data:') || url.startsWith('blob:') ? route.continue() : route.abort();
    });
    let page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('dialog', (dialog) => dialog.accept());
    await abrir(page);
    await escribir(page);
    await page.waitForTimeout(800);
    rows.push(...await volcarAlmacenes(page, `${nombre}/a-inicial`, tokens));

    await page.reload({ waitUntil: 'load' });
    await esperarRecarga(page);
    await page.waitForTimeout(800);
    rows.push(...await volcarAlmacenes(page, `${nombre}/b-recarga`, tokens));

    await page.close();
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('dialog', (dialog) => dialog.accept());
    await page.goto(base + (nombre === 'reuma' ? 'reuma_index.html' : 'farmacia_index.html'), { waitUntil: 'load' });
    await page.waitForTimeout(800);
    rows.push(...await volcarAlmacenes(page, `${nombre}/c-pestana-nueva`, tokens));
    await context.close();
}

function imprimirTabla(list) {
    const header = ['ESCENARIO', 'ALMACÉN', 'CLAVE', 'BYTES', '¿DATOS DE PACIENTE?'];
    const body = list.map((row) => [row.scenario, row.store, row.key, String(row.bytes), row.patient ? 'SÍ' : 'no']);
    const widths = header.map((_, column) => Math.max(header[column].length, ...body.map((line) => line[column].length)));
    const line = (cells) => cells.map((cell, column) => cell.padEnd(widths[column])).join(' | ');
    console.log('\n' + line(header));
    console.log(widths.map((width) => '-'.repeat(width)).join('-+-'));
    for (const cells of body) console.log(line(cells));
}

let passed = 0;
const failures = [];
async function test(name, fn) {
    try { await fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.message}`); }
}

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
try {
    await test('Reuma: puerta, panel, primera visita y volcado (a)(b)(c)', async () => {
        await ciclo(browser, {
            nombre: 'reuma',
            tokens: REUMA_TOKENS,
            abrir: async (page) => { await pasarPuertaReuma(page); await abrirPanelReuma(page, REUMA_CIP); },
            escribir: (page) => escribirPrimeraVisitaReuma(page, REUMA_CIP),
            esperarRecarga: async (page) => { await page.waitForTimeout(1500); }
        });
        assert.ok(rows.some((row) => row.scenario === 'reuma/a-inicial' && row.store === 'sessionStorage' && row.patient),
            'el andamiaje debe dejar el Excel/paciente cargado en sessionStorage');
    });

    await test('Farmacia: Excel, panel, seguimiento y volcado (a)(b)(c)', async () => {
        await ciclo(browser, {
            nombre: 'farmacia',
            tokens: FARMACIA_TOKENS,
            abrir: (page) => abrirPanelFarmacia(page, FARMACIA_CIP),
            escribir: (page) => escribirSeguimientoFarmacia(page, FARMACIA_CIP),
            esperarRecarga: async (page) => { await page.waitForTimeout(1500); }
        });
        assert.ok(rows.some((row) => row.scenario === 'farmacia/a-inicial' && row.store === 'sessionStorage' && row.patient),
            'el andamiaje debe dejar la sesión del paciente cargada en sessionStorage');
    });

    imprimirTabla(rows);

    // No vacío: en la pestaña abierta el paciente SÍ está en sessionStorage; si el detector no lo ve, el verde no vale.
    await test('El detector ve al paciente en sessionStorage de la pestaña abierta (Reuma y Farmacia)', async () => {
        for (const nombre of ['reuma', 'farmacia']) {
            const vistos = rows.filter((row) => row.scenario === `${nombre}/a-inicial` && row.store === 'sessionStorage' && row.patient);
            assert.ok(vistos.length > 0, `${nombre}: el detector no encontró al paciente sintético en sessionStorage`);
        }
    });

    await test('Sin datos de paciente en almacenes persistentes tras recargar o cerrar la pestaña', async () => {
        const leaks = rows.filter((row) => {
            if (!row.patient) return false;
            if (row.scenario.endsWith('/b-recarga')) return row.store !== 'sessionStorage';
            if (row.scenario.endsWith('/c-pestana-nueva')) return true;
            return false;
        });
        assert.deepEqual(leaks.map((row) => `${row.scenario} | ${row.store} | ${row.key} | ${row.bytes} B`), []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`\nnexus_datos_navegador: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
