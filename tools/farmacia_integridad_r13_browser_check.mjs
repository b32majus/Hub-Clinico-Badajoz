#!/usr/bin/env node
// Continuidad en el libro sintético.
// Solo datos sintéticos.

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';

const require = createRequire(import.meta.url);
const { ROOT, browser, server, base, page:original, context, consoleErrors } = await abrirPruebaFarmacia();
let page=original;
async function freshTab(count) {
    await page.close();
    page=await context.newPage();
    page.on('dialog',d=>d.accept());
    page.on('pageerror',err=>consoleErrors.push(err.message));
    page.on('console',m=>{ if(m.type()==='error' && !m.text().includes('Failed to load resource')) consoleErrors.push(m.text()); });
    page.setDefaultTimeout(12000);
    await page.route('https://**',route=>route.abort());
    await reload(count, 'Otra sesión sintética');
}
const XLSX = require('../vendor/sheetjs/xlsx.full.min.js');
const filename = 'PROMueve_FH_Continuidad_DEMO.xlsx';
const book = XLSX.read(require('fs').readFileSync(path.join(ROOT,'templates', filename)),{type:'buffer'});
page.setDefaultTimeout(10000);
await page.route('https://**', route=>route.abort());
page.on('pageerror', e => console.error(e.message));
const cip = 'DEMO-CIP-PRUEBA-101';
async function reload(count, name) {
    await page.goto(base+'farmacia_index.html');
    if(name) await page.fill('#fhNombreSesion',name);
    await page.setInputFiles(name?'#fhExcelSesion':'#inputExcelFarmacia',{name:filename,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(XLSX.write(book,{type:'array',bookType:'xlsx'}))});
    if(name) {await page.click('#gateConfirmBtn');await page.waitForSelector('#sessionGate',{state:'detached'});}
    await page.waitForFunction(n => window.FarmaciaDataImports?.getBridgeReadModel()?.events.length===n,count);
}
async function copy(count,follow=false,service='01_DERMA') {
    const status = follow ? '#fhSegExportBridgeRawStatus' : '#fhContinuidadEstado';
    await page.click(follow ? '#fhSegExportBridgeRawBtn' : '[data-fh-continuidad]');
    await page.waitForFunction(s=>/Copia lista|bloqueada|Revisa|Elige|copiad|No se pudo/i.test(document.querySelector(s).textContent),status);
    const message = await page.textContent(status);
    console.log(message);
    const tsv = await page.evaluate(()=>navigator.clipboard.readText());
    assert.ok(message.includes(service),message);
    const rows = tsv.replace(/\r?\n$/, '').split(/\r?\n/).map(s=>s.split('\t'));
    for (const cells of rows) assert.equal(cells.length,168);
    XLSX.utils.sheet_add_aoa(book.Sheets[service], rows,{origin:-1});
    await reload(count+1);
}
try {
    await page.goto(base+'farmacia_primera_visita.html');
    await page.waitForURL('**/farmacia_index.html');
    const author = 'Perfil Sintético R13';
    await reload(23, author);
    assert.equal(await page.textContent('#currentProfessional'),author);
    await page.goto(base+'farmacia_validacion.html');
    await page.selectOption('#fhServicioManual','derma');
    await page.selectOption('#fhPatologiaManual','Psoriasis');
    await page.fill('#fhManualCip',cip);
    await page.fill('#fhManualFarmaco','PRUEBA-A');
    assert.equal(await page.inputValue('#fhTipoValidacion'),'');
    await page.selectOption('#fhTipoValidacion','inicio_nuevo');
    await page.selectOption('#fhValEstado','pending');
    await page.fill('#fhValPendingReason','Pendiente de informe sintético');
    await page.fill('#fhValObservaciones','Prueba de conservación · 0');
    assert.equal(await page.inputValue('#fhManualFecha'),'');
    await page.click('#fhManualFechaHoy');
    const today = await page.evaluate(()=>new Date().toLocaleDateString('sv-SE'));
    assert.equal(await page.inputValue('#fhManualFecha'),today);
    await page.click('#fhValExportTxt');
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('Farmacéutico responsable: Perfil Sintético R13'));
    await copy(23);
    const validation=await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().events.find(e=>e.rows[0].canonical_row.identifier_value==='DEMO-CIP-PRUEBA-101').rows[0].canonical_row);
    assert.equal(validation.professional_display,author);
    assert.equal(validation.request_date,today);
    assert.equal(validation.validation_result,'pending');
    assert.equal(validation.validation_pending_reason,'Pendiente de informe sintético');
    assert.equal(validation.other_validation_observations,'Prueba de conservación · 0');
    assert.ok(validation.clinical_observations_json.some(o=>o.code==='estado_registro' && o.value==='pendiente'));
    assert.equal(validation.validated_drug_name,null);
    const idBefore = await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().identifiers.find(i=>i.identifier_value==='DEMO-CIP-PRUEBA-101').patient_id);
    await page.goto(base+'farmacia_primera_visita.html');
    await page.fill('#fhPvCip',cip);
    await page.press('#fhPvCip','Enter');
    await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,cip);
    await page.selectOption('#fhPvServicio','Dermatología');
    await page.selectOption('#fhPvPatologia','Psoriasis');
    assert.equal(await page.inputValue('#fhPvFecha'),'');
    await page.fill('#fhPvFarmaco','PRUEBA-B');
    const previousText = await page.evaluate(()=>navigator.clipboard.readText());
    const warning = page.waitForEvent('dialog');
    await page.click('#fhPvExportTxt');
    assert.match((await warning).message(), /fecha del acto farmacéutico/);
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()), previousText);
    console.log('PASS N31 N32 N36 fechas, sesión y bloqueo de copia sin fecha');
    await page.fill('#fhPvFecha','2026-12-26');
    await page.selectOption('#fhPvEstratificacion','Nivel 2');
    await page.selectOption('#fhPvInduccionRealizada','No');
    await page.selectOption('#fhPvProms','Sí');
    await page.press('#fhPvEvaPruritoRange','End');
    await page.press('#fhPvEvaPruritoRange','Home');
    await page.locator('input[name="dlqi_q1"]').nth(1).check();
    await page.click('#fhPvExportTxt');
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('DLQI incompleto (1/10'));
    assert.doesNotMatch(await page.evaluate(()=>navigator.clipboard.readText()), /DLQI total:|DLQI interpretación:/);
    await page.check('[name="dlqi_q7_a"][data-answer="Sin relación"]');
    await page.check('[name="dlqi_q9"][data-answer="1"]');
    await copy(24);
    await page.goto(base+'farmacia_seguimiento.html');
    await page.fill('#fhSegCip',cip);
    await page.press('#fhSegCip','Enter');
    await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,cip);
    const clip = ()=>page.evaluate(()=>navigator.clipboard.readText());
    assert.equal(await page.inputValue('#fhSegFecha'),'');
    await page.click('#fhSegExportTxt');
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('Dispensado en esta visita: No consta'));
    const untouched=await clip();
    for(const field of ['Movimiento terapéutico','Suspensión','Optimización','Fecha']) assert.ok(untouched.includes(field+': No consta'),field);
    await page.click('#fhSegFechaHoy');
    assert.equal(await page.inputValue('#fhSegFecha'),today);
    const blocked=async()=> {
        for(const id of ['#fhSegExportTxt','#fhSegExportBridgeRawBtn']) assert.ok(await page.isDisabled(id), id);
        assert.equal(await clip(),untouched);
    };
    for(const value of ['DEMO-CIP-OTRO-999','']) {
        await page.fill('#fhSegCip',value);
        await blocked();
        assert.ok(await page.isVisible('#fhSegCambioCip'));
        assert.ok(!await page.isVisible('#fhSegFecha'));
    }
    await page.fill('#fhSegCip',cip);
    assert.ok(await page.isVisible('#fhSegFecha'));
    console.log('PASS N28 cambio y retorno sin sobrescritura');
    await page.selectOption('#fhSegTipoRelacionTerapia','suspension');
    await page.selectOption('#fhSegSuspension','No');
    await blocked();
    await page.selectOption('#fhSegTipoRelacionTerapia','sin_cambios');
    await page.selectOption('#fhSegSuspension','Sí');
    await blocked();
    await page.selectOption('#fhSegMotivoSusp','Efecto adverso');
    await page.selectOption('#fhSegTipoRelacionTerapia','suspension');
    await page.selectOption('#fhSegOptimiza','No');
    await page.selectOption('#fhSegDispensado','no');
    await page.selectOption('#fhSegCambiaNivel','Sí');
    await page.selectOption('#fhSegNuevoNivel','Nivel 3');
    await page.fill('#fhSegObservacionesLinea','MARCADOR-SEG');
    await page.click('#fhSegExportTxt');
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('Nuevo nivel: Nivel 3'));
    const explicit=await clip();
    for(const text of ['Profesional: Perfil Sintético R13','Optimización: No','Dispensado en esta visita: No','Suspensión: Sí','Motivo suspensión: Efecto adverso']) assert.ok(explicit.includes(text),text);
    await page.fill('#fhSegFecha','2026-12-27');
    await page.press('#fhSegFecha','Tab');
    console.log(await page.textContent('#fhSegExportBridgeRawStatus'));
    assert.ok(await page.isEnabled('#fhSegExportBridgeRawBtn'),await page.textContent('#fhSegExportBridgeRawStatus'));
    await copy(25,true);
    const rows = await page.evaluate(c=>window.FarmaciaDataImports.getBridgeReadModel().events.filter(e=>e.rows[0].canonical_row.identifier_value===c).flatMap(e=>e.rows.map(r=>r.canonical_row)),cip);
    for(const row of rows) assert.equal(row.professional_display,author,row.row_role);
    const act=rows.find(r=>r.row_role==='followup_act');
    const line=rows.find(r=>r.line_observations==='MARCADOR-SEG');
    assert.equal(act.new_stratification_level,'Nivel 3');
    assert.ok(act.visit_general_observations.includes('Optimización ['+line.line_id+']: No'));
    assert.equal(line.suspension_status,'yes');
    assert.equal(line.suspension_reason,'Efecto adverso');
    assert.equal(line.therapeutic_movement_type,'suspension');
    assert.equal(line.dispensation_status,'not_dispensed');
    console.log('PASS N29 N30 N32 N33 Excel reabierto',rows.length);
    await page.goto(base+'farmacia_seguimiento.html');
    await page.fill('#fhSegCip',cip);
    await page.press('#fhSegCip','Enter');
    const levels = await page.textContent('#fhSegNivelesPrevios');
    assert.match(levels,/Nivel 2.*Nivel 3/);
    const history=await page.evaluate(pid=>{
        const m=window.FarmaciaDataImports.getBridgeReadModel();
        return {ref:m.patient_refs[pid],types:m.events.filter(e=>e.patient_id===pid).map(e=>e.event_type)};
    },idBefore);
    assert.deepEqual(history.types.sort(),['pharmacy_first_visit','pharmacy_followup','pharmacy_validation']);
    assert.match(history.ref,/^demo-ref-[a-f0-9]{32}$/);
    async function reopen(value) {
        await page.goto(base+'farmacia_primera_visita.html');
        await page.fill('#fhPvCip',value);
        await page.press('#fhPvCip','Enter');
        await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,value);
        assert.equal(await page.inputValue('#fhPvEstratificacion'),'Nivel 2');
        assert.equal(await page.inputValue('#fhPvInduccionRealizada'),'No');
    }
    await freshTab(26);
    await reopen(cip);
    await page.click('#fhPvExportTxt');
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('Profesional: Perfil Sintético R13'));
    console.log('PASS autoría original conservada con otro profesional');
    assert.ok(await page.locator('input[name="dlqi_q1"]').nth(1).isChecked());
    assert.ok(await page.isChecked('[name="dlqi_q7_a"][data-answer="Sin relación"]'));
    assert.ok(await page.isChecked('[name="dlqi_q9"][data-answer="1"]'));
    assert.equal(await page.textContent('#fhPvDlqiTotal'),'—');
    console.log('PASS R26 versión y respuestas 7 y 9 tras reabrir el libro');
    assert.equal(await page.inputValue('#fhPvEvaPruritoRangeRegistrado'),'1');
    assert.equal(await page.inputValue('#fhPvEvaPruritoRange'),'0');
    assert.notEqual(await page.inputValue('#fhPvEvaDolorRangeRegistrado'),'1');
    const previousClipboard=await page.evaluate(()=>navigator.clipboard.readText());
    await page.fill('#fhPvFarmaco','OTRA-PRUEBA');
    await page.click('[data-fh-continuidad]');
    assert.match(await page.textContent('#fhContinuidadEstado'),/ya tiene visitas/);
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),previousClipboard);
    console.log('PASS Psoriasis, identidad y bloqueo de segunda primera visita');
    await page.goto(base+'farmacia_primera_visita.html');
    for (const service of ['Oncología','Alergología','Otro']) {
        await page.selectOption('#fhPvServicio',service);
        assert.ok(await page.isVisible('#fhPvServicioAvisoRegistro'));
        assert.ok(await page.isDisabled('[data-fh-continuidad]'));
    }
    await page.goto(base+'farmacia_seguimiento.html');
    for (const service of ['Oncología','Alergología','Otro']) {
        await page.selectOption('#fhSegServicio',service);
        assert.ok(await page.isVisible('#fhSegServicioAvisoRegistro'));
        assert.ok(await page.isDisabled('#fhSegExportBridgeRawBtn'));
    }
    console.log('PASS N34 destinos reservados sin copia');
    assert.deepEqual(consoleErrors,[]);
    console.log('PASS R13');
    // Copia en memoria del mismo libro. Ningún cambio sobre la plantilla.
    const sheet=book.Sheets['01_DERMA'];
    const matriz=XLSX.utils.sheet_to_json(sheet,{header:1});
    const fila=matriz.findIndex(r=>r[matriz[0].indexOf('row_role')]==='"followup_act"');
    assert.ok(fila>0);
    const invalidos=[
        {answeredCount:1,complete:true,instrument:'EVA_DOLOR',value:11},
        {answeredCount:1,answers:[{item:1,response:'Mucho',score:2}],complete:true,instrument:'DLQI',value:24},
        {answeredCount:1,complete:true,instrument:'EVA_PRURITO',value:0}
    ];
    for (const [k,v] of [['proms_json',invalidos],['followup_proms_collection_status','yes']]) {
        const col=matriz[0].indexOf(k);
        assert.ok(col>=0);
        sheet[XLSX.utils.encode_cell({r:fila,c:col})]={t:'s',v:JSON.stringify(v)};
    }
    await freshTab(26);
    await page.waitForSelector('#fhPromsIncidencias',{state:'visible'});
    const aviso=await page.textContent('#fhPromsIncidencias');
    assert.ok(aviso.includes('01_DERMA, fila '+(fila+1)) && aviso.includes('EVA_DOLOR') && aviso.includes('DLQI'),aviso);
    const proyectados=await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().typed_rows.find(r=>r.row_role==='followup_act').proms_json);
    assert.deepEqual(proyectados,[invalidos[2]]);
    await page.goto(base+'farmacia_estadisticas.html');
    const descarga=page.waitForEvent('download');
    await page.click('#exportReportBtn');
    const csv=require('fs').readFileSync(await (await descarga).path(),'utf8').replaceAll('""','"');
    assert.ok(csv.includes('"instrument":"EVA_PRURITO","value":0'));
    assert.ok(!csv.includes('"instrument":"EVA_DOLOR","value":11') && !csv.includes('"instrument":"DLQI","value":24'));
    assert.deepEqual(consoleErrors,[]);
    console.log('PASS N38 libro, aviso, CSV y cero');
    // Simular un libro anterior a R26 en memoria, abrirlo desde cero y comprobar su conservación.
    const column = matriz[0].indexOf('proms_json');
    const old = matriz.findIndex(row => String(row[column]).includes('DLQI-D02-DEMO-1'));
    assert.ok(old > 0);
    const oldCell = sheet[XLSX.utils.encode_cell({r:old,c:column})];
    const items = JSON.parse(oldCell.v);
    const legacy = items.find(p => p.instrument === 'DLQI');
    delete legacy.instrumentVersion;
    oldCell.v = JSON.stringify(items);
    delete oldCell.w;
    await freshTab(26);
    await reopen(cip);
    assert.equal(await page.locator('input[data-dlqi-q]:checked').count(),0);
    assert.match(await page.textContent('#fhPvDlqiQuestions .dlqi-period'),/otra versión/);
    const historic = await page.evaluate(()=>{
        const data = window.FarmaciaPatientFlowRuntime.getCurrentPatient().firstVisitData.proms_json;
        return (typeof data === 'string' ? JSON.parse(data) : data).find(p=>p.instrument==='DLQI');
    });
    assert.deepEqual(historic, legacy);
    assert.deepEqual(consoleErrors,[]);
    console.log('PASS R26 DLQI sin versión conservado sin precargar la respuesta de sueño');

} finally {await browser.close();server.close();}
