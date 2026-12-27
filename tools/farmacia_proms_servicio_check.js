#!/usr/bin/env node
'use strict';

// Issue #1108 (Sil 05-12): PROMs de Farmacia según el servicio.
// Reumatología = RAPID3 (MDHAQ, mismas 10 preguntas que Reuma) + EVA dolor + EVA global.
// Este check (sin navegador) cubre: módulo compartido, Excel V2 de Primera visita y núcleo del libro.
// Solo datos sintéticos.

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
const failures = [];
const test = (label, fn) => {
    try { fn(); passed += 1; console.log(`PASS ${label}`); } catch (error) { failures.push(label); console.log(`FAIL ${label} — ${String(error.message).split('\n')[0]}`); }
};
const throwsCode = (fn, code) => assert.throws(fn, error => error && error.code === code, `se esperaba ${code}`);
const clone = value => JSON.parse(JSON.stringify(value));
const LETRAS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

// --- Módulo compartido ---
const modPath = path.join(ROOT, 'modules/farmacia_proms_servicio.js');
const sandbox = { console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT,'modules/cuestionarios.js'),'utf8'), sandbox);
if (fs.existsSync(modPath)) vm.runInContext(fs.readFileSync(modPath, 'utf8'), sandbox);
const P = sandbox.FarmaciaPromsServicio || {};

test('DLQI compartido distingue vacío, parcial, cero y todas las puntuaciones de la pregunta 7', () => {
    const medir = (n, v) => P.dlqi.resumir(q => q.id > n ? null : {score:q.id === 7 ? v : '0', text:'Sintético'});
    assert.equal(medir(0).answeredCount, 0);
    assert.equal(medir(1).value, null);
    assert.equal(medir(10, null).answeredCount, 9);
    for (const v of ['0','1','2','3']) {
        assert.equal(medir(10,v).value, Number(v));
        assert.ok(medir(10,v).complete);
    }
});
test('el módulo publica FarmaciaPromsServicio', () => {
    assert.ok(sandbox.FarmaciaPromsServicio, 'falta modules/farmacia_proms_servicio.js (window.FarmaciaPromsServicio)');
    assert.equal(typeof P.areaDeServicio, 'function');
    assert.ok(Array.isArray(P.MDHAQ_ITEMS));
});

test('área según servicio: Derma, Reuma; el resto sin PROMs definidos', () => {
    assert.equal(P.areaDeServicio('Dermatología'), 'dermatologia');
    assert.equal(P.areaDeServicio('Reumatología'), 'reumatologia');
    ['Digestivo', 'Alergología', 'Oncología', 'Otro'].forEach(s => assert.equal(P.areaDeServicio(s), 'sin_definir', s));
    ['', null, undefined].forEach(s => assert.equal(P.areaDeServicio(s), 'sin_servicio', String(s)));
});

test('MDHAQ compartido y DLQI candidato con una sola fuente', () => {
    const { mdhaq, dlqi } = sandbox.NexusCuestionarios;
    assert.equal(P.MDHAQ_ITEMS, mdhaq.items);
    const md = LETRAS.map(item => ({item, score:0}));
    assert.strictEqual(mdhaq.fnRaw(md),0);
    assert.strictEqual(mdhaq.fnRaw(md.slice(1)),'');
    assert.strictEqual(mdhaq.fnRaw(md.map(q => ({...q, score:3}))),30);
    assert.strictEqual(mdhaq.fnRaw([md[1],...md.slice(1)]),'');
    assert.strictEqual(mdhaq.fnRaw([{item:'a',score:''},...md.slice(1)]),'');
    assert.deepEqual(Array.from(mdhaq.items,q => q.item), LETRAS);
    assert.equal(P.dlqi.resumir, dlqi.resumir);
    assert.match(dlqi.DLQI_QUESTIONS[8], /sexuales/);
    for (const [main,detail,score] of [['Sí','',3],['Sin relación','',0],['No','2',2],['No','1',1],
            ['No','0',0],['No','NR',null],['No','',null],['No','3',null]]) {
        const val = { extra_dlqi_q7_main: main, extra_dlqi_q7_detail: detail };
        assert.strictEqual(dlqi.dlqiResult(k => val[k] ?? '0').total,score);
    }
    assert.strictEqual(dlqi.dlqiScoreValue('NR',0),null);
    assert.strictEqual(dlqi.dlqiScoreValue('NR',2),0);
    for (const page of ['primera_visita','seguimiento']) {
        const html = fs.readFileSync(path.join(ROOT, page+'.html'),'utf8');
        assert.ok(html.includes('data-mdhaq-reuma') && !html.includes('id="mdhaqA"'));
    }
});

