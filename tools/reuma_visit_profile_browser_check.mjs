#!/usr/bin/env node
// REU-06 y REU-07. Portapapeles real, libro sintético y reapertura en otra sesión.
import perfil from '../modules/reuma_visit_profile.js';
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

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(['clipboard-read','clipboard-write']);
let page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
const consoleErrors = [];
page.on('console', (message) => { if (message.type() === 'error' && message.text().indexOf('Failed to load resource') === -1) consoleErrors.push(message.text()); });
page.on('pageerror', (error) => consoleErrors.push(String(error)));




const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const wb = XLSX.utils.book_new();
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-perfil-')), 'reuma_perfil_sintetico.xlsx');
{

    for (const hoja of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[...perfil.cabeceras]]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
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

page.setDefaultTimeout(12000);
const l = (s) => page.locator(s);
const esperar = () => page.waitForTimeout(300);
async function elegir(id, texto) {
    if (await l('#'+id).isVisible() && !await l('#'+id+' + .custom-select__trigger').isVisible()) {
        return l('#'+id).selectOption({label:texto});
    }
    await l('#'+id+' + .custom-select__trigger').click();
    await l('[role="option"]:visible').filter({hasText:texto}).first().click();
}
async function abrir(t, campo) {
    if (await l('#'+campo).isVisible()) return;
    await l('.header-icon-text:visible').filter({hasText:t}).first().click();
}
async function exportar(ancho = perfil.tratamiento.cabeceras.length) {
    await page.evaluate(()=>navigator.clipboard.writeText(''));
    await l('#btnExportarTXT').click();
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).length>10).catch(async e=>{
        console.log('TXT',consoleErrors, (await l('body').innerText()).slice(-570));
        throw e;
    });
    const nota = await page.evaluate(() => navigator.clipboard.readText());
    await l('#btnEstructurarCSV').click();
    await l('#postExportChecklist').waitFor().catch(async error => {
        console.log('Excel',consoleErrors,(await l('body').innerText()).slice(-800));
        throw error;
    });
    const fila = (await page.evaluate(() => navigator.clipboard.readText())).split('\t');
    assert.equal(fila.length,ancho);
    return {fila:[null,...fila],nota}; // Posiciones desde 1.
}

const rutas = [
    ['AR', 'Reumatoide', 'M06.9'], ['APS', 'Psoriásica', 'L40.50'],
    ['ESPA', 'Espondiloartritis', 'M45.9'], ['LES', 'Lupus', 'M32.9'], ['SJOGREN', 'Sjögren', 'M35.00']
];
const guardar = libro => fs.writeFileSync(workbookPath, XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' }));
async function nuevaSesion() {
    await page.context().close();
    const sesion = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await sesion.grantPermissions(['clipboard-read','clipboard-write']);
    page = await sesion.newPage();
    page.setDefaultTimeout(12000);
    page.on('dialog', d => d.accept());
    page.on('pageerror', e => consoleErrors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !m.text().includes('Failed to load resource')) consoleErrors.push(m.text()); });
}
async function isReallyHitTestable(page, selector) {
    return page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return !!top && (top === el || el.contains(top));
    }, selector);
}

async function openAncestorCollapsibles(page, selector) {
    for (let attempt = 0; attempt < 4; attempt++) {
        if (await isReallyHitTestable(page, selector)) return true;
        const headers = page.locator(selector).first().locator(
            'xpath=ancestor::*[contains(@class,"collapsible-section")]/button[contains(@class,"collapsible-header")]'
        );
        const count = await headers.count();
        if (!count) return false;
        let clicked = false;
        for (let i = 0; i < count; i++) {
            const header = headers.nth(i);
            const isActive = await header.evaluate((el) => el.classList.contains('active'));
            if (!isActive) {
                await header.click();
                clicked = true;
                await page.waitForTimeout(650);
            }
        }
        if (!clicked) return isReallyHitTestable(page, selector);
    }
    return isReallyHitTestable(page, selector);
}

/**
 * Satisfies the pre-existing AR form validation through supported
 * interactions only: real homunculus NAD/NAT region clicks, the real ANA
 * biomarker badge and real inputs (the readonly DAS28/CDAI/SDAI results are
 * populated by the app's own score wiring). No DOM value is written directly.
 */
