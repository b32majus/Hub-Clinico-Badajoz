#!/usr/bin/env node
// PLANTILLA — check de navegador (copiar a tools/<nombre>_browser_check.mjs y rellenar).
// Qué comprueba (#1098): panel del paciente sin «L?», «No consta» en comorbilidades,
// última visita desde episodios, sin paciente no carga FH-001, analítica demo de FH-002 coherente.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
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
    const open = async (cip) => {
        await abrirFH(page, base + 'farmacia_dashboard_paciente.html' + (cip ? '?cip=' + cip : ''), { waitUntil: 'load' });
        await page.waitForTimeout(2000);
    };
    await test('las líneas biológicas salen como L1, L2… y nunca L?', async () => {
        for (const cip of ['CIP-DEMO-FH-001', 'CIP-DEMO-FH-002', 'CIP-DEMO-FH-004']) {
            await open(cip);
            const text = await page.locator('#biologicLinesContainer').innerText();
            assert.ok(!/L\?/.test(text), cip + ' tiene «L?»: ' + text.slice(0, 120));
            assert.ok(/L1/.test(text), cip + ' sin L1');
        }
    });
    await test('FH-003: la última visita sale de sus episodios de Farmacia (20-05-2026)', async () => {
        await open('CIP-DEMO-FH-003');
        assert.equal((await page.locator('#patientLastVisit').textContent()).trim(), '2026-05-20');
    });
    await test('FH-002 sin episodios mantiene «—» (ausente no se inventa)', async () => {
        await open('CIP-DEMO-FH-002');
        assert.equal((await page.locator('#patientLastVisit').textContent()).trim(), '—');
    });
    await test('sin comorbilidades dice «No consta», no «Sin comorbilidades registradas»', async () => {
        await open('CIP-DEMO-FH-002');
        const text = await page.locator('#comorbiditiesContainer').innerText();
        assert.ok(/No consta/.test(text) && !/Sin comorbilidades/.test(text), text.slice(0, 120));
    });
    await test('abrir el panel sin paciente no carga FH-001', async () => {
        const limpio = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const pagina = await limpio.newPage();
        await abrirFH(pagina, base + 'farmacia_dashboard_paciente.html', { waitUntil: 'load' });
        await pagina.waitForTimeout(2000);
        assert.notEqual((await pagina.locator('#patientIdBadge').textContent()).trim(), 'CIP-DEMO-FH-001');
        assert.ok(/Ning\u00FAn paciente/.test(await pagina.locator('#patientName').textContent()));
        await limpio.close();
    });
    await test('Quick View de FH-002: analítica OK y vacunación pendiente (igual que el panel)', async () => {
        await abrirFH(page, base + 'farmacia_index.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.FarmaciaDemo, null, { timeout: 10000 });
        const text = await page.evaluate(() => {
            const r = window.FarmaciaDemo.readPatientByCipSync('CIP-DEMO-FH-002');
            return r && r.patient ? r.patient.analitica : '';
        });
        assert.ok(/completa/i.test(text) && /vacunación pendiente/i.test(text), text);
    });
    await test('FH-002 (sin visitas): la actividad clínica enseña IHS4 y Hurley de la solicitud, marcados como tal', async () => {
        await open('CIP-DEMO-FH-002');
        const text = await page.locator('#clinicalActivityContainer').innerText();
        assert.ok(!/Sin datos de actividad/.test(text), 'sigue diciendo «Sin datos»: ' + text.slice(0, 120));
        assert.ok(/IHS4/.test(text) && /\b12\b/.test(text), 'falta IHS4 12: ' + text.slice(0, 160));
        assert.ok(/hurley/i.test(text) && /III/.test(text), 'falta Hurley III: ' + text.slice(0, 160));
        assert.ok(/solicitud/i.test(text), 'no dice que el dato viene de la solicitud: ' + text.slice(0, 160));
    });
    await test('FH-001 (con visitas) mantiene su actividad de las visitas, sin la marca de solicitud', async () => {
        await open('CIP-DEMO-FH-001');
        const text = await page.locator('#clinicalActivityContainer').innerText();
        assert.ok(/IHS4/.test(text) && !/solicitud/i.test(text), text.slice(0, 160));
    });
    await test('FH-004 (Reumatología) abre en Validación el bloque de Reuma, no el de Dermatología', async () => {
        await abrirFH(page, base + 'farmacia_validacion.html?cip=CIP-DEMO-FH-004', { waitUntil: 'load' });
        await page.waitForTimeout(2500);
        assert.equal(await page.locator('#formReuma').isVisible(), true, '#formReuma oculto');
        assert.equal(await page.locator('#formDerma').isVisible(), false, '#formDerma visible');
    });
    await test('FH-002 (Dermatología) sigue abriendo en Validación el bloque de Dermatología', async () => {
        await abrirFH(page, base + 'farmacia_validacion.html?cip=CIP-DEMO-FH-002', { waitUntil: 'load' });
        await page.waitForTimeout(2500);
        assert.equal(await page.locator('#formDerma').isVisible(), true, '#formDerma oculto');
    });
    await test('leyenda del gráfico: HAQ como variable clínica y como PROM no repite el mismo nombre', async () => {
        await open('CIP-DEMO-FH-004');
        const opciones = await page.evaluate(() => ['clinical-var-select', 'prom-select'].map((id) => Array.from(document.getElementById(id).options).map((o) => o.value)));
        assert.ok(opciones[0].includes('haq') && opciones[1].includes('haq'), 'HAQ no está en los dos desplegables: ' + JSON.stringify(opciones));
        await page.selectOption('#clinical-var-select', 'haq');
        await page.selectOption('#prom-select', 'haq');
        await page.waitForTimeout(500);
        const items = await page.locator('.longitudinal-axis-legend__item').allInnerTexts();
        assert.equal(items.length, 2, 'esperaba dos elementos de leyenda: ' + JSON.stringify(items));
        const nombres = items.map((t) => t.replace(/\(eje.*$/, '').trim());
        assert.notEqual(nombres[0], nombres[1], 'la leyenda repite el nombre: ' + JSON.stringify(items));
        assert.ok(/actividad/i.test(items[0]) && /PROM|cuestionario/i.test(items[1]), 'no distingue la fuente: ' + JSON.stringify(items));
    });
    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`panel QA 1098: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
