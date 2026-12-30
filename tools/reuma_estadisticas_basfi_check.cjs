#!/usr/bin/env node
'use strict';
/**
 * Focal deterministic check for REU-20 A: BASFI EspA in Estadísticas.
 *
 * Reuses the real legacy modules (hubTools, fieldNormalizer, dataManager), the
 * real population read seam and the real page script in a vm sandbox. Synthetic
 * corpus only. It verifies:
 *  - BASFI is read from the latest record per CIP/pathology, only in EspA;
 *  - valid 0 is counted, empty/ND/out-of-range and superseded values are excluded;
 *  - metric mean uses valid n and activity KPIs/denominators stay unchanged;
 *  - the page shows the numeric functional score, valid count and descriptive
 *    chart only with the EspA filter, without clinical categories or cutoffs.
 *
 * Exit codes: 0 = PASS, 1 = FAIL.
 * Usage: node tools/reuma_estadisticas_basfi_check.cjs
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { createRequire } = require('node:module');

const ROOT = path.resolve(__dirname, '..');
const requireRoot = createRequire(path.join(ROOT, 'package.json'));
const XLSX = requireRoot(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));

const RESULTS = [];
function record(name, pass, detail) {
    RESULTS.push({ name, pass: !!pass });
    console.log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : ` -> ${detail || ''}`}`);
}
function near(actual, expected, eps = 1e-9) {
    return typeof actual === 'number' && Number.isFinite(actual) && Math.abs(actual - expected) <= eps;
}

function makeWorkbook(corpus) {
    const workbook = XLSX.utils.book_new();
    for (const [sheetName, rows] of Object.entries(corpus)) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), sheetName);
    }
    return workbook;
}

function asFile(workbook, name) {
    const bytes = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    return {
        name,
        size: bytes.length,
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    };
}

async function createSandbox() {
    const { createLegacySandbox } = await import(pathToFileURL(path.join(ROOT, 'tools', 'reuma_read_harness.mjs')).href);
    return createLegacySandbox();
}

async function loadCorpus(sandbox, corpus, name) {
    return sandbox.HubTools.data.loadDatabase(asFile(makeWorkbook(corpus), name));
}

function makeClassList() {
    const set = new Set();
    return {
        add: (c) => set.add(c),
        remove: (c) => set.delete(c),
        toggle: (c) => { if (set.has(c)) set.delete(c); else set.add(c); },
        contains: (c) => set.has(c),
    };
}

function makeElement(tag, id, context) {
    const handlers = {};
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: id || '',
        value: undefined,
        checked: false,
        type: '',
        selectedIndex: 0,
        max: '10',
        textContent: '',
        innerHTML: '',
        className: '',
        disabled: false,
        hidden: false,
        dataset: {},
        style: {},
        classList: makeClassList(),
        children: [],
        options: [],
        _attrs: {},
        setAttribute(k, v) { el._attrs[String(k)] = String(v); },
        getAttribute(k) { return Object.hasOwn(el._attrs, String(k)) ? el._attrs[String(k)] : null; },
        addEventListener(type, fn) { (handlers[type] = handlers[type] || []).push(fn); },
        removeEventListener() {},
        appendChild(child) { el.children.push(child); return child; },
        removeChild(child) { return child; },
        replaceChildren(...nodes) { el.children = nodes; el.textContent = nodes.map(n => n.textContent || '').join(''); },
        remove() {},
        querySelector() { return null; },
        querySelectorAll() { return []; },
        closest() { return null; },
        getContext() {
            return { _canvasId: el.id, canvas: el, fillRect() {}, beginPath() {}, stroke() {}, fill() {} };
        },
    };
    return el;
}

function createDomStub() {
    const elements = new Map();
    const documentStub = {
        getElementById(id) {
            const key = String(id);
            if (!elements.has(key)) elements.set(key, makeElement(key.includes('Chart') ? 'canvas' : 'div', key));
            return elements.get(key);
        },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        createElement(tag) { return makeElement(tag, ''); },
        body: { appendChild() {}, removeChild() {} },
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() { return true; },
    };
    return { elements, documentStub };
}

function populateUiDefaults(dom, pathology) {
    const values = {
        filterDateFrom: '', filterDateTo: '', filterPathology: pathology || 'Todos', filterSex: 'Todos',
        filterAgeFrom: '', filterAgeTo: '', filterBiomarker: 'Todos', filterActivityIndex: 'BASDAI',
        filterActivityState: 'Todos', filterEVADolor: '10', filterEVAGlobal: '10',
        filterTtoType: 'Todos', filterTtoSpecific: 'Todos', filterComorbidity: 'Todos',
        filterExtraArticular: 'Todos', scatterX: 'BASDAI', scatterY: 'ASDAS',
    };
    for (const [id, value] of Object.entries(values)) dom.documentStub.getElementById(id).value = value;
    dom.documentStub.getElementById('filterAdverseEffect').checked = false;
}

function installChartStub(sandbox) {
    const charts = new Map();
    function ChartStub(ctx, config) {
        this.ctx = ctx;
        this.config = config;
        this.data = config.data;
        this.options = config.options;
        this.destroy = () => { if (charts.get(ctx._canvasId) === this) charts.delete(ctx._canvasId); };
        charts.set(ctx._canvasId, this);
    }
    ChartStub.defaults = {
        font: {},
        plugins: { legend: { labels: {} }, tooltip: {} },
        animation: {},
    };
    sandbox.Chart = ChartStub;
    sandbox.__charts = charts;
    return charts;
}

function baseSheetRows() {
    return [
        { ID_Paciente: 'SYN-EMPTY-001', Nombre_Paciente: 'Vacio', Sexo: 'F', Fecha_Visita: '2026-01-10', Tipo_Visita: 'Primera', Diagnostico_Primario: 'AR' },
    ];
}

async function checkDataLayer() {
    const { sandbox } = await createSandbox();
    const ESPA = [
        // SYN-ESPA-001: older BASFI 9 must not be used; latest is a valid zero.
        { ID_Paciente: 'SYN-ESPA-001', Nombre_Paciente: 'Espa Uno', Sexo: 'M', Fecha_Visita: '2026-01-01', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: 9, BASDAI_Result: 1 },
        { ID_Paciente: 'SYN-ESPA-001', Nombre_Paciente: 'Espa Uno', Sexo: 'M', Fecha_Visita: '2026-03-01', Tipo_Visita: 'Seguimiento', Diagnostico_Primario: 'EspA', BASFI_Result: 0, BASDAI_Result: 2 },
        { ID_Paciente: 'SYN-ESPA-002', Nombre_Paciente: 'Espa Dos', Sexo: 'F', Fecha_Visita: '2026-02-01', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: 8.4, BASDAI_Result: 4 },
        { ID_Paciente: 'SYN-ESPA-003', Nombre_Paciente: 'Espa Tres', Sexo: 'F', Fecha_Visita: '2026-02-10', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: '5,6', BASDAI_Result: 6 },
        { ID_Paciente: 'SYN-ESPA-004', Nombre_Paciente: 'Espa Cuatro', Sexo: 'M', Fecha_Visita: '2026-02-15', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: '' },
        { ID_Paciente: 'SYN-ESPA-005', Nombre_Paciente: 'Espa Cinco', Sexo: 'M', Fecha_Visita: '2026-02-20', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: 'ND' },
        { ID_Paciente: 'SYN-ESPA-006', Nombre_Paciente: 'Espa Seis', Sexo: 'F', Fecha_Visita: '2026-02-25', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: 11 },
        { ID_Paciente: 'SYN-ESPA-007', Nombre_Paciente: 'Espa Siete', Sexo: 'F', Fecha_Visita: '2026-02-26', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: -1 },
        // SYN-ESPA-008: earlier 7 must not fall back when latest is empty.
        { ID_Paciente: 'SYN-ESPA-008', Nombre_Paciente: 'Espa Ocho', Sexo: 'M', Fecha_Visita: '2026-02-01', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: 7 },
        { ID_Paciente: 'SYN-ESPA-008', Nombre_Paciente: 'Espa Ocho', Sexo: 'M', Fecha_Visita: '2026-03-02', Tipo_Visita: 'Seguimiento', Diagnostico_Primario: 'EspA', BASFI_Result: '' },
        { ID_Paciente: 'SYN-ESPA-009', Nombre_Paciente: 'Espa Nueve', Sexo: 'F', Fecha_Visita: '2026-03-03', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA' },
        { ID_Paciente: 'SYN-ESPA-010', Nombre_Paciente: 'Espa Diez', Sexo: 'F', Fecha_Visita: '2026-03-04', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: 10 },
    ];
    const AR = [{
        ID_Paciente: 'SYN-AR-001', Nombre_Paciente: 'Artritis Uno', Sexo: 'F', Fecha_Visita: '2026-02-01',
        Tipo_Visita: 'Primera', Diagnostico_Primario: 'AR', BASFI_Result: 9.9, BASDAI_Result: 3,
    }];
    const corpus = {
        ESPA, APS: baseSheetRows(), AR, LES: baseSheetRows(), SJOGREN: baseSheetRows(),
    };
    const loaded = await loadCorpus(sandbox, corpus, 'reuma_basfi_check.xlsx');
    record('precondition: synthetic workbook loads in the real data manager', loaded === true, String(loaded));

    const seamSource = fs.readFileSync(path.join(ROOT, 'scripts', 'reuma_population_read_port.js'), 'utf8');
    vm.runInContext(seamSource, sandbox, { filename: 'scripts/reuma_population_read_port.js' });
    const port = sandbox.ReumaPopulationReadPort.getPort();
    record('precondition: population read seam is available', !!port && typeof port.readPopulation === 'function', String(!!port));

    const espaOutcome = await port.readPopulation({ pathology: 'ESPA' });
    const espa = espaOutcome && espaOutcome.status === 'ok' ? espaOutcome.payload : null;
    record('ESPA cohort reads ok', !!espa, JSON.stringify(espaOutcome && { status: espaOutcome.status, code: espaOutcome.error_code }));
    if (espa) {
        const k = espa.kpis;
        record('ESPA total keeps all 10 patients (latest record per CIP)', k.totalPatients === 10, `total=${k.totalPatients}`);
        record('BASFI valid n counts only valid 0-10 values in EspA (4 of 10)',
            k.metricCounts.BASFI === 4, `count=${k.metricCounts.BASFI}`);
        record('BASFI mean uses valid n: (0 + 8.4 + 5.6 + 10) / 4 = 6',
            near(k.metrics.BASFI, 6), `mean=${k.metrics.BASFI}`);
        record('BASFI is not inserted into activity scales/denominators',
            Array.isArray(k.scales) && k.scales.every(s => s.activityLabel !== 'BASFI') &&
            k.activityLabel !== 'BASFI', `scales=${JSON.stringify((k.scales || []).map(s => s.activityLabel))} primary=${k.activityLabel}`);
        record('activity KPI stays on its own latest BASDAI readings (3 of 10, mean 4)',
            k.activityCount === 3 && near(k.avgActivity, 4),
            `activityCount=${k.activityCount} avg=${k.avgActivity}`);
    }

    const allOutcome = await port.readPopulation({});
    const all = allOutcome && allOutcome.status === 'ok' ? allOutcome.payload : null;
    record('mixed cohort keeps BASFI restricted to the EspA rows',
        !!all && all.kpis.metricCounts.BASFI === 4 && near(all.kpis.metrics.BASFI, 6),
        all ? `count=${all.kpis.metricCounts.BASFI} mean=${all.kpis.metrics.BASFI}` : 'no payload');

    const arOutcome = await port.readPopulation({ pathology: 'AR' });
    const ar = arOutcome && arOutcome.status === 'ok' ? arOutcome.payload : null;
    record('AR cohort never computes BASFI even if a BASFI cell exists',
        !!ar && ar.kpis.metricCounts.BASFI === 0 && ar.kpis.metrics.BASFI === null,
        ar ? `count=${ar.kpis.metricCounts.BASFI} mean=${ar.kpis.metrics.BASFI}` : 'no payload');

    // Zero-only EspA scenario: zero is valid, absent is not zero.
    const zeroSandbox = (await createSandbox()).sandbox;
    const zeroCorpus = {
        ESPA: [
            { ID_Paciente: 'SYN-ESPA-Z0', Nombre_Paciente: 'Cero', Sexo: 'M', Fecha_Visita: '2026-02-01', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: 0 },
            { ID_Paciente: 'SYN-ESPA-Z1', Nombre_Paciente: 'Ausente', Sexo: 'F', Fecha_Visita: '2026-02-01', Tipo_Visita: 'Primera', Diagnostico_Primario: 'EspA', BASFI_Result: '' },
        ],
        APS: baseSheetRows(), AR: baseSheetRows(), LES: baseSheetRows(), SJOGREN: baseSheetRows(),
    };
    await loadCorpus(zeroSandbox, zeroCorpus, 'reuma_basfi_zero.xlsx');
    const zeroOutcome = zeroSandbox.HubTools.data.getPoblationalData({ pathology: 'ESPA' });
    record('zero-only EspA cohort yields mean 0.0 with valid n = 1 (absent excluded)',
        zeroOutcome.kpis.metricCounts.BASFI === 1 && near(zeroOutcome.kpis.metrics.BASFI, 0),
        `count=${zeroOutcome.kpis.metricCounts.BASFI} mean=${zeroOutcome.kpis.metrics.BASFI}`);

    // UI through the real page script in the same synthetic sandbox.
    const dom = createDomStub();
    sandbox.document = dom.documentStub;
    sandbox.Option = class Option {
        constructor(text, value) { this.textContent = text; this.value = value; }
    };
    const charts = installChartStub(sandbox);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'scripts', 'script_estadisticas.js'), 'utf8'), sandbox, { filename: 'scripts/script_estadisticas.js' });
    vm.runInContext(
        `globalThis.__REU20 = { updateDashboard, chartInstances };`,
        sandbox, { filename: 'reuma-basfi-hooks' }
    );

    populateUiDefaults(dom, 'ESPA');
    await sandbox.__REU20.updateDashboard();
    const panel = dom.documentStub.getElementById('basfiPanel');
    const meanText = dom.documentStub.getElementById('basfiMean').textContent;
    const countText = dom.documentStub.getElementById('basfiValidCount').textContent;
    const coverageText = dom.documentStub.getElementById('basfiCoverage').textContent;
    const basfiChart = charts.get('basfiChart');
    record('UI with EspA filter shows numeric BASFI mean and valid count',
        panel.hidden === false && meanText === '6.0' && countText === '4 de 10 pacientes' && coverageText === '40.0%',
        `hidden=${panel.hidden} mean=${meanText} count=${countText} coverage=${coverageText}`);
    record('UI renders a descriptive BASFI chart on 0-10 without clinical cutoffs',
        !!basfiChart && basfiChart.config.type === 'bar' &&
        Array.isArray(basfiChart.config.data.datasets[0].data) &&
        JSON.stringify(basfiChart.config.data.datasets[0].data) === JSON.stringify([1, 0, 1, 0, 2]) &&
        basfiChart.config.data.labels[0] === '0–<2' && basfiChart.config.data.labels[4] === '8–10',
        basfiChart ? `data=${JSON.stringify(basfiChart.config.data.datasets[0].data)}` : 'no basfiChart');
    const labelsText = basfiChart ? JSON.stringify(basfiChart.config.data.labels) + JSON.stringify(basfiChart.config.data.datasets[0].label) : '';
    record('UI chart uses no activity categories or clinical cutoffs',
        !/Remisi|Baja Actividad|Actividad Moderada|Alta Actividad|Buena funcionalidad|Funcionalidad moderada|Funcionalidad limitada/i.test(labelsText),
        labelsText);

    // Non-EspA filter hides the panel and removes its chart.
    dom.documentStub.getElementById('filterPathology').value = 'AR';
    await sandbox.__REU20.updateDashboard();
    record('non-EspA filter hides the BASFI panel and clears its chart',
        panel.hidden === true && !charts.has('basfiChart'),
        `hidden=${panel.hidden} chart=${charts.has('basfiChart')}`);

    // Zero-only UI: numeric 0.0 is visible, not "Sin datos".
    const zeroDom = createDomStub();
    zeroSandbox.document = zeroDom.documentStub;
    zeroSandbox.Option = class Option {
        constructor(text, value) { this.textContent = text; this.value = value; }
    };
    const zeroCharts = installChartStub(zeroSandbox);
    zeroSandbox.ReumaPopulationReadPort = undefined;
    vm.runInContext(seamSource, zeroSandbox, { filename: 'scripts/reuma_population_read_port.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'scripts', 'script_estadisticas.js'), 'utf8'), zeroSandbox, { filename: 'scripts/script_estadisticas.js' });
    vm.runInContext(`globalThis.__REU20 = { updateDashboard };`, zeroSandbox, { filename: 'reuma-basfi-zero-hooks' });
    populateUiDefaults(zeroDom, 'ESPA');
    await zeroSandbox.__REU20.updateDashboard();
    const zeroMean = zeroDom.documentStub.getElementById('basfiMean').textContent;
    const zeroCount = zeroDom.documentStub.getElementById('basfiValidCount').textContent;
    const zeroChart = zeroCharts.get('basfiChart');
    record('UI shows 0.0 as a valid BASFI value and counts only the valid zero',
        zeroMean === '0.0' && zeroCount === '1 de 2 pacientes' && !!zeroChart &&
        JSON.stringify(zeroChart.config.data.datasets[0].data) === JSON.stringify([1, 0, 0, 0, 0]),
        `mean=${zeroMean} count=${zeroCount} chart=${zeroChart ? JSON.stringify(zeroChart.config.data.datasets[0].data) : 'none'}`);
}

(async () => {
    try {
        await checkDataLayer();
    } catch (error) {
        record('unexpected checker error', false, (error && error.stack) || String(error));
    }
    const failed = RESULTS.filter(r => !r.pass);
    if (failed.length) {
        console.log('FAILED CASES:');
        for (const item of failed) console.log(`  - ${item.name}`);
    }
    console.log(`\nREUMA-ESTADISTICAS-BASFI: ${failed.length === 0 ? 'PASS' : 'FAIL'} ${RESULTS.length - failed.length}/${RESULTS.length} cases`);
    process.exit(failed.length === 0 ? 0 : 1);
})();
