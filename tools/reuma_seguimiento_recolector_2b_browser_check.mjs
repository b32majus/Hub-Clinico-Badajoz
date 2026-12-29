#!/usr/bin/env node
// Qué comprueba (issue #1062, tramo 2b): el recolector de Seguimiento recoge EVA fatiga, rigidez en minutos, metrología,
// hallazgos de analítica/Rx/RMN y descripción de psoriasis (y llegan a sus columnas); RAPID3 por partes sin el «0.0» de relleno;
// Primera visita no inventa «continuar». Ausente ≠ NO: lo que no se escribe sale vacío.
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




const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-seg2b-')), 'reuma_seg2b_sintetico.xlsx');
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
    await page.waitForFunction(() => window.HubTools && window.HubTools.form
        && typeof window.HubTools.form.recopilarDatosFormularioSeguimiento === 'function'
        && typeof window.generarFilaCSV_Base === 'function', null, { timeout: 15000 });
}

// id del control → [clave del recolector, columna (1-based) de la fila]
const CAMPOS = {
    evaFatiga: ['evaFatiga', 104, '7'], rigidezMatutinaMin: ['rigidezMatutinaMin', 105, '45'],
    otrosHallazgosAnalitica: ['otrosHallazgosAnalitica', 146, 'hallazgo analitica sintetico'],
    hallazgosRadiografia: ['hallazgosRadiografia', 147, 'hallazgo rx sintetico'], hallazgosRMN: ['hallazgosRMN', 148, 'hallazgo rmn sintetico'],
    schober: ['schober', 161, '4.5'], rotacionCervical: ['rotacionCervical', 162, '60'], distanciaOP: ['distanciaOP', 163, '12'],
    distanciaTP: ['distanciaTP', 164, '13'], expansionToracica: ['expansionToracica', 165, '3.5'], distanciaIntermaleolar: ['distanciaIntermaleolar', 166, '90'],
    otrasEntesitis: ['otrasEntesitis', 143, 'cresta iliaca sintetica'],
    descripcionPsoriasis: ['psoriasisDescripcion', 169, 'placas sinteticas en codos']
};

