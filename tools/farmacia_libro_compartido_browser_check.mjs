#!/usr/bin/env node
// Libro de Farmacia compartido entre páginas (issue #1139, parte 1; decisión de Sil 11-12-2026).
// Al cargar el libro Bridge en la portada se guarda una copia en sessionStorage
// (clave HubClinico_LibroFarmacia, nunca localStorage). Cada página de Farmacia lo
// recupera al abrirse (también tras F5). «Quitar libro» lo borra. Un libro que no
// cabe sigue funcionando solo en su página, con aviso. Un libro rechazado no toca el anterior.
// Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { identificarFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream, writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIBRO = path.join(ROOT, 'templates/PROMueve_FH_Continuidad_DEMO.xlsx');
const CLAVE = 'HubClinico_LibroFarmacia';
const PAGINAS = ['farmacia_validacion.html', 'farmacia_primera_visita.html', 'farmacia_seguimiento.html',
    'farmacia_dashboard_paciente.html', 'farmacia_dashboard_longitudinal.html', 'farmacia_estadisticas.html'];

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
const aceptarDialogo = dialog => dialog.accept();
page.on('dialog', aceptarDialogo);
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));



const resumen = () => page.evaluate(() => {
    const imports = window.FarmaciaDataImports;
    const model = imports && imports.getBridgeReadModel ? imports.getBridgeReadModel() : null;
    const runtime = window.FarmaciaPatientFlowRuntime;
    const port = runtime && runtime.getDataPort ? runtime.getDataPort() : null;
    return {
        eventos: model ? model.metadata.event_count : null,
        fichero: model ? model.metadata.file_name : null,
        pacientes: port && port.listPatients ? port.listPatients().length : null,
        guardado: sessionStorage.getItem('HubClinico_LibroFarmacia') !== null,
        local: Object.keys(localStorage).filter((k) => /libro|bridge|farmaciaImport/i.test(k))
    };
});
const esperarImportsListos = () => page.waitForFunction(() => document.readyState === 'complete' && !!window.FarmaciaDataImports, null, { timeout: 10000 });

async function cargarEnPortada(fichero) {
    await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
    if (await page.isVisible('#fhExcelSesion')) await identificarFH(page, fichero);
    else await page.setInputFiles('#inputExcelFarmacia', fichero);
}

