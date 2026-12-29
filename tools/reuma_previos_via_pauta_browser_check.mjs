#!/usr/bin/env node
// Check de navegador — Reuma: tratamientos previos con la misma línea que el plan
// (issue #1146, Sil 12-12: «2 completo, hagámoslo bien»; sin inducción en previos).
// - Primera visita, «Tratamientos previos» (sistémico, FAME, biológico y sus líneas
//   «+»): dosis, «Vía» (SC/IV/Oral/IM/Otra) y pauta del catálogo común con «Otra
//   pauta»; NUNCA «¿Con inducción?».
// - Elegir la presentación PROPONE dosis y vía (vía solo si la AEMPS da una única),
//   editables, con la regla común (`NexusBuscadorFarmacos`); la pauta no se propone.
// - Recogida: previo<Grupo>Entries = { farmaco, dosis, pauta, pautaOtro, via }.
// - Excel: 27 columnas al final de V2 (619 → 646): por grupo Sistemico/FAME/Biologico y
//   hueco 1..3, `Previo_<G>_Via_n`, `Previo_<G>_Pauta_n`, `Previo_<G>_Pauta_Otro_n`.
//   Las Previo_* antiguas no se mueven. El borrador (F5) guarda vía y pauta.
// - REU-09.1: el perfil completo conserva los previos sin convertirlos en prescripciones.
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
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-previos-'));
const workbookPath = path.join(tempDir, 'reuma_previos_synthetic.xlsx');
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

import { COLUMNAS_EXPORT_REUMA } from './reuma_columnas_del_codigo.mjs';
const EXPECTED_COLUMNS = COLUMNAS_EXPORT_REUMA;
const VIA_OPTIONS = ['', 'SC', 'IV', 'Oral', 'IM', 'Otra'];
const PREVIO_GROUPS = [['Sistemico', 'previoSistemico'], ['FAME', 'previoFame'], ['Biologico', 'previoBiologico']];
const EXPECTED_NEW_HEADERS = [];
for (const [group] of PREVIO_GROUPS) {
    for (const slot of [1, 2, 3]) {
        EXPECTED_NEW_HEADERS.push(`Previo_${group}_Via_${slot}`, `Previo_${group}_Pauta_${slot}`, `Previo_${group}_Pauta_Otro_${slot}`);
    }
}

// ---- AEMPS simulada: una presentación sintética por consulta ----
const AEMPS = {
    humira: { nombre: 'HUMIRA 40 MG SINTETICO', dosis: '40 mg', vias: ['VÍA SUBCUTÁNEA'] },
    metotrexato: { nombre: 'METOTREXATO 25 MG SINTETICO', dosis: '25 mg', vias: ['VÍA ORAL'] },
    prednisona: { nombre: 'PREDNISONA 5 MG SINTETICO', dosis: '5 mg', vias: ['VÍA ORAL', 'VÍA INTRAVENOSA'] },
    infliximab: { nombre: 'INFLIXIMAB 100 MG SINTETICO', dosis: '100 mg', vias: ['VÍA INTRAVENOSA'] },
};
function aempsBody(url) {
    const q = String(url.searchParams.get('nombre') || url.searchParams.get('practiv1') || '').toLowerCase();
    const item = AEMPS[q];
    const rows = item ? [{
        nregistro: '8' + Object.keys(AEMPS).indexOf(q) + '000',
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

// Abre con clics reales las secciones plegables que contienen `selector`.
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
    try {
        await target.first().waitFor({ state: 'visible', timeout: 15000 });
    } catch (error) {
        // Diagnóstico (#1142): qué había en la lista y en la casilla cuando no apareció la fila.
        const estado = await page.evaluate((sc) => {
            const root = document.querySelector(sc);
            const inp = root && root.querySelector('.drug-autocomplete__input');
            return {
                input: inp ? inp.value : null,
                expanded: inp ? inp.getAttribute('aria-expanded') : null,
                activo: document.activeElement ? (document.activeElement.className || document.activeElement.id || document.activeElement.tagName) : null,
                filas: root ? Array.from(root.querySelectorAll('.drug-autocomplete__item')).map((li) => li.textContent.trim().replace(/\s+/g, ' ').slice(0, 60)) : null,
                aviso: root ? (root.querySelector('.drug-autocomplete__status, [role="status"]') || {}).textContent || '' : null,
            };
        }, scope);
        throw new Error(error.message.split('\n')[0] + ' | estado: ' + JSON.stringify(estado));
    }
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
        const i = HubTools.export.FINAL_V2_EXPORT_HEADERS.indexOf(header);
        return i < 0 ? -1 : 220 + i;
    }, name);
}