try {
    await test('Seguimiento: los controles de la lista llegan al recolector y a su columna', async () => {
        await abrir('seguimiento.html');
        const r = await page.evaluate((campos) => {
            for (const [id, [, , valor]] of Object.entries(campos)) {
                const el = document.getElementById(id);
                if (!el) return { falta: id };
                el.value = valor;
            }
            const d = window.HubTools.form.recopilarDatosFormularioSeguimiento();
            const fila = window.generarFilaCSV_Base(d, 'seguimiento', 'espa');
            const salida = {};
            for (const [id, [clave, col]] of Object.entries(campos)) salida[id] = { dato: d[clave], celda: fila[col - 1] };
            return salida;
        }, CAMPOS);
        assert.ok(!r.falta, 'falta el control ' + r.falta);
        for (const [id, [, , valor]] of Object.entries(CAMPOS)) {
            assert.equal(r[id].dato, valor, id + ' no llega al recolector');
            assert.equal(r[id].celda, valor, id + ' no llega a su columna');
        }
    });

    await test('Seguimiento: sin escribir nada, esos campos salen vacíos (ausente ≠ NO)', async () => {
        await abrir('seguimiento.html');
        const r = await page.evaluate((campos) => {
            const d = window.HubTools.form.recopilarDatosFormularioSeguimiento();
            const fila = window.generarFilaCSV_Base(d, 'seguimiento', 'espa');
            return Object.entries(campos).map(([id, [clave, col]]) => [id, d[clave] || '', fila[col - 1] || '']);
        }, CAMPOS);
        for (const [id, dato, celda] of r) { assert.equal(dato, '', id + ' dato'); assert.equal(celda, '', id + ' celda'); }
    });

    await test('Seguimiento: RAPID3 se recoge por partes y sin el «0.0» de relleno', async () => {
        await abrir('seguimiento.html');
        const elegir = async (id, valor) => {
            const control = page.locator('#' + id);
            if (await control.isVisible()) return control.selectOption(valor);
            const texto = await control.locator('option[value="' + valor + '"]').innerText();
            await page.locator('#' + id + ' + .custom-select__trigger').click({timeout:3000});
            await page.getByRole('option', {name:texto.trim(), exact:true}).filter({visible:true}).first().click({timeout:3000});
        };
        await elegir('diagnosticoPrimario','ar');
        const cabecera = page.locator('#rapid3Section').locator('xpath=ancestor::div[contains(@class,"collapsible-section")][1]').locator('button.collapsible-header').first();
        if (!await cabecera.evaluate(el => el.classList.contains('active'))) await cabecera.click();
        const leer = () => page.evaluate(() => {
            const d = window.HubTools.form.recopilarDatosFormularioSeguimiento();
            const fila = window.generarFilaCSV_Base(d, 'seguimiento', 'ar');
            return { d: [d.rapid3Funcion, d.rapid3Dolor, d.rapid3Global, d.rapid3Total], fila: fila.slice(193, 197) };
        });
        assert.deepEqual((await leer()).d, ['', '', '', ''], 'sin calcular debe salir vacío, no 0.0');
        await page.locator('#evaDolor').fill('3');
        await page.locator('#evaGlobal').fill('4');
        for (const letra of 'ABCDEFGHIJ') await elegir('mdhaq' + letra, letra === 'J' ? '0' : '1');
        const r = await leer();
        const esperado = ['3.0', '3.0', '4.0', '10.0'];
        assert.deepEqual(r.d, esperado);
        assert.deepEqual(r.fila, esperado);
        assert.equal(await page.locator('#rapid3Total').innerText(), '10.0');
    });

    await test('#1160: RAPID3 con función 0 calculada sale 0.0; la categoría de relleno no', async () => {
        for (const [pagina, recolector] of [['seguimiento.html', 'recopilarDatosFormularioSeguimiento'], ['primera_visita.html', 'recopilarDatosFormulario']]) {
            await abrir(pagina);
            const r = await page.evaluate((nombre) => {
                window.HubTools.form.adaptarFormulario('aps');
                const leer = () => { const d = window.HubTools.form[nombre](); return [d.rapid3Funcion, d.rapid3Total, d.rapid3Categoria]; };
                const antes = leer();
                const pon = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
                pon('evaDolor', '0'); pon('evaGlobal', '0');
                for (const letra of 'ABCDEFGHIJ') pon('mdhaq' + letra, '0');
                return { antes, despues: leer() };
            }, recolector);
            assert.deepEqual(r.antes, ['', '', ''], pagina);
            assert.deepEqual(r.despues, ['0.0', '0.0', 'Casi Remision (<=3)'], pagina);
        }
    });

    await test('#1160: el ANA no se guarda como HLA-B27 y el FR registrado es referencia y no medición nueva', async () => {
        await abrir('seguimiento.html');
        const r = await page.evaluate(() => {
            const F = window.HubTools.form;
            F.prefillSeguimientoForm({ idPaciente: 'SYN-1', diagnosticoPrimario: 'ar', hlaB27: 'ND', fr: 'POSITIVO', ana: 'no-analizado', biomarcadoresRegistrados: { fr: 'Registrado: positivo (consta desde 10/09/2026)' } });
            document.querySelector('.ana-btn[data-value="positivo"]').click();
            const d = F.recopilarDatosFormularioSeguimiento();
            return { d: [d.hlaB27, d.fr, d.apcc, d.ana], nota: document.querySelector('#frContainer .nx-campo__ayuda')?.textContent };
        });
        assert.deepEqual(r.d, ['ND', 'ND', 'ND', 'POSITIVO']);
        assert.equal(r.nota, 'Registrado: positivo (consta desde 10/09/2026)');
    });

    await test('Primera visita: sin botones continuar/cambiar, la decisión no se inventa', async () => {
        await abrir('primera_visita.html');
        const d = await page.evaluate(() => window.HubTools.form.recopilarDatosFormulario());
        assert.equal(d.decisionTerapeutica || '', '', 'decisionTerapeutica = ' + d.decisionTerapeutica);
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_seguimiento_recolector_2b: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
