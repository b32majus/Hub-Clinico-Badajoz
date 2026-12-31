import assert from 'node:assert/strict';
import {abrirPruebaFarmacia} from './lib/farmacia_browser.mjs';
const {page,base,browser,server,consoleErrors}=await abrirPruebaFarmacia();
const route=[5,0,1,2,3,4,6];
const layout=async(frame)=>frame.locator('.nx-marco').evaluate(e=>{
 const s=e.querySelector('nx-shell'),m=e.querySelector('main')||e.querySelector('.nx-marco__contenido');
 const a=s.getBoundingClientRect(),b=m.getBoundingClientRect();
 return {grid:getComputedStyle(e).display,w:Math.round(a.width),x:Math.round(b.x),
   top:Math.round(b.top),bottom:Math.round(a.bottom),viewport:innerWidth};
});
try {
 // Simular una carga lenta real de CSS/JS del destino sin alterar los formularios.
 let liberar;
 const espera=new Promise(resolve=>{liberar=resolve});
 await page.route('**/enfermeria/preconsulta.js*',async request=>{await espera;await request.continue()});
 await page.setViewportSize({width:1440,height:900});
 await page.goto(base+'enfermeria/index.html',{waitUntil:'domcontentloaded'});
 await page.locator('#enfProfesional').selectOption('ENF-DEMO-01');
 await page.locator('#enfLibro').selectOption('demo');
 await page.getByRole('button',{name:'Entrar en Enfermería'}).click();
 await page.locator('#form5').waitFor({state:'visible'});
 const inicio=page.frameLocator('#form5');
 await inicio.locator('[onclick="parent.cambiar(1)"]').first().click();
 await page.locator('#form1').waitFor({state:'attached'});
 assert(await page.locator('#form5').isVisible());
 assert(!(await page.locator('#form1').isVisible()));
 assert.equal(await page.locator('iframe:visible').count(),1);
 await inicio.locator('[onclick="parent.cambiar(0)"]').first().click();
 await page.locator('#form0').waitFor({state:'visible'});
 liberar();
 await page.frameLocator('#form0').locator('[onclick="parent.cambiar(1)"]').first().click();
 await page.locator('#form1').waitFor({state:'visible'});
 await page.frameLocator('#form1').locator('[data-do="fill"]').first().click();
 const hora=page.frameLocator('#form1').locator('[data-key="hora"]');
 await hora.fill('09:47');await hora.blur();
 await page.frameLocator('#form1').locator('[onclick="parent.cambiar(0)"]').first().click();
 await page.locator('#form0').waitFor({state:'visible'});
 await page.frameLocator('#form0').locator('[onclick="parent.cambiar(1)"]').first().click();
 await page.locator('#form1').waitFor({state:'visible'});
 assert.equal(await hora.inputValue(),'09:47');
 assert.equal(await page.locator('iframe:visible').count(),1);
 assert.deepEqual(consoleErrors,[]);
 console.log('OK carga lenta sin pantalla vacía, cambio de destino y reutilización del formulario');
 for(const width of [1440,900,390]){
  await page.setViewportSize({width,height:900});
  let reference;
  for(const filename of ['estadisticas.html','farmacia_renovaciones.html']){
   await page.goto(base+filename);
   await page.locator('.nx-marco').first().waitFor();
   const shell=await page.locator('nx-shell').first().evaluate(s=>Math.round(s.getBoundingClientRect().width));
   if(width>=900){if(reference===undefined)reference=shell;else assert.equal(shell,reference);}
  }
  consoleErrors.length=0; // Las pantallas de referencia se abren sin datos, solo se mide su barra.
  await page.goto(base+'enfermeria/index.html');
  await page.locator('#enfProfesional').selectOption('ENF-DEMO-01');
  await page.locator('#enfLibro').selectOption('demo');
  await page.getByRole('button',{name:'Entrar en Enfermería'}).click();
  let previous=5;
  for(const i of route){
   if(i!==5){
    const f=page.frameLocator('#form'+previous);
    const menu=f.locator('.mobile-menu');
    if(await menu.isVisible())await menu.selectOption(String(i));
    else await f.locator('[onclick="parent.cambiar('+i+')"]').first().click();
   }
   const f=page.frameLocator('#form'+i);
   await f.locator('nx-shell').waitFor();
   const a=await layout(f);
   console.log(width,i,JSON.stringify(a));
   assert.equal(a.grid,'grid');
   if(width>=900){
    assert.equal(a.w,reference);
    assert(a.x>=a.w && a.top<100);
   }else{
    assert(a.top>=a.bottom-1);
    assert(a.w<=a.viewport+1);
   }
   previous=i;
   assert.deepEqual(consoleErrors,[]);
  }
 }
 assert.deepEqual(consoleErrors,[]);
}finally{await browser.close();server.close();}
