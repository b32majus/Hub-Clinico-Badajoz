#!/usr/bin/env node
// Check de navegador — Reuma: vía, inducción y propuesta de dosis/vía desde la
// presentación (issue #1069, decisiones de Sil 06-12 en el issue).
// - Plan (Primera visita) y cambio (Seguimiento): cada línea lleva «Vía»
//   (SC/IV/Oral/IM/Otra, como Farmacia); solo las de biológicos llevan
//   «¿Con inducción?» Sí/No/sin rellenar (sin rellenar = no consta, nunca No).
// - Al elegir una presentación se PROPONEN dosis y vía (vía solo si la AEMPS da
//   una única vía), editables: solo se sobrescribe un campo vacío o que sigue
//   con la propuesta anterior (regla `shouldApplyCatalogProposal` de Farmacia,
//   ahora en la pieza común `NexusBuscadorFarmacos`). La pauta NO se propone.
// - Export: 24 columnas al final (18 `<Grupo>_Via_N` + 6 `<Biologico>_Induccion_N`),
//   594 → 619. Solicitud FH: «· Vía: X» y «· Inducción: Sí/No» solo si constan.
// La AEMPS se simula con context.route. Solo datos sintéticos.

import { pestanaReuma } from './lib/pestana_reuma.mjs';
import assert from 'node:assert/strict';
import fs, { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));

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

// Libro Reuma sintético mínimo para pasar la puerta de sesión.
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-via-'));
const workbookPath = path.join(tempDir, 'reuma_via_synthetic.xlsx');
{
    const workbook = XLSX.utils.book_new();
    for (const sheetName of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), sheetName);
    }
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([
        { Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' },
    ]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
}

const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'],
    ['.svg', 'image/svg+xml'], ['.png', 'image/png'],
    ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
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

const GROUPS = ['Trat_Sistemico', 'Trat_FAME', 'Trat_Biologico', 'Cambio_Sistemico', 'Cambio_FAME', 'Cambio_Biologico'];
const EXPECTED_NEW_HEADERS = [];
GROUPS.forEach((group) => [1, 2, 3].forEach((slot) => EXPECTED_NEW_HEADERS.push(`${group}_Via_${slot}`)));
['Trat_Biologico', 'Cambio_Biologico'].forEach((group) => [1, 2, 3].forEach((slot) => EXPECTED_NEW_HEADERS.push(`${group}_Induccion_${slot}`)));
import { COLUMNAS_EXPORT_REUMA } from './reuma_columnas_del_codigo.mjs';
const EXPECTED_COLUMNS = COLUMNAS_EXPORT_REUMA;
const VIA_OPTIONS = ['', 'SC', 'IV', 'Oral', 'IM', 'Otra'];

// ---- AEMPS simulada: una presentación sintética por consulta, con dosis y vías ----
const AEMPS = {
    humira: { nombre: 'HUMIRA 40 MG SINTETICO', dosis: '40 mg', vias: ['VÍA SUBCUTÁNEA'] },
    metotrexato: { nombre: 'METOTREXATO 25 MG SINTETICO', dosis: '25 mg', vias: ['VÍA ORAL'] },
    prednisona: { nombre: 'PREDNISONA 5 MG SINTETICO', dosis: '5 mg', vias: ['VÍA ORAL', 'VÍA INTRAVENOSA'] },
    leflunomida: { nombre: 'LEFLUNOMIDA 20 MG SINTETICO', dosis: '20 mg', vias: ['VÍA ORAL'] },
    infliximab: { nombre: 'INFLIXIMAB 100 MG SINTETICO', dosis: '100 mg', vias: ['VÍA INTRAVENOSA'] },
};
function aempsBody(url) {
    const q = String(url.searchParams.get('nombre') || url.searchParams.get('practiv1') || '').toLowerCase();
    const item = AEMPS[q];
    const rows = item ? [{
        nregistro: '9' + Object.keys(AEMPS).indexOf(q) + '000',
        nombre: item.nombre,
        dosis: item.dosis,
        viasAdministracion: item.vias.map((nombre, i) => ({ id: i + 1, nombre })),
    }] : [];
    return JSON.stringify({ totalFilas: rows.length, pagina: 1, tamanioPagina: 25, resultados: rows });
}

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.route('https://cima.aemps.es/**', async (route) => {
    const url = new URL(route.request().url());
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: aempsBody(url) }).catch(() => {});
});

