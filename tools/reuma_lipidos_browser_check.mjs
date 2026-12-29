#!/usr/bin/env node
// tools/reuma_lipidos_browser_check.mjs
// Qué comprueba (issue #1064, Sil 05-12): colesterol total y triglicéridos (mg/dL, sin selector de unidad) en la
// analítica sanguínea de Primera visita y Seguimiento, junto a VSG; el recolector los devuelve como `colesterolTotal`
// y `trigliceridos`; el Excel pasa de 592 a 594 columnas con Colesterol_Total (593) y Trigliceridos (594) al final; desde #1069 la fila mide 646,
// en todas las patologías; la nota TXT los enseña («Colesterol total 210 mg/dL», «Triglicéridos 150 mg/dL»).
// Vacío = vacío (no se imputa 0). Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirCasoReuma } from './lib/pestana_reuma.mjs';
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
    const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'reuma_index.html';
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
const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-lipidos-')), 'reuma_lipidos_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: CIP, Nombre_Paciente: 'Sintetico Lipidos', Sexo: 'Mujer',
        Fecha_Visita: '2026-11-20', Diagnostico_Principal: 'espa' }]), 'ESPA');
    for (const hoja of ['APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
// Puerta de sesión en la MISMA pestaña (HANDOFF, «Bloques Ninguna»).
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
    await abrirCasoReuma(page, base + pagina);
    await page.waitForFunction(() => window.HubTools && window.HubTools.form && window.HubTools.export
        && typeof window.HubTools.export.generarNotaClinica === 'function'
        && typeof window.generarFilaCSV_EspA_PrimeraVisita === 'function', null, { timeout: 15000 });
    await page.selectOption('#diagnosticoPrimario', 'espa');
}
// Una sección plegada no tiene caja: se abre pulsando sus cabeceras (HANDOFF, «Secciones cerradas»).
async function abrirSecciones(sel) {
    await page.evaluate((s) => {
        let el = document.querySelector(s);
        while (el) {
            const sec = el.closest('.collapsible-section');
            if (!sec) break;
            const h = sec.querySelector(':scope > .collapsible-header');
            if (h && !h.classList.contains('active')) h.click();
            el = sec.parentElement;
        }
    }, sel);
    await page.waitForTimeout(700);
    if (await page.locator('#labHemograma:not([open])').count()) {
        await page.locator('#labHemograma > summary').click();
    }
}
import { COLUMNAS_EXPORT_REUMA } from './reuma_columnas_del_codigo.mjs';
const TOTAL = COLUMNAS_EXPORT_REUMA;
const FILAS = {
    primera: ['recopilarDatosFormulario', ['generarFilaCSV_EspA_PrimeraVisita', 'generarFilaCSV_AR_PrimeraVisita', 'generarFilaCSV_APs_PrimeraVisita',
        'generarFilaCSV_LES_PrimeraVisita', 'generarFilaCSV_SJOGREN_PrimeraVisita']],
    seguimiento: ['recopilarDatosFormularioSeguimiento', ['generarFilaCSV_EspA_Seguimiento', 'generarFilaCSV_AR_Seguimiento', 'generarFilaCSV_APs_Seguimiento',
        'generarFilaCSV_LES_Seguimiento', 'generarFilaCSV_SJOGREN_Seguimiento']]
};

async function visita(nombre, pagina) {
    const [recolector, generadores] = FILAS[nombre];
    await test(`${nombre}: campos Colesterol total y Triglicéridos (mg/dL) en la analítica, junto a VSG`, async () => {
        await abrir(pagina);
        const info = await page.evaluate(() => ['colesterolTotal', 'trigliceridos'].map((id) => {
            const el = document.getElementById(id);
            if (!el) return null;
            const et = document.querySelector(`label[for="${id}"]`);
            return { tipo: el.type, min: el.min, step: el.step, clase: el.className, etiqueta: et && et.textContent.trim(),
                enCampo: !!(et && el.closest('.nx-campo') && el.closest('.nx-campo') === et.closest('.nx-campo')),
                junto: el.closest('.pruebas-apartado') === document.getElementById('vsgValue').closest('.pruebas-apartado') };
        }));
        assert.ok(info[0], 'falta #colesterolTotal');
        assert.ok(info[1], 'falta #trigliceridos');
        assert.equal(info[0].etiqueta, 'Colesterol total · mg/dL');
        assert.equal(info[1].etiqueta, 'Triglicéridos · mg/dL');
        for (const f of info) {
            assert.equal(f.tipo, 'number');
            assert.equal(f.min, '0');
            assert.equal(f.step, 'any');
            assert.ok(f.clase.includes('nx-campo__control'), 'falta nx-campo__control');
            assert.equal(f.enCampo, true, 'etiqueta y control en el mismo nx-campo');
            assert.equal(f.junto, true, 'en el mismo apartado de Analítica Sanguínea que VSG');
        }
        for (const dx of ['les', 'sjogren', 'ar']) {
            await page.selectOption('#diagnosticoPrimario', dx);
            await abrirSecciones('#colesterolTotal');
            assert.ok(await page.isVisible('#colesterolTotal'), 'visible en ' + dx);
            assert.ok(await page.isVisible('#trigliceridos'), 'visible en ' + dx);
        }
        await page.selectOption('#diagnosticoPrimario', 'espa');
    });

    await test(`${nombre}: recolector y Excel (${TOTAL} columnas; 593 Colesterol_Total, 594 Trigliceridos) en las 5 patologías`, async () => {
        await abrirSecciones('#colesterolTotal');
        await page.fill('#colesterolTotal', '210');
        await page.fill('#trigliceridos', '150');
        const r = await page.evaluate(([rec, gens]) => {
            const d = window.HubTools.form[rec]();
            const filas = gens.map((g) => window[g](d).split('\t'));
            const vacias = gens.map((g) => window[g]({ ...d, colesterolTotal: '', trigliceridos: '' }).split('\t'));
            const h = window.HubTools.export.FINAL_V2_EXPORT_HEADERS;
            return { d: [d.colesterolTotal, d.trigliceridos], n: window.HubTools.export.FINAL_V2_EXPORT_COLUMN_COUNT,
                h: h.slice(371, 374), largos: filas.map((f) => f.length), fin: filas.map((f) => f.slice(592, 594)), previa: filas[0][591],
                finVacias: vacias.map((f) => f.slice(592, 594)), largosVacias: vacias.map((f) => f.length) };
        }, [recolector, generadores]);
        assert.deepEqual(r.d, ['210', '150']);
        assert.equal(r.n, TOTAL);
        assert.deepEqual(r.h, ['BASFI_Result', 'Colesterol_Total', 'Trigliceridos']);
        assert.deepEqual(r.largos, Array(5).fill(TOTAL));
        assert.deepEqual(r.fin, Array(5).fill(['210', '150']));
        assert.deepEqual(r.largosVacias, Array(5).fill(TOTAL));
        assert.deepEqual(r.finVacias, Array(5).fill(['', '']), 'vacío = vacío, sin 0');
    });

    await test(`${nombre}: nota TXT con colesterol total y triglicéridos (EspA y LES); vacíos no salen`, async () => {
        const n = await page.evaluate((rec) => {
            const d = window.HubTools.form[rec]();
            const nota = (extra) => window.HubTools.export.generarNotaClinica({ ...d, ...extra });
            return { espa: nota({ diagnosticoPrimario: 'espa' }), les: nota({ diagnosticoPrimario: 'les' }) };
        }, recolector);
        await page.fill('#colesterolTotal', '');
        await page.fill('#trigliceridos', '');
        n.vacio = await page.evaluate(rec => window.HubTools.export.generarNotaClinica(window.HubTools.form[rec]()), recolector);
        for (const k of ['espa', 'les']) {
            assert.ok(n[k].includes('Colesterol total 210 mg/dL'), `${k}: falta «Colesterol total 210 mg/dL»`);
            assert.ok(n[k].includes('Triglicéridos 150 mg/dL'), `${k}: falta «Triglicéridos 150 mg/dL»`);
        }
        assert.ok(!/Colesterol total|Triglicéridos/.test(n.vacio), 'sin valores no debe salir la línea');
    });
}

try {
    await visita('primera', 'primera_visita.html');
    await visita('seguimiento', 'seguimiento.html');

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_lipidos: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
