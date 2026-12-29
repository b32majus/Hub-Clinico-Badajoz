#!/usr/bin/env node
// Botones «Ninguna»/«Sin hallazgos» en los bloques de casillas de Reuma (#1062, tramo 2).
// Comprueba: pieza nx-bloque en 8 bloques de Primera visita y 6 de Seguimiento (SLEDAI-2K, #1083); pulsar «Ninguna» desmarca
// el bloque y marcar una casilla lo deshace; «Sin cambios» no cuenta como casilla; el recolector lee cada
// bloque por separado (psoriasis/uveítis de extraarticular ≠ antecedentes) y datos.ninguna; Seguimiento
// recoge comorbilidad, extraArticular y entesitis; el Excel saca NO solo si el bloque está respondido.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { abrirCasoReuma } from './lib/pestana_reuma.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';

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



const PV = {
    afectacionPsoriasis: 'Sin hallazgos', extraArticular: 'Ninguna', comorbilidad: 'Ninguna', toxicos: 'Ninguna',
    antecedentesFamiliares: 'Ninguna', entesitis: 'Sin hallazgos', extraArticularAR: 'Ninguna', sledai: 'Sin actividad'
};
const SEG = { antecedentesFamiliares: 'Ninguna', toxicos: 'Ninguna', extraArticular: 'Ninguna', comorbilidad: 'Ninguna', entesitis: 'Sin hallazgos', lei: 'Sin hallazgos', extraArticularAR: 'Ninguna', sledai: 'Sin actividad' };

// Excel sintético mínimo para pasar la puerta de sesión de Reuma (como reuma_pcr_units_browser_check).
const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-ninguna-')), 'reuma_ninguna_sintetico.xlsx');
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
    try {
        await page.waitForFunction(() => window.NexusBloqueNinguna && window.HubTools && window.HubTools.form
            && typeof window.HubTools.form.recopilarDatosFormulario === 'function'
            && typeof window.generarFilaCSV_Base === 'function', null, { timeout: 15000 });
    } catch {
        const falta = await page.evaluate(() => ({ ninguna: !!window.NexusBloqueNinguna, hub: !!(window.HubTools && window.HubTools.form),
            recolector: typeof (window.HubTools && window.HubTools.form && window.HubTools.form.recopilarDatosFormulario),
            fila: typeof window.generarFilaCSV_Base, url: location.pathname }));
        throw new Error('página sin cargar: ' + JSON.stringify(falta));
    }
}

function bloques() {
    return page.evaluate(() => [...document.querySelectorAll('.nx-bloque[data-nx-bloque]')].map((el) => {
        const b = el.querySelectorAll('.nx-bloque__ninguna');
        const boton = b[0];
        const texto = boton ? [...boton.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim() : '';
        return { nombre: el.dataset.nxBloque, botones: b.length, texto, tipo: boton && boton.type, pulsado: boton && boton.getAttribute('aria-pressed') };
    }));
}

async function comprobarBloques(esperados) {
    const lista = await bloques();
    const nombres = lista.map((b) => b.nombre).sort();
    assert.deepEqual(nombres, Object.keys(esperados).sort());
    for (const b of lista) {
        assert.equal(b.botones, 1, `${b.nombre}: un solo botón`);
        assert.equal(b.texto, esperados[b.nombre], `${b.nombre}: texto`);
        assert.equal(b.tipo, 'button');
        assert.equal(b.pulsado, 'false');
    }
}

const pulsar = (nombre) => page.evaluate((n) => document.querySelector(`[data-nx-bloque="${n}"] .nx-bloque__ninguna`).click(), nombre);
const chip = (nombre, valor) => page.evaluate(([n, v]) => document.querySelector(`[data-nx-bloque="${n}"] .toggle-btn[data-value="${v}"]`).click(), [nombre, valor]);
const casilla = (selector) => page.evaluate((s) => { const c = document.querySelector(s); c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); }, selector);
const estado = (nombre) => page.evaluate((n) => window.NexusBloqueNinguna.estado(n), nombre);