// Puerta de sesión Reuma (interacción real).
{
    const gate = await context.newPage();
    await gate.goto(base + 'reuma_index.html', { waitUntil: 'load', timeout: 45000 });
    await gate.setInputFiles('#gateExcelInput', workbookPath);
    await gate.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const professional = await gate.evaluate(() => {
        const select = document.getElementById('gateProfessionalSelect');
        return select ? Array.from(select.options).map((option) => option.value).find(Boolean) || '' : '';
    });
    await gate.selectOption('#gateProfessionalSelect', professional);
    await gate.click('#gateConfirmBtn');
    await gate.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });

}

const page = pestanaReuma(context);
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));

// Abre las secciones plegables que contienen `selector` con clics reales.
async function reveal(selector) {
    for (let attempt = 0; attempt < 4; attempt++) {
        const hit = await page.evaluate((sel) => {
            const el = document.querySelector(sel);
            if (!el) return false;
            el.scrollIntoView({ block: 'center' });
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return false;
            const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return !!top && (top === el || el.contains(top));
        }, selector);
        if (hit) return;
        const headers = page.locator(selector).first().locator(
            'xpath=ancestor::*[contains(@class,"collapsible-section")]/button[contains(@class,"collapsible-header")]'
        );
        const count = await headers.count();
        for (let i = 0; i < count; i++) {
            const header = headers.nth(i);
            if (!(await header.evaluate((el) => el.classList.contains('active')))) {
                await header.click();
                await page.waitForTimeout(650);
            }
        }
    }
    throw new Error('no visible: ' + selector);
}

// Elige en el buscador del ámbito `scope` la fila sintética de la AEMPS para `query`.
async function pickDrug(scope, query) {
    const inputSel = `${scope} .drug-autocomplete__input`;
    await reveal(inputSel);
    const input = page.locator(inputSel).first();
    await input.click();
    await input.fill('');
    await input.fill(query);
    const want = AEMPS[query].nombre;
    const target = page.locator(`${scope} .drug-autocomplete__item:not(.drug-autocomplete__item--clear)`)
        .filter({ has: page.locator('.drug-autocomplete__name', { hasText: new RegExp('^' + want + '$') }) });
    await target.first().waitFor({ state: 'visible', timeout: 8000 });
    await target.first().click();
    await page.waitForTimeout(150);
}

async function selectState(id) {
    return page.evaluate((selectId) => {
        const el = document.getElementById(selectId);
        if (!el) return null;
        return {
            tag: el.tagName,
            classes: Array.from(el.classList),
            value: el.value,
            disabled: el.disabled,
            label: el.getAttribute('aria-label') || '',
            options: Array.from(el.options || []).map((o) => [o.value, o.textContent.trim()]),
        };
    }, id);
}

async function lineValue(selector) {
    return page.locator(selector).first().inputValue();
}

async function headerIndex(name) {
    return page.evaluate((header) => {
        const list = HubTools.export.FINAL_V2_EXPORT_HEADERS;
        const i = list.indexOf(header);
        return i < 0 ? -1 : 220 + i;
    }, name);
}

async function exportRow(pathology, tipoVisita, collector) {
    return page.evaluate(({ pathology, tipoVisita, collector }) => {
        const datos = HubTools.form[collector]();
        const result = HubTools.reumaExportBoundary.generateLegacyRow497({ datos, pathology, tipoVisita });
        return { datos, ok: !!(result && result.ok), code: result && result.code, fields: result && result.ok ? result.row.split('\t') : [] };
    }, { pathology, tipoVisita, collector });
}

