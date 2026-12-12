#!/usr/bin/env node
// tools/farmacia_export_boundary_check.mjs
// Issue #1043, tramo 1 (ADR-005/006): frontera fina entre las pantallas de Farmacia y el exportador de fila
// (`FarmaciaExcelRowExport`), como `modules/reuma_export_boundary.js` en Reuma. SIN cambio de comportamiento:
// la fila que sale por la frontera es idéntica a la del camino directo. Falla cerrado con un error tipado.
// Las pantallas (Validación, Primera visita, Seguimiento) ya no llaman al exportador directamente.
// Solo datos sintéticos.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
let passed = 0;
const failures = [];
function test(name, fn) {
    try { fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.message}`); }
}

const BOUNDARY = path.join('modules', 'farmacia_export_boundary.js');
function sandbox({ conExportador = true } = {}) {
    const copias = [];
    const win = { console, navigator: { clipboard: { writeText: () => Promise.resolve() } } };
    win.window = win;
    // Hora fija: la fila lleva la hora con segundos y dos filas seguidas podían caer en segundos distintos.
    const AHORA = Date.UTC(2026, 11, 5, 10, 0, 0);
    win.Date = class extends Date { constructor(...args) { super(...(args.length ? args : [AHORA])); } static now() { return AHORA; } };
    const ctx = vm.createContext(win);
    if (conExportador) {
        vm.runInContext(read('scripts', 'farmacia_excel_row_export.js'), ctx, { filename: 'farmacia_excel_row_export.js' });
        win.FarmaciaExcelRowExport.copyTSVRowToClipboard = (fields, opts) => { copias.push({ fields, opts }); return Promise.resolve(true); };
    }
    if (fs.existsSync(path.join(ROOT, BOUNDARY))) vm.runInContext(read(BOUNDARY), ctx, { filename: BOUNDARY });
    return { win, copias };
}
const plano = (x) => JSON.parse(JSON.stringify(x));

const PACIENTE = { cip: 'SYN-FH-BND-001', nombre: 'Sintetico Frontera', edad: '54', sexo: 'Mujer', servicio: 'Dermatología', patologia: 'Psoriasis' };
const LINEA = { principio_activo: 'adalimumab', marca_comercial: 'Sintetico 40 mg', dosis: '40 mg', via: 'subcutanea', pauta: 'cada 14 dias' };
const CASOS = {
    validacion: { fn: 'buildContextFromValidacion', opts: { solicitudId: 'SOL-SYN-1', lineaSolicitada: LINEA, profesional: 'Sintetico Profesional', motivo: 'inicio', demoFlag: true } },
    primera_visita: { fn: 'buildContextFromPrimeraVisita', opts: { visitaId: 'PV-SYN-1', lineaActual: LINEA, fechaActo: '2026-12-05', proms: { dlqi: '7', eva_dolor: '3' }, demoFlag: true } },
    seguimiento: { fn: 'buildContextFromSeguimiento', opts: { tipoActo: 'seguimiento', visitaId: 'SEG-SYN-1', lineaActual: LINEA, fechaActo: '2026-12-05', proms: { dlqi: '4' }, demoFlag: true } }
};

test('API: FarmaciaExportBoundary con versión, recorridos y funciones', () => {
    const { win } = sandbox();
    const b = win.FarmaciaExportBoundary;
    assert.ok(b, `falta window.FarmaciaExportBoundary (${BOUNDARY})`);
    assert.equal(b.BOUNDARY_VERSION, 'farmacia-export-boundary-v1');
    assert.deepEqual(plano(b.SUPPORTED_JOURNEYS), ['validacion', 'primera_visita', 'seguimiento']);
    for (const f of ['buildRow', 'deliverManualCopy', 'columns']) assert.equal(typeof b[f], 'function', f);
    assert.ok(Object.isFrozen(b), 'la API está congelada');
    assert.deepEqual(plano(b.columns()), plano(win.FarmaciaExcelRowExport.WO8_COLUMNS), 'columns() = WO8_COLUMNS');
    const c = b.columns(); c.push('X');
    assert.equal(b.columns().length, win.FarmaciaExcelRowExport.WO8_COLUMNS.length, 'columns() devuelve copia');
});

for (const [journey, caso] of Object.entries(CASOS)) {
    test(`${journey}: fila idéntica al camino directo, TSV, hoja y metadatos`, () => {
        const { win } = sandbox();
        const exp = win.FarmaciaExcelRowExport;
        const directa = plano(exp.buildExcelRowArray(exp.buildExcelRowObject(exp[caso.fn](plano(PACIENTE), plano(caso.opts)))));
        const paciente = plano(PACIENTE); const opts = plano(caso.opts);
        const r = win.FarmaciaExportBoundary.buildRow({ journey, patient: paciente, opts, servicio: PACIENTE.servicio });
        assert.equal(r.ok, true, JSON.stringify(r.error || {}));
        assert.deepEqual(plano(r.fields), directa);
        assert.equal(r.row, directa.join('\t'));
        assert.deepEqual(plano(r.meta), { journey, sheetName: exp.getServiceSheetName(PACIENTE.servicio) || '', columnCount: exp.WO8_COLUMNS.length });
        assert.ok(Object.isFrozen(r) && Object.isFrozen(r.meta) && Object.isFrozen(r.fields), 'resultado congelado');
        assert.deepEqual(paciente, PACIENTE, 'no muta el paciente');
        assert.deepEqual(opts, plano(caso.opts), 'no muta las opciones');
    });
}

test('ganchos: prepareContext antes de la fila y adjustRow sobre el objeto de fila (como hacen hoy las pantallas)', () => {
    const { win } = sandbox();
    const exp = win.FarmaciaExcelRowExport;
    const ctx = exp.buildContextFromPrimeraVisita(plano(PACIENTE), plano(CASOS.primera_visita.opts));
    ctx.obsSeguimiento = 'nota sintetica';
    const obj = exp.buildExcelRowObject(ctx);
    obj.patient_id = 'SYN-VISIBLE';
    obj.codigo_cie10 = 'L40.0';
    const directa = plano(exp.buildExcelRowArray(obj));
    const r = win.FarmaciaExportBoundary.buildRow({ journey: 'primera_visita', patient: plano(PACIENTE), opts: plano(CASOS.primera_visita.opts),
        servicio: PACIENTE.servicio,
        prepareContext: (c) => { c.obsSeguimiento = 'nota sintetica'; },
        adjustRow: (o) => { o.patient_id = 'SYN-VISIBLE'; o.codigo_cie10 = 'L40.0'; } });
    assert.equal(r.ok, true, JSON.stringify(r.error || {}));
    assert.deepEqual(plano(r.fields), directa);
});

test('falla cerrado con error tipado', () => {
    const { win } = sandbox();
    const b = win.FarmaciaExportBoundary;
    const codigo = (req) => { const r = b.buildRow(req); assert.equal(r.ok, false); assert.ok(Object.isFrozen(r)); return r.error.code; };
    assert.equal(codigo(undefined), 'INVALID_REQUEST');
    assert.equal(codigo({ journey: 'validacion' }), 'INVALID_REQUEST', 'sin paciente');
    assert.equal(codigo({ journey: 'dashboard', patient: plano(PACIENTE), opts: {} }), 'UNSUPPORTED_JOURNEY');
    assert.equal(codigo({ journey: 'validacion', patient: plano(PACIENTE), opts: {}, adjustRow: () => { throw new Error('x'); } }), 'BUILD_ERROR');
    const sinExp = sandbox({ conExportador: false }).win.FarmaciaExportBoundary;
    assert.ok(sinExp, 'la frontera carga aunque falte el exportador');
    assert.equal(sinExp.buildRow({ journey: 'validacion', patient: plano(PACIENTE), opts: {} }).error.code, 'EXPORTER_UNAVAILABLE');
});

test('deliverManualCopy: copia con la hoja de la fila; un resultado fallido no se copia', () => {
    const { win, copias } = sandbox();
    const b = win.FarmaciaExportBoundary;
    const r = b.buildRow({ journey: 'validacion', patient: plano(PACIENTE), opts: plano(CASOS.validacion.opts), servicio: PACIENTE.servicio });
    b.deliverManualCopy(r);
    assert.equal(copias.length, 1);
    assert.deepEqual(plano(copias[0].fields), plano(r.fields));
    assert.equal(copias[0].opts.sheetName, r.meta.sheetName || 'hoja correspondiente');
    const malo = b.deliverManualCopy(b.buildRow({ journey: 'dashboard', patient: plano(PACIENTE), opts: {} }));
    assert.equal(copias.length, 1, 'no copia un resultado fallido');
    assert.equal(malo.ok, false);
    assert.equal(malo.error.code, 'NOT_DELIVERABLE');
});

test('pantallas: ya no llaman al exportador directamente; usan la frontera', () => {
    for (const f of ['farmacia_validacion.js', 'farmacia_primera_visita.js', 'farmacia_seguimiento.js']) {
        const src = read('scripts', f);
        for (const directo of ['buildExcelRowObject(', 'buildExcelRowArray(', 'buildContextFromValidacion(', 'buildContextFromPrimeraVisita(',
            'buildContextFromSeguimiento(', 'copyTSVRowToClipboard(', 'WO8_COLUMNS']) {
            assert.ok(!src.includes(directo), `${f} sigue llamando ${directo}`);
        }
        assert.ok(src.includes('FarmaciaExportBoundary'), `${f} no usa FarmaciaExportBoundary`);
    }
});

test('páginas: cargan la frontera como módulo justo después del exportador', () => {
    for (const p of ['farmacia_validacion.html', 'farmacia_primera_visita.html', 'farmacia_seguimiento.html']) {
        const html = read(p);
        const exp = html.indexOf('scripts/farmacia_excel_row_export.js');
        const m = html.match(/<script type="module" src="modules\/farmacia_export_boundary\.js\?v=[^"]+"><\/script>/);
        assert.ok(m, `${p}: falta <script type="module" src="modules/farmacia_export_boundary.js?v=…">`);
        assert.ok(exp !== -1 && m.index > exp, `${p}: la frontera va después del exportador`);
    }
});

test('sin innerHTML en la frontera', () => {
    assert.ok(fs.existsSync(path.join(ROOT, BOUNDARY)), 'falta el fichero');
    assert.ok(!read(BOUNDARY).includes('inner' + 'HTML'));
});

console.log(`farmacia_export_boundary: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
