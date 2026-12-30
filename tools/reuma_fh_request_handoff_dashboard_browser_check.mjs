#!/usr/bin/env node
'use strict';
// REU-17 · Conservar las pruebas de carga, histórico, tratamiento, CSV y seguimiento del panel sin emitir solicitudes.

import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));

const results = [];
function record(name, pass, detail) {
    results.push(pass);
    console.log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : ` -> ${detail}`}`);
}

function loadPlaywrightFromNpx() {
    const tried = [];
    const tryNodeModules = (nodeModules) => {
        const pkg = path.join(nodeModules, 'playwright', 'package.json');
        tried.push(pkg);
        if (fs.existsSync(pkg)) {
            return createRequire(path.join(nodeModules, '__reuma_fh_dashboard_loader.cjs'))('playwright');
        }
        return null;
    };
    for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
        if (!binDirectory) continue;
        const prefix = path.resolve(binDirectory, '..');
        for (const nodeModules of [prefix, path.join(prefix, 'lib', 'node_modules')]) {
            const loaded = tryNodeModules(nodeModules);
            if (loaded) return loaded;
        }
    }
    const npxCache = path.join(process.env.HOME || '', '.npm', '_npx');
    if (fs.existsSync(npxCache)) {
        for (const entry of fs.readdirSync(npxCache).sort().reverse()) {
            const loaded = tryNodeModules(path.join(npxCache, entry, 'node_modules'));
            if (loaded) return loaded;
        }
    }
    const loaded = tryNodeModules(path.join(ROOT, 'node_modules'));
    if (loaded) return loaded;
    throw new Error('Playwright not found. Tried: ' + tried.join(', '));
}

let chromium;
try {
    ({ chromium } = loadPlaywrightFromNpx());
} catch (err) {
    console.error('ENVIRONMENT FAILURE: ' + err.message);
    console.log('RESULTADO: 0 OK / 1 FALLIDO');
    process.exit(1);
}

function chromiumExecutable() {
    if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
    const bundled = chromium.executablePath();
    if (fs.existsSync(bundled)) return bundled;
    const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
    if (!fs.existsSync(cache)) return bundled;
    const candidates = fs.readdirSync(cache)
        .filter((entry) => entry.startsWith('chromium_headless_shell-'))
        .sort().reverse()
        .map((entry) => path.join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
    return candidates.find(fs.existsSync) || bundled;
}

const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
    ['.svg', 'image/svg+xml'],
    ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
]);

const SYN_TREATMENT = 'Adalimumab (solicitado pendiente FH) 40 mg';
const SYN_PLAN_DRUG = 'Biologico sintetico X';
// Train 25 corrector F1 witness drug: synthetic, distinct from SYN_PLAN_DRUG,
// free of the forbidden claim tokens.
const SYN_PLAN_SAME = 'Biologico sintetico Y';
// Train 27 witness drug: accredited actual with an explicit start date,
// synthetic and free of the forbidden claim tokens.
const SYN_DATED_ACTUAL = 'Tratamiento sintetico acreditado Z';
// Train 27 date-provenance witness drug: accredited physical actual whose
// start date exists ONLY as the camelCase `fechaInicioTratamiento` alias key
// (unproven provenance; no physical Fecha_Inicio_Tratamiento value).
// Synthetic and free of the forbidden claim tokens.
const SYN_ALIAS_DATED_ACTUAL = 'Farmaco sintetico alias V';
const SYN_DIAG_SEC = 'Lumbalgia inflamatoria sintetica';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-fh-dashboard-'));
const workbookPath = path.join(tempDir, 'reuma_fh_dashboard_synthetic.xlsx');
{
    // Synthetic clinical DB. Block states live in the rows themselves (data
    // preparation, not DOM fabrication); the other column must be ABSENT
    // (not empty-token) for the exactly-one-absent journey. Every row carries
    // the unrelated explicit clinical content the dashboard route can carry:
    // Diagnostico_Secundario, PCR, EVA_Global, comorbilidades and an explicit
    // requested (not validated) Tratamiento_Actual line.
    const commonRow = {
        Nombre_Paciente: 'Sintetico Dash',
        Fecha_Visita: '2026-02-01',
        Tipo_Visita: 'Seguimiento',
        Diagnostico_Principal: 'espa',
        Diagnostico_Secundario: SYN_DIAG_SEC,
        PCR: '8',
        PCR_Unidad: 'mg/dL',
        Inicio_Sintomas: '2020-01-15',
        EVA_Global: '6',
        comorbilidades: 'hta',
        Tratamiento_Actual: SYN_TREATMENT
    };
    const rowD1 = {
        ...commonRow,
        ID_Paciente: 'SYN-DASH-D1',
        HLA_B27: 'POSITIVO',
        Estado_Prebiologico_Analitica: 'OK',
        Estado_Prebiologico_Medicina_Preventiva: 'SOLICITADA_PENDIENTE'
    };
    const rowD2 = { ...commonRow, ID_Paciente: 'SYN-DASH-D2', Estado_Prebiologico_Analitica: 'OK' };
    const rowD3 = { ...commonRow, ID_Paciente: 'SYN-DASH-D3', PCR_Unidad: '', Inicio_Sintomas: '' };
    const rowD4 = { ...commonRow, ID_Paciente: 'SYN-DASH-D4', FR: 2 };
    // D5 uses the supported Biologico TEXT fallback, not a JSON array cell.
    // Two physical rows carry the same plan and explicit chart measurements.
    const rowD5Baseline = {
        ...commonRow, ID_Paciente: 'SYN-DASH-D5', Fecha_Visita: '2026-01-10',
        Biologico: 'Biologico sintetico X', BASDAI: 3.5, ASDAS_CRP_Result: 2.4
    };
    const rowD5FollowUp = { ...rowD5Baseline, Fecha_Visita: '2026-03-10', BASDAI: 3 };
    // Train 25 corrector witnesses (F1). SYN_PLAN_SAME is a synthetic plan
    // drug free of the forbidden claim tokens.
    // D6 (plan-only): ONLY the physical Biologico plan column; the explicit
    // Tratamiento_Actual column is ABSENT — the panel must NOT present the
    // plan as active treatment and must keep the honest placeholder.
    const rowF1PlanOnly = {
        Nombre_Paciente: 'Sintetico Dash',
        Fecha_Visita: '2026-02-01',
        Tipo_Visita: 'Seguimiento',
        Diagnostico_Principal: 'espa',
        Diagnostico_Secundario: SYN_DIAG_SEC,
        PCR: '8',
        EVA_Global: '6',
        comorbilidades: 'hta',
        ID_Paciente: 'SYN-DASH-D6',
        Biologico: SYN_PLAN_SAME
    };
    // D7 (two explicit physical sources with the SAME text): the explicit
    // Tratamiento_Actual column and the Biologico plan column carry the same
    // string; both facts must survive under their own differentiated
    // provenance (same name != same clinical fact, no text-based dedupe).
    const rowF1SameText = {
        ...commonRow,
        ID_Paciente: 'SYN-DASH-D7',
        Tratamiento_Actual: SYN_PLAN_SAME,
        Biologico: SYN_PLAN_SAME
    };
    // Train 27 witnesses (dashboard treatment truth). Synthetic rows, data
    // preparation like every other journey (no DOM fabrication).
    // D8 (accredited actual + explicit start): the physical
    // Tratamiento_Actual column AND an explicit Fecha_Inicio_Tratamiento
    // column are both present on the single row.
    const rowDatedActual = {
        ...commonRow,
        ID_Paciente: 'SYN-DASH-D8',
        Tratamiento_Actual: SYN_DATED_ACTUAL,
        Fecha_Inicio_Tratamiento: '2026-01-15'
    };
    // D9 (literal 'No'): physical Tratamiento_Actual is literally 'No'
    // with a plan column present; 'No' is the recorded value (not
    // absence) and the plan must never be substituted for it. The negated
    // actual keeps 'No' but never reads as active (card without
    // date/duration, KPI status 'Sin tratamiento activo').
    const rowLiteralNo = {
        ...commonRow,
        ID_Paciente: 'SYN-DASH-D9',
        Tratamiento_Actual: 'No',
        Biologico: SYN_PLAN_SAME
    };
    // D11 (contradictory date on a negated actual): physical
    // Tratamiento_Actual is literally 'No' AND a physical
    // Fecha_Inicio_Tratamiento value is present on the same row. The
    // negated actual is authoritative: the contradictory date must never
    // accredit a start date, a duration nor a 'Desde ...' status.
    const rowNegatedWithDate = {
        ...commonRow,
        ID_Paciente: 'SYN-DASH-D11',
        Tratamiento_Actual: 'No',
        Fecha_Inicio_Tratamiento: '2026-03-05'
    };
    // D10 (date provenance): the physical Tratamiento_Actual column is
    // present, but the start date exists ONLY as the camelCase
    // `fechaInicioTratamiento` alias key — there is NO physical
    // Fecha_Inicio_Tratamiento value on the row. The alias must not
    // accredit a start date.
    const rowAliasOnlyDate = {
        ...commonRow,
        ID_Paciente: 'SYN-DASH-D10',
        Tratamiento_Actual: SYN_ALIAS_DATED_ACTUAL,
        fechaInicioTratamiento: '2026-02-20'
    };
    // #763 / D3 multivisita truth (QA #693): TWO temporal physical visits
    // for one patient. `findPatientById` returns the FIRST Excel row as
    // base, so pre-D3 the older row's treatment/date prefilled Seguimiento
    // while the dashboard card showed the latest visit — the known
    // consumer-crossing defect. Both rows carry their own explicit
    // Fecha_Inicio_Tratamiento, so the Seguimiento date assertion pins the
    // same-row provenance too.
    const D12_ID = 'SYN-DASH-D12';
    const rowD12Older = {
        ...commonRow,
        ID_Paciente: D12_ID,
        Fecha_Visita: '2026-01-10',
        Tratamiento_Actual: 'PREV-A',
        Fecha_Inicio_Tratamiento: '2026-01-05'
    };
    const rowD12Latest = {
        ...rowD12Older,
        Fecha_Visita: '2026-03-10',
        Tratamiento_Actual: 'ACT-B',
        Fecha_Inicio_Tratamiento: '2026-03-05'
    };
    // D1-C (#764): TWO plan-only visits (Plan sintetico C1 → C2) with NO
    // physical Tratamiento_Actual column — no inferred therapeutic history
    // and no plan-derived chart marker. Built from scratch (like rowF1PlanOnly)
    // so the physical column is truly ABSENT, not an empty token. BASDAI
    // values keep the real chart rendered so the annotation read is over the
    // actual Chart.js instance.
    const rowD13Older = {
        Nombre_Paciente: 'Sintetico Dash',
        Fecha_Visita: '2026-01-15',
        Tipo_Visita: 'Seguimiento',
        Diagnostico_Principal: 'espa',
        Diagnostico_Secundario: SYN_DIAG_SEC,
        PCR: '8',
        EVA_Global: '6',
        comorbilidades: 'hta',
        ID_Paciente: 'SYN-DASH-D13',
        Biologico: 'Plan sintetico C1',
        BASDAI: 3.5
    };
    const rowD13Latest = { ...rowD13Older, Fecha_Visita: '2026-03-15', Biologico: 'Plan sintetico C2', BASDAI: 3 };
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([
        rowD1, rowD2, rowD3, rowD4, rowD5Baseline, rowD5FollowUp, rowF1PlanOnly, rowF1SameText,
        rowDatedActual, rowLiteralNo, rowAliasOnlyDate, rowNegatedWithDate, rowD12Older, rowD12Latest,
        rowD13Older, rowD13Latest
    ]), 'ESPA');
    for (const sheetName of ['APS', 'AR', 'LES', 'SJOGREN']) {
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), sheetName);
    }
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([
        { Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' },
    ]), 'Profesionales');
    fs.writeFileSync(workbookPath, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
}

const server = createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const filePath = path.join(ROOT, urlPath);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': mime.get(path.extname(filePath)) || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;

async function assertPanelSinSolicitud(page, label) {
    record(label + ' · sin solicitud FH y con seguimiento disponible',
        await page.locator('#btnSolicitudFH').count() === 0 && await page.locator('#btnSeguimiento').isVisible());
}

async function openDashboardPage(browser, patientId, libro = null) {
    // Supported route: load the synthetic DB through the real session gate
    // (reuma_index.html) and then navigate THE SAME TAB to dashboard_paciente.html,
    // so the per-tab sessionStorage DB cache is available exactly as in the
    // real flow. A fresh context per journey isolates session/permission state
    // exactly like the established browser-check pattern (one context per
    // page).
    const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await context.newPage();
    if (libro) await page.clock.setFixedTime(new Date('2026-12-30T12:00:00Z'));
    const archivo = libro ? { name: 'R17.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: Buffer.from(libro) } : workbookPath;
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
    page.on('pageerror', (err) => pageErrors.push(String(err)));
    await page.goto(`${baseUrl}/reuma_index.html`, { waitUntil: 'load', timeout: 45000 });
    await page.waitForFunction(() => typeof window.HubTools !== 'undefined' && !!document.getElementById('gateExcelInput'), null, { timeout: 15000 });
    await page.setInputFiles('#gateExcelInput', archivo);
    try {
        await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    } catch (e) {
        // One supported retry: re-issue the upload in case the first input
        // event raced page readiness; then fail with observable gate state.
        await page.setInputFiles('#gateExcelInput', archivo);
        try {
            await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
        } catch (e2) {
            const gateState = await page.evaluate(() => ({
                gateClass: document.getElementById('sessionGate')?.className ?? null,
                stepClass: document.getElementById('gateStepSelect')?.className ?? null,
                hubTools: typeof window.HubTools !== 'undefined'
            }));
            throw new Error('gate sin avanzar tras reintento: ' + JSON.stringify(gateState));
        }
    }
    const professional = await page.evaluate(() => {
        const select = document.getElementById('gateProfessionalSelect');
        return select ? Array.from(select.options).map((option) => option.value).find(Boolean) || '' : '';
    });
    await page.selectOption('#gateProfessionalSelect', professional);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    if (!libro) await page.goto(`${baseUrl}/dashboard_paciente.html?id=${encodeURIComponent(patientId)}`, { waitUntil: 'domcontentloaded' });
    return { page, context, consoleErrors, pageErrors };
}


async function runJourney(browser, label, patientId) {
    console.log(`\n=== ${label} (dashboard_paciente.html?id=${patientId}) ===`);
    const { page, context, consoleErrors, pageErrors } = await openDashboardPage(browser, patientId);
    try {
        // Wait for the dashboard bundle to load through the read port (read
        // of observable state only; never evaluated/mutated to inject state).
        await page.waitForFunction(() => !!window.patientSummary && !!window.patientSummary.idPaciente, null, { timeout: 15000 });
        const summaryId = await page.evaluate(() => window.patientSummary && window.patientSummary.idPaciente);
        record(`${label}: bundle del dashboard cargado por ruta soportada (?id=)`, summaryId === patientId, JSON.stringify(summaryId));

        if (patientId === 'SYN-DASH-D4') {
            const dashboard = await page.evaluate(() => {
                const visible = (selector) => {
                    const el = document.querySelector(selector);
                    return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
                };
                const biomarker = document.getElementById('biomarkerFr');
                return {
                    dashboardVisible: visible('#dashboardContent'),
                    biomarker: biomarker?.textContent.trim() ?? null,
                    biomarkerClass: biomarker?.className ?? '',
                    regionsVisible: [
                        '#patientKpis', '.dashboard-card--clinical', '.dashboard-card--biomarkers',
                        '.dashboard-card--summary', '.dashboard-card--treatment',
                        '.dashboard-card--history', '.dashboard-card--events',
                        '.dashboard-card--chart', '#visitsTable'
                    ].every(visible),
                    chartRegionVisible: visible('.dashboard-card--chart'),
                    nextActionsPresent: ['#btnSeguimiento', '#exportVisitsBtn'].every(visible)
                };
            });
            record(`${label}: pantalla principal completa visible`, dashboard.dashboardVisible && dashboard.regionsVisible, JSON.stringify(dashboard));
            record(`${label}: FR numérico explícito 2 como texto neutral/unknown, sin veredicto clínico`,
                dashboard.biomarker === '2 (desde 01/02/2026)' && dashboard.biomarkerClass.split(/\s+/).includes('unknown') &&
                !dashboard.biomarkerClass.split(/\s+/).some((name) => ['positive', 'negative'].includes(name)),
                JSON.stringify(dashboard));
            record(`${label}: región de gráficas y acciones siguientes disponibles`, dashboard.chartRegionVisible && dashboard.nextActionsPresent, JSON.stringify(dashboard));

            const formattedValues = await page.evaluate(() => ({
                zero: window.formatBiomarker(0),
                nullValue: window.formatBiomarker(null),
                undefinedValue: window.formatBiomarker(undefined),
                empty: window.formatBiomarker(''),
                positive: window.formatBiomarker('Positivo'),
                negative: window.formatBiomarker('Negativo')
            }));
            record(`${label}: negativos de formato (0 literal; ausencia; Positivo/Negativo)`,
                formattedValues.zero === '0' && formattedValues.nullValue === 'No analizado' &&
                formattedValues.undefinedValue === 'No analizado' && formattedValues.empty === 'No analizado' &&
                formattedValues.positive === 'Positivo' && formattedValues.negative === 'Negativo',
                JSON.stringify(formattedValues));
            const absentTokens = await page.evaluate(() => ({
                nan: window.formatBiomarker(NaN),
                falseValue: window.formatBiomarker(false)
            }));
            record(`${label}: negativos NaN y false permanecen No analizado, sin valor literal ni veredicto`,
                absentTokens.nan === 'No analizado' && absentTokens.falseValue === 'No analizado',
                JSON.stringify(absentTokens));
        } else {
            const absentBiomarker = await page.evaluate(() => {
                const el = document.getElementById('biomarkerFr');
                return { text: el?.textContent.trim() ?? null, className: el?.className ?? '' };
            });
            record(`${label}: FR ausente permanece No analizado`,
                absentBiomarker.text === 'No analizado' && absentBiomarker.className.split(/\s+/).includes('unknown'),
                JSON.stringify(absentBiomarker));
        }

        // #1160: PCR con su unidad (sin ella no se clasifica), años desde el inicio
        // de síntomas y biomarcador con la fecha desde la que consta.
        const ficha = await page.evaluate(() => Object.fromEntries(
            ['kpiPCRValue', 'kpiPCRLabel', 'kpiPCRStatus', 'patientDiseaseYears', 'biomarkerHlaB27'].map((id) => [id, document.getElementById(id).textContent.trim()])));
        const sinUnidad = patientId === 'SYN-DASH-D3';
        record(`${label}: PCR ${sinUnidad ? 'sin unidad: valor tal cual y sin clasificar' : '8 mg/dL = 80 mg/L, alta'}`,
            [ficha.kpiPCRValue, ficha.kpiPCRLabel, ficha.kpiPCRStatus].join('|') === (sinUnidad ? '8|PCR|Unidad no consta' : '80.0|PCR (mg/L)|Alto'), JSON.stringify(ficha));
        record(`${label}: años de enfermedad desde el inicio de síntomas; sin fecha, No consta`,
            sinUnidad ? ficha.patientDiseaseYears === 'No consta' : /^([6-9]|\d\d) años$/.test(ficha.patientDiseaseYears), JSON.stringify(ficha));
        if (patientId === 'SYN-DASH-D1') record(`${label}: HLA-B27 con la fecha desde la que consta`, ficha.biomarkerHlaB27 === 'Positivo (desde 01/02/2026)', JSON.stringify(ficha));

        await assertPanelSinSolicitud(page, label);

        if (patientId === 'SYN-DASH-D4') {

            const [download] = await Promise.all([
                page.waitForEvent('download', { timeout: 10000 }),
                page.click('#exportVisitsBtn')
            ]);
            record(`${label}: Exportar visitas real descarga el historial de ${patientId}`,
                download.suggestedFilename() === `historial_visitas_${patientId}.csv` &&
                await download.failure() === null,
                download.suggestedFilename());

            await page.click('#btnSeguimiento');
            await page.waitForURL(`**/seguimiento.html`, { timeout: 15000 });
            await page.waitForFunction(() => !!document.getElementById('nombrePaciente')?.value, null, { timeout: 15000 });
            const continuation = await page.evaluate(() => {
                const value = (id) => document.getElementById(id)?.value ?? null;
                return {
                    cip: value('idPaciente'),
                    name: value('nombrePaciente'),
                    diagnosis: value('diagnosticoPrimario'),
                    treatment: value('tratamientoActual'),
                    patientVisible: document.querySelector('.patient-info-section')?.getClientRects().length > 0
                };
            });
            record(`${label}: Panel → Seguimiento real conserva ${patientId}, nombre y diagnóstico sin campo global`,
                continuation.cip === patientId && continuation.name === 'Sintetico Dash' &&
                continuation.diagnosis === 'espa' && continuation.treatment === null &&
                continuation.patientVisible,
                JSON.stringify(continuation));
        }

        record(`${label}: console.error === 0`, consoleErrors.length === 0, JSON.stringify(consoleErrors));
        record(`${label}: pageerror === 0`, pageErrors.length === 0, JSON.stringify(pageErrors));
    } finally {
        await page.close();
        await context.close();
    }
}

async function runBaselinePlanJourney(browser) {
    const label = 'D5 dashboard baseline Seguimiento con plan biológico';
    const patientId = 'SYN-DASH-D5';
    console.log(`\n=== ${label} (dashboard_paciente.html?id=${patientId}) ===`);
    const { page, context, consoleErrors, pageErrors } = await openDashboardPage(browser, patientId);
    try {
        await page.waitForFunction(() => !!window.activityChartInstance && !!window.patientSummary?.idPaciente,
            null, { timeout: 15000 });
        const dashboard = await page.evaluate(() => {
            const visible = (selector) => {
                const el = document.querySelector(selector);
                return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
            };
            return {
                cip: window.patientSummary.idPaciente,
                visits: window.patientHistory.allVisits.map((visit) => ({
                    type: visit.Tipo_Visita, plan: visit.Biologico,
                    treatment: visit.Tratamiento_Actual
                })),
                historyRows: document.querySelectorAll('#visitsTable tbody tr').length,
                regionsVisible: [
                    '#patientKpis', '.dashboard-card--clinical', '.dashboard-card--biomarkers',
                    '.dashboard-card--summary', '.dashboard-card--treatment',
                    '.dashboard-card--history', '.dashboard-card--events', '.dashboard-card--chart'
                ].every(visible),
                treatmentText: document.querySelector('.dashboard-card--treatment')?.textContent ?? ''
            };
        });
        record(`${label}: dos Seguimientos físicos del mismo CIP conservan plan textual y tratamiento explícito`,
            dashboard.cip === patientId && dashboard.visits.length === 2 && dashboard.visits.every((visit) =>
                visit.type === 'Seguimiento' && visit.plan === 'Biologico sintetico X' && visit.treatment === SYN_TREATMENT),
            JSON.stringify(dashboard));
        record(`${label}: paciente, resumen, tratamiento, historial, biomarcadores y eventos siguen visibles`,
            dashboard.regionsVisible && dashboard.historyRows === 2 && dashboard.treatmentText.includes(SYN_TREATMENT),
            JSON.stringify(dashboard));

        // Read rendered content, not just card visibility. D5 carries PCR=8;
        // HLA-B27/FR/aPCC are absent and must not acquire fabricated results.
        const clinicalContent = await page.evaluate(() => {
            const read = (id) => {
                const el = document.getElementById(id);
                return {
                    text: el?.innerText.trim() ?? null,
                    visible: !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
                };
            };
            return {
                diagnosis: read('patientGeneralDiagnosis'),
                headerDiagnosis: read('patientDiagnosis'),
                pcr: read('kpiPCRValue'),
                biomarkers: ['biomarkerHlaB27', 'biomarkerFr', 'biomarkerApcc'].map(read),
                events: read('keyEventsTimeline'),
                eventRows: document.querySelectorAll('#keyEventsTimeline .timeline-item').length
            };
        });
        record(`${label}: diagnóstico explícito espa se muestra como Espondiloartritis Axial en ficha y cabecera`,
            [clinicalContent.diagnosis, clinicalContent.headerDiagnosis].every((value) =>
                value.visible && value.text === 'Espondiloartritis Axial'), JSON.stringify(clinicalContent));
        record(`${label}: PCR 8 mg/dL se muestra como 80.0 mg/L en el Dashboard`,
            clinicalContent.pcr.visible && clinicalContent.pcr.text === '80.0', JSON.stringify(clinicalContent.pcr));
        record(`${label}: HLA-B27, FR y aPCC ausentes muestran No analizado, sin resultado fabricado`,
            clinicalContent.biomarkers.every((value) => value.visible && value.text === 'No analizado'),
            JSON.stringify(clinicalContent.biomarkers));
        record(`${label}: eventos clínicos muestran estado vacío honesto, sin filas fabricadas`,
            clinicalContent.events.visible &&
            clinicalContent.events.text === 'No hay eventos terapéuticos registrados para este paciente.' &&
            clinicalContent.eventRows === 0, JSON.stringify({ events: clinicalContent.events, rows: clinicalContent.eventRows }));

        // READ only the real Chart.js instance bound to the visible canvas.
        const readChart = () => page.evaluate(() => {
            const chart = window.activityChartInstance;
            const canvas = document.getElementById('activityChart');
            return {
                boundToCanvas: chart.canvas === canvas && canvas.getClientRects().length > 0 && !canvas.classList.contains('hidden'),
                labels: [...chart.data.labels],
                datasets: chart.data.datasets.map((dataset) => ({ label: dataset.label, data: [...dataset.data] })),
                annotations: Object.keys(chart.options.plugins.annotation.annotations),
                asdasLines: Object.entries(chart.options.plugins.annotation.annotations)
                    .filter(([name]) => name.startsWith('asdas-'))
                    .map(([, line]) => [line.yMin, line.yMax]).sort((a, b) => a[0] - b[0]),
                eventTypes: (window.currentEvents || []).map((event) => event.type)
            };
        });
        const initial = await readChart();
        record(`${label}: canvas real contiene dos puntos BASDAI y las dos fechas fuente`,
            initial.boundToCanvas && JSON.stringify(initial.labels) === '["2026-01-10","2026-03-10"]' &&
            initial.datasets.length === 1 && initial.datasets[0].label === 'BASDAI' &&
            JSON.stringify(initial.datasets[0].data) === '[3.5,3]', JSON.stringify(initial));
        record(`${label}: consumidor real del gráfico no contiene biologic_start ni su marcador`,
            !initial.eventTypes.includes('biologic_start') && !initial.annotations.some((key) => key.includes('biologic_start')),
            JSON.stringify(initial));
        record(`${label}: BASDAI conserva la curva sin categorías suspendidas`,
            !initial.annotations.some((key) => /^(basdai|haq)-/i.test(key)), JSON.stringify(initial.annotations));
        await page.selectOption('#selectActivityIndex', 'asdas');
        const axial = await readChart();
        record(label + ' ASDAS mantiene sus tres umbrales propios',
            axial.boundToCanvas && JSON.stringify(axial.asdasLines) === '[[1.3,1.3],[2.1,2.1],[3.5,3.5]]' &&
            !axial.annotations.some(k => k.startsWith('basdai-')), JSON.stringify(axial));

        await page.selectOption('#selectActivityIndex', 'pcr');
        const pcr = await readChart();
        record(`${label}: selector real cambia a PCR sin perder fechas ni puntos`,
            pcr.boundToCanvas && pcr.datasets[0].label === 'PCR (mg/L)' &&
            JSON.stringify(pcr.datasets[0].data) === '[80,80]' && JSON.stringify(pcr.labels) === JSON.stringify(initial.labels),
            JSON.stringify(pcr));
        await page.selectOption('#selectActivityIndex', 'basdai');
        await page.check('#compareActivityCheckbox');
        await page.selectOption('#compareActivityIndexSelect', 'pcr');
        const compared = await readChart();
        record(`${label}: comparación real BASDAI/PCR operable, sin marcador de inicio`,
            compared.boundToCanvas && compared.datasets.length === 2 &&
            JSON.stringify(compared.datasets[0].data) === '[3.5,3]' &&
            compared.datasets[1].label === 'PCR (mg/L)' && JSON.stringify(compared.datasets[1].data) === '[80,80]' &&
            !compared.annotations.some((key) => key.includes('biologic_start')), JSON.stringify(compared));
        await page.uncheck('#compareActivityCheckbox');
        const restored = await readChart();
        record(`${label}: volver a BASDAI preserva curva y anotaciones restantes sin duplicación`,
            restored.boundToCanvas && JSON.stringify(restored.datasets) === JSON.stringify(initial.datasets) &&
            JSON.stringify(restored.labels) === JSON.stringify(initial.labels) &&
            JSON.stringify(restored.annotations) === JSON.stringify(initial.annotations), JSON.stringify(restored));

        await assertPanelSinSolicitud(page, label);

        await page.click('#btnSeguimiento');
        await page.waitForURL(`**/seguimiento.html`, { timeout: 15000 });
        await page.waitForFunction(() => !!document.getElementById('nombrePaciente')?.value, null, { timeout: 15000 });
        const continuation = await page.evaluate(() => {
            const value = (id) => document.getElementById(id)?.value ?? null;
            const visible = (id) => document.getElementById(id)?.getClientRects().length > 0;
            return {
                cip: value('idPaciente'), name: value('nombrePaciente'),
                diagnosis: value('diagnosticoPrimario'), treatment: value('tratamientoActual'),
                contextVisible: ['idPaciente', 'nombrePaciente', 'diagnosticoPrimario', 'reuPrescripciones'].every(visible)
            };
        });
        record(`${label}: Dashboard → Seguimiento conserva CIP, diagnóstico y lista sin nuevo inicio`,
            continuation.cip === patientId && continuation.name === 'Sintetico Dash' &&
            continuation.diagnosis === 'espa' && continuation.treatment === null && continuation.contextVisible &&
            !restored.eventTypes.some((type) => ['treatment_start', 'treatment_change', 'biologic_start'].includes(type)),
            JSON.stringify(continuation));
        record(`${label}: console.error === 0`, consoleErrors.length === 0, JSON.stringify(consoleErrors));
        record(`${label}: pageerror === 0`, pageErrors.length === 0, JSON.stringify(pageErrors));
    } finally {
        await page.close();
        await context.close();
    }
}

function assertHistorico(label, shown, nombres) {
    const textos = nombres.map(n => n ? 'Tratamiento histórico: ' + n : 'No consta la medicación');
    record(label + ': literal del último acto sin inferir vigencia', shown.cardName === textos[0], JSON.stringify(shown));
    record(label + ': sin fecha ni duración global', shown.cardStart === null && shown.cardDuration === null);
    record(label + ': sin estado activo inferido', shown.kpiValue === '—' && shown.kpiStatus === textos[0]);
    record(label + ': cada acto conserva su texto', JSON.stringify(shown.tableCells) === JSON.stringify(textos), JSON.stringify(shown));
}

async function readTreatmentPresentation(page) {
    return page.evaluate(() => {
        const text = (selector) => document.querySelector(selector)?.textContent.trim() ?? null;
        const tableCells = [...document.querySelectorAll('#visitsTableBody tr td:last-child')]
            .map((cell) => cell.textContent.trim());
        return {
            cardName: text('#activeTreatmentName'),
            cardStart: text('#activeTreatmentStartDate'),
            cardDuration: text('#activeTreatmentDuration'),
            kpiValue: text('#kpiTratamientoValue'),
            kpiStatus: text('#kpiTratamientoStatus'),
            tableCells
        };
    });
}

// D6 y D7 · procedencia del plan y del tratamiento actual.
async function runProvenanceWitnessJourney(browser, mode) {
    const isPlanOnly = mode === 'plan-only';
    const label = isPlanOnly
        ? 'F1 dashboard sólo plan (Biologico sin Tratamiento_Actual)'
        : 'F1 dashboard dos fuentes físicas explícitas de MISMO texto';
    const patientId = isPlanOnly ? 'SYN-DASH-D6' : 'SYN-DASH-D7';
    console.log(`\n=== ${label} (dashboard_paciente.html?id=${patientId}) ===`);
    const { page, context, consoleErrors, pageErrors } = await openDashboardPage(browser, patientId);
    try {
        await page.waitForFunction(() => !!window.patientSummary && !!window.patientSummary.idPaciente,
            null, { timeout: 15000 });
        const summaryId = await page.evaluate(() => window.patientSummary && window.patientSummary.idPaciente);
        record(`${label}: bundle del dashboard cargado por ruta soportada (?id=)`, summaryId === patientId, JSON.stringify(summaryId));

        await assertPanelSinSolicitud(page, label);
        if (isPlanOnly) {
            // D6 (SYN-DASH-D6, plan-only): no representation may present
            // the plan as active treatment; no date, no duration, never
            // 'Activo' — neutral placeholders from the existing vocabulary.
            const shown = await readTreatmentPresentation(page);
            assertHistorico(label, shown, ['']);
            // D1-A (#764): plan-only generates NO therapeutic history entry.
            // No convertir un plan en una entrada de historial.
            const historyText = await page.evaluate(() => ({
                text: document.querySelector('.dashboard-card--history')?.textContent ?? '',
                items: document.querySelectorAll('.dashboard-card--history .treatment-item').length,
                extracted: (window.patientHistory?.treatmentHistory || []).map((t) => t.name)
            }));
            record(`${label}: D1-A el plan NO genera ninguna tarjeta/entrada de Historial`,
                historyText.items === 0 && historyText.extracted.length === 0 &&
                !historyText.text.includes(SYN_PLAN_SAME),
                JSON.stringify(historyText));
            record(`${label}: D1-A el Historial muestra el mensaje honesto sin historial`,
                historyText.text.includes('No hay historial de tratamientos previos.'), historyText.text.slice(0, 300));
            // The real CSV export shares the table projection (one
            // authority); its Tratamiento column must carry the neutral
            // placeholder, not the plan.
            const [download] = await Promise.all([
                page.waitForEvent('download', { timeout: 10000 }),
                page.click('#exportVisitsBtn')
            ]);
            record(`${label}: Exportar visitas real descarga el historial de ${patientId}`,
                download.suggestedFilename() === `historial_visitas_${patientId}.csv` &&
                await download.failure() === null,
                download.suggestedFilename());
            const csvPath = await download.path();
            const csv = fs.readFileSync(csvPath, 'utf8');
            const csvLines = csv.split('\n').filter((line) => line.trim() !== '');
            const treatmentIndex = csvLines[0].split(';').indexOf('Tratamiento');
            const csvTreatments = csvLines.slice(1).map((line) => (line.split(';')[treatmentIndex] || '').trim());
            record(`${label}: CSV "Tratamiento" lleva placeholder neutro, no el plan`,
                treatmentIndex !== -1 && csvTreatments.length === 1 && csvTreatments[0] === 'No consta la medicación' &&
                !csv.includes(SYN_PLAN_SAME),
                JSON.stringify(csvTreatments));
        } else {
            // D7 (same text, differentiated provenance): the explicit
            // physical value is shown even though it equals the plan text
            // (no text-equality dedupe), with no fabricated date/duration.
            const shown = await readTreatmentPresentation(page);
            assertHistorico(label, shown, [SYN_PLAN_SAME]);
            // D1 (#764): the physical row (no Fecha_Inicio_Tratamiento) yields
            // exactly one neutral 'Registrado' history entry with NO start
            // date — never the visit date, never the clock.
            const historyEntry = await page.evaluate(() => ({
                text: [...document.querySelectorAll('.dashboard-card--history .treatment-item')]
                    .map((item) => item.textContent.trim()),
                extracted: (window.patientHistory?.treatmentHistory || [])
            }));
            record(`${label}: D1 historia muestra el fármaco físico como entrada neutral 'Registrado'`,
                historyEntry.text.length === 1 && historyEntry.text[0].includes(SYN_PLAN_SAME) &&
                historyEntry.text[0].includes('Registrado') && !historyEntry.text[0].includes('Activo') &&
                historyEntry.extracted[0]?.status === 'registrado',
                JSON.stringify(historyEntry));
            record(`${label}: D1 historia sin fecha de inicio inventada (sin fecha de visita ni reloj)`,
                historyEntry.text.length === 1 && !/\d{2}\/\d{2}\/\d{4}/.test(historyEntry.text[0]) &&
                historyEntry.extracted[0]?.startDate === '',
                JSON.stringify(historyEntry));
            // D1 (#764, chart marker): SYN-DASH-D7 has a single visit, so the
            // real chart is never instantiated on this journey
            // (initActivityChart returns early with <2 data points) and the
            // D1-C live-instance read is not available here. Minimal
            // equivalent read: the exact production builder the Dashboard
            // chart pipeline calls (HubTools.events.buildTreatmentDrugAnnotations,
            // scripts/script_dashboard.js) is invoked over the real
            // treatmentHistory already read above, with labels covering the
            // visit dates AND today — a fabricated start (from the visit date
            // or the clock) would emit a namespaced 'treatment_' marker
            // ('Tx:/Bio:/Susp: …') and fail this assertion. The no-date
            // physical drug must produce NO marker. READ only; no DOM
            // mutation, no fixtures.
            const chartMarkerProbe = await page.evaluate(() => {
                const history = window.patientHistory || {};
                const visitDates = (history.allVisits || [])
                    .map((v) => v.Fecha_Visita || '')
                    .filter(Boolean);
                const labels = [...new Set([...visitDates, new Date().toISOString().slice(0, 10)])];
                const build = window.HubTools?.events?.buildTreatmentDrugAnnotations;
                const annotations = typeof build === 'function'
                    ? build(history.treatmentHistory || [], labels, { maxVisible: 8 })
                    : null;
                return {
                    labels,
                    historyNames: (history.treatmentHistory || []).map((t) => t.name),
                    markerKeys: annotations ? Object.keys(annotations) : null,
                    markerTexts: annotations ? Object.values(annotations).map((a) => a?.label?.content ?? '') : null
                };
            });
            record(`${label}: D1 el pipeline real de anotaciones del gráfico no genera marcador treatment_/Tx:/Bio:/Susp: para el físico sin Fecha_Inicio_Tratamiento (sin inicio inventado)`,
                Array.isArray(chartMarkerProbe.markerKeys) && chartMarkerProbe.markerKeys.length === 0 &&
                (chartMarkerProbe.markerTexts || []).every((t) => !/^(Tx:|Bio:|Susp:)/.test(t)) &&
                chartMarkerProbe.historyNames.includes(SYN_PLAN_SAME),
                JSON.stringify(chartMarkerProbe));
        }
        record(`${label}: console.error === 0`, consoleErrors.length === 0, JSON.stringify(consoleErrors));
        record(`${label}: pageerror === 0`, pageErrors.length === 0, JSON.stringify(pageErrors));
    } finally {
        await page.close();
        await context.close();
    }
}

// El texto histórico no acredita vigencia. Solo el historial conserva las fechas originales.
async function runAccreditedActualJourney(browser, patientId) {
    const isDated = patientId === 'SYN-DASH-D8';
    const isAliasDate = patientId === 'SYN-DASH-D10';
    const isContradictoryNo = patientId === 'SYN-DASH-D11';
    const label = isDated
        ? 'T27 dashboard actual acreditado con fecha explícita'
        : (isAliasDate
            ? 'T27 dashboard actual físico con sólo fecha alias camelCase'
            : (isContradictoryNo
                ? 'T27 dashboard actual literal «No» con fecha física contradictoria'
                : 'T27 dashboard actual literal «No» con plan presente'));
    console.log(`\n=== ${label} (dashboard_paciente.html?id=${patientId}) ===`);
    const { page, context, consoleErrors, pageErrors } = await openDashboardPage(browser, patientId);
    try {
        await page.waitForFunction(() => !!window.patientSummary && !!window.patientSummary.idPaciente,
            null, { timeout: 15000 });
        const summaryId = await page.evaluate(() => window.patientSummary && window.patientSummary.idPaciente);
        record(`${label}: bundle del dashboard cargado por ruta soportada (?id=)`, summaryId === patientId, JSON.stringify(summaryId));
        const shown = await readTreatmentPresentation(page);
        assertHistorico(label, shown, [isDated ? SYN_DATED_ACTUAL : isAliasDate ? SYN_ALIAS_DATED_ACTUAL : 'No']);
        if (!isDated && !isAliasDate) {
            if (isContradictoryNo) {
                // The physical Fecha_Inicio_Tratamiento on the negated row
                // is a contradictory witness. It must never surface as a
                // start date, duration or 'Desde ...' status, and the
                // rendered projection must not contain it at all.
                const contradictoryDate = await page.evaluate(() => window.formatDate('2026-03-05'));
                record(`${label}: la fecha física contradictoria no se proyecta (ni fecha, ni duración, ni 'Desde ...')`,
                    shown.cardStart === null && shown.cardDuration === null &&
                    !shown.kpiStatus.startsWith('Desde') && !JSON.stringify(shown).includes(contradictoryDate),
                    JSON.stringify({ shown, contradictoryDate }));
            }
            // D1-D (#764): the literal 'No' physical value is a negation,
            // not a drug — it must not become a Historial medication entry
            // nor generate any active state there.
            const historyNo = await page.evaluate(() => ({
                text: document.querySelector('.dashboard-card--history')?.textContent ?? '',
                items: document.querySelectorAll('.dashboard-card--history .treatment-item').length,
                extracted: (window.patientHistory?.treatmentHistory || []).map((t) => t.name)
            }));
            record(`${label}: D1-D el literal «No» no aparece como medicamento del Historial ni genera estado activo`,
                historyNo.items === 0 && historyNo.extracted.length === 0 &&
                historyNo.text.includes('No hay historial de tratamientos previos.'),
                JSON.stringify(historyNo));
        }
        record(`${label}: console.error === 0`, consoleErrors.length === 0, JSON.stringify(consoleErrors));
        record(`${label}: pageerror === 0`, pageErrors.length === 0, JSON.stringify(pageErrors));
    } finally {
        await page.close();
        await context.close();
    }
}
// Dos actos antiguos: conservar su orden y sus fechas en el historial.
async function runMultivisitaTruthJourney(browser) {
    const label = 'D3 dashboard/Seguimiento multivisita: la ÚLTIMA visita física es la fuente';
    const patientId = 'SYN-DASH-D12';
    console.log(`\n=== ${label} (dashboard_paciente.html?id=${patientId}) ===`);
    const { page, context, consoleErrors, pageErrors } = await openDashboardPage(browser, patientId);
    try {
        await page.waitForFunction(() => !!window.patientSummary && !!window.patientSummary.idPaciente, null, { timeout: 15000 });
        const summaryId = await page.evaluate(() => window.patientSummary && window.patientSummary.idPaciente);
        record(`${label}: bundle del dashboard cargado por ruta soportada (?id=)`, summaryId === patientId, JSON.stringify(summaryId));
        const shown = await readTreatmentPresentation(page);
        assertHistorico(label, shown, ['ACT-B', 'PREV-A']);

        // D1-B (#764): the Historial card carries exactly the two physical
        // treatments as neutral 'Registrado' entries with their own explicit
        // start dates — never the visit dates, never 'Activo', never an
        // inferred entry from any plan alias.
        const history = await page.evaluate(() => {
            const items = [...document.querySelectorAll('.dashboard-card--history .treatment-item')];
            return {
                text: items.map((item) => item.textContent.trim()),
                extracted: (window.patientHistory?.treatmentHistory || []).map((t) => ({
                    name: t.name, startDate: t.startDate, status: t.status
                })),
                prevStart: window.formatDate('2026-01-05'),
                actStart: window.formatDate('2026-03-05'),
                prevVisitDate: window.formatDate('2026-01-10'),
                actVisitDate: window.formatDate('2026-03-10')
            };
        });
        record(`${label}: D1-B Historial con exactamente las dos entradas físicas (ACT-B y PREV-A)`,
            history.text.length === 2 && history.text[0].includes('ACT-B') && history.text[1].includes('PREV-A') &&
            history.extracted.map((t) => t.name).sort().join(',') === 'ACT-B,PREV-A',
            JSON.stringify(history));
        record(`${label}: D1-B ambas entradas en estado neutral 'Registrado', ninguna etiquetada Activo/Suspendido`,
            history.text.every((text) => text.includes('Registrado') && !text.includes('Activo') && !text.includes('Suspendido')) &&
            history.extracted.every((t) => t.status === 'registrado'),
            JSON.stringify(history));
        record(`${label}: D1-B fechas de inicio físicas preservadas (2026-01-05 / 2026-03-05), nunca fecha de visita ni actual`,
            history.text[0].includes(history.actStart) && history.text[1].includes(history.prevStart) &&
            !history.text.join(' ').includes(history.actVisitDate) && !history.text.join(' ').includes(history.prevVisitDate) &&
            history.extracted.every((t) => ['2026-03-05', '2026-01-05'].includes(t.startDate)),
            JSON.stringify(history));

        await page.click('#btnSeguimiento');
        await page.waitForURL(`**/seguimiento.html`, { timeout: 15000 });
        await page.waitForFunction(() => !!document.getElementById('nombrePaciente')?.value, null, { timeout: 15000 });
        const continuation = await page.evaluate(() => {
            const value = (id) => document.getElementById(id)?.value ?? null;
            const datos = HubTools.form.recopilarDatosFormularioSeguimiento();
            return {
                cip: value('idPaciente'), name: value('nombrePaciente'),
                treatment: value('tratamientoActual'), date: value('fechaInicioTratamiento'),
                collectedTreatment: datos.tratamientoActual, collectedDate: datos.fechaInicioTratamiento,
            };
        });
        record(label + ': identidad y fecha histórica preservadas sin convertir el literal en prescripción',
            continuation.cip === patientId && continuation.name === 'Sintetico Dash' &&
            continuation.treatment === null && continuation.date === '2026-03-05' &&
            !continuation.collectedTreatment && continuation.collectedDate === '2026-03-05',
            JSON.stringify(continuation));
        record(`${label}: console.error === 0`, consoleErrors.length === 0, JSON.stringify(consoleErrors));
        record(`${label}: pageerror === 0`, pageErrors.length === 0, JSON.stringify(pageErrors));
    } finally {
        await page.close();
        await context.close();
    }
}

/**
 * D1-C (#764) plan-change journey (browser, real supported route only).
 * SYN-DASH-D13 carries TWO plan-only visits (Plan sintetico C1 → C2) with
 * NO physical Tratamiento_Actual column: no inferred therapeutic history
 * may be generated, and the real rendered chart (its BASDAI values keep it
 * alive) must carry no treatmentHistory-derived drug marker (Tx:/Bio:/Susp:)
 * for the plans. Annotation keys are namespaced: the treatmentHistory
 * builder emits 'treatment_…' while the independent events pipeline emits
 * 'event_…' (untouched by D1). READ only; no DOM mutation, no fixtures.
 */
async function runPlanChangeHistoryJourney(browser) {
    const label = 'D1-C dashboard dos planes sin Tratamiento_Actual: sin historial inferido';
    const patientId = 'SYN-DASH-D13';
    console.log(`\n=== ${label} (dashboard_paciente.html?id=${patientId}) ===`);
    const { page, context, consoleErrors, pageErrors } = await openDashboardPage(browser, patientId);
    try {
        await page.waitForFunction(() => !!window.activityChartInstance && !!window.patientSummary?.idPaciente,
            null, { timeout: 15000 });
        const summaryId = await page.evaluate(() => window.patientSummary && window.patientSummary.idPaciente);
        record(`${label}: bundle del dashboard cargado por ruta soportada (?id=)`, summaryId === patientId, JSON.stringify(summaryId));
        const shown = await page.evaluate(() => ({
            text: document.querySelector('.dashboard-card--history')?.textContent ?? '',
            items: document.querySelectorAll('.dashboard-card--history .treatment-item').length,
            extracted: (window.patientHistory?.treatmentHistory || []).map((t) => t.name),
            chartReady: !!window.activityChartInstance,
            annotationKeys: Object.keys(window.activityChartInstance?.options?.plugins?.annotation?.annotations || {})
        }));
        record(`${label}: D1-C ningún historial terapéutico inferido de los dos planes`,
            shown.items === 0 && shown.extracted.length === 0 &&
            shown.text.includes('No hay historial de tratamientos previos.') &&
            !shown.text.includes('Plan sintetico C1') && !shown.text.includes('Plan sintetico C2'),
            JSON.stringify(shown));
        record(`${label}: D1-C el gráfico real no genera marcador treatment_/Tx:/Bio:/Susp: derivado de los planes`,
            shown.chartReady && shown.annotationKeys.every((key) => !key.startsWith('treatment_')),
            JSON.stringify(shown));
        record(`${label}: console.error === 0`, consoleErrors.length === 0, JSON.stringify(consoleErrors));
        record(`${label}: pageerror === 0`, pageErrors.length === 0, JSON.stringify(pageErrors));
    } finally {
        await page.close();
        await context.close();
    }
}

function libroR17(origen) {
    const libro = XLSX.read(fs.readFileSync(origen));
    function completar(hoja, fila, datos) {
        const sheet = libro.Sheets[hoja];
        const keys = XLSX.utils.sheet_to_json(sheet, {header: 1})[0];
        for (const [clave, valor] of Object.entries(datos)) {
            const c = keys.indexOf(clave);
            if (c < 0) throw Error(clave);
            XLSX.utils.sheet_add_aoa(sheet, [[valor]], {origin: {r: fila, c}});
        }
    }
    // Tres historias sintéticas. La entrada de APs no tiene fecha de inicio.
    completar('AR', 1, {Med_1_Fecha_Efectiva:'2026-10-10', Med_3_Duracion_Cantidad:'45', Med_3_Fin_Previsto:'2027-01-14'});
    completar('APS', 3, {
        Medicacion_Lineas:'2', Med_1_Decision:'Discontinuar', Med_1_Adherencia:'', Med_1_Motivo:'Otro',
        Med_2_Familia:'FAMEs', Med_2_Decision:'Prescribir', Med_2_Episodio_ID:'APS-04',
        Med_2_Prescrito_Farmaco:'Delta demo', Med_2_Prescrito_Via:'Oral', Med_2_Prescrito_Dosis:'8 mg',
        Med_2_Prescrito_Pauta:'SEMANAL', Med_2_Duracion_Unidad:'INDETERMINADA'
    });
    return XLSX.write(libro, {bookType:'xlsx', type:'buffer'});
}

async function comprobarR17(browser) {
    const libro = libroR17(path.join(ROOT, 'data/ReumaNEXus_R17_DEMO.xlsx'));
    for (const id of ['R17001', 'R17002', 'R17003']) {
        const {page, context, consoleErrors, pageErrors} = await openDashboardPage(browser, id, libro);
        try {
            page.setDefaultTimeout(9000);
            await page.fill('#patientId', id);
            await page.click('.nx-sugerencias__opcion[data-id="' + id + '"]:visible');
            // REU-19AC: compare all rendered attributes of each clinical row,
            // not the old long pill. Status and color are distinct from the regimen.
            const leerFilas = locator => locator.evaluateAll(rows => rows.map(row => {
                const text = sel => row.querySelector(sel)?.textContent.trim() || '';
                return { nombre: text('.reu-med-nombre'), estado: text('.nx-etiqueta'),
                    detalle: text('.reu-med-detalle'), meta: text('.reu-med-meta'),
                    tono: row.querySelector('.nx-etiqueta--ok') ? 'ok' :
                        row.querySelector('.nx-etiqueta--aviso') ? 'aviso' : '' };
            }));
            const rapida = page.locator('#quickViewMedicacion .reu-med-fila');
            await rapida.first().waitFor();
            const lineas = await leerFilas(rapida);
            await page.click('#btnVerDashboardCompleto');
            const panel = page.locator('#activeTreatmentName .reu-med-fila');
            await panel.first().waitFor();
            const vista = await leerFilas(panel);
            const coincide = otra => JSON.stringify(otra) === JSON.stringify(lineas);
            record(id + ' · panel y vista rápida concuerdan', coincide(vista), JSON.stringify({vista,lineas}));
            record(id + ' · estado y color de cada línea', vista.every(r => r.estado === 'Vigente' ? r.tono === 'ok' : r.tono === 'aviso'), JSON.stringify(vista));
            const actual = vista.map(r => [r.estado,r.nombre,r.detalle,r.meta].filter(Boolean).join(' · ')).join('|');
            const kpi = await page.locator('#kpiTratamientoValue').textContent();
            const filas = await page.locator('#visitsTableBody tr td:last-child').allTextContents();
            record(id + ' · tres actos sin contaminación futura', filas.length === 3 && !/Gamma|Delta/.test(filas[2]) &&
                filas[1].includes('Inicio programado') && filas[1].includes('Gamma demo'), JSON.stringify(filas));
            record(id + ' · sin fechas globales ni comunicación desde panel',
                await page.locator('#activeTreatmentStartDate,#activeTreatmentDuration,#btnSolicitudFH').count() === 0);
            if (id === 'R17001') {
                record(id + ' · ajuste conserva el inicio del episodio',
                    /Alfa demo · 15 mg · Oral · Semanal · Inicio 10.10.2026 · Ajuste 01.12.2026/.test(actual), actual);
                record(id + ' · dos vigentes y un inicio cancelado', vista.length === 2 &&
                    kpi.includes('Alfa demo') && kpi.includes('Beta demo') && !actual.includes('Gamma') &&
                    /Beta demo.*Inicio 01.12.2026.*Hasta 14.01.2027/.test(actual) &&
                    (await page.innerText('#treatmentHistory')).includes('Inicio cancelado'), actual);
            } else {
                record(id + ' · fecha futura diferenciada de la medicación vigente',
                    vista.some(r => r.estado === 'Inicio programado' && r.nombre === 'Gamma demo' &&
                        r.detalle === '20 mg · SC · Cada 2 semanas' && r.meta.includes('13/01/2027')) &&
                    !kpi.includes('Gamma') && !actual.includes('Beta'), actual);
                if (id === 'R17002') {
                    record(id + ' · discontinuación y sustitución', kpi === 'Delta demo' && !actual.includes('Alfa') &&
                        filas[2].includes('Alfa demo') && (await page.innerText('#treatmentHistory')).includes('Discontinuación'), actual);
                } else {
                    record(id + ' · entrada sin inicio inventado y fin respetado', kpi === 'Alfa demo' &&
                        !vista[0].meta.includes('Inicio') && filas[2].includes('Hasta 07/12/2026') && !filas[1].includes('Beta demo'), actual);
                }
            }
            await page.click('#btnSeguimiento');
            await page.locator('#reuPrescripciones .reu-med-fila').first().waitFor();
            const seg = await leerFilas(page.locator('#reuPrescripciones .reu-med-fila'));
            record(id + ' · seguimiento a la misma fecha sin campo global',
                await page.locator('#fechaInicioTratamiento').count() === 0 &&
                await page.inputValue('#idPaciente') === id && coincide(seg), JSON.stringify(seg));
            record(id + ' · consola y navegación', !consoleErrors.length && !pageErrors.length, JSON.stringify({consoleErrors,pageErrors}));
        } finally { await context.close(); }
    }
}

let browser;
try {
    browser = await chromium.launch({ headless: true, executablePath: chromiumExecutable() });
    if (!process.argv.includes('--solo-r17')) {
        await runJourney(browser, 'D1 dashboard ambos explícitos', 'SYN-DASH-D1');
        await runJourney(browser, 'D2 dashboard sólo Analítica explícita (Medicina Preventiva ausente)', 'SYN-DASH-D2');
        await runJourney(browser, 'D3 dashboard ambos ausentes', 'SYN-DASH-D3');
        await runJourney(browser, 'D4 dashboard FR numérico explícito', 'SYN-DASH-D4');
        await runBaselinePlanJourney(browser);
        await runProvenanceWitnessJourney(browser, 'plan-only');
        await runProvenanceWitnessJourney(browser, 'same-text');
        await runAccreditedActualJourney(browser, 'SYN-DASH-D8');
        await runAccreditedActualJourney(browser, 'SYN-DASH-D9');
        await runAccreditedActualJourney(browser, 'SYN-DASH-D10');
        await runAccreditedActualJourney(browser, 'SYN-DASH-D11');
        await runMultivisitaTruthJourney(browser);
        await runPlanChangeHistoryJourney(browser);
    }
    await comprobarR17(browser);
} finally {
    if (browser) await browser.close();
    server.close();
}

const passed = results.filter(Boolean).length;
console.log(`\nRESULTADO: ${passed} OK / ${results.length - passed} FALLIDO`);
process.exit(results.every(Boolean) ? 0 : 1);
