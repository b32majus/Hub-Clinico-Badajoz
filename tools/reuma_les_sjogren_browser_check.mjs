#!/usr/bin/env node
// REU-00–05. Solo interacción pública. --referencia captura la versión de origen.
import { COLUMNAS_VISITA_COMPLETA } from './reuma_columnas_del_codigo.mjs';
import { prepararLibroV2 } from './reuma_synthetic_workbook.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadPlaywrightFromNpx() {
    for (const binDirectory of String(process.env.PATH || '').split(path.delimiter)) {
        const nodeModules = path.resolve(binDirectory, '..');
        for (const candidate of [nodeModules, path.join(nodeModules, 'lib', 'node_modules')]) {
            if (existsSync(path.join(candidate, 'playwright', 'package.json'))) {
                return createRequire(path.join(candidate, '__fh_d4b2_loader.cjs'))('playwright');
            }
        }
    }
    throw new Error('Playwright not found. Run with a PATH exposing a playwright node_modules.');
}
const { chromium } = loadPlaywrightFromNpx();
function chromiumExecutable() {
    if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
    const bundled = chromium.executablePath();
    if (existsSync(bundled)) return bundled;
    const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
    if (!existsSync(cache)) return bundled;
    const candidates = readdirSync(cache)
        .filter((entry) => entry.startsWith('chromium_headless_shell-'))
        .sort().reverse()
        .map((entry) => path.join(cache, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
    return candidates.find(existsSync) || bundled;
}

const mime = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json'],
    ['.svg', 'image/svg+xml'], ['.png', 'image/png']
]);
const server = createServer((request, response) => {
    const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'farmacia_index.html';
    const file = path.resolve(ROOT, relative);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
    try {
        if (!statSync(file).isFile()) throw new Error('not_file');
        response.writeHead(200, { 'content-type': mime.get(path.extname(file).toLowerCase()) || 'application/octet-stream', 'cache-control': 'no-store' });
        createReadStream(file).pipe(response);
    } catch {
        response.writeHead(404).end('Not found');
    }
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const base = `http://127.0.0.1:${server.address().port}/`;

let passed = 0;
const failures = [];
async function test(name, fn) {
    try { await fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.message}`); }
}

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(['clipboard-read','clipboard-write']);
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));




const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-les_sjogren-')), 'reuma_les_sjogren_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    for (const hoja of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    prepararLibroV2(XLSX, wb);
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}

async function pasarPuerta() {
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', workbookPath);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const prof = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
}

page.setDefaultTimeout(5000);
const anterior = process.argv.includes('--referencia');
const l = (s) => page.locator(s);
const esperar = () => page.waitForTimeout(300);
async function elegir(id, texto) {
    if (await l('#'+id).isVisible() && !await l('#'+id+' + .custom-select__trigger').isVisible()) {
        return l('#'+id).selectOption({label:texto});
    }
    await l('#'+id+' + .custom-select__trigger').click();
    await l('[role="option"]:visible').filter({hasText:texto}).first().click();
}
async function abrir(campo) {
    const control = l('#'+campo);
    if (await control.isVisible()) return;
    const seccion = control.locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " collapsible-section ")][1]');
    const cabecera = seccion.locator(':scope > .collapsible-header');
    if (await cabecera.count() && !await cabecera.evaluate(el => el.classList.contains('active'))) {
        await cabecera.click();
    }
}
async function exportar() {
    await l('#btnExportarTXT').click();
    await esperar();
    const nota = await page.evaluate(() => navigator.clipboard.readText());
    await l('#btnEstructurarCSV').click();
    await esperar();
    const fila = (await page.evaluate(() => navigator.clipboard.readText())).split('\t');
    assert.equal(fila.length,COLUMNAS_VISITA_COMPLETA);
    return {fila:[null,...fila],nota}; // Posiciones del contrato desde 1.
}
async function caso(visita, les, completo) {
    const suf = les ? 'Les':'Sjogren';
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    const descartar = l('#reuPendiente').getByRole('button', { name: 'Descartar borrador' });
    if (await descartar.isVisible()) {
        await descartar.click();
        await descartar.waitFor({ state: 'hidden' });
    }
    await page.goto(base+visita+'.html');
    await esperar();
    await elegir('diagnosticoPrimario',les?'Lupus':'Sjögren');
    await l('#idPaciente').fill('SYN-000-512');
    await l('#fechaVisita').fill('2026-12-27');
    if (!anterior && !completo) {
        await l('.ana-btn.badge-positive').click();
        await l('#anaTitulo').selectOption('1/160');
        await l('#anaPatron').selectOption('Moteado');
        await l('.ana-btn.badge-negative').click();
        assert.equal(await l('#anaDetalle').isVisible(),false);
        await l('.ana-btn.badge-positive').click();
        assert.equal(await l('#anaTitulo').inputValue(),'');
        assert.equal(await l('#anaPatron').inputValue(),'');
        await l('#anaTitulo').selectOption('1/160');
        if (!les) await l('.fr-btn.badge-positive').click();
    }
    if (les) {
        await abrir('sledaiArthritis');
        assert.equal(await l('#sledai2kResult').inputValue(),'');
        await l('#sledaiArthritis').selectOption('SI');
        assert.equal(await l('#sledai2kResult').inputValue(), '', 'un criterio presente no completa el índice');
        await l('#sledaiConfirmarResto').click();
        assert.equal(await l('#sledai2kResult').inputValue(), '4');
        await abrir('sliccOcular');
        await l('#sliccOcular').fill('1');
        await elegir('broteActual','Sí leve');
        await l('#tipoBrote').fill('BROTE-SINTETICO');
        await elegir('broteActual','No');
        if (!anterior) assert.equal(await l('#tipoBrote').inputValue(),'');
    } else {
        await abrir('essdaiConstitutional');
        await l('#essdaiConstitutional').selectOption('1');
        await abrir('esspriSequedad');
        await l('#esspriSequedad').fill('6');
        await l('#esspriFatiga').fill('3');
        assert.equal(await l('#esspriResult').inputValue(),'');
        await l('#esspriDolor').fill('0');
        assert.equal(Number(await l('#esspriResult').inputValue()),3);
        await l('#esspriDolor').fill('');
        assert.equal(await l('#esspriResult').inputValue(),'');
        await l('#esspriDolor').fill('0');
        if (!anterior) {
            for (const id of ['Constitutional','Glandular','Biological','CentralNervousSystem']) {
                const niveles = await l('#essdai'+id+' option').evaluateAll(nodes=>nodes.map(el=>el.value));
                assert.deepEqual(niveles, id.startsWith('Central') ? ['','0','2','3'] : ['','0','1','2']);
            }
        }
    }
    await abrir('pcrValue');
    await l('#pcrValue').fill('2');
    await elegir('pcrUnit','mg/dL');
    await l('#vsgValue').fill('13');
    await abrir('evaDolor');
    await l('#evaDolor').fill('7');
    if (!completo) {
        assert.equal(await l('#pcr'+suf).isVisible(),false);
        if (!anterior) {
            assert.equal(await l('#ana'+suf+', #frSjogren').count(),0);
        }
        assert.equal(await l('#vsg'+suf).isVisible(),false);
        await abrir('evaDolor'+suf);
        await l('#evaDolor'+suf).fill('2');
        await l('#evaFatiga'+suf).fill('8');
    }
    const total = les?'#sliccAcrSdi':'#essdaiResult';
    if (completo) {
        const dominios = l(les?'.slicc-domain':'.essdai-domain');
        assert.equal(await dominios.count(),12);
        for (const control of await dominios.all()) {
            if (les) await control.fill('0');
            else await control.selectOption('0');
        }
        if (!les) {
            await l('#essdaiCentralNervousSystem').selectOption('2');
            assert.equal(await l(total).inputValue(),'10');
            await l('#essdaiCentralNervousSystem').selectOption('0');
        }
        const ids = les?['lesCutaneo','lesArticular']:['sjogrenOcular','sjogrenOral'];
        await abrir(ids[0]);
        await l('#'+ids[0]).selectOption('SI');
        await l('#'+ids[1]).selectOption('NO');
        await page.waitForTimeout(1250);
        await page.reload();
        await l('dialog[aria-labelledby="reuTituloDecision"]').getByRole('button', { name: 'Continuar visita' }).click();
        assert.equal(await l('#'+ids[0]).inputValue(),'SI');
        assert.equal(await l('#'+ids[1]).inputValue(),'NO');
        if (les) assert.equal(await l('#tipoBrote').inputValue(),'');
    }
    if (!anterior) {
        const bloque = l('#reuMedicacion [data-familia="FAMEs"]');
        await abrir('reuMedicacion');
        if (visita === 'seguimiento') await bloque.locator('.add-treatment-line-btn').click();
        await bloque.locator('.drug-autocomplete__input').fill('leflunomida');
        await bloque.locator('.drug-autocomplete__item:visible').filter({hasText:/leflunomida/i}).first().click();
        await bloque.getByRole('button',{name:'Inicio',exact:true}).click();
    }
    await l('#btnSolicitudFH').click();
    await esperar();
    const solicitud = await page.evaluate(()=>navigator.clipboard.readText());
    assert.match(solicitud,/SOLICITUD A FARMACIA/);
    const {fila:f,nota} = await exportar();
    const m = les?374:449;
    if (!anterior) {
        console.log(JSON.stringify({visita,suf,completo,nota,solicitud,estados:f.slice(m,m+10),indice:f[les?368:443]}));
        assert.deepEqual(f.slice(m,m+10),completo?['SI','NO',...Array(8).fill('ND')]:Array(10).fill('ND'));
        const otro = les?449:374;
        assert.deepEqual(f.slice(otro,otro+10),Array(10).fill('NA'));
        assert.equal(f[les?368:443],completo?'0':'');
        const d = les?427:480;
        assert.deepEqual(f.slice(d,d+12),completo?Array(12).fill('0'):['1',...Array(11).fill('ND')]);
        if (les) {
            assert.equal(f[370],'No');
            assert.equal(f[371],'ND');
            assert.equal(f[367],'4');
            assert.equal(f.slice(403,427).filter(v=>v==='NO').length,23);
        } else assert.deepEqual(f.slice(439,443),['6','3','0','3.00']);
        assert.deepEqual([f[144],f[145],f[567]],['2','13','mg/dL']);
        if (!completo) {
            assert.equal(f[269],'POSITIVO');
            assert.equal(f[les?385:460],'1/160');
            if (!les) assert.deepEqual([f[10],f[461]],['POSITIVO','']);
        }
        const lab = les?395:473;
        assert.deepEqual(f.slice(lab,lab+2),['','']);
        const nombre = les?'LES':'Sjögren';
        for (const salida of [nota,solicitud]) {
            assert.ok(!salida.includes('BROTE-SINTETICO'));
            assert.equal(salida.includes(les?'SLICC/ACR SDI':'ESSDAI'),completo);
            for (const dato of ['PCR 2 mg/dL','VSG 13 mm/h','EVA dolor general 7']) assert.ok(salida.includes(dato),dato);
            if (!completo) {
                assert.match(salida,/ANA general POSITIVO/i);
                assert.ok(salida.includes('ANA '+nombre+' 1/160') && !salida.includes('Revisar ANA'));
                if (!les) assert.ok(salida.includes('FR general POSITIVO') && !salida.includes('Revisar FR'));
                for (const dato of ['EVA dolor '+nombre+' 2','Revisar EVA dolor']) assert.ok(salida.includes(dato),dato);
                if (!les) assert.ok(salida.includes('ESSPRI fatiga 3') && salida.includes('EVA fatiga Sjögren 8'));
            }
        }
        return;
    }
    console.log(visita,suf,{indices:f.slice(367,372),items:f.slice(403,427),sdi:f.slice(427,439),sj:f.slice(439,444),
        ess:f.slice(480,492),man:f.slice(m,m+10),lab:[f[144],f[145],f[567],f[les?395:473],f[les?396:474]],nota});
}
try {
    await pasarPuerta();
    for (const visita of ['primera_visita','seguimiento']) {
        for (const les of [true,false]) {
            if (process.env.VISITA && process.env.VISITA !== visita) continue;
            if (process.env.PATOLOGIA && process.env.PATOLOGIA !== (les?'les':'sjogren')) continue;
            for (const completo of anterior ? [false] : [false,true]) {
                if (process.env.CASO && process.env.CASO !== (completo?'completo':'parcial')) continue;
                await test(visita+' '+(les?'LES':'Sjogren')+' '+(completo?'completo':'parcial'),()=>caso(visita,les,completo));
            }
        }
    }
    assert.deepEqual(consoleErrors,[]);
} finally {
    await browser.close();
    server.close();
    fs.unlinkSync(workbookPath);
    fs.rmdirSync(path.dirname(workbookPath));
}
console.log(passed+' PASS, '+failures.length+' FAIL');
if (failures.length) process.exitCode = 1;