// --- Adaptador V2 de Primera visita ---
const sb2 = { console };
sb2.window = sb2;
vm.createContext(sb2);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'), 'utf8'), sb2);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'scripts/farmacia_export_v2_first_visit_adapter.js'), 'utf8'), sb2);
const adapter = sb2.FarmaciaExportV2FirstVisitAdapter;

function baseInput(proms) {
    return {
        technical: {
            eventId: 'evt-first-syn-1', sourceEventId: 'src-first-syn-1', firstVisitId: 'first-syn-1', patientId: 'patient-syn-1',
            occurredAt: '2026-08-03T09:00:00Z', recordedAt: '2026-08-03T09:05:00Z', demoFlag: false, eventStatus: 'completed',
            hospitalCode: 'H-SYN', professionalRef: 'prof-syn', identifierSystem: 'urn:synthetic'
        },
        context: {
            identifierValue: 'CIP-SYN-FIRST-1', serviceCode: 'REU', serviceLabel: 'Reumatología', pathologyCode: 'SYN-AR',
            pathologyLabel: 'Artritis Reumatoide (AR)', professionalDisplay: 'Profesional sintético'
        },
        visit: {
            firstVisitDate: '2026-08-03', inductionPerformedStatus: 'no', stratificationLevel: null,
            baselinePromsCollectionStatus: 'yes', pharmacyVisitNotes: null
        },
        proms,
        lines: [{
            rowKey: 'line-row-1', treatmentId: 'treatment-syn-1', lineId: 'line-syn-1', lineRole: 'principal',
            isPrimaryLine: true, lineStatusAtEvent: 'active', activeAtEvent: true,
            drugName: 'Fármaco sintético A', activeIngredient: 'Activo sintético A', presentation: null, doseText: null, route: null,
            scheduleCode: null, scheduleLabel: null, scheduleOtherText: null, selectedDrugId: null,
            catalogSource: null, nationalCode: null, registrationNumber: null
        }]
    };
}
const RAPID3 = () => ({
    instrument: 'RAPID3', value: 8.3, complete: true, answeredCount: 10,
    answers: LETRAS.map(l => ({ item: l, score: 1 }))
});
const EVA_GLOBAL = { instrument: 'EVA_GLOBAL', value: 3, complete: true, answeredCount: 1, answers: null };
const EVA_DOLOR = { instrument: 'EVA_DOLOR', value: 2, complete: true, answeredCount: 1, answers: null };
const codes = proms => {
    const r = adapter.validateFirstVisitInput(baseInput(proms));
    return (r.errors || []).map(e => e.code);
};

