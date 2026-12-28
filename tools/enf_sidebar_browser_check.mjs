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
