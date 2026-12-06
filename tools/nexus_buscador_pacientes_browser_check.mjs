#!/usr/bin/env node
// Check de navegador — un solo buscador de pacientes (issue #1115, tramo 1: Reuma).
// Pieza común `modules/buscadorPacientes.js` (window.NexusBuscadorPacientes):
// - lógica: `plegar`, `crearIndice`, `buscar` (índice preparado una vez, nombre en
//   cualquier orden, orden por relevancia: id exacto > id empieza > nombre empieza
//   por la primera palabra > otra palabra del nombre > id contiene; empate por nombre);
// - pintado: `conectarCampo` con desplegable accesible (combobox + listbox +
//   aria-activedescendant + región de estado) y la pieza visual `nx-sugerencias`.
// Se usa en la barra lateral de Reuma (#patientSearch), el buscador central de
// reuma_index (#patientId) y dashboard_search (#dashboardSearchInput, sin datalist).
// Sale `PatientAutocomplete`; «Limpiar búsqueda» (#clearPatientSearch) funciona en Reuma.
// Solo datos sintéticos.

import assert from 'node:assert/strict';
import fs, { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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

// Libro Reuma sintético con nombres para buscar.
const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-buscador-'));
const workbookPath = path.join(tempDir, 'reuma_buscador_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
        { ID_Paciente: 'SYN-ESP-001', Nombre_Paciente: 'María Pérez López', Fecha_Visita: '2026-11-20' },
        { ID_Paciente: 'SYN-ESP-010', Nombre_Paciente: 'Pedro Gil', Fecha_Visita: '2026-11-20' },
    ]), 'ESPA');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
        { ID_Paciente: 'SYN-APS-010', Nombre_Paciente: 'Juan García Pérez', Fecha_Visita: '2026-11-20' },
    ]), 'APS');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
        { ID_Paciente: 'SYN-AR-003', Nombre_Paciente: 'Lucía Pérez', Fecha_Visita: '2026-11-20' },
    ]), 'AR');
    for (const hoja of ['LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'],
    ['.svg', 'image/svg+xml'], ['.png', 'image/png'],
    ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
]);
const server = createServer((request, response) => {
    const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'reuma_index.html';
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
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));

const PACIENTES = [
    { id: 'ESP-2024-001', nombre: 'María Pérez López' },
    { id: 'APS-2024-010', nombre: 'Juan García Pérez' },
    { id: 'AR-2024-003', nombre: 'Lucía Pérez' },
    { id: 'ESP-2024-010', nombre: 'Pedro Gil' },
];

// Estado accesible del campo y su lista.
async function estado(inputId) {
    return page.evaluate((id) => {
        const input = document.getElementById(id);
        if (!input) return null;
        const listaId = input.getAttribute('aria-controls') || '';
        const lista = listaId ? document.getElementById(listaId) : null;
        const opciones = lista ? Array.from(lista.querySelectorAll('[role="option"]')) : [];
        const visible = (el) => !!el && !el.hidden && el.getClientRects().length > 0;
        return {
            role: input.getAttribute('role'),
            autocomplete: input.getAttribute('aria-autocomplete'),
            expanded: input.getAttribute('aria-expanded'),
            activo: input.getAttribute('aria-activedescendant') || '',
            listaRole: lista ? lista.getAttribute('role') : null,
            listaClase: lista ? lista.classList.contains('nx-sugerencias') : false,
            listaVisible: visible(lista),
            opciones: opciones.map((o) => ({ id: o.id, texto: o.textContent.replace(/\s+/g, ' ').trim(), seleccionada: o.getAttribute('aria-selected'), clase: o.classList.contains('nx-sugerencias__opcion') })),
            estado: (() => {
                const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
                const region = ids.map((x) => document.getElementById(x)).find((el) => el && el.getAttribute('role') === 'status');
                return region ? region.textContent.trim() : null;
            })(),
        };
    }, inputId);
}

async function escribir(selector, texto) {
    const input = page.locator(selector);
    await input.click();
    await input.fill('');
    await input.pressSequentially(texto, { delay: 15 });
    await page.waitForTimeout(250);
}

