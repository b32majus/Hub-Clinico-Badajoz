#!/usr/bin/env node
'use strict';
// #1044 (renovaciones) y #1041 (recogidas), tramo 1: datos. Maqueta aprobada por Sil 11-12.
// Contrato: docs/contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md.
// - Tipo de fila nuevo `pharmacy_worklist_action` (una fila por acción, sin columnas nuevas: las 154 de V2).
// - Módulo puro scripts/farmacia_avisos_paciente.js (window.FarmaciaAvisosPaciente): reglas de
//   renovación (365 días desde la última validación «validated» o «Renovado») y de recogida perdida,
//   y generador de la fila TSV de cada acción para pegar en la hoja del servicio.
// - El lector V2 acepta un libro con esas filas (hoy un tipo desconocido rechaza el libro entero).
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
global.XLSX = XLSX;
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
require(path.join(ROOT, 'scripts/farmacia_bridge_v2_reader.js'));
require(path.join(ROOT, 'scripts/farmacia_bridge_v2_patient_selectors.js'));
const core = global.FarmaciaExportV2Core;
const reader = global.FarmaciaBridgeV2Reader;
const selectors = global.FarmaciaBridgeV2PatientSelectors;
const MODULO = path.join(ROOT, 'scripts/farmacia_avisos_paciente.js');
if (fs.existsSync(MODULO)) require(MODULO);
const avisos = global.FarmaciaAvisosPaciente;

