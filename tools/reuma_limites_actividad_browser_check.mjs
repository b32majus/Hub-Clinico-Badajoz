#!/usr/bin/env node
// N23–N24. Datos sintéticos, controles visibles, lectura del CSV descargado.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';
const XLSX = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const { browser, server, base, page, consoleErrors } = await abrirPruebaFarmacia();
page.setDefaultTimeout(7500);

const das = [2.59,2.6,2.61,3.19,3.2,3.21,5.09,5.1,5.11];
const axial = [1.29,1.3,1.31,2.09,2.1,2.11,3.49,3.5,3.51];
const cases = {
    AR: [...das.map(v => ({DAS28_CRP_Result:v})), ...das.map(v => ({DAS28_ESR_Result:v})), {}],
    ESPA: [...axial.map(v => ({ASDAS_CRP_Result:v})), {}],
    APS: [{}], LES: [{}], SJOGREN: [{}]
};
const text = key => page.textContent('#' + key);
async function choose(field, value) {
    if (field === 'filterPathology') return page.selectOption('#filterPathology', value);
    await page.click('#' + field + ' + button');
    await page.click('.custom-select__option[data-value="' + value + '"]:visible');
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
    const groups = [[0],[1,2,3],[4,5,6,7],[8]];
    const dasStates = ['Remisión','Baja Actividad','Actividad Moderada','Alta Actividad'];
    const asdasStates = ['Enfermedad Inactiva','Baja Actividad','Actividad Alta','Actividad Muy Alta'];
    const patient = (p,i) => 'SYN-' + p + '-00' + i;
    for (const [pathology,index,offset,states] of [
        ['AR','DAS28_CRP',0,dasStates], ['AR','DAS28_ESR',9,dasStates], ['ESPA','ASDAS',0,asdasStates]
    ]) {
        await page.goto(base + 'estadisticas.html');
        await page.click('#filtersHeader');
        await page.click('#pestana-demograficos');
        await choose('filterPathology',pathology);
        await page.click('#pestana-clinicos');
        if (await page.inputValue('#filterActivityIndex') !== index) await choose('filterActivityIndex',index);
        await page.waitForFunction(k => Array.from(document.querySelectorAll('#kpiScale option')).some(o => o.value === k),index);
        if (await page.inputValue('#kpiScale') !== index) await page.selectOption('#kpiScale',index);
        const chart = await page.evaluate(() => {
            const data = Chart.getChart('activityDonutChart').data;
            return [data.labels, data.datasets[0].data];
        });
        assert.deepEqual(chart,[states,[1,3,4,1]]);
        for (const [level,state] of states.entries()) {
            await choose('filterActivityState',state);
            const ids = groups[level].map(i => patient(pathology,i+offset)).sort();
            await page.waitForFunction(expected => {
                const shown = Array.from(document.querySelectorAll('#cohortTableBody tr td:first-child'),c=>c.textContent.trim()).sort();
                return document.getElementById('kpiTotalPatients').textContent === String(expected.length)
                    && JSON.stringify(shown) === JSON.stringify(expected);
            },ids);
            const scoreColumn = await page.locator('#cohortTableBody tr td:nth-child(5)').allTextContents();
            const numbers = index === 'ASDAS' ? axial : das;
            const label = index === 'ASDAS' ? 'ASDAS-CRP' : index.replace('_','-');
            assert.deepEqual(scoreColumn.map(s=>s.trim()).sort(), groups[level].map(i=>label+' '+numbers[i].toFixed(2)).sort());
            const [file] = await Promise.all([page.waitForEvent('download'),page.click('#exportCohortBtn')]);
            const csv = readFileSync(await file.path(),'utf8').trim().split(/\r?\n/).slice(1);
            assert.deepEqual(csv.map(r=>r.split(',')[0]).sort(),ids);
            console.log('PASS',index,state,ids.join(','));
        }
        await choose('filterActivityState','Todos');
        await page.waitForFunction(n => document.getElementById('kpiTotalPatients').textContent === String(n),cases[pathology].length);
        if (index==='ASDAS') {
            assert.equal(await text('kpiRemissionLabel'),'Enfermedad Inactiva');
            assert.equal(await text('kpiHighActivityLabel'),'Actividad Muy Alta');
            await choose('filterActivityState','Actividad Muy Alta');
            await choose('filterActivityIndex','BASDAI');
            await page.waitForSelector('#filterActivityState + button:disabled');
            assert.equal(await page.inputValue('#filterActivityState'),'Todos');
        }
        for (const i of [0,1,4,7,8]) {
            const level = groups.findIndex(g=>g.includes(i));
            await openPatient(patient(pathology,i+offset));
            const expected = states[level];
            assert.equal(await text('patientStatusText'), expected);
            const prefix = index==='ASDAS' ? 'kpiASDAS' : 'kpiBASDAI';
            assert.equal(Number(await text(prefix+'Value')),(index==='ASDAS'?axial:das)[i]);
            assert.equal(await text(prefix+'Status'),expected);
        }
        console.log('PASS ficha',index);
    }
    assert.deepEqual(consoleErrors,[]);
    console.log('PASS consola limpia');
} finally { await browser.close(); server.close(); }
