#!/usr/bin/env node
// Issue #1099: texto JARA. Ausente ≠ 0 (EVA sin tocar, DLQI sin respuestas) y Seguimiento con textos visibles, no valores internos.
// Solo datos sintéticos.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const mixed = require('./fixtures/farmacia_ea_mixed_cohort_workbook.cjs');
mixed.loadModules();
const { P1 } = mixed;
const xlsxPath = path.join(mkdtempSync(path.join(os.tmpdir(), 'fh-jara-')), 'mixto_sintetico.xlsx');
writeFileSync(xlsxPath, mixed.workbookBuffer());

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



try {
    await test('Primera visita: EVA y DLQI sin recoger no salen como 0', async () => {
        await page.goto(base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.waitForSelector('#fhPvProms');
        await page.selectOption('#fhPvProms', 'Sí');
        await page.click('#fhPvExportTxt');
        const txt = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(txt.includes('EVA Dolor: sin registrar'), 'EVA Dolor: ' + (txt.match(/EVA Dolor:.*/) || ['falta'])[0]);
        assert.ok(txt.includes('EVA Prurito: sin registrar'), 'EVA Prurito: ' + (txt.match(/EVA Prurito:.*/) || ['falta'])[0]);
        assert.ok(txt.includes('DLQI: sin respuestas registradas'));
        assert.ok(!/DLQI total: 0\/30/.test(txt), 'DLQI total no debe ser 0/30 sin respuestas');
        assert.ok(!/DLQI total: [^\n]*\/30/.test(txt), 'sin respuestas no hay total');
    });

    await test('Primera visita: EVA tocada a 0 sí sale como 0', async () => {
        await page.goto(base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.selectOption('#fhPvProms', 'Sí');
        await page.evaluate(() => {
            const r = document.getElementById('fhPvEvaDolorRange');
            r.value = '0'; r.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await page.click('#fhPvExportTxt');
        const txt = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(txt.includes('EVA Dolor: 0/10'), 'EVA Dolor tocada');
        assert.ok(txt.includes('EVA Prurito: sin registrar'), 'EVA Prurito sin tocar');
    });

    await test('Primera visita: la estratificación sale en el texto; sin elegir, «—» (#1160)', async () => {
        await page.goto(base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        const texto = async () => { await page.click('#fhPvExportTxt'); return page.evaluate(() => navigator.clipboard.readText()); };
        assert.match(await texto(), /^Estratificación: —$/m);
        await page.selectOption('#fhPvEstratificacion', 'Nivel 2');
        assert.match(await texto(), /^Estratificación: Nivel 2$/m);
    });

    await test('Validación: peso, observaciones y estudio prebiológico en texto y fila (#1160)', async () => {
        await page.goto(base + 'farmacia_validacion.html', { waitUntil: 'load' });
        await page.selectOption('#fhOrigenEntrada', 'manual_farmacia');
        await page.selectOption('#fhServicioManual', 'derma');
        await page.selectOption('#fhPatologiaManual', 'Psoriasis');
        await page.fill('#fhManualCip', 'CIP-SINTETICO-1160');
        await page.selectOption('#fhValEstado', 'pending');
        const leer = () => page.evaluate(() => ({
            txt: window.FarmaciaValidacion.buildValidationLines().join('\n'),
            pre: window.FarmaciaValidacion.buildValidationExcelExportData().prebiologico,
            obs: window.FarmaciaValidacion.buildExcelGeneralObservations({}, '')
        }));
        const vacio = await leer();
        assert.equal(vacio.pre, null, 'sin estudio, la fila queda vacía');
        assert.match(vacio.txt, /^Peso: —$/m);
        await page.fill('#fhManualPeso', '72 kg');
        await page.fill('#fhManualObservaciones', 'Nota de origen sintética');
        await page.evaluate(() => {
            const marcar = (name, value) => { const r = document.querySelector(`input[name="${name}"][value="${value}"]`); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); };
            marcar('fhAnaliticaMantoux_rb', 'Positivo - tratado');
            marcar('fhAnaliticaSerologiasVhb_rb', 'Negativo');
            marcar('fhAnaliticaSerologiasVhc_rb', 'Pendiente');
            marcar('fhAnaliticaVacunacion_rb', 'no');
        });
        const lleno = await leer();
        for (const linea of ['Peso: 72 kg', 'Observaciones del servicio origen: Nota de origen sintética', 'Mantoux/IGRA: Positivo - tratado', 'Vacunación: No']) {
            assert.ok(lleno.txt.split('\n').includes(linea), 'falta «' + linea + '»');
        }
        assert.deepEqual(lleno.pre, { tb: 'Positivo - tratado', serologias: 'VHB: Negativo; VHC: Pendiente', vacunas: 'No' });
        assert.ok(lleno.obs.includes('Peso: 72 kg'));
        await page.click('#fhValExcelExportBtn');
        await page.waitForFunction(async () => (await navigator.clipboard.readText()).startsWith('CIP-SINTETICO-1160'));
        const celdas = await page.evaluate(async () => { const v = (await navigator.clipboard.readText()).split('\t'); const c = window.FarmaciaExcelRowExport.WO8_COLUMNS; return [c.length === v.length, v[c.indexOf('tb_estado')], v[c.indexOf('serologias_estado')], v[c.indexOf('vacunas_estado')], v[c.indexOf('requiere_prebiologico')]]; });
        assert.deepEqual(celdas, [true, 'Positivo - tratado', 'VHB: Negativo; VHC: Pendiente', 'No', '']);
    });

    await test('Validación: otro CIP no hereda el estudio del paciente cargado (#1160)', async () => {
        await page.goto(base + 'farmacia_validacion.html', { waitUntil: 'load' });
        await page.evaluate(() => {
            const con = window.FarmaciaDemo.pacientes || window.FarmaciaDemo.patients || [];
            const p = (Array.isArray(con) ? con : Object.values(con)).find((x) => x.analiticaEstruct && x.analiticaEstruct.mantoux === 'Negativo');
            sessionStorage.setItem('promueve.fh.currentPatientPointer.v1', JSON.stringify({ cip: p.cip, patologia: p.patologia }));
        });
        await page.reload({ waitUntil: 'load' });
        const pre = () => page.evaluate(() => window.FarmaciaValidacion.buildValidationExcelExportData().prebiologico);
        await page.waitForFunction(() => { const d = window.FarmaciaValidacion.buildValidationExcelExportData(); return d.prebiologico && d.prebiologico.tb === 'Negativo'; }, null, { timeout: 10000 });
        await page.selectOption('#fhOrigenEntrada', 'manual_farmacia');
        await page.selectOption('#fhServicioManual', 'derma');
        await page.selectOption('#fhPatologiaManual', 'Psoriasis');
        await page.fill('#fhManualCip', 'CIP-SINTETICO-OTRO');
        await page.locator('#fhManualCip').dispatchEvent('change');
        assert.deepEqual(await pre(), null, 'el estudio del paciente cargado no viaja con otro CIP: ' + JSON.stringify(await pre()));
        assert.ok(!(await page.evaluate(() => window.FarmaciaValidacion.buildValidationLines().join('\n'))).includes('Mantoux/IGRA: Negativo'));
    });

    await test('Seguimiento: valores visibles, no internos; EVA sin recoger', async () => {
        await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await page.setInputFiles('#inputExcelFarmacia', xlsxPath);
        await page.waitForFunction(() => {
            const runtime = window.FarmaciaPatientFlowRuntime;
            const port = runtime && runtime.getDataPort && runtime.getDataPort();
            return !!(port && typeof port.listPatients === 'function' && port.listPatients().length > 0);
        }, null, { timeout: 10000 });
        await page.fill('#fhCipInput', P1.cip);
        await page.click('#fhSearchBtn');
        const action = page.locator(`a.btn-primary[data-fh-cip="${P1.cip}"]`, { hasText: 'Seguimiento' }).first();
        await action.waitFor({ state: 'visible', timeout: 10000 });
        await action.click();
        await page.waitForURL(/farmacia_seguimiento\.html/, { timeout: 10000 });
        await page.waitForFunction((value) => (document.getElementById('fhSegCip') || {}).value === value, P1.cip, { timeout: 10000 });
        await page.fill('#fhSegFecha', '2026-10-31');
        await page.locator('#fhSegFecha').dispatchEvent('change');
        await page.waitForTimeout(200);
        const txt = await page.evaluate(() => window.FarmaciaSeguimiento.buildSegLines().join('\n'));
        for (const interno of ['sin_cambios', 'no_consta', 'optimizacion', 'suspension']) {
            assert.ok(!txt.includes(interno), 'valor interno en el texto: ' + interno + '\n' + txt.split('\n').filter((l) => l.includes(interno)).join(' | '));
        }
        assert.ok(txt.includes('Movimiento terapéutico: Sin cambios'));
        assert.ok(!/EVA (Dolor|Prurito): 0\b/.test(txt), 'EVA sin recoger no es 0');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_texto_jara_ausentes: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
