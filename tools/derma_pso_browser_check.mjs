// #1172. Reutiliza únicamente el servidor de prueba y Chromium, sin abrir la aplicación de Farmacia.
import assert from 'node:assert/strict';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';

const {browser, server, base} = await abrirPruebaFarmacia();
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
    const A='DEMO-PSO-001',B='DEMO-PSO-002';
    async function select(id=A){
     await $('#patientCip').fill(id);await click('#lookupCip');await $('#pathology').selectOption('pso');await $('#visitForm').waitFor({state:'visible'});await $('#visitDate').fill('2026-12-27');
    }
    async function visit(v,id=A){await click(v==='primera'?'#btnNuevaVisita':'#btnSeguimientoHome');await select(id)}
    const reload=async()=>{await page.reload({waitUntil:'networkidle'})};
    async function session(v){
     await setup();await widthOk('Entrada');await start();await visit(v);await open('05');await field('bsa').fill('31');await field('pga').selectOption('0');
     await open('03');await chip('comorb_tabaquismo').click();await field('extra_tabaco_situacion').selectOption('Exfumador');await field('extra_tabaco_anos_abandono').fill('2.5');
     await reload();ok(await input('#patientCip')===A,v+' F5 CIP');ok(await input('#visitDate')==='2026-12-27',v+' F5 fecha');
     ok(await field('bsa').inputValue()==='31'&&await field('pga').inputValue()==='0',v+' F5 BSA y cero PGA');
     ok(await field('extra_tabaco_anos_abandono').inputValue()==='2.5',v+' F5 hábito y detalle');
     await $('#patientCip').fill(B);ok(await $('#reviewFH').isDisabled()&&await $('#visitForm').evaluate(e=>e.inert),v+' cambio de CIP bloquea');
     if(await $('#d02CipCancel').isVisible())await click('#d02CipCancel');else await $('#patientCip').fill(A);ok(await field('bsa').inputValue()==='31',v+' recupera si deshace');
     ok(!(await page.evaluate(()=>JSON.stringify(localStorage))).includes(A),v+' no localStorage');
     await click('#reviewFH');ok(await $('#fhReview').isVisible(),v+' vista de FH aparte');await click('#fhDone');
     await widthOk(v);await page.setViewportSize({width:390,height:844});await widthOk(v+' móvil');await page.setViewportSize({width:1440,height:930});
     await click('#d02New');await reload();ok(!(await $('#visitForm').isVisible())&&!(await $('#d02Start').isVisible()),v+' nuevo mantiene turno, limpia caso');
     await page.getByRole('button',{name:'Terminar',exact:true}).click();
     await page.locator('dialog[open]').getByRole('button',{name:'Terminar',exact:true}).click();
     await $('#d02Start').waitFor({state:'visible'});
     await reload();ok(await $('#d02Start').isVisible(),v+' terminar limpia turno');await page.close()
    }

    for (const v of ['primera','seguimiento']){
     await session(v);
     await setup();await start();await visit(v);await open('06');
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
     ok((await score()).includes('prueba: 0/30'),v+' total cero');await reload();await open('07');
     ok(await q7.inputValue()==='Sin relación'&&await field('dlqi_q9').inputValue()==='0',v+' F5 NR y cero');
     ok(await field('eva_dolor').inputValue()==='0'&&await field('eva_prurito').inputValue()==='0',v+' F5 EVA cero');
     for(const i of [1,2,3,4,5,6,8,9,10])await field('dlqi_q'+i).selectOption('3');
     await q7.selectOption('Sí');ok((await score()).includes('30/30'),v+' total máximo');
     await field('dlqi_q9').selectOption('');ok((await score()).includes('sin total'),v+' se retira total');
     if(v==='seguimiento'){
     await open('05');
     for(const region of ['cabeza','brazos','tronco','piernas'])for(const metric of ['eritema','induracion','escamas','area'])await field('pasi_'+region+'_'+metric).selectOption('0');
     ok((await $('#pasiStatus').innerText()).includes('0,0'),'PASI con 16 ceros');}
     await page.close();
    }

    assert.deepEqual(errors, []);
    assert.deepEqual(requested, []);
    console.log('PsO demo OK', report.length);
} finally {
    await browser.close();
    server.close();
}