try {
    // ======================= PRIMERA VISITA (plan actual) =======================
    await page.goto(base + 'primera_visita.html', { waitUntil: 'load' });
    await page.waitForFunction(() => !!(window.HubTools && HubTools.cimaSearch && HubTools.form), null, { timeout: 30000 });
    await page.waitForSelector('.drug-autocomplete:has(#sistemicoSelect) .drug-autocomplete__input', { state: 'attached', timeout: 15000 });
    await page.selectOption('#diagnosticoPrimario', 'espa');
    await page.waitForTimeout(300);

    await test('pieza común: NexusBuscadorFarmacos expone viaParaSelect y debeAplicarPropuesta (regla de Farmacia)', async () => {
        const r = await page.evaluate(() => {
            const B = window.NexusBuscadorFarmacos;
            if (!B || typeof B.viaParaSelect !== 'function' || typeof B.debeAplicarPropuesta !== 'function') return null;
            return {
                via: ['VÍA SUBCUTÁNEA', 'Vía oral', 'VIA INTRAVENOSA', 'intramuscular', 'VÍA TÓPICA', '', null].map((v) => B.viaParaSelect(v)),
                aplica: [
                    B.debeAplicarPropuesta('', '40 mg'), B.debeAplicarPropuesta('  ', ''),
                    B.debeAplicarPropuesta('40 mg', '40 mg'), B.debeAplicarPropuesta('80 mg', '40 mg'),
                    B.debeAplicarPropuesta('80 mg', ''), B.debeAplicarPropuesta('—', ''),
                ],
            };
        });
        assert.ok(r, 'faltan NexusBuscadorFarmacos.viaParaSelect / debeAplicarPropuesta');
        assert.deepEqual(r.via, ['SC', 'Oral', 'IV', 'IM', 'Otra', '', '']);
        assert.deepEqual(r.aplica, [true, true, true, false, false, true]);
    });

    await test('PV: cada línea principal del plan tiene «Vía» (SC/IV/Oral/IM/Otra) deshabilitada sin fármaco', async () => {
        for (const id of ['sistemicoVia', 'fameVia', 'biologicoVia']) {
            const s = await selectState(id);
            assert.ok(s, `falta #${id}`);
            assert.equal(s.tag, 'SELECT', id);
            assert.ok(s.classes.includes('treatment-via-select'), `${id} sin clase treatment-via-select`);
            assert.ok(s.classes.includes('nx-campo__control'), `${id} sin nx-campo__control`);
            assert.equal(s.label, 'Vía', id);
            assert.deepEqual(s.options.map((o) => o[0]), VIA_OPTIONS, id);
            assert.equal(s.value, '', id);
            assert.equal(s.disabled, true, `${id} habilitada sin fármaco`);
        }
    });

    await test('PV: solo biológicos lleva «¿Con inducción?» Sí/No/sin rellenar; sistémico y FAME no', async () => {
        const s = await selectState('biologicoInduccion');
        assert.ok(s, 'falta #biologicoInduccion');
        assert.ok(s.classes.includes('treatment-induccion-select'), 'sin clase treatment-induccion-select');
        assert.equal(s.label, '¿Con inducción?');
        assert.deepEqual(s.options.map((o) => o[0]), ['', 'SI', 'NO']);
        assert.deepEqual(s.options.slice(1).map((o) => o[1]), ['Sí', 'No']);
        assert.equal(s.value, '');
        assert.equal(s.disabled, true, 'inducción habilitada sin fármaco');
        assert.equal(await selectState('sistemicoInduccion'), null);
        assert.equal(await selectState('fameInduccion'), null);
        const enOtros = await page.evaluate(() => ['sistemicoSelect', 'fameSelect'].map((id) => {
            const el = document.getElementById(id);
            const controls = el && el.closest('.treatment-controls-improved, .treatment-controls');
            return controls ? controls.querySelectorAll('.treatment-induccion-select').length : -1;
        }));
        assert.deepEqual(enOtros, [0, 0]);
    });

    await test('PV: los tratamientos previos llevan «Vía» (SC/IV/Oral/IM/Otra) y NUNCA «¿Con inducción?»', async () => {
        // #1146: los previos usan la misma línea que el plan, sin inducción.
        for (const id of ['previoSistemicoVia', 'previoFameVia', 'previoBiologicoVia']) {
            const s = await selectState(id);
            assert.ok(s, `falta #${id}`);
            assert.ok(s.classes.includes('treatment-via-select'), `${id} sin clase treatment-via-select`);
            assert.deepEqual(s.options.map((o) => o[0]), VIA_OPTIONS, id);
            assert.equal(s.value, '', id);
            assert.equal(s.disabled, true, `${id} habilitada sin fármaco`);
        }
        assert.equal(await selectState('previoBiologicoInduccion'), null);
        const n = await page.evaluate(() => document.querySelectorAll('#tratamientosPreviosPanel .treatment-induccion-select').length);
        assert.equal(n, 0);
    });

    await test('PV: elegir la presentación propone dosis y vía (única), habilita inducción vacía y NO toca la pauta', async () => {
        await pickDrug('.drug-autocomplete:has(#biologicoSelect)', 'humira');
        assert.equal(await lineValue('#biologicoDose'), '40 mg');
        const via = await selectState('biologicoVia');
        assert.equal(via.value, 'SC');
        assert.equal(via.disabled, false);
        const ind = await selectState('biologicoInduccion');
        assert.equal(ind.value, '', 'la inducción no se infiere');
        assert.equal(ind.disabled, false);
        assert.equal((await selectState('biologicoPauta')).value, '', 'la pauta no se infiere');
    });

    await test('PV: con varias vías en la AEMPS la vía queda vacía (no se infiere); la dosis sí se propone', async () => {
        await pickDrug('.drug-autocomplete:has(#sistemicoSelect)', 'prednisona');
        assert.equal(await lineValue('#sistemicoDose'), '5 mg');
        assert.equal((await selectState('sistemicoVia')).value, '');
    });

    await test('PV: cambiar de presentación sustituye la propuesta sin editar', async () => {
        await pickDrug('.drug-autocomplete:has(#sistemicoSelect)', 'leflunomida');
        assert.equal(await lineValue('#sistemicoDose'), '20 mg');
        assert.equal((await selectState('sistemicoVia')).value, 'Oral');
    });

    await test('PV: lo editado a mano se respeta al cambiar de presentación', async () => {
        await page.fill('#sistemicoDose', '10 mg');
        await page.selectOption('#sistemicoVia', 'IM');
        await pickDrug('.drug-autocomplete:has(#sistemicoSelect)', 'metotrexato');
        assert.equal(await lineValue('#sistemicoDose'), '10 mg');
        assert.equal((await selectState('sistemicoVia')).value, 'IM');
    });

    await test('PV: quitar el fármaco (No) vacía y deshabilita vía e inducción', async () => {
        await page.selectOption('#fameSelect', { index: 0 }).catch(() => {});
        await pickDrug('.drug-autocomplete:has(#fameSelect)', 'metotrexato');
        assert.equal((await selectState('fameVia')).value, 'Oral');
        await page.evaluate(() => {
            const s = document.getElementById('fameSelect');
            s.value = 'No';
            s.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await page.waitForTimeout(150);
        const via = await selectState('fameVia');
        assert.equal(via.value, '');
        assert.equal(via.disabled, true);
    });

    await test('PV: una línea de biológico añadida con «+» lleva vía e inducción; una de FAME solo vía', async () => {
        await reveal('.add-treatment-line-btn[data-type="plan-biologico"]');
        await page.click('.add-treatment-line-btn[data-type="plan-biologico"]');
        await reveal('.add-treatment-line-btn[data-type="plan-fame"]');
        await page.click('.add-treatment-line-btn[data-type="plan-fame"]');
        await page.waitForTimeout(250);
        const counts = await page.evaluate(() => ({
            bioVia: document.querySelectorAll('#planBiologicosExtras .treatment-extra select.treatment-via-select').length,
            bioInd: document.querySelectorAll('#planBiologicosExtras .treatment-extra select.treatment-induccion-select').length,
            fameVia: document.querySelectorAll('#planFamesExtras .treatment-extra select.treatment-via-select').length,
            fameInd: document.querySelectorAll('#planFamesExtras .treatment-extra select.treatment-induccion-select').length,
            viaOpts: Array.from((document.querySelector('#planBiologicosExtras .treatment-extra select.treatment-via-select') || { options: [] }).options).map((o) => o.value),
        }));
        assert.deepEqual(counts, { bioVia: 1, bioInd: 1, fameVia: 1, fameInd: 0, viaOpts: VIA_OPTIONS });
        const line = '#planBiologicosExtras .treatment-extra';
        await pickDrug(line, 'infliximab');
        assert.equal(await lineValue(`${line} .treatment-dose-input, ${line} .treatment-dose-input-improved`), '100 mg');
        assert.equal(await lineValue(`${line} select.treatment-via-select`), 'IV');
        await page.selectOption(`${line} select.treatment-induccion-select`, 'SI');
    });

    await test('PV: la recogida guarda vía en cada línea y la inducción solo en biológicos (vacía = no consta)', async () => {
        await page.selectOption('#biologicoInduccion', 'NO');
        await page.selectOption('#biologicoPauta', 'CADA_2_SEMANAS');
        const datos = await page.evaluate(() => HubTools.form.recopilarDatosFormulario());
        assert.deepEqual(datos.planBiologicosEntries, [
            { farmaco: 'HUMIRA 40 MG SINTETICO', dosis: '40 mg', pauta: 'CADA_2_SEMANAS', pautaOtro: '', via: 'SC', induccion: 'NO' },
            { farmaco: 'INFLIXIMAB 100 MG SINTETICO', dosis: '100 mg', pauta: '', pautaOtro: '', via: 'IV', induccion: 'SI' },
        ]);
        assert.deepEqual(datos.planSistemicosEntries, [
            { farmaco: 'METOTREXATO 25 MG SINTETICO', dosis: '10 mg', pauta: '', pautaOtro: '', via: 'IM' },
        ]);
    });

    await test('export: 646 columnas; las 24 de vía e inducción siguen al final del bloque, en orden, tras Trigliceridos y antes de Codigo_Consulta y los previos', async () => {
        const list = await page.evaluate(() => HubTools.export.FINAL_V2_EXPORT_HEADERS.slice());
        assert.equal(220 + list.length, EXPECTED_COLUMNS);
        assert.deepEqual(list.slice(-52, -28), EXPECTED_NEW_HEADERS);
        assert.equal(list[list.length - 53], 'Trigliceridos');
        assert.equal(list[list.length - 28], 'Codigo_Consulta');
        assert.equal(await page.evaluate(() => HubTools.export.FINAL_V2_EXPORT_COLUMN_COUNT), EXPECTED_COLUMNS);
    });

    await test('export PV: la fila (646) lleva vía e inducción en su hueco; lo que no consta, vacío', async () => {
        const out = await exportRow('espa', 'primera', 'recopilarDatosFormulario');
        assert.equal(out.ok, true, 'frontera: ' + out.code);
        assert.equal(out.fields.length, EXPECTED_COLUMNS);
        const expect = {
            Trat_Biologico_Via_1: 'SC', Trat_Biologico_Via_2: 'IV', Trat_Biologico_Via_3: '',
            Trat_Biologico_Induccion_1: 'NO', Trat_Biologico_Induccion_2: 'SI', Trat_Biologico_Induccion_3: '',
            Trat_Sistemico_Via_1: 'IM', Trat_FAME_Via_1: '', Cambio_Biologico_Via_1: '', Cambio_Biologico_Induccion_1: '',
            Trat_Biologico_Pauta_1: 'CADA_2_SEMANAS', Trat_Biologico_Dosis_2: '100 mg',
        };
        for (const [header, value] of Object.entries(expect)) {
            const i = await headerIndex(header);
            assert.ok(i >= 0, 'falta cabecera ' + header);
            assert.equal(out.fields[i], value, header);
        }
    });

    await test('Solicitud FH (plan): «· Vía: X» y «· Inducción: Sí/No» solo cuando constan', async () => {
        const text = await page.evaluate(() => HubTools.pharmacy.generateRequestText(HubTools.form.recopilarDatosFormulario()));
        assert.match(text, /- HUMIRA 40 MG SINTETICO 40 mg · Vía: SC · Pauta solicitada: [^\n]+ · Inducción: No\n/);
        assert.match(text, /- INFLIXIMAB 100 MG SINTETICO 100 mg · Vía: IV · Inducción: Sí\n/);
        assert.match(text, /- METOTREXATO 25 MG SINTETICO 10 mg · Vía: IM\n/);
    });

    // ===================== SEGUIMIENTO (cambio de tratamiento) ====================
    await page.goto(base + 'seguimiento.html', { waitUntil: 'load' });
    await page.waitForFunction(() => !!(window.HubTools && HubTools.cimaSearch && HubTools.form), null, { timeout: 30000 });
    await page.waitForSelector('.drug-autocomplete:has(#cambioSistemicoSelect) .drug-autocomplete__input', { state: 'attached', timeout: 15000 });
    await page.selectOption('#diagnosticoPrimario', 'espa');
    await reveal('#btnCambiarTratamiento');
    await page.click('#btnCambiarTratamiento');
    await page.waitForTimeout(300);

    await test('SEG: las líneas del cambio llevan «Vía»; solo biológicos «¿Con inducción?»', async () => {
        for (const id of ['cambioSistemicoVia', 'cambioFameVia', 'cambioBiologicoVia']) {
            const s = await selectState(id);
            assert.ok(s, `falta #${id}`);
            assert.ok(s.classes.includes('treatment-via-select'), id);
            assert.deepEqual(s.options.map((o) => o[0]), VIA_OPTIONS, id);
            assert.equal(s.disabled, true, id);
        }
        const ind = await selectState('cambioBiologicoInduccion');
        assert.ok(ind, 'falta #cambioBiologicoInduccion');
        assert.deepEqual(ind.options.map((o) => o[0]), ['', 'SI', 'NO']);
        assert.equal(await selectState('cambioSistemicoInduccion'), null);
        assert.equal(await selectState('cambioFameInduccion'), null);
    });

    await test('SEG: propuesta, recogida, fila (646) y Solicitud FH del cambio a biológico', async () => {
        await pickDrug('.drug-autocomplete:has(#cambioBiologicoSelect)', 'infliximab');
        assert.equal(await lineValue('#cambioBiologicoDose'), '100 mg');
        assert.equal((await selectState('cambioBiologicoVia')).value, 'IV');
        await page.selectOption('#cambioBiologicoInduccion', 'SI');

        const datos = await page.evaluate(() => HubTools.form.recopilarDatosFormularioSeguimiento());
        assert.deepEqual(datos.cambioBiologicosEntries, [
            { farmaco: 'INFLIXIMAB 100 MG SINTETICO', dosis: '100 mg', pauta: '', pautaOtro: '', via: 'IV', induccion: 'SI' },
        ]);

        const out = await exportRow('espa', 'seguimiento', 'recopilarDatosFormularioSeguimiento');
        assert.equal(out.ok, true, 'frontera: ' + out.code);
        assert.equal(out.fields.length, EXPECTED_COLUMNS);
        assert.equal(out.fields[await headerIndex('Cambio_Biologico_Via_1')], 'IV');
        assert.equal(out.fields[await headerIndex('Cambio_Biologico_Induccion_1')], 'SI');
        assert.equal(out.fields[await headerIndex('Trat_Biologico_Via_1')], '');

        const text = await page.evaluate(() => HubTools.pharmacy.generateRequestText(HubTools.form.recopilarDatosFormularioSeguimiento()));
        assert.match(text, /INFLIXIMAB 100 MG SINTETICO 100 mg · Vía: IV · Inducción: Sí/);
    });

    await test('SEG: el borrador (F5) conserva vía e inducción de una línea añadida', async () => {
        await reveal('.add-treatment-line-btn[data-type="cambio-biologico"]');
        await page.click('.add-treatment-line-btn[data-type="cambio-biologico"]');
        await page.waitForTimeout(250);
        const line = '#cambioBiologicosExtras .treatment-extra';
        await pickDrug(line, 'humira');
        await page.selectOption(`${line} select.treatment-via-select`, 'Otra');
        await page.selectOption(`${line} select.treatment-induccion-select`, 'NO');
        const guardado = await page.evaluate(() => {
            window.NexusBorradorReuma.guardar();
            return JSON.parse(window.sessionStorage.getItem(window.NexusBorradorReuma.clave()) || 'null');
        });
        const texto = JSON.stringify(guardado);
        assert.match(texto, /"via":"Otra"/);
        assert.match(texto, /"induccion":"NO"/);
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
}

console.log(`reuma_via_induccion_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
