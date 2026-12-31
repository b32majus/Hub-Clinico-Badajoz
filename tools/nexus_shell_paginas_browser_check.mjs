#!/usr/bin/env node
// #956 tramo 5, colocación: <nx-shell> en las 17 páginas de Reuma y Farmacia (ver nexus_shell_paginas_check.mjs).
// Comprueba en navegador: la barra se monta con su menú y la página actual marcada, los ids que usa el código
// siguen en su sitio, el pie (Terminar) se ve sin desplazar, nada desborda en 1440 y 360 px, la visita sin exportar
// se recupera desde Inicio y se protege al descartar, Terminar pide confirmación, el enlace al panel del paciente conserva el
// CIP y la Home no lleva barra. Local (no corre en CI).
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
// B7 simula la latencia de Pages: cada petición espera `retardoMs`.
let retardoMs = 0;
const server = createServer((request, response) => setTimeout(() => {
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
}, retardoMs));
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
import { identificarReuma } from './lib/entrada_reuma.mjs';
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));



const REUMA = ['reuma_index', 'primera_visita', 'seguimiento', 'estadisticas', 'manage_professionals', 'dashboard_paciente', 'dashboard_search'];
const FARMACIA = ['farmacia_index', 'farmacia_validacion', 'farmacia_primera_visita', 'farmacia_seguimiento', 'farmacia_dashboard_paciente',
    'farmacia_dashboard_longitudinal', 'farmacia_actividad_servicio', 'farmacia_estadisticas', 'farmacia_farmacos', 'farmacia_profesionales'];
// Ya desbordaba antes de la barra nueva (204 px en la base): deuda H-13 de docs/deuda-tecnica.
const DESBORDE_PREVIO_MOVIL = new Set(['manage_professionals']);
const SIN_MENU = new Set(['dashboard_paciente', 'dashboard_search', 'farmacia_dashboard_longitudinal']);
const IDS = ['currentProfessional', 'patientSearch', 'clearPatientSearch', 'dbStatusIndicator', 'dbStatusIcon', 'dbStatusLabel', 'dbStatusTime'];
const IDS_FARM = ['catalogSidebarStatus', 'catalogSidebarNote', 'sidebarLoadCatalog', 'sidebarFileCatalog'];

