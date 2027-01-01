// R29. Recorridos de Farmacia con controles visibles y portapapeles real.
// La plantilla sintética se modifica en memoria. Cada relectura abre otra sesión.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';

const xlsx = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
const book = xlsx.read(readFileSync(new URL('../templates/PROMueve_FH_Continuidad_DEMO.xlsx', import.meta.url)));
const sheet = book.Sheets['01_DERMA'];
const headers = xlsx.utils.sheet_to_json(sheet, {header: 1})[0];
const {browser, server, base, consoleErrors} = await abrirPruebaFarmacia();
const dialogs = [];
let page, accept = true, reason = '';
const input = key => page.locator('#fhPv' + key);
const fill = async (key, value) => {
    await input(key).fill(value);
    await input(key).press('Tab');
};
const choose = (key, value) => input(key).selectOption(value);
const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
const open = name => page.goto(base + 'farmacia_' + name + '.html');
async function session(author) {
    if (page) await page.context().close();
    const context = await browser.newContext({permissions: ['clipboard-read','clipboard-write']});
    page = await context.newPage();
    page.setDefaultTimeout(18000);
    await page.route('https://**', route => route.abort());
    page.on('pageerror', e => consoleErrors.push(String(e)));
    page.on('console', m => {
        if (m.type() === 'error' && !m.text().includes('Failed to load resource')) consoleErrors.push(m.text());
    });
    page.on('dialog', d => {
        dialogs.push(d.message());
        if (!accept) return d.dismiss();
        return d.type() === 'prompt' ? d.accept(reason) : d.accept();
    });
    await open('index');
    await page.fill('#fhNombreSesion', author);
    await page.setInputFiles('#fhExcelSesion', {
        name: 'R29.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        buffer: Buffer.from(xlsx.write(book, {type: 'buffer', bookType: 'xlsx'}))
    });
    await page.click('#gateConfirmBtn');
    await page.waitForSelector('#sessionGate', {state:'detached'});
}
async function visit(cip, key = 'Enter') {
    await open('primera_visita');
    await input('Cip').fill(cip);
    await input('Cip').press(key);
    if (key === 'Enter') await page.waitForFunction(value => document.getElementById('fhPvCip').value === value &&
        (document.getElementById('fhPvCipSearchNotice')?.offsetWidth || document.getElementById('fhPvFarmaco').value), cip);
}
async function copy(selector) {
    const before = await clipboard();
    await page.click(selector);
    await page.waitForFunction(async previous => (await navigator.clipboard.readText()) !== previous, before);
    return clipboard();
}
async function blocked(pattern, selector = '#fhPvExportTxt') {
    const before = await clipboard();
    dialogs.length = 0;
    await page.click(selector);
    assert.match(dialogs.join(' '), pattern);
    assert.equal(await clipboard(), before);
}
async function row() {
    const tsv = await copy('[data-fh-continuidad]');
    const cells = tsv.replace(/\r?\n$/, '').split('\t');
    assert.equal(cells.length, headers.length);
    xlsx.utils.sheet_add_aoa(sheet, [cells], {origin: -1});
    return Object.fromEntries(headers.map((h,i) => [h,cells[i]]));
}
const cip = 'DEMO-CIP-R29-001';
const second = 'DEMO-CIP-R29-002';
const note = () => copy('#fhPvExportTxt');
try {
    await session('Prueba FH A');
    await visit(cip);
    await choose('Servicio', 'Dermatología');
    await choose('Patologia', 'Psoriasis');
    await fill('Farmaco', 'PRODUCTO-A');
    await fill('Fecha', '2099-12-31');
    await blocked(/fecha del acto/);
    await blocked(/fecha del acto/, '[data-fh-continuidad]');
    await fill('Fecha', '2026-12-24');
    await fill('Dosis', 'DOSIS-A');
    await choose('InduccionRealizada', 'Sí');
    await fill('Farmaco', 'PRODUCTO-B');
    assert.equal(await input('InduccionRealizada').inputValue(), '');
    await fill('Dosis', 'DOSIS-B');
    await choose('Via', 'IV');
    await fill('Farmaco', 'PRODUCTO-C');
    for (const id of ['Dosis','Via','InduccionRealizada']) assert.equal(await input(id).inputValue(), '');
    if (await input('DescartarValoresAnteriores').isVisible()) await input('DescartarValoresAnteriores').click();
    await choose('Proms','Sí');
    await blocked(/PROM basales/);
    const q1 = page.locator('input[name="dlqi_q1"]').nth(1);
    const q7 = page.locator('input[name="dlqi_q7_a"]').nth(1);
    await q1.check();
    await q7.check();
    accept = false;
    await blocked(/pregunta 7/);
    assert.ok(await q7.isChecked());
    await choose('Proms','No');
    assert.equal(await input('Proms').inputValue(), 'Sí');
    await choose('Patologia','Otra');
    assert.equal(await input('Patologia').inputValue(), 'Psoriasis');
    assert.ok(await q1.isChecked());
    accept = true;
    await choose('Patologia','Otra');
    assert.notEqual(await input('Proms').inputValue(), 'Sí');
    await blocked(/indicación/);
    await fill('PatologiaOtro','INDICACION-R29');
    const literal = 'NO semanal, pendiente de revisar';
    await choose('Pauta', 'OTRO');
    await fill('PautaOtro', literal);
    dialogs.length = 0;
    const text = await note();
    assert.match(text, /Patología: INDICACION-R29/);
    assert.ok(text.includes(literal));
    assert.doesNotMatch(text, /DOSIS-[AB]|SES_PSOR|L40\.0/);
    assert.equal(dialogs.length, 1, 'Solo el aviso de copia ya existente');
    const saved = await row();
    assert.equal(saved.line_schedule_code, '"OTRO"');
    assert.equal(saved.line_schedule_other_text, JSON.stringify(literal));
    assert.equal(saved.first_visit_date, '"2026-12-24"');
    assert.ok(!saved.pathology_code && !saved.pathology_cie10_code);
    await session('Prueba FH B');
    await visit(cip);
    assert.equal(await input('PatologiaOtro').inputValue(), 'INDICACION-R29');
    assert.equal(await input('PautaOtro').inputValue(), literal);
    assert.match(await note(), /Profesional: Prueba FH A/);
    await fill('Notas', 'EDICIÓN-B');
    await blocked(/informe original/);
    await open('seguimiento');
    await page.fill('#fhSegCip', cip);
    await page.press('#fhSegCip','Enter');
    await page.waitForFunction(() => document.getElementById('fhSegFechaInicio').value === '2026-12-24');
    assert.equal(await page.inputValue('#fhSegPatologiaOtro'), 'INDICACION-R29');
    // FH-30B.1: el literal conserva su representación en el control de pauta.
    assert.equal(await page.inputValue('#fhSegPautaActual'), 'OTRO');
    assert.equal(await page.inputValue('#fhSegPautaActualOtro'), literal);
    assert.ok(await page.locator('#fhSegPautaActualOtro').isVisible());
    console.log('PASS cambio de fármaco, PROM parcial, literal, fecha, autoría y Seguimiento');

    await session('Validación FH');
    await open('validacion');
    await page.selectOption('#fhOrigenEntrada','manual_farmacia');
    await page.selectOption('#fhServicioManual','derma');
    await page.selectOption('#fhPatologiaManual','Psoriasis');
    await page.fill('#fhManualCip',second);
    await page.fill('#fhManualFecha','2026-12-08');
    await page.fill('#fhManualFarmaco','PRODUCTO-V');
    await page.fill('#fhManualDosis','DOSIS-V');
    await page.selectOption('#fhTipoValidacion','inicio_nuevo');
    await page.click('#btnValidateRequestedSame');
    await page.selectOption('#fhValEstado','validated');
    await row();
    await session('Visita FH');
    await visit(second);
    await page.waitForFunction(() => document.getElementById('fhPvFarmaco').value === 'PRODUCTO-V');
    await fill('Fecha','2026-01-03');
    accept = false;
    await blocked(/retrospectivo/);
    accept = true;
    await blocked(/retrospectivo/);
    reason = 'Registro de una visita previa R29';
    assert.ok((await note()).includes(reason));
    dialogs.length = 0;
    const retro = await row();
    assert.equal(retro.first_visit_date, '"2026-01-03"');
    assert.doesNotMatch(JSON.stringify(retro), /validacion_origen_fh/);
    assert.ok(JSON.stringify(retro).includes(reason));
    assert.doesNotMatch(dialogs.join(' '), /retrospectivo/);
    assert.deepEqual(consoleErrors, []);
    console.log('PASS cancelación, motivo obligatorio y visita retrospectiva independiente');
} finally {
    await browser.close();
    server.close();
}
