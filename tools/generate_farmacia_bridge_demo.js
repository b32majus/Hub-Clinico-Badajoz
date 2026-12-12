#!/usr/bin/env node
/* Genera templates/PROMueve_FH_Caceres_Bridge_DEMO_pacientes.xlsx con pacientes sintéticos.
 *
 * Parte de los pacientes del libro operativo sintético (01_DERMA y 03_DIGESTIVO,
 * 20 pacientes inventados) y los pasa al formato Bridge v2 que lee Farmacia,
 * con el propio núcleo de exportación (createEventEnvelope/projectEventRows).
 * Los informes de Cosentyx y Kisqali no salen de aquí: usan sus datos internos
 * (scripts/farmacia_*_informe_fixture.js).
 *
 * Uso: node tools/generate_farmacia_bridge_demo.js [salida.xlsx]
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
global.XLSX = XLSX;
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
require(path.join(ROOT, 'scripts/farmacia_avisos_paciente.js'));
const core = global.FarmaciaExportV2Core;

const SOURCE = path.join(ROOT, 'templates/farmacia_excel_operativo_FH_WO8_v1_sintetico.xlsx');
const DEFAULT_OUTPUT = path.join(ROOT, 'templates/PROMueve_FH_Caceres_Bridge_DEMO_pacientes.xlsx');
const SHEETS = [
    { name: '01_DERMA', service: 'DERMA_DEMO' },
    { name: '03_DIGESTIVO', service: 'DIGESTIVO_DEMO' }
];
const TECHNICAL_SHEETS = ['PATIENTS', 'REQUESTS', 'VALIDATIONS', 'TREATMENTS', 'TREATMENT_LINES',
    'TREATMENT_MOVEMENTS', 'VISITS', 'VISIT_LINES', 'OBSERVATIONS', 'PROMS', 'ADVERSE_EVENTS',
    'CAUSALITY', 'RENEWAL_CYCLES', 'RENEWAL_TASKS', 'AUDIT_EVENTS', 'IMPORT_ERRORS'];

const RESULT = { pendiente: 'pending', aprobada: 'validated', validado: 'validated', validada: 'validated', aprobado: 'validated', rechazada: 'denied', denegada: 'denied', denegado: 'denied' };
// Fechas de validación de la demo (fijas, para que la página de renovaciones muestre avisos
// a partir de diciembre de 2026: plazo-1, plazo-2 y caducada). Con el tiempo se desplazan solas
// hacia «caducada»: si hace falta ver plazos, mover estas fechas y regenerar el libro.
const VALIDATION_DATES = { 'FH-SYN-DER-002': '2026-01-20', 'FH-SYN-DER-007': '2025-12-30', 'FH-SYN-DER-008': '2025-12-05', 'FH-SYN-DIG-005': '2026-02-05' };
// Recogidas perdidas de la demo: pacientes sin visita posterior a la cita.
const MISSED_PICKUPS = [
    { patient_id: 'FH-SYN-DER-004', service: 'DERMA_DEMO', label: 'Dermatología (demo)', cita: '2026-10-05', occurred: '2026-10-06' },
    { patient_id: 'FH-SYN-DIG-002', service: 'DIGESTIVO_DEMO', label: 'Digestivo (demo)', cita: '2026-09-15', occurred: '2026-09-16' },
    { patient_id: 'FH-SYN-DER-005', service: 'DERMA_DEMO', label: 'Dermatología (demo)', cita: '2026-11-20', occurred: '2026-11-21' }
];
const STATE = { pendiente: 'pending', completo: 'negative', completado: 'negative', negativo: 'negative', positivo: 'positive' };

function slug(value) { return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function state(value) { return STATE[String(value || '').toLowerCase()] || 'not_recorded'; }
function vaccines(value) { return { pendiente: 'pending', completo: 'yes', completado: 'yes', incompleto: 'no' }[String(value || '').toLowerCase()] || 'not_recorded'; }
function isTrue(value) { return String(value).toUpperCase() === 'TRUE'; }

function baseEvent(row, service, type, index) {
    const id = slug(row.patient_id) + '-' + index;
    return {
        event_schema_version: core.EVENT_SCHEMA_VERSION,
        event_id: 'evt-' + id,
        source_event_id: 'src-' + id,
        event_type: type,
        event_status: 'recorded',
        occurred_at: row.fecha_acto,
        recorded_at: row.fecha_acto + 'T10:00:00Z',
        demo_flag: true,
        patient_id: row.patient_id,
        identifier_system: 'urn:promueve:demo',
        identifier_value: row.cip_demo_o_hash,
        hospital_code: 'HOSPITAL_DEMO',
        service_code: service
    };
}

function linePayload(row, key, status) {
    return {
        rowKey: key,
        treatment_id: 'treatment-' + slug(row.patient_id),
        line_id: 'line-' + slug(row.patient_id),
        line_role: 'primary',
        is_primary_line: true,
        line_status_at_event: status,
        active_at_event: status === 'active',
        line_drug_name: row.marca_comercial + ' (' + row.principio_activo + ')',
        line_dose_text: [row.dosis_presentacion, row.via].filter(Boolean).join(' · ')
    };
}

function eventsFor(row, service, index) {
    const type = row.tipo_acto_fh;
    if (VALIDATION_DATES[row.patient_id] && RESULT[String(row.resultado_validacion).toLowerCase()] === 'validated') {
        row = Object.assign({}, row, { fecha_acto: VALIDATION_DATES[row.patient_id] });
    }
    const id = slug(row.patient_id) + '-' + index;
    if (type === 'validacion_inicial' || type.indexOf('nueva_validacion') === 0) {
        const validated = RESULT[String(row.resultado_validacion).toLowerCase()] === 'validated';
        const event = Object.assign(baseEvent(row, service, 'pharmacy_validation', index), {
            request_id: 'request-' + id,
            validation_id: 'validation-' + id,
            requested_drug_name: row.marca_comercial + ' (' + row.principio_activo + ')',
            requested_dose_text: row.dosis_presentacion || 'No indicada',
            requested_justification: row.patologia_indicacion,
            request_source_observations: '',
            validation_result: RESULT[String(row.resultado_validacion).toLowerCase()] || 'pending',
            validation_pending_reason: row.observaciones_validacion || null,
            validated_treatment_relation: 'not_recorded',
            validated_drug_name: validated ? row.marca_comercial + ' (' + row.principio_activo + ')' : null,
            validated_active_ingredient: validated ? row.principio_activo : null,
            validated_treatment_id: validated ? 'treatment-' + slug(row.patient_id) : null,
            validated_line_id: validated ? 'line-' + slug(row.patient_id) : null,
            line_creation_status: 'not_created',
            prebiologic_required: isTrue(row.requiere_prebiologico) ? 'yes' : 'no',
            hemogram_verified: false,
            biochemistry_verified: false,
            tb_status: state(row.tb_estado),
            hbv_status: state(row.serologias_estado),
            hcv_status: state(row.serologias_estado),
            hiv_status: state(row.serologias_estado),
            vaccination_status: vaccines(row.vacunas_estado),
            preventive_medicine_status: 'not_recorded',
            validation_blockers_json: row.bloqueantes_validacion ? [{ text: row.bloqueantes_validacion }] : [],
            clinical_observations_json: { diagnostico: row.patologia_indicacion },
            related_treatments_json: []
        });
        return [{ event, payloads: [{ rowKey: 'validation-main' }] }];
    }
    if (type === 'primera_visita') {
        const event = Object.assign(baseEvent(row, service, 'pharmacy_first_visit', index), {
            first_visit_id: 'first-visit-' + id,
            first_visit_date: row.fecha_acto,
            induction_performed_status: 'no',
            baseline_proms_collection_status: 'yes',
            pharmacy_visit_notes: row.observaciones_seguimiento || 'Primera visita sintética.',
            proms_json: []
        });
        return [{ event, payloads: [linePayload(row, 'line-' + id, 'active')] }];
    }
    const suspended = type === 'suspension';
    const event = Object.assign(baseEvent(row, service, 'pharmacy_followup', index), {
        visit_id: 'visit-' + id,
        adverse_event_id: 'adverse-event-' + id,
        visit_date: row.fecha_acto,
        stratification_review_status: 'not_recorded',
        followup_proms_collection_status: 'yes',
        visit_general_observations: row.observaciones_seguimiento || row.incidencias || 'Seguimiento sintético.',
        proms_json: { measurements: [] },
        adverse_event_status: isTrue(row.hay_efecto_adverso) ? 'present' : 'absent',
        adverse_event_suspects_json: [],
        causality_assessments_json: []
    });
    const payload = Object.assign(linePayload(row, 'line-' + id, suspended ? 'suspended' : 'active'), {
        dispensation_status: suspended ? 'not_dispensed' : 'dispensed',
        specific_review_status: 'not_performed',
        specific_review_reason: 'not_recorded',
        therapeutic_movement_type: suspended ? 'suspension' : 'no_change_recorded',
        adherence_collection_status: 'not_recorded'
    });
    return [{ event, payloads: [payload] }];
}

function build(output) {
    const source = XLSX.read(fs.readFileSync(SOURCE), { type: 'buffer' });
    const workbook = XLSX.utils.book_new();
    SHEETS.forEach(function (sheet) {
        const rows = XLSX.utils.sheet_to_json(source.Sheets[sheet.name], { defval: '' });
        const lines = [];
        rows.forEach(function (row, index) {
            eventsFor(row, sheet.service, index + 1).forEach(function (item) {
                core.projectEventRows(item.event, item.payloads).forEach(function (projected) {
                    projected.bridge_status = 'PROCESADA';
                    lines.push(core.serializeRowToTsv(projected).split('\t'));
                });
            });
        });
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([core.ROW_COLUMNS.slice()].concat(lines)), sheet.name);
    });
    MISSED_PICKUPS.forEach(function (pickup) {
        const sheet = SHEETS.find(function (item) { return item.service === pickup.service; });
        const rows = XLSX.utils.sheet_to_json(source.Sheets[sheet.name], { defval: '' });
        const patient = rows.find(function (row) { return row.patient_id === pickup.patient_id; });
        const row = global.FarmaciaAvisosPaciente.filaAccion({
            accion: 'pickup_missed',
            eventId: 'evt-pickup-' + slug(pickup.patient_id),
            sourceEventId: 'src-pickup-' + slug(pickup.patient_id),
            occurredAt: pickup.occurred,
            recordedAt: pickup.occurred + 'T10:00:00Z',
            demoFlag: true,
            paciente: { patient_id: patient.patient_id, identifier_system: 'urn:promueve:demo', identifier_value: patient.cip_demo_o_hash, service_code: pickup.service, service_label: pickup.label },
            profesional: { ref: 'demo-farmacia', display: 'Farmacia (demo)' },
            citaPerdida: pickup.cita
        }).row;
        const target = workbook.Sheets[sheet.name];
        XLSX.utils.sheet_add_aoa(target, [core.serializeRowToTsv(Object.assign({}, row, { bridge_status: 'PROCESADA' })).split('\t')], { origin: -1 });
    });
    TECHNICAL_SHEETS.forEach(function (name) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['id']]), name);
    });
    fs.writeFileSync(output, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx', compression: true }));
    return output;
}

if (require.main === module) {
    const out = path.resolve(process.argv[2] || DEFAULT_OUTPUT);
    console.log('OK ' + build(out));
}
module.exports = { build };
