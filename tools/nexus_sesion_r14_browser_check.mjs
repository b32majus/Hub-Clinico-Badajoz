import {abrirPruebaFarmacia} from './lib/farmacia_browser.mjs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const {server,browser,base,page,context,consoleErrors}=await abrirPruebaFarmacia();
await context.route('https://**',route=>route.abort());
page.setDefaultTimeout(15000);
try{
    // Simula una caché que conserva las tres URL anteriores de la base publicada.
    const baseGit = 'f5d9862ffebb99bfa0132aa6025bb86c683903b2';
    const legacy = [];
    const versions = new Map();
    for (const path of ['modules/nexus/piezas/nx-shell.js', 'scripts/farmacia_bridge_raw_ea_v21_core.js', 'scripts/farmacia_export_v2_first_visit_adapter.js']) {
        const previous = path.endsWith('nx-shell.js') ? path : path+'?v=20261206-nombre';
        await page.route(url=>url.pathname+url.search === '/'+previous, route => {
            legacy.push(path);
            return route.fulfill({contentType:'text/javascript',body:execFileSync('git',['show',baseGit+':'+path])});
        });
    }
    page.on('request', req => {
        const url = new URL(req.url());
        if (/\/(?:scripts|modules)\/.+\.js$/.test(url.pathname)) {
            const file = url.pathname.slice(1);
            if (!versions.has(file)) versions.set(file,new Set());
            versions.get(file).add(url.searchParams.get('v'));
        }
    });
    const {createRequire} = await import('node:module');
    const X = createRequire(import.meta.url)('../vendor/sheetjs/xlsx.full.min.js');
    const b = X.utils.book_new();
    for (const n of ['ESPA','APS','AR','LES','SJOGREN'])X.utils.book_append_sheet(b,X.utils.json_to_sheet([{ID_Paciente:'SYN-000-000'}]),n);
    X.utils.book_append_sheet(b,X.utils.json_to_sheet([{Nombre_Completo:'Sintetico Profesional Uno',Cargo:'Reumatologia'},{Nombre_Completo:'Sintetico Profesional Dos',Cargo:'Reumatologia'}]),'Profesionales');
    async function entrar(index) {
        await page.goto(base+'reuma_index.html');
        await page.setInputFiles('#gateExcelInput',{name:'sintetico.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(X.write(b,{type:'array',bookType:'xlsx'}))});
        await page.waitForSelector('#gateStepSelect:not(.hidden)');
        await page.selectOption('#gateProfessionalSelect',{index});
        await page.click('#gateConfirmBtn');
        await page.waitForSelector('#sessionGate',{state:'hidden'});
        await page.goto(base+'primera_visita.html');
        await page.waitForSelector('#nombrePaciente');
    }
    async function terminar() {
        await page.locator('.nx-shell__terminar').click();
        await Promise.all([page.waitForNavigation(),page.locator('dialog[open]').getByRole('button',{name:'Terminar'}).click()]);
    }
    await entrar(1);
    page.removeAllListeners('dialog');
    await page.click('#diagnosticoPrimario + button');
    await page.getByRole('listbox').getByRole('option',{name:/Artritis Reumatoide/i}).click();
    await page.selectOption('#diagnosticoSecundario','sjogren');
    page.once('dialog', d=>d.dismiss());
    await page.click('#btnNuevoPaciente');
    assert.equal(await page.inputValue('#diagnosticoSecundario'),'sjogren');
    page.once('dialog', d=>d.accept());
    await page.click('#btnNuevoPaciente');
    await page.waitForFunction(()=>document.querySelector('#diagnosticoSecundario')?.value==='');
    await page.goto(base+'seguimiento.html');
    await page.click('#diagnosticoPrimario + button');
    await page.getByRole('listbox').getByRole('option',{name:/Artritis Psoriásica/i}).click();
    assert.equal(await page.inputValue('#diagnosticoSecundario'),'');
    page.on('dialog',d=>d.accept());
    for(const [ms,secundario] of [[0,'ar'],[100,'les'],[500,'sjogren']]){
        await page.selectOption('#diagnosticoSecundario',secundario);
        if(ms) await page.waitForTimeout(ms);
        await page.reload();
        await page.getByRole('button',{name:'Continuar visita',exact:true}).click();
        await page.waitForFunction(v=>document.querySelector('#diagnosticoSecundario')?.value===v,secundario);
    }
    page.removeAllListeners('dialog');
    page.once('dialog',d=>d.dismiss());
    await page.click('#btnNuevoPaciente');
    assert.equal(await page.inputValue('#diagnosticoSecundario'),'sjogren');
    page.once('dialog',d=>d.accept());
    await Promise.all([page.waitForNavigation(),page.click('#btnNuevoPaciente')]);
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('HubClinico_BorradorSeguimiento')),null);
    page.on('dialog',d=>d.accept());
    console.log('PASS AR y APs, cancelar y descartar en ambas visitas, F5 Seguimiento 0/100/500');
    await page.goto(base+'primera_visita.html');
    await page.waitForSelector('#nombrePaciente');
    // Inyección de fallo de almacenamiento exclusivamente para esta comprobación técnica.
    await page.fill('#nombrePaciente','ANTES-CUOTA');
    await page.waitForFunction(()=>sessionStorage.getItem('HubClinico_BorradorPrimeraVisita')?.includes('ANTES-CUOTA'));
    await page.evaluate(()=>{
        const write=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
            if(k==='HubClinico_BorradorPrimeraVisita') throw new DOMException('Cuota','QuotaExceededError');
            return write.call(this,k,v);
        };
    });
    await page.fill('#nombrePaciente','DESPUES-CUOTA');
    await page.waitForSelector('#nxAvisoBorrador');
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('HubClinico_BorradorPrimeraVisita')),null);
    console.log('PASS aviso de cuota sin borrador desfasado');
    await page.reload();
    await page.waitForSelector('#nombrePaciente');
    await page.fill('#idPaciente','SYN-UNO-123');
    await page.fill('#nombrePaciente','MARCADOR-PRIMER-PERFIL');
    await page.selectOption('#diagnosticoSecundario','__otro');
    await page.fill('#secundarioOtro','SINTETICO-ANTERIOR');
    await page.waitForTimeout(730);
    for(const ms of [0,80,480]){
        await page.fill('#nombrePaciente','MARCADOR-'+ms);
        if(ms) await page.waitForTimeout(ms);
        await page.reload();
        await page.getByRole('button',{name:'Continuar visita',exact:true}).click();
        await page.waitForFunction(v=>document.querySelector('#nombrePaciente').value===v,'MARCADOR-'+ms);
        assert.equal(await page.inputValue('#diagnosticoSecundario'),'__otro');
        assert.equal(await page.inputValue('#secundarioOtro'),'SINTETICO-ANTERIOR');
        console.log('PASS F5',ms);
    }
    await page.click('.nx-shell__terminar');
    await page.getByRole('button',{name:'Seguir aquí'}).click();
    assert.equal(await page.inputValue('#idPaciente'),'SYN-UNO-123');
    await terminar();
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('hubClinicoDB')),null);
    await page.goBack();
    await page.waitForSelector('#gateExcelInput',{state:'attached'});
    assert.ok(await page.isVisible('#sessionGate'));
    console.log('PASS Atrás tras cerrar Reuma');
    await entrar(2);
    assert.match(await page.textContent('#currentProfessional'),/Dos/);
    for (let key of ['idPaciente','nombrePaciente','diagnosticoSecundario','secundarioOtro']) assert.equal(await page.inputValue('#'+key),'');
    console.log('PASS relevo Reuma A/B');
    await page.fill('#nombrePaciente','CAMBIO');
    await terminar();
    await entrar(2);
    assert.equal(await page.inputValue('#nombrePaciente'),'');
    console.log('PASS relevo mismo nombre');
    await terminar();
    await page.goto(base+'farmacia_index.html');
    await page.setInputFiles('#fhExcelSesion','templates/PROMueve_FH_Continuidad_DEMO.xlsx');
    assert.ok(await page.isDisabled('#gateConfirmBtn'));
    await page.setInputFiles('#fhExcelSesion',[]);
    await page.fill('#fhNombreSesion','Perfil A');
    assert.ok(await page.isDisabled('#gateConfirmBtn'));
    await page.setInputFiles('#fhExcelSesion',{name:'invalido.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from('invalido')});
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(()=>document.querySelector('#fhErrorSesion')?.textContent.length>0 && !document.querySelector('#gateConfirmBtn').disabled);
    assert.ok(await page.isVisible('#sessionGate'));
    await page.setInputFiles('#fhExcelSesion','templates/PROMueve_FH_Continuidad_DEMO.xlsx');
    await page.click('#gateConfirmBtn');
    await page.waitForSelector('#sessionGate',{state:'detached'});
    assert.equal(await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel().events.length),23);
    await page.goto(base+'farmacia_primera_visita.html');
    await page.waitForSelector('#fhPvServicio');
    await page.goto(base+'farmacia_validacion.html');
    await terminar();
    await page.goBack();
    await page.waitForSelector('#fhExcelSesion');
    console.log('PASS Atrás tras cerrar Farmacia');
    assert.ok(await page.isVisible('#fhNombreSesion'));
    assert.equal(await page.inputValue('#fhNombreSesion'),'');
    assert.equal(await page.evaluate(()=>window.FarmaciaDataImports.getBridgeReadModel()),null);
    console.log('PASS cierre FH sin nombre ni libro');
    assert.deepEqual(legacy,[]);
    assert.ok(versions.size > 1);
    for (const [file, actual] of versions) {
        const text = readFileSync(file,'utf8').replace(/\r\n/g,'\n');
        const expected = createHash('sha256').update(text).digest('hex').slice(0,12);
        const [seen] = actual;
        assert.equal(actual.size,1,file);
        assert.ok(seen && !/\d{9}/.test(seen),file);
        assert.equal(seen.replaceAll('_',''),expected,file);
    }
    console.log('PASS actualización coherente desde la base publicada');
    assert.deepEqual(consoleErrors,[]);
}finally{await browser.close();server.close()}
