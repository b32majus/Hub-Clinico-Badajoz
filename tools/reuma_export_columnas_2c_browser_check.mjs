#!/usr/bin/env node
// Qué comprueba (issue #1062, tramo 2c): 45 columnas nuevas al final de la fila de Reuma (534 → 580; desde #1146 la fila mide 646) con lo que
// los formularios recogen y no llegaba al Excel: criterios ASAS/CASPAR sueltos, ayudas HAQ, psoriasis tópica y fototerapia,
// unidad de PCR, flexión cervical, apofisalgia, piel y ojos, otras exploraciones, dolor periférico, categoría DAPSA, estados
// prebiológicos, comorbilidades hidradenitis/esteatosis y «Sin cambios». Ausente ≠ NO. SLEDAI antiguo vacío (Sil, 04-12).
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
    await abrirCasoReuma(page, base + pagina);
    await page.waitForFunction(() => window.HubTools && window.HubTools.form
        && typeof window.HubTools.form.recopilarDatosFormularioSeguimiento === 'function'
        && typeof window.generarFilaCSV_APs_Seguimiento === 'function', null, { timeout: 15000 });
}


const NUEVAS = [
    'ASAS_Criterio_Inicio_Antes_40', 'ASAS_Criterio_Comienzo_Insidioso', 'ASAS_Criterio_Mejoria_Ejercicio',
    'ASAS_Criterio_No_Mejoria_Reposo', 'ASAS_Criterio_Dolor_Nocturno',
    'CASPAR_Psoriasis_Actual', 'CASPAR_Historia_Personal_Psoriasis', 'CASPAR_Historia_Familiar_Psoriasis',
    'CASPAR_Dactilitis', 'CASPAR_Distrofia_Ungueal', 'CASPAR_FR_Negativo', 'CASPAR_Formacion_Osea_Yuxtaarticular',
    'HAQ_Ayuda_Vestirse', 'HAQ_Ayuda_Levantarse', 'HAQ_Ayuda_Comer', 'HAQ_Ayuda_Caminar',
    'HAQ_Ayuda_Higiene', 'HAQ_Ayuda_Alcanzar', 'HAQ_Ayuda_Prension', 'HAQ_Ayuda_Actividades',
    'Psoriasis_Topico_1', 'Psoriasis_Topico_Dosis_1', 'Psoriasis_Topico_2', 'Psoriasis_Topico_Dosis_2',
    'Psoriasis_Topico_3', 'Psoriasis_Topico_Dosis_3',
    'Psoriasis_Fototerapia_1', 'Psoriasis_Fototerapia_Dosis_1', 'Psoriasis_Fototerapia_2', 'Psoriasis_Fototerapia_Dosis_2',
    'Psoriasis_Fototerapia_3', 'Psoriasis_Fototerapia_Dosis_3',
    'PCR_Unidad', 'Flexion_Cervical', 'Apofisalgia', 'Hallazgos_Piel_Ojos', 'Otras_Exploraciones',
    'Dolor_Periferico_Descripcion', 'DAPSA_Categoria', 'Estado_Prebiologico_Analitica',
    'Estado_Prebiologico_Medicina_Preventiva', 'Comorbilidad_Hidradenitis', 'Comorbilidad_Esteatosis',
    'Sin_Cambios_Manifestaciones', 'Sin_Cambios_Comorbilidades'
];
import { COLUMNAS_EXPORT_REUMA } from './reuma_columnas_del_codigo.mjs';
const TOTAL = COLUMNAS_EXPORT_REUMA;

// Recoge con el recolector de la pantalla, genera la fila y devuelve {cabecera: celda} de las columnas nuevas
// (más la longitud de la fila, la columna 366 de SLEDAI antiguo y las comorbilidades 115-122).
async function filaNuevas(pantalla, patologia, extra) {
    return page.evaluate(([pantalla, patologia, nuevas, extra]) => {
        const f = window.HubTools.form;
        const d = pantalla === 'seguimiento' ? f.recopilarDatosFormularioSeguimiento() : f.recopilarDatosFormulario();
        Object.assign(d, extra || {});
        // Fila completa (base + bloques del final), la misma que copia el botón de exportar.
        const nombre = { ar: 'AR', les: 'LES', sjogren: 'SJOGREN', espa: 'EspA', aps: 'APs' }[patologia];
        const fila = window['generarFilaCSV_' + nombre + (pantalla === 'seguimiento' ? '_Seguimiento' : '_PrimeraVisita')](d).split('\t');
        const h = window.HubTools.export.FINAL_V2_EXPORT_HEADERS;
        const celdas = {};
        for (const n of nuevas) { const i = h.indexOf(n); celdas[n] = i < 0 ? '<sin cabecera>' : (fila[220 + i] ?? '<fuera de fila>'); }
        return { celdas, longitud: fila.length, sledai: fila[365], comorb: fila.slice(114, 122) };
    }, [pantalla, patologia, NUEVAS, extra]);
}
async function elegirPatologia(p) {
    await page.evaluate((p) => {
        const s = document.getElementById('diagnosticoPrimario');
        s.value = p; s.dispatchEvent(new Event('change', { bubbles: true }));
    }, p);
}
function soloVacias(celdas, salvo = {}) {
    for (const n of NUEVAS) assert.equal(celdas[n], n in salvo ? salvo[n] : '', n);
}
const NA_ASAS_CASPAR = Object.fromEntries(NUEVAS.slice(0, 12).map((n) => [n, 'NA']));

