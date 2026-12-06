#!/usr/bin/env node
// tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs
// Qué comprueba (fallo visto por Sil 06-12): «Nuevo Paciente» de Seguimiento olvida al paciente actual y su borrador; Seguimiento ya no lo precarga.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';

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



const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-nuevo-')), 'reuma_nuevo_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
        { ID_Paciente: CIP, Nombre_Paciente: 'Sintetico Nuevo', Sexo: 'Mujer', Fecha_Visita: '2026-11-20', Diagnostico_Principal: 'espa' }]), 'ESPA');
    for (const hoja of ['APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
async function pasarPuerta() {
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', workbookPath);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const prof = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
}
const actual = () => page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('HubClinico_PacienteActual') || 'null'); } catch (e) { return 'ilegible'; } });

try {
    await pasarPuerta();

    await test('Seguimiento con paciente actual muestra al paciente', async () => {
        await page.evaluate((c) => window.HubTools.currentPatient.set(c, 'espa'), CIP);
        await page.goto(base + 'seguimiento.html', { waitUntil: 'load' });
        await page.waitForTimeout(1500);
        assert.match(new URL(page.url()).pathname, /seguimiento\.html$/);
        assert.equal((await actual() || {}).id, CIP);
    });

    await test('«Nuevo Paciente» olvida al paciente actual y su borrador', async () => {
        await page.evaluate(() => sessionStorage.setItem('HubClinico_BorradorSeguimiento', JSON.stringify({ v: 1, cip: 'CIP-DEMO-FH-002', campos: {} })));
        await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('button:has-text("Nuevo Paciente")')]);
        assert.match(new URL(page.url()).pathname, /reuma_index\.html$/);
        assert.equal(await actual(), null, 'el paciente actual debe olvidarse');
        assert.equal(await page.evaluate(() => sessionStorage.getItem('HubClinico_BorradorSeguimiento')), null, 'el borrador debe borrarse');
    });

    await test('tras «Nuevo Paciente», el formulario de Seguimiento llega vacío', async () => {
        await page.goto(base + 'seguimiento.html', { waitUntil: 'load' });
        await page.waitForTimeout(1500);
        assert.equal(await actual(), null);
        assert.equal(await page.inputValue('#idPaciente'), '', 'el formulario no debe traer ningún CIP precargado');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_seguimiento_nuevo_paciente: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
