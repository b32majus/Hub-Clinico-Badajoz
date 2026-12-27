#!/usr/bin/env node
'use strict';

const historico = require('./lib/fh_historico.cjs');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
global.XLSX = XLSX;
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
require(path.join(ROOT, 'scripts/farmacia_bridge_v2_reader.js'));

const core = global.FarmaciaExportV2Core;
const reader = global.FarmaciaBridgeV2Reader;
const C = Object.fromEntries(core.ROW_COLUMNS.map((name, index) => [name, index]));
const tests = [];
const asyncTests = [];

function test(name, callback) {
    callback();
    tests.push(name);
}

function testAsync(name, callback) {
    asyncTests.push({ name, callback });
}

function fixture(name) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/demo/farmacia/export_v2', name), 'utf8'));
}

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function projectFixtures() {
    const validationFixture = fixture('validation_event_v2.json');
    const firstFixture = fixture('first_visit_event_v2.json');
    const followupFixture = fixture('followup_event_v2.json');
    validationFixture.event.identifier_system = 'urn:promueve:demo';
    validationFixture.event.identifier_value = 'DEMO-001';
    firstFixture.event.identifier_system = null;
    firstFixture.event.identifier_value = null;
    followupFixture.event.identifier_system = 'urn:promueve:demo';
    followupFixture.event.identifier_value = 'DEMO-003';
    const secondFirstLine = Object.assign({}, firstFixture.rowPayloads[0], {
        rowKey: 'line-demo-first-002',
        treatment_id: 'treatment-demo-first-002',
        line_id: 'line-demo-first-002',
        line_role: 'additional',
        is_primary_line: false,
        line_drug_name: 'Fármaco sintético B'
    });
    const validation = core.projectEventRows(validationFixture.event, validationFixture.rowPayloads);
    const firstVisit = core.projectEventRows(firstFixture.event, [firstFixture.rowPayloads[0], secondFirstLine]);
    const followup = core.projectEventRows(followupFixture.event, followupFixture.rowPayloads);
    validation[0].bridge_status = 'PROCESADA';
    return { validation, firstVisit, followup };
}

function cellsForRow(row) {
    return core.serializeRowToTsv(row).split('\t');
}

function workbookWith(dermaRows, digestivoRows, options = {}) {
    const workbook = XLSX.utils.book_new();
    const dermaHeader = options.dermaHeader || core.ROW_COLUMNS.slice();
    const digestivoHeader = options.digestivoHeader || core.ROW_COLUMNS.slice();
    if (!options.omitDerma) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([dermaHeader].concat((dermaRows || []).map(cellsForRow))), '01_DERMA');
    }
    if (!options.omitDigestivo) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([digestivoHeader].concat((digestivoRows || []).map(cellsForRow))), '03_DIGESTIVO');
    }
    return workbook;
}

function read(workbook, fileName = 'synthetic-bridge.xlsx') {
    return reader.readWorkbook(workbook, { core, xlsx: XLSX, fileName, importedAt: '2026-08-05T10:00:00Z' });
}

function expectCode(code, callback) {
    assert.throws(callback, error => {
        assert(error && Array.isArray(error.details), `expected structured details for ${code}`);
        assert(error.details.some(detail => detail.code === code), `expected ${code}, got ${error.details.map(detail => detail.code).join(',')}`);
        return true;
    });
}

function setPhysicalCell(workbook, sheetName, rowNumber, columnName, cell) {
    const sheet = workbook.Sheets[sheetName];
    const address = XLSX.utils.encode_cell({ r: rowNumber - 1, c: C[columnName] });
    sheet[address] = cell;
    const range = XLSX.utils.decode_range(sheet['!ref']);
    range.e.r = Math.max(range.e.r, rowNumber - 1);
    range.e.c = Math.max(range.e.c, C[columnName]);
    sheet['!ref'] = XLSX.utils.encode_range(range);
}

function canonicalCell(value) {
    if (value === null) return '';
    if (value === true) return 'TRUE';
    if (value === false) return 'FALSE';
    return core.stableStringify(value);
}

function overrideRow(row, overrides) {
    const result = Object.assign({}, row, overrides);
    assert(core.validateRow(result).valid, 'test override must remain a valid canonical row');
    return result;
}

