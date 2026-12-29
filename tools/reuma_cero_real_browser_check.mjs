#!/usr/bin/env node
// Check de navegador — Reuma: 0 real ≠ vacío (#1083) y categoría BASFI en pantalla (#1085).
// Qué comprueba: los desplegables de HAQ, MDHAQ, ESSDAI y ACR/EULAR arrancan vacíos; SLEDAI-2K tiene botón «Sin actividad» (0 real);
// los ítems SLEDAI sin contestar salen ND en el Excel; la nota TXT enseña un índice rellenado aunque valga 0 y omite el vacío;
// el panel distingue vacío de 0; el BASFI muestra su categoría (cortes de hubTools: <4 buena, 4-6 moderada, >6 limitada).
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import fs, { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIP = 'SYN-REU-0831';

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
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-cero-real-')), 'reuma_cero_real_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    for (const hoja of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: hoja === 'LES' ? CIP : 'SYN-000-000', Sexo: 'Mujer', Fecha_Visita: '2026-11-20' }]), hoja);
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
// La puerta de sesión se pasa en la MISMA pestaña (HANDOFF, #1071).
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
async function abrir(pagina, patologia) {
    if (!puertaPasada) await pasarPuerta();
    await page.goto(base + pagina, { waitUntil: 'load' });
    await page.waitForFunction(() => window.HubTools && window.HubTools.form
        && typeof window.HubTools.form.recopilarDatosFormulario === 'function'
        && typeof window.generarFilaCSV_LES_PrimeraVisita === 'function', null, { timeout: 15000 });
    const descartar = page.getByRole('button', { name: 'Descartar borrador', exact: true });
    if (await descartar.isVisible()) {
        await Promise.all([page.waitForEvent('load'), descartar.click()]);
    }
    await page.selectOption('#diagnosticoPrimario', patologia);
}
async function cambiarPatologia(patologia) {
    await page.selectOption('#diagnosticoPrimario', patologia);
    await page.waitForTimeout(200);
}
// Una sección plegada no tiene caja: se abre pulsando sus cabeceras.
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
}
const valoresSelect = (sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((el) => el.value), sel);
async function elegir(sel, valor) {
    await page.evaluate(([s, v]) => {
        document.querySelectorAll(s).forEach((el) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); });
    }, [sel, valor]);
    await page.waitForTimeout(150);
}
const RECOLECTOR = { primera: 'recopilarDatosFormulario', seguimiento: 'recopilarDatosFormularioSeguimiento' };
const SUFIJO = { primera: 'PrimeraVisita', seguimiento: 'Seguimiento' };
// Columna del Excel por nombre: 220 columnas base + cabeceras V2 expuestas.
const columna = (fila, nombre) => page.evaluate(([f, n]) => {
    const i = window.HubTools.export.FINAL_V2_EXPORT_HEADERS.indexOf(n);
    return i < 0 ? 'SIN_COLUMNA' : f[220 + i];
}, [fila, nombre]);
const filaExcel = (nombre, generador) => page.evaluate(([rec, gen]) => window[gen](window.HubTools.form[rec]()).split('\t'), [RECOLECTOR[nombre], generador]);

