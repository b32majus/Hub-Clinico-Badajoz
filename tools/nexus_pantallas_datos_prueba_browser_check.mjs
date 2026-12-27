#!/usr/bin/env node
// tools/nexus_pantallas_datos_prueba_browser_check.mjs — issue #1141.
// Prueba rápida de pantallas: carga el Excel de prueba (Farmacia: libro Bridge de 20
// pacientes en la portada; Reuma: Excel demo por la puerta de sesión) y abre CADA
// pantalla en la misma pestaña. En cada una: sin errores de página, sin paciente
// precargado (ningún campo ni cabecera con un identificador de paciente) y el
// buscador lateral encuentra un paciente del Excel. Motivo: fallos vistos a mano
// por Sil el 06-12 y 09-12 que ninguna prueba avisó. Solo datos sintéticos.

import { identificarFH } from './lib/entrada_fh.mjs';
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


const LIBRO_FH = path.join(ROOT, 'templates/PROMueve_FH_Continuidad_DEMO.xlsx');
const LIBRO_REUMA = path.join(ROOT, 'data/Hub_Clinico_Maestro_V2_DEMO.xlsx');
// Identificadores de paciente de los dos Excel y de la demo interna.
const ID_PACIENTE = /\b(DEMO-CIP-[A-Z]{3}-\d{3}|FH-SYN-[A-Z]{3}-\d{3}|CIP-DEMO-[A-Z]{2,3}-\d{3}|(AR|ESP|APS|LES|SJOGREN)-20\d\d-\d{3})\b/;
const PANTALLAS_FH = ['farmacia_index.html', 'farmacia_validacion.html', 'farmacia_primera_visita.html',
    'farmacia_seguimiento.html', 'farmacia_dashboard_paciente.html', 'farmacia_dashboard_longitudinal.html',
    'farmacia_estadisticas.html', 'farmacia_actividad_servicio.html', 'farmacia_farmacos.html', 'farmacia_profesionales.html'];
const PANTALLAS_REUMA = ['primera_visita.html', 'seguimiento.html', 'dashboard_paciente.html',
    'dashboard_search.html', 'estadisticas.html', 'manage_professionals.html'];