function bridgeState(model) {
    return {
        kind: 'farmacia',
        format: 'farmacia_bridge_v2_raw',
        sourceLabel: 'Farmacia',
        fileName: 'synthetic.xlsx',
        importedAt: '2026-08-05T10:00:00Z',
        rowCount: model.metadata.row_count,
        eventCount: model.metadata.event_count,
        patientCount: model.metadata.patient_count,
        bridgeReadModel: model,
        storage: 'session'
    };
}

function loadCommonWithStoredStates(states) {
    const sessionValues = {};
    const localValues = {};
    const sessionWrites = [];
    const localWrites = [];
    const sessionRemovals = [];
    Object.keys(states || {}).forEach(kind => {
        sessionValues[`farmaciaDemo.${kind}Import`] = JSON.stringify(states[kind]);
    });
    const sessionStorage = {
        getItem(key) { return Object.prototype.hasOwnProperty.call(sessionValues, key) ? sessionValues[key] : null; },
        setItem(key, value) { sessionWrites.push(key); sessionValues[key] = String(value); },
        removeItem(key) { sessionRemovals.push(key); delete sessionValues[key]; }
    };
    const localStorage = {
        getItem(key) { return Object.prototype.hasOwnProperty.call(localValues, key) ? localValues[key] : null; },
        setItem(key, value) { localWrites.push(key); localValues[key] = String(value); },
        removeItem(key) { delete localValues[key]; }
    };
    const document = {
        addEventListener() {},
        dispatchEvent() {},
        querySelector() { return null; },
        querySelectorAll() { return []; },
        getElementById() { return null; }
    };
    const window = {
        document,
        sessionStorage,
        localStorage,
        location: { href: '', search: '' },
        addEventListener() {},
        dispatchEvent() {},
        FarmaciaExportV2Core: core,
        FarmaciaBridgeV2Reader: reader
    };
    function FileReader() {}
    FileReader.prototype.readAsArrayBuffer = function (file) {
        this.onload({ target: { result: file.arrayBufferData } });
    };
    const sandbox = {
        window,
        document,
        sessionStorage,
        localStorage,
        console: { log() {}, warn() {}, error() {} },
        CustomEvent: function CustomEvent(type, init) { this.type = type; this.detail = init && init.detail; },
        FileReader,
        XLSX,
        URLSearchParams,
        Date,
        setTimeout() {},
        clearTimeout() {}
    };
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'scripts/farmacia_common.js'), 'utf8'), sandbox);
    const imports = sandbox.window.FarmaciaDataImports;
    imports.__testStorage = { sessionValues, localValues, sessionWrites, localWrites, sessionRemovals };
    return imports;
}

const rows = projectFixtures();

test('valid two-sheet Bridge preserves 1..N, states, JSON and identity', () => {
    const model = read(workbookWith(rows.validation.concat(rows.firstVisit), rows.followup));
    assert.strictEqual(model.metadata.row_count, 5);
    assert.strictEqual(model.metadata.event_count, 3);
    assert.strictEqual(model.metadata.patient_count, 3);
    assert.strictEqual(model.events.find(event => event.event_type === 'pharmacy_validation').rows.length, 1);
    assert.strictEqual(model.events.find(event => event.event_type === 'pharmacy_first_visit').rows.length, 2);
    assert.strictEqual(model.events.find(event => event.event_type === 'pharmacy_followup').rows.length, 2);
    assert.deepStrictEqual(model.events.map(event => event.rows[0].canonical_row.bridge_status), ['PROCESADA', 'PENDIENTE', 'PENDIENTE']);
    const validation = model.events[0].rows[0].canonical_row;
    assert.strictEqual(validation.hemogram_verified, false);
    assert.strictEqual(validation.clinical_observations_json.score_zero, 0);
    assert.strictEqual(validation.clinical_observations_json.empty_text, '');
    assert.strictEqual(validation.clinical_observations_json.absent, null);
    assert.strictEqual(model.events[1].rows[0].source_sheet, '01_DERMA');
    assert.strictEqual(model.events[1].rows[0].source_table, 'tblBridgeDermaInput');
    assert.strictEqual(model.events[1].rows[0].physical_row_number, 3);
    assert.strictEqual(model.indexes.by_identifier['urn:promueve:demo']['DEMO-001'].patient_id, 'patient-synthetic-001');
    assert.strictEqual(model.patients['patient-synthetic-002'].identifiers.length, 0);
    assert.strictEqual(model.warnings.length, 0);
    assert.strictEqual(model.source_errors.length, 0);
    assert.strictEqual(JSON.stringify(JSON.parse(JSON.stringify(model))), JSON.stringify(model));
});