// La frontera conserva su ancho propio. También se contrasta la fila que
// realmente transporta los datos de las dos visitas en REU-09.1.
async function verificarPrevios(tipoVisita) {
    const out = await page.evaluate(tipo => {
        const datos = tipo === 'primera' ? HubTools.form.recopilarDatosFormulario()
            : HubTools.form.recopilarDatosFormularioSeguimiento();
        const result = HubTools.reumaExportBoundary.generateLegacyRow497({ datos, pathology: 'espa', tipoVisita: tipo });
        if (!result.ok) throw Error(result.error.message);
        const perfil = HubTools.reumaProfile;
        const salida = perfil.proyectarVisita('ESPA', datos, result.row);
        if (salida.error) throw Error(salida.error);
        const fields = salida.fila.split('\t');
        const cab = perfil.tratamiento.cabeceras;
        const fila = Object.fromEntries(cab.map((k, i) => [k, fields[i]]));
        return {
            base: result.row.split('\t'), fields, ancho: cab.length,
            cuenta: fila.Medicacion_Lineas, prescripciones: HubTools.medicacionDatos.previas(fila)
        };
    }, tipoVisita);
    assert.equal(out.base.length, EXPECTED_COLUMNS);
    assert.equal(out.fields.length, out.ancho);
    assert.deepEqual(out.fields.slice(0, EXPECTED_COLUMNS), out.base);
    assert.equal(out.cuenta, '0', 'No se ha añadido ninguna prescripción hoy');
    assert.deepEqual(out.prescripciones, [], 'Los previos no son nuevas prescripciones');
    return out.base;
}

