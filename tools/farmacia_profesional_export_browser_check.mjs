#!/usr/bin/env node
// PLANTILLA — check de navegador (copiar a tools/<nombre>_browser_check.mjs y rellenar).
// Qué comprueba (#1054): el nombre del profesional que sale en la exportación de Primera Visita.
// Con el selector activo sale el nombre elegido; sin él («Sin identificar») NO debe exportarse ese texto de relleno.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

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

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));



const TC = { eventId: 'e1', sourceEventId: 's1', firstVisitId: 'f1', patientId: 'p1', occurredAt: '2026-08-03T11:00:00Z', recordedAt: '2026-08-03T11:02:00Z', demoFlag: true, eventStatus: 'completed', hospitalCode: 'H', professionalRef: 'x', identifierSystem: 'urn:s', lineContext: { rowKey: 'k', treatmentId: 't', lineId: 'l', lineRole: 'principal', isPrimaryLine: true, lineStatusAtEvent: 'active', activeAtEvent: true } };
async function profesionalExportado() {
    return page.evaluate((tc) => window.FarmaciaPrimeraVisita.buildFirstVisitV2Input(tc).context.professionalDisplay, TC);
}

try {
    await page.route('https://cima.aemps.es/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    await page.goto(base + 'farmacia_primera_visita.html?cip=CIP-DEMO-FH-001', { waitUntil: 'load' });
    await page.waitForURL('**/farmacia_index.html');
    await test('Sin identificar no puede empezar ni exportar', async () => {
        await page.setInputFiles('#fhExcelSesion','templates/PROMueve_FH_Continuidad_DEMO.xlsx');
        assert.ok(await page.isDisabled('#gateConfirmBtn'));
    });
    await test('nombre declarado en sesión y cierre con Terminar', async () => {
        await page.fill('#fhNombreSesion','Dra. Prueba Uno');
        await page.click('#gateConfirmBtn');
        await page.waitForSelector('#sessionGate',{state:'detached'});
        await page.goto(base+'farmacia_primera_visita.html?cip=CIP-DEMO-FH-001');
        assert.equal(await profesionalExportado(), 'Dra. Prueba Uno');
        await page.locator('.nx-shell__terminar').click();
        await Promise.all([page.waitForNavigation(), page.locator('dialog[open]').getByRole('button',{name:'Terminar'}).click()]);
        await page.goto(base + 'farmacia_index.html');
        assert.equal(await page.textContent('#currentProfessional'),'Sin identificar');
        assert.ok(await page.isVisible('#fhNombreSesion'));
        assert.equal(await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel()),null);
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_profesional_export: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