test('published empty workbook is recognized and serializable', () => {
    const published = XLSX.read(fs.readFileSync(historico('PROMueve_FH_Caceres_Bridge_DEMO.xlsx')), { type: 'buffer' });
    const model = read(published, 'PROMueve_FH_Caceres_Bridge_DEMO.xlsx');
    assert.strictEqual(model.metadata.row_count, 0);
    assert.strictEqual(model.metadata.event_count, 0);
    assert.strictEqual(JSON.parse(JSON.stringify(model)).read_model_version, reader.READER_VERSION);
});

test('legacy workbook has no Bridge signal and remains legacy', () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['CIP', 'Fármaco'], ['CIP-DEMO-LEGACY', 'Sintético']]), 'Farmacia');
    assert.strictEqual(reader.inspectWorkbook(workbook, { core, xlsx: XLSX }).kind, 'legacy');
    assert.strictEqual(read(workbook, 'legacy.xlsx'), null);
    const publishedLegacy = XLSX.read(fs.readFileSync(historico('farmacia_excel_operativo_FH_WO8_v1_sintetico.xlsx')), { type: 'buffer' });
    assert.strictEqual(reader.inspectWorkbook(publishedLegacy, { core, xlsx: XLSX }).kind, 'legacy');
    assert.strictEqual(read(publishedLegacy, 'farmacia_excel_operativo_FH_WO8_v1_sintetico.xlsx'), null);
});

test('partial Bridge signals never fall back to legacy', () => {
    expectCode('BRIDGE_REQUIRED_SHEET_MISSING', () => read(workbookWith([], [], { omitDigestivo: true })));
    const wrongNames = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wrongNames, XLSX.utils.aoa_to_sheet([core.ROW_COLUMNS.slice()]), 'RENAMED_BRIDGE');
    expectCode('BRIDGE_REQUIRED_SHEET_MISSING', () => read(wrongNames));
    const singleSignal = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(singleSignal, XLSX.utils.aoa_to_sheet([['bridge_status', 'legacy_other']]), 'Farmacia');
    expectCode('BRIDGE_REQUIRED_SHEET_MISSING', () => read(singleSignal));
});

test('renamed, reordered, duplicate, 151 and 153 headers are rejected', () => {
    const renamed = core.ROW_COLUMNS.slice(); renamed[4] = 'event_schema_version_changed';
    expectCode('BRIDGE_HEADER_MISMATCH', () => read(workbookWith([], [], { dermaHeader: renamed })));
    const reordered = core.ROW_COLUMNS.slice(); [reordered[4], reordered[5]] = [reordered[5], reordered[4]];
    expectCode('BRIDGE_HEADER_MISMATCH', () => read(workbookWith([], [], { dermaHeader: reordered })));
    const duplicate = core.ROW_COLUMNS.slice(); duplicate[5] = duplicate[4];
    expectCode('BRIDGE_DUPLICATE_HEADER', () => read(workbookWith([], [], { dermaHeader: duplicate })));
    expectCode('BRIDGE_HEADER_COUNT_MISMATCH', () => read(workbookWith([], [], { dermaHeader: core.ROW_COLUMNS.slice(0, 151) })));
    expectCode('BRIDGE_HEADER_COUNT_MISMATCH', () => read(workbookWith([], [], { dermaHeader: core.ROW_COLUMNS.concat('extra_column') })));
});

// Aviso claro con un libro de una versión anterior (Sil 05-12, tras #1097: 152 -> 153 columnas).
test('a workbook with the previous header says so and points to the new template', () => {
    const anterior = core.ROW_COLUMNS.filter(name => name !== 'pathology_cie10_code');
    assert.throws(() => read(workbookWith([], [], { dermaHeader: anterior, digestivoHeader: anterior })), error => {
        assert.match(error.message, /versión anterior/, error.message);
        assert.match(error.message, /plantilla nueva/, error.message);
        assert.match(error.message, new RegExp(`${anterior.length} columnas.*${core.ROW_COLUMNS.length}`), error.message);
        assert(error.details.some(detail => detail.code === 'BRIDGE_HEADER_COUNT_MISMATCH'));
        return true;
    });
    const renamed = core.ROW_COLUMNS.slice(); renamed[4] = 'event_schema_version_changed';
    assert.throws(() => read(workbookWith([], [], { dermaHeader: renamed })), error => /plantilla nueva/.test(error.message));
});

