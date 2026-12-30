#!/usr/bin/env node
// N17. Solo plantillas sintéticas, carga de sesión y controles visibles.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';
const XLSX = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');

async function run(reverse) {
    const { browser, server, base, page, consoleErrors } = await abrirPruebaFarmacia();
    page.setDefaultTimeout(7500);
    const cases = {
        SJOGREN: [{ ESSPRI_Result: 8 }, { ESSDAI_Result: 0 }],
        AR: [{ DAS28_CRP_Result: 2, CDAI_Result: 6 }, { CDAI_Result: 10, RAPID3_Score: 8, SDAI_Result: 8 }, { DAS28_ESR_Result: 4 }],
        APS: [{ DAPSA_Result: 2 }, { HAQ_Total: 1 }],
        LES: [{ SLEDAI_2K: 6 }, { SLICC_SDI: 3 }],
        ESPA: [{ BASDAI_Result: 0 }, { BASDAI_Result: 7 }, {}]
    };
    const text = id => page.textContent('#' + id);
    async function choose(pathology) {
        await page.locator('#filterPathology').selectOption(pathology);
        await page.waitForFunction(n => document.getElementById('kpiTotalPatients').textContent === String(n), cases[pathology].length);
    }
    async function check(key, n, avg, remission, high, distribution) {
        assert.equal(await page.inputValue('#kpiScale'), key);
        assert.equal(await text('kpiActivityLabel'), 'Media de ' + key.replaceAll('_', '-'));
        assert.equal(await text('kpiAvgActivity'), avg.replace('.', ','));
        // REU-22E: la cobertura de una escala solo se compara dentro de su patología.
        if (await page.inputValue('#filterPathology') === 'all' || await text('kpiTotalPatients') === '12') {
            assert.equal(await text('kpiActivityCoverage'), key.replaceAll('_', '-') + ' · ' + n + ' con dato. Elige una patología para consultar su cobertura.');
            assert.equal(await text('activitySinDato'), '');
        } else {
            assert.equal(await text('kpiActivityCoverage'), (['SLICC_SDI', 'BASDAI', 'HAQ', 'ESSPRI', 'RAPID3', 'SLEDAI_2K'].includes(key) ? key.replaceAll('_', '-') + ' registrado en ' : 'Actividad evaluable en ') + n + ' de ' + await text('kpiTotalPatients') + ' pacientes');
        }
        assert.equal(await text('kpiRemissionPercent'), remission.replace('.', ',').replace('%', ' %'));
        assert.equal(await text('kpiHighActivityPercent'), high.replace('.', ',').replace('%', ' %'));
        const chart = await page.evaluate(() => {
            const data = Chart.getChart('activityDonutChart').data;
            return [data.labels, data.datasets[0].data];
        });
        assert.deepEqual(chart[1], distribution);
        if (remission === 'No evaluable') assert.ok(!chart[0].includes('Remisión'));
        assert.ok((await text('activityChartTitle')).includes('en la última visita'));
        assert.ok((await page.locator('#kpiScale option:checked').innerText()).includes(key.replaceAll('_', '-')));
        console.log('PASS', key, n, avg, remission, high, distribution);
    }
    try {
        const wb = XLSX.utils.book_new();
        for (const [pathology, rows] of Object.entries(cases)) {
            const visits = rows.map((scores, i) => ({
                ID_Paciente: 'SYN-' + pathology + '-00' + i, Nombre_Paciente: 'Demo ' + i,
                Sexo: i ? 'M' : 'F', Fecha_Nacimiento: '1980-05-12', Diagnostico_Primario: pathology,
                Fecha_Visita: '2026-11-20', Tipo_Visita: 'Primera', ...scores
            }));
            XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(reverse ? visits.reverse() : visits), pathology);
        }
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
        await page.goto(base + 'reuma_index.html');
        await page.setInputFiles('#gateExcelInput', { name: 'SINTETICO.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            buffer: Buffer.from(XLSX.write(wb, { type: 'array', bookType: 'xlsx' })) });
        await page.waitForSelector('#gateStepSelect:not(.hidden)');
        await page.selectOption('#gateProfessionalSelect', { index: 1 });
        await page.click('#gateConfirmBtn');
        await page.waitForSelector('#sessionGate.hidden', { state: 'attached' });
        await page.goto(base + 'estadisticas.html');
        await page.click('#filtersHeader');
        await page.click('#pestana-demograficos');
        await page.waitForFunction(() => document.getElementById('kpiTotalPatients').textContent === '12');
        assert.equal(await page.locator('#kpiScale option').count(), 12);
        await check('BASDAI', 2, '3.5', 'No evaluable', 'No evaluable', []);
        await choose('SJOGREN');
        await check('ESSDAI', 1, '0.0', 'No evaluable', '0.0%', [1, 0, 0]);
        assert.match(await text('additionalMetrics'), /ESSDAI0\.0 · n = 1ESSPRI8\.0 · n = 1/);
        const change = key => page.selectOption('#kpiScale', key);
        await change('ESSPRI');
        // REU-22D: PRO y SLEDAI-2K sin categorías de actividad ni remisión.
        await check('ESSPRI', 1, '8.0', 'No evaluable', 'No evaluable', []);
        await choose('AR');
        await check('DAS28_CRP', 1, '2.0', '100.0%', '0.0%', [1, 0, 0, 0]);
        await change('CDAI');
        await check('CDAI', 2, '8.0', '0.0%', '0.0%', [0, 2, 0, 0]);
        await change('DAS28_ESR');
        await check('DAS28_ESR', 1, '4.0', '0.0%', '0.0%', [0, 0, 1, 0]);
        await change('SDAI');
        await check('SDAI', 1, '8.0', '0.0%', '0.0%', [0, 1, 0, 0]);
        await change('RAPID3');
        await check('RAPID3', 1, '8.0', 'No evaluable', 'No evaluable', []);
        await choose('APS');
        await check('DAPSA', 1, '2.0', '100.0%', '0.0%', [1, 0, 0, 0]);
        await change('HAQ');
        await check('HAQ', 1, '1.0', 'No evaluable', 'No evaluable', []);
        await choose('LES');
        await check('SLEDAI_2K', 1, '6.0', 'No evaluable', 'No evaluable', []);
        await change('SLICC_SDI');
        await check('SLICC_SDI', 1, '3.0', 'No evaluable', 'No evaluable', []);
        await choose('ESPA');
        assert.ok(await page.isHidden('#kpiScale'));
        await check('BASDAI', 2, '3.5', 'No evaluable', 'No evaluable', []);
        assert.deepEqual(consoleErrors, []);
        console.log('PASS orden', reverse ? 'inverso' : 'directo');
    } catch (error) {
        console.error(await text('kpisPanel'), await page.locator('#kpiScale option').allTextContents(), consoleErrors);
        throw error;
    } finally {
        await browser.close();
        server.close();
    }
}
await run(false);
await run(true);
