import { abrirFH } from './entrada_fh.mjs';
import assert from 'node:assert/strict';
export async function seguimientoLibro(page,base,cip){
    await abrirFH(page,base+'farmacia_index.html');
    await page.fill('#fhCipInput',cip);
    await page.click('#fhSearchBtn');
    await page.locator('#fhQvActions').getByRole('link',{name:/Panel/}).click({timeout:5000});
    await page.waitForURL(/farmacia_dashboard_paciente[.]html/);
    await page.locator('a.nx-shell__enlace[href*="farmacia_seguimiento.html"]').first().click({timeout:5000});
    await page.waitForURL(/farmacia_seguimiento[.]html/);
    await page.waitForFunction(c=>document.querySelector('#fhSegCip')?.value===c,cip,{timeout:10000});
    await page.selectOption('#fhSegServicio','Dermatología');
    await page.selectOption('#fhSegPatologia','Psoriasis');
    const id=await page.evaluate(()=>window.FarmaciaSeguimiento.getCurrentVisit().bridge_raw_act_identity);
    assert.equal(id.source,'workbook');
    assert.match(id.actId,/^FH-ACT-/);
    return id.actId;
}