test('formula, numeric and boolean physical cells block the full import', () => {
    let workbook = workbookWith(rows.validation, []);
    setPhysicalCell(workbook, '01_DERMA', 2, 'requested_drug_name', { t: 'n', v: 2, f: '1+1' });
    expectCode('BRIDGE_FORMULA_DETECTED', () => read(workbook));
    workbook = workbookWith(rows.validation, []);
    setPhysicalCell(workbook, '01_DERMA', 2, 'row_index', { t: 'n', v: 1 });
    expectCode('BRIDGE_CELL_COERCED', () => read(workbook));
    workbook = workbookWith(rows.validation, []);
    setPhysicalCell(workbook, '01_DERMA', 2, 'demo_flag', { t: 'b', v: true });
    expectCode('BRIDGE_CELL_COERCED', () => read(workbook));
    workbook = workbookWith(rows.validation, []);
    setPhysicalCell(workbook, '01_DERMA', 1, 'bridge_status', { t: 's', v: 'bridge_status', f: '"bridge_status"' });
    expectCode('BRIDGE_FORMULA_DETECTED', () => read(workbook));
});

test('noncanonical JSON and unsupported versions are rejected', () => {
    let workbook = workbookWith(rows.validation, []);
    setPhysicalCell(workbook, '01_DERMA', 2, 'validation_blockers_json', { t: 's', v: '[] ' });
    expectCode('BRIDGE_INVALID_CANONICAL_CELL', () => read(workbook));
    workbook = workbookWith(rows.validation, []);
    setPhysicalCell(workbook, '01_DERMA', 2, 'row_schema_version', { t: 's', v: canonicalCell('9.0.0') });
    expectCode('BRIDGE_UNSUPPORTED_VERSION', () => read(workbook));
});

test('source_event_id cannot cross sheets', () => {
    expectCode('BRIDGE_SOURCE_EVENT_CONFLICT', () => read(workbookWith(rows.validation, rows.validation)));
});

test('incomplete set, row_count, duplicate row_id and common mismatch are rejected', () => {
    expectCode('BRIDGE_INCOMPLETE_EVENT', () => read(workbookWith([rows.firstVisit[0]], [])));
    let changed = rows.firstVisit.map(row => Object.assign({}, row));
    changed[1] = overrideRow(changed[1], { row_count: 3 });
    expectCode('BRIDGE_INCOMPLETE_EVENT', () => read(workbookWith(changed, [])));
    changed = rows.firstVisit.map(row => Object.assign({}, row));
    changed[1] = overrideRow(changed[1], { row_id: changed[0].row_id });
    expectCode('BRIDGE_DUPLICATE_ROW_ID', () => read(workbookWith(changed, [])));
    changed = rows.firstVisit.map(row => Object.assign({}, row));
    changed[1] = overrideRow(changed[1], { patient_id: 'patient-synthetic-conflict' });
    expectCode('BRIDGE_INCONSISTENT_EVENT', () => read(workbookWith(changed, [])));
});

test('event_id conflicts and duplicate event identities are rejected', () => {
    let changed = rows.firstVisit.map(row => Object.assign({}, row));
    changed[1] = overrideRow(changed[1], { event_id: 'evt-conflict' });
    expectCode('BRIDGE_EVENT_ID_CONFLICT', () => read(workbookWith(changed, [])));
    const duplicateEvent = overrideRow(rows.validation[0], {
        source_event_id: 'src-demo-validation-duplicate',
        row_id: 'row-demo-validation-duplicate'
    });
    expectCode('BRIDGE_DUPLICATE_SOURCE_EVENT', () => read(workbookWith([rows.validation[0], duplicateEvent], [])));
});

test('ERROR in one multiline row excludes the complete act', () => {
    const changed = rows.followup.map(row => Object.assign({}, row));
    changed[1] = overrideRow(changed[1], { bridge_status: 'ERROR', bridge_error_code: 'SYNTHETIC_ERROR', bridge_error_detail: 'Synthetic detail' });
    const model = read(workbookWith([], changed));
    assert.strictEqual(model.events.length, 0);
    assert.strictEqual(model.excluded_events.length, 1);
    assert.strictEqual(model.excluded_events[0].rows.length, 2);
    assert.strictEqual(model.metadata.patient_count, 0);
    assert.deepStrictEqual(model.source_errors, [{
        source_event_id: changed[1].source_event_id,
        event_id: changed[1].event_id,
        row_id: changed[1].row_id,
        source_sheet: '03_DIGESTIVO',
        source_table: 'tblBridgeDigestivoInput',
        physical_row_number: 3,
        bridge_error_code: 'SYNTHETIC_ERROR',
        bridge_error_detail: 'Synthetic detail'
    }]);
});