try {
    await page.goto(base + 'primera_visita.html', { waitUntil: 'load' });
    await page.waitForFunction(() => !!(window.HubTools && HubTools.cimaSearch && HubTools.form), null, { timeout: 30000 });
    await page.waitForSelector('.drug-autocomplete:has(#previoSistemicoSelect) .drug-autocomplete__input', { state: 'attached', timeout: 15000 });
    await page.selectOption('#diagnosticoPrimario', 'espa');
    await page.waitForTimeout(300);

    await test('PV previos: cada línea principal tiene dosis, «Vía» y pauta (catálogo común) deshabilitadas sin fármaco', async () => {
        const pautaPlan = await selectState('sistemicoPauta');
        assert.ok(pautaPlan && pautaPlan.options.length > 2, 'la pauta del plan no tiene catálogo');
        for (const [, prefix] of PREVIO_GROUPS) {
            const via = await selectState(prefix + 'Via');
            assert.ok(via, `falta #${prefix}Via`);
            assert.equal(via.tag, 'SELECT');
            assert.ok(via.classes.includes('treatment-via-select'), `${prefix}Via sin clase treatment-via-select`);
            assert.ok(via.classes.includes('nx-campo__control'), `${prefix}Via sin nx-campo__control`);
            assert.equal(via.label, 'Vía', prefix);
            assert.deepEqual(via.options.map((o) => o[0]), VIA_OPTIONS, prefix);
            assert.equal(via.value, '', prefix);
            assert.equal(via.disabled, true, `${prefix}Via habilitada sin fármaco`);
            const pauta = await selectState(prefix + 'Pauta');
            assert.ok(pauta, `falta #${prefix}Pauta`);
            assert.ok(pauta.classes.includes('treatment-pauta-select'), `${prefix}Pauta sin clase treatment-pauta-select`);
            assert.deepEqual(pauta.options, pautaPlan.options, `${prefix}Pauta: mismo catálogo que el plan`);
            assert.equal(pauta.value, '', prefix);
            assert.equal(pauta.disabled, true, `${prefix}Pauta habilitada sin fármaco`);
            const otro = await page.evaluate((id) => {
                const el = document.getElementById(id);
                return el ? { cls: Array.from(el.classList), visible: !!(el.offsetWidth || el.offsetHeight) } : null;
            }, prefix + 'PautaOtro');
            assert.ok(otro, `falta #${prefix}PautaOtro`);
            assert.ok(otro.cls.includes('treatment-pauta-otro'), `${prefix}PautaOtro sin clase treatment-pauta-otro`);
            assert.equal(otro.visible, false, `${prefix}PautaOtro visible sin «Otra pauta»`);
            const ph = await page.getAttribute(`#${prefix}Dose`, 'placeholder');
            assert.equal(ph, 'Dosis', `${prefix}Dose: la frecuencia va ahora en la pauta`);
        }
    });

    await test('PV previos: ninguna línea de previos lleva «¿Con inducción?» (tampoco biológicos)', async () => {
        const n = await page.evaluate(() => document.querySelectorAll('#tratamientosPreviosPanel .treatment-induccion-select').length);
        assert.equal(n, 0);
        assert.equal(await selectState('previoBiologicoInduccion'), null);
    });

    await test('PV previos: elegir la presentación propone dosis y vía (única) y NO toca la pauta', async () => {
        await pickDrug('.drug-autocomplete:has(#previoBiologicoSelect)', 'humira');
        assert.equal(await lineValue('#previoBiologicoDose'), '40 mg');
        const via = await selectState('previoBiologicoVia');
        assert.equal(via.value, 'SC');
        assert.equal(via.disabled, false);
        const pauta = await selectState('previoBiologicoPauta');
        assert.equal(pauta.value, '', 'la pauta no se infiere');
        assert.equal(pauta.disabled, false);
    });

    await test('PV previos: con varias vías la vía queda vacía; lo editado a mano se respeta al cambiar de presentación', async () => {
        await pickDrug('.drug-autocomplete:has(#previoSistemicoSelect)', 'prednisona');
        assert.equal(await lineValue('#previoSistemicoDose'), '5 mg');
        assert.equal((await selectState('previoSistemicoVia')).value, '');
        await page.fill('#previoSistemicoDose', '10 mg');
        await page.selectOption('#previoSistemicoVia', 'IM');
        await pickDrug('.drug-autocomplete:has(#previoSistemicoSelect)', 'metotrexato');
        assert.equal(await lineValue('#previoSistemicoDose'), '10 mg');
        assert.equal((await selectState('previoSistemicoVia')).value, 'IM');
    });

    await test('PV previos: «Otra pauta» muestra el texto libre', async () => {
        await page.selectOption('#previoSistemicoPauta', 'OTRO');
        await page.waitForTimeout(150);
        assert.equal(await page.locator('#previoSistemicoPautaOtro').isVisible(), true);
        await page.fill('#previoSistemicoPautaOtro', 'Cada 10 días sintético');
    });

    await test('PV previos: una línea añadida con «+» lleva vía y pauta, sin inducción, y recibe la propuesta', async () => {
        await reveal('#tratamientosPreviosPanel .add-treatment-line-btn[data-type="biologico"]');
        await page.click('#tratamientosPreviosPanel .add-treatment-line-btn[data-type="biologico"]');
        await page.waitForTimeout(250);
        const counts = await page.evaluate(() => {
            const extra = document.querySelector('#biologicosExtras .treatment-extra');
            return {
                via: extra ? extra.querySelectorAll('select.treatment-via-select').length : -1,
                pauta: extra ? extra.querySelectorAll('select.treatment-pauta-select').length : -1,
                otro: extra ? extra.querySelectorAll('.treatment-pauta-otro').length : -1,
                ind: extra ? extra.querySelectorAll('.treatment-induccion-select').length : -1,
                viaOpts: Array.from((extra && extra.querySelector('select.treatment-via-select')) || { options: [] }.options || []).map((o) => o.value),
            };
        });
        assert.deepEqual(counts, { via: 1, pauta: 1, otro: 1, ind: 0, viaOpts: VIA_OPTIONS });
        const line = '#biologicosExtras .treatment-extra';
        await pickDrug(line, 'infliximab');
        assert.equal(await lineValue(`${line} .treatment-dose-input, ${line} .treatment-dose-input-improved`), '100 mg');
        assert.equal(await lineValue(`${line} select.treatment-via-select`), 'IV');
        await page.selectOption(`${line} select.treatment-pauta-select`, 'OTRO');
        await page.fill(`${line} .treatment-pauta-otro`, 'Semanas 0, 2 y 6 sintético');
    });

    await test('PV previos: la recogida guarda dosis, vía y pauta de cada línea, sin inducción', async () => {
        await page.selectOption('#previoBiologicoPauta', 'CADA_2_SEMANAS');
        const datos = await page.evaluate(() => HubTools.form.recopilarDatosFormulario());
        assert.deepEqual(datos.previoBiologicosEntries, [
            { farmaco: 'HUMIRA 40 MG SINTETICO', dosis: '40 mg', pauta: 'CADA_2_SEMANAS', pautaOtro: '', via: 'SC' },
            { farmaco: 'INFLIXIMAB 100 MG SINTETICO', dosis: '100 mg', pauta: 'OTRO', pautaOtro: 'Semanas 0, 2 y 6 sintético', via: 'IV' },
        ]);
        assert.deepEqual(datos.previoSistemicosEntries, [
            { farmaco: 'METOTREXATO 25 MG SINTETICO', dosis: '10 mg', pauta: 'OTRO', pautaOtro: 'Cada 10 días sintético', via: 'IM' },
        ]);
    });

    await test('base V2: 646 columnas; las 27 de previos al final, en orden, tras Codigo_Consulta; las Previo_* antiguas no se mueven', async () => {
        const list = await page.evaluate(() => HubTools.export.FINAL_V2_EXPORT_HEADERS.slice());
        assert.equal(220 + list.length, EXPECTED_COLUMNS);
        assert.deepEqual(list.slice(-27), EXPECTED_NEW_HEADERS);
        assert.equal(list[list.length - 28], 'Codigo_Consulta');
        assert.equal(list.indexOf('Previo_Sistemico_1'), 24);
        assert.equal(list.indexOf('Previo_Biologico_Dosis_3'), 41);
        assert.equal(await page.evaluate(() => HubTools.export.FINAL_V2_EXPORT_COLUMN_COUNT), EXPECTED_COLUMNS);
    });

    await test('export PV: vía y pauta de previos en su hueco, sin crear prescripciones', async () => {
        const campos = await verificarPrevios('primera');
        const expect = {
            Previo_Biologico_1: 'HUMIRA 40 MG SINTETICO', Previo_Biologico_Dosis_1: '40 mg',
            Previo_Biologico_Via_1: 'SC', Previo_Biologico_Pauta_1: 'CADA_2_SEMANAS', Previo_Biologico_Pauta_Otro_1: '',
            Previo_Biologico_Via_2: 'IV', Previo_Biologico_Pauta_2: 'OTRO', Previo_Biologico_Pauta_Otro_2: 'Semanas 0, 2 y 6 sintético',
            Previo_Biologico_Via_3: '', Previo_Biologico_Pauta_3: '',
            Previo_Sistemico_Via_1: 'IM', Previo_Sistemico_Pauta_1: 'OTRO', Previo_Sistemico_Pauta_Otro_1: 'Cada 10 días sintético',
            Previo_FAME_Via_1: '', Previo_FAME_Pauta_1: '', Previo_FAME_Pauta_Otro_1: '',
            Trat_Sistemico_Via_1: '', Trat_Biologico_Pauta_1: '',
        };
        for (const [header, value] of Object.entries(expect)) {
            const i = await headerIndex(header);
            assert.ok(i >= 0, 'falta cabecera ' + header);
            assert.equal(campos[i], value, header);
        }
    });

    await test('PV previos: el borrador (F5) guarda vía y pauta de la línea principal y de la añadida', async () => {
        const guardado = await page.evaluate(() => {
            window.NexusBorradorReuma.guardar();
            return JSON.parse(window.sessionStorage.getItem(window.NexusBorradorReuma.clave()) || 'null');
        });
        const texto = JSON.stringify(guardado);
        assert.match(texto, /"previoBiologicoVia"/);
        assert.match(texto, /CADA_2_SEMANAS/);
        assert.match(texto, /Semanas 0, 2 y 6 sintético/);
        assert.match(texto, /"via":"IV"/);
    });

    await test('SEG: las columnas de previos permanecen vacías en la proyección REU-09.1', async () => {
        await page.goto(base + 'seguimiento.html', { waitUntil: 'load' });
        await page.waitForFunction(() => !!(window.HubTools && HubTools.form && HubTools.reumaExportBoundary), null, { timeout: 30000 });
        await page.selectOption('#diagnosticoPrimario', 'espa');
        const campos = await verificarPrevios('seguimiento');
        assert.deepEqual(campos.slice(-27), EXPECTED_NEW_HEADERS.map(() => ''));
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
}

console.log(`reuma_previos_via_pauta_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
