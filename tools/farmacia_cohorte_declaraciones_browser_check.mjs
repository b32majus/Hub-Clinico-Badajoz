#!/usr/bin/env node
// Cohorte de la plantilla V2.
// Solo datos sintéticos.

import { abrirFH } from './lib/entrada_fh.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { abrirPruebaFarmacia } from './lib/farmacia_browser.mjs';

const require = createRequire(import.meta.url);
const { ROOT, browser, server, base, page, consoleErrors } = await abrirPruebaFarmacia();
const filename = 'PROMueve_FH_Continuidad_DEMO.xlsx';
try {
    page.setDefaultTimeout(5000);
    await abrirFH(page, base+'farmacia_index.html');
    await page.setInputFiles('#inputExcelFarmacia',path.join(ROOT,'templates', filename));
    await page.waitForFunction(()=>window.FarmaciaDataImports?.getBridgeReadModel()?.events.length===23);
    await abrirFH(page, base+'farmacia_estadisticas.html');
    await page.locator('#quick-filters-section details > summary').click();
    await page.waitForFunction(()=>document.querySelector('#summary-pacientes').textContent==='20');
    console.log(await page.textContent('#executive-summary'));
    for (let name of ['servicio','farmaco','ea']) console.log(name,await page.locator('#qf-'+name+' option').allTextContents());
    assert.equal(await page.textContent('#summary-farmacos'),'8');
    assert.equal(await page.textContent('#summary-servicios'),'2');
    assert.equal(await page.locator('#qf-servicio option').count(),3);
    assert.equal(await page.textContent('#summary-ea'),'0');
    await page.selectOption('#qf-ea','declared_present');
    assert.equal(await page.textContent('#summary-pacientes'),'2');
    await page.selectOption('#qf-ea_historia','yes');
    await page.selectOption('#qf-ea_ultima','declared_absent');
    assert.equal(await page.textContent('#summary-pacientes'),'0');
    await page.selectOption('#qf-ea_ultima','declared_present');
    assert.equal(await page.textContent('#summary-pacientes'),'2');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#exportReportBtn')]);
    const csv=require('fs').readFileSync(await download.path(),'utf8');
    assert.ok(csv.includes('declaration_history') && csv.includes('2026-06-08'));
    assert.ok(csv.includes('DEMO-CIP-DER-005') && csv.includes('DEMO-CIP-DIG-006'));
    assert.equal(csv.trim().split(/\r?\n/).length,3);
    await page.selectOption('#qf-servicio','Dermatología');
    assert.equal(await page.textContent('#summary-pacientes'),'1');
    assert.deepEqual(consoleErrors,[]);
    console.log('PASS cabecera, filtros, CSV y cruce de servicio');
} finally {await browser.close();server.close();}
