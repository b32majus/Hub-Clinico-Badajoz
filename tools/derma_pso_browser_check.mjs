// #1172. Reutiliza únicamente el servidor de prueba y Chromium, sin abrir la aplicación de Farmacia.
import assert from 'node:assert/strict';
import { huella, jsonCanonico } from '../modules/derma/pso_nota_fila.js';
import { abrirPruebaDerma, prepararD19, copiarD19 } from './derma_hs_servidor.mjs';

const {browser, server, base} = await abrirPruebaDerma();
const url = base + 'previews/derma/index.html';
const report = [], errors = [], requested = [];
let page;
function ok(x, text) {
    assert.ok(x, text);
    report.push(text);
}

try {
    const $=q=>page.locator(q),field=k=>$('[data-field="'+k+'"]'),chip=k=>$('[data-chip="'+k+'"]'),click=async q=>$(q).click(),input=async q=>$(q).inputValue();
    async function open(n){const sec=$('details[data-section^="'+n+' "]');if(await sec.getAttribute('open')===null)await sec.locator('summary').first().click()}
    async function setup(w=1440){
     const ctx=await browser.newContext({viewport:{width:w,height:930},permissions:['clipboard-read','clipboard-write']});page=await ctx.newPage();page.setDefaultTimeout(10000);
     page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
     page.on('request',r=>{if(new URL(r.url()).origin!==new URL(url).origin)requested.push(r.url())});
     page.on('dialog', d=>d.accept());
     await page.goto(url,{waitUntil:'networkidle'});await $('#d02Start').waitFor({state:'visible'});
    }
    const widthOk=async label=>{const sz=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);ok(sz[0]<=sz[1]+1,label+' ancho '+sz.join('/'))}
    async function start(){
     ok(await $('#d02Start').isDisabled(),'Se bloquea sin identificación');await $('#d02Pro').selectOption({index:1});ok(await $('#d02Start').isDisabled(),'Se exige el libro');
     let book=$('#d02Book');const tag=await book.evaluate(e=>e.tagName);
     if(tag==='SELECT')await book.selectOption({index:1});else await book.click();
     await click('#d02Start');await $('#d02Start').waitFor({state:'hidden'});
    }
    const A = 'DEMO-PSO-001', B = 'DEMO-PSO-002', firstPatient = 'DEMO-PSO-QA-001';
    const cipFor = (v) => v === 'primera' ? firstPatient : A;
    const confirmButton = (name) => $('dialog.nx-dialogo[open]').getByRole('button', { name, exact: true });
    async function enterCip(id) {
     const cip = $('#patientCip');
     await cip.fill(id);
     await cip.press('Tab');
    }
    async function visit(v) {
     await click(v === 'primera' ? '#btnNuevaVisita' : '#btnSeguimientoHome');
     await enterCip(cipFor(v));
     if (v === 'seguimiento') {
      ok(await $('#pathology').isEnabled() && await input('#pathology') === '' && await $('#visitForm').isHidden(),
         'El CIP conocido permite elegir el diagnóstico sin asignarlo automáticamente');
      await click('#patientNav');
      await $('#patientDashboardView').waitFor({ state: 'visible' });
      await click('#dashboardSeguimiento');
      assert.equal(await input('#pathology'), 'pso');
     } else {
      await $('#pathology').selectOption('pso');
     }
     await $('#visitForm').waitFor({ state: 'visible' });
     await $('#visitDate').fill('2026-12-27');
    }
    async function reload(choice) {
     await page.reload({ waitUntil: 'networkidle' });
     if (choice) {
      await confirmButton(choice).click();
      await $('dialog.nx-dialogo[open]').waitFor({ state: 'hidden' });
     }
    }
    async function session(v){
     await setup();await widthOk('Entrada');await start();await visit(v);await open('05');await field('bsa').fill('31');await field('pga').selectOption('0');
     await open('03');await chip('comorb_tabaquismo').click();await field('extra_tabaco_situacion').selectOption('Exfumador');await field('extra_tabaco_anos_abandono').fill('2.5');
     await reload('Continuar visita');ok(await input('#patientCip')===cipFor(v),v+' F5 CIP');ok(await input('#visitDate')==='2026-12-27',v+' F5 fecha');
     ok(await field('bsa').inputValue()==='31'&&await field('pga').inputValue()==='0',v+' F5 BSA y cero PGA');
     ok(await field('extra_tabaco_anos_abandono').inputValue()==='2.5',v+' F5 hábito y detalle');
     await $('#patientCip').fill(B);ok(await $('#reviewFH').isDisabled()&&await $('#visitForm').evaluate(e=>e.inert),v+' cambio de CIP bloquea');
     await click('#d02CipCancel');ok(await field('bsa').inputValue()==='31',v+' recupera si deshace');
     ok(!(await page.evaluate(()=>JSON.stringify(localStorage))).includes(cipFor(v)),v+' no localStorage');
     await click('#reviewFH');ok((await $('#estadoFH11').innerText()).includes('Sin copiar'),v+' sin prescripción no hay copia');
     await widthOk(v);await page.setViewportSize({width:390,height:844});await widthOk(v+' móvil');await page.setViewportSize({width:1440,height:930});
     await click('#newPatientBtn');
     await confirmButton('Cancelar').click();
     await $('dialog.nx-dialogo[open]').waitFor({ state: 'hidden' });
     ok(await input('#patientCip') === cipFor(v) && await field('bsa').inputValue() === '31',
        v + ' cancelar Nuevo Paciente conserva identificación y borrador');
     await click('#newPatientBtn');
     await confirmButton('Nuevo Paciente').click();
     await $('#visitForm').waitFor({ state: 'hidden' });
     ok(await $('#visitView').isVisible() && await input('#patientCip') === '' &&
        await $('#pathology').isDisabled() && await input('#patientName') === '' &&
        await $('#visitTitle').innerText() === (v === 'primera' ? 'Primera visita' : 'Visita de seguimiento'),
        v + ' nuevo conserva tipo de visita y limpia la cabecera');
     await reload();ok(!(await $('#visitForm').isVisible())&&!(await $('#d02Start').isVisible()),v+' nuevo mantiene turno, limpia caso');
     await page.getByRole('button',{name:'Terminar',exact:true}).click();
     await page.locator('dialog[open]').getByRole('button',{name:'Terminar',exact:true}).click();
     await $('#d02Start').waitFor({state:'visible'});
     await reload();ok(await $('#d02Start').isVisible(),v+' terminar limpia turno');await page.close()
    }

    async function headerRoundtrip() {
     await setup();
     await start();
     await click('#btnNuevaVisita');
     assert.equal(await $('#d02New, #dretCreatePatient, #lookupCip, #newDemoVisit').count(), 0);
     assert.equal(await $('#newPatientBtn').count(), 1);
     for (const invalid of ['PRUEBA-123', 'DEMO-AB', 'DEMO-1234567890123456789012345']) {
      await enterCip(invalid);
      assert.equal(await $('#patientCip').getAttribute('aria-invalid'), 'true');
      assert.ok(await $('#pathology').isDisabled());
     }
     await enterCip(firstPatient);
     assert.notEqual(await $('#patientCip').getAttribute('aria-invalid'), 'true');
     await $('#pathology').selectOption('pso');
     await $('#visitForm').waitFor({ state: 'visible' });
     assert.ok(await $('#newPatientBtn').isVisible());
     assert.ok(await $('#newPatientBtn').evaluate((button) =>
        Boolean(document.querySelector('#visitForm').compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING)));
     assert.deepEqual(await $('#dxStatus option').evaluateAll((options) => options.map((o) => o.value)),
      ['', 'En estudio', 'Diagnóstico conocido', 'Confirmado en esta visita', 'Sospecha', 'Descartada', 'Confirmada']);
     assert.deepEqual(await $('#secondaryChoice option').evaluateAll((options) => options.map((o) => o.value)),
      ['', 'pso', 'hs', 'otro']);
     assert.ok(await $('#secondaryDx').isHidden());
     const secondary = $('#secondaryChoice');
     const secondaryText = $('#secondaryDx');
     await secondary.selectOption('hs');
     assert.ok(await secondaryText.isHidden());
     await secondary.selectOption('otro');
     assert.ok(await secondaryText.isVisible());
     await secondaryText.fill('Texto secundario que se debe retirar');
     await secondary.selectOption('');
     assert.ok(await secondaryText.isHidden());
     await secondary.selectOption('otro');
     assert.equal(await secondaryText.inputValue(), '');
     const status = 'Confirmado en esta visita';
     const diagnosis = 'Diagnóstico secundario sintético';
     await secondaryText.fill(diagnosis);
     await $('#dxStatus').selectOption(status);
     await $('#visitDate').fill('2026-12-27');
     await reload('Continuar visita');
     assert.equal(await input('#dxStatus'), status);
     assert.equal(await secondary.inputValue(), 'otro');
     assert.equal(await secondaryText.inputValue(), diagnosis);
     await click('#d02Txt');
     const note = await $('#d02Note').innerText();
     assert.ok(note.includes(status) && note.includes(diagnosis));
     await click('#d02Tools > summary');
     await $('#d02Row:enabled, #d02TxtConfirm:not([hidden])').first().waitFor({ state: 'visible' });
     if (await $('#d02Row').isDisabled()) await click('#d02TxtConfirm');
     await click('#d02Row');
     await $('#d02RowOut').waitFor({ state: 'visible' });
     const json = await input('#d02RowOut');
     const row = JSON.parse(json);
     assert.equal(row.version, 'derma-pso-row.v2');
     assert.equal(row.context.dxStatus, status);
     assert.equal(row.context.secondaryDx, diagnosis);
     await $('#dxStatus').selectOption('En estudio');
     await secondary.selectOption('hs');
     await $('#d02Input').fill(json);
     await click('#d02Restore');
     await $('#d02RestoreStatus').filter({ hasText: /reconstruid/i }).waitFor({ state: 'visible' });
     assert.equal(await input('#dxStatus'), status);
     assert.equal(await secondary.inputValue(), 'otro');
     assert.equal(await secondaryText.inputValue(), diagnosis);

     // Releer una fila del formato histórico con su esquema y huella originales.
     const { integrity, ...legacy } = row;
     legacy.version = 'derma-pso-row.v1';
     delete legacy.context.dxStatus;
     delete legacy.context.secondaryDx;
     await $('#d02Input').fill(JSON.stringify({
      ...legacy, integrity: { algorithm: integrity.algorithm, digest: huella(jsonCanonico(legacy)) }
     }));
     await click('#d02Restore');
     await $('#d02RestoreStatus').filter({ hasText: /\bv1\b/i }).waitFor({ state: 'visible' });
     assert.equal(await input('#dxStatus'), '');
     assert.equal(await secondary.inputValue(), '');
     assert.ok(await secondaryText.isHidden());

     await reload('Descartar borrador');
     // El evento close resuelve confirmar() después de ocultarse el diálogo.
     // Esperar al efecto observable de startEmptyVisit antes de leer la cabecera.
     await page.waitForFunction(() => {
      const cip = document.querySelector('#patientCip');
      return cip && cip.value === '' && document.activeElement === cip;
     }, null, {timeout: 3000});
     assert.equal(await input('#patientCip'), '');
     assert.ok(await $('#visitForm').isHidden());
     assert.ok(await $('#d02Bar').isVisible());
     await reload();
     assert.equal(await $('dialog.nx-dialogo[open]').count(), 0);
     assert.ok(await $('#d02Start').isHidden());
     report.push('Cabecera PsO y relectura TXT/fila v2 y v1');
     await page.close();
    }

    await headerRoundtrip();
    for (const v of ['primera','seguimiento']){
     await session(v);
     await setup();await start();await visit(v);
     if(v==='seguimiento'){
       assert.equal(await $('#psoReferenceDate').innerText(),'10/01/2026');
       assert.equal(await $('details[data-section^="01 "]').count(),0);
       await $('#visitDate').fill('2026-01-10');
       assert.ok(await $('#d02Prefill_comorb_hta').isDisabled());
       await $('#visitDate').fill('2026-12-27');
       await $('#d02Prefill_comorb_hta').check();await click('#d02ApplyPrefill');
       ok(await $('#d02Prefill_comorb_hta').isDisabled()&&!await $('#d02Prefill_loc_cuero_cabelludo').isChecked(),'Recuperación explícita de un antecedente');
     }
     assert.equal(await $('#psoJump,#psoOpen,#psoClose').count(),0);
     await open('05');
     const bsa=field('bsa');
     if(await $('#patientName').isEditable())await $('#patientName').fill('Prueba D19');
     await open(v==='primera'?'10':'11');
     await prepararD19(page,$('#clinicalSections #rx11'));
     for(const value of ['101','0','100','']){
       await bsa.fill(value);await bsa.press('Tab');
       assert.equal(await $('#bsaStatus').isVisible(),value==='101');
       await click('#d02Txt');const text=await $('#d02Note').innerText();
       const fh=await copiarD19(page);
       if(value==='101')ok(text.includes('Pendiente de corregir')&&!fh.includes('• BSA:'),v+' BSA inválido protegido');
       else if(value)ok(text.includes('BSA (%): '+value)&&fh.includes('• BSA: '+value+'\n'),v+' BSA '+value);
       else ok(!text.includes('BSA (%): 0')&&!fh.includes('• BSA:')&&!fh.includes('• DLQI:'),v+' BSA y DLQI vacíos');
       assert.equal(await bsa.inputValue(),value);
     }
     await open('06');
     for (const k of ['eva_dolor','eva_prurito']){
     const f=field(k);ok(await f.inputValue()==='',v+' '+k+' sin responder');await f.selectOption('10');await f.selectOption('0');ok(await f.inputValue()==='0',v+' '+k+' 0 explícito');
     }
     await open('07');const q7=field('extra_dlqi_q7_main'),sub=field('extra_dlqi_q7_detail');
     ok((await $('[data-question="dlqi_q9"]').innerText()).toLowerCase().includes('sexual'),v+' DLQI 9');
     ok((await q7.locator("option").allTextContents()).length===4,v+' tres opciones en P7 más vacío');
     await q7.selectOption('No');ok(await sub.isVisible()&&await sub.locator("option").count()===4,v+' P7 No pide magnitud de tres niveles');
     await sub.selectOption('0');await q7.selectOption('Sí');ok(await sub.count()===0,v+' P7 Sí sin seguimiento');
     await q7.selectOption('No');ok(await sub.inputValue()==='',v+' P7 sin residuos');
     await q7.selectOption('Sin relación');ok(await sub.count()===0,v+' P7 NR sin seguimiento');
     const panel=$('details[data-section^="07 "]'),score=async()=> (await panel.innerText()).slice(-200);
     ok((await score()).includes('sin total'),v+' sin total parcial');
     for(const i of [1,2,3,4,5,6,8,9,10])await field('dlqi_q'+i).selectOption('0');
     ok((await score()).includes('prueba: 0/30'),v+' total cero');await reload('Continuar visita');await open('07');
     ok(await q7.inputValue()==='Sin relación'&&await field('dlqi_q9').inputValue()==='0',v+' F5 NR y cero');
     ok(await field('eva_dolor').inputValue()==='0'&&await field('eva_prurito').inputValue()==='0',v+' F5 EVA cero');
     for(const i of [1,2,3,4,5,6,8,9,10])await field('dlqi_q'+i).selectOption('3');
     await q7.selectOption('Sí');ok((await score()).includes('30/30'),v+' total máximo');
     ok((await copiarD19(page)).includes('• DLQI: 30'),v+' DLQI completo FH');
     await field('dlqi_q9').selectOption('');ok((await score()).includes('sin total'),v+' se retira total');
     ok(!(await copiarD19(page)).includes('• DLQI:'),v+' DLQI parcial omitido en FH');
     await open('05');
     const state=()=>$('#pasiStatus').getAttribute('data-state');
     ok(await state()==='empty',v+' PASI vacío');
     await field('pasi_cabeza_eritema').selectOption('1');
     ok(await state()==='partial',v+' PASI parcial');
     for(const n of ['1','0']){
       for(const region of ['cabeza','brazos','tronco','piernas'])for(const metric of ['eritema','induracion','escamas','area'])await field('pasi_'+region+'_'+metric).selectOption(n);
       const total=n==='1'?'3,0 / 72':'0,0 / 72';
       ok(await state()==='complete'&&(await $('#pasiStatus').innerText()).includes(total),v+' PASI '+total);
       await click('#d02Txt');
       const note=await $('#d02Note').innerText();
       ok(note.includes('PASI: '+total)&&note.split('PASI:').length===2,v+' PASI TXT único');
       ok((await copiarD19(page)).includes('• PASI: '+(n==='1'?'3':'0')+'\n'),v+' PASI FH');
     }
     await field('pasi_cabeza_eritema').selectOption('1');
     ok(await state()==='invalid',v+' PASI incoherente');
     await page.close();
    }

    assert.deepEqual(errors, []);
    assert.deepEqual(requested, []);
    console.log('PsO demo OK', report.length);
} finally {
    await browser.close();
    server.close();
}
