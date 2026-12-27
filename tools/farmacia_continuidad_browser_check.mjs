#!/usr/bin/env node
// Continuidad en el libro sintético.
// Solo datos sintéticos.

import { abrirFH } from './lib/entrada_fh.mjs';
import { identificarFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';

const require = createRequire(import.meta.url);
const { ROOT, browser, server, base, page:original, context, consoleErrors } = await abrirPruebaFarmacia();
let page=original;
const dialogs=[];
page.on('dialog',d=>dialogs.push(d.message()));
async function freshTab(count) {
    await page.close();
    page=await context.newPage();
    page.on('dialog',d=>d.accept());
    page.on('pageerror',err=>consoleErrors.push(err.message));
    page.on('console',m=>{ if(m.type()==='error' && !m.text().includes('Failed to load resource')) consoleErrors.push(m.text()); });
    page.setDefaultTimeout(12000);
    await page.route('https://**',route=>route.abort());
    await reload(count);
}
const XLSX = require('../vendor/sheetjs/xlsx.full.min.js');
const filename = 'PROMueve_FH_Continuidad_DEMO.xlsx';
const book = XLSX.read(require('fs').readFileSync(path.join(ROOT,'templates', filename)),{type:'buffer'});
page.setDefaultTimeout(10000);
await page.route('https://**', route=>route.abort());
page.on('pageerror', e => console.error(e.message));
const cip = 'DEMO-CIP-PRUEBA-101';
async function reload(count) {
    await abrirFH(page, base+'farmacia_index.html');
    await page.setInputFiles('#inputExcelFarmacia',{name:filename,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(XLSX.write(book,{type:'array',bookType:'xlsx'}))});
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
    assert.ok(await page.isDisabled('#gateConfirmBtn'));
    await identificarFH(page);
    await reload(23);
    await abrirFH(page, base+'farmacia_validacion.html');
    await page.selectOption('#fhServicioManual','derma');
    await page.selectOption('#fhPatologiaManual','Psoriasis');
    await page.fill('#fhManualCip',cip);
    await page.fill('#fhManualFarmaco','PRUEBA-A');
    await page.selectOption('#fhTipoValidacion','inicio_nuevo');
    await page.selectOption('#fhValEstado','denied');
    await page.fill('#fhManualFecha','2026-12-01');
    await page.fill('#fhValMotivo','MOTIVO DEMO');
    const beforeDenied=await page.evaluate(()=>navigator.clipboard.readText());
    await page.click('[data-fh-continuidad]');
    assert.match(await page.textContent('#fhContinuidadEstado'),/No se valida tratamiento/);
    assert.ok(await page.locator('#fhValidatedTreatmentRelation').evaluate(e=>e===document.activeElement));
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),beforeDenied);
    await page.fill('#fhValMotivo','');
    await page.selectOption('#fhTipoValidacion','inicio_nuevo');
    await page.selectOption('#fhValEstado','pending');
    await page.fill('#fhValPendingReason','Pendiente de informe sintético');
    await page.fill('#fhValObservaciones','Prueba de conservación · 0');
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>document.querySelector('#fhValObservaciones')?.value==='Prueba de conservación · 0');
    assert.equal(await page.inputValue('#fhManualCip'),cip);
    assert.equal(await page.inputValue('#fhPatologiaManual'),'Psoriasis');
    assert.ok(await page.isVisible('#fhValEstado'));
    await copy(23);
    const validation=await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().events.find(e=>e.rows[0].canonical_row.identifier_value==='DEMO-CIP-PRUEBA-101').rows[0].canonical_row);
    assert.equal(validation.validation_result,'pending');
    assert.equal(validation.validation_pending_reason,'Pendiente de informe sintético');
    assert.equal(validation.other_validation_observations,'Prueba de conservación · 0');
    assert.ok(validation.clinical_observations_json.some(o=>o.code==='estado_registro' && o.value==='pendiente'));
    assert.equal(validation.validated_drug_name,null);
    const idBefore = await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().identifiers.find(i=>i.identifier_value==='DEMO-CIP-PRUEBA-101').patient_id);
    await abrirFH(page, base+'farmacia_primera_visita.html');
    await page.fill('#fhPvCip',cip);
    await page.press('#fhPvCip','Enter');
    await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,cip);
    await page.selectOption('#fhPvServicio','Dermatología');
    await page.selectOption('#fhPvPatologia','Psoriasis');
    await page.fill('#fhPvFecha','2026-12-26');
    await page.fill('#fhPvFarmaco','PRUEBA-B');
    await page.selectOption('#fhPvEstratificacion','Nivel 2');
    await page.selectOption('#fhPvInduccionRealizada','No');
    await page.selectOption('#fhPvProms','Sí');
    await page.press('#fhPvEvaPruritoRange','End');
    await page.press('#fhPvEvaPruritoRange','Home');
    await page.locator('input[name="dlqi_q1"]').nth(1).check();
    await page.click('#fhPvExportTxt');
    assert.ok(dialogs.some(x=>/independiente/i.test(x)&&/pendiente/i.test(x)),JSON.stringify(dialogs));
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('DLQI incompleto (1/10'));
    assert.doesNotMatch(await page.evaluate(()=>navigator.clipboard.readText()), /DLQI total:|DLQI interpretación:/);
    await copy(24);
    await abrirFH(page, base+'farmacia_seguimiento.html');
    await page.fill('#fhSegCip',cip);
    await page.press('#fhSegCip','Enter');
    await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,cip);
    await page.fill('#fhSegFecha','2026-12-27');
    await page.press('#fhSegFecha','Tab');
    console.log(await page.textContent('#fhSegExportBridgeRawStatus'));
    assert.ok(await page.isEnabled('#fhSegExportBridgeRawBtn'),await page.textContent('#fhSegExportBridgeRawStatus'));
    await page.fill('#fhSegFecha','2026-12-25');
    await page.press('#fhSegFecha','Tab');
    await page.click('#fhSegExportTxt');
    assert.ok(dialogs.some(x=>/anterior a la primera visita/i.test(x)),JSON.stringify(dialogs));
    await page.fill('#fhSegFecha','2026-12-27');
    await page.press('#fhSegFecha','Tab');
    await copy(25,true);
    const history=await page.evaluate(pid=>{
        const m=window.FarmaciaDataImports.getBridgeReadModel();
        return {ref:m.patient_refs[pid],types:m.events.filter(e=>e.patient_id===pid).map(e=>e.event_type)};
    },idBefore);
    assert.deepEqual(history.types.sort(),['pharmacy_first_visit','pharmacy_followup','pharmacy_validation']);
    assert.match(history.ref,/^demo-ref-[a-f0-9]{32}$/);
    async function reopen(value) {
        await abrirFH(page, base+'farmacia_primera_visita.html');
        await page.fill('#fhPvCip',value);
        await page.press('#fhPvCip','Enter');
        await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,value);
        assert.equal(await page.inputValue('#fhPvEstratificacion'),'Nivel 2');
        assert.equal(await page.inputValue('#fhPvInduccionRealizada'),'No');
    }
    await reopen(cip);
    assert.ok(await page.locator('input[name="dlqi_q1"]').nth(1).isChecked());
    assert.equal(await page.inputValue('#fhPvEvaPruritoRangeRegistrado'),'1');
    assert.equal(await page.inputValue('#fhPvEvaPruritoRange'),'0');
    assert.notEqual(await page.inputValue('#fhPvEvaDolorRangeRegistrado'),'1');
    const previousClipboard=await page.evaluate(()=>navigator.clipboard.readText());
    await page.fill('#fhPvFarmaco','OTRA-PRUEBA');
    await page.click('[data-fh-continuidad]');
    assert.match(await page.textContent('#fhContinuidadEstado'),/ya tiene visitas/);
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),previousClipboard);
    console.log('PASS Psoriasis, identidad y bloqueo de segunda primera visita');
    await abrirFH(page, base+'farmacia_primera_visita.html');
    for (const service of ['Oncología','Alergología','Otro']) {
        await page.selectOption('#fhPvServicio',service);
        assert.ok(await page.isVisible('#fhPvServicioAvisoRegistro'));
        assert.ok(await page.isDisabled('[data-fh-continuidad]'));
    }
    let count=26;
    for(const [area,condition,sheet] of [['Reumatología','Artritis Reumatoide (AR)','02_REUMA'],['Digestivo','Enfermedad de Crohn','03_DIGESTIVO']]){
        const value = 'DEMO-CIP-PRUEBA-'+count;
        await freshTab(count);
        {
            await abrirFH(page, base+'farmacia_validacion.html');
            await page.selectOption('#fhOrigenEntrada','manual_farmacia');
            await page.selectOption('#fhServicioManual',sheet==='02_REUMA'?'reuma':'digestivo');
            await page.selectOption('#fhPatologiaManual',sheet==='02_REUMA'?'AR':'Crohn');
            await page.fill('#fhManualCip',value);
            await page.fill('#fhManualFarmaco','PRUEBA-SOLICITUD');
            await page.selectOption('#fhTipoValidacion','inicio_nuevo');
            await page.selectOption('#fhValEstado','pending');
            await page.fill('#fhValPendingReason','Pendiente de informe sintético');
            await copy(count++,false,sheet);
        }
        await abrirFH(page, base+'farmacia_primera_visita.html');
        await page.fill('#fhPvCip',value);
        await page.press('#fhPvCip','Enter');
        await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,value);
        await page.selectOption('#fhPvServicio',area);
        await page.selectOption('#fhPvPatologia',condition);
        await page.fill('#fhPvFecha','2026-12-26');
        await page.fill('#fhPvFarmaco','PRUEBA-C');
        await page.selectOption('#fhPvEstratificacion','Nivel 2');
        await page.selectOption('#fhPvInduccionRealizada','No');
        let total;
        if(sheet==='02_REUMA'){
            await page.selectOption('#fhPvProms','Sí');
            for(const l of 'ABCDEFGHIJ') await page.selectOption('#fhPvMdhaq'+l,'1');
            await page.press('#fhPvEvaGlobalRange','ArrowRight');
            await page.press('#fhPvEvaDolorRange','End');
            total=await page.textContent('#fhPvRapid3Total');
            assert.notEqual(total,'—');
        }
        await copy(count++,false,sheet);
        await reopen(value);
        assert.equal(await page.inputValue('#fhPvServicio'),area);
        assert.equal(await page.inputValue('#fhPvPatologia'),condition);
        if(total){
            assert.equal(await page.textContent('#fhPvRapid3Total'),total);
            assert.equal(await page.inputValue('#fhPvEvaGlobalRange'),'1');
        } else assert.notEqual(await page.inputValue('#fhPvEvaGlobalRangeRegistrado'),'1');
        {
            await abrirFH(page, base+'farmacia_seguimiento.html');
            await page.fill('#fhSegCip',value);
            await page.press('#fhSegCip','Enter');
            await page.waitForFunction(c=>window.FarmaciaPatientFlowRuntime.getCurrentEnvelope()?.identifier?.identifier_value===c,value);
            assert.equal(await page.inputValue('#fhSegServicio'),area);
            assert.equal(await page.inputValue('#fhSegPatologia'),condition);
            await page.selectOption('#fhSegServicio',area);
            await page.selectOption('#fhSegPatologia',condition);
            await page.fill('#fhSegFecha','2026-12-27');
            await page.press('#fhSegFecha','Tab');
            assert.ok(await page.isEnabled('#fhSegExportBridgeRawBtn'),await page.textContent('#fhSegExportBridgeRawStatus'));
            await copy(count++,true,sheet);
            const acts=await page.evaluate(c=>window.FarmaciaDataImports.getBridgeReadModel().events.map(e=>e.rows[0].canonical_row)
                .filter(row=>row.identifier_value===c).map(r=>[r.patient_id,r.event_type,r.pathology_code,r.pathology_cie10_code]),value);
            assert.equal(acts.length,3);
            assert.equal(new Set(acts.map(r=>r[0])).size,1);
            assert.deepEqual(acts.map(r=>r[1]).sort(),history.types.sort());
            assert.ok(acts[0][2] && acts[0][3],JSON.stringify(acts));
            assert.equal(new Set(acts.map(r=>r.slice(2).join('|'))).size,1,JSON.stringify(acts));
        }
        console.log('PASS',condition);
    }
    await abrirFH(page, base+'farmacia_seguimiento.html');
    await page.fill('#fhSegCip','DEMO-CIP-DER-004');
    await page.press('#fhSegCip','Enter');
    await page.selectOption('#fhSegServicio','Dermatología');
    await page.selectOption('#fhSegPatologia','Psoriasis');
    await page.fill('#fhSegFecha','2026-12-27');
    await page.press('#fhSegFecha','Tab');
    assert.ok(await page.isEnabled('#fhSegExportBridgeRawBtn'),await page.textContent('#fhSegExportBridgeRawStatus'));
    await copy(count++,true);
    console.log('PASS paciente previo');
    // Dos solicitudes compatibles exigen una elección. La posterior de otro
    // servicio no determina el tratamiento de la visita de Dermatología.
    const shared = 'DEMO-CIP-PRUEBA-MULTI';
    await freshTab(count);
    for (const [service, pathology, drug, sheet] of [
        ['derma', 'Psoriasis', 'PRUEBA-A', '01_DERMA'],
        ['derma', 'Psoriasis', 'PRUEBA-B', '01_DERMA'],
        ['reuma', 'AR', 'PRUEBA-C', '02_REUMA']
    ]) {
        await abrirFH(page, base+'farmacia_validacion.html');
        await page.selectOption('#fhOrigenEntrada','manual_farmacia');
        await page.selectOption('#fhServicioManual',service);
        await page.selectOption('#fhPatologiaManual',pathology);
        await page.fill('#fhManualCip', shared);
        await page.fill('#fhManualFecha','2026-12-20');
        await page.fill('#fhManualFarmaco', drug);
        await page.fill('#fhManualDosis','DOSIS-'+drug);
        await page.click('#btnValidateRequestedSame');
        await page.selectOption('#fhTipoValidacion','inicio_nuevo');
        await page.selectOption('#fhValEstado','validated');
        await copy(count++,false,sheet);
    }
    await abrirFH(page,base+'farmacia_primera_visita.html');
    await page.fill('#fhPvCip',shared);
    await page.press('#fhPvCip','Enter');
    await page.waitForSelector('#fhPvValidacionOrigen');
    await page.selectOption('#fhPvServicio','Dermatología');
    await page.selectOption('#fhPvPatologia','Psoriasis');
    assert.equal(await page.inputValue('#fhPvFarmaco'),'');
    const options = page.locator('#fhPvValidacionOrigen option');
    assert.ok(await options.filter({hasText:'PRUEBA-C'}).isDisabled());
    await page.selectOption('#fhPvValidacionOrigen',await options.filter({hasText:'PRUEBA-A'}).getAttribute('value'));
    assert.equal(await page.inputValue('#fhPvDosis'),'DOSIS-PRUEBA-A');
    await page.fill('#fhPvFecha','2026-12-26');
    await page.selectOption('#fhPvEstratificacion','Nivel 2');
    await page.selectOption('#fhPvInduccionRealizada','No');
    await copy(count++);
    await reopen(shared);
    assert.equal(await page.inputValue('#fhPvFarmaco'),'PRUEBA-A');
    assert.equal(await page.inputValue('#fhPvDosis'),'DOSIS-PRUEBA-A');
    assert.match(await page.textContent('#fhPvValidacionEstado'),/PRUEBA-A/);
    await page.fill('#fhPvFarmaco','OTRO-MANUAL');
    await page.press('#fhPvFarmaco','Tab');
    assert.equal(await page.inputValue('#fhPvDosis'),'');
    console.log('PASS selección de origen, relectura y cambio manual');

    // Recargar antes del evento change interrumpe una búsqueda. Las dos
    // pantallas deben mantener la edición separada del tratamiento original.
    await freshTab(count);
    await reopen(shared);
    assert.equal(await page.inputValue('#fhPvDosis'),'DOSIS-PRUEBA-A');
    await page.fill('#fhPvFarmaco','OTRO-ANTES-DE-F5');
    assert.doesNotMatch(await page.innerText('#fhPvTratamientoGrid'),/\bvalidado\b/i);
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>document.querySelector('#fhPvFarmaco').value==='OTRO-ANTES-DE-F5');
    assert.equal(await page.inputValue('#fhPvDosis'),'');
    assert.ok(await page.isVisible('#fhPvRevisionPendiente'));

    await freshTab(count);
    await abrirFH(page, base+'farmacia_validacion.html');
    await page.selectOption('#fhOrigenEntrada','manual_farmacia');
    await page.selectOption('#fhServicioManual','derma');
    await page.selectOption('#fhPatologiaManual','Psoriasis');
    await page.fill('#fhManualCip','DEMO-CIP-PRUEBA-INTERRUPCION');
    await page.fill('#fhManualFecha','2026-12-20');
    await page.fill('#fhManualFarmaco','PRUEBA-ORIGEN');
    await page.fill('#fhManualDosis','DOSIS-ORIGEN');
    await page.click('#btnValidateRequestedSame');
    assert.equal(await page.inputValue('#fhValidadoDosis'),'DOSIS-ORIGEN');
    await page.fill('#fhValidadoFarmaco','OTRO-ANTES-DE-F5');
    await page.reload({waitUntil:'load'});
    await page.waitForFunction(()=>document.querySelector('#fhValidadoFarmaco').value==='OTRO-ANTES-DE-F5');
    assert.equal(await page.inputValue('#fhManualDosis'),'DOSIS-ORIGEN');
    assert.equal(await page.inputValue('#fhValidadoDosis'),'');
    assert.notEqual(await page.inputValue('#fhValidatedTreatmentRelation'),'same_as_requested');
    console.log('PASS interrupción durante el cambio de medicamento en ambas pantallas');
    assert.deepEqual(consoleErrors,[]);
} catch(e) {console.error(e.message,e.stack?.split('\n').slice(-3),consoleErrors.slice(0,3));process.exitCode=1;}
finally {await browser.close();server.close();}