let passed = 0;
const failures = [];
async function test(name, fn) {
    try { await fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${String(error.message).split('\n')[0].slice(0, 300)}`); }
}

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });

async function nuevaPestana() {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('dialog', (dialog) => dialog.accept());
    const errores = [];
    page.on('pageerror', (error) => errores.push(String(error)));
    page.on('console', (m) => { if (m.type() === 'error' && m.text().indexOf('Failed to load resource') === -1) errores.push(m.text()); });
    return { page, errores };
}

// Campos y cabeceras con un identificador de paciente = paciente precargado.
async function pacientePrecargado(page) {
    return page.evaluate((fuente) => {
        const re = new RegExp(fuente);
        const hallados = [];
        document.querySelectorAll('input, select, textarea').forEach((el) => {
            if (el.id === 'patientSearch' || el.type === 'file' || el.type === 'hidden') return;
            if (re.test(String(el.value || ''))) hallados.push('#' + (el.id || el.name || el.tagName) + '=' + el.value);
        });
        document.querySelectorAll('h1, h2, #patientIdBadge, #patientName, .nx-cabecera-paciente').forEach((el) => {
            const t = (el.textContent || '').trim();
            if (re.test(t)) hallados.push(el.tagName + (el.id ? '#' + el.id : '') + '=' + t.slice(0, 60));
        });
        return hallados;
    }, ID_PACIENTE.source);
}

// Escribe en el buscador lateral y devuelve el texto de las sugerencias.
async function sugerencias(page, texto) {
    const input = page.locator('#patientSearch');
    if (await input.count() === 0) return null;
    await input.click();
    await input.fill('');
    await input.pressSequentially(texto, { delay: 15 });
    await page.waitForTimeout(400);
    return page.evaluate(() => {
        const input = document.getElementById('patientSearch');
        const lista = document.getElementById(input.getAttribute('aria-controls') || '');
        return lista ? Array.from(lista.querySelectorAll('[role="option"]')).map((o) => o.textContent.replace(/\s+/g, ' ').trim()) : [];
    });
}

async function revisarPantalla(modulo, page, errores, pagina, buscar, esperado) {
    await test(`${modulo} ${pagina}: abre sin errores`, async () => {
        errores.length = 0;
        await page.goto(base + pagina, { waitUntil: 'load' });
        await page.waitForTimeout(800);
        assert.ok(new URL(page.url()).pathname.endsWith('/' + pagina), 'redirige a ' + page.url());
        assert.ok(errores.length === 0, 'errores: ' + JSON.stringify(errores.slice(0, 3)));
    });
    await test(`${modulo} ${pagina}: sin paciente precargado`, async () => {
        const hallados = await pacientePrecargado(page);
        assert.ok(hallados.length === 0, 'precargado: ' + JSON.stringify(hallados.slice(0, 4)));
    });
    await test(`${modulo} ${pagina}: el buscador encuentra un paciente del Excel`, async () => {
        const opciones = await sugerencias(page, buscar);
        assert.ok(opciones !== null, 'sin buscador lateral #patientSearch');
        assert.ok(opciones.some((t) => t.includes(esperado)), 'sugerencias: ' + JSON.stringify(opciones.slice(0, 5)));
    });
}

try {
    // ── Farmacia: el libro se carga una vez en la portada y viaja por las páginas (#1139).
    const fh = await nuevaPestana();
    await test('Farmacia: carga el libro de prueba en la portada', async () => {
        await fh.page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await fh.page.waitForFunction(() => !!window.FarmaciaDataImports, null, { timeout: 15000 });
        await identificarFH(fh.page, LIBRO_FH);
        await fh.page.waitForFunction(() => !!(window.FarmaciaDataImports.getBridgeReadModel && window.FarmaciaDataImports.getBridgeReadModel()), null, { timeout: 20000 });
    });
    for (const pagina of PANTALLAS_FH) await revisarPantalla('Farmacia', fh.page, fh.errores, pagina, 'DER-001', 'DER-001');
    // Abrir un paciente del libro como lo hace un enlace (puntero de sesión, #714): el panel lo encuentra.
    await test('Farmacia: el panel del paciente abre un paciente del libro', async () => {
        await fh.page.evaluate(() => window.FarmaciaPatientPointer.write({ cip: 'DEMO-CIP-DER-001', patologia: '' }));
        await fh.page.goto(base + 'farmacia_dashboard_paciente.html', { waitUntil: 'load' });
        await fh.page.waitForTimeout(1500);
        const vista = await fh.page.evaluate(() => ({
            badge: ((document.getElementById('patientIdBadge') || {}).textContent || '').trim(),
            titulo: ((document.querySelector('h1') || {}).textContent || '').trim(),
            resumen: ((document.getElementById('dashboardSummaryGrid') || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120)
        }));
        assert.equal(vista.badge, 'DEMO-CIP-DER-001', JSON.stringify(vista));
        assert.ok(!/no encontrado|ningún paciente/i.test(vista.titulo + ' ' + vista.resumen), JSON.stringify(vista));
    });

    // ── Reuma: puerta de sesión con el Excel demo y un profesional (misma pestaña, #1071).
    const re = await nuevaPestana();
    await test('Reuma: pasa la puerta con el Excel de prueba', async () => {
        await re.page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
        await re.page.setInputFiles('#gateExcelInput', LIBRO_REUMA);
        await re.page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
        const prof = await re.page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
        assert.ok(prof, 'el Excel no trae profesionales');
        await re.page.selectOption('#gateProfessionalSelect', prof);
        await re.page.click('#gateConfirmBtn');
        await re.page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    });
    for (const pagina of PANTALLAS_REUMA) await revisarPantalla('Reuma', re.page, re.errores, pagina, 'AR-2024-001', 'AR-2024-001');
} finally {
    await browser.close();
    server.close();
}

console.log(`nexus_pantallas_datos_prueba: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
