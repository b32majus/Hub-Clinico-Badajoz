#!/usr/bin/env node
// Pruebas de identidad y destino. Solo plantillas sintéticas y controles visibles.
import { abrirFH, identificarFH, cargarLibroFH } from './lib/entrada_fh.mjs';
import historico from './lib/fh_historico.cjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';
const { ROOT, browser, server, base, context, page, consoleErrors } = await abrirPruebaFarmacia();
const XLSX = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const template = name => path.join(ROOT, 'templates', name + '.xlsx');
const current = template('PROMueve_FH_Continuidad_DEMO');
const previous = historico('PROMueve_FH_Caceres_Bridge_DEMO_pacientes.xlsx');
const cip = 'DEMO-CIP-DER-004';
const index = () => abrirFH(page, base + 'farmacia_index.html');
const select = (id, value) => page.selectOption('#fhSeg' + id, value);
const value = id => page.inputValue('#fhSeg' + id);
const clip = () => page.evaluate(() => navigator.clipboard.readText());
const book = () => XLSX.read(readFileSync(current), { type: 'buffer' });
const file = wb => ({name: 'SINTETICO.xlsx', mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from(XLSX.write(wb, {type:'array', bookType:'xlsx'}))});
const upload = async source => {
    await page.setInputFiles('#inputExcelFarmacia', source);
    await page.waitForFunction(() => !document.querySelector('#inputExcelFarmacia').files.length);
};
const columns = () => page.evaluate(() => window.FarmaciaDataImports.getBridgeReadModel()?.metadata.header_column_count);
const active = () => page.evaluate(() => !!window.FarmaciaPatientFlowRuntime.getCurrentPatient());
const button = '#fhSegExportBridgeRawBtn';
const status = () => page.textContent('#fhSegExportBridgeRawStatus');
const card = '#fhSegLineCards input[type=checkbox]';
async function open() {
    await abrirFH(page, base + 'farmacia_seguimiento.html');
    await page.fill('#fhSegCip', cip);
    await page.press('#fhSegCip', 'Enter');
    await select('Servicio', 'Dermatología');
    await select('Patologia', 'Psoriasis');
    await page.fill('#fhSegFecha', '2026-12-26');
    await page.press('#fhSegFecha', 'Tab');
}
async function copy() {
    assert.ok(await page.isEnabled(button), await status());
    await page.click(button);
    await page.waitForFunction(() => document.getElementById('fhSegExportBridgeRawStatus').textContent.includes('copiadas'));
    const rows = (await clip()).split(/\r?\n/).filter(Boolean).map(line => line.split('\t'));
    assert.equal(rows[0].length, 168);
    return rows;
}
page.setDefaultTimeout(7500);
page.removeAllListeners('dialog');
let accept = true;
const prompts = [];
page.on('dialog', d => {
    prompts.push(d.message());
    return accept || d.type() === 'alert' ? d.accept() : d.dismiss();
});
try {
    await context.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    await index();
    await upload(current);
    assert.equal(await columns(), 168);
    await open();
    assert.ok(await page.isChecked(card));
    accept = false;
    await select('Patologia', 'Dermatitis atópica');
    assert.equal(await value('Patologia'), 'Psoriasis');
    assert.ok(await page.isChecked(card));
    accept = true;
    await select('Patologia', 'Dermatitis atópica');
    assert.equal(await page.isChecked(card), false);
    assert.ok(await page.isDisabled(button));
    assert.match(await status(), /seleccionar/);
    await select('Servicio', 'Digestivo');
    await select('Patologia', 'Enfermedad de Crohn');
    await page.check(card);
    assert.ok(await page.isDisabled(button), await status());
    await select('Servicio', 'Dermatología');
    await select('Patologia', 'Psoriasis');
    await page.check(card);
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>!document.querySelector('#fhSegExportBridgeRawBtn')?.disabled);
    assert.equal(await value('Fecha'), '2026-12-26');
    assert.equal(await value('Patologia'), 'Psoriasis');
    assert.ok(await page.isChecked(card));
    const rows = await copy();
    const again = await copy();
    assert.deepEqual(rows, again, 'El reintento conserva todas las celdas, incluida la marca de registro');
    assert.ok(rows[0][154]);
    const before = await clip();
    await select('Servicio', 'Digestivo');
    assert.equal(await value('Servicio'), 'Dermatología');
    assert.equal(await value('Patologia'), 'Psoriasis');
    assert.match(prompts.at(-1), /copia en curso/);
    await select('Patologia', 'Dermatitis atópica');
    assert.equal(await value('Patologia'), 'Psoriasis');
    assert.equal(await clip(), before);
    accept = false;
    await page.fill('#fhSegObservacionesLinea','Nota sintética modificada');
    await page.press('#fhSegObservacionesLinea','Tab');
    await page.click(button);
    await page.waitForFunction(()=>/bloqueada/i.test(document.getElementById('fhSegExportBridgeRawStatus').textContent));
    assert.equal(await clip(), before, 'La revisión cancelada debe conservar el original');
    accept = true;
    console.log('PASS cambio antes y después, cancelación, línea de otro servicio y repetición');
    await index();
    accept = false;
    await page.click('#btnQuitarLibroFarmacia');
    assert.equal(await columns(), 168);
    assert.ok(await active());
    await upload(current);
    assert.equal(await columns(), 168);
    assert.ok(await active());
    assert.match(await page.textContent('#estadoCargaFarmacia'), /cancelado/i);
    console.log('PASS cancelar retirada y sustitución con cambios pendientes');
    accept = true;
    const invalid = book();
    invalid.Sheets.FH_DEMO_REFERENCIAS.D2.v = 'invalida';
    await upload(file(invalid));
    assert.equal(await columns(), 168);
    assert.ok(await active());
    await upload(previous);
    assert.equal(await columns(), 168);
    assert.ok(await active());
    assert.match(await page.textContent('#estadoCargaFarmacia'), /168 columnas/);
    assert.equal(await clip(), before);
    console.log('PASS rechazo de libro inválido y 154 sin alterar la sesión');
    await upload(current);
    await open();
    const first = await copy();
    await index();
    const changed = book();
    const refs = changed.Sheets.FH_DEMO_REFERENCIAS;
    const key = Object.keys(refs).find(k => k.startsWith('C') && refs[k].v === cip);
    refs['D' + key.slice(1)].v = 'demo-ref-' + 'e'.repeat(32);
    await upload(file(changed));
    assert.ok(!(await active()));
    await open();
    const second = await copy();
    assert.notEqual(first[0][154], second[0][154]);
    assert.notEqual(first[0][155], second[0][155]);
    assert.equal(JSON.parse(second[0][155]), 'demo-ref-' + 'e'.repeat(32));
    console.log('PASS Dos libros de 168 con referencias distintas');
    await page.click('#fhSegCloseCopied');
    await page.waitForURL('**/farmacia_index.html');
    assert.ok(!(await active()));
    await open();
    assert.notEqual((await copy())[0][154], second[0][154]);
    const saved = await clip();
    await index();
    await page.click('#btnQuitarLibroFarmacia');
    assert.equal(await columns(), undefined);
    assert.ok(!(await active()));
    await page.waitForSelector('#fhExcelSesion');
    assert.ok(await page.isDisabled('#gateConfirmBtn'));
    assert.equal(await clip(), saved);
    assert.ok(await page.locator('#fhNombreSesion').evaluate(el=>el.readOnly));
    await page.setInputFiles('#fhExcelSesion', 'templates/PROMueve_FH_Continuidad_DEMO.xlsx');
    await page.click('#gateConfirmBtn');
    await page.waitForSelector('#sessionGate', {state:'detached'});
    assert.ok(!(await active()));
    console.log('PASS acto nuevo, retirada sin identidad residual ni cambio del portapapeles');
    const two = book();
    const sheet = two.Sheets['01_DERMA'];
    const table = XLSX.utils.sheet_to_json(sheet, {header: 1, defval: ''});
    const pos = table.findIndex(row => row[19] === JSON.stringify(cip) && row[9] === '"followup_line"');
    assert.ok(pos > 0);
    const line = table[pos];
    line[11] = '2';
    const extra = line.slice();
    extra[10] = '2';
    extra[32] = '"treatment-syn-b"';
    extra[33] = '"line-syn-b"';
    extra[8] = JSON.stringify(JSON.parse(line[7]) + '::followup_line::line-syn-b');
    extra[97] = '"additional"';
    extra[98] = 'FALSE';
    extra[101] = '"Línea sintética B"';
    extra[104] = '';
    table.splice(pos + 1, 0, extra);
    two.Sheets['01_DERMA'] = XLSX.utils.aoa_to_sheet(table);
    await index();
    await upload(file(two));
    assert.equal(await columns(), 168, await page.textContent('#estadoCargaFarmacia'));
    await open();
    const boxes = page.locator(card);
    assert.equal(await boxes.count(), 2);
    await boxes.first().check();
    await boxes.last().check();
    await select('Patologia', 'Dermatitis atópica');
    assert.equal(await page.locator(card + ':checked').count(), 0);
    assert.ok(await page.isDisabled(button));
    await boxes.last().check();
    const selection = await copy();
    assert.ok(selection.some(row => row[33] === extra[33]));
    assert.ok(!selection.some(row => row[33] === line[33]));
    await boxes.first().check();
    assert.ok(await page.isDisabled(button), await status());
    console.log('PASS dos líneas, reselección explícita de una y bloqueo del cambio tras copiar');
    await comprobarHojaPendiente();
    assert.deepEqual(consoleErrors, []);
} catch (error) {
    console.error(await page.locator('#fhSegExportBridgeRawStatus').allTextContents(), prompts.slice(-3), consoleErrors.slice(-3));
    throw error;
} finally {
    await browser.close();
    server.close();
}

