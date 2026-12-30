#!/usr/bin/env node
// N18–N20. Datos sintéticos, controles visibles, lectura del CSV descargado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';
const XLSX = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const { browser, server, base, page, consoleErrors } = await abrirPruebaFarmacia();
page.setDefaultTimeout(7500);

const cases = {
    ESPA: [
        { BASDAI_Result: 0, ASDAS_CRP_Result: '1,25' },
        { BASDAI_Result: 7, ASDAS_CRP_Result: 0 },
        { BASDAI_Result: 5, ASDAS_CRP_Result: 4 },
        { BASDAI_Result: '  ', ASDAS_CRP_Result: 'ND' },
        { BASDAI: 4, ASDAS_CRP: 2 }
    ],
    APS: [{ DAPSA_Result: 0, RAPID3_Score: 7, HAQ_Total: 0.5 }, { HAQ_Total: 1 }, { HAQ_Total: 0 }, {}],
    LES: [{ SLEDAI_2K: 0, SLICC_SDI: 4 }, { SLICC_SDI: 0 }, { SLICC_SDI: 1, sliccOcular: 1 }],
    SJOGREN: [{ ESSDAI_Result: 0, ESSPRI_Result: 8 }, { ESSPRI_Result: 0 }, { ESSDAI_Result: 9, essdaiConstitutional: 3 }],
    AR: [{ CDAI_Result: '0 - Remisión', SDAI_Result: 2 }]
};
const expected = {
    ESPA: [['0', '1.25', ''], ['7', '0', ''], ['5', '4', ''], ['', '', ''], ['4', '2', '']],
    APS: [['', '', '0.5'], ['', '', '1'], ['', '', '0'], ['', '', '']],
    LES: [['', '', ''], ['', '', ''], ['', '', '']],
    SJOGREN: [['', '', ''], ['', '', ''], ['', '', '']],
    AR: [['', '', '']]
};
const id = (sheet, i) => 'SYN-' + sheet + '-00' + i;
const text = key => page.textContent('#' + key);
const count = n => page.waitForFunction(value => document.getElementById('kpiTotalPatients').textContent === String(value), n);
async function choose(field, value) {
    const button = page.locator('#' + field + ' + button');
    if (await button.isVisible()) {
        await button.click();
        await page.locator('.custom-select__option[data-value="' + value + '"]:visible').click();
    } else {
        await page.locator('#' + field).selectOption(value);
    }
}
async function download(sheets) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#exportCohortBtn')]);
    const [header, ...lines] = readFileSync(await file.path(), 'utf8').trim().split(/\r?\n/);
    assert.equal(header, 'ID_Paciente,Patologia,Sexo,Edad,Fecha_Visita,BASDAI,ASDAS,HAQ,Tratamiento_Actual');
    const pending = new Map(sheets.flatMap(sheet => expected[sheet].map((scores, i) => [id(sheet, i), scores])));
    for (const line of lines) {
        const cells = line.split(',');
        assert.equal(cells.length, 9);
        assert.deepEqual(cells.slice(5, 8), pending.get(cells[0]), cells[0] + ' ' + line);
        pending.delete(cells[0]);
    }
    assert.equal(pending.size, 0);
    console.log('PASS CSV', sheets.join('+'), lines.length, 'filas');
}
async function table(sheet, values) {
    await page.click('#pestana-demograficos');
    await choose('filterPathology', sheet);
    await count(values.length);
    for (const [i, value] of values.entries()) {
        const row = page.locator('#cohortTableBody tr').filter({ hasText: id(sheet, i) });
        assert.equal((await row.locator('td').nth(4).innerText()).trim(), value);
    }
    console.log('PASS tabla', sheet, values);
}
async function suspended(index) {
    await page.click('#pestana-clinicos');
    await page.waitForSelector('#filterActivityState + button:disabled');
    assert.equal(await page.inputValue('#filterActivityIndex'), index);
    assert.equal(await page.inputValue('#filterActivityState'), 'Todos');
    assert.ok((await text('filterActivityNotice')).includes(index));
    assert.ok((await text('kpiScaleNotice')).includes(index));
    for (const name of ['kpiHighActivityPercent', 'kpiRemissionPercent']) assert.equal(await text(name), 'No evaluable');
    assert.deepEqual(await page.evaluate(() => Chart.getChart('activityDonutChart').data.datasets[0].data), []);
    console.log('PASS clasificación suspendida', index);
}
try {
    const wb = XLSX.utils.book_new();
    for (const [pathology, rows] of Object.entries(cases)) {
        const visits = rows.map((scores, i) => ({
            ID_Paciente: 'SYN-' + pathology + '-00' + i, Nombre_Paciente: 'Demo ' + i,
            Sexo: i ? 'M' : 'F', Fecha_Nacimiento: '1980-05-12', Diagnostico_Primario: pathology,
            Fecha_Visita: '2026-11-20', Tipo_Visita: 'Primera', ...scores
        }));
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
    await count(16);
    await download(Object.keys(cases));
    await page.click('#filtersHeader');
    await table('ESPA', ['BASDAI 0.0', 'BASDAI 7.0', 'BASDAI 5.0', 'N/A', 'BASDAI 4.0']);
    await download(['ESPA']);
    await suspended('BASDAI');
    await choose('filterActivityIndex', 'ASDAS');
    // N24. ASDAS 4 pertenece exclusivamente a la categoría muy alta.
    await choose('filterActivityState', 'Actividad Muy Alta');
    await count(1);
    assert.ok((await text('cohortTableBody')).includes(id('ESPA', 2)));
    await choose('filterActivityIndex', 'BASDAI');
    await count(5);
    await suspended('BASDAI');
    await table('APS', ['DAPSA 0.0', 'HAQ 1.00', 'HAQ 0.00', 'N/A']);
    await download(['APS']);
    await page.selectOption('#kpiScale', 'HAQ');
    await page.click('#pestana-clinicos');
    await choose('filterActivityIndex', 'HAQ');
    await suspended('HAQ');
    await choose('filterActivityIndex', 'DAPSA');
    await page.waitForSelector('#filterActivityState + button:enabled');
    assert.equal(await text('filterActivityNotice'), '');
    await table('LES', ['SLEDAI-2K 0.0', 'SLICC/ACR SDI 0.0 (histórico sin desglose verificable)', 'N/A']);
    await table('SJOGREN', ['ESSDAI 0.0 (histórico sin desglose verificable)', 'ESSPRI 0.0', 'N/A']);
    await table('AR', ['CDAI 0.0']);
    // La barra de filtros adicionales se muestra al combinar patología y edad.
    await page.fill('#filterAgeFrom', '18');
    await page.press('#filterAgeFrom', 'Tab');
    await count(1);
    await page.selectOption('#kpiScale', 'CDAI');
    assert.equal(await page.inputValue('#kpiScale'), 'CDAI');
    await page.click('#clearAllFiltersBtn');
    await count(16);
    // Limpiar los filtros conserva la escala independiente del resumen si aún tiene datos.
    assert.equal(await page.inputValue('#kpiScale'), 'CDAI');
    assert.equal(await text('kpiScaleNotice'), '');
    await page.selectOption('#kpiScale', 'BASDAI');
    await suspended('BASDAI');
    assert.deepEqual(consoleErrors, []);
    console.log('PASS vuelta al estado inicial y consola limpia');
} catch (error) {
    console.error(await text('kpisPanel'), await text('cohortTableBody'), consoleErrors);
    throw error;
} finally {
    await browser.close();
    server.close();
}
