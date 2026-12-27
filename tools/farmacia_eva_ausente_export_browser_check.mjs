#!/usr/bin/env node
// Issue #1104: Export V2 / libro de Farmacia. Ausente ≠ 0: EVA sin tocar y DLQI sin respuestas salen vacíos; EVA tocada (también tras F5) sale con su valor.
// Solo datos sintéticos.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIP = 'CIP-DEMO-FH-002';
const require = createRequire(import.meta.url);
const mixed = require('./fixtures/farmacia_ea_mixed_cohort_workbook.cjs');
mixed.loadModules();
const { P1 } = mixed;
const xlsxPath = path.join(mkdtempSync(path.join(os.tmpdir(), 'fh-eva-')), 'mixto_sintetico.xlsx');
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

function pvRow() {
    return page.evaluate(() => {
        const r = window.FarmaciaPrimeraVisita.buildFirstVisitExcelExport();
        if (!r.canCopy) return { error: r.reason };
        return { eva: r.rowObject.eva_dolor, dlqi: r.rowObject.dlqi, fields: r.rowArray, cols: window.FarmaciaExportBoundary.columns() };
    });
}
function col(result, name) {
    assert.ok(!result.error, 'export sin fila: ' + result.error);
    const i = result.cols.indexOf(name);
    assert.ok(i >= 0, 'columna ' + name + ' no existe');
    return result.fields[i];
}
function segRows() {
    return page.evaluate(() => {
        const S = window.FarmaciaSeguimiento;
        const model = S.buildFollowupVisitExportModel();
        return { model: model.common_visit, rows: S.buildFollowupExcelRows(model), cols: window.FarmaciaExportBoundary.columns() };
    });
}
async function tocar(id, valor) {
    await page.evaluate(([i, v]) => { const r = document.getElementById(i); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, [id, valor]);
}

try {
    await test('Primera visita: EVA sin tocar y DLQI sin respuestas salen vacíos en la fila', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html?cip=' + CIP, { waitUntil: 'load' });
        await page.waitForSelector('#fhPvProms');
        await page.selectOption('#fhPvProms', 'Sí');
        const r = await pvRow();
        assert.equal(col(r, 'eva_dolor'), '', 'eva_dolor sin tocar');
        assert.equal(col(r, 'dlqi'), '', 'dlqi sin respuestas');
    });

    await test('Primera visita: EVA tocada a 0 sale 0', async () => {
        await tocar('fhPvEvaDolorRange', '0');
        assert.equal(col(await pvRow(), 'eva_dolor'), '0', 'eva_dolor tocada a 0');
    });

    await test('Primera visita con paciente del libro: EVA tocada se conserva tras F5', async () => {
        await abrirFH(page, base + 'farmacia_index.html', { waitUntil: 'load' });
        await page.setInputFiles('#inputExcelFarmacia', xlsxPath);
        await page.waitForFunction(() => {
            const runtime = window.FarmaciaPatientFlowRuntime;
            const port = runtime && runtime.getDataPort && runtime.getDataPort();
            return !!(port && typeof port.listPatients === 'function' && port.listPatients().length > 0);
        }, null, { timeout: 10000 });
        await page.fill('#fhCipInput', P1.cip);
        await page.click('#fhSearchBtn');
        const action = page.locator(`a[data-fh-cip="${P1.cip}"]`, { hasText: 'Seguimiento' }).first();
        await action.waitFor({ state: 'visible', timeout: 10000 });
        await Promise.all([page.waitForURL(/farmacia_seguimiento\.html/, { timeout: 10000 }), action.click()]);
        await abrirFH(page, base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await page.waitForFunction((value) => (document.getElementById('fhPvCip') || {}).value === value, P1.cip, { timeout: 10000 });
        await page.selectOption('#fhPvServicio', 'Dermatología');
        await page.selectOption('#fhPvPatologia', 'Psoriasis');
        await page.selectOption('#fhPvProms', 'Sí');
        assert.equal(col(await pvRow(), 'eva_dolor'), '', 'eva_dolor sin tocar (paciente del libro)');
        await tocar('fhPvEvaDolorRange', '4');
        await page.reload({ waitUntil: 'load' });
        await page.waitForSelector('#fhPvProms');
        await page.waitForTimeout(300);
        assert.equal(await page.inputValue('#fhPvServicio'), 'Dermatología');
        assert.equal(await page.inputValue('#fhPvPatologia'), 'Psoriasis');
        assert.equal(await page.inputValue('#fhPvProms'), 'Sí', 'borrador restaurado');
        assert.equal(col(await pvRow(), 'eva_dolor'), '4', 'eva_dolor tras F5');
        const proms = await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2().map((p) => p.instrument + '=' + p.value));
        assert.ok(proms.includes('EVA_DOLOR=4'), 'PROM EVA tras F5: ' + proms.join(','));
        const pr = await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2().map((p) => p.instrument));
        assert.ok(!pr.includes('EVA_PRURITO'), 'EVA prurito sin tocar no debe aparecer tras F5');
    });

    await test('Seguimiento: EVA sin tocar y DLQI sin respuestas salen vacíos; tocada sale su valor', async () => {
        await abrirFH(page, base + 'farmacia_seguimiento.html?cip=' + CIP, { waitUntil: 'load' });
        await page.waitForFunction((value) => (document.getElementById('fhSegCip') || {}).value === value, CIP, { timeout: 10000 });
        await page.selectOption('#fhSegProms', 'Sí, recoger DLQI + EVA dolor/prurito');
        await page.waitForTimeout(200);
        let s = await segRows();
        assert.equal(s.model.eva_dolor, '', 'common_visit.eva_dolor sin tocar');
        assert.equal(s.model.eva_prurito, '', 'common_visit.eva_prurito sin tocar');
        assert.equal(s.model.dlqi, '', 'common_visit.dlqi sin respuestas');
        for (const row of s.rows) {
            assert.equal(row[s.cols.indexOf('eva_dolor')], '', 'fila eva_dolor sin tocar');
            assert.equal(row[s.cols.indexOf('dlqi')], '', 'fila dlqi sin respuestas');
        }
        await tocar('fhSegEvaDolorRange', '0');
        s = await segRows();
        assert.equal(s.model.eva_dolor, '0', 'common_visit.eva_dolor tocada a 0');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_eva_ausente_export: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
