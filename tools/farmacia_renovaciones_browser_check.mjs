#!/usr/bin/env node
// Renovaciones de receta (#1044) y recogidas pendientes (#1041), tramo 2: pantalla.
// Maqueta aprobada por Sil 11-12; contrato docs/contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md.
// - Portada: las tarjetas «Renovaciones de receta» y «Recogidas pendientes» cuentan desde el libro
//   compartido (sin libro: «Carga el libro para ver los avisos») y enlazan a cada pestaña.
// - Página nueva farmacia_renovaciones.html («Renovaciones y recogidas», menú Gestión), dos pestañas,
//   trabajo por servicio, acciones que generan filas `pharmacy_worklist_action` para pegar en la hoja
//   del servicio, e informe «Copiar para Excel» / «Copiar texto».
// - Al releer un libro con las filas pegadas, lo renovado deja de salir.
// - Tramo 3: aviso «Pendiente de renovación» (pieza nx-chip-renovacion, maqueta §4) en la vista rápida del
//   paciente y en Seguimiento, con «Renovado» / «No se renueva» que copian la fila como en la página.
// Hoy fijo: 11-12-2026 (reloj de Playwright). Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { libro11, agregarRen } from './farmacia_enfermeria_11_fixture.mjs';
import { abrirFH } from './lib/entrada_fh.mjs';
import { cabeceraFarmacia } from './lib/cabecera_farmacia.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
globalThis.XLSX = XLSX;
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
const core = globalThis.FarmaciaExportV2Core;

// ---------- Libro sintético con fechas relativas a HOY ----------
const HOY = '2026-12-11';
function menosDias(fecha, dias) {
    const d = new Date(fecha + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() - dias);
    return d.toISOString().slice(0, 10);
}
// La validación de esta fecha caduca dentro de `dias` días (negativo = caducada).
const validadaPara = (dias) => menosDias(HOY, 365 - dias);
const SERVICIOS = { D: ['DERMA_DEMO', 'Dermatología', '01_DERMA'], G: ['DIGESTIVO_DEMO', 'Digestivo', '03_DIGESTIVO'] };
let n = 0;
function fila(tipo, rol, fecha, num, servicio, extra = {}) {
    n += 1;
    const src = `src-renov-${n}`;
    const [code, label] = SERVICIOS[servicio];
    return core.createRow(Object.assign({
        bridge_status: 'PENDIENTE', event_schema_version: core.EVENT_SCHEMA_VERSION, row_schema_version: core.ROW_SCHEMA_VERSION,
        event_id: `ev-renov-${n}`, source_event_id: src, row_id: core.buildRowId(src, rol, '1'), row_role: rol, row_index: 1, row_count: 1,
        event_type: tipo, event_status: 'recorded', occurred_at: `${fecha}T10:00:00Z`, recorded_at: `${fecha}T10:05:00Z`, demo_flag: true,
        patient_id: `P-${num}`, identifier_system: 'urn:promueve:demo', identifier_value: `SINT${num}`,
        service_code: code, service_label: label, patient_name: `Paciente Demo ${num}`
    }, extra));
}
function validacion(dias, num, servicio, linea, principio, marca, resultado = 'validated') {
    return fila('pharmacy_validation', 'validation', validadaPara(dias), num, servicio, {
        validation_type: 'inicio', validation_result: resultado, validated_line_id: linea, validated_treatment_id: `t-${linea}`,
        validated_drug_name: resultado === 'validated' ? marca : null, validated_active_ingredient: resultado === 'validated' ? principio : null
    });
}
function recogidaPerdida(diasDesdeCita, num, servicio) {
    const cita = menosDias(HOY, diasDesdeCita);
    return fila('pharmacy_worklist_action', 'pickup_missed', cita, num, servicio, { pharmacy_appointment_date: cita });
}
const FILAS = {
    '01_DERMA': [
        validacion(-9, '01', 'D', 'L1', 'Secukinumab', 'Cosentyx'),   // caducada hace 9 días
        validacion(9, '02', 'D', 'L2', 'Adalimumab', 'Hyrimoz'),      // 15 o menos
        validacion(25, '03', 'D', 'L3', 'Risankizumab', 'Skyrizi'),   // 16-30
        validacion(48, '04', 'D', 'L4', 'Ustekinumab', 'Stelara'),    // 31-60
        validacion(100, '05', 'D', 'L5', 'Ixekizumab', 'Taltz'),      // fuera de plazo: no sale
        validacion(10, '06', 'D', 'L6', 'Guselkumab', 'Tremfya', 'pending'), // solicitado ≠ validado: no sale
        recogidaPerdida(73, '07', 'D'),                                // avisar
        recogidaPerdida(9, '08', 'D')                                  // vigilancia
    ],
    '03_DIGESTIVO': [
        validacion(20, '11', 'G', 'L11', 'Vedolizumab', 'Entyvio'),   // 16-30
        recogidaPerdida(30, '12', 'G')                                 // vigilancia
    ]
};
const celdas = (row) => core.serializeRowToTsv(row).split('\t');
const TMP = mkdtempSync(path.join(os.tmpdir(), 'renov-'));
// `extra` = filas TSV ya serializadas (las copiadas desde la página) para pegar en su hoja.
function escribirLibro(nombre, extra = {}) {
    const libro = XLSX.utils.book_new();
    for (const hoja of ['01_DERMA', '03_DIGESTIVO']) {
        const filas = FILAS[hoja].map(celdas).concat((extra[hoja] || []).map((tsv) => tsv.split('\t')));
        XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([cabeceraFarmacia()].concat(filas)), hoja);
    }
    const fichero = path.join(TMP, nombre);
    writeFileSync(fichero, XLSX.write(libro, { type: 'buffer', bookType: 'xlsx', compression: true }));
    return fichero;
}
const LIBRO = escribirLibro('avisos_demo.xlsx');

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
    try { await fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.stack}`); }
}

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await context.newPage();
page.setDefaultTimeout(5000);
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));
await page.clock.setFixedTime(new Date('2026-12-11T10:00:00'));

const PAGINA = 'farmacia_renovaciones.html';
const esperarImports = () => page.waitForFunction(() => document.readyState === 'complete' && !!window.FarmaciaDataImports, null, { timeout: 10000 });
async function cargarLibro(fichero) {
    await abrirFH(page, base + 'farmacia_index.html', { waitUntil: 'load' });
    await esperarImports();
    await page.setInputFiles('#inputExcelFarmacia', fichero);
    await page.waitForFunction(name=>window.FarmaciaDataImports?.getState('farmacia')?.fileName===name,path.basename(fichero));
    await page.waitForFunction(() => !!(window.FarmaciaDataImports.getBridgeReadModel && window.FarmaciaDataImports.getBridgeReadModel()), null, { timeout: 10000 });
}
async function abrir(hash = '') {
    await abrirFH(page, base + PAGINA + hash, { waitUntil: 'load' });
    await esperarImports();
    await page.waitForFunction(() => document.querySelectorAll('#tablaRenovaciones tbody tr').length > 0 || !!document.querySelector('#avisosSinLibro:not([hidden])'), null, { timeout: 10000 });
}
const texto = (sel) => page.locator(sel).first().evaluate((el) => el.textContent.replace(/\s+/g, ' ').trim());
const portapapeles = () => page.evaluate(() => navigator.clipboard.readText());
// Copiar es asíncrono: vacía el portapapeles, pulsa y espera a que llegue el texto nuevo.
async function copiarCon(selector) {
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await page.locator(selector).click();
    await page.waitForFunction(() => navigator.clipboard.readText().then((t) => t !== ''));
    return portapapeles();
}
const lineas = (t) => t.split(/\r?\n/).filter((l) => l !== '');
const filasCopiadas = (t) => lineas(t).map((l) => core.parseTsvRow(l.split('\t').slice(0,core.ROW_COLUMNS.length).join('\t')));
const filasTabla = (id) => page.locator(`#${id} tbody tr`).evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent.replace(/\s+/g, ' ').trim())));
const filaDe = (id, cip) => page.locator(`#${id} tbody tr`, { hasText: cip });
async function copiarFilasDelAviso() {
    await page.locator('#avisosResultado').waitFor({ state: 'visible', timeout: 5000 });
    return copiarCon('#avisosCopiarFilas');
}
const copiadas = { '01_DERMA': [] };

