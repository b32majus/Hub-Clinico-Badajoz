#!/usr/bin/env node
// Datos sintéticos. Se ejercita la puerta de sesión y los filtros visibles.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';
const XLSX = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const { browser, server, base, page, consoleErrors } = await abrirPruebaFarmacia();
page.setDefaultTimeout(7500);
async function choose(id, value) {
    const button = page.locator('#' + id + ' + button');
    if (await button.isVisible()) {
        await button.click();
        await page.locator('.custom-select__option[data-value="' + value + '"]:visible').click();
    } else {
        await page.locator('#' + id).selectOption(value);
    }
}
async function check(total, valid, avg, remission, high) {
    await page.waitForFunction(count => document.querySelector('#kpiTotalPatients').textContent === String(count), total);
    const values = await Promise.all(['kpiActivityCoverage', 'kpiAvgActivity', 'kpiRemissionPercent', 'kpiHighActivityPercent']
        .map(id => page.textContent('#' + id)));
    console.log('Cohorte', total, values);
    assert.deepEqual(values, ['Actividad evaluable en ' + valid + ' de ' + total + (total === 1 ? ' paciente' : ' pacientes'), avg, remission, high]);
}
try {
    const wb = XLSX.utils.book_new();
    const visits = [null, 0].map((score, i) => ({
        ID_Paciente: 'SYN-SJO-00' + i, Nombre_Paciente: 'Demo ' + i, Sexo: i ? 'M' : 'F', Fecha_Nacimiento: '1980-05-12',
        Diagnostico_Primario: 'sjogren', Fecha_Visita: '2026-11-20', Tipo_Visita: 'Primera', ESSDAI_Result: score
    }));
    for (const sheet of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN', 'Profesionales']) {
        const rows = sheet === 'SJOGREN' ? visits : sheet === 'Profesionales'
            ? [{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }] : [{ ID_Paciente: 'SYN-000-000' }];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), sheet);
    }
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
    await choose('filterPathology', 'SJOGREN');
    // ESSDAI conserva su cero. El clasificador no define remisión para esta escala.
    await check(2, 1, '0,0', 'No evaluable', '0,0 %');
    await choose('filterSex', 'F');
    await check(1, 0, 'Sin datos', 'Sin datos', 'Sin datos');
    await choose('filterSex', 'M');
    await check(1, 1, '0,0', 'No evaluable', '0,0 %');
    await page.fill('#filterAgeFrom', '110');
    await page.press('#filterAgeFrom', 'Tab');
    await check(0, 0, 'Sin datos', 'Sin datos', 'Sin datos');
    assert.deepEqual(consoleErrors, []);
} finally {
    await browser.close();
    server.close();
}
