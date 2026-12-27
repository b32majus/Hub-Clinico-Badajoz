import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const x=createRequire(import.meta.url)('../../vendor/sheetjs/xlsx.full.min.js');
export async function identificarReuma(page,base){
    const corpus=JSON.parse(readFileSync(new URL('../fixtures/reuma_read/corpus_v1.json',import.meta.url)));
    const book=x.utils.book_new();
    for(const [name,rows] of Object.entries(corpus.sheets)) x.utils.book_append_sheet(book,x.utils.json_to_sheet(rows),name);
    x.utils.book_append_sheet(book,x.utils.json_to_sheet([{Nombre_Completo:'Sintetico Profesional Uno',Cargo:'Reumatologia'}]),'Profesionales');
    await page.goto(base+'reuma_index.html');
    await page.setInputFiles('#gateExcelInput',{name:'sintetico.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(x.write(book,{type:'array',bookType:'xlsx'}))});
    await page.waitForSelector('#gateStepSelect:not(.hidden)');
    const name=await page.locator('#gateProfessionalSelect option').evaluateAll(o=>o.map(x=>x.value).find(Boolean));
    await page.selectOption('#gateProfessionalSelect',name);
    await page.click('#gateConfirmBtn');
    await page.waitForSelector('#sessionGate',{state:'hidden'});
}