test('empty clinical cells remain absent data and never become source errors', () => {
    const changed = [overrideRow(rows.validation[0], {
        request_source_observations: '',
        pharmacy_observations: null,
        bridge_error_code: null,
        bridge_error_detail: ''
    })];
    const model = read(workbookWith(changed, []));
    assert.strictEqual(model.events[0].rows[0].canonical_row.request_source_observations, '');
    assert.strictEqual(model.events[0].rows[0].canonical_row.pharmacy_observations, null);
    assert.deepStrictEqual(model.source_errors, []);
});

test('incomplete explicit identifier warns and does not index', () => {
    const changed = [overrideRow(rows.validation[0], { identifier_value: null })];
    const model = read(workbookWith(changed, []));
    assert.strictEqual(model.events.length, 1);
    assert.strictEqual(model.warnings[0].code, 'IDENTIFIER_PAIR_INCOMPLETE');
    assert.strictEqual(Object.keys(model.indexes.by_identifier).length, 0);
    assert(model.patients['patient-synthetic-001']);
});

test('null and empty identifier components share absent semantics', () => {
    const bothEmpty = read(workbookWith([overrideRow(rows.validation[0], { identifier_system: '', identifier_value: '' })], []));
    assert.strictEqual(bothEmpty.warnings.length, 0);
    assert.strictEqual(bothEmpty.patients['patient-synthetic-001'].identifiers.length, 0);
    assert.strictEqual(Object.keys(bothEmpty.indexes.by_identifier).length, 0);

    const emptyPartial = read(workbookWith([overrideRow(rows.validation[0], { identifier_system: '', identifier_value: 'EXACT-VALUE' })], []));
    assert.strictEqual(emptyPartial.warnings.length, 1);
    assert.strictEqual(emptyPartial.warnings[0].code, 'IDENTIFIER_PAIR_INCOMPLETE');
    assert.strictEqual(Object.keys(emptyPartial.indexes.by_identifier).length, 0);
});

test('later explicit identifier enriches an initially unidentified patient', () => {
    const first = overrideRow(rows.validation[0], { identifier_system: null, identifier_value: null });
    const second = overrideRow(rows.validation[0], {
        event_id: 'evt-demo-validation-enriched',
        source_event_id: 'src-demo-validation-enriched',
        row_id: 'row-demo-validation-enriched',
        identifier_system: 'urn:promueve:demo',
        identifier_value: 'DEMO-ENRICHED'
    });
    const model = read(workbookWith([first, second], []));
    assert.strictEqual(model.patients['patient-synthetic-001'].identifiers.length, 1);
    assert.strictEqual(model.indexes.by_identifier['urn:promueve:demo']['DEMO-ENRICHED'].patient_id, 'patient-synthetic-001');
});

test('patient and identifier mapping conflicts block import', () => {
    const patientConflict = overrideRow(rows.validation[0], {
        event_id: 'evt-patient-conflict',
        source_event_id: 'src-patient-conflict',
        row_id: 'row-patient-conflict',
        identifier_value: 'DEMO-OTHER'
    });
    expectCode('PATIENT_IDENTITY_CONFLICT', () => read(workbookWith([rows.validation[0], patientConflict], [])));
    const mappingConflict = overrideRow(rows.validation[0], {
        event_id: 'evt-mapping-conflict',
        source_event_id: 'src-mapping-conflict',
        row_id: 'row-mapping-conflict',
        patient_id: 'patient-synthetic-other'
    });
    expectCode('IDENTIFIER_MAPPING_CONFLICT', () => read(workbookWith([rows.validation[0], mappingConflict], [])));
});

