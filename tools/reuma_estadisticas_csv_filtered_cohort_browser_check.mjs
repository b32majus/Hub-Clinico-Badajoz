#!/usr/bin/env node
'use strict';
/**
 * Browser QA for #537 (WO-NEXUS-REUMA-STATS-CSV-FILTERED-COHORT-15): the
 * supported `Exportar CSV` button on Estadísticas downloads a CSV whose
 * `ID_Paciente` rows equal the formal filtered cohort (the cohort governing
 * KPIs/charts/table through getActiveFilters() -> Reuma Population Read Port),
 * never the total population and never the `Buscar en tabla`-narrowed display.
 *
 * Follows `tools/reuma_estadisticas_read_browser_check.mjs`: a real repo-root
 * HTTP server, the real session gate on reuma_index.html (file input -> professional
 * select -> confirm), real navigation and real supported interactions
 * (select/fill/click/export) with `acceptDownloads`. No DOM/storage cheating.
 *
 * Fixtures are synthetic only: `tools/fixtures/reuma_read/corpus_v1.json`
 * (6 unique synthetic identities SYN-*) plus synthetic
 * `Profesionales` sheets materialized in memory.
 *
 * Cases (all through supported inputs/clicks on one journey tab):
 *   E1  no filter: `Exportar CSV` downloads 6 `ID_Paciente` rows == the 6
 *       formal cohort identities.
 *   E2  single filter `pathology=ESPA`: downloads exactly the 2 filtered
 *       identities (total 6 > filtered 2).
 *   E3  combination `dateFrom/dateTo + ttoType=FAMEs`: downloads exactly the 2
 *       filtered identities [SYN-APS-001, SYN-ESPA-001].
 *   E4  zero result `pathology=ESPA + ttoSpecific=FAME sintetico B`: formal
 *       cohort EMPTY while upstream total stays 6; clicking `Exportar CSV`
 *       produces NO download (existing exporter fail-safe: warning, no rows)
 *       and never falls back to total.
 *   E5  decided state (#613): the redundant local `Buscar en tabla` control is
 *       gone, so the display equals the formal 6-patient cohort and the download
 *       still carries exactly those 6 formal identities (accepted decisions in
 *       #537 and #613).
 *   E6  console.error === 0 and pageerror === 0 counted over the whole
 *       qualified journey: session gate on reuma_index.html through navigation,
 *       filters, export clicks and real CSV downloads. No error buffer is
 *       cleared after the gate and the assertion applies to the full-journey
 *       totals (every `console` message of type `error` plus every
 *       `pageerror` event from journey start, without per-URL filtering).
 *       The pre-fix `HubTools.exportCohortToCSV not found` error must be gone.
 *   S1  sex filter `Hombre` (supported label selection) downloads exactly the
 *       1-patient M cohort [SYN-ESPA-001]; KPI total is 1, the table carries
 *       that identity and the chip stays human-readable `Sexo: Hombre`.
 *   S2  sex filter `Mujer` downloads exactly the 5-patient F cohort; chip
 *       `Sexo: Mujer`.
 *   S3  combination `pathology=ESPA + sex=Mujer` downloads only [SYN-ESPA-002].
 *   S4  chip-remove and selection of all pathologies
 *       restore the wider cohort; `Todos` restores all 6 with a real download.
 *   S5  sex zero-result negative `pathology=AR + sex=Hombre`: KPI 0, empty
 *       copy shown, NO download, never falls back to total.
 *       (Train 29 sex-filter defect: `#filterSex` sent `Hombre`/`Mujer` while
 *       the corpus carries physical `M`/`F` codes compared for equality, so
 *       S1/S2/S3/S5 fail on the unfixed base with 0 patients.)
 *   F1  pathology chip-remove while another valid filter (sex=Mujer) stays
 *       active leaves the same controls as selecting `Todos`: cohort 5,
 *       ASDAS option visible, KPI card restored, activity index/state, chips,
 *       badges and perspectives coherent.
 *   F2  clear-all resets defaults, restores all 6 identities, clears chips and
 *       badges, restores pathology-dependent options and keeps console clean.
 *   F3  selecting another pathology (ESPA) after clear-all restores its
 *       2-patient cohort and coherent controls.
 *
 * Exit code 0 = every case PASS, 1 = at least one FAIL or environment failure.
 * Usage: node tools/reuma_estadisticas_csv_filtered_cohort_browser_check.mjs
 * Documented env var: PLAYWRIGHT_CHROMIUM_EXECUTABLE (headless-shell path).
 */

import { createReadStream, existsSync, statSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));

const CORPUS_FILE = path.join(ROOT, 'tools', 'fixtures', 'reuma_read', 'corpus_v1.json');
const ESTADISTICAS_PAGE = 'estadisticas.html';
const FILTER_EMPTY_COPY = 'No se encontraron pacientes con los filtros seleccionados';

