#!/usr/bin/env node
// Issue #1108 (Sil 05-12): PROMs de Farmacia según el servicio, en Primera visita y Seguimiento.
// Dermatología igual que antes; Reumatología = RAPID3 (MDHAQ) + EVA dolor + EVA global; resto sin PROMs.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIP = 'CIP-DEMO-FH-003'; // paciente demo sintético de Reumatología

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


const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const SEG_SI = 'Sí, recoger DLQI + EVA dolor/prurito';
const visible = (sel) => page.locator(sel).first().isVisible();
async function tocar(id, valor) {
    await page.evaluate(([i, v]) => { const r = document.getElementById(i); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }, [id, valor]);
}
async function servicio(id, valor) {
    await page.selectOption('#' + id, valor);
    if (id === 'fhPvServicio' && valor) await page.selectOption('#fhPvPatologia', { index: 1 });
    await page.waitForTimeout(100);
}
async function responderMdhaq(p, valor, menos) {
    for (const l of LETRAS) {
        if (menos && menos.includes(l)) await page.selectOption(`#${p}Mdhaq${l}`, '');
        else await page.selectOption(`#${p}Mdhaq${l}`, valor);
    }
}
const instrumentos = (proms) => (proms || []).map((x) => x.instrument);

try {
    // ---------------- Primera visita ----------------
    await test('PV: lista de servicios sin «Farmacia Hospitalaria»; Alergología, Oncología y Otro se quedan', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html?cip=' + CIP, { waitUntil: 'load' });
        await page.waitForSelector('#fhPvServicio');
        await page.fill('#fhPvFecha', '2026-12-20');
        const opts = await page.$$eval('#fhPvServicio option', (os) => os.map((o) => o.value));
        assert.ok(!opts.includes('Farmacia Hospitalaria'), 'sobra Farmacia Hospitalaria: ' + opts.join('|'));
        for (const s of ['Dermatología', 'Reumatología', 'Digestivo', 'Alergología', 'Oncología', 'Otro']) assert.ok(opts.includes(s), 'falta ' + s);
    });

    await test('PV Dermatología: DLQI, EVA dolor y EVA prurito; sin RAPID3 ni EVA global', async () => {
        await servicio('fhPvServicio', 'Dermatología');
        await page.selectOption('#fhPvProms', 'Sí');
        assert.ok(await visible('#fhPvDlqiBlock'), 'DLQI visible');
        assert.ok(await visible('#fhPvEvaDolorRange'), 'EVA dolor visible');
        assert.ok(await visible('#fhPvEvaPruritoRange'), 'EVA prurito visible');
        assert.ok(!(await visible('#fhPvRapid3Block')), 'RAPID3 oculto');
        assert.ok(!(await visible('#fhPvEvaGlobalRange')), 'EVA global oculta');
        assert.ok(!(await visible('#fhPvPromsAviso')), 'sin aviso');
        await page.locator('#fhPvDlqiQuestions input[name="dlqi_q1"]').nth(1).check();
        await tocar('fhPvEvaPruritoRange', '6');
        const pr = await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2());
        assert.deepEqual(instrumentos(pr), ['DLQI', 'EVA_PRURITO'], 'Derma exporta como antes');
    });

    await test('PV Reumatología: 10 preguntas MDHAQ (texto de Reuma), EVA dolor y EVA global; sin DLQI ni prurito', async () => {
        await servicio('fhPvServicio', 'Reumatología');
        if (await page.inputValue('#fhPvProms') !== 'Sí') await page.selectOption('#fhPvProms', 'Sí');
        assert.ok(await visible('#fhPvRapid3Block'), 'RAPID3 visible');
        assert.ok(!(await visible('#fhPvDlqiBlock')), 'DLQI oculto');
        assert.ok(!(await visible('#fhPvEvaPruritoRange')), 'EVA prurito oculta');
        assert.ok(await visible('#fhPvEvaDolorRange'), 'EVA dolor visible');
        assert.ok(await visible('#fhPvEvaGlobalRange'), 'EVA global visible');
        const textos = await page.evaluate((ls) => ls.map((l) => {
            const sel = document.getElementById('fhPvMdhaq' + l);
            const lab = sel && document.querySelector('label[for="' + sel.id + '"]');
            return lab ? lab.textContent.replace(/\s+/g, ' ').trim() : null;
        }), LETRAS);
        const esperados = await page.evaluate(() => window.FarmaciaPromsServicio.MDHAQ_ITEMS.map((q) => q.texto.replace(/\s+/g, ' ').trim()));
        assert.deepEqual(textos, esperados, 'cada select con su label del módulo compartido');
        const opciones = await page.$$eval('#fhPvMdhaqA option', (os) => os.map((o) => o.value));
        assert.deepEqual(opciones, ['', '0', '1', '2', '3']);
    });

    await test('PV Reumatología: RAPID3 se calcula como en Reuma y se exporta con sus respuestas', async () => {
        await responderMdhaq('fhPv', '1');
        await tocar('fhPvEvaDolorRange', '2');
        await tocar('fhPvEvaGlobalRange', '3');
        assert.equal((await page.textContent('#fhPvRapid3Total')).trim(), '8.3');
        assert.match(await page.textContent('#fhPvRapid3Categoria'), /Moderada/);
        const pr = await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2());
        assert.deepEqual(instrumentos(pr), ['RAPID3', 'EVA_DOLOR', 'EVA_GLOBAL'], 'sin DLQI ni EVA prurito de Derma');
        const r = pr[0];
        assert.equal(r.value, 8.3);
        assert.equal(r.complete, true);
        assert.equal(r.answeredCount, 10);
        assert.deepEqual(r.answers, LETRAS.map((l) => ({ item: l.toLowerCase(), score: 1 })));
        assert.equal(pr[1].value, 2);
        assert.deepEqual(pr[2], { instrument: 'EVA_GLOBAL', value: 3, complete: true, answeredCount: 1, answers: null });
    });

    await test('PV Reumatología: texto JARA con RAPID3 y EVA global, sin DLQI ni prurito', async () => {
        if (!await page.inputValue('#fhPvFarmaco')) {
            await page.fill('#fhPvFarmaco', 'PRODUCTO-SINTETICO-R29');
            await page.press('#fhPvFarmaco','Tab');
        }
        await page.click('#fhPvExportTxt');
        await page.waitForTimeout(200);
        const txt = await page.evaluate(() => navigator.clipboard.readText());
        assert.ok(txt.includes('--- PROMs RAPID3 detallado ---'), 'título RAPID3');
        assert.ok(txt.includes('MDHAQ a: 1'), 'respuesta a');
        assert.ok(txt.includes('RAPID3 total: 8.3/30 (Actividad Moderada (6.1-12))'), 'total RAPID3');
        assert.ok(txt.includes('EVA Dolor: 2/10'), 'EVA dolor');
        assert.ok(txt.includes('EVA Global: 3/10'), 'EVA global');
        assert.ok(!/DLQI|EVA Prurito/.test(txt), 'sin DLQI ni prurito');
    });

    await test('PV Reumatología: MDHAQ incompleto → sin RAPID3 (ausente ≠ 0)', async () => {
        await page.selectOption('#fhPvMdhaqJ', '');
        assert.equal((await page.textContent('#fhPvRapid3Total')).trim(), '—');
        const pr = await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2());
        assert.deepEqual(instrumentos(pr), ['RAPID3', 'EVA_DOLOR', 'EVA_GLOBAL']); assert.equal(pr[0].value,null); assert.equal(pr[0].complete,false); assert.equal(pr[0].answers.length,9);
        await page.click('#fhPvExportTxt');
        await page.waitForTimeout(200);
        assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes('RAPID3: incompleto'));
    });

    await test('PV Reumatología: EVA global sin tocar no se exporta', async () => {
        await abrirFH(page, base + 'farmacia_primera_visita.html?cip=' + CIP, { waitUntil: 'load' });
        await page.waitForSelector('#fhPvServicio');
        await page.click('.nx-shell__terminar');
        await Promise.all([page.waitForNavigation(), page.locator('dialog[open]').getByRole('button',{name:'Terminar'}).click()]);
        await abrirFH(page, base + 'farmacia_primera_visita.html?cip=' + CIP, { waitUntil: 'load' });
        await page.waitForSelector('#fhPvServicio');
        await servicio('fhPvServicio', 'Reumatología');
        await page.selectOption('#fhPvProms', 'Sí');
        await tocar('fhPvEvaDolorRange', '0');
        const pr = await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2());
        assert.deepEqual(instrumentos(pr), ['EVA_DOLOR'], 'EVA dolor tocada a 0 sí; EVA global no');
    });

    for (const s of ['Digestivo', 'Alergología', 'Oncología', 'Otro']) {
        await test(`PV ${s}: sin PROMs, con aviso`, async () => {
            await servicio('fhPvServicio', s);
            assert.ok(!(await visible('#fhPvProms')), 'desplegable PROMs oculto');
            assert.ok(!(await visible('#fhPvPromsExpanded')), 'bloque oculto');
            assert.ok(await visible('#fhPvPromsAviso'), 'aviso visible');
            assert.equal((await page.textContent('#fhPvPromsAviso')).trim(), 'PROMs pendientes de definir para este servicio.');
            assert.equal(await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2()), null);
        });
    }

    await test('PV sin servicio e indicación no ofrece cuestionarios', async () => {
        await servicio('fhPvServicio', '');
        assert.ok(!(await visible('#fhPvProms')));
        assert.ok(await visible('#fhPvPromsAviso'));
        await page.selectOption('#fhPvServicio', 'Dermatología');
        assert.ok(!(await visible('#fhPvProms')));
        assert.ok(!(await visible('#fhPvDlqiBlock')));
        assert.ok(!(await visible('#fhPvRapid3Block')));
        assert.equal(await page.evaluate(() => window.FarmaciaPrimeraVisita.buildFirstVisitPromsV2()), null);
    });

    // ---------------- Seguimiento ----------------
    await test('Seg: lista de servicios sin «Farmacia Hospitalaria»', async () => {
        await abrirFH(page, base + 'farmacia_seguimiento.html?cip=' + CIP, { waitUntil: 'load' });
        await page.waitForFunction((value) => (document.getElementById('fhSegCip') || {}).value === value, CIP, { timeout: 10000 });
        const opts = await page.$$eval('#fhSegServicio option', (os) => os.map((o) => o.value));
        assert.ok(!opts.includes('Farmacia Hospitalaria'), 'sobra Farmacia Hospitalaria');
        for (const s of ['Dermatología', 'Reumatología', 'Digestivo', 'Alergología', 'Oncología', 'Otro']) assert.ok(opts.includes(s), 'falta ' + s);
    });

    await test('Seg: la opción de recoger PROMs se lee «Sí» y conserva su valor', async () => {
        const o = await page.$$eval('#fhSegProms option', (os) => os.map((x) => [x.value, x.textContent.trim()]));
        assert.ok(o.some(([v, t]) => v === SEG_SI && t === 'Sí'), JSON.stringify(o));
    });

    await test('Seg Reumatología: RAPID3, EVA dolor y EVA global; exporta sin DLQI ni prurito', async () => {
        await servicio('fhSegServicio', 'Dermatología');
        await page.selectOption('#fhSegProms', SEG_SI);
        assert.ok(await visible('#fhSegDlqiBlock'), 'DLQI visible en Derma');
        assert.ok(!(await visible('#fhSegRapid3Block')), 'RAPID3 oculto en Derma');
        await page.locator('#fhSegPromsExpanded input[name="dlqi_q1"]').nth(1).check();
        const lines = await page.evaluate(() => window.FarmaciaSeguimiento.buildSegLines().join(' '));
        assert.ok(lines.includes('DLQI incompleto (1/10'));
        assert.doesNotMatch(lines, /DLQI total:/);
        await servicio('fhSegServicio', 'Reumatología');
        if (await page.inputValue('#fhSegProms') !== SEG_SI) await page.selectOption('#fhSegProms', SEG_SI);
        assert.ok(await visible('#fhSegRapid3Block'), 'RAPID3 visible');
        assert.ok(!(await visible('#fhSegDlqiBlock')), 'DLQI oculto');
        assert.ok(!(await visible('#fhSegEvaPruritoRange')), 'EVA prurito oculta');
        assert.ok(await visible('#fhSegEvaGlobalRange'), 'EVA global visible');
        await responderMdhaq('fhSeg', '2');
        await tocar('fhSegEvaDolorRange', '5');
        await tocar('fhSegEvaGlobalRange', '7');
        assert.equal((await page.textContent('#fhSegRapid3Total')).trim(), '18.7');
        const pr = await page.evaluate(() => window.FarmaciaSeguimiento.buildFollowupPromsV2());
        assert.deepEqual(instrumentos(pr), ['RAPID3', 'EVA_DOLOR', 'EVA_GLOBAL']);
        assert.equal(pr[0].value, 18.7);
        assert.deepEqual(pr[0].answers, LETRAS.map((l) => ({ item: l.toLowerCase(), score: 2 })));
        assert.equal(pr[2].value, 7);
    });

    await test('Seg Reumatología: texto con RAPID3 y EVA global, sin DLQI ni prurito', async () => {
        const txt = await page.evaluate(() => window.FarmaciaSeguimiento.buildSegLines().join('\n'));
        assert.ok(txt.includes('PROMs seguimiento: Sí'), 'opción visible');
        assert.ok(txt.includes('RAPID3 total: 18.7/30 (Actividad Alta (>12))'), 'RAPID3');
        assert.ok(txt.includes('EVA Global: 7'), 'EVA global');
        assert.ok(!/DLQI|EVA Prurito/.test(txt), 'sin DLQI ni prurito');
    });

    await test('Seg Digestivo: sin PROMs, con aviso y sin exportar', async () => {
        await servicio('fhSegServicio', 'Digestivo');
        assert.ok(!(await visible('#fhSegProms')), 'desplegable oculto');
        assert.equal((await page.textContent('#fhSegPromsAviso')).trim(), 'PROMs pendientes de definir para este servicio.');
        assert.deepEqual(await page.evaluate(() => window.FarmaciaSeguimiento.buildFollowupPromsV2()), []);
        const txt = await page.evaluate(() => window.FarmaciaSeguimiento.buildSegLines().join('\n'));
        assert.ok(!/DLQI|EVA Prurito|RAPID3|EVA Global/.test(txt), 'texto sin instrumentos en Digestivo');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_proms_servicio_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