let passed = 0;
const failures = [];
function test(name, fn) {
    try { fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.message}`); }
}

const HOY = '2026-12-11';
const ROLES = ['renewal_done', 'renewal_declined', 'pickup_missed', 'pickup_cleared'];
const ROL_DE_TIPO = { pharmacy_validation: 'validation', pharmacy_first_visit: 'first_visit_line', pharmacy_followup: 'followup_line' };
let n = 0;

// Fila canónica V2 válida (pasa por core.createRow). `extra` pone o pisa columnas.
function fila(tipo, rol, fecha, paciente, extra = {}) {
    n += 1;
    const src = `src-${n}`;
    return core.createRow(Object.assign({
        bridge_status: 'PENDIENTE', event_schema_version: core.EVENT_SCHEMA_VERSION, row_schema_version: core.ROW_SCHEMA_VERSION,
        event_id: `ev-${n}`, source_event_id: src, row_id: core.buildRowId(src, rol, '1'), row_role: rol, row_index: 1, row_count: 1,
        event_type: tipo, event_status: 'recorded', occurred_at: `${fecha}T10:00:00Z`, recorded_at: `${fecha}T10:05:00Z`, demo_flag: true,
        patient_id: paciente, identifier_system: 'urn:promueve:demo', identifier_value: `CIP-${paciente}`,
        service_code: 'DERMA_DEMO', service_label: 'Dermatología'
    }, extra));
}
function validacion(fecha, paciente, linea, resultado = 'validated', farmaco = 'Fármaco sintético A', extra = {}) {
    return fila('pharmacy_validation', 'validation', fecha, paciente, Object.assign({
        validation_type: 'inicio', validation_result: resultado, validated_line_id: linea, validated_treatment_id: linea ? `t-${linea}` : null,
        validated_drug_name: resultado === 'validated' ? farmaco : null, validated_active_ingredient: resultado === 'validated' ? 'principio sintético' : null
    }, extra));
}
function accion(rol, fecha, paciente, extra = {}) { return fila('pharmacy_worklist_action', rol, fecha, paciente, extra); }
function seguimiento(fecha, paciente, linea, suspension) {
    return fila('pharmacy_followup', 'followup_line', fecha, paciente, { line_id: linea, treatment_id: `t-${linea}`, line_drug_name: 'Fármaco sintético A', suspension_status: suspension });
}
// Fecha = HOY - (365 - dias): la validación de esa fecha caduca dentro de `dias` días.
function haceParaQuedar(dias) {
    const d = new Date(`${HOY}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - (365 - dias));
    return d.toISOString().slice(0, 10);
}
function haceDias(dias) {
    const d = new Date(`${HOY}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - dias);
    return d.toISOString().slice(0, 10);
}
const renov = (filas) => avisos.renovaciones(filas, { hoy: HOY });
const recog = (filas) => avisos.recogidas(filas, { hoy: HOY });

// ---------- 1. El tipo de fila nuevo en el núcleo V2 y sus esquemas ----------
test('A1 el núcleo V2 acepta pharmacy_worklist_action con sus 4 roles (y no con otros)', () => {
    assert.ok(core.FIELD_DEFINITIONS.find((d) => d.name === 'event_type').enum.includes('pharmacy_worklist_action'));
    for (const rol of ROLES) {
        assert.ok(core.FIELD_DEFINITIONS.find((d) => d.name === 'row_role').enum.includes(rol), `row_role sin ${rol}`);
        const r = core.validateRow(accion(rol, HOY, 'P-A1'));
        assert.equal(r.valid, true, `${rol}: ${JSON.stringify(r.errors)}`);
    }
    assert.equal(core.ROW_COLUMNS.length, 154, 'sin columnas nuevas');
});

test('A2 rol y tipo deben casar: acción con rol de validación, o validación con rol de acción, da ROW_ROLE_EVENT_MISMATCH', () => {
    const malA = Object.assign({}, accion('renewal_done', HOY, 'P-A2'), { row_role: 'validation' });
    assert.ok(core.validateRow(malA).errors.some((e) => e.code === 'ROW_ROLE_EVENT_MISMATCH'));
    const malB = Object.assign({}, validacion(HOY, 'P-A2', 'L1'), { row_role: 'renewal_done' });
    assert.ok(core.validateRow(malB).errors.some((e) => e.code === 'ROW_ROLE_EVENT_MISMATCH'));
    for (const [tipo, rol] of Object.entries(ROL_DE_TIPO)) {
        const otro = Object.assign({}, validacion(HOY, 'P-A2', 'L1'), { event_type: tipo, row_role: ROLES[0] });
        assert.ok(core.validateRow(otro).errors.some((e) => e.code === 'ROW_ROLE_EVENT_MISMATCH'), `${tipo} con ${ROLES[0]} no da error (su rol es ${rol})`);
    }
});

test('A3 una acción es un conjunto de una fila válido sin line_id (validateRowSet)', () => {
    const r = core.validateRowSet([accion('pickup_missed', HOY, 'P-A3', { pharmacy_appointment_date: '2026-11-01' })]);
    assert.equal(r.valid, true, JSON.stringify(r.errors));
});

test('A4 los esquemas JSON de fila y de evento V2 llevan el tipo y los 4 roles nuevos', () => {
    const fila = fs.readFileSync(path.join(ROOT, 'schemas/farmacia_export_row_v2.schema.json'), 'utf8');
    const evento = fs.readFileSync(path.join(ROOT, 'schemas/farmacia_export_event_v2.schema.json'), 'utf8');
    assert.ok(fila.includes('"pharmacy_worklist_action"') && evento.includes('"pharmacy_worklist_action"'));
    for (const rol of ROLES) assert.ok(fila.includes(`"${rol}"`), `esquema de fila sin ${rol}`);
});

test('A5 el lector V2 carga un libro con filas de acción junto a una validación (no rechaza el libro) y los selectores no fallan', () => {
    const filas = [validacion('2026-02-01', 'P-A5', 'L1'), accion('renewal_done', '2026-12-01', 'P-A5', { validated_line_id: 'L1', validated_drug_name: 'Fármaco sintético A' }),
        accion('pickup_missed', '2026-11-20', 'P-A5', { pharmacy_appointment_date: '2026-11-20' })];
    const libro = XLSX.utils.book_new();
    const celdas = (r) => core.serializeRowToTsv(r).split('\t');
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([core.ROW_COLUMNS.slice()].concat(filas.map(celdas))), '01_DERMA');
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([core.ROW_COLUMNS.slice()]), '03_DIGESTIVO');
    const modelo = reader.readWorkbook(libro, { core, xlsx: XLSX, fileName: 'avisos.xlsx', importedAt: '2026-12-11T10:00:00Z' });
    assert.ok(modelo, 'el lector devolvió null');
    assert.deepEqual(modelo.source_errors || [], []);
    assert.equal(modelo.events.length, 3);
    const sel = selectors.create(modelo);
    assert.doesNotThrow(() => sel.getPatientQuickView('P-A5'));
    const desdeModelo = avisos.filasDelModelo(modelo);
    assert.equal(desdeModelo.length, 3);
    assert.deepEqual(desdeModelo.map((r) => r.row_role).sort(), ['pickup_missed', 'renewal_done', 'validation']);
});

// ---------- 2. Reglas de renovación ----------
test('R1 tramos por días que faltan: 61 no sale; 60-31 plazo-1; 30-16 plazo-2; 15-0 error; <0 caducada', () => {
    const casos = { 61: null, 60: 'plazo-1', 31: 'plazo-1', 30: 'plazo-2', 16: 'plazo-2', 15: 'error', 0: 'error', '-1': 'caducada', '-200': 'caducada' };
    for (const [dias, tramo] of Object.entries(casos)) {
        const lista = renov([validacion(haceParaQuedar(Number(dias)), `P-R1-${dias}`, 'L1')]);
        if (tramo === null) { assert.equal(lista.length, 0, `${dias} días no debe salir`); continue; }
        assert.equal(lista.length, 1, `${dias} días debe salir`);
        assert.equal(lista[0].dias, Number(dias));
        assert.equal(lista[0].tramo, tramo, `${dias} días`);
    }
});

test('R2 el elemento trae paciente, CIP, servicio, fármaco, inicio y caducidad (365 días)', () => {
    const [it] = renov([validacion('2026-02-01', 'P-R2', 'L9', 'validated', 'Fármaco sintético Z')]);
    assert.deepEqual({ patient_id: it.patient_id, identifier_value: it.identifier_value, service_code: it.service_code, service_label: it.service_label,
        validated_line_id: it.validated_line_id, validated_treatment_id: it.validated_treatment_id, validated_drug_name: it.validated_drug_name,
        validated_active_ingredient: it.validated_active_ingredient, inicio: it.inicio, caduca: it.caduca, dias: it.dias, tramo: it.tramo },
    { patient_id: 'P-R2', identifier_value: 'CIP-P-R2', service_code: 'DERMA_DEMO', service_label: 'Dermatología', validated_line_id: 'L9', validated_treatment_id: 't-L9',
        validated_drug_name: 'Fármaco sintético Z', validated_active_ingredient: 'principio sintético', inicio: '2026-02-01', caduca: '2027-02-01', dias: 52, tramo: 'plazo-1' });
});

test('R3 solo cuenta «validated»: pendiente, denegada o sin registrar no abren plazo', () => {
    for (const res of ['pending', 'denied', 'not_recorded']) assert.equal(renov([validacion(haceParaQuedar(10), 'P-R3', 'L1', res)]).length, 0, res);
});

test('R4 la última validación del fármaco manda (cualquier tipo, también «renovacion») y una de otro fármaco no la toca', () => {
    const lista = renov([validacion(haceParaQuedar(5), 'P-R4', 'L1'), validacion(haceParaQuedar(200), 'P-R4', 'L1', 'validated', 'Fármaco sintético A', { validation_type: 'renovacion' }),
        validacion(haceParaQuedar(20), 'P-R4', 'L2', 'validated', 'Fármaco sintético B')]);
    assert.deepEqual(lista.map((i) => [i.validated_line_id, i.dias]), [['L2', 20]]);
    const alReves = renov([validacion(haceParaQuedar(200), 'P-R4b', 'L1'), validacion(haceParaQuedar(5), 'P-R4b', 'L1')]);
    assert.equal(alReves.length, 0, 'libro en otro orden: manda la fecha más reciente');
});

test('R5 «Renovado» (renewal_done) del fármaco abre un plazo nuevo desde su fecha', () => {
    const lista = renov([validacion(haceParaQuedar(-30), 'P-R5', 'L1'), accion('renewal_done', haceParaQuedar(45), 'P-R5', { validated_line_id: 'L1', validated_drug_name: 'Fármaco sintético A' })]);
    assert.equal(lista.length, 1);
    assert.equal(lista[0].dias, 45);
    assert.equal(lista[0].inicio, haceParaQuedar(45));
});

test('R6 «No se renueva» posterior al inicio lo quita; uno anterior al inicio, no', () => {
    const val = validacion(haceParaQuedar(10), 'P-R6', 'L1');
    assert.equal(renov([val, accion('renewal_declined', haceDias(2), 'P-R6', { validated_line_id: 'L1' })]).length, 0);
    const viejo = accion('renewal_declined', haceParaQuedar(-100), 'P-R6', { validated_line_id: 'L1' });
    assert.equal(renov([val, viejo]).length, 1);
});

test('R7 suspendida en Seguimiento (última foto de la línea) no sale; si la última foto ya no está suspendida, sí', () => {
    const val = validacion(haceParaQuedar(10), 'P-R7', 'L1');
    assert.equal(renov([val, seguimiento(haceDias(20), 'P-R7', 'L1', 'yes')]).length, 0);
    assert.equal(renov([val, seguimiento(haceDias(40), 'P-R7', 'L1', 'yes'), seguimiento(haceDias(5), 'P-R7', 'L1', 'no')]).length, 1);
    assert.equal(renov([val, seguimiento(haceDias(5), 'P-R7', 'OTRA', 'yes')]).length, 1, 'la suspensión de otra línea no cuenta');
    assert.equal(renov([val, seguimiento(haceDias(5), 'P-R7', 'L1', 'no'), seguimiento(haceDias(40), 'P-R7', 'L1', 'yes')]).length, 1, 'la última foto es la de fecha más reciente, no la última del libro');
});

test('R8 sin validated_line_id la clave es el nombre normalizado del fármaco (mayúsculas y tildes no cuentan)', () => {
    const lista = renov([validacion(haceParaQuedar(40), 'P-R8', null, 'validated', 'Fármaco Sintético  Ñ'),
        validacion(haceParaQuedar(5), 'P-R8', null, 'validated', 'farmaco sintetico ñ')]);
    assert.equal(lista.length, 1);
    assert.equal(lista[0].dias, 40, 'manda la validación más reciente por fecha, no la última del libro');
    const quitado = renov([validacion(haceParaQuedar(12), 'P-R8b', null, 'validated', 'Fármaco X'), accion('renewal_declined', haceDias(1), 'P-R8b', { validated_drug_name: 'FARMACO x' })]);
    assert.equal(quitado.length, 0);
});

test('R9 orden: de menos a más días; varios pacientes y fármacos salen por separado', () => {
    const lista = renov([validacion(haceParaQuedar(40), 'P-R9a', 'L1'), validacion(haceParaQuedar(-3), 'P-R9b', 'L1'), validacion(haceParaQuedar(20), 'P-R9a', 'L2', 'validated', 'Fármaco sintético B')]);
    assert.deepEqual(lista.map((i) => [i.patient_id, i.dias]), [['P-R9b', -3], ['P-R9a', 20], ['P-R9a', 40]]);
});

// ---------- 3. Reglas de recogida ----------
test('P1 cita perdida: hasta 60 días «vigilancia», más de 60 «avisar»; trae paciente, CIP, servicio y cita', () => {
    const lista = recog([accion('pickup_missed', haceDias(60), 'P-P1a', { pharmacy_appointment_date: haceDias(60) }),
        accion('pickup_missed', haceDias(61), 'P-P1b', { pharmacy_appointment_date: haceDias(61) })]);
    const por = Object.fromEntries(lista.map((i) => [i.patient_id, i]));
    assert.equal(por['P-P1a'].estado, 'vigilancia');
    assert.equal(por['P-P1a'].dias, 60);
    assert.equal(por['P-P1b'].estado, 'avisar');
    assert.deepEqual([por['P-P1b'].identifier_value, por['P-P1b'].service_code, por['P-P1b'].service_label, por['P-P1b'].cita_perdida],
        ['CIP-P-P1b', 'DERMA_DEMO', 'Dermatología', haceDias(61)]);
    assert.deepEqual(lista.map((i) => i.patient_id), ['P-P1b', 'P-P1a'], 'primero los de más días');
});

test('P2 sale con una validación, primera visita o seguimiento del paciente posterior a la cita; una anterior no cuenta', () => {
    const perdida = accion('pickup_missed', haceDias(30), 'P-P2', { pharmacy_appointment_date: haceDias(30) });
    assert.equal(recog([perdida, seguimiento(haceDias(10), 'P-P2', 'L1', 'no')]).length, 0);
    assert.equal(recog([perdida, validacion(haceDias(10), 'P-P2', 'L1', 'pending')]).length, 0);
    assert.equal(recog([perdida, fila('pharmacy_first_visit', 'first_visit_line', haceDias(10), 'P-P2', { line_id: 'L1', treatment_id: 't-L1' })]).length, 0);
    assert.equal(recog([perdida, seguimiento(haceDias(40), 'P-P2', 'L1', 'no')]).length, 1);
    assert.equal(recog([perdida, seguimiento(haceDias(10), 'OTRO', 'L1', 'no')]).length, 1, 'de otro paciente no cuenta');
});

test('P3 «Quitar» (pickup_cleared) de la misma cita la quita; de otra cita, no. Repetida se cuenta una vez', () => {
    const perdida = accion('pickup_missed', haceDias(30), 'P-P3', { pharmacy_appointment_date: haceDias(30) });
    assert.equal(recog([perdida, accion('pickup_cleared', haceDias(1), 'P-P3', { pharmacy_appointment_date: haceDias(30) })]).length, 0);
    assert.equal(recog([perdida, accion('pickup_cleared', haceDias(1), 'P-P3', { pharmacy_appointment_date: haceDias(31) })]).length, 1);
    assert.equal(recog([perdida, accion('pickup_missed', haceDias(29), 'P-P3', { pharmacy_appointment_date: haceDias(30) })]).length, 1);
});

// ---------- 4. Generador de la fila de cada acción ----------
const BASE = { sourceEventId: 'wl-demo-1', eventId: 'wl-demo-1-ev', occurredAt: '2026-12-11', recordedAt: '2026-12-11T09:30:00Z', demoFlag: true,
    paciente: { patient_id: 'P-G', identifier_system: 'urn:promueve:demo', identifier_value: 'CIP-P-G', service_code: 'DERMA_DEMO', service_label: 'Dermatología' },
    profesional: { ref: 'prof-demo', display: 'Profesional demo' } };

test('G1 «Renovado»: una fila válida con el fármaco copiado, PENDIENTE, row_id <fuente>::renewal_done::1 y TSV de 154 celdas', () => {
    const [item] = renov([validacion('2026-02-01', 'P-G', 'L7', 'validated', 'Fármaco sintético G')]);
    const { row, tsv } = avisos.filaAccion(Object.assign({}, BASE, { accion: 'renewal_done', renovacion: item }));
    assert.equal(core.validateRow(row).valid, true);
    assert.deepEqual([row.event_type, row.row_role, row.row_index, row.row_count, row.bridge_status, row.row_id, row.event_status],
        ['pharmacy_worklist_action', 'renewal_done', 1, 1, 'PENDIENTE', 'wl-demo-1::renewal_done::1', 'recorded']);
    assert.deepEqual([row.patient_id, row.identifier_value, row.service_code, row.service_label, row.professional_ref, row.professional_display, row.occurred_at, row.recorded_at],
        ['P-G', 'CIP-P-G', 'DERMA_DEMO', 'Dermatología', 'prof-demo', 'Profesional demo', '2026-12-11', '2026-12-11T09:30:00Z']);
    assert.deepEqual([row.validated_line_id, row.validated_treatment_id, row.validated_drug_name, row.validated_active_ingredient], ['L7', 't-L7', 'Fármaco sintético G', 'principio sintético']);
    assert.equal(row.pharmacy_appointment_date, null);
    assert.equal(tsv, core.serializeRowToTsv(row));
    assert.equal(tsv.split('\t').length, 154);
    assert.ok(!tsv.includes('\n'));
});

test('G2 tras pegar «Renovado», la renovación se reinicia (la regla lee la fila generada)', () => {
    const val = validacion('2026-02-01', 'P-G', 'L7');
    const [item] = renov([val]);
    const { row } = avisos.filaAccion(Object.assign({}, BASE, { accion: 'renewal_done', renovacion: item }));
    assert.equal(renov([val, row]).length, 0);
    const declinada = avisos.filaAccion(Object.assign({}, BASE, { sourceEventId: 'wl-demo-2', accion: 'renewal_declined', renovacion: item })).row;
    assert.equal(renov([val, declinada]).length, 0);
});

test('G3 recogida: «Paciente que no recoge» y «Quitar» llevan la cita perdida en pharmacy_appointment_date y nada de fármaco', () => {
    const missed = avisos.filaAccion(Object.assign({}, BASE, { accion: 'pickup_missed', citaPerdida: '2026-11-02' })).row;
    assert.deepEqual([missed.row_role, missed.pharmacy_appointment_date, missed.validated_line_id, missed.validated_drug_name], ['pickup_missed', '2026-11-02', null, null]);
    assert.equal(recog([missed]).length, 1);
    const cleared = avisos.filaAccion(Object.assign({}, BASE, { sourceEventId: 'wl-demo-3', accion: 'pickup_cleared', citaPerdida: '2026-11-02' })).row;
    assert.equal(cleared.row_role, 'pickup_cleared');
    assert.equal(recog([missed, cleared]).length, 0);
});

test('G4 entradas incompletas fallan con error claro y no inventan nada (acción desconocida, sin cita, sin renovación)', () => {
    assert.throws(() => avisos.filaAccion(Object.assign({}, BASE, { accion: 'otra' })), /accion/i);
    assert.throws(() => avisos.filaAccion(Object.assign({}, BASE, { accion: 'pickup_missed' })), /cita/i);
    assert.throws(() => avisos.filaAccion(Object.assign({}, BASE, { accion: 'renewal_done' })), /renovaci/i);
});

// Tramo 2 (pantalla): el nombre del paciente viaja en los avisos y en la fila de la acción (columna patient_name, #1119).
test('N1 nombre del paciente: avisos con patient_name de su fila; «Renovado» sin nombre lo toma de la validación; ausente queda null', () => {
    const val = validacion(haceParaQuedar(20), 'P-N1', 'L1', 'validated', 'Fármaco sintético A', { patient_name: 'Paciente Demo N1' });
    assert.equal(renov([val])[0].patient_name, 'Paciente Demo N1');
    const renovado = accion('renewal_done', haceParaQuedar(30), 'P-N1', { validated_line_id: 'L1' });
    assert.equal(renov([val, renovado])[0].patient_name, 'Paciente Demo N1', 'la fila de inicio no lo trae: el de la última validación');
    assert.equal(renov([validacion(haceParaQuedar(20), 'P-N1b', 'L1')])[0].patient_name, null, 'ausente no se inventa');
    const perdida = accion('pickup_missed', haceDias(10), 'P-N1', { pharmacy_appointment_date: haceDias(10), patient_name: 'Paciente Demo N1' });
    assert.equal(recog([perdida])[0].patient_name, 'Paciente Demo N1');
    const [item] = renov([val]);
    const paciente = Object.assign({}, BASE.paciente, { patient_name: 'Paciente Demo G' });
    const { row, tsv } = avisos.filaAccion(Object.assign({}, BASE, { paciente, accion: 'renewal_done', renovacion: item }));
    assert.equal(row.patient_name, 'Paciente Demo G');
    assert.equal(core.parseTsvRow(tsv).patient_name, 'Paciente Demo G');
    assert.equal(avisos.filaAccion(Object.assign({}, BASE, { accion: 'pickup_missed', citaPerdida: '2026-12-01' })).row.patient_name, null);
});

test('La fecha mostrada coincide con la regla de 365 días incluso en año bisiesto', () => {
    assert.equal(avisos.caducidad('2024-02-01'), '2025-01-31');
    assert.equal(avisos.caducidad('2026-12-10'), '2027-12-10');
});

test('M1 módulo puro: sin DOM, sin innerHTML, sin localStorage, sin Date() sin fecha (hoy siempre llega de fuera)', () => {
    const src = fs.readFileSync(MODULO, 'utf8');
    assert.ok(!/document\.|innerHTML|localStorage|sessionStorage/.test(src));
    assert.ok(!/new Date\(\s*\)|Date\.now\(/.test(src), 'usa la fecha del sistema');
    assert.ok(Object.isFrozen(avisos));
    assert.deepEqual(Object.keys(avisos).sort(), ['caducidad', 'filaAccion', 'filasDelModelo', 'recogidas', 'renovaciones']);
});

test('C1 contrato escrito: docs/contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md con el tipo, los 4 roles y las reglas', () => {
    const doc = fs.readFileSync(path.join(ROOT, 'docs/contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md'), 'utf8');
    for (const t of ['pharmacy_worklist_action', ...ROLES, '365', 'plazo-1', 'plazo-2', 'pharmacy_appointment_date', 'validated_line_id']) assert.ok(doc.includes(t), `contrato sin ${t}`);
});

console.log(`\n${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