let referencia = null;
try {
    await test('sin libro: «Quitar libro» oculto y nada guardado', async () => {
        await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await esperarImportsListos();
        assert.equal(await page.locator('#btnQuitarLibroFarmacia').count(), 1, 'existe #btnQuitarLibroFarmacia');
        assert.equal(await page.locator('#btnQuitarLibroFarmacia').isHidden(), true, 'oculto sin libro');
        assert.equal((await resumen()).guardado, false);
    });

    await test('cargar en la portada guarda la copia en sessionStorage (no en localStorage)', async () => {
        await cargarEnPortada(LIBRO);
        await page.waitForFunction(() => !!(window.FarmaciaDataImports.getBridgeReadModel && window.FarmaciaDataImports.getBridgeReadModel()), null, { timeout: 10000 });
        referencia = await resumen();
        assert.ok(referencia.eventos > 0, 'hay actos');
        assert.equal(referencia.guardado, true, 'clave ' + CLAVE + ' en sessionStorage');
        assert.deepEqual(referencia.local, [], 'nada en localStorage');
        assert.equal(await page.locator('#btnQuitarLibroFarmacia').isVisible(), true, '«Quitar libro» visible');
        assert.match(await page.locator('#detalleCargaFarmacia').textContent(), /todas las páginas de Farmacia/);
    });

    for (const pagina of PAGINAS) {
        await test(`${pagina} recupera el libro sin volver a cargarlo`, async () => {
            await page.goto(base + pagina, { waitUntil: 'load' });
            await esperarImportsListos();
            const r = await resumen();
            assert.equal(r.eventos, referencia.eventos, 'mismos actos');
            assert.equal(r.fichero, referencia.fichero, 'mismo nombre de fichero');
            if (pagina !== 'farmacia_estadisticas.html') assert.equal(r.pacientes, referencia.pacientes, 'el runtime tiene el mismo libro');
        });
    }

    await test('F5 conserva el libro', async () => {
        await page.goto(base + 'farmacia_validacion.html', { waitUntil: 'load' });
        await page.reload({ waitUntil: 'load' });
        await esperarImportsListos();
        assert.equal((await resumen()).eventos, referencia.eventos);
    });

    // Deuda 12-12 (Sil): Seguimiento y Primera visita buscan también en el libro cargado.
    // DEMO-CIP-DER-002 solo tiene validación; DEMO-CIP-DER-004 ya está en seguimiento.
    await test('Seguimiento encuentra un paciente del libro cargado (sin «no encontrado en demo»)', async () => {
        await page.goto(base + 'farmacia_seguimiento.html', { waitUntil: 'load' });
        await esperarImportsListos();
        await page.fill('#fhSegCip', 'DEMO-CIP-DER-004');
        await page.press('#fhSegCip', 'Enter');
        await page.waitForFunction((c) => { const e = window.FarmaciaPatientFlowRuntime.getCurrentEnvelope(); return !!e && e.identifier.identifier_value === c; }, 'DEMO-CIP-DER-004', { timeout: 10000 });
        assert.equal(await page.locator('#fhSegCipSearchNotice').count(), 0, 'sin aviso de no encontrado');
    });

    await test('Seguimiento con un paciente que solo tiene validación: se abre y avisa con enlace a Primera visita', async () => {
        await page.goto(base + 'farmacia_seguimiento.html', { waitUntil: 'load' });
        await esperarImportsListos();
        await page.fill('#fhSegCip', 'DEMO-CIP-DER-002');
        await page.press('#fhSegCip', 'Enter');
        await page.waitForSelector('#fhSegCipSearchNotice', { timeout: 10000 });
        const aviso = await page.locator('#fhSegCipSearchNotice').textContent();
        assert.match(aviso, /aún no tiene primera visita/i);
        assert.doesNotMatch(aviso, /no encontrado/i);
        assert.equal(await page.locator('#fhSegCipSearchNotice a[href^="farmacia_primera_visita.html"]').count(), 1, 'enlace a Primera visita');
        assert.equal(await page.evaluate(() => window.FarmaciaPatientFlowRuntime.getCurrentEnvelope().identifier.identifier_value), 'DEMO-CIP-DER-002', 'el paciente se abrió');
    });

    await test('Primera visita encuentra un paciente del libro cargado', async () => {
        await page.goto(base + 'farmacia_primera_visita.html', { waitUntil: 'load' });
        await esperarImportsListos();
        await page.fill('#fhPvCip', 'DEMO-CIP-DER-002');
        await page.press('#fhPvCip', 'Enter');
        await page.waitForTimeout(800);
        const avisos = await page.evaluate(() => Array.from(document.querySelectorAll('.notice-box')).map((n) => n.textContent).join(' | '));
        assert.doesNotMatch(avisos, /no encontrado en demo/i);
    });

    await test('Ventana rápida de la portada: un paciente que solo tiene validación lo dice', async () => {
        await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await esperarImportsListos();
        await page.fill('#fhCipInput', 'DEMO-CIP-DER-002');
        await page.click('#fhSearchBtn');
        await page.locator('#fhQuickViewPanel').waitFor({ state: 'visible', timeout: 10000 });
        assert.match(await page.locator('#fhQuickViewPanel').textContent(), /solo tiene validación.*primera visita/i);
    });

    await test('un libro rechazado no toca el que había', async () => {
        const dir = mkdtempSync(path.join(os.tmpdir(), 'fh-libro-'));
        const roto = path.join(dir, 'con_formula.xlsx');
        const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
        const libroRoto = XLSX.read(readFileSync(LIBRO));
        libroRoto.Sheets['01_DERMA']['B2'] = { t: 'n', v: 2, f: '1+1' };
        writeFileSync(roto, XLSX.write(libroRoto, { type: 'buffer', bookType: 'xlsx' }));
        await cargarEnPortada(roto);
        await page.waitForTimeout(800);
        await page.goto(base + 'farmacia_seguimiento.html', { waitUntil: 'load' });
        await esperarImportsListos();
        assert.equal((await resumen()).eventos, referencia.eventos);
    });

    await test('R25 · cancelar conserva el libro, aceptar cambia la copia y agregar actos no avisa', async () => {
        await page.goto(base + 'farmacia_index.html');
        await esperarImportsListos();
        const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
        // Las dos recogidas sintéticas tienen un seguimiento previo. Quitarlas conserva todas las identidades.
        function copia(sinFila) {
            const libro = XLSX.read(readFileSync(LIBRO), { type: 'buffer' });
            const hoja = libro.Sheets['01_DERMA'];
            for (let c = 0; c < 168; c++) delete hoja[XLSX.utils.encode_cell({ r: sinFila - 1, c })];
            return { name: path.basename(LIBRO), mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                buffer: Buffer.from(XLSX.write(libro, { type: 'array', bookType: 'xlsx' })) };
        }
        const guardado = () => page.evaluate(k => sessionStorage.getItem(k), CLAVE);
        const avisos = [];
        let aceptar = false;
        const responder = async dialog => {
            avisos.push(dialog.message());
            if (aceptar) await dialog.accept();
            else await dialog.dismiss();
        };
        async function probar(archivo, confirmar) {
            aceptar = confirmar;
            avisos.length = 0;
            await page.setInputFiles('#inputExcelFarmacia', archivo);
            await page.waitForFunction(() => document.getElementById('inputExcelFarmacia').files.length === 0);
            return page.locator('#estadoCargaFarmacia').innerText();
        }
        page.off('dialog', aceptarDialogo);
        page.on('dialog', responder);
        try {
            const original = await guardado();
            const sinPrimera = copia(12), sinSegunda = copia(13);
            assert.match(await probar(copia(2), false), /BRIDGE_DEMO_IDENTITY_CONFLICT/);
            assert.equal(avisos.length, 0, 'un libro inválido se rechaza antes del aviso');
            assert.equal(await guardado(), original);
            const estado = await probar(sinPrimera, false);
            assert.equal(avisos.length, 1, estado);
            assert.match(avisos[0], /[Ff]alta 1 acto\b/);
            assert.doesNotMatch(avisos[0], /DEMO-CIP|FH-SYN|src-fh/i);
            assert.match(estado, /[Cc]ambio cancelado/);
            assert.equal(await guardado(), original);
            assert.deepEqual(await resumen(), referencia);
            await page.reload();
            await esperarImportsListos();
            assert.equal(await guardado(), original);
            assert.match(await probar(sinPrimera, true), /Excel Farmacia cargado/);
            assert.equal(avisos.length, 1);
            assert.equal((await resumen()).eventos, referencia.eventos - 1);
            const menor = await guardado();
            assert.notEqual(menor, original);
            assert.match(await probar(sinSegunda, false), /[Cc]ambio cancelado/);
            assert.equal(avisos.length, 1, 'mismo número de actos, pero falta uno de la copia activa');
            assert.equal(await guardado(), menor);
            for (const libro of [sinPrimera, LIBRO]) {
                assert.match(await probar(libro, false), /Excel Farmacia cargado/);
                assert.equal(avisos.length, 0, 'sin alerta al conservar todos los actos');
            }
            assert.deepEqual(await resumen(), referencia);
            const originalR27 = await guardado();
            // Mismos identificadores, mismo número de filas y cambio en una sola observación.
            const distinto = XLSX.read(readFileSync(LIBRO), { type: 'buffer' });
            const hoja = distinto.Sheets['01_DERMA'];
            const filas = XLSX.utils.sheet_to_json(hoja, { header:1, defval:'' });
            const index = filas.findIndex(row => row[9] === '"followup_line"');
            const col = filas[0].indexOf('line_observations');
            assert.ok(index > 0 && col > 0);
            hoja[XLSX.utils.encode_cell({r:index, c:col})] = {t:'s',v:JSON.stringify('Observación sintética revisada')};
            const otra = { ...sinPrimera, buffer:Buffer.from(XLSX.write(distinto, {type:'array', bookType:'xlsx'})) };
            assert.match(await probar(otra, false), /[Cc]ambio cancelado/);
            assert.equal(avisos.length, 1);
            assert.doesNotMatch(avisos[0], /DEMO-CIP|FH-SYN|Observación sintética revisada/);
            assert.equal(await guardado(), originalR27);
            await page.reload();
            await esperarImportsListos();
            assert.equal(await guardado(), originalR27);
            assert.match(await probar(otra, true), /Excel Farmacia cargado/);
            assert.equal(avisos.length, 1);
            assert.match(await guardado(), /Observación sintética revisada/);
            assert.match(await probar(LIBRO, true), /Excel Farmacia cargado/);
            assert.equal(avisos.length, 1);
        } finally {
            page.off('dialog', responder);
            page.on('dialog', aceptarDialogo);
        }
    });

    await test('«Quitar libro» lo borra en todas las páginas', async () => {
        await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await esperarImportsListos();
        assert.equal((await resumen()).eventos, referencia.eventos, 'la portada también lo recupera');
        await page.click('#btnQuitarLibroFarmacia');
        await page.waitForFunction(() => !window.FarmaciaDataImports.getBridgeReadModel(), null, { timeout: 5000 });
        const r = await resumen();
        assert.equal(r.guardado, false);
        assert.equal(r.pacientes === null || r.pacientes === 0, true, 'runtime sin libro');
        assert.equal((await page.locator('#estadoCargaFarmacia').textContent()).trim(), 'No se ha cargado Excel de Farmacia');
        assert.equal(await page.locator('#btnQuitarLibroFarmacia').isHidden(), true);
        await page.goto(base + 'farmacia_validacion.html', { waitUntil: 'load' });
        await esperarImportsListos();
        assert.equal((await resumen()).eventos, null);
    });

    await test('copia guardada dañada: se descarta sin romper la página', async () => {
        await page.evaluate((clave) => sessionStorage.setItem(clave, '{roto'), CLAVE);
        await page.goto(base + 'farmacia_seguimiento.html', { waitUntil: 'load' });
        await esperarImportsListos();
        const r = await resumen();
        assert.equal(r.eventos, null);
        assert.equal(r.guardado, false, 'la clave dañada se borra');
    });

    await test('libro que no cabe: se avisa, no permite entrar ni pasa a las demás', async () => {
        const pagina2 = await context.newPage();
        pagina2.on('pageerror', (error) => consoleErrors.push(String(error)));
        await pagina2.addInitScript((clave) => {
            const original = Storage.prototype.setItem;
            Storage.prototype.setItem = function (key, value) {
                if (key === clave) throw new DOMException('lleno', 'QuotaExceededError');
                return original.call(this, key, value);
            };
        }, CLAVE);
        await pagina2.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await pagina2.fill('#fhNombreSesion','QA');
        await pagina2.setInputFiles('#fhExcelSesion', LIBRO);
        await pagina2.click('#gateConfirmBtn');
        await pagina2.waitForFunction(()=>document.querySelector('#fhErrorSesion')?.textContent.includes('almacenamiento'));
        assert.ok(await pagina2.isVisible('#sessionGate'));
        await pagina2.waitForFunction(() => !!window.FarmaciaDataImports.getBridgeReadModel(), null, { timeout: 10000 });
        assert.match(await pagina2.locator('#detalleCargaFarmacia').textContent(), /solo en esta página/i);
        assert.equal(await pagina2.evaluate((clave) => sessionStorage.getItem(clave), CLAVE), null);
        await pagina2.goto(base + 'farmacia_validacion.html', { waitUntil: 'load' });
        await pagina2.waitForFunction(() => document.readyState === 'complete' && !!window.FarmaciaDataImports, null, { timeout: 10000 });
        assert.equal(await pagina2.evaluate(() => window.FarmaciaDataImports.getBridgeReadModel()), null);
        await pagina2.close();
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_libro_compartido_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