try {
    await test('P1 portada sin libro: las dos tarjetas dicen «Carga el libro para ver los avisos» y enlazan a su pestaña', async () => {
        await page.goto(base + 'farmacia_index.html', { waitUntil: 'load' });
        await page.waitForSelector('#fhExcelSesion');
        assert.ok(await page.isDisabled('#gateConfirmBtn'));
        await esperarImports();
        for (const [card, hash] of [['#inicioRenovacionesCard', '#renovaciones'], ['#inicioRecogidasCard', '#recogidas']]) {
            const t = await texto(card);
            assert.match(t, /Carga el libro para ver los avisos/, card);
            assert.doesNotMatch(t, /Próxima fase/, card);
            assert.equal(await page.locator(`${card} a.nx-boton[href="${PAGINA}${hash}"]`).count(), 1, card + ' enlaza a ' + hash);
        }
        assert.equal(await page.locator('#inicioRenovacionesTotal').isVisible(), false, 'sin libro no hay cifra');
        await page.goto(base+'index.html');
    });

    await test('P2 portada con libro: cifras por tramo y por estado, con sus colores', async () => {
        await cargarLibro(LIBRO);
        await page.waitForFunction(() => (document.getElementById('inicioRenovacionesTotal') || {}).textContent === '5', null, { timeout: 5000 });
        assert.equal(await texto('#inicioRecogidasTotal'), '3');
        const tramos = [['caducada', 'error', '1'], ['error', 'error', '1'], ['plazo-2', 'plazo-2', '2'], ['plazo-1', 'plazo-1', '1']];
        for (const [tramo, color, cifra] of tramos) {
            const et = page.locator(`#inicioRenovacionesCard li[data-tramo="${tramo}"] .nx-etiqueta.nx-etiqueta--${color}`);
            assert.equal(await et.textContent(), cifra, 'tramo ' + tramo);
        }
        assert.equal(await page.locator('#inicioRecogidasCard li[data-estado="avisar"] .nx-etiqueta.nx-etiqueta--error').textContent(), '1');
        assert.equal(await page.locator('#inicioRecogidasCard li[data-estado="vigilancia"] .nx-etiqueta.nx-etiqueta--info').textContent(), '2');
        assert.doesNotMatch(await texto('#inicioRenovacionesCard'), /Carga el libro/);
    });

    await test('P3 menú Gestión: «Renovaciones y recogidas» lleva a la página nueva', async () => {
        await abrir();
        await page.waitForFunction(() => !!document.querySelector('nx-shell a[href="farmacia_renovaciones.html"]'), null, { timeout: 5000 });
        assert.equal(await texto('nx-shell a[href="farmacia_renovaciones.html"]'), 'Renovaciones y recogidas');
        assert.equal(await page.locator('nx-shell a[href="farmacia_renovaciones.html"]').getAttribute('aria-current'), 'page');
        assert.equal(await texto('h1.nx-cabecera__titulo'), 'Renovaciones y recogidas');
    });

    await test('P4 pestaña Renovaciones: una fila por fármaco del servicio, ordenada por días, con plazo escrito y color', async () => {
        assert.equal(await page.locator('#pestanaRenovaciones').getAttribute('aria-selected'), 'true');
        assert.equal(await texto('#pestanaRenovaciones'), 'Renovaciones (5)');
        assert.equal(await texto('#pestanaRecogidas'), 'Recogidas (3)');
        const opciones = await page.locator('#renovServicio option').evaluateAll((os) => os.map((o) => [o.value, o.textContent.trim()]));
        assert.deepEqual(opciones, [['Dermatología', 'Dermatología (4)'], ['Digestivo', 'Digestivo (1)'], ['', 'Todos (5)']]);
        assert.equal(await page.locator('#renovServicio').inputValue(), 'Dermatología', 'empieza por el primer servicio');
        assert.match(await texto('#tablaRenovaciones caption'), /^Dermatología: 4 fármacos/);
        const filas = await filasTabla('tablaRenovaciones');
        assert.deepEqual(filas.map((f) => f.slice(1, 7)), [
            ['Paciente Demo 01', 'SINT01', 'Secukinumab (Cosentyx)', '02/12/2025', '02/12/2026', 'Caducada hace 9 días'],
            ['Paciente Demo 02', 'SINT02', 'Adalimumab (Hyrimoz)', '20/12/2025', '20/12/2026', '9 días'],
            ['Paciente Demo 03', 'SINT03', 'Risankizumab (Skyrizi)', '05/01/2026', '05/01/2027', '25 días'],
            ['Paciente Demo 04', 'SINT04', 'Ustekinumab (Stelara)', '28/01/2026', '28/01/2027', '48 días']
        ]);
        const colores = await page.locator('#tablaRenovaciones tbody tr .nx-etiqueta').evaluateAll((es) => es.map((e) => [...e.classList].find((c) => c.startsWith('nx-etiqueta--'))));
        assert.deepEqual(colores, ['nx-etiqueta--error', 'nx-etiqueta--error', 'nx-etiqueta--plazo-2', 'nx-etiqueta--plazo-1']);
        const t = await texto('#tablaRenovaciones');
        assert.doesNotMatch(t, /SINT05|SINT06/, 'fuera de plazo y solicitado sin validar no salen');
    });

    await test('P5 «Todos»: los 5 fármacos, pero el lote se marca por servicio (botón desactivado)', async () => {
        await page.selectOption('#renovServicio', '');
        assert.equal((await filasTabla('tablaRenovaciones')).length, 5);
        assert.equal(await page.locator('#renovMarcar').isDisabled(), true);
        await page.selectOption('#renovServicio', 'Dermatología');
        assert.equal((await filasTabla('tablaRenovaciones')).length, 4);
    });

    await test('P6 informe «Copiar para Excel» y «Copiar texto» del servicio elegido', async () => {
        assert.deepEqual(lineas(await copiarCon('#renovCopiarExcel')), [
            'CIP\tFármaco\tCaduca el\tDías',
            'SINT01\tSecukinumab (Cosentyx)\t02/12/2026\tCaducada',
            'SINT02\tAdalimumab (Hyrimoz)\t20/12/2026\t9',
            'SINT03\tRisankizumab (Skyrizi)\t05/01/2027\t25',
            'SINT04\tUstekinumab (Stelara)\t28/01/2027\t48'
        ]);
        assert.deepEqual(lineas(await copiarCon('#renovCopiarTexto')), [
            'Renovaciones de receta · Dermatología · semana del 07/12/2026',
            '- SINT01 · Secukinumab (Cosentyx) · caducada el 02/12/2026',
            '- SINT02 · Adalimumab (Hyrimoz) · caduca el 20/12/2026 (9 días)',
            '- SINT03 · Risankizumab (Skyrizi) · caduca el 05/01/2027 (25 días)',
            '- SINT04 · Ustekinumab (Stelara) · caduca el 28/01/2027 (48 días)'
        ]);
    });

    await test('P7 lote «Renovado»: dos filas renewal_done para la hoja 01_DERMA; salen de la lista', async () => {
        assert.equal(await page.locator('#renovMarcar').isDisabled(), true, 'sin elegir nada, desactivado');
        assert.equal(await page.locator('#renovFecha').inputValue(), HOY, 'fecha por defecto: hoy');
        await filaDe('tablaRenovaciones', 'SINT01').locator('input[type="checkbox"]').check();
        await filaDe('tablaRenovaciones', 'SINT02').locator('input[type="checkbox"]').check();
        assert.equal(await texto('#renovMarcar'), 'Marcar 2 como renovados');
        await page.locator('#renovMarcar').click();
        assert.match(await texto('#avisosResultado'), /01_DERMA/);
        const copia = await copiarFilasDelAviso();
        const filas = filasCopiadas(copia);
        assert.equal(filas.length, 2);
        for (const fila of filas) {
            assert.equal(core.validateRow(fila).valid, true);
            assert.equal(lineas(copia)[0].split('\t').length, 168);
        }
        assert.deepEqual(filas.map((f) => [f.event_type, f.row_role, f.occurred_at, f.patient_id, f.identifier_value, f.patient_name, f.validated_line_id, f.validated_drug_name, f.service_label, f.bridge_status]), [
            ['pharmacy_worklist_action', 'renewal_done', HOY, 'P-01', 'SINT01', 'Paciente Demo 01', 'L1', 'Cosentyx', 'Dermatología', 'PENDIENTE'],
            ['pharmacy_worklist_action', 'renewal_done', HOY, 'P-02', 'SINT02', 'Paciente Demo 02', 'L2', 'Hyrimoz', 'Dermatología', 'PENDIENTE']
        ]);
        assert.notEqual(filas[0].source_event_id, filas[1].source_event_id, 'cada acción su propio id');
        copiadas['01_DERMA'].push(...lineas(copia));
        assert.deepEqual((await filasTabla('tablaRenovaciones')).map((f) => f[2]), ['SINT03', 'SINT04']);
        assert.equal(await texto('#pestanaRenovaciones'), 'Renovaciones (3)');
    });

    await test('P8 «No se renueva» en una fila: una fila renewal_declined y sale de la lista', async () => {
        await filaDe('tablaRenovaciones', 'SINT03').getByRole('button', { name: 'No se renueva' }).click();
        const filas = filasCopiadas(await copiarFilasDelAviso());
        assert.deepEqual(filas.map((f) => [f.row_role, f.patient_id, f.validated_line_id]), [['renewal_declined', 'P-03', 'L3']]);
        assert.deepEqual((await filasTabla('tablaRenovaciones')).map((f) => f[2]), ['SINT04']);
    });

    await test('P9 al recargar la página sin pegar las filas, vuelven a salir (Nexus no guarda nada en el navegador)', async () => {
        await abrir();
        assert.equal((await filasTabla('tablaRenovaciones')).length, 4);
        const claves = await page.evaluate(() => Object.keys(localStorage).filter((k) => /renov|recog|aviso/i.test(k)));
        assert.deepEqual(claves, []);
    });

    await test('P10 pestaña Recogidas (enlace #recogidas): avisar y vigilancia del servicio, con días desde la cita', async () => {
        await abrir('#recogidas');
        assert.equal(await page.locator('#pestanaRecogidas').getAttribute('aria-selected'), 'true');
        const opciones = await page.locator('#recogServicio option').evaluateAll((os) => os.map((o) => [o.value, o.textContent.trim()]));
        assert.deepEqual(opciones, [['Dermatología', 'Dermatología (2)'], ['Digestivo', 'Digestivo (1)'], ['', 'Todos (3)']]);
        assert.match(await texto('#tablaRecogidas caption'), /^Dermatología: 2 pacientes/);
        const filas = await filasTabla('tablaRecogidas');
        assert.deepEqual(filas.map((f) => f.slice(0, 5)), [
            ['Paciente Demo 07', 'SINT07', '29/09/2026', '73', 'Avisar al servicio'],
            ['Paciente Demo 08', 'SINT08', '02/12/2026', '9', 'En vigilancia']
        ]);
        const colores = await page.locator('#tablaRecogidas tbody tr .nx-etiqueta').evaluateAll((es) => es.map((e) => [...e.classList].find((c) => c.startsWith('nx-etiqueta--'))));
        assert.deepEqual(colores, ['nx-etiqueta--error', 'nx-etiqueta--info']);
    });

    await test('P11 informe de recogidas: «Copiar para Excel» y «Copiar texto»', async () => {
        assert.deepEqual(lineas(await copiarCon('#recogCopiarExcel')), [
            'CIP\tCita perdida\tDías sin recoger\tEstado',
            'SINT07\t29/09/2026\t73\tAvisar al servicio',
            'SINT08\t02/12/2026\t9\tEn vigilancia'
        ]);
        assert.deepEqual(lineas(await copiarCon('#recogCopiarTexto')), [
            'Recogidas pendientes · Dermatología · semana del 07/12/2026',
            '- SINT07 · cita perdida el 29/09/2026 · 73 días sin recoger · avisar al servicio',
            '- SINT08 · cita perdida el 02/12/2026 · 9 días sin recoger · en vigilancia'
        ]);
    });

    await test('P12 «Quitar»: una fila pickup_cleared con la misma cita y sale de la lista', async () => {
        await filaDe('tablaRecogidas', 'SINT08').getByRole('button', { name: 'Quitar' }).click();
        const filas = filasCopiadas(await copiarFilasDelAviso());
        assert.deepEqual(filas.map((f) => [f.row_role, f.patient_id, f.pharmacy_appointment_date]), [['pickup_cleared', 'P-08', '2026-12-02']]);
        assert.deepEqual((await filasTabla('tablaRecogidas')).map((f) => f[1]), ['SINT07']);
    });

    await test('P13 «Paciente que no recoge»: CIP desconocido da error y no genera fila', async () => {
        await page.locator('#recogNuevo').click();
        assert.equal(await page.locator('#dialogoRecogida').evaluate((d) => d.open), true);
        await page.fill('#recogPaciente', 'NO-EXISTE');
        await page.fill('#recogCita', '2026-12-01');
        await page.evaluate(() => navigator.clipboard.writeText('sin tocar'));
        await page.locator('#recogGuardar').click();
        assert.match(await texto('#recogPacienteError'), /no hay ningún paciente con ese CIP/i);
        assert.equal(await portapapeles(), 'sin tocar');
        assert.equal(await page.locator('#dialogoRecogida').evaluate((d) => d.open), true);
    });

    await test('P14 «Paciente que no recoge»: con CIP del libro, fila pickup_missed copiada y el paciente entra en vigilancia', async () => {
        await page.fill('#recogPaciente', 'SINT04');
        await page.locator('#recogPaciente').dispatchEvent('input');
        assert.match(await texto('#recogPacienteAyuda'), /Paciente Demo 04 · Dermatología/);
        await page.locator('#recogGuardar').click();
        // Guardar espera a copiar en el portapapeles antes de cerrar: se espera al cierre (en GitHub va más lento).
        await page.waitForFunction(() => !document.getElementById('dialogoRecogida').open);
        const filas = filasCopiadas(await portapapeles());
        assert.deepEqual(filas.map((f) => [f.event_type, f.row_role, f.patient_id, f.patient_name, f.pharmacy_appointment_date]),
            [['pharmacy_worklist_action', 'pickup_missed', 'P-04', 'Paciente Demo 04', '2026-12-01']]);
        assert.match(await texto('#avisosResultado'), /01_DERMA/);
        assert.deepEqual((await filasTabla('tablaRecogidas')).map((f) => f[1]), ['SINT07', 'SINT04']);
    });

    // ---------- Tramo 3: aviso uno a uno en la vista rápida y en Seguimiento ----------
    const AVISO_QV = '#fhQuickViewPanel #fhQvRenovaciones';
    const AVISO_SEG = '#fhSegRenovaciones';
    async function vistaRapida(cip) {
        await abrirFH(page, base + 'farmacia_index.html', { waitUntil: 'load' });
        await esperarImports();
        await page.fill('#fhCipInput', cip);
        await page.click('#fhSearchBtn');
        await page.locator('#fhQuickViewPanel').waitFor({ state: 'visible', timeout: 10000 });
        await page.locator(AVISO_QV).waitFor({ state: 'attached', timeout: 10000 });
    }
    async function seguimiento(cip) {
        await abrirFH(page, base + 'farmacia_seguimiento.html', { waitUntil: 'load' });
        await esperarImports();
        await page.fill('#fhSegCip', cip);
        await page.click('#fhSegCipSearchBtn');
        await page.waitForFunction((c) => {
            const caja = document.getElementById('fhSegRenovaciones');
            return !!caja && caja.getAttribute('data-cip') === c;
        }, cip, { timeout: 10000 });
    }
    const avisosDe = (contenedor) => page.locator(`${contenedor} .nx-chip-renovacion`);
    async function leerAviso(contenedor) {
        const aviso = avisosDe(contenedor).first();
        const etiqueta = aviso.locator('.nx-etiqueta');
        return {
            etiqueta: (await etiqueta.textContent()).trim(),
            color: await etiqueta.evaluate((e) => [...e.classList].find((c) => c.startsWith('nx-etiqueta--')) || ''),
            texto: (await aviso.locator('.nx-chip-renovacion__texto').textContent()).replace(/\s+/g, ' ').trim(),
            botones: await aviso.locator('button').evaluateAll((bs) => bs.map((b) => b.textContent.trim()))
        };
    }

    await test('P17 vista rápida: fármaco a 25 días sale con «Pendiente de renovación», días escritos y los dos botones', async () => {
        await vistaRapida('SINT03');
        await avisosDe(AVISO_QV).first().waitFor({ state: 'visible', timeout: 10000 });
        assert.equal(await avisosDe(AVISO_QV).count(), 1);
        assert.deepEqual(await leerAviso(AVISO_QV), {
            etiqueta: 'Pendiente de renovación', color: 'nx-etiqueta--plazo-2',
            texto: 'Risankizumab (Skyrizi): la validación caduca el 05/01/2027, en 25 días.',
            botones: ['Renovado', 'No se renueva']
        });
    });

    await test('P18 vista rápida: validación caducada en rojo y con «caducó … hace N días»', async () => {
        await vistaRapida('SINT01');
        await avisosDe(AVISO_QV).first().waitFor({ state: 'visible', timeout: 10000 });
        const aviso = await leerAviso(AVISO_QV);
        assert.equal(aviso.color, 'nx-etiqueta--error');
        assert.equal(aviso.texto, 'Secukinumab (Cosentyx): la validación caducó el 02/12/2026, hace 9 días.');
        // Cambiar de paciente limpia lo del paciente anterior, pero no el libro compartido (#1139).
        await vistaRapida('SINT02');
        assert.notEqual(await page.evaluate(() => sessionStorage.getItem('HubClinico_LibroFarmacia')), null, 'el libro sigue tras cambiar de paciente');
    });

    await test('P19 vista rápida: fuera de plazo o solo solicitado, ningún aviso', async () => {
        for (const cip of ['SINT05', 'SINT06']) {
            await vistaRapida(cip);
            assert.equal(await avisosDe(AVISO_QV).count(), 0, cip);
        }
    });

    await test('P20 vista rápida «Renovado»: copia una fila renewal_done de hoy, dice la hoja y el aviso desaparece', async () => {
        await vistaRapida('SINT03');
        await avisosDe(AVISO_QV).first().waitFor({ state: 'visible', timeout: 10000 });
        const copia = await copiarCon(`${AVISO_QV} .nx-chip-renovacion button:text-is("Renovado")`);
        const filas = filasCopiadas(copia);
        assert.equal(filas.length, 1);
        assert.equal(core.validateRow(filas[0]).valid, true);
        assert.equal(lineas(copia)[0].split('\t').length, 168);
        assert.deepEqual([filas[0].event_type, filas[0].row_role, filas[0].occurred_at, filas[0].patient_id, filas[0].validated_line_id, filas[0].validated_drug_name, filas[0].bridge_status],
            ['pharmacy_worklist_action', 'renewal_done', HOY, 'P-03', 'L3', 'Skyrizi', 'PENDIENTE']);
        await page.waitForFunction((sel) => document.querySelectorAll(sel + ' .nx-chip-renovacion').length === 0, AVISO_QV);
        const resultado = await texto(`${AVISO_QV} [role="status"]`);
        assert.match(resultado, /01_DERMA/);
        assert.match(resultado, /Hasta que no est/);
        assert.equal(await page.locator(`${AVISO_QV} button:text-is("Copiar fila")`).count(), 1, 'se puede volver a copiar');
        const claves = await page.evaluate(() => Object.keys(localStorage).filter((k) => /renov|recog|aviso/i.test(k)));
        assert.deepEqual(claves, []);
    });

    await test('P21 Seguimiento: el mismo aviso en «Tratamiento actual» para el paciente buscado', async () => {
        await seguimiento('SINT04');
        await avisosDe(AVISO_SEG).first().waitFor({ state: 'visible', timeout: 10000 });
        assert.equal(await page.locator(`#modTratamientoPrincipal ${AVISO_SEG}`).count(), 1, 'dentro de Tratamiento actual');
        assert.deepEqual(await leerAviso(AVISO_SEG), {
            etiqueta: 'Pendiente de renovación', color: 'nx-etiqueta--plazo-1',
            texto: 'Ustekinumab (Stelara): la validación caduca el 28/01/2027, en 48 días.',
            botones: ['Renovado', 'No se renueva']
        });
    });

    await test('P22 Seguimiento «No se renueva»: copia una fila renewal_declined y el aviso desaparece', async () => {
        const filas = filasCopiadas(await copiarCon(`${AVISO_SEG} .nx-chip-renovacion button:text-is("No se renueva")`));
        assert.deepEqual(filas.map((f) => [f.row_role, f.patient_id, f.validated_line_id, f.occurred_at]), [['renewal_declined', 'P-04', 'L4', HOY]]);
        await page.waitForFunction((sel) => document.querySelectorAll(sel + ' .nx-chip-renovacion').length === 0, AVISO_SEG);
        assert.match(await texto(`${AVISO_SEG} [role="status"]`), /01_DERMA/);
    });

    await test('P23 Seguimiento: paciente sin renovación pendiente, sin aviso; al cambiar de paciente se limpia', async () => {
        await seguimiento('SINT02');
        await avisosDe(AVISO_SEG).first().waitFor({ state: 'visible', timeout: 10000 });
        await page.fill('#fhSegCip', 'SINT05');
        await page.click('#fhSegCipSearchBtn');
        await page.waitForFunction(() => (document.getElementById('fhSegRenovaciones') || {}).getAttribute && document.getElementById('fhSegRenovaciones').getAttribute('data-cip') === 'SINT05', null, { timeout: 10000 });
        assert.equal(await avisosDe(AVISO_SEG).count(), 0);
    });

    await test('P15 sin libro se vuelve a la entrada y no se muestran avisos', async () => {
        await page.click('.nx-shell__terminar');
        await Promise.all([page.waitForNavigation(), page.locator('dialog[open]').getByRole('button',{name:'Terminar'}).click()]);
        await page.goto(base + PAGINA);
        await page.waitForSelector('#fhExcelSesion');
        assert.equal(await page.inputValue('#fhNombreSesion'), '');
        assert.equal(await page.locator('#tablaRenovaciones tbody tr').count(), 0);
        await page.goto(base+'index.html');
    });

    await test('P16 libro con las filas pegadas: lo renovado ya no sale y la portada baja la cifra', async () => {
        await cargarLibro(escribirLibro('avisos_pegado.xlsx', copiadas));
        await page.waitForFunction(() => (document.getElementById('inicioRenovacionesTotal') || {}).textContent === '3', null, { timeout: 5000 });
        await abrir();
        assert.deepEqual((await filasTabla('tablaRenovaciones')).map((f) => f[2]), ['SINT03', 'SINT04']);
    });

    async function importarRen(b,total) {
        await abrirFH(page,base+'farmacia_index.html');
        await page.setInputFiles('#inputExcelEnfermeria',{name:'v12.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(XLSX.write(b,{type:'array',bookType:'xlsx'}))});
        await page.waitForFunction(n=>window.FarmaciaDataImports?.getState('enfermeria')?.renovaciones?.length === n,total);
    }

    await test('R21 · lote, retorno, dos fechas, no renovación y recarga del libro de FH', async () => {
        await cargarLibro(LIBRO);
        await abrir();
        await page.selectOption('#renovServicio','Dermatología');
        const lote = lineas(await copiarCon('#renovEnfermeria')).map(l => l.split('\t'));
        assert.equal(lote.length,4);
        assert.ok(lote.every(r => r.length === 5 && r[4] === 'Pendiente'));
        assert.equal(new Set(lote.map(r => r[3])).size,4);
        const b = libro11(XLSX);
        const respuestas = lote.map((r,k) => r.slice(0,4).concat([k===2 ? 'No se renueva' : 'Renovada', '10/12/2026', k===1 ? '09/12/2026' : '']));
        respuestas[3][1] = 'Fármaco incompatible';
        agregarRen(b,respuestas,XLSX);
        await importarRen(b,4);
        await abrir();
        await page.click('#renovEnfermeria');
        assert.match(await texto('#avisosEstadoCopia'),/ya contiene/);
        const pendientes = () => abrirFH(page,base+'farmacia_actividad_servicio.html',{waitUntil:'load'});
        await pendientes();
        const panel = '#actividadRespuestas';
        assert.match(await texto(panel),/Renovadas · 2 .*No se renueva · 1/);
        assert.match(await texto(panel),/Sin coincidencia.*· 1/);
        const botones = panel+' article button';
        const cierre = [];
        for (const [j,dia] of ['2026-12-10','2026-12-09'].entries()) {
            const tsv = await copiarCon(botones+' >> nth='+j);
            assert.equal(tsv.split('\t').length,168);
            const [r] = filasCopiadas(tsv);
            assert.equal(core.validateRow(r).valid,true);
            assert.equal(r.row_role,'renewal_done');
            assert.equal(r.occurred_at,dia);
            assert.ok(r.source_event_id.startsWith(j ? 'WL-EFECTIVA-' : 'WL-ENF-'));
            assert.ok(await page.locator(botones).nth(j).isDisabled());
            cierre.push(tsv);
        }
        await page.locator(panel+' article a').click();
        await page.waitForURL(/farmacia_seguimiento.html.*entrada=renovacion/);
        assert.ok(!page.url().includes('SINT03'));
        await page.waitForFunction(()=>document.querySelector('#fhSegCip')?.value==='SINT03');
        assert.notEqual(await page.inputValue('#fhSegSuspension'),'Sí');
        await cargarLibro(escribirLibro('gestiones.xlsx',{'01_DERMA':cierre}));
        await pendientes();
        assert.match(await texto(panel),/Renovadas · 0 .*No se renueva · 1/);
        assert.match(await texto(panel),/Sin coincidencia inequívoca en el libro de Farmacia · 1/);
    });

    await test('R22 · suspensión explícita con línea activa y libro de continuidad',async()=>{
        const bk = XLSX.read(readFileSync(path.join(ROOT,'templates','PROMueve_FH_Continuidad_DEMO.xlsx')),{type:'buffer'});
        const sh = bk.Sheets['01_DERMA'],rs = XLSX.utils.sheet_to_json(sh,{header:1});
        const leer = (n,k)=>rs[n][rs[0].indexOf(k)];
        // Añadir una primera visita sintética con identidad y línea declaradas para el caso 008.
        const origen = rs.findIndex(r=>r[rs[0].indexOf('row_role')]==='"first_visit_line"');
        const destino = rs.findIndex(r=>r[rs[0].indexOf('identifier_value')]==='"DEMO-CIP-DER-008"');
        assert.ok(origen>0 && destino>0);
        const claves = {patient_id:'patient_id',identifier_value:'identifier_value',patient_name:'patient_name',line_id:'validated_line_id',
            line_drug_name:'validated_drug_name',line_active_ingredient:'validated_active_ingredient',treatment_id:'validated_treatment_id'};
        const visita = rs[origen].map((x,i)=>{
            const k = rs[0][i];
            if (k === 'occurred_at') return JSON.stringify('2026-03-01');
            if (Object.hasOwn(claves,k)) return leer(destino,claves[k]);
            return String(x ?? '').replaceAll('003','008A');
        });
        XLSX.utils.sheet_add_aoa(sh,[visita],{origin:-1});
        async function cargar(nombre) {
            const file=path.join(TMP,nombre);
            writeFileSync(file,XLSX.write(bk,{type:'buffer',bookType:'xlsx'}));
            await cargarLibro(file);
        }
        await cargar('visita.xlsx');
        await abrir();
        await page.selectOption('#renovServicio','Dermatología');
        const lote = lineas(await copiarCon('#renovEnfermeria')).map(l=>l.split('\t'));
        const caso = lote.find(r=>r[0]==='DEMO-CIP-DER-008');
        assert.ok(caso);
        const b=libro11(XLSX);
        agregarRen(b,[caso.slice(0,4).concat(['No se renueva','10/12/2026'])],XLSX);
        await importarRen(b,1);
        await abrirFH(page,base+'farmacia_actividad_servicio.html',{waitUntil:'load'});
        await page.locator('#actividadRespuestas article a').click();
        await page.waitForURL(/entrada=renovacion/);
        await page.waitForFunction(()=>document.querySelector('#fhSegCip')?.value==='DEMO-CIP-DER-008');
        assert.match(await texto('#fhSegRenovaciones'),/line-fh-syn-der-008/);
        await page.selectOption('#fhSegServicio','Dermatología');
        await page.selectOption('#fhSegPatologia','Psoriasis');
        await page.selectOption('#fhSegTipoRelacionTerapia','suspension');
        await page.selectOption('#fhSegSuspension','Sí');
        assert.ok(await page.isDisabled('#fhSegExportBridgeRawBtn'));
        await page.fill('#fhSegFecha','2026-12-10');
        await page.press('#fhSegFecha','Tab');
        assert.ok(await page.isDisabled('#fhSegExportBridgeRawBtn'));
        await page.selectOption('#fhSegMotivoSusp','Decisión clínica');
        assert.ok(await page.isEnabled('#fhSegExportBridgeRawBtn'),await texto('#fhSegExportBridgeRawStatus'));
        const copia=await copiarCon('#fhSegExportBridgeRawBtn');
        const bloques=lineas(copia).map(l=>l.split('\t'));
        assert.ok(bloques.every(r=>r.length===168));
        XLSX.utils.sheet_add_aoa(sh,bloques,{origin:-1});
        await cargar('suspension.xlsx');
        const acto = await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().events.flatMap(e=>e.rows.map(r=>r.canonical_row))
            .find(f=>f.line_id==='line-fh-syn-der-008' && f.row_role==='followup_line'));
        assert.equal(acto.suspension_status,'yes');
        assert.equal(acto.suspension_reason,'Decisión clínica');
        assert.equal(acto.occurred_at.slice(0,10),'2026-12-10');
        await abrirFH(page,base+'farmacia_actividad_servicio.html',{waitUntil:'load'});
        assert.match(await texto('#actividadRespuestas'),/No se renueva · 0/);
        assert.equal(await page.locator('#actividadRespuestas details').count(),0);
    });

    await test('el código de la página no usa innerHTML', async () => {
        for (const fichero of ['scripts/farmacia_renovaciones.js', 'scripts/farmacia_inicio_avisos.js', 'scripts/farmacia_aviso_renovacion.js']) {
            assert.equal(readFileSync(path.join(ROOT, fichero), 'utf8').indexOf('innerHTML'), -1, fichero);
        }
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`farmacia_renovaciones_browser_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