try {
    await test('PV: 8 bloques con su botón y texto (SLEDAI-2K desde #1083)', async () => {
        await abrir('primera_visita.html');
        await comprobarBloques(PV);
    });

    await test('PV: «Ninguna» desmarca el bloque y una casilla lo deshace', async () => {
        await chip('comorbilidad', 'hta');
        await pulsar('comorbilidad');
        assert.equal(await estado('comorbilidad'), 'SI');
        assert.equal(await page.locator('[data-nx-bloque="comorbilidad"] .toggle-btn.active').count(), 0);
        assert.equal(await page.getAttribute('[data-nx-bloque="comorbilidad"] .nx-bloque__ninguna', 'aria-pressed'), 'true');
        await chip('comorbilidad', 'dm');
        assert.equal(await estado('comorbilidad'), '');
        await casilla('[data-nx-bloque="toxicos"] input[name="toxico"][value="tabaco"]');
        await pulsar('toxicos');
        assert.equal(await page.locator('[data-nx-bloque="toxicos"] input[value="tabaco"]').isChecked(), false);
        assert.equal(await estado('toxicos'), 'SI');
        await pulsar('toxicos');
        assert.equal(await estado('toxicos'), '', 'pulsar otra vez deshace');
    });

    await test('PV: recolector separa extraarticular de antecedentes y lee «Ninguna»', async () => {
        await abrir('primera_visita.html');
        await page.selectOption('#diagnosticoPrimario', 'espa');
        await chip('antecedentesFamiliares', 'psoriasis');
        await chip('extraArticular', 'uveitis');
        await pulsar('comorbilidad');
        const d = await page.evaluate(() => window.HubTools.form.recopilarDatosFormulario());
        assert.equal(d.antecedentesFamiliares.psoriasis, 'SI');
        assert.equal(d.extraArticular.psoriasis, 'NO');
        assert.equal(d.extraArticular.uveitis, 'SI');
        assert.equal(d.antecedentesFamiliares.uveitis, 'NO');
        assert.equal(d.comorbilidad.gota, undefined, 'Gota solo se ofrece en APs: oculta = ausente, no NO');
        assert.equal(d.ninguna.comorbilidad, 'SI');
        for (const n of Object.keys(PV).filter((k) => k !== 'comorbilidad')) assert.equal(d.ninguna[n], '', n);
    });

    await test('Excel: NO solo si el bloque está respondido', async () => {
        const r = await page.evaluate(() => {
            const d = window.HubTools.form.recopilarDatosFormulario();
            const con = window.generarFilaCSV_Base(d, 'primera', 'ar');
            const sin = window.generarFilaCSV_Base({ ...d, ninguna: { ...d.ninguna, comorbilidad: '' } }, 'primera', 'ar');
            const lei = window.generarFilaCSV_Base(d, 'primera', 'espa');
            const ar0 = window.generarFilaCSV_AR_PrimeraVisita(d).split('\t');
            const ar1 = window.generarFilaCSV_AR_PrimeraVisita({ ...d, ninguna: { ...d.ninguna, extraArticularAR: 'SI' } }).split('\t');
            const cambios = ar0.map((v, i) => [v, ar1[i]]).filter(([a, b]) => a !== b);
            return { con: con.slice(114, 121), sin: sin.slice(114, 121), lei: lei.slice(178, 184), cambios };
        });
        assert.deepEqual(r.con, Array(7).fill('NO'));
        assert.deepEqual(r.sin, Array(7).fill(''));
        assert.deepEqual(r.lei, Array(6).fill(''), 'LEI no ofrecido en primera visita');
        assert.equal(r.cambios.length, 14);
        assert.ok(r.cambios.every(([a, b]) => a === '' && b === 'NO'));
    });

    await test('Seguimiento: 8 bloques, incluidos antecedentes familiares y hábitos; «Sin cambios» no es casilla del bloque', async () => {
        await abrir('seguimiento.html');
        await comprobarBloques(SEG);
        await casilla('#sinCambiosComorbilidades');
        await pulsar('comorbilidad');
        assert.equal(await page.locator('#sinCambiosComorbilidades').isChecked(), true);
        assert.equal(await estado('comorbilidad'), 'SI');
        await casilla('#sinCambiosComorbilidades');
        assert.equal(await estado('comorbilidad'), 'SI', '«Sin cambios» no quita «Ninguna»');
    });

    await test('Seguimiento: el recolector lee comorbilidad, extraarticular, entesitis y «Ninguna»', async () => {
        await chip('extraArticular', 'psoriasis');
        await casilla('[data-nx-bloque="entesitis"] input[name="entesitis"][value="aquiles-der"]');
        await page.selectOption('#diagnosticoPrimario', 'espa');
        const d = await page.evaluate(() => window.HubTools.form.recopilarDatosFormularioSeguimiento());
        assert.equal(d.comorbilidad.hta, 'NO');
        assert.equal(d.extraArticular.psoriasis, 'SI');
        assert.equal(d.extraArticular.uveitis, 'NO');
        assert.equal(d.entesitis['aquiles-der'], 'SI');
        assert.equal(d.ninguna.comorbilidad, 'SI');
        assert.equal(d.ninguna.lei, '', 'EspA no declara el LEI de APs');
        assert.equal(d.ninguna.extraArticular, '');
        const fila = await page.evaluate((x) => window.generarFilaCSV_Base(x, 'seguimiento', 'espa'), d);
        assert.deepEqual(fila.slice(112, 121), ['NO', 'SI', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO']);
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_bloque_ninguna: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
