#!/usr/bin/env node
// Issue #1099: texto JARA. Ausente ≠ 0 (EVA sin tocar, DLQI sin respuestas) y Seguimiento con textos visibles, no valores internos.
// Solo datos sintéticos.

import { abrirFH } from './lib/entrada_fh.mjs';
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
async function cargarPlantilla(tab){
    await abrirFH(tab, base+'farmacia_index.html');
    await tab.setInputFiles('#inputExcelFarmacia',path.join(ROOT,'templates','PROMueve_FH_Continuidad_DEMO.xlsx'));
    await tab.waitForFunction(()=>window.FarmaciaDataImports?.getBridgeReadModel()?.events.length===23);
}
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
    await test('Primera visita: el texto de un tratamiento manual no acredita validación', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.fill('#fhPvCip', 'CIP-SINTETICO-PV');
        await page.selectOption('#fhPvServicio', 'Dermatología');
        await page.selectOption('#fhPvPatologia', 'Psoriasis');
        await page.fill('#fhPvFecha', '2026-12-20');
        await page.fill('#fhPvFarmaco', 'PRODUCTO-SINTETICO-PV');
        await page.click('#fhPvExportTxt');
        const txt = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(txt.includes('Tratamiento de la primera visita: PRODUCTO-SINTETICO-PV'));
        assert.doesNotMatch(txt, /tratamiento validado/i);
        assert.doesNotMatch(await page.locator('main').innerText(), /tratamiento validado por farmacia/i);
    });

    await test('Primera visita: la edición de un tratamiento no hereda la validación del original', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.fill('#fhPvCip', 'CIP-DEMO-FH-003');
        await page.click('#fhPvCipSearchBtn');
        const grid = page.locator('#fhPvTratamientoGrid');
        assert.match(await grid.innerText(), /\bValidado\b/);
        await page.fill('#fhPvFecha', '2026-12-20');
        await page.fill('#fhPvFarmaco', 'ALTERNATIVA-SINTETICA');
        assert.doesNotMatch(await grid.innerText(), /\bvalidado\b/i);
        await page.click('#fhPvExportTxt');
        const txt = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(txt.includes('Tratamiento de la primera visita: ALTERNATIVA-SINTETICA'));
        assert.doesNotMatch(txt, /tratamiento validado/i);
    });

    await test('Primera visita: un CIP editado sin buscar no permite sacar datos de la captura anterior', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.fill('#fhPvCip', 'CIP-PV-ORIGEN');
        // La ficha previa puede seguir abierta. Resolver primero el nuevo CIP.
        if (await page.isHidden('#fhPvFarmaco')) await page.click('#fhPvCipSearchBtn');
        await page.fill('#fhPvFarmaco', 'FARMACO-PV-ORIGEN');
        await page.fill('#fhPvCip', 'CIP-PV-DESTINO');
        assert.ok(await page.isDisabled('#fhPvExportTxt'));
        assert.ok(await page.isDisabled('#fhPvExcelExportBtn'));
        await page.click('#fhPvCipSearchBtn');
        assert.equal(await page.inputValue('#fhPvFarmaco'), '');
        assert.equal(await page.inputValue('#fhPvCip'), 'CIP-PV-DESTINO');
        assert.ok(await page.isEnabled('#fhPvExportTxt'));
    });

    await test('Primera visita: EVA y DLQI sin recoger no salen como 0', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.selectOption('#fhPvServicio', 'Dermatología');
        await page.selectOption('#fhPvPatologia', 'Psoriasis');
        await page.fill('#fhPvCip', 'CIP-PV-DESTINO');
        await page.fill('#fhPvFarmaco', 'PRODUCTO-SINTETICO');
        await page.fill('#fhPvFecha', '2026-12-20');
        await page.selectOption('#fhPvProms', 'Sí');
        const before = await page.evaluate(() => navigator.clipboard.readText());
        const alert = page.waitForEvent('dialog');
        await page.click('#fhPvExportTxt');
        assert.match((await alert).message(), /PROM basales/);
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), before);
        await page.press('#fhPvEvaPruritoRange', 'End');
        await page.click('#fhPvExportTxt');
        const txt = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(txt.includes('EVA Dolor: sin registrar'));
        assert.ok(txt.includes('DLQI: sin respuestas registradas'));
        assert.doesNotMatch(txt, /DLQI total:/);
    });

    await test('Primera visita: EVA tocada a 0 sí sale como 0', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.selectOption('#fhPvServicio', 'Dermatología');
        await page.selectOption('#fhPvPatologia', 'Psoriasis');
        await page.fill('#fhPvCip', 'CIP-PV-DESTINO');
        await page.fill('#fhPvFarmaco', 'PRODUCTO-SINTETICO');
        await page.fill('#fhPvFecha', '2026-12-20');
        await page.selectOption('#fhPvProms', 'Sí');
        await page.press('#fhPvEvaDolorRange', 'End');
        await page.press('#fhPvEvaDolorRange', 'Home');
        await page.click('#fhPvExportTxt');
        const txt = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(txt.includes('EVA Dolor: 0/10'), 'EVA Dolor tocada');
        assert.ok(txt.includes('EVA Prurito: sin registrar'), 'EVA Prurito sin tocar');
    });

    await test('Primera visita: la estratificación sale en el texto; sin elegir, «—» (#1160)', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.fill('#fhPvCip', 'CIP-PV-DESTINO');
        await page.selectOption('#fhPvServicio', 'Dermatología');
        await page.selectOption('#fhPvPatologia', 'Psoriasis');
        await page.fill('#fhPvFarmaco', 'PRODUCTO-SINTETICO');
        await page.fill('#fhPvFecha', '2026-12-20');
        const texto = async () => { await page.click('#fhPvExportTxt'); return page.evaluate(() => navigator.clipboard.readText()); };
        assert.match(await texto(), /^Estratificación: —$/m);
        await page.selectOption('#fhPvEstratificacion', 'Nivel 2');
        assert.match(await texto(), /^Estratificación: Nivel 2$/m);
    });

    await test('Validación manual: cambio de CIP sin arrastre en JARA ni en Excel', async () => {
        const page = await context.newPage();
        let cancel = false;
        page.on('dialog', (d) => d.type() === 'confirm' && cancel ? d.dismiss() : d.accept());
        page.on('pageerror', (err) => consoleErrors.push(String(err)));
        try {
            await cargarPlantilla(page);
            await abrirFH(page, base + 'farmacia_validacion.html', { waitUntil: 'load' });
            async function manual() {
                await page.selectOption('#fhServicioManual', 'derma');
                await page.selectOption('#fhPatologiaManual', 'Psoriasis');
            }
            await manual();
            const cip = page.locator('#fhManualCip');
            await cip.fill('CIP-PRUEBA-A');
            await page.fill('#fhManualFarmaco', 'SOLICITADO-PRUEBA-A');
            await page.selectOption('#fhManualInduccion', 'si');
            await page.fill('#fhManualObservaciones', 'NOTA-PRUEBA-A');
            await page.fill('#fhValidadoFarmaco', 'DECISION-PRUEBA-A');
            await page.selectOption('#fhValidadoInduccion', 'no');
            await page.selectOption('#fhTipoValidacion','inicio_nuevo');
            await page.selectOption('#fhValEstado', 'pending');
            await page.fill('#fhValPendingReason','Pendiente de informe sintético');
            assert.equal(await page.inputValue('#fhValEstado'),'pending');
            cancel = true;
            await cip.fill('CIP-PRUEBA-CANCELAR');
            assert.ok(await page.isDisabled('#fhValExportTxt'));
            assert.ok(await page.isDisabled('#fhValExcelExportBtn'));
            assert.equal(await page.locator('[data-fh-continuidad]').count(),1);
            assert.equal(await page.getAttribute('#fhGoSeguimientoLink', 'href'), null);
            await cip.press('Tab');
            assert.equal(await cip.inputValue(), 'CIP-PRUEBA-A');
            assert.equal(await page.inputValue('#fhManualFarmaco'), 'SOLICITADO-PRUEBA-A');
            cancel = false;
            await cip.fill('');
            assert.ok(await page.isDisabled('#fhValExportTxt'));
            await cip.fill('CIP-PRUEBA-B');
            await cip.press('Tab');
            await page.waitForFunction(() => document.getElementById('fhManualFarmaco').value === '', null, { timeout: 3500 });
            await manual();
            assert.equal(await cip.inputValue(), 'CIP-PRUEBA-B');
            for (const id of ['fhManualFarmaco', 'fhManualInduccion', 'fhManualObservaciones', 'fhValidadoFarmaco', 'fhValidadoInduccion', 'fhValEstado']) {
                assert.equal(await page.inputValue('#' + id), '', id);
            }
            await page.fill('#fhManualFarmaco', 'SOLICITADO-PRUEBA-B');
            await page.selectOption('#fhTipoValidacion','inicio_nuevo');
            await page.selectOption('#fhValEstado', 'pending');
            await page.fill('#fhValPendingReason','Pendiente de informe sintético');
            for (const id of ['fhValExportTxt', 'fhValExcelExportBtn']) {
                await page.click('#' + id);
                await page.waitForFunction(async (excel) => {
                    const text = await navigator.clipboard.readText();
                    return excel ? text.split('\t').length===168 && text.includes('CIP-PRUEBA-B') : text.includes('CIP-PRUEBA-B');
                }, id === 'fhValExcelExportBtn', { timeout: 3000 });
                const salida = await page.evaluate(() => navigator.clipboard.readText());
                assert.ok(salida.includes('CIP-PRUEBA-B') && !salida.includes('PRUEBA-A'));
                if (id === 'fhValExcelExportBtn') assert.ok(salida.split('\t').includes(JSON.stringify('CIP-PRUEBA-B')));
            }
            await cip.fill('CIP-PRUEBA-A');
            await cip.press('Tab');
            await page.waitForFunction(() => document.getElementById('fhManualFarmaco').value === '', null, { timeout: 3500 });
            await manual();
            assert.equal(await cip.inputValue(), 'CIP-PRUEBA-A');
            assert.equal(await page.inputValue('#fhManualFarmaco'), '');
            assert.ok(!page.url().includes('CIP-PRUEBA'));
        } finally { await page.close(); }
    });

    await test('Validación: peso, observaciones y estudio prebiológico en texto y fila (#1160)', async () => {
        await cargarPlantilla(page);
        await abrirFH(page, base + 'farmacia_validacion.html', { waitUntil: 'load' });
        await page.selectOption('#fhOrigenEntrada', 'manual_farmacia');
        await page.selectOption('#fhServicioManual', 'derma');
        await page.selectOption('#fhPatologiaManual', 'Psoriasis');
        await page.fill('#fhManualCip', 'CIP-SINTETICO-1160');
        await page.selectOption('#fhTipoValidacion','inicio_nuevo');
        await page.selectOption('#fhValEstado', 'pending');
        await page.fill('#fhValPendingReason','Pendiente de informe sintético');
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
        await page.waitForFunction(async () => (await navigator.clipboard.readText()).includes('CIP-SINTETICO-1160'));
        const celdas = await page.evaluate(async () => {
            const v = (await navigator.clipboard.readText()).split('\t');
            const c = window.FarmaciaExportV2Core.ROW_COLUMNS;
            const obs = JSON.parse(v[c.indexOf('clinical_observations_json')]);
            return [v.length===168, ...['tb_estado','serologias_estado','vacunas_estado'].map(code=>obs.find(o=>o.code===code)?.value),v[c.indexOf('prebiologic_required')]];
        });
        assert.deepEqual(celdas, [true, 'Positivo - tratado', 'VHB: Negativo; VHC: Pendiente', 'No', '']);
    });

    await test('Validación: otro CIP no hereda el estudio del paciente cargado (#1160)', async () => {
        await abrirFH(page, base + 'farmacia_validacion.html', { waitUntil: 'load' });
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
        await Promise.all([
            page.waitForEvent('load', { timeout: 5000 }),
            page.locator('#fhManualCip').press('Tab')
        ]);
        await page.selectOption('#fhServicioManual', 'derma');
        await page.selectOption('#fhPatologiaManual', 'Psoriasis');
        assert.equal(await page.inputValue('#fhManualCip'), 'CIP-SINTETICO-OTRO');
        assert.deepEqual(await pre(), null, 'el estudio del paciente cargado no viaja con otro CIP: ' + JSON.stringify(await pre()));
        assert.ok(!(await page.evaluate(() => window.FarmaciaValidacion.buildValidationLines().join('\n'))).includes('Mantoux/IGRA: Negativo'));
    });

    await test('Validación desde Enfermería: cambiar CIP separa también la solicitud y el estudio', async () => {
        const nurse = await context.newPage();
        nurse.setDefaultTimeout(6000);
        nurse.on('dialog', (dialog) => dialog.accept());
        nurse.on('pageerror', (error) => consoleErrors.push(String(error)));
        try {
            await cargarPlantilla(nurse);
            await nurse.setInputFiles('#inputExcelEnfermeria', path.join(ROOT, 'tools', 'fixtures', 'enfermeria_v6_sintetico_v1.xlsx'));
            await nurse.getByText('Excel Enfermería cargado · 5 registros', { exact: false }).first().waitFor({ state: 'attached' });
            await nurse.locator('nx-shell a[href="farmacia_actividad_servicio.html"]').click();
            // Solo las dos solicitudes que el libro declara OK FARMACIA ofrecen la acción.
            for (const [id, form, field, sid] of [
                ['CIP-DEMO-ENF-004', 'formDigestivo', 'fhDigCip', 'SOL-DIG-000005'],
                ['CIP-DEMO-ENF-001', 'formDerma', 'fhDermaCip', 'SOL-DER-000002']
            ]) {
                await nurse.locator('#actividadPendientesPanel [data-pendientes-solicitud="' + sid + '"] a[data-enf-action="validar"][data-fh-cip="' + id + '"]').click();
                await nurse.waitForFunction(() => document.getElementById('fhOrigenEntrada').value === 'excel_enfermeria');
                await nurse.locator('#' + form).waitFor({ state: 'visible' });
                const value = await nurse.inputValue('#' + field);
                assert.equal(value, id);
                assert.equal(await nurse.inputValue(field === 'fhDermaCip' ? '#fhDermaFarmaco' : '#fhDigFarmaco'),
                    field === 'fhDermaCip' ? 'Secukinumab' : 'Vedolizumab');
                await nurse.selectOption('#fhTipoValidacion','inicio_nuevo');
                await nurse.selectOption('#fhValEstado', 'pending');
                await nurse.fill('#fhValPendingReason','Pendiente de informe sintético');
                await nurse.click('#fhValExcelExportBtn');
                await nurse.waitForFunction(async sid => (await navigator.clipboard.readText()).split('\t').includes(JSON.stringify(sid)), sid);
                const row = await nurse.evaluate(() => navigator.clipboard.readText());
                assert.ok(row.split('\t').includes(JSON.stringify(id)) && row.split('\t').includes(JSON.stringify(sid)), 'paciente y referencia de ' + sid);
                if (sid !== 'SOL-DER-000002') await nurse.locator('nx-shell a[href="farmacia_actividad_servicio.html"]').click();
            }
            const cip = nurse.locator('#fhDermaCip');

            await nurse.fill('#fhValidadoFarmaco', 'SOLO-ENFERMERIA-A');
            await cip.fill('CIP-PRUEBA-NUEVA');
            await Promise.all([nurse.waitForEvent('load'), cip.press('Tab')]);
            assert.ok(!nurse.url().includes('solicitud_id'));
            await nurse.selectOption('#fhServicioManual', 'derma');
            await nurse.selectOption('#fhPatologiaManual', 'Psoriasis');
            assert.equal(await nurse.inputValue('#fhManualCip'), 'CIP-PRUEBA-NUEVA');
            assert.equal(await nurse.inputValue('#fhValidadoFarmaco'), '');
            await nurse.selectOption('#fhTipoValidacion','inicio_nuevo');
            await nurse.selectOption('#fhValEstado', 'pending');
            await nurse.fill('#fhValPendingReason','Pendiente de informe sintético');
            await nurse.click('#fhValExcelExportBtn');
            await nurse.waitForFunction(async () => (await navigator.clipboard.readText()).split('\t').includes(JSON.stringify('CIP-PRUEBA-NUEVA')));
            const excel = await nurse.evaluate(() => navigator.clipboard.readText());
            assert.doesNotMatch(excel, /SOL-DER-|CIP-DEMO-ENF-001|SOLO-ENFERMERIA-A/);
        } finally { await nurse.close(); }
    });

    await test('Seguimiento: valores visibles, no internos; EVA sin recoger', async () => {
        await abrirFH(page, base + 'farmacia_index.html', { waitUntil: 'load' });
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
        assert.ok(txt.includes('Movimiento terapéutico: No consta'));
        await page.selectOption('#fhSegTipoRelacionTerapia','sin_cambios');
        const chosen = await page.evaluate(() => window.FarmaciaSeguimiento.buildSegLines().join('\n'));
        assert.ok(chosen.includes('Movimiento terapéutico: Sin cambios'));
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