test('Excel V2 Primera visita admite RAPID3, EVA dolor y EVA global', () => {
    assert.deepEqual(codes([RAPID3(), clone(EVA_DOLOR), clone(EVA_GLOBAL)]), []);
});
test('Excel V2 Primera visita: DLQI/EVA de Derma siguen valiendo (sin cambios)', () => {
    assert.deepEqual(codes([{ instrument: 'EVA_PRURITO', value: 5, complete: true, answeredCount: 1, answers: null }]), []);
});
test('Excel V2 Primera visita rechaza RAPID3 incompleto o fuera de rango', () => {
    const bad = mut => { const r = RAPID3(); mut(r); return codes([r]); };
    assert.ok(bad(r => { r.answers.pop(); r.answeredCount = 9; }).length > 0, '9 respuestas');
    assert.ok(bad(r => { r.answers[0].item = 'k'; }).length > 0, 'item k');
    assert.ok(bad(r => { r.answers[1].item = 'a'; }).length > 0, 'item repetido');
    assert.ok(bad(r => { r.answers[0].score = 4; }).length > 0, 'puntuación 4');
    assert.ok(bad(r => { r.answers[0].response = 'x'; }).length > 0, 'campo ajeno en respuesta');
    assert.ok(bad(r => { r.value = 30.1; }).length > 0, 'valor > 30');
    assert.ok(bad(r => { r.value = -1; }).length > 0, 'valor < 0');
    assert.ok(bad(r => { r.complete = false; }).length > 0, 'complete false');
    assert.ok(bad(r => { r.answers = null; }).length > 0, 'sin respuestas');
    assert.ok(codes([RAPID3(), RAPID3()]).length > 0, 'RAPID3 repetido');
    assert.ok(codes([Object.assign(clone(EVA_GLOBAL), { value: 11 })]).length > 0, 'EVA global > 10');
    assert.ok(codes([{ instrument: 'HAQ', value: 1, complete: true, answeredCount: 1, answers: null }]).length > 0, 'HAQ no admitido');
});

// --- Núcleo del libro (Seguimiento) ---
const mixed = require('./fixtures/farmacia_ea_mixed_cohort_workbook.cjs');
mixed.loadModules();
const { P1, source } = mixed;
const quiet = fn => {
    const realConsole = global.console;
    global.console = { log() {}, warn() {}, error() {} };
    try { return fn(); } finally { global.console = realConsole; }
};
quiet(() => [
    'scripts/farmacia_bridge_raw_ea_v21_demo_context.js',
    'scripts/farmacia_bridge_raw_ea_v21_followup_adapter.js',
    'scripts/farmacia_bridge_raw_ea_v21_workbook_context.js'
].forEach(file => require(path.join(ROOT, file))));
const core = global.FarmaciaBridgeRawEaV21Core;
const fAdapter = global.FarmaciaBridgeRawEaV21FollowupAdapter;
const W = global.FarmaciaBridgeRawEaV21WorkbookContext;
const Contract = global.FarmaciaPatientReadContractV2;
const ACT = {
    actId: 'ACT-1108-001', eventId: 'EVT-1108-001', sourceEventId: 'SRC-1108-001',
    visitId: 'VIS-1108-001', visitDate: '2026-12-05', recordedAt: '2026-12-05T09:30:00Z'
};
function input(proms) {
    const src = source();
    const identity = W.declaredPatientIdentity({
        patientId: P1.pid, identifierValue: P1.cip,
        events: src.getPatientEvents(P1.pid) || [],
        eaEnvelope: Contract.create({ source: src }).readAdverseEventEpisodes(P1.pid),
        lines: (src.getVisitsAndLines(P1.pid) || {}).lines || []
    });
    return {
        context: W.buildActContext(identity, ACT, ['LINE-A']),
        present: 'no', adverseEvents: [], history: [], selections: [],
        visit: { followup_proms_collection_status: 'yes', proms_json: proms },
        lineContent: {}
    };
}

test('libro de Seguimiento admite RAPID3 y EVA global en proms_json', () => {
    const { rows } = fAdapter.buildFollowupRawProjection(input([RAPID3(), clone(EVA_DOLOR), clone(EVA_GLOBAL)]));
    const act = rows.find(row => row.row_role === 'followup_act');
    assert.deepEqual(act.proms_json.map(p => p.instrument), ['RAPID3', 'EVA_DOLOR', 'EVA_GLOBAL']);
    const rowSet = core.validateRowSet(rows);
    assert.ok(rowSet.valid, JSON.stringify(rowSet.errors));
});
test('libro de Seguimiento sigue rechazando instrumentos ajenos', () => {
    throwsCode(() => fAdapter.buildFollowupRawProjection(input([{ instrument: 'HAQ', value: 1 }])), 'INVALID_PROMS');
    throwsCode(() => fAdapter.buildFollowupRawProjection(input([RAPID3(), RAPID3()])), 'INVALID_PROMS');
});

console.log(`farmacia_proms_servicio_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