try {
    await identificarReuma(page,base);
    await test('B1 las 17 páginas montan la barra, con sus ids dentro, la actual marcada y el pie a la vista', async () => {
        const problemas = [];
        for (const [p, modulo] of [...REUMA.map((x) => [x, 'reuma']), ...FARMACIA.map((x) => [x, 'farmacia'])]) {
            await page.setViewportSize({ width: 1440, height: 900 });
            await abrirFH(page, `${base}${p}.html`, { waitUntil: 'load' });
            await page.waitForSelector('nx-shell nav.nx-shell__nav', { timeout: 10000 });
            const r = await page.evaluate(({ ids, extra }) => {
                const shell = document.querySelector('nx-shell');
                const actuales = [...shell.querySelectorAll('a[aria-current="page"]')].map((a) => a.getAttribute('href'));
                const faltan = [...ids, ...extra].filter((id) => !shell.querySelector('#' + id));
                const terminar = shell.querySelector('.nx-shell__terminar');
                const caja = terminar ? terminar.getBoundingClientRect() : null;
                return { actuales, faltan, enlaces: shell.querySelectorAll('a.nx-shell__enlace[data-nav-link]').length,
                    terminarVisible: !!caja && caja.bottom <= window.innerHeight && caja.top >= 0,
                    main: !!document.querySelector('main.nx-marco__contenido'), cols: getComputedStyle(document.querySelector('.nx-marco')).gridTemplateColumns.split(' ').length,
                    desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth };
            }, { ids: IDS, extra: modulo === 'farmacia' ? IDS_FARM : [] });
            if (r.faltan.length) problemas.push(`${p}: faltan ${r.faltan.join(',')}`);
            if (r.enlaces < 5) problemas.push(`${p}: ${r.enlaces} enlaces`);
            if (SIN_MENU.has(p) ? r.actuales.length !== 0 : (r.actuales.length !== 1 || r.actuales[0] !== p + '.html')) problemas.push(`${p}: aria-current=${r.actuales}`);
            if (!r.terminarVisible) problemas.push(`${p}: Terminar fuera de la vista a 900 px`);
            if (!r.main) problemas.push(`${p}: sin main.nx-marco__contenido`);
            if (r.cols !== 2) problemas.push(`${p}: marco en ${r.cols} columnas a 1440`);
            if (r.desborde > 0) problemas.push(`${p}: desborde ${r.desborde}px a 1440`);
            await page.setViewportSize({ width: 360, height: 800 });
            await page.waitForTimeout(150);
            const mov = await page.evaluate(() => ({ cols: getComputedStyle(document.querySelector('.nx-marco')).gridTemplateColumns.split(' ').length,
                desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
            if (mov.cols !== 1) problemas.push(`${p}: marco en ${mov.cols} columnas a 360`);
            if (mov.desborde > 0 && !DESBORDE_PREVIO_MOVIL.has(p)) problemas.push(`${p}: desborde ${mov.desborde}px a 360`);
        }
        assert.deepEqual(problemas, []);
    });

    await test('B2 Inicio conserva la visita y cancelar el descarte protege el borrador (Reuma)', async () => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(base + 'primera_visita.html');
        await page.fill('#idPaciente', 'CIP-SYN-CAMBIOS');
        await page.fill('#fechaVisita', '2026-12-31');
        await page.fill('#nombrePaciente', 'Paciente de prueba');
        await page.click('nx-shell a.nx-shell__enlace[href="reuma_index.html"]');
        const volver = page.getByRole('button', { name: 'Volver a la visita', exact: true });
        await volver.waitFor();
        const aceptar = d => d.accept();
        page.removeAllListeners('dialog');
        try {
            const confirmacion = page.waitForEvent('dialog', { timeout: 5000 }).then(async d => {
                await d.dismiss();
                return d;
            });
            const [aviso] = await Promise.all([confirmacion,
                page.getByRole('button', { name: 'Descartar borrador', exact: true }).click()]);
            assert.equal(aviso.type(), 'confirm');
            assert.match(aviso.message(), /sin exportar/i);
        } finally {
            page.on('dialog', aceptar);
        }
        await volver.click();
        await page.getByRole('button', { name: 'Continuar visita', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('#idPaciente')?.value === 'CIP-SYN-CAMBIOS');
        assert.equal(await page.inputValue('#nombrePaciente'), 'Paciente de prueba');
        assert.equal(await page.inputValue('#fechaVisita'), '2026-12-31');
    });

    await test('B3 Terminar pide confirmación; «Seguir aquí» no hace nada y «Terminar» olvida al profesional y va a la Home', async () => {
        await abrirFH(page, `${base}farmacia_index.html`, { waitUntil: 'load' });
        await page.waitForSelector('nx-shell .nx-shell__terminar');
        await page.click('nx-shell .nx-shell__terminar');
        await page.waitForSelector('dialog[open]');
        await page.click('dialog[open] button:has-text("Seguir aquí")');
        assert.equal(await page.evaluate(() => sessionStorage.getItem('promueve.fh.profesional.sesion')), 'Profesional sintético QA');
        assert.ok(page.url().endsWith('farmacia_index.html'));
        await page.click('nx-shell .nx-shell__terminar');
        await page.waitForSelector('dialog[open]');
        await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('dialog[open] button:has-text("Terminar")')]);
        assert.equal(await page.evaluate(() => sessionStorage.getItem('promueve.fh.profesional.sesion')), null);
        assert.ok(/\/(index\.html)?$/.test(new URL(page.url()).pathname), page.url());
    });

    await test('B4 el enlace «Panel del paciente» de la barra conserva el CIP en el Seguimiento de Farmacia', async () => {
        // #714: el enlace de la barra ya no lleva el CIP en el href; el panel
        // recupera al paciente desde el puntero de sessionStorage.
        await abrirFH(page, `${base}farmacia_seguimiento.html?cip=${CIP}`, { waitUntil: 'load' });
        await page.waitForFunction((cip) => {
            const F = window.FarmaciaDemo;
            return !!F && typeof F.getQueryContext === 'function' && F.getQueryContext().cip === cip;
        }, CIP, { timeout: 10000 });
        const link = page.locator('nx-shell a.nx-shell__enlace[href*="farmacia_dashboard_paciente.html"]');
        await link.waitFor({ timeout: 10000 });
        const href = await link.getAttribute('href');
        const params = new URL(href, base).searchParams;
        assert.deepEqual(['cip', 'id', 'patient_id', 'identifier_system', 'generation', 'fh_session', 'patologia']
            .filter((key) => params.has(key)), [], `href ${JSON.stringify(href)}`);
        await Promise.all([page.waitForURL(/farmacia_dashboard_paciente\.html/, { timeout: 15000 }), link.click()]);
        await page.waitForFunction((cip) => {
            const F = window.FarmaciaDemo;
            return !!F && typeof F.getQueryContext === 'function' && F.getQueryContext().cip === cip;
        }, CIP, { timeout: 10000 });
    });

    await test('B5 la Home no lleva barra', async () => {
        for (const p of ['index', 'nexus_home']) {
            await abrirFH(page, `${base}${p}.html`, { waitUntil: 'load' });
            assert.equal(await page.locator('nx-shell').count(), 0, p);
        }
    });

    await test('B7 la barra se monta mientras la página aún carga, sin esperar al resto de scripts', async () => {
        // Sil, 21-11: con el módulo diferido, el menú tardaba ~2 s en salir (esperaba a los ~25 scripts de cada página).
        // B3 deja la sesión sin profesional: sin él, Reuma redirige a la pantalla de carga y se mediría otra página.
        await identificarReuma(page,base);
        retardoMs = 60;
        try {
            await page.addInitScript(() => {
                new MutationObserver((_, obs) => {
                    if (document.querySelector('nx-shell .nx-shell__nav')) { window.__tNav = performance.now(); obs.disconnect(); }
                }).observe(document, { childList: true, subtree: true });
                document.addEventListener('DOMContentLoaded', () => { window.__tDcl = performance.now(); });
            });
            for (const p of ['farmacia_index', 'farmacia_seguimiento', 'seguimiento']) {
                await abrirFH(page, `${base}${p}.html`, { waitUntil: 'load' });
                assert.ok(page.url().includes(`${p}.html`), `${p}: redirigió a ${page.url()}`);
                const { nav, dcl } = await page.evaluate(() => ({ nav: window.__tNav, dcl: window.__tDcl }));
                // Con el módulo diferido salía justo antes de DOMContentLoaded (~10 ms); ahora sale 1,5-2 s antes.
                assert.ok(nav && dcl - nav > 300, `${p}: menú a ${Math.round(nav)} ms, fin de carga a ${Math.round(dcl)} ms`);
            }
        } finally {
            retardoMs = 0;
        }
    });

    await test('B6 sin errores de consola en ninguna página', async () => {
        // «No hay datos cargados» es el mensaje propio de Estadísticas sin Excel (ya existía).
        assert.deepEqual(consoleErrors.filter((m) => !/No hay datos cargados/.test(m)), []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`nexus_shell_paginas_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