try {
    // Puerta de sesión en la MISMA pestaña.
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', workbookPath);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const prof = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    await page.waitForFunction(() => !!window.NexusBuscadorPacientes, null, { timeout: 10000 }).catch(() => {});

    // ============================ LÓGICA ============================
    await test('lógica: plegar quita tildes, mayúsculas y signos (deja palabras)', async () => {
        const r = await page.evaluate(() => window.NexusBuscadorPacientes && window.NexusBuscadorPacientes.plegar('  Pérez-López, MARÍA '));
        assert.equal(r, 'perez lopez maria');
    });

    await test('lógica: nombre en cualquier orden y por comienzo de palabra', async () => {
        const r = await page.evaluate((lista) => {
            const B = window.NexusBuscadorPacientes;
            const indice = B.crearIndice(lista, { id: (p) => p.id, nombre: (p) => p.nombre });
            const ids = (t) => B.buscar(indice, t, 8).resultados.map((p) => p.id);
            return { a: ids('lopez maria'), b: ids('pedr gi'), c: ids('GARCÍA'), d: ids('perez lucia'), e: ids('erez') };
        }, PACIENTES);
        assert.deepEqual(r.a, ['ESP-2024-001']);
        assert.deepEqual(r.b, ['ESP-2024-010']);
        assert.deepEqual(r.c, ['APS-2024-010']);
        assert.deepEqual(r.d, ['AR-2024-003']);
        assert.deepEqual(r.e, [], 'el nombre casa por comienzo de palabra, no por trozos');
    });

    await test('lógica: id exacto primero, luego id que empieza; signos del id no importan', async () => {
        const r = await page.evaluate((lista) => {
            const B = window.NexusBuscadorPacientes;
            const indice = B.crearIndice(lista, { id: (p) => p.id, nombre: (p) => p.nombre });
            const ids = (t) => B.buscar(indice, t, 8).resultados.map((p) => p.id);
            return { exacto: ids('esp-2024-010'), empieza: ids('ESP 2024'), contiene: ids('2024-003') };
        }, PACIENTES);
        assert.deepEqual(r.exacto, ['ESP-2024-010']);
        assert.deepEqual(r.empieza, ['ESP-2024-001', 'ESP-2024-010']);
        assert.deepEqual(r.contiene, ['AR-2024-003']);
    });

    await test('lógica: relevancia (primera palabra del nombre antes que otra) y empate por nombre', async () => {
        const r = await page.evaluate((lista) => {
            const B = window.NexusBuscadorPacientes;
            const indice = B.crearIndice(lista.concat([{ id: 'LES-2024-020', nombre: 'Pérez Sánchez Ana' }]), { id: (p) => p.id, nombre: (p) => p.nombre });
            return B.buscar(indice, 'perez', 8).resultados.map((p) => p.id);
        }, PACIENTES);
        assert.deepEqual(r, ['LES-2024-020', 'APS-2024-010', 'AR-2024-003', 'ESP-2024-001']);
    });

    await test('lógica: mínimo 2 caracteres, máximo y total', async () => {
        const r = await page.evaluate((lista) => {
            const B = window.NexusBuscadorPacientes;
            const indice = B.crearIndice(lista, { id: (p) => p.id, nombre: (p) => p.nombre });
            const corta = B.buscar(indice, 'p', 8);
            const dos = B.buscar(indice, 'perez', 2);
            return { corta: [corta.resultados.length, corta.total], dos: [dos.resultados.length, dos.total] };
        }, PACIENTES);
        assert.deepEqual(r.corta, [0, 0]);
        assert.deepEqual(r.dos, [2, 3]);
    });

    // ======================= BARRA LATERAL (reuma_index) =======================
    await test('barra: PatientAutocomplete ya no existe ni su desplegable viejo', async () => {
        const r = await page.evaluate(() => ({ fn: typeof window.PatientAutocomplete, viejos: document.querySelectorAll('.patient-autocomplete').length }));
        assert.deepEqual(r, { fn: 'undefined', viejos: 0 });
    });

    await test('barra: #patientSearch es un combobox con listbox nx-sugerencias cerrado', async () => {
        const s = await estado('patientSearch');
        assert.equal(s.role, 'combobox');
        assert.equal(s.autocomplete, 'list');
        assert.equal(s.expanded, 'false');
        assert.equal(s.listaRole, 'listbox');
        assert.equal(s.listaClase, true);
        assert.equal(s.listaVisible, false);
    });

    await test('barra: escribir nombre en otro orden abre la lista con el paciente y anuncia el recuento', async () => {
        await escribir('#patientSearch', 'lopez maria');
        const s = await estado('patientSearch');
        assert.equal(s.expanded, 'true');
        assert.equal(s.listaVisible, true);
        assert.equal(s.opciones.length, 1);
        assert.match(s.opciones[0].texto, /SYN-ESP-001/);
        assert.match(s.opciones[0].texto, /María Pérez López/);
        assert.equal(s.opciones[0].clase, true);
        assert.ok(s.opciones[0].id, 'cada opción lleva id');
        assert.equal(s.estado, '1 paciente');
        await escribir('#patientSearch', 'perez');
        assert.equal((await estado('patientSearch')).estado, '3 pacientes');
    });

    await test('barra: flechas mueven la opción activa (aria-activedescendant + aria-selected); Escape cierra', async () => {
        await page.keyboard.press('ArrowDown');
        let s = await estado('patientSearch');
        assert.equal(s.activo, s.opciones[0].id);
        assert.equal(s.opciones[0].seleccionada, 'true');
        await page.keyboard.press('ArrowDown');
        s = await estado('patientSearch');
        assert.equal(s.activo, s.opciones[1].id);
        assert.equal(s.opciones[0].seleccionada, 'false');
        await page.keyboard.press('Escape');
        s = await estado('patientSearch');
        assert.equal(s.expanded, 'false');
        assert.equal(s.listaVisible, false);
        assert.equal(s.activo, '');
    });

    await test('barra: Enter sobre la opción activa abre la vista rápida del paciente', async () => {
        await escribir('#patientSearch', 'pedro');
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => {
            const o = document.getElementById('quickViewOverlay');
            return o && !o.classList.contains('hidden');
        }, null, { timeout: 5000 });
        assert.equal(await page.inputValue('#patientSearch'), 'SYN-ESP-010');
        assert.equal((await estado('patientSearch')).expanded, 'false');
        await page.keyboard.press('Escape');
        await page.evaluate(() => {
            const o = document.getElementById('quickViewOverlay');
            if (o) o.classList.add('hidden');
            document.body.classList.remove('quick-view-open');
        });
    });

    await test('barra: «Limpiar búsqueda» aparece con texto, vacía, cierra y devuelve el foco', async () => {
        await page.fill('#patientSearch', '');
        await page.dispatchEvent('#patientSearch', 'input');
        assert.equal(await page.isVisible('#clearPatientSearch'), false, 'oculto sin texto');
        await escribir('#patientSearch', 'gil');
        assert.equal(await page.isVisible('#clearPatientSearch'), true, 'visible con texto');
        await page.click('#clearPatientSearch');
        assert.equal(await page.inputValue('#patientSearch'), '');
        assert.equal((await estado('patientSearch')).expanded, 'false');
        assert.equal(await page.isVisible('#clearPatientSearch'), false);
        assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.id), 'patientSearch');
    });

    await test('índice preparado una vez: no se relee la lista en cada tecla; se rehace al cargar otra BD', async () => {
        const r = await page.evaluate(async () => {
            const original = HubTools.data.getAllPatients;
            let llamadas = 0;
            HubTools.data.getAllPatients = function () { llamadas += 1; return original.apply(this, arguments); };
            const input = document.getElementById('patientSearch');
            const teclear = async (t) => { input.value = t; input.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 260)); };
            document.dispatchEvent(new CustomEvent('databaseLoaded'));
            await teclear('pe'); await teclear('per'); await teclear('pere'); await teclear('perez');
            const tras4 = llamadas;
            document.dispatchEvent(new CustomEvent('databaseLoaded'));
            await teclear('gil');
            HubTools.data.getAllPatients = original;
            return { tras4, final: llamadas };
        });
        assert.equal(r.tras4, 1, '4 búsquedas = 1 lectura');
        assert.equal(r.final, 2, 'tras databaseLoaded se rehace una vez');
    });

    await test('central: #patientId usa la misma pieza', async () => {
        await escribir('#patientId', 'lucia');
        const s = await estado('patientId');
        assert.equal(s.role, 'combobox');
        assert.equal(s.listaClase, true);
        assert.equal(s.opciones.length, 1);
        assert.match(s.opciones[0].texto, /SYN-AR-003/);
        await page.keyboard.press('Escape');
    });

    // ======================= dashboard_search.html =======================
    await page.goto(base + 'dashboard_search.html', { waitUntil: 'load' });
    await page.waitForTimeout(800);

    await test('informe: sin datalist; #dashboardSearchInput es el mismo combobox', async () => {
        const r = await page.evaluate(() => ({
            datalist: document.querySelectorAll('datalist#patientIds').length,
            list: document.getElementById('dashboardSearchInput').getAttribute('list'),
        }));
        assert.deepEqual(r, { datalist: 0, list: null });
        await escribir('#dashboardSearchInput', 'garcia juan');
        const s = await estado('dashboardSearchInput');
        assert.equal(s.role, 'combobox');
        assert.equal(s.listaClase, true);
        assert.equal(s.opciones.length, 1);
        assert.match(s.opciones[0].texto, /SYN-APS-010/);
    });

    await test('informe: elegir una sugerencia abre el panel del paciente', async () => {
        await Promise.all([
            page.waitForURL(/dashboard_paciente\.html/, { timeout: 8000 }),
            page.locator('#' + (await estado('dashboardSearchInput')).opciones[0].id).click(),
        ]);
        assert.match(page.url(), /dashboard_paciente\.html/);
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
}

console.log(`nexus_buscador_pacientes_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