async function satisfyArForm(page, kind) {
    const rigidezId = kind === 'primera' ? '#rigidezMatutinaAR' : '#rigidezMatutinaARSeg';
    for (const selector of ['#pcrValue', '#vsgValue', '#evaGlobal', '#evaMedico', rigidezId, '#das28NAD', '.homunculus-svg-wrapper']) {
        const visible = await openAncestorCollapsibles(page, selector);
        if (!visible) throw new Error('no fue posible hacer visible ' + selector + ' mediante interacción soportada');
    }

    await page.locator('.homunculus-mode-btn[data-mode="nad"]').click();
    await page.locator('[data-region-id="hombro-derecho"]').first().click();
    await page.locator('.homunculus-mode-btn[data-mode="nat"]').click();
    await page.locator('[data-region-id="hombro-izquierdo"]').first().click();
    await page.locator('.ana-btn[data-value="positivo"]').first().click();

    await page.locator('#pcrValue').first().fill('30');
    // #668: la unidad PCR ya no viene preseleccionada; sin ella no se calcula DAS28-CRP.
    await page.locator('#pcrUnit').first().selectOption('mg/L');
    await page.locator('#vsgValue').first().fill('20');
    await page.locator('#evaGlobal').first().fill('3');
    await page.locator('#evaMedico').first().fill('2');
    await page.locator(rigidezId).first().fill('30');
    await page.waitForTimeout(350);
}

