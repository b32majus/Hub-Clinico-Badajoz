#!/usr/bin/env node
// PLANTILLA — check de navegador (copiar a tools/<nombre>_browser_check.mjs y rellenar).
// Qué comprueba (issue #1032): interruptor scripts/farmacia_modo.js (pacientesDemo). true = como hoy;
// false = sin pacientes de ejemplo ni aviso «Dataset demo». Las 10 páginas de Farmacia lo cargan antes de farmacia_common.js.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirFH, identificarFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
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

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));



const PAGES = ['farmacia_index', 'farmacia_estadisticas', 'farmacia_validacion', 'farmacia_actividad_servicio', 'farmacia_primera_visita', 'farmacia_dashboard_longitudinal', 'farmacia_dashboard_paciente', 'farmacia_farmacos', 'farmacia_profesionales', 'farmacia_seguimiento'];
const MODO_OFF = 'window.FARMACIA_MODO = { pacientesDemo: false };';

async function abrir(pagina, off) {
    await context.unroute('**/scripts/farmacia_modo.js*');
    if (off) await context.route('**/scripts/farmacia_modo.js*', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: MODO_OFF }));
    await abrirFH(page, base + pagina + '.html', { waitUntil: 'load' });
    await page.waitForFunction(() => window.FarmaciaDemo && window.FarmaciaDemo.patients, null, { timeout: 10000 });
}

try {
    await test('M1 las 10 páginas cargan farmacia_modo.js (clásico) antes de farmacia_common.js', async () => {
        for (const p of PAGES) {
            const html = readFileSync(path.join(ROOT, p + '.html'), 'utf8');
            const a = html.search(/<script(?![^>]*type="module")[^>]*src="scripts\/farmacia_modo\.js(\?[^"]*)?"/);
            const b = html.indexOf('scripts/farmacia_common.js');
            assert.ok(a >= 0, p + ' no carga farmacia_modo.js como script clásico');
            assert.ok(a < b, p + ' carga farmacia_modo.js después de farmacia_common.js');
        }
    });

    await test('M2 el fichero por defecto deja pacientesDemo en true', async () => {
        const js = readFileSync(path.join(ROOT, 'scripts/farmacia_modo.js'), 'utf8');
        assert.match(js, /pacientesDemo:\s*true/);
    });

    await test('M3 encendido: hay pacientes de ejemplo y el aviso demo en el indicador', async () => {
        await page.goto(base+'farmacia_index.html');
        await identificarFH(page, {name:'Sintetico.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            buffer:readFileSync(path.join(ROOT,'templates/PROMueve_FH_Continuidad_DEMO.xlsx'))});
        await abrir('farmacia_index', false);
        const r = await page.evaluate(() => ({ n: Object.keys(window.FarmaciaDemo.patients).length, title: document.getElementById('dbStatusIndicator').getAttribute('title') || '' }));
        assert.ok(r.n >= 3, 'pacientes: ' + r.n);
        assert.match(r.title, /demo/i);
    });

    await test('M4 apagado: sin pacientes de ejemplo y sin aviso demo en ninguna página', async () => {
        for (const p of PAGES) {
            await abrir(p, true);
            const r = await page.evaluate(() => {
                const ind = document.getElementById('dbStatusIndicator');
                return { n: Object.keys(window.FarmaciaDemo.patients).length, ind: ind ? (ind.textContent + ' ' + (ind.getAttribute('title') || '')) : '', body: document.body.textContent, avisos: document.querySelectorAll('[data-solo-demo]').length, sint: /datos (demo\/)?sintéticos/i.test(document.body.textContent) };
            });
            assert.equal(r.n, 0, p + ': pacientes de ejemplo = ' + r.n);
            assert.ok(!/demo/i.test(r.ind), p + ': aviso demo visible: ' + r.ind.trim());
            assert.equal(r.avisos, 0, p + ': quedan avisos de datos sintéticos');
            assert.ok(!r.sint, p + ': texto «datos sintéticos» visible');
            if (p === 'farmacia_primera_visita' || p === 'farmacia_seguimiento') {
                assert.match(await page.locator('.dlqi-period').textContent(), /sin homologar.+No utilizar con pacientes/);
            }
            assert.ok(!/CIP-DEMO-FH/.test(r.body), p + ': CIP de ejemplo en pantalla');
        }
    });

    await test('M5 apagado: la lista de pendientes de Validación queda vacía sin error', async () => {
        await abrir('farmacia_validacion', true);
        assert.equal(await page.evaluate(() => document.body.textContent.includes('CIP-DEMO-FH')), false);
    });

    await test('M6 apagado: Estadísticas usa solo el Excel explícito y el cargador demo rechaza', async () => {
        await abrir('farmacia_estadisticas', true);
        const r = await page.evaluate(async () => {
            const st = window.FarmaciaStatisticsDashboard.getState();
            let rechaza = false;
            try { await window.FarmaciaDemo.loadLongitudinalDemoDataset(); } catch (e) { rechaza = true; }
            return { modo: st.source_mode, n: st.patient_count, rechaza };
        });
        assert.equal(r.modo, 'raw');
        assert.equal(r.n, 20);
        assert.equal(r.rechaza, true);
    });

    await test('M7 encendido: Estadísticas prioriza el libro cargado frente a la cohorte demo', async () => {
        await abrir('farmacia_estadisticas', false);
        await page.waitForFunction(() => window.FarmaciaStatisticsDashboard.getState().patient_count === 20, null, { timeout: 15000 });
        assert.equal(await page.evaluate(()=>window.FarmaciaStatisticsDashboard.getState().source_mode),'raw');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_modo_demo_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