const corpus = JSON.parse(fs.readFileSync(CORPUS_FILE, 'utf8'));
const ALL_SIX = ['SYN-APS-001', 'SYN-AR-001', 'SYN-ESPA-001', 'SYN-ESPA-002', 'SYN-LES-001', 'SYN-SJO-001'].sort();
const ESPA_TWO = ['SYN-ESPA-001', 'SYN-ESPA-002'].sort();
const DATE_FAME_TWO = ['SYN-APS-001', 'SYN-ESPA-001'].sort();
// Train 29 sex cohorts (unique identities of tools/fixtures/reuma_read/corpus_v1.json:
// physical codes M/F; visible labels stay Hombre/Mujer).
const SEX_M_ONE = ['SYN-ESPA-001'];
const SEX_F_FIVE = ['SYN-APS-001', 'SYN-AR-001', 'SYN-ESPA-002', 'SYN-LES-001', 'SYN-SJO-001'].sort();
const ESPA_F_ONE = ['SYN-ESPA-002'];
// Synthetic drug catalogue; FAME sintetico A/B/C match the synthetic cohort treatments
// so the therapeutic filter is exercised through a real supported interaction.

const results = [];
function record(name, pass, detail) {
    results.push({ name, pass });
    console.log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : ` -> ${detail}`}`);
}

function multisetEqual(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    const x = [...a].sort();
    const y = [...b].sort();
    return x.every((v, i) => v === y[i]);
}

// Same documented Playwright resolution as the other browser checkers.
function loadPlaywrightFromNpx() {
    const tryNodeModules = (nodeModules) => {
        const pkg = path.join(nodeModules, 'playwright', 'package.json');
        return existsSync(pkg) ? createRequire(path.join(nodeModules, '__reuma_estadisticas_csv_loader.cjs'))('playwright') : null;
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
    if (existsSync(npxCache)) {
        for (const entry of fs.readdirSync(npxCache).sort().reverse()) {
            const loaded = tryNodeModules(path.join(npxCache, entry, 'node_modules'));
            if (loaded) return loaded;
        }
    }
    const loaded = tryNodeModules(path.join(ROOT, 'node_modules'));
    if (loaded) return loaded;
    throw new Error('Playwright not found. Run with: npx --yes --package=playwright node tools/reuma_estadisticas_csv_filtered_cohort_browser_check.mjs');
}

let chromium;
try {
    ({ chromium } = loadPlaywrightFromNpx());
} catch (err) {
    console.error('ENVIRONMENT FAILURE: ' + err.message);
    console.log('\nREUMA-ESTADISTICAS-CSV-BROWSER: FAIL 0/0');
    process.exit(1);
}

function chromiumExecutable() {
    if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
    const bundled = chromium.executablePath();
    if (existsSync(bundled)) return bundled;
    const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
    if (!existsSync(cache)) return bundled;
    const candidates = fs.readdirSync(cache)
        .filter((entry) => entry.startsWith('chromium_headless_shell-'))
        .sort().reverse()
        .map((entry) => path.join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
    return candidates.find(existsSync) || bundled;
}

// ---------------------------------------------------------------------------
// Synthetic workbook (in memory) + repo-root HTTP server.
// ---------------------------------------------------------------------------

function asUpload(workbook) {
    return { name:'cohorte.xlsx', mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        buffer: Buffer.from(XLSX.write(workbook, {type:'array', bookType:'xlsx'})) };
}
const historical = XLSX.utils.book_new();
for (const [sheetName, rows] of Object.entries(corpus.sheets)) {
    XLSX.utils.book_append_sheet(historical, XLSX.utils.json_to_sheet(rows), sheetName);
}
XLSX.utils.book_append_sheet(historical, XLSX.utils.json_to_sheet([
    { Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' },
]), 'Profesionales');

const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
    ['.svg', 'image/svg+xml'],
]);
const server = createServer((request, response) => {
    const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(ROOT, relative);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
    try {
        if (!statSync(file).isFile()) throw new Error('not_file');
        response.writeHead(200, {
            'content-type': mime.get(path.extname(file).toLowerCase()) || 'application/octet-stream',
            'cache-control': 'no-store',
        });
        createReadStream(file).pipe(response);
    } catch {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
    }
});

function trackedPage(page) {
    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (message) => {
        if (message.type() === 'error') consoleErrors.push(`${page.url()} :: ${message.text()}`);
    });
    page.on('pageerror', (error) => pageErrors.push(`${page.url()} :: ${error.message}`));
    return { page, consoleErrors, pageErrors };
}

function describeErrorsByPage(entry) {
    const byPage = {};
    for (const message of entry.consoleErrors) {
        const pageUrl = String(message).split(' :: ')[0];
        byPage[pageUrl] = (byPage[pageUrl] || 0) + 1;
    }
    return byPage;
}

async function passSupportedGate(context, file = asUpload(historical)) {
    const entry = trackedPage(await context.newPage());
    const { page } = entry;
    await page.goto(`${origin}/reuma_index.html`, { waitUntil: 'load', timeout: 45000 });
    await page.setInputFiles('#gateExcelInput', file);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const professional = await page.evaluate(() => {
        const select = document.getElementById('gateProfessionalSelect');
        return select ? Array.from(select.options).map((option) => option.value).find(Boolean) || '' : '';
    });
    await page.selectOption('#gateProfessionalSelect', professional);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    return entry;
}

async function dashboardState(page) {
    return page.evaluate(() => ({
        kpiTotal: (document.getElementById('kpiTotalPatients')?.textContent || '').trim(),
        tableRows: document.querySelectorAll('#cohortTableBody tr').length,
        tableIds: Array.from(document.querySelectorAll('#cohortTableBody tr td:first-child'))
            .map((td) => (td.textContent || '').trim()).filter(Boolean),
        tableText: (document.getElementById('cohortTableBody')?.textContent || '').replace(/\s+/g, ' ').trim(),
    }));
}

async function waitForTotal(page, expected) {
    await page.waitForFunction(
        (value) => (document.getElementById('kpiTotalPatients')?.textContent || '').trim() === value,
        String(expected), { timeout: 8000 }
    ).catch(() => {});
}

function parseDownloadedIds(csvText) {
    const text = String(csvText || '').replace(/^﻿/, '');
    const lines = text.split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l.length > 0);
    if (lines.length === 0 || lines[0].split(',')[0] !== 'ID_Paciente') return null;
    return lines.slice(1).map((line) => line.split(',')[0]);
}

async function clickExportExpectDownload(page, timeout = 8000) {
    await page.locator('#exportCohortBtn').scrollIntoViewIfNeeded().catch(() => {});
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout }).catch(() => null),
        page.click('#exportCohortBtn'),
    ]);
    if (!download) return null;
    const filePath = await download.path().catch(() => null);
    if (!filePath) return null;
    return { suggestedFilename: download.suggestedFilename(), text: readFileSync(filePath, 'utf8') };
}

async function clickExportExpectNoDownload(page, timeout = 3500) {
    await page.locator('#exportCohortBtn').scrollIntoViewIfNeeded().catch(() => {});
    const download = await Promise.all([
        page.waitForEvent('download', { timeout }).catch(() => null),
        page.click('#exportCohortBtn'),
    ]).then(([d]) => d);
    return download;
}

async function resetFormalFilters(page) {
    await page.click('.filter-tab[data-tab="periodo"]').catch(() => {});
    await page.fill('#filterDateFrom', '').catch(() => {});
    await page.dispatchEvent('#filterDateFrom', 'change').catch(() => {});
    await page.fill('#filterDateTo', '').catch(() => {});
    await page.dispatchEvent('#filterDateTo', 'change').catch(() => {});
    await page.click('.filter-tab[data-tab="demograficos"]').catch(() => {});
    await page.selectOption('#filterPathology', 'Todos').catch(() => {});
    await page.selectOption('#filterSex', 'Todos').catch(() => {});
    await page.click('.filter-tab[data-tab="terapeuticos"]').catch(() => {});
    await page.selectOption('#filterTtoType', 'Todos').catch(() => {});
    await page.selectOption('#filterTtoSpecific', 'Todos').catch(() => {});
    await waitForTotal(page, 6);
}

// Train 29: select the sex filter through its supported visible label, so the
// same interaction works whether the machine value is the label itself (base)
// or a physical code (fixed candidate).
async function selectSexByLabel(page, label) {
    await page.click('.filter-tab[data-tab="demograficos"]').catch(() => {});
    await page.selectOption('#filterSex', { label });
}

async function readChips(page) {
    return page.evaluate(() => Array.from(document.querySelectorAll('#activeFiltersChips .filter-chip'))
        .map(chip => ['.filter-chip-label', '.filter-chip-value']
            .map(selector => chip.querySelector(selector).textContent.trim()).join(' ')));
}

async function readFilterControls(page) {
    return page.evaluate(() => {
        const asdasOption = document.querySelector('#filterActivityIndex option[value="ASDAS"]');
        const asdasCard = document.getElementById('kpiAsdasCard');
        const state = document.getElementById('filterActivityState');
        const bar = document.getElementById('activeFiltersBar');
        const countBadge = document.getElementById('filtersCountBadge');
        const tabBadge = document.getElementById('badge-demograficos');
        return {
            pathology: document.getElementById('filterPathology').value,
            sex: document.getElementById('filterSex').value,
            activityIndex: document.getElementById('filterActivityIndex').value,
            activityState: state.value,
            activityStateOptions: Array.from(state.options).map((option) => option.textContent),
            activityStateDisabled: state.disabled,
            asdasOptionHidden: !!asdasOption?.hidden,
            asdasCardDisplay: asdasCard?.style.display || '',
            perspectivesHidden: !!document.getElementById('perspectivas')?.hidden,
            chipFilters: Array.from(document.querySelectorAll('#activeFiltersChips .filter-chip-remove'))
                .map((button) => button.dataset.filter),
            barDisplay: bar ? getComputedStyle(bar).display : '',
            countBadge: countBadge ? countBadge.textContent.trim() : '',
            countBadgeDisplay: countBadge ? getComputedStyle(countBadge).display : '',
            tabBadge: tabBadge ? tabBadge.textContent.trim() : '',
            tabBadgeDisplay: tabBadge ? getComputedStyle(tabBadge).display : '',
            dateFrom: document.getElementById('filterDateFrom').value,
            dateTo: document.getElementById('filterDateTo').value,
            ageFrom: document.getElementById('filterAgeFrom').value,
            ageTo: document.getElementById('filterAgeTo').value,
            biomarker: document.getElementById('filterBiomarker').value,
            ttoType: document.getElementById('filterTtoType').value,
            ttoSpecific: document.getElementById('filterTtoSpecific').value,
            comorbidity: document.getElementById('filterComorbidity').value,
            extraArticular: document.getElementById('filterExtraArticular').value,
            adverseEffect: document.getElementById('filterAdverseEffect').checked,
            evaDolor: document.getElementById('filterEVADolor').value,
            evaGlobal: document.getElementById('filterEVAGlobal').value,
        };
    });
}

function sameControlState(a, b) {
    const keys = [
        'pathology', 'sex', 'activityIndex', 'activityState', 'activityStateOptions',
        'activityStateDisabled', 'asdasOptionHidden', 'asdasCardDisplay', 'perspectivesHidden',
        'chipFilters', 'barDisplay', 'countBadge', 'countBadgeDisplay', 'tabBadge', 'tabBadgeDisplay',
    ];
    return keys.every((key) => JSON.stringify(a[key]) === JSON.stringify(b[key]));
}

let browser;
let origin = '';
try {
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    origin = `http://127.0.0.1:${server.address().port}`;

    browser = await chromium.launch({ headless: true, executablePath: chromiumExecutable() });
    const chromiumVersion = browser.version();

    const context = await browser.newContext({ acceptDownloads: true });
    try {
        // Full-journey error budget: the buffers opened in passSupportedGate()
        // stay intact for the whole journey (gate included). Nothing is cleared
        // here; E6 asserts on the totals below.
        const entry = await passSupportedGate(context);

        await entry.page.goto(`${origin}/${ESTADISTICAS_PAGE}`, { waitUntil: 'load', timeout: 45000 });
        await waitForTotal(entry.page, 6);

        // E1 — no filter: the complete 6-patient cohort downloads.
        {
            const state = await dashboardState(entry.page);
            const dl = await clickExportExpectDownload(entry.page);
            const ids = dl ? parseDownloadedIds(dl.text) : null;
            record('E1 no filter downloads the complete 6-patient cohort with all 6 identities',
                state.kpiTotal === '6' && ids !== null && multisetEqual(ids, ALL_SIX) &&
                multisetEqual([...state.tableIds].sort(), ALL_SIX),
                `kpiTotal=${state.kpiTotal} tableIds=${JSON.stringify(state.tableIds)} ` +
                `downloaded=${JSON.stringify(ids)} file=${dl && dl.suggestedFilename}`);
        }

        // E2 — single filter pathology=ESPA through a supported select.
        {
            await entry.page.click('#filtersHeader');
            await entry.page.waitForTimeout(300);
            await entry.page.click('.filter-tab[data-tab="demograficos"]');
            await entry.page.selectOption('#filterPathology', 'ESPA');
            await waitForTotal(entry.page, 2);
            const state = await dashboardState(entry.page);
            const dl = await clickExportExpectDownload(entry.page);
            const ids = dl ? parseDownloadedIds(dl.text) : null;
            record('E2 pathology=ESPA downloads exactly the 2-patient filtered cohort (total 6 > filtered 2)',
                state.kpiTotal === '2' && ids !== null && multisetEqual(ids, ESPA_TWO),
                `kpiTotal=${state.kpiTotal} tableIds=${JSON.stringify(state.tableIds)} downloaded=${JSON.stringify(ids)}`);
        }

        // E3 — combination date range + ttoType=FAMEs through supported inputs.
        {
            await resetFormalFilters(entry.page);
            await entry.page.click('.filter-tab[data-tab="periodo"]');
            await entry.page.fill('#filterDateFrom', '2026-02-01');
            await entry.page.dispatchEvent('#filterDateFrom', 'change');
            await entry.page.fill('#filterDateTo', '2026-03-31');
            await entry.page.dispatchEvent('#filterDateTo', 'change');
            await entry.page.click('.filter-tab[data-tab="terapeuticos"]');
            await entry.page.selectOption('#filterTtoType', 'FAMEs');
            await waitForTotal(entry.page, 2);
            const state = await dashboardState(entry.page);
            const dl = await clickExportExpectDownload(entry.page);
            const ids = dl ? parseDownloadedIds(dl.text) : null;
            record('E3 date range + ttoType=FAMEs downloads exactly the 2-patient filtered combination',
                state.kpiTotal === '2' && ids !== null && multisetEqual(ids, DATE_FAME_TWO),
                `kpiTotal=${state.kpiTotal} tableIds=${JSON.stringify(state.tableIds)} downloaded=${JSON.stringify(ids)}`);
        }

        // E4 — zero result: no download, no fallback to total.
        {
            await resetFormalFilters(entry.page);
            await entry.page.click('.filter-tab[data-tab="demograficos"]');
            await entry.page.selectOption('#filterPathology', 'ESPA');
            await entry.page.click('.filter-tab[data-tab="terapeuticos"]');
            await entry.page.selectOption('#filterTtoSpecific', 'FAME sintetico B');
            await waitForTotal(entry.page, 0);
            await entry.page.waitForTimeout(400);
            const state = await dashboardState(entry.page);
            const download = await clickExportExpectNoDownload(entry.page);
            const emptyShown = state.tableText.includes(FILTER_EMPTY_COPY);
            record('E4 zero-result filter produces no download and never falls back to total',
                state.kpiTotal === '0' && emptyShown && download === null,
                `kpiTotal=${state.kpiTotal} emptyShown=${emptyShown} download=${download ? 'UNEXPECTED' : 'none'}`);
        }

        // E5 — decided state (#613): the local `Buscar en tabla` control no longer
        // exists, so the display equals the formal 6-patient cohort and the export
        // still follows that same formal cohort. `resetFormalFilters` leaves the
        // formal cohort at 6; the download must mirror it exactly.
        {
            await resetFormalFilters(entry.page);
            const state = await dashboardState(entry.page);
            const controls = await entry.page.evaluate(() => {
                const searchInput = document.getElementById('tableSearchInput');
                const searchWrapper = document.querySelector('.table-search');
                const container = document.querySelector('.table-controls');
                const btn = document.getElementById('exportCohortBtn');
                const rect = btn ? btn.getBoundingClientRect() : null;
                return {
                    searchInput: !!searchInput,
                    searchWrapper: !!searchWrapper,
                    controlChildren: container ? Array.from(container.children).map((child) => child.id || child.className) : [],
                    exportVisible: !!rect && rect.width > 0 && rect.height > 0,
                };
            });
            const dl = await clickExportExpectDownload(entry.page);
            const ids = dl ? parseDownloadedIds(dl.text) : null;
            record('E5 no local table search control exists; display and export both equal the formal 6-patient cohort',
                controls.searchInput === false && controls.searchWrapper === false &&
                controls.controlChildren.length === 1 && controls.controlChildren[0] === 'exportCohortBtn' &&
                controls.exportVisible &&
                state.kpiTotal === '6' && state.tableRows === ALL_SIX.length &&
                multisetEqual([...state.tableIds].sort(), ALL_SIX) &&
                ids !== null && multisetEqual(ids, ALL_SIX),
                `searchInput=${controls.searchInput ? 'PRESENT' : 'absent'} searchWrapper=${controls.searchWrapper ? 'PRESENT' : 'absent'} ` +
                `controlChildren=${JSON.stringify(controls.controlChildren)} exportVisible=${controls.exportVisible} ` +
                `kpiTotal=${state.kpiTotal} rows=${state.tableRows} tableIds=${JSON.stringify(state.tableIds)} ` +
                `downloaded=${JSON.stringify(ids)}`);
        }

        // F1-F3 — REU-23B: chip removal and clear-all execute the same pathology
        // synchronization as selecting \"Todos\" in the dropdown.
        {
            const errorBaseline = entry.consoleErrors.length + entry.pageErrors.length;
            await resetFormalFilters(entry.page);
            await entry.page.click('.filter-tab[data-tab="demograficos"]');
            await entry.page.selectOption('#filterPathology', 'AR');
            await selectSexByLabel(entry.page, 'Mujer');
            await waitForTotal(entry.page, 1);
            const arState = await dashboardState(entry.page);
            const arControls = await readFilterControls(entry.page);

            // Reference: selecting \"Todos\" through the supported dropdown path.
            await entry.page.selectOption('#filterPathology', 'Todos');
            await waitForTotal(entry.page, 5);
            const referenceState = await dashboardState(entry.page);
            const referenceControls = await readFilterControls(entry.page);

            // Re-select AR keeping sex=Mujer, then remove only the pathology chip.
            await entry.page.selectOption('#filterPathology', 'AR');
            await waitForTotal(entry.page, 1);
            await entry.page.click('.filter-chip-remove[data-filter="pathology"]');
            await waitForTotal(entry.page, 5);
            const afterChipState = await dashboardState(entry.page);
            const afterChipControls = await readFilterControls(entry.page);
            record('F1 pathology chip-remove keeps sex=Mujer and matches selecting Todas (cohort, ASDAS, index, state, chips/badges, perspectives)',
                arState.kpiTotal === '1' && multisetEqual([...arState.tableIds].sort(), ['SYN-AR-001']) &&
                arControls.activityIndex === 'DAS28_CRP' && arControls.asdasOptionHidden === true &&
                arControls.asdasCardDisplay === 'none' &&
                referenceState.kpiTotal === '5' && multisetEqual([...referenceState.tableIds].sort(), SEX_F_FIVE) &&
                afterChipState.kpiTotal === '5' && multisetEqual(afterChipState.tableIds, SEX_F_FIVE) &&
                multisetEqual(afterChipControls.chipFilters, ['sex']) &&
                afterChipControls.pathology === 'Todos' && afterChipControls.sex === 'F' &&
                sameControlState(afterChipControls, referenceControls),
                `arState=${arState.kpiTotal}/${JSON.stringify(arState.tableIds)} arControls=${JSON.stringify(arControls)} ` +
                `afterChip=${afterChipState.kpiTotal}/${JSON.stringify(afterChipState.tableIds)} ` +
                `afterChipControls=${JSON.stringify(afterChipControls)} referenceControls=${JSON.stringify(referenceControls)}`);

            // LES keeps sex=Mujer; clear-all is reachable because two filters are active.
            await entry.page.click('.filter-tab[data-tab="demograficos"]').catch(() => {});
            await entry.page.selectOption('#filterPathology', 'LES');
            await waitForTotal(entry.page, 1);
            const lesState = await dashboardState(entry.page);
            const lesControls = await readFilterControls(entry.page);
            await entry.page.click('#clearAllFiltersBtn');
            await waitForTotal(entry.page, 6);
            const clearState = await dashboardState(entry.page);
            const clearControls = await readFilterControls(entry.page);
            const errorsDuring = entry.consoleErrors.length + entry.pageErrors.length;
            record('F2 clear-all resets defaults, cohort, chips/badges, dependent options and console',
                lesState.kpiTotal === '1' && multisetEqual([...lesState.tableIds].sort(), ['SYN-LES-001']) &&
                lesControls.activityIndex === 'SLEDAI-2K' && lesControls.asdasOptionHidden === true &&
                lesControls.perspectivesHidden === false &&
                clearState.kpiTotal === '6' && multisetEqual([...clearState.tableIds].sort(), ALL_SIX) &&
                clearControls.pathology === 'Todos' && clearControls.sex === 'Todos' &&
                clearControls.activityIndex === 'BASDAI' && clearControls.activityState === 'Todos' &&
                clearControls.asdasOptionHidden === false && clearControls.asdasCardDisplay === '' &&
                clearControls.chipFilters.length === 0 && clearControls.countBadge === '0' &&
                clearControls.barDisplay === 'none' && clearControls.perspectivesHidden === false &&
                clearControls.dateFrom === '' && clearControls.dateTo === '' &&
                clearControls.ageFrom === '' && clearControls.ageTo === '' &&
                clearControls.biomarker === 'Todos' && clearControls.ttoType === 'Todos' &&
                clearControls.ttoSpecific === 'Todos' && clearControls.comorbidity === 'Todos' &&
                clearControls.extraArticular === 'Todos' && clearControls.adverseEffect === false &&
                errorsDuring === errorBaseline && entry.consoleErrors.length === 0 && entry.pageErrors.length === 0,
                `lesState=${lesState.kpiTotal}/${JSON.stringify(lesState.tableIds)} lesControls=${JSON.stringify(lesControls)} ` +
                `clearState=${clearState.kpiTotal}/${JSON.stringify(clearState.tableIds)} ` +
                `clearControls=${JSON.stringify(clearControls)} errors=${errorsDuring - errorBaseline}`);

            // Re-select another pathology after clear-all through the supported select.
            await entry.page.click('.filter-tab[data-tab="demograficos"]').catch(() => {});
            await entry.page.selectOption('#filterPathology', 'ESPA');
            await waitForTotal(entry.page, 2);
            const espaState = await dashboardState(entry.page);
            const espaControls = await readFilterControls(entry.page);
            record('F3 selecting ESPA after clear-all restores its 2-patient cohort and coherent controls',
                espaState.kpiTotal === '2' && multisetEqual(espaState.tableIds, ESPA_TWO) &&
                espaControls.pathology === 'ESPA' && espaControls.sex === 'Todos' &&
                espaControls.activityIndex === 'BASDAI' && espaControls.activityState === 'Todos' &&
                espaControls.asdasOptionHidden === false && espaControls.asdasCardDisplay === '' &&
                multisetEqual(espaControls.chipFilters, ['pathology']) &&
                espaControls.perspectivesHidden === false,
                `espaState=${espaState.kpiTotal}/${JSON.stringify(espaState.tableIds)} espaControls=${JSON.stringify(espaControls)}`);
        }

        // S1 — Train 29: sex=Hombre through the supported visible label.
        {
            await resetFormalFilters(entry.page);
            await selectSexByLabel(entry.page, 'Hombre');
            await waitForTotal(entry.page, 1);
            const state = await dashboardState(entry.page);
            const dl = await clickExportExpectDownload(entry.page);
            const ids = dl ? parseDownloadedIds(dl.text) : null;
            const chips = await readChips(entry.page);
            record('S1 sex=Hombre downloads exactly the 1-patient M cohort with human chip Sexo: Hombre',
                state.kpiTotal === '1' && ids !== null && multisetEqual(ids, SEX_M_ONE) &&
                multisetEqual([...state.tableIds].sort(), SEX_M_ONE) &&
                chips.some((chip) => chip.includes('Sexo: Hombre')) &&
                !chips.some((chip) => /Sexo:\s*M($|\s)/.test(chip)),
                `kpiTotal=${state.kpiTotal} tableIds=${JSON.stringify(state.tableIds)} ` +
                `downloaded=${JSON.stringify(ids)} chips=${JSON.stringify(chips)}`);
        }

        // S2 — Train 29: sex=Mujer through the supported visible label.
        {
            await resetFormalFilters(entry.page);
            await selectSexByLabel(entry.page, 'Mujer');
            await waitForTotal(entry.page, 5);
            const state = await dashboardState(entry.page);
            const dl = await clickExportExpectDownload(entry.page);
            const ids = dl ? parseDownloadedIds(dl.text) : null;
            const chips = await readChips(entry.page);
            record('S2 sex=Mujer downloads exactly the 5-patient F cohort with human chip Sexo: Mujer',
                state.kpiTotal === '5' && ids !== null && multisetEqual(ids, SEX_F_FIVE) &&
                multisetEqual([...state.tableIds].sort(), SEX_F_FIVE) &&
                chips.some((chip) => chip.includes('Sexo: Mujer')) &&
                !chips.some((chip) => /Sexo:\s*F($|\s)/.test(chip)),
                `kpiTotal=${state.kpiTotal} tableIds=${JSON.stringify(state.tableIds)} ` +
                `downloaded=${JSON.stringify(ids)} chips=${JSON.stringify(chips)}`);
        }

        // S3 — Train 29: pathology=ESPA + sex=Mujer narrows to one identity.
        {
            await resetFormalFilters(entry.page);
            await entry.page.click('.filter-tab[data-tab="demograficos"]');
            await entry.page.selectOption('#filterPathology', 'ESPA');
            await selectSexByLabel(entry.page, 'Mujer');
            await waitForTotal(entry.page, 1);
            const state = await dashboardState(entry.page);
            const dl = await clickExportExpectDownload(entry.page);
            const ids = dl ? parseDownloadedIds(dl.text) : null;
            record('S3 pathology=ESPA + sex=Mujer downloads only SYN-ESPA-002',
                state.kpiTotal === '1' && ids !== null && multisetEqual(ids, ESPA_F_ONE) &&
                multisetEqual([...state.tableIds].sort(), ESPA_F_ONE),
                `kpiTotal=${state.kpiTotal} tableIds=${JSON.stringify(state.tableIds)} downloaded=${JSON.stringify(ids)}`);
        }

        // S4 — Train 29: supported Sexo chip-remove and pathology selector restore wider cohorts.
        {
            const chipsBefore = await readChips(entry.page);
            await entry.page.click('.filter-chip-remove[data-filter="sex"]');
            await waitForTotal(entry.page, 2);
            const narrowed = await dashboardState(entry.page);
            const chipsAfterRemove = await readChips(entry.page);
            const dlNarrowed = await clickExportExpectDownload(entry.page);
            const idsNarrowed = dlNarrowed ? parseDownloadedIds(dlNarrowed.text) : null;
            await entry.page.selectOption('#filterPathology', 'Todos');
            await waitForTotal(entry.page, 6);
            const restored = await dashboardState(entry.page);
            const dlRestored = await clickExportExpectDownload(entry.page);
            const idsRestored = dlRestored ? parseDownloadedIds(dlRestored.text) : null;
            record('S4 Sexo chip-remove restores ESPA pair; all pathologies restores all 6 with real downloads',
                chipsBefore.some((chip) => chip.includes('Sexo: Mujer')) &&
                narrowed.kpiTotal === '2' && idsNarrowed !== null && multisetEqual(idsNarrowed, ESPA_TWO) &&
                !chipsAfterRemove.some((chip) => chip.includes('Sexo:')) &&
                restored.kpiTotal === '6' && idsRestored !== null && multisetEqual(idsRestored, ALL_SIX) &&
                multisetEqual([...restored.tableIds].sort(), ALL_SIX),
                `chipsBefore=${JSON.stringify(chipsBefore)} narrowed=${narrowed.kpiTotal} ` +
                `narrowedIds=${JSON.stringify(idsNarrowed)} chipsAfter=${JSON.stringify(chipsAfterRemove)} ` +
                `restored=${restored.kpiTotal} restoredIds=${JSON.stringify(idsRestored)}`);
        }

        // S5 — Train 29 sex zero-result negative: no download, no fallback to total.
        {
            await resetFormalFilters(entry.page);
            await entry.page.click('.filter-tab[data-tab="demograficos"]');
            await entry.page.selectOption('#filterPathology', 'AR');
            await selectSexByLabel(entry.page, 'Hombre');
            await waitForTotal(entry.page, 0);
            await entry.page.waitForTimeout(400);
            const state = await dashboardState(entry.page);
            const download = await clickExportExpectNoDownload(entry.page);
            const emptyShown = state.tableText.includes(FILTER_EMPTY_COPY);
            record('S5 pathology=AR + sex=Hombre yields zero results with no download and no fallback to total',
                state.kpiTotal === '0' && emptyShown && download === null,
                `kpiTotal=${state.kpiTotal} emptyShown=${emptyShown} download=${download ? 'UNEXPECTED' : 'none'}`);
        }

        // PREP-06A: expected identities are independent of the application filter.
        const R = require('../modules/reumaR17.js');
        const book = R.crearLibro(XLSX);
        const sexes = ['Hombre','Mujer','M','F','Masculino','Femenino','Otro','','Desconocido'];
        const cases = sexes.map((Sexo, i) => ({ID_Paciente:'SYN-R17-' + i, Sexo,
            Fecha_Visita:'2026-12-01', Tipo_Visita:'Primera Visita', Acto_ID:'TEST-' + i,
            Diagnostico_Primario:'ar'}));
        XLSX.utils.sheet_add_aoa(book.Sheets.AR,
            cases.map(row => R.cabeceras.AR.map(k => row[k])), {origin:'A2'});
        XLSX.utils.book_append_sheet(book, historical.Sheets.Profesionales, 'Profesionales');
        const mixed = await passSupportedGate(context, asUpload(book));
        await mixed.page.goto(origin + '/' + ESTADISTICAS_PAGE);
        await mixed.page.click('#filtersHeader');
        for (const [label, selected] of [['Hombre',[0,2,4]], ['Mujer',[1,3,5]], ['Todos',cases.map((_,i)=>i)]]) {
            await selectSexByLabel(mixed.page, label);
            await waitForTotal(mixed.page, selected.length);
            const state = await dashboardState(mixed.page);
            const dl = await clickExportExpectDownload(mixed.page);
            const ids = selected.map(i => cases[i].ID_Paciente).sort();
            const csv = dl && parseDownloadedIds(dl.text);
            record('R17 mixed ' + label, state.kpiTotal === String(ids.length) &&
                multisetEqual([...state.tableIds].sort(), ids) && csv && multisetEqual(csv, ids) &&
                !mixed.consoleErrors.length && !mixed.pageErrors.length,
                JSON.stringify({ids, csv, table:state.tableIds, errors:mixed.consoleErrors.length+mixed.pageErrors.length}));
        }

        // E6 — full-journey error budget: gate through downloads, no reset, no per-URL filtering. Both totals must be zero.
        {
            const consoleTotal = entry.consoleErrors.length;
            const pageTotal = entry.pageErrors.length;
            const noLegacyWiringError = !entry.consoleErrors.some((message) => message.includes('exportCohortToCSV'))
                && !entry.pageErrors.some((message) => message.includes('exportCohortToCSV'));
            const breakdown = describeErrorsByPage(entry);
            record('E6 console.error === 0 and pageerror === 0 over the full journey (gate + estadisticas + exports)',
                consoleTotal === 0 && pageTotal === 0 && noLegacyWiringError,
                `consoleErrors=${consoleTotal} pageErrors=${pageTotal} byPage=${JSON.stringify(breakdown)} ` +
                `consoleSample=${JSON.stringify(entry.consoleErrors.slice(0, 5))} pageSample=${JSON.stringify(entry.pageErrors.slice(0, 5))}`);
        }
    } finally {
        await context.close();
    }

    console.log('\nENVIRONMENT');
    console.log(`  Chromium: ${chromiumVersion}`);
    console.log(`  Headless: true`);
    console.log(`  Node: ${process.version}`);
    console.log(`  Server origin: ${origin}`);
} catch (err) {
    record('unexpected checker error', false, (err && err.stack) || String(err));
} finally {
    if (browser) await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));

}

const failed = results.filter((result) => !result.pass);
if (failed.length > 0) {
    console.log('FAILED CASES:');
    for (const item of failed) console.log(`  - ${item.name}`);
}
console.log(`\nREUMA-ESTADISTICAS-CSV-BROWSER: ${failed.length === 0 ? 'PASS' : 'FAIL'} ${results.length - failed.length}/${results.length} cases`);
process.exit(failed.length === 0 ? 0 : 1);