async function visita(nombre, pagina) {
    const rec = RECOLECTOR[nombre];
    const pv = nombre === 'primera';

    await test(`${nombre}: formulario sin tocar → la nota no inventa ningún índice a 0`, async () => {
        const CERO = /(SLEDAI-2K|SLICC\/ACR SDI|ESSDAI|ESSPRI|PASI|BSA|HAQ|BASDAI|BASFI|ASDAS\S*|DAPSA|DAS28\S*|CDAI|SDAI|ACR\/EULAR\S*|RAPID3|EVA [a-zéá ]+|Actividad global [a-zéá]+):? 0([,.]0+)?\b/;
        for (const pat of ['ar', 'aps', 'espa', 'les', 'sjogren']) {
            await abrir(pagina, pat);
            const nota = await page.evaluate((r) => window.HubTools.export.generarNotaClinica(window.HubTools.form[r]()), rec);
            const m = CERO.exec(nota);
            assert.equal(m && m[0], null, `${pat}: «${m && m[0]}» en la nota sin rellenar nada`);
        }
    });

    await test(`${nombre}: HAQ y MDHAQ arrancan vacíos (opción «—»), no en 0`, async () => {
        await abrir(pagina, 'ar');
        const haq = await valoresSelect('select.haq-score');
        const mdhaq = await valoresSelect('select.mdhaq-select');
        assert.equal(haq.length, 8);
        assert.equal(mdhaq.length, 10);
        assert.ok(haq.every((v) => v === ''), 'HAQ: ' + haq.join(','));
        assert.ok(mdhaq.every((v) => v === ''), 'MDHAQ: ' + mdhaq.join(','));
        const primera = await page.evaluate(() => document.querySelector('select.haq-score option').textContent.trim());
        assert.equal(primera, '—');
        const d = await page.evaluate((r) => window.HubTools.form[r](), rec);
        assert.equal(d.haqVestirse, '');
        assert.equal(String(d.haqTotal || '').trim(), '', 'HAQ sin rellenar: total vacío');
    });

    await test(`${nombre}: HAQ con las 8 respuestas en 0 da un 0 real`, async () => {
        await abrirSecciones('select.haq-score');
        await elegir('select.haq-score', '0');
        const d = await page.evaluate((r) => window.HubTools.form[r](), rec);
        assert.notEqual(String(d.haqTotal).trim(), '');
        assert.equal(Number(String(d.haqTotal).replace(',', '.')), 0);
    });

    if (pv) {
        await test('primera: ACR/EULAR arranca vacío; total solo con los 4 criterios elegidos (0 real incluido)', async () => {
            await abrir(pagina, 'ar');
            assert.ok((await valoresSelect('select.criterio-acr-select')).every((v) => v === ''));
            assert.equal((await page.textContent('#puntuacionACREULAR')).trim(), '');
            assert.equal((await page.textContent('#resultadoACREULAR')).trim(), '');
            await abrirSecciones('#acrArticulaciones');
            for (const id of ['acrArticulaciones', 'acrSerologia', 'acrReactantes']) await elegir('#' + id, '0');
            assert.equal((await page.textContent('#puntuacionACREULAR')).trim(), '', 'faltan criterios: sin total');
            await elegir('#acrDuracion', '0');
            assert.equal((await page.textContent('#puntuacionACREULAR')).trim(), '0');
            assert.equal((await page.textContent('#resultadoACREULAR')).trim(), 'No clasifica como AR (<6)');
            const d = await page.evaluate((r) => window.HubTools.form[r](), rec);
            assert.equal(String(d.acrTotalResult).trim(), '0');
        });

        await test('primera: ESSDAI arranca vacío; sin tocar no hay resultado y el Excel no dice 0', async () => {
            await cambiarPatologia('sjogren');
            const v = await valoresSelect('select.essdai-domain');
            assert.equal(v.length, 12);
            assert.ok(v.every((x) => x === ''), 'ESSDAI: ' + v.join(','));
            const fila = await filaExcel(nombre, 'generarFilaCSV_SJOGREN_PrimeraVisita');
            assert.equal(await columna(fila, 'ESSDAI_Result'), '');
            assert.equal(await columna(fila, 'essdaiConstitutional'), 'ND');
            await abrirSecciones('#essdaiConstitutional');
            await elegir('select.essdai-domain', '0');
            assert.equal(await page.inputValue('#essdaiResult'), '0', 'los 12 dominios en 0: ESSDAI 0 real');
        });
    }

    await test(`${nombre}: SLEDAI-2K con botón «Sin actividad» en un bloque nx-bloque`, async () => {
        await abrir(pagina, 'les');
        const b = await page.evaluate(() => {
            const bloque = document.querySelector('[data-nx-bloque="sledai"]');
            const boton = bloque && bloque.querySelector('.nx-bloque__cabecera .nx-bloque__ninguna');
            return { bloque: !!bloque, nxBloque: bloque && bloque.classList.contains('nx-bloque'),
                criterios: bloque ? bloque.querySelectorAll('select.sledai-item').length : 0,
                texto: boton && boton.childNodes[1] && boton.childNodes[1].textContent.trim(),
                clases: boton && boton.className, tipo: boton && boton.type };
        });
        assert.equal(b.bloque, true, 'falta [data-nx-bloque="sledai"]');
        assert.equal(b.nxBloque, true);
        assert.equal(b.criterios, 24, 'los 24 criterios dentro del bloque');
        assert.equal(b.texto, 'Sin actividad');
        assert.equal(b.tipo, 'button');
        assert.ok(b.clases.includes('nx-boton--secundario') && b.clases.includes('nx-boton--pequeno'));
    });

    await test(`${nombre}: SLEDAI distingue cero, criterios pendientes y confirmación de ausencias`, async () => {
        await abrirSecciones('#sledaiSeizure');
        assert.equal(await page.inputValue('#sledai2kResult'), '');
        let fila = await filaExcel(nombre, 'generarFilaCSV_LES_' + SUFIJO[nombre]);
        assert.equal(await columna(fila, 'SLEDAI_2K'), '');
        assert.equal(await columna(fila, 'sledaiFever'), 'ND', 'ítem sin contestar: ND, no NO');

        await page.click('[data-nx-bloque="sledai"] .nx-bloque__ninguna');
        await page.waitForTimeout(200);
        assert.equal(await page.inputValue('#sledai2kResult'), '0');
        const d = await page.evaluate((r) => window.HubTools.form[r](), rec);
        assert.equal((d.ninguna || {}).sledai, 'SI');
        fila = await filaExcel(nombre, 'generarFilaCSV_LES_' + SUFIJO[nombre]);
        assert.equal(await columna(fila, 'SLEDAI_2K'), '0');
        assert.equal(await columna(fila, 'sledaiFever'), 'NO');

        await page.click('[data-nx-bloque="sledai"] .nx-bloque__ninguna');
        assert.equal(await page.getAttribute('[data-nx-bloque="sledai"] .nx-bloque__ninguna', 'aria-pressed'), 'false');
        assert.equal(await page.inputValue('#sledai2kResult'), '');

        await page.selectOption('#sledaiFever', 'SI');
        await page.selectOption('#sledaiArthritis', 'NO');
        assert.equal(await page.inputValue('#sledai2kResult'), '');
        fila = await filaExcel(nombre, 'generarFilaCSV_LES_' + SUFIJO[nombre]);
        assert.equal(await columna(fila, 'SLEDAI_2K'), '');
        assert.equal(await columna(fila, 'sledaiFever'), 'SI');
        assert.equal(await columna(fila, 'sledaiArthritis'), 'NO');
        assert.equal(await columna(fila, 'sledaiSeizure'), 'ND');
        const nota = await page.evaluate(r => {
            const datos = window.HubTools.form[r]();
            return window.HubTools.export.generarNotaClinica(datos);
        }, rec);
        assert.ok(nota.includes('SLEDAI-2K pendiente'), 'la nota distingue un índice pendiente de cero');

        await page.click('#sledaiConfirmarResto');
        assert.equal(await page.inputValue('#sledai2kResult'), '1');
        fila = await filaExcel(nombre, 'generarFilaCSV_LES_' + SUFIJO[nombre]);
        assert.equal(await columna(fila, 'SLEDAI_2K'), '1');
        assert.equal(await columna(fila, 'sledaiSeizure'), 'NO');

        await page.click('#sledaiConfirmarResto');
        assert.equal(await page.inputValue('#sledai2kResult'), '');
        fila = await filaExcel(nombre, 'generarFilaCSV_LES_' + SUFIJO[nombre]);
        assert.equal(await columna(fila, 'SLEDAI_2K'), '');
        assert.equal(await columna(fila, 'sledaiFever'), 'SI');
        assert.equal(await columna(fila, 'sledaiArthritis'), 'NO');
        assert.equal(await columna(fila, 'sledaiSeizure'), 'ND');
    });

    await test(`${nombre}: BASFI muestra su categoría (cortes del panel)`, async () => {
        await abrir(pagina, 'espa');
        await abrirSecciones('#basfiP1');
        const rellenar = async (v) => { for (let i = 0; i < 10; i++) await page.fill('#basfiP' + (i + 1), v[i] === null ? '' : String(v[i])); };
        const cat = async () => (await page.textContent('#basfiCategoria')).trim();
        const span = await page.evaluate(() => {
            const s = document.getElementById('basfiCategoria');
            return s && { clase: s.className, dentro: !!s.closest('#basfiSection') };
        });
        assert.ok(span, 'falta #basfiCategoria');
        assert.ok(span.clase.includes('indice-categoria'));
        assert.equal(span.dentro, true);
        await rellenar([1, 1, 1, 1, 1, 1, 1, 1, 1, 2]);
        assert.equal(await cat(), 'Buena funcionalidad');
        await rellenar([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        assert.equal(await cat(), 'Buena funcionalidad', 'BASFI 0 real también lleva categoría');
        await rellenar([4, 4, 4, 4, 4, 4, 4, 4, 4, 4]);
        assert.equal(await cat(), 'Funcionalidad moderada');
        await rellenar([6, 6, 6, 6, 6, 6, 6, 6, 6, 6]);
        assert.equal(await cat(), 'Funcionalidad moderada');
        await rellenar([7, 7, 7, 7, 7, 7, 7, 7, 7, 7]);
        assert.equal(await cat(), 'Funcionalidad limitada');
        await rellenar([7, 7, 7, null, 7, 7, 7, 7, 7, 7]);
        assert.equal(await cat(), '', 'incompleto: sin categoría');
    });
}

try {
    await test('panel: vacío no es 0 (SLEDAI-2K, ESSDAI, PASI)', async () => {
        await pasarPuerta();
        await page.fill('#patientId', CIP);
        await page.click('.nx-sugerencias__opcion[data-id="' + CIP + '"]:visible', { timeout: 5000 });
        await page.click('#btnVerDashboardCompleto', { timeout: 5000 });
        await page.waitForURL(/dashboard_paciente.html/);
        await page.waitForFunction(() => typeof window.getVisitMetric === 'function', null, { timeout: 15000 });
        const r = await page.evaluate(() => ({
            sledaiV: getVisitMetric({ sledai2kResult: '' }, 'sledai2k'), sledai0: getVisitMetric({ sledai2kResult: '0' }, 'sledai2k'),
            essdaiV: getVisitMetric({ essdaiResult: '' }, 'essdai'), essdai0: getVisitMetric({ essdaiResult: '0' }, 'essdai'),
            pasiV: getVisitMetric({ PASI_Score: '' }, 'pasi'), pasi0: getVisitMetric({ PASI_Score: '0' }, 'pasi')
        }));
        assert.deepEqual(r, { sledaiV: null, sledai0: 0, essdaiV: null, essdai0: 0, pasiV: null, pasi0: 0 });
    });

    await visita('primera', 'primera_visita.html');
    await visita('seguimiento', 'seguimiento.html');

    await test('nota TXT: índice rellenado sale aunque valga 0; vacío no sale', async () => {
        const n = await page.evaluate(() => {
            const nota = (d) => window.HubTools.export.generarNotaClinica(d);
            return {
                sledai0: nota({ diagnosticoPrimario: 'les', sledai2kResult: '0' }),
                sledaiV: nota({ diagnosticoPrimario: 'les', sledai2kResult: '' }),
                slicc0: nota({ diagnosticoPrimario: 'les', sliccAcrSdi: '0' }),
                essdai0: nota({ diagnosticoPrimario: 'sjogren', essdaiResult: '0' }),
                essdaiV: nota({ diagnosticoPrimario: 'sjogren', essdaiResult: '' }),
                pasi0: nota({ diagnosticoPrimario: 'aps', pasiScore: '0', haqTotal: '0.00' }),
                pasiV: nota({ diagnosticoPrimario: 'aps', pasiScore: '', haqTotal: '' }),
                basdai0: nota({ diagnosticoPrimario: 'espa', basdaiResult: '0.0' })
            };
        });
        assert.ok(n.sledai0.includes('SLEDAI-2K 0'), 'SLEDAI 0');
        assert.ok(!n.sledaiV.includes('SLEDAI-2K'), 'SLEDAI vacío');
        assert.ok(n.slicc0.includes('SLICC/ACR SDI 0'), 'SLICC 0');
        assert.ok(n.essdai0.includes('ESSDAI 0'), 'ESSDAI 0');
        assert.ok(!n.essdaiV.includes('ESSDAI'), 'ESSDAI vacío');
        assert.ok(n.pasi0.includes('PASI 0'), 'PASI 0');
        assert.ok(n.pasi0.includes('HAQ 0,00'), 'HAQ 0');
        assert.ok(!/PASI|HAQ/.test(n.pasiV), 'PASI/HAQ vacíos');
        assert.ok(n.basdai0.includes('BASDAI 0,0'), 'BASDAI 0');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_cero_real: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
