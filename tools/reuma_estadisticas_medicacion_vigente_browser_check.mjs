#!/usr/bin/env node
// REU-22F · Comprobación focal de navegador con un R17 sintético nuevo.
// Verifica que KPI, innovadores, donut, informe y tabla comparten el mismo agregado.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));

function loadPlaywrightFromNpx() {
    for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
        const nodeModules = path.resolve(binDirectory, '..');
        for (const candidate of [nodeModules, path.join(nodeModules, 'lib', 'node_modules')]) {
            if (existsSync(path.join(candidate, 'playwright', 'package.json'))) {
                return createRequire(path.join(candidate, '__reuma_22f_loader.cjs'))('playwright');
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

globalThis.window = globalThis;
require(path.join(ROOT, 'modules', 'hubTools.js'));
const R17 = require(path.join(ROOT, 'modules', 'reumaR17.js'));
globalThis.HubTools.reumaR17 = R17;
require(path.join(ROOT, 'modules', 'r17', 'adaptador2c.js'));
const Adaptador = globalThis.R17Adaptador;

function crearLibroSintetico() {
    const libro = R17.crearLibro(XLSX);
    const filas = Object.fromEntries(R17.hojas.map(h => [h, []]));
    function acto(hoja, cip, id, anteriorId, fecha, lineas, extras) {
        const { Nombre_Paciente, ...resto } = extras || {};
        const fila = Adaptador.aFila({ hoja, cip, id, anteriorId: anteriorId || '', fecha, lineas,
            nombre: Nombre_Paciente || 'Demo sintético', extras: resto });
        filas[hoja].push(R17.exportar(hoja, fila).split('\t'));
    }
    const linea = (familia, farmaco, principio, episodioId, extra = {}) => ({
        familia, decision: 'Prescribir', episodioId, farmaco, principio, dosis: 'dosis demo', via: 'Oral',
        pauta: 'DIARIA', efectiva: '2026-01-10', unidad: 'INDETERMINADA', ...extra
    });
    const bio = (farmaco, principio, episodioId, extra = {}) => linea('Biologicos', farmaco, principio, episodioId, extra);
    const fame = (farmaco, principio, episodioId, extra = {}) => linea('FAMEs', farmaco, principio, episodioId, extra);
    const sis = (farmaco, episodioId, extra = {}) => linea('Sistemicos', farmaco, farmaco, episodioId, extra);

    acto('AR', 'SYN-22F-001', 'AR-01', '', '2026-01-10', [
        bio('Humira', 'Adalimumab', 'B1'), bio('Rinvoq', 'Upadacitinib', 'B2'),
        fame('Metotrexato', 'Metotrexato', 'F1'), sis('Prednisona', 'S1')
    ], { Nombre_Paciente: 'Demo sintético uno', Comorbilidad_HTA: 'SI', Comorbilidad_DLP: 'SI', CDAI_Result: 8, PCR: 5, PCR_Unidad: 'mg/L' });
    acto('AR', 'SYN-22F-002', 'AR-02', '', '2026-01-10', [
        bio('Humira', 'Adalimumab', 'B3'), fame('Metotrexato', 'Metotrexato', 'F2'),
        fame('Metotrexato copia', 'METOTREXATO', 'F3'), sis('Prednisona', 'S2')
    ], { Nombre_Paciente: 'Demo sintético dos', Comorbilidad_HTA: 'SI', CDAI_Result: 12, PCR: 8, PCR_Unidad: 'mg/L' });
    acto('AR', 'SYN-22F-003', 'AR-03', '', '2026-01-10', [
        bio('Rinvoq', 'Upadacitinib', 'B4'), fame('Sulfasalazina', 'Sulfasalazina', 'F4'), sis('Prednisona', 'S3')
    ], { Nombre_Paciente: 'Demo sintético <b>tres</b>', Comorbilidad_HTA: 'SI', Comorbilidad_DM: 'SI', CDAI_Result: 6, PCR: 2, PCR_Unidad: 'mg/L' });
    acto('AR', 'SYN-22F-004', 'AR-04', '', '2026-01-10', [
        bio('Enbrel', 'Etanercept', 'B5'),
        sis('Pauta finita demo', 'SFIN', { cantidad: '10', unidad: 'DIAS' })
    ], { Nombre_Paciente: 'Demo sintético cuatro' });
    acto('AR', 'SYN-22F-004', 'AR-05', 'AR-04', '2026-11-01', [
        bio('Enbrel', 'Etanercept', 'B5', { decision: 'Discontinuar', efectiva: '2026-11-01' })
    ], { Nombre_Paciente: 'Demo sintético cuatro' });
    acto('APS', 'SYN-22F-005', 'APS-01', '', '2026-01-10', [
        bio('Cosentyx', 'Secukinumab', 'B6'), sis('Prednisona', 'S4')
    ], { Nombre_Paciente: 'Demo sintético cinco', Comorbilidad_DLP: 'SI', Comorbilidad_DM: 'SI' });
    acto('SJOGREN', 'SYN-22F-006', 'SJO-01', '', '2026-01-10', [
        fame('Hidroxicloroquina', 'Hidroxicloroquina', 'F5'),
        { familia: 'LocalesSjogren', decision: 'Prescribir', episodioId: 'L1',
            farmaco: 'Lágrimas artificiales', dosis: 'Una gota', efectiva: '2026-01-10', unidad: 'INDETERMINADA' }
    ], { Nombre_Paciente: 'Demo sintético seis', Comorbilidad_Obesidad: 'SI' });
    acto('ESPA', 'SYN-22F-008', 'ESP-01', '', '2026-12-01', [
        bio('Fármaco futuro', 'Futuro', 'B7', { efectiva: '2027-02-01' })
    ], { Nombre_Paciente: 'Demo sintético ocho' });
    acto('LES', 'SYN-22F-009', 'LES-01', '', '2026-12-01', [], { Nombre_Paciente: 'Demo sintético nueve' });

    for (const hoja of R17.hojas) {
        if (filas[hoja].length) XLSX.utils.sheet_add_aoa(libro.Sheets[hoja], filas[hoja], { origin: 'A2' });
    }
    XLSX.utils.book_append_sheet(libro, XLSX.utils.json_to_sheet([
        { Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }
    ]), 'Profesionales');
    return Buffer.from(XLSX.write(libro, { type: 'array', bookType: 'xlsx' }));
}

const bytes = crearLibroSintetico();

const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'],
    ['.svg', 'image/svg+xml'], ['.png', 'image/png']
]);
const server = createServer((request, response) => {
    const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(ROOT, relative);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
    try {
        if (!statSync(file).isFile()) throw new Error('not_file');
        response.writeHead(200, { 'content-type': mime.get(path.extname(file).toLowerCase()) || 'application/octet-stream', 'cache-control': 'no-store' });
        createReadStream(file).pipe(response);
    } catch { response.writeHead(404).end('Not found'); }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
const page = await context.newPage();
page.setDefaultTimeout(12000);
const errors = [];
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
let ok = 0;
function check(cond, mensaje) { assert.ok(cond, mensaje); ok += 1; console.log('  [OK] ' + mensaje); }

try {
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load', timeout: 45000 });
    await page.setInputFiles('#gateExcelInput', {
        name: 'demo_medicacion_sintetica.xlsx',
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: bytes
    });
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const profesional = await page.evaluate(() => {
        const s = document.getElementById('gateProfessionalSelect');
        return s ? [...s.options].map(o => o.value).find(Boolean) || '' : '';
    });
    await page.selectOption('#gateProfessionalSelect', profesional);
    await page.click('#gateConfirmBtn');
    await page.waitForSelector('#sessionGate.hidden', { state: 'attached', timeout: 15000 });
    await page.goto(base + 'estadisticas.html', { waitUntil: 'load' });
    await page.waitForFunction(() => document.getElementById('kpiTotalPatients')?.textContent === '8', null, { timeout: 15000 });

    const estado = await page.evaluate(() => ({
        total: document.getElementById('kpiTotalPatients').textContent,
        kpi: document.getElementById('kpiBiologicPercent').textContent,
        detalle: document.getElementById('kpiBiologicDetail').textContent,
        etiqueta: document.querySelector('#kpiBiologicPercent')?.previousElementSibling?.textContent || '',
        cobertura: document.getElementById('innovadoresCobertura').textContent,
        innovChart: (() => { const c = Chart.getChart('treatmentDistChart'); return c ? { type: c.config.type, labels: c.data.labels, data: c.data.datasets[0].data, indexAxis: c.options.indexAxis, max: c.options.scales.x.max, hidden: document.getElementById('innovadoresPlot').hidden, bar: { x: c.getDatasetMeta(0).data[0].x, base: c.getDatasetMeta(0).data[0].base, right: c.chartArea.right } } : null; })(),
        famChart: (() => { const c = Chart.getChart('familiaDonutChart'); return c ? { type: c.config.type, labels: c.data.labels, data: c.data.datasets[0].data } : null; })(),
        centro: [document.querySelector('#familiaDonutCentro strong')?.textContent || '', document.getElementById('familiaDonutCentro').textContent],
        leyenda: [...document.querySelectorAll('#familiaBreakdown li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()),
        locales: document.getElementById('familiaLocales').textContent,
        comorb: (() => { const c = Chart.getChart('comorbidityChart'); return c ? { labels: c.data.labels, data: c.data.datasets[0].data, max: c.options.scales.x.max } : null; })(),
        comorbCob: document.getElementById('comorbilidadCobertura').textContent,
        tabla: document.getElementById('cohortTableBody').textContent.replace(/\s+/g, ' ').trim(),
        headers: [...document.querySelectorAll('#cohortTable thead th')].map(th => [th.dataset.sort, th.textContent.replace(/\s+/g, ' ').trim()]),
        bTag: document.querySelectorAll('#cohortTable td b').length,
        tablaResumen: document.getElementById('cohortTableSummary').textContent,
        titulos: [...document.querySelectorAll('#chartsPanel > .nx-tarjeta .nx-tarjeta__titulo')].map(h => h.textContent),
        anillo1440: document.getElementById('familiaDonutMarco').getBoundingClientRect().width
    }));
    check(estado.total === '8', 'cohorte total 8');
    check(estado.etiqueta.includes('Con biológicos / FAME dirigidos'), 'KPI renombrado');
    check(estado.kpi === '57,1 %' && estado.detalle === '4 de 7 evaluables · 8 en cohorte', 'KPI 4/7 evaluables y total: ' + estado.kpi + ' / ' + estado.detalle);
    check(estado.cobertura.includes('A fecha de hoy') && estado.cobertura.includes('7 de 8 fichas evaluables · 1 sin información'), 'cobertura y corte: ' + estado.cobertura);
    check(estado.innovChart && estado.innovChart.type === 'bar' && estado.innovChart.indexAxis === 'y' && estado.innovChart.max === 8 && !estado.innovChart.hidden, 'gráfico innovadores con escala cohorte');
    check(estado.innovChart.bar.x > estado.innovChart.bar.base && estado.innovChart.bar.x + 20 < estado.innovChart.bar.right, 'valor directo a la derecha dentro del área: ' + JSON.stringify(estado.innovChart.bar));
    check(estado.anillo1440 >= 175 && estado.anillo1440 <= 200, 'anillo ~190 px a 1440: ' + estado.anillo1440);
    check(JSON.stringify(estado.innovChart.labels) === JSON.stringify(['Adalimumab', 'Upadacitinib', 'Secukinumab']) && JSON.stringify(estado.innovChart.data) === JSON.stringify([2, 2, 1]), 'innovadores y desempate');
    check(estado.famChart && estado.famChart.type === 'doughnut' && JSON.stringify(estado.famChart.data) === JSON.stringify([4, 4, 5]), 'donut por familia sobre pares: ' + JSON.stringify(estado.famChart));
    check(estado.centro[0] === '13' && estado.centro[1].includes('fármacos'), 'centro del donut: ' + JSON.stringify(estado.centro));
    check(estado.leyenda.length === 3 && estado.leyenda[0].includes('Sistémicos') && estado.leyenda[1].includes('FAME convencionales') && estado.leyenda[2].includes('Biológicos / terapias dirigidas'), 'leyenda de familias en orden');
    check(estado.leyenda[0].includes('4 · 30,8 %') && estado.leyenda[1].includes('4 · 30,8 %') && estado.leyenda[2].includes('5 · 38,5 %'), 'porcentajes con coma decimal');
    check(estado.locales.includes('1 fármaco local'), 'local fuera de la composición');
    check(estado.comorb && estado.comorb.max === 8 && estado.comorb.labels.length <= 8 && estado.comorb.data.every(v => v > 0), 'comorbilidades sin fallback inventado');
    check(estado.comorbCob === 'Registros positivos · 8 fichas en la cohorte', 'cobertura de comorbilidades');
    check(JSON.stringify(estado.headers.map(h => h[0])) === JSON.stringify(['ID_Paciente', 'Nombre', 'pathology', 'Fecha_Visita', 'BASDAI', 'Tratamiento_Actual']) && estado.headers.at(-1)[1].includes('Medicación vigente'), 'cabeceras y seis data-sort conservados');
    const fila2 = estado.tabla.match(/SYN-22F-002.{0,160}/)?.[0] || '';
    check((fila2.match(/Metotrexato/g) || []).length === 1 && fila2.includes('Humira'), 'tabla deduplica principio: ' + fila2);
    check(estado.tabla.includes('Sin prescripciones vigentes registradas') && !estado.tabla.includes('Fármaco futuro'), 'no incluye programados');
    check(estado.tabla.includes('Lágrimas artificiales') && estado.tabla.includes('No consta'), 'tabla incluye locales y No consta');
    check(estado.bTag === 0 && estado.tabla.includes('Demo sintético <b>tres</b>'), 'tabla usa textContent sin HTML crudo');
    check(estado.tabla.includes('4 de 7') === false && estado.tablaResumen === '8 pacientes · una ficha por persona y patología', 'resumen de tabla');
    check(estado.titulos[0].startsWith('Actividad') && estado.titulos.slice(1, 6).join('|') === 'Evolución en el periodo|Fármacos innovadores vigentes|Distribución por familia terapéutica|Comorbilidades más frecuentes|Correlación de índices', 'orden de tarjetas: ' + estado.titulos.join('|'));

    // REU-23A: selector y filtro provienen de la misma historia vigente que el informe.
    await page.click('#filtersHeader');
    await page.click('.filter-tab[data-tab="terapeuticos"]');
    const opciones = await page.locator('#filterTtoSpecific option').evaluateAll(os => os.map(o => ({value:o.value, label:o.textContent.trim().toLowerCase()})));
    const nombresVigentes = ['adalimumab', 'upadacitinib', 'metotrexato', 'prednisona', 'sulfasalazina', 'secukinumab', 'hidroxicloroquina', 'lágrimas artificiales'].sort();
    check(JSON.stringify(opciones.slice(1).map(o=>o.label).sort()) === JSON.stringify(nombresVigentes),
        'opciones individuales vigentes, sin duplicados, cerrados, finalizados o futuros: '+ JSON.stringify(opciones));
    const valor = nombre => opciones.find(o => o.label === nombre).value;
    async function filtro(id, opcion, fichas, esperadoKpi) {
        await page.selectOption(id, opcion);
        await page.waitForFunction(({ids,kpi}) => {
            const tabla = document.getElementById('cohortTableBody').textContent;
            const cips = [...new Set(tabla.match(/SYN-22F-\d+/g) || [])].sort();
            return document.getElementById('kpiTotalPatients').textContent === String(ids.length)
                && JSON.stringify(cips) === JSON.stringify(ids)
                && (!kpi || document.getElementById('kpiBiologicPercent').textContent === kpi);
        }, {ids:fichas.map(n=>'SYN-22F-'+n).sort(),kpi:esperadoKpi}, {timeout:8000});
        const vista = await page.evaluate(() => ({
            tabla: document.getElementById('cohortTableBody').textContent,
            kpi: document.getElementById('kpiBiologicPercent').textContent
        }));
        const cips = [...new Set(vista.tabla.match(/SYN-22F-\d+/g) || [])].sort();
        check(JSON.stringify(cips) === JSON.stringify(fichas.map(n=>'SYN-22F-'+n).sort()) && (!esperadoKpi || vista.kpi === esperadoKpi),
            'cohorte coherente '+id+'='+opcion+': '+JSON.stringify(cips)+' KPI '+vista.kpi);
    }
    await filtro('#filterTtoType','FAMEs',['001','002','003','006'],'75,0 %');
    await filtro('#filterTtoType','Biológicos',['001','002','003','005'],'100,0 %');
    await filtro('#filterTtoType','Sistémicos',['001','002','003','005'],'100,0 %');
    await filtro('#filterTtoType','Todos',['001','002','003','004','005','006','008','009'],'57,1 %');
    await filtro('#filterTtoSpecific',valor('metotrexato'),['001','002'],'100,0 %');
    await filtro('#filterTtoSpecific',valor('adalimumab'),['001','002'],'100,0 %');
    await filtro('#filterTtoType','FAMEs',[],'Sin datos');
    await filtro('#filterTtoType','Biológicos',['001','002'],'100,0 %');
    await filtro('#filterTtoType','Todos',['001','002'],'100,0 %');
    await filtro('#filterTtoSpecific',valor('lágrimas artificiales'),['006'],'0,0 %');
    await filtro('#filterTtoSpecific','Todos',['001','002','003','004','005','006','008','009'],'57,1 %');

    // Correlación: pares de la misma visita y unidades PCR.
    await page.selectOption('#scatterX', 'CDAI');
    await page.selectOption('#scatterY', 'PCR');
    await page.waitForFunction(() => !!Chart.getChart('correlationScatterChart'), null, { timeout: 8000 });
    const corr = await page.evaluate(() => {
        const c = Chart.getChart('correlationScatterChart');
        return { status: document.getElementById('correlationStatus').textContent, visible: !document.getElementById('correlationPlot').hidden,
            radius: c.data.datasets[0].pointRadius, xTitle: c.options.scales.x.title.text, yTitle: c.options.scales.y.title.text, points: c.data.datasets[0].data.length };
    });
    check(corr.points === 3 && corr.status.includes('3 pares válidos') && corr.status.includes('misma visita'), 'correlación: ' + corr.status);
    check(corr.visible && corr.radius === 4 && corr.xTitle === 'CDAI' && corr.yTitle === 'PCR (mg/L)', 'scatter y unidades');

    // Informe con el mismo agregado, sin identificadores.
    await page.click('#informeBtn');
    await page.waitForSelector('#informeVista:not([hidden])');
    const informe = await page.evaluate(() => document.getElementById('informeContenido').textContent.replace(/\s+/g, ' ').trim());
    check(informe.includes('Con biológicos / FAME dirigidos') && informe.includes('57,1') && informe.includes('4 de 7'), 'informe KPI y denominador');
    check(informe.includes('A fecha de hoy') && informe.includes('7 de 8 fichas evaluables'), 'informe cobertura y corte');
    check(informe.includes('Adalimumab') && informe.includes('Upadacitinib') && informe.includes('Secukinumab') && informe.includes('13 fármacos-ficha'), 'informe innovadores y familias');
    check(!/SYN-22F-/.test(informe), 'informe sin identificadores de pacientes');
    await page.click('#informeCerrar');

    // Cambio de paleta: se redibuja sin perder valores.
    const antesPaleta = await page.evaluate(() => Chart.getChart('treatmentDistChart').data.datasets[0].backgroundColor);
    await page.selectOption('#selectorPaleta', 'okabe');
    await page.waitForFunction((anterior) => {
        const c = Chart.getChart('treatmentDistChart');
        return c && c.data.datasets[0].backgroundColor !== anterior;
    }, antesPaleta, { timeout: 8000 });
    const trasPaleta = await page.evaluate(() => {
        const c = Chart.getChart('treatmentDistChart');
        return { color: c.data.datasets[0].backgroundColor, data: c.data.datasets[0].data, kpi: document.getElementById('kpiBiologicPercent').textContent };
    });
    check(JSON.stringify(trasPaleta.data) === JSON.stringify([2, 2, 1]) && trasPaleta.kpi === '57,1 %', 'cambio de paleta conserva datos');

    // Filtro y vuelta: estado vacío sin barras falsas y recuperación.
    await page.selectOption('#filterPathology', 'LES');
    await page.waitForFunction(() => document.getElementById('kpiTotalPatients').textContent === '1', null, { timeout: 8000 });
    const vacio = await page.evaluate(() => ({
        kpi: document.getElementById('kpiBiologicPercent').textContent,
        detalle: document.getElementById('kpiBiologicDetail').textContent,
        innovEstado: document.getElementById('innovadoresEstado').textContent,
        innovPlot: document.getElementById('innovadoresPlot').hidden,
        innovChart: !!Chart.getChart('treatmentDistChart'),
        famEstado: document.getElementById('familiaEstado').textContent,
        famDist: document.getElementById('familiaDistribucion').hidden,
        famChart: !!Chart.getChart('familiaDonutChart'),
        comorbEstado: document.getElementById('comorbilidadEstado').textContent,
        comorbPlot: document.getElementById('comorbilidadPlot').hidden,
        comorbChart: !!Chart.getChart('comorbidityChart'),
        tabla: document.getElementById('cohortTableBody').textContent.replace(/\s+/g, ' ').trim()
    }));
    check(vacio.kpi === 'Sin datos' && vacio.detalle.includes('Sin fichas evaluables') && vacio.tabla.includes('No consta'), 'filtro sin información: ' + JSON.stringify(vacio));
    check(vacio.innovPlot && !vacio.innovChart && vacio.innovEstado.includes('No consta'), 'sin barras innovadoras falsas');
    check(vacio.famDist && !vacio.famChart && vacio.famEstado.includes('No consta'), 'sin donut ficticio');
    check(vacio.comorbPlot && !vacio.comorbChart && vacio.comorbEstado === 'No hay comorbilidades positivas registradas en esta cohorte.', 'comorbilidad vacía sin barras');
    await page.selectOption('#filterPathology', 'Todos');
    await page.waitForFunction(() => document.getElementById('kpiTotalPatients').textContent === '8', null, { timeout: 8000 });
    const recuperado = await page.evaluate(() => ({
        kpi: document.getElementById('kpiBiologicPercent').textContent,
        innov: Chart.getChart('treatmentDistChart')?.data.datasets[0].data,
        fam: Chart.getChart('familiaDonutChart')?.data.datasets[0].data
    }));
    check(recuperado.kpi === '57,1 %' && JSON.stringify(recuperado.innov) === JSON.stringify([2, 2, 1]) && JSON.stringify(recuperado.fam) === JSON.stringify([4, 4, 5]), 'filtros se recuperan sin residuos');

    // 1280×800 y 1440×960 sin scroll horizontal global; anillo ~190 px.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(300);
    const layout = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth, win: window.innerWidth,
        anillo: document.getElementById('familiaDonutMarco').getBoundingClientRect().width,
        cards: [...document.querySelectorAll('#chartsPanel > .nx-tarjeta')].every(c => c.getBoundingClientRect().right <= window.innerWidth + 1)
    }));
    check(layout.doc <= layout.win + 1 && layout.cards, '1280 sin scroll horizontal: ' + JSON.stringify(layout));
    check(layout.anillo >= 150 && layout.anillo <= 200, 'anillo máximo ~190 px: ' + layout.anillo);
    check(errors.length === 0, 'sin errores de consola: ' + JSON.stringify(errors));
    console.log(`REU-22F navegador: PASS ${ok} comprobaciones`);
} finally {
    await browser.close();
    server.close();
}