// PREP-08B. Una transferencia y tres consumidores. La pestaña empieza sin sesión.
// Las dos cargas parten de la misma plantilla, sin escribir un libro en disco.
async function comprobarHojaPendiente() {
    const tab = await context.newPage();
    tab.setDefaultTimeout(10000);
    const dialogs = [];
    tab.on('dialog', async d => {
        dialogs.push({ type: d.type(), message: d.message() });
        await d.accept();
    });
    tab.on('pageerror', e => consoleErrors.push(String(e)));
    tab.on('console', m => {
        if (m.type() === 'error' && !m.text().includes('Failed to load resource')) consoleErrors.push(m.text());
    });
    const inicio = () => tab.goto(base + 'farmacia_index.html');
    const clipboard = () => tab.evaluate(() => navigator.clipboard.readText());
    const pendiente = () => tab.evaluate(() => window.FarmaciaContinuidad.leerPendiente());
    const destino = () => tab.evaluate(() => {
        const fc = window.FarmaciaContinuidad;
        return fc.estadoPendienteEnLibro(fc.leerPendiente(), window.FarmaciaDataImports.getBridgeReadModel());
    });
    const copiar = '[data-fh-continuidad]';
    const aviso = tab.locator('#fhContinuidadEstado');
    const bloqueo = /Copia bloqueada.*03_DIGESTIVO.*01_DERMA.*No vuelvas a pegarlo/;
    async function visita(primera, fecha, seguimiento = cip) {
        const id = primera ? 'DEMO-CIP-DER-002' : seguimiento;
        const prefix = primera ? '#fhPv' : '#fhSeg';
        await tab.goto(base + (primera ? 'farmacia_primera_visita.html' : 'farmacia_seguimiento.html'));
        await tab.fill(prefix + 'Cip', id);
        await tab.press(prefix + 'Cip', 'Enter');
        await tab.waitForFunction(c => window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value === c, id);
        await tab.selectOption(prefix + 'Servicio', 'Dermatología');
        await tab.selectOption(prefix + 'Patologia', 'Psoriasis');
        await tab.fill(prefix + 'Fecha', fecha);
        await tab.press(prefix + 'Fecha', 'Tab');
        if (primera) await tab.fill('#fhPvFarmaco', 'PRUEBA-08B');
    }
    async function validar() {
        await tab.goto(base + 'farmacia_validacion.html');
        await tab.selectOption('#fhServicioManual', 'derma');
        await tab.selectOption('#fhPatologiaManual', 'Psoriasis');
        await tab.fill('#fhManualCip', 'DEMO-CIP-PREP08B-003');
        await tab.fill('#fhManualFarmaco', 'PRUEBA-08B');
        await tab.selectOption('#fhTipoValidacion', 'inicio_nuevo');
        await tab.selectOption('#fhValEstado', 'pending');
        await tab.fill('#fhManualFecha', '2026-12-29');
        await tab.fill('#fhValPendingReason', 'Informe sintético');
    }
    try {
        await inicio();
        await identificarFH(tab, current);
        await visita(false, '2026-12-27');
        await tab.click(button);
        await tab.locator('#fhSegExportBridgeRawStatus').filter({ hasText: /copiadas.*01_DERMA/ }).waitFor();
        const original = await clipboard();
        const tsv = original.replace(/\r\n/g, '\n').replace(/\n$/, '');
        const cells = tsv.split('\n').map(line => line.split('\t'));
        assert.equal(cells.length, 2);
        assert.ok(cells.every(row => row.length === 168));
        const first = await pendiente();
        assert.equal(first.form, 'followup');
        assert.ok(first.tsv === tsv, 'El pendiente debe coincidir con la copia completa');
        async function recargar(hoja) {
            const wb = book();
            XLSX.utils.sheet_add_aoa(wb.Sheets[hoja], cells, { origin: -1 });
            await inicio();
            await cargarLibroFH(tab, file(wb));
        }
        await recargar('03_DIGESTIVO');
        for (const pantalla of ['Validación', 'Primera visita', 'Seguimiento']) {
            if (pantalla === 'Validación') await validar();
            else await visita(pantalla === 'Primera visita', '2026-12-28', 'DEMO-CIP-DER-006');
            assert.equal(await destino(), 'wrong_sheet', pantalla);
            dialogs.length = 0;
            if (pantalla === 'Seguimiento') {
                assert.ok(await tab.isEnabled(button), await tab.textContent('#fhSegExportBridgeRawStatus'));
                await tab.click(button);
                assert.deepEqual(dialogs.map(d => d.type), ['alert']);
                assert.match(dialogs[0].message, bloqueo);
            } else {
                await tab.click(copiar);
                await aviso.filter({ hasText: bloqueo }).waitFor();
                assert.equal(dialogs.length, 0, 'No debe proponer descartar ni confirmar otra copia');
            }
            assert.ok((await clipboard()) === original, 'Debe conservar el portapapeles íntegro');
            const actual = await pendiente();
            assert.ok(actual?.source === first.source && actual?.tsv === tsv, 'Debe conservar el acto y su contenido');
            console.log('PASS destino incorrecto y copia conservada en ' + pantalla);
        }
        // Con la propia línea en la hoja equivocada se bloquea antes del clic.
        // Comparamos la misma fecha, indicación y selección con el libro corregido.
        async function mismoPaciente() {
            await visita(false, '2026-12-28', cip);
            const selected = await tab.locator('#fhSegLineCards input:checked').evaluateAll(nodes => nodes.map(n => n.value));
            assert.ok(selected.length > 0);
            assert.deepEqual(selected, first.selected_line_ids);
        }
        await mismoPaciente();
        const estado = tab.locator('#fhSegExportBridgeRawStatus');
        await estado.filter({ hasText: /La línea seleccionada figura en otra hoja o indicación/ }).waitFor();
        assert.ok(await tab.isDisabled(button));
        assert.equal(await destino(), 'wrong_sheet');
        const retenido = await pendiente();
        assert.ok(retenido?.source === first.source && retenido?.tsv === tsv, 'La línea en conflicto debe conservar su copia');
        assert.ok((await clipboard()) === original);
        console.log('PASS mismo paciente con la línea en otra hoja: aviso antes del clic y copia conservada');

        await recargar('01_DERMA');
        await validar();
        assert.equal(await destino(), 'match');
        dialogs.length = 0;
        await tab.click(copiar);
        await aviso.filter({ hasText: /Copia lista.*01_DERMA/ }).waitFor();
        assert.deepEqual(dialogs.map(d => d.type), ['confirm']);
        assert.match(dialogs[0].message, /Crear paciente ficticio/);
        assert.equal((await pendiente()).form, 'validation');
        const nueva = await clipboard();
        assert.ok(nueva !== original);
        console.log('PASS destino corregido y una sola confirmación ordinaria');

        await mismoPaciente();
        await tab.locator(button + ':enabled').waitFor();
        assert.doesNotMatch(await estado.innerText(), /Copia no disponible/);
        assert.ok((await clipboard()) === nueva);
        assert.equal((await pendiente()).form, 'validation');
        console.log('PASS misma línea y paciente habilitados tras corregir la hoja, sin repetir el pegado');
    } finally {
        await tab.close();
    }
}
