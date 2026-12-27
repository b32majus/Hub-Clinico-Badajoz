#!/usr/bin/env node
// PLANTILLA — check de navegador (copiar a tools/<nombre>_browser_check.mjs y rellenar).
// Qué comprueba (#1054/#1063, usuarios de prueba): lista central de profesionales (11 nombres); Reuma la suma a la del Excel;
// Farmacia (con selectorProfesional=true, como la publicación del piloto) pide el nombre al entrar y lo conserva entre páginas.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOMBRES = ['Eugenio Chamizo', 'Raúl Veroz', 'Cristina Rodríguez', 'Cristina Caba', 'Paula Pérez', 'Luis Carlos Fernández',
    'Jesús Luis', 'Luis Díaz', 'Juan Miguel Espina', 'Juan Francisco Rangel', 'Esther Espejo'];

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



try {
    await context.route('**/scripts/farmacia_modo.js*', (route) => route.fulfill({ contentType: 'text/javascript',
        body: 'window.FARMACIA_MODO = { pacientesDemo: false, selectorProfesional: true };' }));

    await test('la lista central tiene los 11 nombres, sin duplicados', async () => {
        await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        const lista = await page.evaluate(() => Array.from(window.NexusProfesionales || []));
        assert.deepEqual(lista, NOMBRES);
    });

    await test('Farmacia sin profesional elegido: pide el nombre con los 11 nombres', async () => {
        await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await page.waitForSelector('#sessionGate:not(.hidden)', { timeout: 10000 });
        const opciones = await page.$$eval('#gateProfessionalSelect option:not([disabled])', (os) => os.map((o) => o.value));
        assert.deepEqual(opciones, NOMBRES);
        assert.equal(await page.$eval('#gateConfirmBtn', (b) => b.disabled), true);
    });

    await test('Farmacia: al elegir, el nombre queda en la cabecera y se guarda', async () => {
        await page.selectOption('#gateProfessionalSelect', 'Paula Pérez');
        assert.ok(await page.isDisabled('#gateConfirmBtn'));
        await page.setInputFiles('#fhExcelSesion', 'templates/PROMueve_FH_Continuidad_DEMO.xlsx');
        await page.click('#gateConfirmBtn');
        await page.waitForSelector('#sessionGate',{state:'detached'});
        assert.equal((await page.textContent('#currentProfessional')).trim(), 'Paula Pérez');
        assert.equal(await page.evaluate(() => sessionStorage.getItem('promueve.fh.profesional.sesion')), 'Paula Pérez');
        assert.equal(await page.$('#sessionGate:not(.hidden)'), null);
    });

    for (const pagina of ['farmacia_seguimiento.html', 'farmacia_primera_visita.html', 'farmacia_validacion.html']) {
        await test('Farmacia ' + pagina + ': conserva el nombre y no vuelve a preguntar', async () => {
            await page.goto(base + pagina, { waitUntil: 'load' });
            await page.waitForFunction(() => (document.getElementById('currentProfessional') || {}).textContent.trim() === 'Paula Pérez', null, { timeout: 10000 });
            assert.equal(await page.$('#sessionGate:not(.hidden)'), null);
        });
    }

    await test('Farmacia: la página de profesionales lista a las personas reales, no «Profesional FH-0X»', async () => {
        await page.goto(base + 'farmacia_profesionales.html', { waitUntil: 'load' });
        const texto = await page.textContent('main');
        for (const n of NOMBRES) assert.ok(texto.includes(n), 'falta ' + n);
        assert.ok(!/Profesional FH-0/.test(texto));
    });

    await test('Farmacia sin el interruptor (versión de pruebas del repo): también exige nombre y Excel', async () => {
        const p2 = await context.newPage();
        await p2.route('**/scripts/farmacia_modo.js*', (route) => route.fulfill({ contentType: 'text/javascript',
            body: 'window.FARMACIA_MODO = { pacientesDemo: true, selectorProfesional: false };' }));
        await p2.addInitScript(() => sessionStorage.removeItem('hubSelectedProfessional'));
        await p2.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        assert.ok(await p2.isVisible('#fhNombreSesion') && await p2.isDisabled('#gateConfirmBtn'));
        await p2.close();
    });

    await test('Reuma: getProfesionales incluye los 11 nombres aunque el Excel no los traiga', async () => {
        await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.HubTools && HubTools.data && HubTools.data.getProfesionales, null, { timeout: 10000 });
        const nombres = await page.evaluate(() => HubTools.data.getProfesionales().map((p) => p.Nombre_Completo));
        assert.deepEqual(nombres, NOMBRES);
    });

    await test('Reuma: unirProfesionales(excel): sin repetidos y los del Excel van primero', async () => {
        const nombres = await page.evaluate(() => HubTools.data.unirProfesionales([{ Nombre_Completo: 'Raúl Veroz' }, { Nombre_Completo: 'Otra Persona' }]).map((p) => p.Nombre_Completo));
        assert.equal(nombres.filter((n) => n === 'Raúl Veroz').length, 1);
        assert.equal(nombres[0], 'Raúl Veroz');
        assert.ok(nombres.includes('Otra Persona'));
        assert.equal(nombres.length, 12);
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`profesionales_prueba: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