try {
    await test('cabeceras: 646 columnas y las 45 nuevas al final, en este orden', async () => {
        await abrir('primera_visita.html');
        const r = await page.evaluate(() => ({
            n: window.HubTools.export.FINAL_V2_EXPORT_COLUMN_COUNT,
            h: window.HubTools.export.FINAL_V2_EXPORT_HEADERS
        }));
        assert.equal(r.n, TOTAL);
        assert.equal(r.h.length, TOTAL - 220);
        assert.deepEqual(r.h.slice(-112, -67), NUEVAS);
        assert.equal(r.h[r.h.length - 67], "Codigo_CIE10", "la 580 es Codigo_CIE10 (#1034); detrás van Fecha_Nacimiento y BASFI (#1074/#1075), lípidos (#1064) y previos (#1146)");
        assert.equal(r.h[533 - 220], 'MDA_Criterios_Cumplidos', 'la 534 sigue siendo MDA');
    });

    await test('Primera visita vacía: las nuevas salen vacías (ASAS/CASPAR «NA» fuera de EspA/APs), 646 en las 5 patologías', async () => {
        await abrir('primera_visita.html');
        for (const p of ['espa', 'aps', 'ar', 'les', 'sjogren']) {
            await elegirPatologia(p);
            const r = await filaNuevas('primera', p);
            assert.equal(r.longitud, TOTAL, p + ' longitud');
            soloVacias(r.celdas, { ...(p === 'espa' || p === 'aps' ? {} : NA_ASAS_CASPAR), ...(p === 'aps' ? {} : { DAPSA_Categoria: 'NA' }) });
        }
    });

    await test('Primera visita EspA: ASAS sueltos, metrología, exploración, PCR, prebiológico y comorbilidades llegan', async () => {
        await abrir('primera_visita.html');
        await elegirPatologia('espa');
        await page.evaluate(() => {
            document.getElementById('lumbalgia3meses').checked = true;
            for (const v of ['1', '3', '5']) document.querySelector('.criterio-asas[value="' + v + '"]').checked = true;
            const pon = (id, v) => { const el = document.getElementById(id); el.value = v; };
            pon('flexionCervical', '2.5');
            document.querySelector('input[name="apofisalgia"]').checked = true;
            pon('hallazgosPielOjos', 'uveitis sintetica previa');
            pon('otrasExploraciones', 'exploracion sintetica');
            pon('descripcionDolorPeriferico', 'dolor sintetico en tobillo');
            pon('pcrUnit', 'mg/dL');
            pon('estadoPrebiologicoAnalitica', 'OK');
            pon('estadoPrebiologicoMedicinaPreventiva', 'SOLICITADA_PENDIENTE');
            document.querySelector('[data-nx-bloque="comorbilidad"] .toggle-btn[data-value="hidradenitis"]').click();
        });
        const r = await filaNuevas('primera', 'espa');
        soloVacias(r.celdas, {
            ASAS_Criterio_Inicio_Antes_40: 'SI', ASAS_Criterio_Mejoria_Ejercicio: 'SI', ASAS_Criterio_Dolor_Nocturno: 'SI',
            Flexion_Cervical: '2.5', Apofisalgia: 'SI', Hallazgos_Piel_Ojos: 'uveitis sintetica previa',
            Otras_Exploraciones: 'exploracion sintetica', Dolor_Periferico_Descripcion: 'dolor sintetico en tobillo',
            PCR_Unidad: 'mg/dL', Estado_Prebiologico_Analitica: 'OK', Estado_Prebiologico_Medicina_Preventiva: 'SOLICITADA_PENDIENTE',
            DAPSA_Categoria: 'NA', // #1160: el DAPSA no aplica fuera de APs
            // bloque respondido: la no marcada sale NO, como el resto de comorbilidades
            Comorbilidad_Hidradenitis: 'SI', Comorbilidad_Esteatosis: 'NO'
        });
        assert.deepEqual(r.comorb, Array(8).fill('NO').map((x, i) => (i === 7 ? '' : x)), 'HTA..gota (gota solo en APs: vacía)');
    });

    await test('Primera visita APs: CASPAR sueltos, ayudas HAQ, psoriasis tópica y fototerapia, DAPSA', async () => {
        await abrir('primera_visita.html');
        await elegirPatologia('aps');
        await page.evaluate(() => {
            const caspar = [...document.querySelectorAll('.criterio-caspar')];
            caspar[0].checked = true; caspar[5].checked = true;
            for (const c of ['2', '8']) document.querySelector('.haq-aid[data-category="' + c + '"]').checked = true;
            const pon = (id, v) => { const el = document.getElementById(id); el.value = v; };
            pon('psoriasisTopicoSelect', 'Análogos Vitamina D'); pon('psoriasisTopicoDose', '1 aplicacion sintetica');
            pon('psoriasisFototerapiaSelect', 'PUVA'); pon('psoriasisFototerapiaDose', '2 sesiones sinteticas');
            document.getElementById('dapsaCategoria').textContent = 'Actividad baja';
        });
        const r = await filaNuevas('primera', 'aps');
        soloVacias(r.celdas, {
            CASPAR_Psoriasis_Actual: 'SI', CASPAR_FR_Negativo: 'SI', HAQ_Ayuda_Levantarse: 'SI', HAQ_Ayuda_Actividades: 'SI',
            Psoriasis_Topico_1: 'Análogos Vitamina D', Psoriasis_Topico_Dosis_1: '1 aplicacion sintetica',
            Psoriasis_Fototerapia_1: 'PUVA', Psoriasis_Fototerapia_Dosis_1: '2 sesiones sinteticas',
            DAPSA_Categoria: 'Actividad baja'
        });
    });

    await test('Primera visita: «Ninguna» en comorbilidades pone NO también en hidradenitis y esteatosis', async () => {
        await abrir('primera_visita.html');
        await elegirPatologia('ar');
        await page.evaluate(() => document.querySelector('[data-nx-bloque="comorbilidad"] .nx-bloque__ninguna').click());
        const r = await filaNuevas('primera', 'ar');
        assert.equal(r.celdas.Comorbilidad_Hidradenitis, 'NO');
        assert.equal(r.celdas.Comorbilidad_Esteatosis, 'NO');
    });

    await test('Seguimiento: sin cambios, comorbilidades nuevas, ayudas HAQ, flexión, dolor, PCR y prebiológico llegan', async () => {
        await abrir('seguimiento.html');
        const vacio = await filaNuevas('seguimiento', 'aps');
        assert.equal(vacio.longitud, TOTAL);
        soloVacias(vacio.celdas);
        await page.evaluate(() => {
            document.getElementById('sinCambiosManifestaciones').checked = true;
            document.querySelector('[data-nx-bloque="comorbilidad"] .toggle-btn[data-value="esteatosis"]').click();
            document.querySelector('.haq-aid[data-category="5"]').checked = true;
            const pon = (id, v) => { const el = document.getElementById(id); el.value = v; };
            pon('flexionCervical', '3'); pon('descripcionDolorPeriferico', 'dolor sintetico en rodilla');
            pon('pcrUnit', 'mg/L'); pon('estadoPrebiologicoAnalitica', 'NO_SOLICITADA');
            document.getElementById('dapsaCategoria').textContent = 'Remisión';
        });
        const r = await filaNuevas('seguimiento', 'aps');
        soloVacias(r.celdas, {
            Sin_Cambios_Manifestaciones: 'SI', Comorbilidad_Hidradenitis: 'NO', Comorbilidad_Esteatosis: 'SI',
            HAQ_Ayuda_Higiene: 'SI', Flexion_Cervical: '3', Dolor_Periferico_Descripcion: 'dolor sintetico en rodilla',
            PCR_Unidad: 'mg/L', Estado_Prebiologico_Analitica: 'NO_SOLICITADA', DAPSA_Categoria: 'Remisión'
        });
    });

    await test('Seguimiento: el recolector conserva lo que ya devolvía (comentarios, próxima revisión, prebiológico)', async () => {
        await abrir('seguimiento.html');
        const claves = await page.evaluate(() => Object.keys(window.HubTools.form.recopilarDatosFormularioSeguimiento()));
        for (const c of ['comentariosAdicionales', 'fechaProximaRevision', 'observacionesPrebiologico']) assert.ok(claves.includes(c), 'falta ' + c);
    });

    await test('LES: la columna 366 (SLEDAI antiguo) sale vacía aunque llegue un sledaiResult (decisión de Sil, 04-12)', async () => {
        await abrir('primera_visita.html');
        await elegirPatologia('les');
        const r = await filaNuevas('primera', 'les', { sledaiResult: '12', SLEDAI: '12' });
        assert.equal(r.sledai, '');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_export_columnas_2c: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