test('prototype-like valid identities remain serializable and indexed', () => {
    const dangerous = overrideRow(rows.validation[0], {
        event_id: 'toString',
        source_event_id: '__proto__',
        row_id: 'safe-row-id',
        patient_id: 'constructor',
        identifier_system: '__proto__',
        identifier_value: 'toString'
    });
    const model = read(workbookWith([dangerous], []));
    assert.strictEqual(model.events[0].source_event_id, '__proto__');
    assert.strictEqual(model.patients.constructor.patient_id, 'constructor');
    assert.strictEqual(model.indexes.by_identifier.__proto__.toString.patient_id, 'constructor');
    assert.strictEqual(JSON.parse(JSON.stringify(model)).patients.constructor.patient_id, 'constructor');
});

test('FarmaciaDataImports removes stored Bridge while preserving legacy adapters', () => {
    const model = read(workbookWith(rows.validation, []));
    const enfermeria = {
        kind: 'enfermeria', sourceLabel: 'Enfermería', mappedFields: { cip: 'cip_demo_o_hash' },
        rows: [{ cip_demo_o_hash: 'CIP-DEMO-NURSING' }]
    };
    const imports = loadCommonWithStoredStates({ farmacia: bridgeState(model), enfermeria });
    assert.strictEqual(imports.getBridgeReadModel(), null);
    assert.strictEqual(imports.getImportedPatients().length, 1);
    assert.strictEqual(imports.getImportedPatients()[0].cip, 'CIP-DEMO-NURSING');
    assert.strictEqual(imports.formatImportStatus('farmacia'), 'No se ha cargado Excel de Farmacia');
    assert.strictEqual(imports.__testStorage.sessionValues['farmaciaDemo.farmaciaImport'], undefined);
    assert(imports.__testStorage.sessionRemovals.includes('farmaciaDemo.farmaciaImport'));

    const legacyFarmacia = {
        kind: 'farmacia', sourceLabel: 'Farmacia', mappedFields: { cip: 'CIP' }, rows: [{ CIP: 'CIP-DEMO-LEGACY' }]
    };
    const legacyImports = loadCommonWithStoredStates({ farmacia: legacyFarmacia });
    assert.strictEqual(legacyImports.getBridgeReadModel(), null);
    assert.strictEqual(legacyImports.getImportedPatients().length, 1);
    assert.strictEqual(legacyImports.getImportedPatients()[0].cip, 'CIP-DEMO-LEGACY');
});

test('integration source keeps Bridge in runtime memory and makes rejection state explicit', () => {
    const source = fs.readFileSync(path.join(ROOT, 'scripts/farmacia_common.js'), 'utf8');
    const parseWorkbookStart = source.indexOf('function parseWorkbook');
    const bridgeStart = source.indexOf("if (kind === 'farmacia')", parseWorkbookStart);
    const genericStart = source.indexOf('// Generic import', bridgeStart);
    const bridgeBlock = source.slice(bridgeStart, genericStart);
    assert(bridgeBlock.includes("storage: 'runtime_memory'"));
    assert(!bridgeBlock.includes('safeSetSessionStorage'));
    assert(!bridgeBlock.includes('SESSION_STORAGE_FALLBACK'));
    assert(!bridgeBlock.includes('localStorage'));
    assert(source.includes('Nuevo archivo rechazado: '));
    assert(source.includes('Sigue activo el Excel anterior: '));
    // #1139: el libro acompaña por las páginas de Farmacia (copia en sessionStorage, aparte de la clave antigua).
    assert(source.includes('Disponible en todas las páginas de Farmacia de esta pestaña hasta que lo quites o cierres la pestaña.'));
    assert(source.includes('Disponible solo en esta página: el libro es demasiado grande para pasar a las demás. Al cambiar de página habrá que volver a cargarlo.'));
    assert(!source.includes('Read model disponible en esta página'));
    assert(source.includes("emitImportEvent(kind, { format: bridgeState.format, state: bridgeState })"));
});

test('cache busters identify the repaired reader and common scripts', () => {
    const html = fs.readFileSync(path.join(ROOT, 'farmacia_index.html'), 'utf8');
    assert(html.includes('scripts/farmacia_bridge_v2_reader.js?v='));
    assert(html.includes('scripts/farmacia_common.js?v='));
    assert(!html.includes('scripts/farmacia_common.js?v=20260614-wo6-b'));
});

