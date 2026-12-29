#!/usr/bin/env node
// Reuma: fecha de nacimiento (#1074) y BASFI (#1075).
// Comprueba: campo Fecha de nacimiento y bloque BASFI (10 ítems 0-10 + resultado de solo lectura) en Primera visita
// y Seguimiento; el resultado es la media de los 10 con 1 decimal y queda vacío si falta alguno; el recolector y
// el Excel (646 columnas) llevan al final Fecha_Nacimiento + BASFI_P1..P10 + BASFI_Result; el lector calcula la
// edad (filtro de Estadísticas) y el panel de EspA muestra edad y BASFI.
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
const CIP = 'SYN-BASFI-001';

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
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-edad-basfi-')), 'reuma_edad_basfi_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    const espa = [{ ID_Paciente: CIP, Nombre_Paciente: 'Sintetico Basfi', Sexo: 'Hombre', Fecha_Visita: '2026-11-20', Fecha_Nacimiento: '1980-05-12',
        Diagnostico_Principal: 'espa', BASDAI_Result: '4.0', BASFI_Result: '5.5' }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(espa), 'ESPA');
    for (const hoja of ['APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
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
        && typeof window.HubTools.form.recopilarDatosFormulario === 'function'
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
}
const ITEMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1];
const rellenar = async (valores) => {
    for (let i = 0; i < 10; i++) await page.fill('#basfiP' + (i + 1), valores[i] === null ? '' : String(valores[i]));
};
const resultado = () => page.inputValue('#basfiResult');
const FILAS = { primera: ['recopilarDatosFormulario', 'generarFilaCSV_EspA_PrimeraVisita', 'generarFilaCSV_AR_PrimeraVisita'],
    seguimiento: ['recopilarDatosFormularioSeguimiento', 'generarFilaCSV_EspA_Seguimiento', 'generarFilaCSV_AR_Seguimiento'] };

async function visita(nombre, pagina) {
    const [recolector, filaEspa, filaAr] = FILAS[nombre];
    await test(`${nombre}: campo Fecha de nacimiento (nx-campo, date) junto a sexo y fecha de visita`, async () => {
        await abrir(pagina);
        const info = await page.evaluate(() => {
            const el = document.getElementById('fechaNacimiento');
            const campo = el && el.closest('.nx-campo');
            const et = campo && campo.querySelector('label');
            return el ? { tipo: el.type, clase: el.className, etiqueta: et && et.textContent.trim(), forAttr: et && et.getAttribute('for'),
                mismaRejilla: el.closest('.nx-formulario') === document.getElementById('sexoPaciente').closest('.nx-formulario')
                    && el.closest('.nx-formulario') === document.getElementById('fechaVisita').closest('.nx-formulario') } : null;
        });
        assert.ok(info, 'falta #fechaNacimiento');
        assert.equal(info.tipo, 'date');
        assert.ok(info.clase.includes('nx-campo__control'));
        assert.equal(info.etiqueta, 'Fecha de nacimiento:');
        assert.equal(info.forAttr, 'fechaNacimiento');
        assert.equal(info.mismaRejilla, true);
    });

    await test(`${nombre}: BASFI solo en EspA, 10 ítems 0-10 con su pregunta y resultado de solo lectura`, async () => {
        const f = await page.evaluate(() => {
            const sec = document.getElementById('basfiSection');
            const items = [...Array(10)].map((_, i) => {
                const el = document.getElementById('basfiP' + (i + 1));
                const et = el && document.querySelector(`label[for="basfiP${i + 1}"]`);
                return el && { tipo: el.type, min: el.min, max: el.max, etiqueta: et && et.textContent.trim() };
            });
            const r = document.getElementById('basfiResult');
            return { sec: !!sec, espaOnly: sec && sec.classList.contains('espa-only'), items, ro: r && r.readOnly, rClase: r && r.className };
        });
        assert.equal(f.sec, true);
        assert.equal(f.espaOnly, true);
        assert.ok(f.items.every((x) => x && x.tipo === 'number' && x.min === '0' && x.max === '10'));
        assert.match(f.items[0].etiqueta, /^1\..*calcetines/);
        assert.match(f.items[9].etiqueta, /^10\..*dedicación plena/);
        assert.equal(f.ro, true);
        assert.ok(f.rClase.includes('nx-campo__control'));
        await page.selectOption('#diagnosticoPrimario', 'ar');
        assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('basfiSection')).display), 'none', 'oculto en AR');
        await page.selectOption('#diagnosticoPrimario', 'espa');
    });

    await test(`${nombre}: resultado = media de los 10 (1 decimal); vacío si falta uno`, async () => {
        await abrirSecciones('#basfiP1');
        await rellenar(ITEMS);
        assert.equal(await resultado(), '5.5');
        await rellenar([1, 1, 1, 1, 1, 1, 1, 1, 1, 2]);
        assert.equal(await resultado(), '1.1');
        await rellenar([1, 1, 1, null, 1, 1, 1, 1, 1, 2]);
        assert.equal(await resultado(), '', 'falta un ítem: no se imputa');
        await rellenar([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        assert.equal(await resultado(), '0.0');
        await rellenar([11, 3, 4, 5, 6, 7, 8, 9, 10, 1]);
        assert.equal(await resultado(), '', 'fuera de 0-10: sin resultado');
        await rellenar(ITEMS);
        assert.equal(await resultado(), '5.5');
    });

    await test(`${nombre}: recolector y Excel (646 columnas, 12 al final)`, async () => {
        await abrirSecciones('#fechaNacimiento');
        await page.fill('#fechaNacimiento', '1980-05-12');
        const r = await page.evaluate(([rec, fe, fa]) => {
            const d = window.HubTools.form[rec]();
            const e = window[fe](d).split('\t');
            const a = window[fa]({ ...d, diagnosticoPrimario: 'ar', basfiP1: '', basfiP2: '', basfiP3: '', basfiP4: '', basfiP5: '', basfiP6: '',
                basfiP7: '', basfiP8: '', basfiP9: '', basfiP10: '', basfiResult: '' }).split('\t');
            return { d: { fn: d.fechaNacimiento, p: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => d['basfiP' + i]), res: d.basfiResult },
                eLen: e.length, e: e.slice(580, 592), aLen: a.length, a: a.slice(580, 592), previa: e[579] };
        }, [recolector, filaEspa, filaAr]);
        assert.equal(r.d.fn, '1980-05-12');
        assert.deepEqual(r.d.p, ITEMS.map(String));
        assert.equal(r.d.res, '5.5');
        assert.equal(r.eLen, 646);
        assert.deepEqual(r.e, ['1980-05-12', ...ITEMS.map(String), '5.5']);
        assert.equal(r.aLen, 646);
        assert.deepEqual(r.a, ['1980-05-12', ...Array(11).fill('')]);
    });
    await test(`${nombre}: nota TXT con la línea BASFI (EspA; 0 real sí sale; incompleto no)`, async () => {
        const n = await page.evaluate((rec) => {
            const d = window.HubTools.form[rec]();
            const nota = (extra) => window.HubTools.export.generarNotaClinica({ ...d, diagnosticoPrimario: 'espa', ...extra });
            return { lleno: nota({}), cero: nota({ basfiResult: '0.0' }), vacio: nota({ basfiResult: '' }) };
        }, recolector);
        assert.ok(n.lleno.includes('BASFI 5,5.'), 'falta BASFI 5,5 en la nota');
        assert.ok(n.cero.includes('BASFI 0,0.'), 'un 0 real de BASFI debe salir');
        assert.ok(!/BASFI \d/.test(n.vacio), 'BASFI incompleto no debe salir');
    });
}