async function abrirVisita(tipo, texto, cip) {
    await page.goto(base+tipo+'.html');
    await esperar();
    await elegir('diagnosticoPrimario', texto);
    if (tipo === 'primera_visita' && texto === 'Lupus') {
        await elegir('diagnosticoPrimario','Psoriásica');
        assert.ok(await openAncestorCollapsibles(page,'#tratamientosPsoriasisSection .group-label'));
        await elegir('psoriasisTopicoSelect','Análogos Vitamina D');
        await elegir('diagnosticoPrimario','Lupus');
    }
    if (texto === 'Espondiloartritis') await l('.hla-btn.badge-positive').click();
    if (await l('#situacionDiagnostica').isEnabled()) await l('#situacionDiagnostica').selectOption('Diagnóstico conocido');
    await elegir('diagnosticoPrimario', texto === 'Lupus' ? 'Sjögren' : 'Lupus');
    if (texto === 'Sjögren') {
        // La visita cambia de lupus a Sjögren. La proteína oculta tampoco debe salir en TXT ni Excel.
        assert.ok(await openAncestorCollapsibles(page,'#lab_Proteinuria_Metodo'));
        await l('#lab_Proteinuria_Metodo').selectOption('24 h');
        await l('#lab_Proteinas_24h').fill('410');
    }
    assert.equal(await l('#situacionDiagnostica').inputValue(),'');
    assert.equal(await l('.hla-btn.badge-positive').getAttribute('aria-pressed'),'false');
    await elegir('diagnosticoPrimario', texto);
    await l('#idPaciente').fill(cip);
    await l('#fechaVisita').fill('2026-12-27');
    await l('#diagnosticoSecundario').selectOption('__otro');
    await l('#secundarioOtro').fill('Secundario sintético');
    if (tipo === 'primera_visita') await l('#nombrePaciente').fill('Caso '+cip);
    if (texto === 'Reumatoide') await satisfyArForm(page,tipo==='primera_visita'?'primera':'seguimiento');
}
async function bloqueo(mensaje) {
    await page.evaluate(()=>navigator.clipboard.writeText(''));
    await l('#btnExportarTXT').click();
    await page.waitForFunction(async()=> (await navigator.clipboard.readText()).length>10).catch(async e=>{
        console.log('TXT',consoleErrors, (await l('body').innerText()).slice(-570));
        throw e;
    });
    const nota = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(nota.length > 10);
    await l('#btnEstructurarCSV').click();
    await page.getByText(mensaje, { exact: false }).first().waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), nota);
    assert.equal(await l('#postExportChecklist').count(),0);
    assert.equal(await l('#idPaciente').inputValue(),'SYN-777-888');
}
async function linea(scope) {
    await l(scope+' .drug-autocomplete__input').fill('leflunomida');
    await l(scope+' .drug-autocomplete__item:visible').filter({hasText:/leflunomida/i}).first().click();
}
async function probarAnalitica(n,hoja) {
    assert.ok(await openAncestorCollapsibles(page,'#lab_Sangre_Fecha'));
    await l('#lab_Sangre_Fecha').fill('2026-12-18');
    assert.ok(await l('textarea#otrosHallazgosAnalitica').isVisible());
    if(n===4) await l('#otrosHallazgosAnalitica').fill('Observación sintética');
    assert.equal(await l('#lab_Sangre_Hora, #lab_Orina_Hora, #lab_Sangre_Revisada_ID, #lab_Orina_Revisada_ID, #lab_Filtrado_Metodo, select[id^="lab_"][id$="_Estado"]').count(),0);
    assert.equal(await l('#pcrValue').getAttribute('type'),'number');
    await l('#pcrValue').fill('2.4');
    await l('#pcrUnit').selectOption('mg/dL');
    if(n===6) {
        await l('#pcrValue').fill('');
        await l('#vsgValue').fill('');
        for(const id of ['das28CrpResult','das28EsrResult']) assert.equal(await l('#'+id).inputValue(),'');
        assert.equal(await l('#sdaiResult').inputValue(),'Incompleto');
        assert.ok(await l('#cdaiResult').inputValue());
        await l('#pcrValue').fill('2.4');
        await l('#vsgValue').fill('20');
    }
    if(n===8) await l('#pcrUnit').selectOption('');
    await l('#labHemograma > summary').click();
    await l('#lab_Hemoglobina').fill('13.2');
    await l('#lab_Leucocitos').fill('5200');
    await l('#lab_Hemograma_Anemia').check();
    await l('#lab_Hemograma_Sin_hallazgos').check();
    assert.ok(!await l('#lab_Hemograma_Anemia').isChecked());
    const abierto=await l('#labRenal').evaluate(e=>e.open);
    assert.equal(abierto,['LES','SJOGREN'].includes(hoja));
    if(!abierto) await l('#labRenal > summary').click();
    await l('#lab_Filtrado').fill('90');
    await l('#lab_Orina_Fecha').fill('2026-12-19');
    if(hoja==='LES') {
        await l('#lab_Proteinuria_Metodo').selectOption('24 h');
        await l('#lab_Proteinas_24h').fill('209');
        if(n===4) {
            await l('#lab_Proteinuria_Metodo').selectOption('Cociente');
            assert.equal(await l('#lab_Proteinas_24h').inputValue(),'');
            assert.equal(await l('#lab_Proteinas_24h').isVisible(),false);
            await l('#lab_Cociente_PC').fill('31');
            await l('#lab_Cociente_PC_Unidad').selectOption('mg/g');
        }
    } else {
        assert.equal(await l('#labProteinuria').isVisible(),false);
        for(const k of ['Proteinuria_Metodo','Proteinas_24h','Cociente_PC','Cociente_PC_Unidad']) {
            const campo=l('#lab_'+k);
            assert.ok(await campo.isDisabled(),k);
            assert.equal(await campo.inputValue(),'',k);
        }
    }
    await l('#lab_Sedimento_Hematuria').check();
    await l('#lab_Sedimento_Sin_hallazgos').check();
    assert.equal(await l('#lab_Sedimento_Hematuria').isChecked(),false);
    await l('#lab_Sedimento_Hematuria').check();
    assert.equal(await l('#lab_Sedimento_Sin_hallazgos').isChecked(),false);
    if(hoja==='LES') assert.ok(!await l('#pcrLes').isVisible());
}
// El libro puede contener resultados previos con cota y estado, aunque la nueva captura sea numérica.
const previaLES = {
    ID_Paciente:'SYN-666-004', Fecha_Visita:'2026-12-10', Tipo_Visita:'Primera Visita',
    Diagnostico_Primario:'Lupus', Codigo_CIE10:'M32.9', Acto_ID:'ActoPrevioLES',
    Sangre_ID:'MuestraPreviaLES', Sangre_Fecha:'2026-12-09', Sangre_Hora:'09:20',
    PCR_Estado:'<', PCR_Limite:'5', PCR_Unidad:'mg/dL', VSG_Estado:'Pendiente',
    Leucocitos_Estado:'Pendiente', Filtrado_Estado:'≥', Filtrado:'90', Filtrado_Metodo:'CKD-EPI'
};
async function comprobarHistorial(id) {
    const bloque=l('#'+id);
    assert.equal(await bloque.evaluate(e=>e.open),false);
    await bloque.locator('summary').first().click();
    const tabla=bloque.locator('table:visible');
    await tabla.waitFor();
    assert.doesNotMatch(await bloque.innerText(),/sin comparación|muestras fechadas|→/i);
    const sangre=tabla.locator('tbody[data-grupo="Sangre"]');
    const orina=tabla.locator('tbody[data-grupo="Orina"]');
    const fechas=sangre.locator('th[scope="col"]').filter({hasText:/\d{2}\/\d{2}\/\d{4}/});
    assert.match(await fechas.nth(0).innerText(),/18\/12\/2026/);
    assert.match(await fechas.nth(1).innerText(),/09\/12\/2026/);
    assert.match(await orina.locator('th[scope="col"]').first().innerText(),/19\/12\/2026/);
    const cifras=(grupo,nombre)=>grupo.locator('tr').filter({has:page.getByRole('rowheader',{name:nombre,exact:true})}).locator('td');
    assert.match(await cifras(sangre,'Hemoglobina').first().innerText(),/13,2\s*g\/dL/);
    assert.match(await cifras(sangre,'PCR').first().locator('strong').innerText(),/2,4\s*mg\/dL/);
    assert.match(await cifras(sangre,'PCR').nth(1).innerText(),/<\s*5\s*mg\/dL/);
    assert.match(await cifras(sangre,'VSG').nth(1).innerText(),/Pendiente/);
    assert.match(await cifras(sangre,'Filtrado estimado').nth(1).innerText(),/≥\s*90.*CKD-EPI/);
    assert.match(await cifras(orina,'Cociente proteína/creatinina').first().innerText(),/31\s*mg\/g/);
}
async function comprobarPerfil(entrada) {
    const ancho = perfil.tratamiento.cabeceras.length;
    const plantilla = nombre => XLSX.read(fs.readFileSync(path.join(ROOT,'data','ReumaNEXus_'+nombre+'_REVISION.xlsx')));
    const libro = plantilla('REU13');
    XLSX.utils.sheet_add_aoa(libro.Sheets.LES,[perfil.tratamiento.cabeceras.map(k=>previaLES[k]??'')],{origin:-1});
    guardar(entrada === 'V2' ? wb : plantilla(entrada));
    await nuevaSesion();
    await pasarPuerta();
    let n=0;
    for(const tipo of ['primera_visita','seguimiento']) {
        for(const [hoja, texto, cie] of rutas) {
            const cip='SYN-666-'+String(++n).padStart(3,'0');
            await abrirVisita(tipo,texto,cip);
            assert.equal(await l('#situacionDiagnostica').isDisabled(),false);
            const primario = hoja.toLowerCase();
            const asociado = hoja === 'AR' ? 'sjogren' : 'ar';
            const etiqueta = await l('#diagnosticoPrimario option[value="'+asociado+'"]').innerText();
            assert.ok(await l('#diagnosticoSecundario option[value="'+primario+'"]').isDisabled());
            assert.equal(await l('#secundarioOtro').inputValue(),'Secundario sintético');
            if (n !== 4) {
                await l('#diagnosticoSecundario').selectOption(asociado);
                assert.equal(await l('#secundarioOtro').inputValue(),'');
                assert.ok(!(await l('#secundarioOtro').isVisible()));
            }
            const estado = perfil.situaciones[(n-1)%3];
            await l('#situacionDiagnostica').selectOption(estado);
            await probarAnalitica(n,hoja);
            assert.equal(await l('#diagnosticoPrimario').inputValue(),primario);
            assert.ok((await l('#codigoCie10Diagnostico').textContent()).includes(cie));
            if (hoja==='LES') {
                await l('.ana-btn.badge-positive').click();
                await l('#anaTitulo').selectOption('1/160');
                await l('#anaPatron').selectOption('Moteado');
                if (n===4) {
                    await page.waitForTimeout(1250);
                    await page.reload();
                    await page.getByRole('button',{name:'Continuar visita'}).click();
                    await page.waitForFunction(()=>document.querySelector('#anaPatron').value==='Moteado');
                    assert.equal(await l('#situacionDiagnostica').inputValue(),estado);
                    assert.equal(await l('#secundarioOtro').inputValue(),'Secundario sintético');
                    await abrir('Plan Terapéutico','fameDose');
                    await linea('.drug-autocomplete:has(#fameSelect)');
                    await l('#reuMedicacion [data-familia="FAMEs"]').getByRole('button',{name:'Inicio',exact:true}).click();
                    await l('#btnSolicitudFH').click();
                    await page.waitForFunction(()=>navigator.clipboard.readText().then(s=>s.includes('SOLICITUD A FARMACIA')));
                    const fh=await page.evaluate(()=>navigator.clipboard.readText());
                    assert.ok(fh.includes(estado) && fh.includes('Secundario sintético'));
                    assert.ok(fh.includes('Hemoglobina 13,2') && fh.includes('31 mg/g'),fh);
                }
            }
            if (hoja==='SJOGREN') await l('.fr-btn.badge-negative').click();
            const {fila,nota} = await exportar(ancho);
            assert.equal(fila[647],estado);
            assert.ok(nota.includes(estado));
            assert.equal(fila[8],n===4 ? 'Secundario sintético' : etiqueta);
            assert.equal(fila[9],'ND');
            assert.ok(!fila.includes('Análogos Vitamina D') && !nota.includes('Análogos Vitamina D'));
            if (hoja==='LES') assert.deepEqual([fila[269],fila[385]],['POSITIVO','1/160 · Moteado']);
            if (hoja==='SJOGREN') assert.deepEqual([fila[10],fila[461]],['NEGATIVO','']);

            assert.equal(fila[1],cip);
            {
                const v=k=>fila[perfil.lab.cabeceras.indexOf(k)+1];
                assert.ok(nota.includes('Hemoglobina 13,2'),nota);
                if(n===4) {
                    assert.equal(v('Otros_Hallazgos_Analitica'),'Observación sintética');
                    assert.match(nota,/Observación sintética/);
                }
                assert.equal(nota.includes('31 mg/g'),n===4);
                assert.equal(nota.includes('209 mg/24 h'),n===9);
                assert.doesNotMatch(nota,/410 mg\/24 h/);
                for(const k of ['Sangre_Hora','Orina_Hora','Sangre_Revisada_ID','Orina_Revisada_ID','Filtrado_Metodo','PCR_Limite'])
                    assert.equal(v(k),'',k);
                for(const k of ['PCR','Leucocitos','Hemoglobina','Filtrado']) assert.equal(v(k+'_Estado'),'Exacto',k);
                assert.equal(v('Leucocitos'),'5200');
                assert.equal(v('Sangre_Fecha'),'2026-12-18');
                assert.equal(v('Orina_Fecha'),'2026-12-19');
                assert.equal(v('Filtrado'),'90');
                assert.equal(v('Hemograma_Anemia'),'');
                assert.equal(v('Sedimento_Hematuria'),'SI');
                assert.equal(v('Proteinuria_Metodo'),n===4?'Cociente':n===9?'24 h':'');
                assert.equal(v('Proteinas_24h'),n===9?'209':'');
                assert.equal(v('Proteinas_24h_Estado'),n===9?'Exacto':'');
                assert.equal(v('Cociente_PC'),n===4?'31':'');
                assert.equal(v('Cociente_PC_Unidad'),n===4?'mg/g':'');
                assert.equal(v('Cociente_PC_Estado'),n===4?'Exacto':'');
                assert.equal(v('PCR_Unidad'),n===8?'':'mg/dL');
                if(n===8) assert.match(nota,/unidad no consta/);
                if(n===6) {
                    assert.equal(v('VSG_Estado'),'Exacto');
                    assert.equal(v('VSG'),'20');
                    for(const k of ['DAS28_CRP_Result','DAS28_ESR_Result','SDAI_Result']) assert.ok(v(k),k);
                }
                assert.equal(v('PCR').replace(',','.'),'2.4');
            }
            assert.equal(fila[580],cie);

            assert.ok(await l('#postExportChecklist').innerText().then(s=>s.includes(hoja)));
            XLSX.utils.sheet_add_aoa(libro.Sheets[hoja],[fila.slice(1)],{origin:-1});
            console.log('PASS',tipo,hoja,cie,cip);
            await l('#btnNuevoPaciente').click();
            await esperar();
        }
    }
    guardar(libro);
    await nuevaSesion();
    await pasarPuerta();
    const leido = XLSX.read(fs.readFileSync(workbookPath));
    for (const [hoja,,cie] of rutas) {
        const rows = XLSX.utils.sheet_to_json(leido.Sheets[hoja]);
        if(hoja==='LES') assert.equal(rows.shift().Acto_ID,previaLES.Acto_ID);
        assert.equal(rows.length,2);
        for (const r of rows) {
            assert.equal(r.Codigo_CIE10,cie);
            assert.equal(r.Situacion_Diagnostica,perfil.situaciones[(Number(r.ID_Paciente.slice(-3))-1)%3]);
            const ids = await page.evaluate(id=>HubTools.data.getPatientHistory(id).allVisits.map(v=>v.ID_Paciente),r.ID_Paciente);
            assert.deepEqual(ids,r.ID_Paciente===previaLES.ID_Paciente?[r.ID_Paciente,r.ID_Paciente]:[r.ID_Paciente]);
        }
    }
    await page.goto(base+'dashboard_search.html');
    await l('#dashboardSearchInput').fill('SYN-666-004');
    await l('#dashboardSearchButton').click();
    await l('#patientIdBadge').filter({hasText:'SYN-666-004'}).waitFor();
    const panel = await l('#patientDiagnosisDetail').innerText();
    assert.ok(panel.includes('Secundario sintético'));
    assert.equal(panel.includes('En estudio'),true);
    await comprobarHistorial('labPanel');
    await l('#btnSeguimiento').click();
    await page.waitForFunction(()=>document.querySelector('#idPaciente')?.value==='SYN-666-004');
    assert.equal(await l('#diagnosticoPrimario').inputValue(),'les');
    await l('#diagnosticoAnterior').waitFor();
    assert.equal(await l('#situacionDiagnostica').inputValue(),'En estudio');
    assert.equal(await l('#secundarioOtro').inputValue(),'Secundario sintético');
    assert.equal((await l('#diagnosticoAnterior').innerText()).includes('En estudio'),true);
    const historico = await l('#anaContainer [data-previo]').innerText();
    assert.match(historico,/Resultado de la última visita positivo.*27\/12\/2026/);
    assert.doesNotMatch(historico,/1\/160|Moteado/);
    assert.ok(await l('.ana-btn.badge-unknown').evaluate(el=>el.classList.contains('active')));
    await l('#fechaVisita').fill('2026-12-27');
    {
        assert.ok(await openAncestorCollapsibles(page,'#lab_Sangre_Fecha'));
        await comprobarHistorial('labAnterior');
        for(const k of ['pcrValue','lab_Sangre_Fecha','lab_Orina_Fecha','lab_Hemoglobina','lab_Proteinuria_Metodo'])
            assert.equal(await l('#'+k).inputValue(),'',k);
        assert.equal(await l('#lab_Sangre_Revisada_ID, #lab_Orina_Revisada_ID').count(),0);
        // Las referencias antiguas siguen siendo incompatibles con una nueva muestra en la misma fila.
        assert.match(perfil.lab.validar({Acto_ID:previaLES.Acto_ID,Sangre_ID:previaLES.Sangre_ID,Sangre_Revisada_ID:'OtraMuestra'},{}),/sin mezclar ambas/);
    }
    const {fila: nueva,nota: notaNueva} = await exportar(ancho);
    {
        const v=k=>nueva[perfil.lab.cabeceras.indexOf(k)+1];
        for (const k of ['Sangre_Revisada_ID','Orina_Revisada_ID','Sangre_ID','Orina_ID','Hemoglobina','Cociente_PC','PCR_Limite'])
            assert.equal(v(k),'',k);
        assert.doesNotMatch(notaNueva,/Hemoglobina 13,2|31 mg\/g|PCR < 5/);
    }
    assert.deepEqual([nueva[269],nueva[385]],['ND','']);
    assert.equal(nueva[647],'En estudio');
    await page.goto(base+'estadisticas.html');
    await page.waitForFunction(()=>document.querySelector('#kpiTotalPatients')?.textContent.trim()==='10');
    console.log('PASS perfil completo', entrada, '→ salida completa');
}