testAsync('runtime Bridge import never persists and failed replacement preserves active model', async () => {
    const imports = loadCommonWithStoredStates({});
    const context = global.window;
    global.window = global;
    global.HubTools = global.HubTools || {};
    try {
        for(const dependency of ['scripts/farmacia_bridge_ea_typed_codec','modules/farmacia_act_contract','modules/farmacia_act_payloads','modules/farmacia_ea_invariants','scripts/farmacia_bridge_raw_ea_v21_core']) require('../'+dependency+'.js');
    } finally { global.window = context; }
    const { cabeceraFarmacia } = await import('./lib/cabecera_farmacia.mjs');
    const headers = {dermaHeader:cabeceraFarmacia(),digestivoHeader:cabeceraFarmacia()};
    for (const old of ['farmacia_excel_operativo_FH_WO8_v1.xlsx','PROMueve_FH_Caceres_Bridge_DEMO_pacientes.xlsx']) {
        await assert.rejects(imports.importFile('farmacia',{name:'renamed.xlsx',arrayBufferData:fs.readFileSync(historico(old))}),/168 columnas/);
        assert.strictEqual(imports.getBridgeReadModel(),null);
    }
    const validWorkbook = workbookWith(rows.validation.concat(rows.firstVisit), rows.followup,headers);
    const validBytes = XLSX.write(validWorkbook, { type: 'array', bookType: 'xlsx' });
    const state = await imports.importFile('farmacia', { name: 'bridge-A.xlsx', arrayBufferData: validBytes });
    assert.strictEqual(state.storage, 'runtime_memory');
    assert.strictEqual(imports.getBridgeReadModel().metadata.event_count, 3);
    assert.strictEqual(imports.__testStorage.sessionValues['farmaciaDemo.farmaciaImport'], undefined);
    assert(!imports.__testStorage.sessionWrites.includes('farmaciaDemo.farmaciaImport'));
    assert(!imports.__testStorage.localWrites.includes('farmaciaDemo.farmaciaImport'));

    const activeModel = imports.getBridgeReadModel();
    const damagedWorkbook = workbookWith(rows.validation, [],headers);
    setPhysicalCell(damagedWorkbook, '01_DERMA', 2, 'requested_drug_name', { t: 'n', v: 2, f: '1+1' });
    const damagedBytes = XLSX.write(damagedWorkbook, { type: 'array', bookType: 'xlsx' });
    await assert.rejects(imports.importFile('farmacia', { name: 'bridge-B.xlsx', arrayBufferData: damagedBytes }), /BRIDGE_FORMULA_DETECTED/);
    assert.strictEqual(imports.getBridgeReadModel(), activeModel);
    assert.strictEqual(imports.getState('farmacia').fileName, 'bridge-A.xlsx');

    const reloadedImports = loadCommonWithStoredStates({});
    assert.strictEqual(reloadedImports.getBridgeReadModel(), null);
    const emptyImports = loadCommonWithStoredStates({});
    await assert.rejects(emptyImports.importFile('farmacia', { name: 'bridge-B.xlsx', arrayBufferData: damagedBytes }), /BRIDGE_FORMULA_DETECTED/);
    assert.strictEqual(emptyImports.getBridgeReadModel(), null);
});

async function finish() {
    for (const item of asyncTests) {
        await item.callback();
        tests.push(item.name);
    }
    const fixtureOutputArg = process.argv.indexOf('--emit-browser-fixtures');
    if (fixtureOutputArg !== -1) {
        const outputDirectory = process.argv[fixtureOutputArg + 1];
        assert(outputDirectory, '--emit-browser-fixtures requires an output directory');
        const validWorkbook = workbookWith(rows.validation.concat(rows.firstVisit), rows.followup);
        const damagedWorkbook = workbookWith(rows.validation.concat(rows.firstVisit), rows.followup);
        setPhysicalCell(damagedWorkbook, '01_DERMA', 2, 'requested_drug_name', { t: 'n', v: 2, f: '1+1' });
        fs.writeFileSync(path.join(outputDirectory, 'farmacia_bridge_v2_browser_valid.xlsx'), XLSX.write(validWorkbook, { type: 'buffer', bookType: 'xlsx' }));
        fs.writeFileSync(path.join(outputDirectory, 'farmacia_bridge_v2_browser_damaged.xlsx'), XLSX.write(damagedWorkbook, { type: 'buffer', bookType: 'xlsx' }));
        console.log(`browser_fixtures=${outputDirectory}`);
    }
    console.log(`farmacia_bridge_v2_reader_check: PASS (${tests.length} cases)`);
    tests.forEach(name => console.log(`PASS ${name}`));
}

finish().catch(error => {
    console.error(error.stack || error);
    process.exitCode = 1;
});