try {
    await visita('primera', 'primera_visita.html');
    await visita('seguimiento', 'seguimiento.html');

    await test('lector: la edad sale de Fecha_Nacimiento (filtro de Estadísticas) y el panel de EspA enseña edad y BASFI', async () => {
        await abrirCasoReuma(page, base + 'estadisticas.html');
        await page.waitForFunction(() => window.HubTools && window.HubTools.data && typeof window.HubTools.data.getPoblationalData === 'function', null, { timeout: 15000 });
        const n = await page.evaluate(() => ({
            todos: window.HubTools.data.getPoblationalData({}).filteredCohort.length,
            de30a80: window.HubTools.data.getPoblationalData({ ageFrom: 30, ageTo: 80 }).filteredCohort.length,
            de90: window.HubTools.data.getPoblationalData({ ageFrom: 90 }).filteredCohort.length
        }));
        assert.ok(n.todos >= 1, 'el paciente sintético está en la base');
        assert.ok(n.de30a80 >= 1, 'el filtro de edad no vacía la cohorte: ' + JSON.stringify(n));
        assert.equal(n.de90, 0);
        await page.goto(base + 'dashboard_paciente.html?id=' + CIP + '&patologia=espa', { waitUntil: 'load' });
        await page.waitForFunction(() => /años/.test((document.getElementById('patientGeneralAge') || {}).textContent || ''), null, { timeout: 15000 });
        const edad = await page.textContent('#patientGeneralAge');
        assert.match(edad, /^4\d años$/, edad);
        const basfi = await page.evaluate(() => {
            const visita = window.HubTools.normalizer.normalizeRecord({ ID_Paciente: 'X', BASFI_Result: '5.5' }, { pathology: 'espa' });
            return getVisitMetric(visita, 'basfi');
        });
        assert.equal(basfi, 5.5, 'el panel lee BASFI_Result');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_edad_basfi: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
