#!/usr/bin/env node
// tools/reuma_consulta_monografica_browser_check.mjs
// Qué comprueba (issue #1063, decisiones de Sil 07-12): código de consulta monográfica por centro.
// - Configuración del centro en modules/centroConfig.js: window.NexusCentro.consultaMonografica = null (Extremadura)
//   o { codigo: 'X-REU-SPA' } (Candelaria). Con null la casilla no aparece nunca.
// - Con código: casilla «Consulta monográfica (X-REU-SPA)» junto a «Diagnóstico Primario» (Primera visita y Seguimiento),
//   (dentro del mismo nx-campo, debajo del selector), visible solo en EspA/APs, MARCADA al entrar en EspA/APs desde otra patología o desde vacío; se puede desmarcar;
//   pasar de EspA a APs (o al revés) respeta lo elegido; F5 (borrador) respeta el desmarcado.
// - Recolector: datos.codigoConsulta = código si marcada, '' si no (o sin configuración).
// - Excel: columna 619 `Codigo_Consulta` (646 columnas; las 27 de previos van detrás, #1146): EspA/APs = código o vacío; AR/LES/Sjögren = NA.
// - La nota TXT no cambia (no incluye el código).
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirCasoReuma } from './lib/pestana_reuma.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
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

const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-consulta-')), 'reuma_consulta_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: CIP, Nombre_Paciente: 'Sintetico Consulta', Sexo: 'Mujer',
        Fecha_Visita: '2026-11-20', Diagnostico_Principal: 'espa' }]), 'ESPA');
    for (const hoja of ['APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

const CODIGO = 'X-REU-SPA';
import { COLUMNAS_EXPORT_REUMA } from './reuma_columnas_del_codigo.mjs';
const TOTAL = COLUMNAS_EXPORT_REUMA;
const CONFIG_CANARIAS = "window.NexusCentro = Object.freeze({ consultaMonografica: Object.freeze({ codigo: 'X-REU-SPA' }) });\n";
const FILAS = {
    primera: ['primera_visita.html', 'recopilarDatosFormulario', ['generarFilaCSV_EspA_PrimeraVisita', 'generarFilaCSV_APs_PrimeraVisita',
        'generarFilaCSV_AR_PrimeraVisita', 'generarFilaCSV_LES_PrimeraVisita', 'generarFilaCSV_SJOGREN_PrimeraVisita']],
    seguimiento: ['seguimiento.html', 'recopilarDatosFormularioSeguimiento', ['generarFilaCSV_EspA_Seguimiento', 'generarFilaCSV_APs_Seguimiento',
        'generarFilaCSV_AR_Seguimiento', 'generarFilaCSV_LES_Seguimiento', 'generarFilaCSV_SJOGREN_Seguimiento']]
};
const NA_SI_NO_ESPA_APS = (valor) => [valor, valor, 'NA', 'NA', 'NA'];

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const consoleErrors = [];

// Una sesión = un contexto con la puerta pasada en la MISMA pestaña (HANDOFF, «Bloques Ninguna»).
async function sesion(canarias) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    if (canarias) {
        await context.route(/\/modules\/centroConfig\.js(\?.*)?$/, (route) => route.fulfill({
            status: 200, contentType: 'text/javascript; charset=utf-8', body: CONFIG_CANARIAS }));
    }
    const page = await context.newPage();
    page.on('dialog', (dialog) => dialog.accept());
    page.on('console', (m) => { if (m.type() === 'error' && m.text().indexOf('Failed to load resource') === -1) consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => consoleErrors.push(String(e)));
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', workbookPath);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const prof = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    return { context, page };
}
async function esperar(page) {
    await page.waitForFunction(() => window.HubTools && window.HubTools.form && window.HubTools.export
        && typeof window.HubTools.export.generarNotaClinica === 'function'
        && typeof window.generarFilaCSV_EspA_PrimeraVisita === 'function', null, { timeout: 15000 });
}
async function abrir(page, pagina) {
    await abrirCasoReuma(page, base + pagina);
    await esperar(page);
}
async function estado(page) {
    return page.evaluate(() => {
        const el = document.getElementById('consultaMonografica');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { visible: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden', marcada: el.checked };
    });
}
async function exportar(page, recolector, generadores) {
    return page.evaluate(([rec, gens]) => {
        const d = window.HubTools.form[rec]();
        const filas = gens.map((g) => window[g](d).split('\t'));
        const h = window.HubTools.export.FINAL_V2_EXPORT_HEADERS;
        return { codigo: d.codigoConsulta, n: window.HubTools.export.FINAL_V2_EXPORT_COLUMN_COUNT,
            cabecera: h.slice(-29, -27), largos: filas.map((f) => f.length), col619: filas.map((f) => f[618]), col618: filas.map((f) => f[617]),
            nota: window.HubTools.export.generarNotaClinica(d) };
    }, [recolector, generadores]);
}

try {
    // ---- Extremadura: sin configuración, la casilla no aparece y la columna va vacía / NA ----
    const ext = await sesion(false);
    for (const [nombre, [pagina, rec, gens]] of Object.entries(FILAS)) {
        await test(`Extremadura ${nombre}: sin código de centro la casilla no aparece; 646 columnas, col 619 vacía en EspA/APs y NA en el resto`, async () => {
            await abrir(ext.page, pagina);
            const cfg = await ext.page.evaluate(() => window.NexusCentro && window.NexusCentro.consultaMonografica);
            assert.equal(cfg, null, 'modules/centroConfig.js debe dejar consultaMonografica = null en la versión común');
            for (const dx of ['espa', 'aps', 'ar']) {
                await ext.page.selectOption('#diagnosticoPrimario', dx);
                const e = await estado(ext.page);
                assert.ok(!e || !e.visible, 'la casilla no debe verse sin código de centro (' + dx + ')');
            }
            await ext.page.selectOption('#diagnosticoPrimario', 'espa');
            const r = await exportar(ext.page, rec, gens);
            assert.equal(r.codigo, '', 'datos.codigoConsulta vacío sin código de centro');
            assert.equal(r.n, TOTAL);
            assert.deepEqual(r.cabecera, ['Cambio_Biologico_Induccion_3', 'Codigo_Consulta']);
            assert.deepEqual(r.largos, Array(5).fill(TOTAL));
            assert.deepEqual(r.col619, NA_SI_NO_ESPA_APS(''));
        });
    }
    await ext.context.close();

    // ---- Candelaria: código X-REU-SPA configurado ----
    const can = await sesion(true);
    const page = can.page;
    for (const [nombre, [pagina, rec, gens]] of Object.entries(FILAS)) {
        await test(`Candelaria ${nombre}: casilla «Consulta monográfica (X-REU-SPA)» junto al diagnóstico, con la pieza nx-casilla`, async () => {
            await abrir(page, pagina);
            const info = await page.evaluate(() => {
                const el = document.getElementById('consultaMonografica');
                if (!el) return null;
                const casilla = el.closest('label.nx-casilla');
                const campo = el.closest('.nx-campo');
                const campoDx = document.getElementById('diagnosticoPrimario').closest('.nx-campo');
                return { tipo: el.type, texto: casilla && casilla.textContent.replace(/\s+/g, ' ').trim(),
                    junto: !!campo && campo === campoDx, despues: !!(el.compareDocumentPosition(document.getElementById('diagnosticoPrimario')) & Node.DOCUMENT_POSITION_PRECEDING), enlinea: el.hasAttribute('style') || (casilla && casilla.hasAttribute('style')) };
            });
            assert.ok(info, 'falta #consultaMonografica');
            assert.equal(info.tipo, 'checkbox');
            assert.equal(info.texto, 'Consulta monográfica (X-REU-SPA)');
            assert.equal(info.junto, true, 'dentro del mismo nx-campo que Diagnóstico Primario');
            assert.equal(info.despues, true, 'debajo del selector de diagnóstico');
            assert.equal(info.enlinea, false, 'sin estilos en línea');
        });

        await test(`Candelaria ${nombre}: oculta sin diagnóstico y en AR/LES/Sjögren; marcada al entrar en EspA/APs; desmarcable; EspA→APs respeta lo elegido`, async () => {
            await page.selectOption('#diagnosticoPrimario', '');
            let e = await estado(page);
            assert.equal(e.visible, false, 'sin diagnóstico no se ve');
            await page.selectOption('#diagnosticoPrimario', 'espa');
            e = await estado(page);
            assert.deepEqual(e, { visible: true, marcada: true }, 'EspA: visible y marcada');
            await page.uncheck('#consultaMonografica');
            await page.selectOption('#diagnosticoPrimario', 'aps');
            e = await estado(page);
            assert.deepEqual(e, { visible: true, marcada: false }, 'EspA→APs: respeta el desmarcado');
            for (const dx of ['ar', 'les', 'sjogren']) {
                await page.selectOption('#diagnosticoPrimario', dx);
                assert.equal((await estado(page)).visible, false, 'oculta en ' + dx);
            }
            await page.selectOption('#diagnosticoPrimario', 'aps');
            e = await estado(page);
            assert.deepEqual(e, { visible: true, marcada: true }, 'Sjögren→APs: vuelve marcada');
        });

        await test(`Candelaria ${nombre}: recolector y Excel (646; col 619 X-REU-SPA o vacía en EspA/APs, NA en el resto); la nota TXT no lo incluye`, async () => {
            await page.selectOption('#diagnosticoPrimario', 'espa');
            let r = await exportar(page, rec, gens);
            assert.equal(r.codigo, CODIGO);
            assert.deepEqual(r.largos, Array(5).fill(TOTAL));
            assert.deepEqual(r.col619, NA_SI_NO_ESPA_APS(CODIGO));
            assert.ok(!r.nota.includes(CODIGO), 'la nota TXT no lleva el código');
            await page.uncheck('#consultaMonografica');
            r = await exportar(page, rec, gens);
            assert.equal(r.codigo, '', 'desmarcada: vacío');
            assert.deepEqual(r.col619, NA_SI_NO_ESPA_APS(''), 'desmarcada: vacía en EspA/APs (no NO), NA en el resto');
            await page.check('#consultaMonografica');
        });
    }

    await test('Candelaria primera: tras F5 (borrador) la casilla desmarcada sigue desmarcada', async () => {
        await abrir(page, 'primera_visita.html');
        await page.selectOption('#diagnosticoPrimario', 'espa');
        await page.uncheck('#consultaMonografica');
        await page.waitForTimeout(1500);
        await page.reload({ waitUntil: 'load' });
        await page.getByRole('button', { name: 'Continuar visita', exact: true }).click();
        await esperar(page);
        await page.waitForFunction(() => document.getElementById('diagnosticoPrimario').value === 'espa', null, { timeout: 10000 });
        await page.waitForTimeout(500);
        assert.deepEqual(await estado(page), { visible: true, marcada: false });
    });
    await can.context.close();

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_consulta_monografica: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