try {
    const viejo = XLSX.read(fs.readFileSync(workbookPath));
    if(!process.argv.includes('--solo-analitica')) {
    viejo.Sheets.AR = XLSX.utils.aoa_to_sheet([perfil.cabeceras.slice(0,579)]);
    guardar(viejo);
    await pasarPuerta();
    await abrirVisita('primera_visita','Espondiloartritis','SYN-777-888');
    assert.equal((await exportar()).fila[1],'SYN-777-888');
    await page.reload();
    assert.equal(await l('#idPaciente').inputValue(),'');
    await l('#idPaciente').fill('SYN-777-888');
    guardar(wb);
    const cambio = page.waitForEvent('filechooser');
    await l('#dbStatusIndicator').click();
    await (await cambio).setFiles(workbookPath);
    await page.getByText('Termina la visita y cambia el libro', {exact:false}).first().waitFor();
    assert.equal(await l('#idPaciente').inputValue(),'SYN-777-888');
    assert.equal(await page.evaluate(()=>HubTools.data.perfilLibro().version),'consulta');
    console.log('PASS libro parcial, salida completa, F5 e intento de cambiar de libro con captura intacta');
    await nuevaSesion();
    viejo.Sheets.AR.A1.v = 'Desconocida';
    guardar(viejo);
    await page.goto(base+'reuma_index.html');
    await page.setInputFiles('#gateExcelInput',workbookPath);
    await l('#gateLoadError:not(.hidden)').waitFor();
    assert.match(await l('#gateLoadError').textContent(),/no reconocido/);
    guardar(wb);
    await pasarPuerta();
    await abrirVisita('primera_visita','Espondiloartritis','SYN-777-888');
    await abrir('Plan Terapéutico','fameDose');
    await linea('.drug-autocomplete:has(#fameSelect)');
    for(let i=1;i<=18;i++) {
        await l('[data-type="plan-fame"]').click();
        await linea('#planFamesExtras article:last-child .treatment-extra');
    }
    await bloqueo('18 líneas de tratamiento');
    assert.equal(await l('#planFamesExtras .treatment-extra').count(),18);
    console.log('PASS formato desconocido y línea 19 sin truncar');
    await nuevaSesion();
    await pasarPuerta();
    if (!process.argv.includes('--solo-revision')) await comprobarPerfil('REU08');
    await comprobarPerfil('REU07');
    }
    if(process.argv.includes('--solo-analitica')) await comprobarPerfil('V2');
    await page.goto(base+'reuma_index.html');
    const carga = await page.evaluate(()=>HubTools.data.perfilLibro().carga);
    viejo.Sheets.AR = XLSX.utils.aoa_to_sheet([perfil.cabeceras.slice(0,579)]);
    guardar(viejo);
    const cambioInicio = page.waitForEvent('filechooser');
    await l('#csvBtn').click();
    await (await cambioInicio).setFiles(workbookPath);
    await page.waitForFunction(c=>HubTools.data.perfilLibro()?.carga!==c,carga);
    assert.equal(await page.evaluate(()=>HubTools.data.perfilLibro().version),'consulta');
    assert.equal(await page.evaluate(()=>sessionStorage.getItem('HubClinico_PacienteActual')),null);
    assert.deepEqual(consoleErrors,[]);
    console.log('PASS XLSX reabierto, panel, seguimiento y estadísticas, 10 pacientes y consola limpia');
} finally {
    await browser.close();
    server.close();
    fs.unlinkSync(workbookPath);
    fs.rmdirSync(path.dirname(workbookPath));
}
