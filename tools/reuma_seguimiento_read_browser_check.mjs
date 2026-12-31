// Seguimiento R17. Libro demo de solo lectura y entrada por Inicio.
// Los fallos de puerto se simulan únicamente en las dos pruebas negativas.
// Las reglas históricas D2/D3 se prueban en la transformación, separadas de la UI.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';

const require = createRequire(import.meta.url);
const X = require('../vendor/sheetjs/xlsx.full.min.js');
const R = require('../modules/reumaR17.js');
const file = fileURLToPath(new URL('../data/ReumaNEXus_R17_DEMO.xlsx', import.meta.url));
const book = X.read(readFileSync(file), { type: 'buffer' });
const rows = R.inspeccionar(X, book, { disperso: true }).filas.ESPA;
const f = rows.find(row => row.Fecha_Visita === '2026-12-26');
assert.ok(f && f.Med_1_Prescrito_Farmaco && f.Peso && f.Sexo && f.Nombre_Paciente);
const cip = f.ID_Paciente;
const visits = rows.filter(row => row.ID_Paciente === cip);
assert.ok(visits.length > 1 && visits.every(row => row.Fecha_Visita <= f.Fecha_Visita));
const html = readFileSync(new URL('../seguimiento.html', import.meta.url), 'utf8');
const port = html.indexOf('scripts/reuma_patient_read_port.js?v=');
assert.ok(port >= 0 && port < html.indexOf('scripts/script_seguimiento.js'));
console.log('PASS S1 puerto versionado antes del consumidor');

const { page, context, browser, server, base } = await abrirPruebaFarmacia();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const cards = page.locator('#reuMedicacion .t2card:has([data-accion="Mantener"]) .t2head strong');
const name = page.locator('#nombrePaciente');
const id = page.locator('#idPaciente');
async function openId(value) {
    await page.goto(base + 'seguimiento.html?id=' + encodeURIComponent(value) + '&patologia=espa');
    await page.waitForFunction(v => document.querySelector('#idPaciente')?.value === v, value);
}
async function emptyPatient(editable) {
    assert.equal(await name.inputValue(), '');
    assert.equal(await name.isEditable(), editable);
    assert.equal(await cards.count(), 0);
    assert.equal(await page.inputValue('#peso'), '');
    assert.equal(await page.inputValue('#imc'), '');
    assert.equal(await page.locator('[data-referencia-previa]').filter({hasText:'26/12/2026'}).count(), 0);
}
try {
    page.setDefaultTimeout(7500);
    await context.route('https://**', route => route.abort());
    await page.goto(base + 'reuma_index.html');
    await page.setInputFiles('#gateExcelInput', file);
    await page.waitForSelector('#gateStepSelect:not(.hidden)');
    await page.selectOption('#gateProfessionalSelect', { index: 1 });
    await page.click('#gateConfirmBtn');
    await page.waitForSelector('#sessionGate', { state: 'hidden' });
    await page.fill('#patientId', cip);
    await page.locator('.nx-sugerencias__opcion[data-id="' + cip + '"]:visible').first().click();
    await page.click('#quickViewSeguimientoLink');
    await page.locator('.collapsible-header').filter({hasText:'Tratamiento y Plan'}).click();
    await cards.filter({hasText:f.Med_1_Prescrito_Farmaco}).first().waitFor({state:'visible'});
    assert.equal(await id.inputValue(), cip);
    assert.equal(await name.inputValue(), f.Nombre_Paciente);
    assert.equal(await name.isEditable(), false);
    assert.equal(await page.inputValue('#sexoPaciente'), f.Sexo);
    assert.equal(await page.inputValue('#diagnosticoPrimario'), 'espa');
    assert.equal((await page.innerText('#patologiaHighlight')).trim(), 'EspA');
    for (const field of ['peso', 'imc', 'talla']) assert.equal(await page.inputValue('#' + field), '');
    await page.locator('.collapsible-header').filter({hasText:'Síntomas y Medidas'}).click();
    const ref = page.locator('[data-referencia-previa]:visible').filter({hasText:'Peso'}).first();
    await ref.waitFor({state:'visible'});
    assert.match(await ref.innerText(), /26\/12\/2026/);
    assert.ok((await ref.innerText()).includes(f.Peso));
    assert.deepEqual(errors, []);
    console.log('PASS S2 R17 multivisita, identidad, medicación y constantes previas');

    // Contrato histórico sin reutilizar selectores retirados ni suponer un ancho de exportación.
    const cases = [
        ['', '2026-01-10', '', ''], ['No', '2026-01-10', 'No', ''],
        ['ACT-B', '', 'ACT-B', ''], ['ACT-B', '10/01/2026', 'ACT-B', '2026-01-10'],
        ['ACT-B', '2026-01-10', 'ACT-B', '2026-01-10'], ['ACT-B', '2026-02-30', 'ACT-B', ''],
        ['ACT-B', '01-10-2026', 'ACT-B', '']
    ];
    for (const [tx, date, expected, iso] of cases) {
        const actual = await page.evaluate(([t, d]) => {
            const old = { Tratamiento_Actual:'PREV-A', Fecha_Inicio_Tratamiento:'2025-01-15' };
            const last = { Biologico:'PLAN-C', Fecha_Inicio_Tratamiento:d, Fecha_Visita:'2026-12-26' };
            if (t) last.Tratamiento_Actual = t;
            const data = buildPrefillPayload({patientId:'SYN', source:'port', baseRecord:old,
                history:{latestVisit:last, allVisits:[last, old]}, patologiaParam:'espa'});
            return [data.tratamientoActual, toIsoDateInputValue(data.fechaInicioTratamiento)];
        }, [tx, date]);
        assert.deepEqual(actual, [expected, iso]);
    }
    console.log('PASS D2/D3 siete combinaciones de origen y fecha');

    await page.addInitScript(() => {
        const status = new URL(location.href).searchParams.get('estadoPrueba');
        if (!status) return;
        const double = {
            listPatients: async () => ({status:'ok', patients:[]}),
            resolvePatient: async () => ({status:'not_found'}),
            readPatientBundle: async () => ({status, error_code:'prueba_' + status})
        };
        const api = {getPort:() => double, create:() => double};
        Object.defineProperty(window, 'ReumaPatientReadPort', { configurable:true, get:() => api, set:() => {} });
    });
    for (const [status, message] of [
        ['unavailable', 'No hay datos cargados. Carga el Excel para consultar pacientes.'],
        ['error', 'No se pudo consultar los datos del paciente. Inténtalo de nuevo.']
    ]) {
        errors.length = 0;
        await page.goto(base + 'seguimiento.html?id=' + encodeURIComponent(cip) + '&patologia=espa&estadoPrueba=' + status);
        await page.getByRole('alert').filter({hasText:message}).first().waitFor({state:'visible', timeout:3000});
        assert.equal(await id.inputValue(), cip);
        await emptyPatient(false);
        assert.deepEqual(errors, ['[Seguimiento] ' + message]);
        console.log('PASS puerto ' + status + ', aviso visible sin identidad fabricada');
    }
    errors.length = 0;
    await openId('ESP-2099-999');
    await emptyPatient(true);
    assert.equal(await id.isEditable(), false);
    await name.fill('Nombre sintético');
    assert.equal(await name.inputValue(), 'Nombre sintético');
    assert.deepEqual(errors, []);
    console.log('PASS S3 cambio a CIP desconocido, sin arrastre y con nombre editable');

    console.log('REUMA-SEGUIMIENTO-READ-BROWSER: PASS');
} finally {
    await browser.close();
    server.close();
}
