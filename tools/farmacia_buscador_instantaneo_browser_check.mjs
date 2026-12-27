#!/usr/bin/env node
// Check de navegador — buscador de fármacos de Farmacia: lista del catálogo local AL INSTANTE y
// la AEMPS (CIMA) debajo (issue #1031; decisión de Sil 04-12-2026).
//  A. con el catálogo ya cargado, al escribir sale la lista del catálogo sin esperar a la AEMPS;
//  B. al llegar la AEMPS, debajo del catálogo salen solo sus filas nuevas (sin repetir por nº de registro);
//  C. si la AEMPS no responde, la lista del catálogo se mantiene y sale el aviso de siempre;
//  D. al entrar en el campo se empieza a leer el catálogo completo (antes no se descarga nada).
// La AEMPS se simula con context.route (con retraso configurable): el check nunca sale a internet.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIP = 'CIP-DEMO-FH-002';

function loadPlaywrightFromNpx() {
    for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
        const nodeModules = path.resolve(binDirectory, '..');
        for (const candidate of [nodeModules, path.join(nodeModules, 'lib', 'node_modules')]) {
            if (existsSync(path.join(candidate, 'playwright', 'package.json'))) {
                return createRequire(path.join(candidate, '__fh_d4b2_loader.cjs'))('playwright');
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
    ['.svg', 'image/svg+xml'], ['.png', 'image/png']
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

let passed = 0;
const failures = [];
async function test(name, fn) {
    try { await fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.message}`); }
}

const MANUAL_CIP = 'CIP-SYN-INST-01';
const QUERY = 'sintet';
const AEMPS_A = { nregistro: '990001', nombre: 'SINTETICOMAB 40 MG SOLUCION INYECTABLE EN PLUMA PRECARGADA', dosis: '40 mg', viasAdministracion: [{ id: 58, nombre: 'VÍA SUBCUTÁNEA' }], vtm: { id: 1, nombre: 'sinteticomab' } };
const AEMPS_B = { nregistro: '990002', nombre: 'SINTETICOMAB 100 MG POLVO PARA SOLUCION INYECTABLE', dosis: '100 mg', viasAdministracion: [{ id: 48, nombre: 'VÍA INTRAVENOSA' }], vtm: { id: 1, nombre: 'sinteticomab' } };
const AEMPS_ROWS = { nombre: { [QUERY]: [AEMPS_A, AEMPS_B] }, practiv1: { [QUERY]: [AEMPS_A] } };
const AEMPS_DELAY_MS = 1800;
let aempsMode = 'ok'; // ok | invalid
// El catálogo trae YA el registro 990001 (mismo nº que AEMPS_A): no debe repetirse debajo.
const CATALOG = {
    cima: [
        { codigo_nacional: '700001', nregistro: 'SYN/A', drug_source_id: 'CIMA-SYN-A', nombre_comercial: 'Producto Sintetico Catalogo', principio_activo: 'Molecula Catalogo', nombre_presentacion: '100 mg jeringa', dosis_presentacion: '100 mg', via: 'VIA SUBCUTANEA' },
        { codigo_nacional: '700002', nregistro: '990001', drug_source_id: 'CIMA-SYN-B', nombre_comercial: 'Sinteticomab 40 mg pluma (catalogo)', principio_activo: 'sinteticomab', nombre_presentacion: '40 mg pluma', dosis_presentacion: '40 mg', via: 'VIA SUBCUTANEA' }
    ],
    local: [{ local_drug_id: 'LOC-SYN-1', display_name: 'Sintetico Local Especial (DEMO)', principio_activo_o_molecula: 'Molecula Local', presentacion_texto: 'Comp 10mg', via: 'Oral', dosis_texto: '10 mg', tipo_situacion: 'uso_compasivo', activo_en_catalogo: 'SI' }]
};

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.route('https://cima.aemps.es/**', async (route) => {
    const url = new URL(route.request().url());
    const headers = { 'access-control-allow-origin': '*' };
    await new Promise((resolve) => setTimeout(resolve, AEMPS_DELAY_MS));
    if (aempsMode === 'invalid') return route.fulfill({ status: 200, contentType: 'application/json', headers, body: '{}' }).catch(() => {});
    const key = url.searchParams.has('nombre') ? 'nombre' : 'practiv1';
    const rows = (AEMPS_ROWS[key] && AEMPS_ROWS[key][url.searchParams.get(key) || '']) || [];
    return route.fulfill({ status: 200, contentType: 'application/json', headers, body: JSON.stringify({ totalFilas: rows.length, pagina: 1, tamanioPagina: 15, resultados: rows }) }).catch(() => {});
});
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));
const xlsxRequests = [];
const jsonRequests = [];
const sheetjsRequests = [];
page.on('request', (request) => {
    const url = request.url();
    if (/hub_catalogo_farmacologico[^/]*\.xlsx/.test(url)) xlsxRequests.push(url);
    if (/hub_catalogo_farmacologico_cima\.json/.test(url)) jsonRequests.push(url);
    if (/vendor\/sheetjs\//.test(url)) sheetjsRequests.push(url);
});

async function openManualValidation() {
    await abrirFH(page, base + 'farmacia_validacion.html', { waitUntil: 'load' });
    await page.waitForFunction(() => window.FarmaciaCatalog && window.FarmaciaCatalog.loaded, null, { timeout: 20000 });
    await page.locator('#fhOrigenEntrada').selectOption('manual_farmacia');
    await page.locator('#fhServicioManual').selectOption('derma');
    await page.locator('#fhPatologiaManual').selectOption({ label: 'Hidradenitis supurativa' });
    await page.locator('#validationBlock').waitFor({ state: 'visible' });
    await page.locator('#fhManualCip').fill(MANUAL_CIP);
}
async function seedCatalog() {
    const loaded = await page.evaluate((catalog) => {
        window.XLSX = {
            read: () => ({ Sheets: { CATALOGO_CIMA: { name: 'CIMA' }, CATALOGO_LOCAL_ESPECIAL: { name: 'LOCAL' } } }),
            utils: { sheet_to_json: (sheet) => (sheet.name === 'CIMA' ? catalog.cima : catalog.local) }
        };
        return window.FarmaciaCatalog.loadFromExcel(new ArrayBuffer(0));
    }, CATALOG);
    assert.equal(loaded.loaded, true, 'catálogo sintético cargado con el cargador del producto');
}
const dropdown = () => page.locator('#fhManualAutocompleteDropdown');
const names = async () => (await dropdown().locator('.autocomplete-item .autocomplete-item-name').allTextContents()).map((t) => t.trim());
const notice = async () => (await dropdown().locator('.autocomplete-notice').allTextContents()).map((t) => t.trim()).join(' ');
async function typeQuery(query) {
    const input = page.locator('#fhManualFarmaco');
    await input.click();
    await input.fill('');
    await input.type(query, { delay: 15 });
}
const catalogNames = (q) => page.evaluate((query) => window.FarmaciaCatalog.search(query).map((d) => d.display_name || d.nombre_comercial), q);

try {
    await test('A. con el catálogo cargado, la lista sale al instante, sin esperar a la AEMPS', async () => {
        aempsMode = 'ok';
        await openManualValidation();
        await seedCatalog();
        const expected = await catalogNames(QUERY);
        assert.ok(expected.length >= 3, 'el catálogo sintético da 3 resultados: ' + JSON.stringify(expected));
        await typeQuery(QUERY);
        await dropdown().waitFor({ state: 'visible', timeout: 1200 }); // la AEMPS tarda 1800 ms
        await page.waitForTimeout(300);
        assert.deepEqual(await names(), expected, 'lista del catálogo, en su orden, antes de que conteste la AEMPS');
        assert.equal(await notice(), '', 'sin aviso mientras se espera');
    });

    await test('B. al llegar la AEMPS, debajo del catálogo solo sus filas nuevas (sin repetir el nº de registro 990001)', async () => {
        const expected = await catalogNames(QUERY);
        await page.waitForFunction((n) => document.querySelectorAll('#fhManualAutocompleteDropdown .autocomplete-item').length > n, expected.length, { timeout: 8000 });
        await page.waitForTimeout(300);
        assert.deepEqual(await names(), [...expected, AEMPS_B.nombre], 'catálogo primero; de la AEMPS solo la fila que no estaba');
        assert.equal(await notice(), '');
    });

    await test('B2. elegir una fila del catálogo precompleta dosis y vía como hasta ahora', async () => {
        await dropdown().locator('.autocomplete-item', { hasText: 'Producto Sintetico Catalogo' }).first().click();
        await page.waitForTimeout(300);
        assert.equal(await page.inputValue('#fhManualDosis'), '100 mg');
        assert.equal(await page.inputValue('#fhManualVia'), 'SC');
    });

    await test('C. si la AEMPS no responde, la lista del catálogo se mantiene y sale el aviso', async () => {
        aempsMode = 'invalid';
        const expected = await catalogNames(QUERY);
        await typeQuery(QUERY);
        await dropdown().waitFor({ state: 'visible', timeout: 1200 });
        assert.deepEqual(await names(), expected, 'catálogo al instante también en este caso');
        await page.waitForFunction(() => /Sin respuesta de la AEMPS/.test((document.querySelector('#fhManualAutocompleteDropdown .autocomplete-notice') || {}).textContent || ''), null, { timeout: 8000 });
        assert.deepEqual(await names(), expected, 'la lista no cambia al llegar el fallo');
        aempsMode = 'ok';
    });

    await test('D. nada se descarga al entrar; al entrar en el campo se lee el catálogo completo en JSON (tramo 1b), sin Excel ni SheetJS', async () => {
        xlsxRequests.length = 0;
        jsonRequests.length = 0;
        sheetjsRequests.length = 0;
        await abrirFH(page, base + 'farmacia_validacion.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.FarmaciaCatalog && window.FarmaciaCatalog.loaded, null, { timeout: 20000 });
        await page.locator('#fhOrigenEntrada').selectOption('manual_farmacia');
        await page.locator('#fhServicioManual').selectOption('derma');
        await page.locator('#fhPatologiaManual').selectOption({ label: 'Hidradenitis supurativa' });
        await page.locator('#validationBlock').waitFor({ state: 'visible' });
        await page.waitForTimeout(800);
        assert.equal(xlsxRequests.length + jsonRequests.length, 0, 'sin pedir el catálogo antes de entrar en el campo');
        await page.locator('#fhManualFarmaco').focus();
        await page.waitForFunction(() => window.FarmaciaCatalog.nivel === 'completo', null, { timeout: 15000 });
        assert.equal(jsonRequests.length, 1, 'el JSON se pide una sola vez');
        assert.equal(xlsxRequests.length, 0, 'no se pide el Excel');
        assert.equal(sheetjsRequests.length, 0, 'no se carga SheetJS');
        const total = await page.evaluate(() => window.FarmaciaCatalog.search('ad').length);
        assert.ok(total > 0, 'el catálogo leído del JSON busca');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_buscador_instantaneo: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
