#!/usr/bin/env node
// Check de navegador — un solo buscador de pacientes (issue #1115, tramo 2: Farmacia).
// La barra lateral (#patientSearch, todas las páginas de Farmacia) y el CIP de Inicio (#fhCipInput)
// usan `NexusBuscadorPacientes.conectarCampo`: sugerencias por CIP y, si hay `nombreReal`, también por nombre.
// Enter con un CIP sigue funcionando como antes. Solo datos sintéticos (pacientes demo).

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

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));

async function sugerencias(inputSel) {
    return page.evaluate((sel) => {
        const input = document.querySelector(sel);
        const lista = document.getElementById(input.getAttribute('aria-controls') || '');
        return {
            rol: input.getAttribute('role'),
            lista: lista ? lista.classList.contains('nx-sugerencias') : false,
            opciones: lista ? Array.from(lista.querySelectorAll('[role="option"]')).map((o) => o.textContent.replace(/\s+/g, ' ').trim()) : []
        };
    }, inputSel);
}

try {
    await test('barra lateral: escribir un nombre sugiere al paciente (y su CIP)', async () => {
        await abrirFH(page, base + 'farmacia_dashboard_paciente.html', { waitUntil: 'load' });
        await page.waitForSelector('#patientSearch');
        const antes = await sugerencias('#patientSearch');
        assert.equal(antes.rol, 'combobox');
        assert.equal(antes.lista, true);
        await page.fill('#patientSearch', 'demo fh 002');
        await page.waitForFunction(() => document.querySelectorAll('#patientSearch-sugerencias [role="option"]').length > 0, null, { timeout: 5000 });
        const r = await sugerencias('#patientSearch');
        assert.equal(r.opciones.length, 1, JSON.stringify(r.opciones));
        assert.ok(/CIP-DEMO-FH-002/.test(r.opciones[0]) && /Paciente Demo FH-002/.test(r.opciones[0]), r.opciones[0]);
    });

    await test('barra lateral: escribir parte del CIP sugiere varios', async () => {
        await page.fill('#patientSearch', '');
        await page.fill('#patientSearch', 'CIP-DEMO-FH');
        await page.waitForFunction(() => document.querySelectorAll('#patientSearch-sugerencias [role="option"]').length >= 2, null, { timeout: 5000 });
    });

    await test('barra lateral: elegir una sugerencia abre Inicio con ese CIP', async () => {
        await page.fill('#patientSearch', 'demo fh 003');
        await page.waitForSelector('#patientSearch-sugerencias [role="option"]');
        await page.keyboard.press('ArrowDown');
        await Promise.all([
            page.waitForURL(/farmacia_index\.html/, { timeout: 10000 }),
            page.keyboard.press('Enter')
        ]);
        await page.waitForFunction(() => document.getElementById('fhCipInput') && document.getElementById('fhCipInput').value === 'CIP-DEMO-FH-003', null, { timeout: 10000 });
    });

    await test('barra lateral: Enter con un CIP escrito sin elegir sigue buscando por CIP', async () => {
        await abrirFH(page, base + 'farmacia_dashboard_paciente.html', { waitUntil: 'load' });
        await page.waitForSelector('#patientSearch');
        await page.fill('#patientSearch', 'CIP-DEMO-FH-001');
        await Promise.all([
            page.waitForURL(/farmacia_index\.html/, { timeout: 10000 }),
            page.press('#patientSearch', 'Enter')
        ]);
        await page.waitForFunction(() => document.getElementById('fhCipInput') && document.getElementById('fhCipInput').value === 'CIP-DEMO-FH-001', null, { timeout: 10000 });
    });

    await test('Inicio: #fhCipInput sugiere por nombre y al elegir rellena el CIP', async () => {
        await abrirFH(page, base + 'farmacia_index.html', { waitUntil: 'load' });
        await page.waitForSelector('#fhCipInput');
        assert.equal((await sugerencias('#fhCipInput')).rol, 'combobox');
        await page.fill('#fhCipInput', 'demo fh 004');
        await page.waitForSelector('#fhCipInput-sugerencias [role="option"]');
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.getElementById('fhCipInput').value === 'CIP-DEMO-FH-004', null, { timeout: 5000 });
    });

    await test('Inicio: Enter con CIP escrito a mano sigue buscando', async () => {
        await abrirFH(page, base + 'farmacia_index.html', { waitUntil: 'load' });
        await page.fill('#fhCipInput', 'CIP-DEMO-FH-001');
        await page.press('#fhCipInput', 'Enter');
        await page.waitForFunction(() => /CIP-DEMO-FH-001/.test(document.body.innerText) && !/Paciente no encontrado/i.test(document.getElementById('fhSearchStatus').textContent), null, { timeout: 10000 });
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_buscador_pacientes: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
