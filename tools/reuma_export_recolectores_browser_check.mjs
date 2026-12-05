#!/usr/bin/env node
// Qué comprueba (issue #1062, tramo 4): recolectores que no llegaban al Excel. Seguimiento recoge #dolorNocturno (col 106);
// ACR/EULAR de Primera visita (AR) lee #puntuacionACREULAR/#resultadoACREULAR y queda vacío si no se eligió ningún criterio
// (el «0» por defecto no es dato); RAPID3 Función/Dolor/Global en Primera visita (cols 194-196) sin «0.0» ni ocultos. Ausente ≠ NO.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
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




const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-2c-')), 'reuma_2c_sintetico.xlsx');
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
    await page.waitForFunction(() => window.HubTools && window.HubTools.form
        && typeof window.HubTools.form.recopilarDatosFormularioSeguimiento === 'function'
        && typeof window.generarFilaCSV_APs_Seguimiento === 'function', null, { timeout: 15000 });
}


async function elegirPatologia(p) {
    await page.evaluate((p) => {
        const s = document.getElementById('diagnosticoPrimario');
        s.value = p; s.dispatchEvent(new Event('change', { bubbles: true }));
    }, p);
}
const nombre = { ar: 'AR', les: 'LES', sjogren: 'SJOGREN', espa: 'EspA', aps: 'APs' };

try {
    await test('Seguimiento: #dolorNocturno marcado sale «SI» en la col 106; sin marcar, vacío', async () => {
        await abrir('seguimiento.html');
        const r = await page.evaluate(() => {
            const f = window.HubTools.form;
            const el = document.getElementById('dolorNocturno');
            const celda = () => window.generarFilaCSV_EspA_Seguimiento(f.recopilarDatosFormularioSeguimiento()).split('\t')[105];
            el.checked = false; const sin = celda();
            el.checked = true; const con = celda();
            return { sin, con };
        });
        assert.equal(r.sin, '');
        assert.equal(r.con, 'SI');
    });

    await test('ACR/EULAR (AR, Primera visita): sin criterios elegidos total y texto salen vacíos', async () => {
        await abrir('primera_visita.html');
        await elegirPatologia('ar');
        const d = await page.evaluate(() => window.HubTools.form.recopilarDatosFormulario());
        assert.equal(d.acrTotalResult, '');
        assert.equal(d.acrResultadoTexto, '');
    });

    await test('ACR/EULAR (AR, Primera visita): con criterios llegan puntuación y texto de #puntuacionACREULAR/#resultadoACREULAR', async () => {
        await abrir('primera_visita.html');
        await elegirPatologia('ar');
        await page.evaluate(() => {
            for (const [id, v] of [['acrArticulaciones', '3'], ['acrSerologia', '3'], ['acrReactantes', '1'], ['acrDuracion', '1']]) {
                const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });
        // Desde #1083 el total arranca vacío: se espera a que se pinte el 8.
        await page.waitForFunction(() => document.getElementById('puntuacionACREULAR').textContent === '8', null, { timeout: 5000 });
        const d = await page.evaluate(() => window.HubTools.form.recopilarDatosFormulario());
        assert.equal(d.acrTotalResult, '8');
        assert.match(d.acrResultadoTexto, /AR definida/);
        const fila = await page.evaluate(() => window.generarFilaCSV_AR_PrimeraVisita(window.HubTools.form.recopilarDatosFormulario()));
        assert.ok(fila.split('\t').includes('8'), 'la fila lleva el 8 del total ACR');
    });

    await test('RAPID3 (APs, Primera visita): Función/Dolor/Global en cols 194-196; «0.0» del HTML no es dato', async () => {
        await abrir('primera_visita.html');
        await elegirPatologia('aps');
        const celdas = () => page.evaluate(() => {
            const f = window.generarFilaCSV_APs_PrimeraVisita(window.HubTools.form.recopilarDatosFormulario()).split('\t');
            return f.slice(193, 196);
        });
        assert.deepEqual(await celdas(), ['', '', '']);
        await page.evaluate(() => {
            const sec = document.getElementById('rapid3Section'); sec.style.display = 'block'; sec.classList.remove('hidden', 'conditional-field-hidden');
            document.getElementById('rapid3Funcion').textContent = '3.3';
            document.getElementById('rapid3Dolor').textContent = '4.0';
            document.getElementById('rapid3Global').textContent = '2.5';
        });
        assert.deepEqual(await celdas(), ['3.3', '4.0', '2.5']);
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_export_recolectores: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
