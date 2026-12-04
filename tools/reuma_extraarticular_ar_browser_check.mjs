#!/usr/bin/env node
// #1062 tramo 3: en Primera visita de AR no debe verse el bloque «Clínica extraarticular» (el de EspA/APs,
// data-nx-bloque=extraArticular) ni su botón «Ninguna»; sí el de AR (extraArticularAR). En EspA y APs se ve el primero.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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




// Excel sintético mínimo para pasar la puerta de sesión de Reuma (como reuma_pcr_units_browser_check).
const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-lector-')), 'reuma_lector_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    for (const hoja of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
let puertaPasada = false;
async function pasarPuerta() {
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', workbookPath);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const prof = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    puertaPasada = true;
}

async function abrir(pagina) {
    if (!puertaPasada) await pasarPuerta();
    await page.goto(base + pagina, { waitUntil: 'load' });
    try {
        await page.waitForFunction(() => window.NexusBloqueNinguna && window.HubTools && window.HubTools.form
            && typeof window.HubTools.form.recopilarDatosFormulario === 'function'
            && typeof window.generarFilaCSV_Base === 'function', null, { timeout: 15000 });
    } catch {
        const falta = await page.evaluate(() => ({ ninguna: !!window.NexusBloqueNinguna, hub: !!(window.HubTools && window.HubTools.form),
            recolector: typeof (window.HubTools && window.HubTools.form && window.HubTools.form.recopilarDatosFormulario),
            fila: typeof window.generarFilaCSV_Base, url: location.pathname }));
        throw new Error('página sin cargar: ' + JSON.stringify(falta));
    }
}

try {
    const visible = (nombre) => page.evaluate((n) => {
        const el = document.querySelector('.nx-bloque[data-nx-bloque="' + n + '"]');
        if (!el) return 'no-existe';
        const caja = el.getBoundingClientRect();
        return getComputedStyle(el).display !== 'none' && caja.width > 0 && caja.height > 0 ? 'visible' : 'oculto';
    }, nombre);
    async function conPatologia(valor) {
        await abrir('primera_visita.html');
        await page.selectOption('#diagnosticoPrimario', valor);
        await page.waitForTimeout(300);
    }
    await test('AR: el bloque extraArticular de EspA/APs está oculto, con su botón Ninguna', async () => {
        await conPatologia('ar');
        assert.equal(await visible('extraArticular'), 'oculto');
    });
    await test('AR: el bloque extraArticularAR se ve', async () => {
        await conPatologia('ar');
        assert.equal(await visible('extraArticularAR'), 'visible');
    });
    await test('EspA: el bloque extraArticular se ve', async () => {
        await conPatologia('espa');
        assert.equal(await visible('extraArticular'), 'visible');
    });
    await test('APs: el bloque extraArticular se ve', async () => {
        await conPatologia('aps');
        assert.equal(await visible('extraArticular'), 'visible');
    });
    await test('AR tras cambiar desde EspA: vuelve a ocultarse', async () => {
        await conPatologia('espa');
        await page.selectOption('#diagnosticoPrimario', 'ar');
        await page.waitForTimeout(300);
        assert.equal(await visible('extraArticular'), 'oculto');
    });
    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
    fs.rmSync(path.dirname(workbookPath), { recursive: true, force: true });
}

console.log(`reuma_extraarticular_ar: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
