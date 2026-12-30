#!/usr/bin/env node
// N21–N22. Datos sintéticos, controles visibles, lectura del CSV descargado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';
const XLSX = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const { browser, server, base, page, consoleErrors } = await abrirPruebaFarmacia();
page.setDefaultTimeout(7500);

const cases = {
    APS: [{ DAPSA_Result: 0 }, { DAPSA_Result: 10 }, { DAPSA_Result: 20 }, { DAPSA_Result: 30 }, { HAQ_Total: 0.5 }],
    ESPA: [{ BASDAI_Result: 5 }, { BASDAI_Result: 3, ASDAS_CRP_Result: 1 }],
    LES: [{}], AR: [{}], SJOGREN: [{}]
};
const text = key => page.textContent('#' + key);
async function choose(field, value) {
    const button = page.locator('#' + field + ' + button');
    if (await button.isVisible()) {
        await button.click();
        await page.locator('.custom-select__option[data-value="' + value + '"]:visible').click();
    } else {
        await page.locator('#' + field).selectOption(value);
    }
}
async function openPatient(cip) {
    await page.goto(base + 'dashboard_search.html');
    await page.fill('#dashboardSearchInput', cip);
    await Promise.all([page.waitForURL('**/dashboard_paciente.html**'), page.click('#dashboardSearchButton')]);
    await page.waitForFunction(v => document.getElementById('patientIdBadge')?.textContent.trim() === v &&
        !document.getElementById('dashboardContent').classList.contains('hidden'), cip);
}
try {
    const wb = XLSX.utils.book_new();
    for (const [pathology, rows] of Object.entries(cases)) {
        const visits = rows.map((scores, i) => ({
            ID_Paciente: 'SYN-' + pathology + '-00' + i, Nombre_Paciente: 'Demo ' + i,
            Sexo: i ? 'M' : 'F', Fecha_Nacimiento: '1980-05-12', Diagnostico_Primario: pathology,
            Fecha_Visita: '2026-11-20', Tipo_Visita: 'Primera', ...scores
        }));
        if (pathology === 'ESPA' || pathology === 'APS') {
            const isAxial = pathology === 'ESPA';
            const last = visits[isAxial ? 0 : 4];
            last.Tipo_Visita = 'Seguimiento';
            for (const [j, date] of ['2026-09-10','2026-10-10'].entries()) {
                visits.push({ ...last, Fecha_Visita: date, Tipo_Visita: j ? 'Seguimiento' : 'Primera',
                    ...(isAxial ? { BASDAI_Result: j ? 1 : 7 } : { HAQ_Total: j ? 2 : 0.25 }) });
            }
        }
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(visits), pathology);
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
    await choose('filterPathology', 'APS');
    await page.click('#pestana-clinicos');
    assert.equal(await page.inputValue('#filterActivityIndex'), 'DAPSA');
    for (const [i, state] of ['Remisión','Baja Actividad','Moderada Actividad','Alta Actividad'].entries()) {
        await choose('filterActivityState', state);
        const cip = 'SYN-APS-00' + i;
        await page.waitForFunction(id => document.getElementById('kpiTotalPatients').textContent === '1' &&
            document.getElementById('cohortTableBody').textContent.includes(id), cip);
        const [file] = await Promise.all([page.waitForEvent('download'), page.click('#exportCohortBtn')]);
        const csv = readFileSync(await file.path(), 'utf8').trim().split(/\r?\n/);
        assert.equal(csv.length, 2);
        assert.equal(csv[1].split(',')[0], cip);
        console.log('PASS tabla y CSV', state, cip);
    }
    await choose('filterActivityState', 'Todos');
    await page.waitForFunction(() => document.getElementById('kpiTotalPatients').textContent === '5');
    for (const [cip, key, value, status] of [
        ['SYN-ESPA-000','basdai','5.0','BASDAI sin clasificación'],
        ['SYN-APS-004','haq','0.5','Actividad no evaluable con HAQ-DI']
    ]) {
        await openPatient(cip);
        assert.equal(await text('patientStatusText'), status);
        assert.equal(await text('kpiBASDAIValue'), value);
        assert.equal(await text('kpiBASDAIThreshold'), '');
        assert.equal(await text('kpiBASDAIStatus'), key === 'haq' ? 'Función física' : 'Sin clasificación');
        if (await page.inputValue('#selectActivityIndex') !== key) await choose('selectActivityIndex', key);
        await page.waitForFunction(num => Chart.getChart('activityChart')?.data.datasets[0]?.data.some(v => Number(v?.y ?? v) === num), Number(value));
        const annotations = await page.evaluate(() => Object.keys(Chart.getChart('activityChart').options.plugins.annotation.annotations));
        assert.ok(!annotations.some(name => /^(haq|basdai)-/i.test(name)), annotations.join(', '));
        console.log('PASS ficha, tarjeta y gráfico', key, value, status);
    }
    await openPatient('SYN-ESPA-001');
    assert.equal(await text('patientStatusText'), 'Enfermedad Inactiva');
    await openPatient('SYN-APS-001');
    assert.equal(await text('patientStatusText'), 'Baja Actividad');
    assert.deepEqual(consoleErrors, []);
    console.log('PASS ASDAS y DAPSA independientes, consola limpia');
} catch (error) {
    console.error(page.url(), consoleErrors);
    throw error;
} finally {
    await browser.close();
    server.close();
}
