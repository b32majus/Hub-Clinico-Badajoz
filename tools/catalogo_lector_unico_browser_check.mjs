#!/usr/bin/env node
// Qué comprueba (#1058, tramo 1): un solo lector del catálogo de fármacos (modules/catalogoFarmacos.js,
// window.NexusCatalogoFarmacos). Reuma (HubTools.catalog) y Farmacia (FarmaciaCatalog) le piden las filas;
// lee el JSON y solo si falla el Excel; Reuma deja de necesitar SheetJS; los recuentos de Reuma no cambian.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync, createReadStream } from 'node:fs';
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

const JSON_RE = /hub_catalogo_farmacologico_cima\.json/;
const XLSX_RE = /hub_catalogo_farmacologico_cima\.xlsx/;
let pedidas = { json: 0, xlsx: 0 };
let jsonCaido = false;

// Recuento esperado de Reuma, con su regla de siempre (nombre_comercial || nombre_presentacion; display_name || nombre_comercial_si_existe).
const datos = JSON.parse(readFileSync(path.join(ROOT, 'data/catalogos/farmacia/hub_catalogo_farmacologico_cima.json'), 'utf8'));
const lleno = (v) => String(v === undefined || v === null ? '' : v).trim() !== '';
const ESPERADO = {
    cima: datos.CATALOGO_CIMA.filter((r) => lleno(r.nombre_comercial || r.nombre_presentacion)).length,
    local: datos.CATALOGO_LOCAL_ESPECIAL.filter((r) => lleno(r.display_name || r.nombre_comercial_si_existe)).length
};

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => { try { sessionStorage.setItem('hubSelectedProfessional', 'Prueba'); } catch (e) { /* sin almacenamiento */ } });
await context.route('https://cima.aemps.es/**', (route) => route.abort('internetdisconnected'));
await context.route(JSON_RE, (route) => (jsonCaido ? route.fulfill({ status: 404, body: 'no' }) : route.continue()));
context.on('request', (request) => { if (JSON_RE.test(request.url())) pedidas.json += 1; if (XLSX_RE.test(request.url())) pedidas.xlsx += 1; });
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));

const PAGINAS = readdirSync(ROOT).filter((f) => f.endsWith('.html')).sort();
const NUCLEO = 'modules/catalogoFarmacos.js';

try {
    await test('estático: existe el núcleo y es el único JS que nombra el fichero del catálogo', async () => {
        assert.ok(existsSync(path.join(ROOT, NUCLEO)), 'falta ' + NUCLEO);
        const culpables = [];
        for (const dir of ['modules', 'scripts']) {
            for (const f of readdirSync(path.join(ROOT, dir), { recursive: true })) {
                const rel = dir + '/' + f;
                if (!rel.endsWith('.js') || rel === NUCLEO) continue;
                const txt = readFileSync(path.join(ROOT, rel), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
                if (/hub_catalogo_farmacologico_cima\.(json|xlsx)/.test(txt)) culpables.push(rel);
            }
        }
        assert.deepEqual(culpables, []);
    });

    await test('estático: toda página que carga drugCatalog.js o farmacia_common.js carga el núcleo (defer, misma ?v=)', async () => {
        const faltan = []; const versiones = new Set();
        for (const p of PAGINAS) {
            const html = readFileSync(path.join(ROOT, p), 'utf8');
            if (!/modules\/drugCatalog\.js|scripts\/farmacia_common\.js/.test(html)) continue;
            const m = html.match(/<script src="modules\/catalogoFarmacos\.js\?v=([^"]+)" defer><\/script>/);
            if (!m) faltan.push(p); else versiones.add(m[1]);
        }
        assert.deepEqual(faltan, []);
        assert.equal(versiones.size, 1, 'versiones distintas: ' + [...versiones].join(', '));
    });

    await test('Reuma: carga del JSON (una vez), sin Excel ni SheetJS, y con el mismo recuento de siempre', async () => {
        await page.goto(base + 'primera_visita.html', { waitUntil: 'load' });
        pedidas = { json: 0, xlsx: 0 };
        const estado = await page.evaluate(() => window.HubTools.catalog.ensureLoaded());
        assert.equal(estado.state, 'loaded', JSON.stringify(estado));
        assert.equal(estado.cima, ESPERADO.cima, 'cima');
        assert.equal(estado.local, ESPERADO.local, 'local');
        assert.equal(pedidas.json, 1, 'JSON pedido ' + pedidas.json + ' veces');
        assert.equal(pedidas.xlsx, 0, 'pidió el Excel');
        assert.equal(await page.evaluate(() => typeof window.XLSX), 'undefined', 'cargó SheetJS');
        const r = await page.evaluate(() => window.HubTools.catalog.search('metotrexato'));
        assert.ok(r.length > 0 && r.every((d) => Object.keys(d).sort().join() === 'id,name'), JSON.stringify(r.slice(0, 2)));
        await page.evaluate(() => window.NexusCatalogoFarmacos.cargarFilas());
        assert.equal(pedidas.json, 1, 'el núcleo volvió a pedir el JSON');
    });

    await test('Farmacia: cargarRespaldo pasa por el núcleo (una lectura) y llega a nivel completo', async () => {
        await page.goto(base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.FarmaciaCatalog && window.NexusCatalogoFarmacos, null, { timeout: 15000 });
        pedidas = { json: 0, xlsx: 0 };
        await page.evaluate(() => window.FarmaciaCatalog.cargarRespaldo());
        await page.waitForFunction(() => window.FarmaciaCatalog.nivel === 'completo', null, { timeout: 20000 });
        await page.evaluate(() => window.NexusCatalogoFarmacos.cargarFilas());
        assert.ok(pedidas.json <= 1 && pedidas.xlsx === 0, JSON.stringify(pedidas));
        assert.equal(await page.evaluate(() => window.NexusCatalogoFarmacos.estado().fuente), 'json');
        assert.ok(await page.evaluate(() => window.FarmaciaCatalog.search('metotrexato').length) > 0);
    });

    await test('respaldo: sin JSON, Reuma y Farmacia leen el Excel una vez y siguen funcionando', async () => {
        jsonCaido = true;
        await page.goto(base + 'primera_visita.html', { waitUntil: 'load' });
        pedidas = { json: 0, xlsx: 0 };
        const estado = await page.evaluate(() => window.HubTools.catalog.ensureLoaded());
        assert.equal(estado.state, 'loaded', JSON.stringify(estado));
        assert.equal(estado.cima, ESPERADO.cima, 'cima desde Excel');
        assert.equal(pedidas.xlsx, 1, 'Excel pedido ' + pedidas.xlsx + ' veces');
        assert.equal(await page.evaluate(() => window.NexusCatalogoFarmacos.estado().fuente), 'excel');
        await page.goto(base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.FarmaciaCatalog && window.NexusCatalogoFarmacos, null, { timeout: 15000 });
        pedidas = { json: 0, xlsx: 0 };
        await page.evaluate(() => window.FarmaciaCatalog.cargarRespaldo());
        await page.waitForFunction(() => window.FarmaciaCatalog.nivel === 'completo', null, { timeout: 30000 });
        assert.equal(pedidas.xlsx, 1, 'Farmacia: Excel pedido ' + pedidas.xlsx + ' veces');
        jsonCaido = false;
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`catalogo lector unico: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
