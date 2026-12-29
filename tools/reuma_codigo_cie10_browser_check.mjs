#!/usr/bin/env node
// Qué comprueba (issue #1034, carril «CIE-10 de Reuma», decisión de Sil 05-12): el código CIE-10-ES del diagnóstico
// principal, UNO FIJO por diagnóstico, (1) se ve bajo #diagnosticoPrimario en Primera visita y Seguimiento
// (p.nx-campo__ayuda «CIE-10: <código> (<nombre>)»), (2) sale en el Excel en UNA columna nueva al final
// (579 → 580, Codigo_CIE10; desde #1074/#1075 la fila mide 646 y el código sigue en la posición 580) y (3) en la nota TXT en una línea tras el diagnóstico. Sin diagnóstico → vacío, nunca se infiere.
// Una sola tabla: scripts/farmacia_codigos_patologia.js (la de Farmacia), con alias de las claves de Reuma.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirCasoReuma } from './lib/pestana_reuma.mjs';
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
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-cie10-')), 'reuma_cie10_sintetico.xlsx');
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
    await abrirCasoReuma(page, base + pagina);
    await page.waitForFunction(() => window.HubTools && window.HubTools.form
        && typeof window.HubTools.form.recopilarDatosFormularioSeguimiento === 'function'
        && typeof window.generarFilaCSV_APs_Seguimiento === 'function', null, { timeout: 15000 });
}


const CODIGOS = {
    ar: ['M06.9', 'Artritis reumatoide no especificada'],
    aps: ['L40.50', 'Artropatía psoriásica, no especificada'],
    espa: ['M45.9', 'Espondilitis anquilosante de localizaciones no especificadas de la columna vertebral'],
    les: ['M32.9', 'Lupus eritematoso sistémico no especificado'],
    sjogren: ['M35.00', 'Síndrome seco no especificado']
};
import { COLUMNAS_EXPORT_REUMA } from './reuma_columnas_del_codigo.mjs';
const TOTAL = COLUMNAS_EXPORT_REUMA;
const POS_CIE10 = 579; // posición (0) de Codigo_CIE10; tras ella van Fecha_Nacimiento + 11 de BASFI (#1074/#1075)
const GENERADOR = { ar: 'AR', les: 'LES', sjogren: 'SJOGREN', espa: 'EspA', aps: 'APs' };

async function elegirPatologia(p) {
    await page.evaluate((p) => {
        const s = document.getElementById('diagnosticoPrimario');
        s.value = p; s.dispatchEvent(new Event('change', { bubbles: true }));
    }, p);
}
async function textoAyuda() {
    const ayuda = page.locator('#codigoCie10Diagnostico');
    const texto = (await ayuda.textContent()).trim();
    if (texto) assert.ok(await ayuda.isVisible(), 'El código debe quedar visible en la cabecera');
    return texto;
}

try {
    for (const pagina of ['primera_visita.html', 'seguimiento.html']) {
        await test(`${pagina}: sin diagnóstico no hay código en pantalla`, async () => {
            await abrir(pagina);
            assert.equal(await textoAyuda(), '');
        });
        await test(`${pagina}: cada diagnóstico muestra «CIE-10: <código> (<nombre>)» y al vaciar desaparece`, async () => {
            await abrir(pagina);
            for (const [p, [codigo, nombre]] of Object.entries(CODIGOS)) {
                await elegirPatologia(p);
                assert.equal(await textoAyuda(), `CIE-10: ${codigo} (${nombre})`, p);
            }
            await elegirPatologia('');
            assert.equal(await textoAyuda(), '');
        });
    }

    for (const pantalla of ['primera', 'seguimiento']) {
        await test(`${pantalla}: Excel con 646 columnas; la 580 es Codigo_CIE10 con el código de cada diagnóstico`, async () => {
            await abrir(pantalla === 'primera' ? 'primera_visita.html' : 'seguimiento.html');
            const h = await page.evaluate(() => window.HubTools.export.FINAL_V2_EXPORT_HEADERS);
            assert.equal(h[POS_CIE10 - 220], 'Codigo_CIE10');
            assert.equal(h.filter((x) => x === 'Codigo_CIE10').length, 1);
            for (const [p, [codigo]] of Object.entries(CODIGOS)) {
                const fila = await page.evaluate(([pantalla, p, nombre]) => {
                    const f = window.HubTools.form;
                    const d = pantalla === 'seguimiento' ? f.recopilarDatosFormularioSeguimiento() : f.recopilarDatosFormulario();
                    d.diagnosticoPrimario = p;
                    return window['generarFilaCSV_' + nombre + (pantalla === 'seguimiento' ? '_Seguimiento' : '_PrimeraVisita')](d).split('\t');
                }, [pantalla, p, GENERADOR[p]]);
                assert.equal(fila.length, TOTAL, p);
                assert.equal(fila[POS_CIE10], codigo, p);
            }
        });
    }

    await test('nota TXT: «<nombre> (CIE-10 <código>)» en el apartado DIAGNÓSTICO; sin diagnóstico no hay código', async () => {
        await abrir('primera_visita.html');
        const notas = await page.evaluate(() => {
            const salida = {};
            for (const p of ['ar', 'aps', 'espa', 'les', 'sjogren', '']) {
                salida[p] = window.HubTools.export.generarNotaClinica({ diagnosticoPrimario: p, diagnosticoSecundario: 'Otro sintetico' }).split('\n');
            }
            return salida;
        });
        const NOMBRES_NOTA = { ar: 'Artritis reumatoide', aps: 'Artritis psoriásica', espa: 'Espondiloartritis axial', les: 'Lupus eritematoso sistémico', sjogren: 'Síndrome de Sjögren' };
        for (const [p, [codigo]] of Object.entries(CODIGOS)) {
            const lineas = notas[p];
            const i = lineas.indexOf('DIAGNÓSTICO');
            assert.ok(i >= 0, 'falta el apartado DIAGNÓSTICO en ' + p);
            assert.equal(lineas[i + 1], `${NOMBRES_NOTA[p]} (CIE-10 ${codigo}). Secundario: Otro sintetico.`, p);
        }
        assert.ok(!notas[''].some((l) => l.includes('CIE-10')), 'sin diagnóstico no hay línea de CIE-10');
    });

    await test('sin diagnóstico no se infiere: un valor desconocido da columna vacía', async () => {
        await abrir('primera_visita.html');
        const celdas = await page.evaluate(() => {
            const d = window.HubTools.form.recopilarDatosFormulario();
            d.diagnosticoPrimario = 'otra';
            const sinDiag = window.HubTools.export.generarFilaCSV_AR_PrimeraVisita(d).split('\t');
            return sinDiag[579];
        });
        assert.equal(celdas, '');
    });

    await test('una sola tabla: las páginas cargan scripts/farmacia_codigos_patologia.js con defer y Farmacia sigue resolviendo sus claves', async () => {
        await abrir('primera_visita.html');
        const r = await page.evaluate(() => ({
            defer: [...document.scripts].some((s) => (s.getAttribute('src') || '').startsWith('scripts/farmacia_codigos_patologia.js') && s.defer),
            ar: window.FarmaciaCodigosPatologia.buscar('AR').cie10,
            farm: window.FarmaciaCodigosPatologia.buscar('EspA radiográfica').cie10
        }));
        assert.equal(r.defer, true);
        assert.equal(r.ar, 'M06.9');
        assert.equal(r.farm, 'M45.9');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_codigo_cie10: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
