#!/usr/bin/env node
// tools/reuma_borrador_f5_browser_check.mjs
// Qué comprueba (issue #1076, decisión de Sil 05-12): Primera visita y Seguimiento de Reuma guardan un borrador en
// sessionStorage (nunca localStorage) ligado al paciente; tras F5 el formulario vuelve tal cual (mismo recolector,
// incluidos chips, «Ninguna», homúnculo y líneas de tratamiento añadidas; los resultados calculados se recalculan).
// Se borra al exportar con éxito, con «Nuevo paciente» (PV), al cambiar de paciente o «empezar de cero» (Seguimiento,
// vía PATIENT_BOUND_KEYS de reumaCurrentPatient) y al cerrar la pestaña (sessionStorage). Un borrador de otro paciente
// no se aplica. Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import { COLUMNAS_VISITA_COMPLETA } from './reuma_columnas_del_codigo.mjs';
import { prepararLibroV2 } from './reuma_synthetic_workbook.mjs';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIP = 'SYN-BORRADOR-001';
const CIP2 = 'SYN-BORRADOR-002';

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
    const relative = decodeURIComponent(new URL(request.url || '/', 'http://127.0.0.1').pathname).replace(/^\/+/, '') || 'reuma_index.html';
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
await context.grantPermissions(['clipboard-read', 'clipboard-write']);
const page = await context.newPage();
let respuestaF5 = 'accept', cambioConsultado = false;
page.on('dialog', (dialog) => {
    if (dialog.type() === 'confirm' && /descartar sus cambios y buscar/i.test(dialog.message())) {
        cambioConsultado = true;
        return dialog.dismiss();
    }
    return (dialog.type() === 'confirm' && /paciente actual/.test(dialog.message()) && respuestaF5 === 'dismiss' ? dialog.dismiss() : dialog.accept());
});
const consoleErrors = [];
page.on('pageerror', err => consoleErrors.push(err.message));
const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const workbookPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-borrador-')), 'reuma_borrador_sintetico.xlsx');
{
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([
        { ID_Paciente: CIP, Nombre_Paciente: 'Sintetico Borrador', Sexo: 'Mujer', Fecha_Visita: '2026-11-20', Diagnostico_Principal: 'espa' },
        { ID_Paciente: CIP2, Nombre_Paciente: 'Sintetico Otro', Sexo: 'Hombre', Fecha_Visita: '2026-11-21', Diagnostico_Principal: 'espa' }]), 'ESPA');
    for (const hoja of ['APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    prepararLibroV2(XLSX, wb);
    fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
// Puerta de sesión en la MISMA pestaña (HANDOFF, «Bloques Ninguna»).
let puertaPasada = false;
async function pasarPuerta() {
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', workbookPath);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const prof = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    puertaPasada = true;
}
async function abrir(pagina) {
    if (!puertaPasada) await pasarPuerta();
    await page.goto(base + pagina, { waitUntil: 'load' });
    await page.waitForFunction(() => window.HubTools && window.HubTools.form && window.HubTools.export
        && typeof window.HubTools.export.generarNotaClinica === 'function'
        && typeof window.generarFilaCSV_EspA_PrimeraVisita === 'function', null, { timeout: 15000 });
    await page.selectOption('#diagnosticoPrimario', 'espa');
}
// Una sección plegada no tiene caja: se abre pulsando sus cabeceras (HANDOFF, «Secciones cerradas»).
async function abrirSecciones(sel) {
    await page.evaluate((s) => {
        let el = document.querySelector(s);
        while (el) {
            const sec = el.closest('.collapsible-section');
            if (!sec) break;
            const h = sec.querySelector(':scope > .collapsible-header');
            if (h && !h.classList.contains('active')) h.click();
            el = sec.parentElement;
        }
    }, sel);
    await page.waitForTimeout(700);
}

const CLAVES = { primera: 'HubClinico_BorradorPrimeraVisita', seguimiento: 'HubClinico_BorradorSeguimiento' };
// Recolector sin lo que cambia solo (marcas de tiempo, ids de acto).
const recoger = (rec) => page.evaluate((r) => {
    const d = window.HubTools.form[r]();
    const fuera = /^(fechaExport|timestamp|createdAt|updatedAt|actId|visitaId|generatedAt)$/i;
    return JSON.parse(JSON.stringify(d, (k, v) => (fuera.test(k) ? undefined : v)));
}, rec);
const almacen = () => page.evaluate(() => ({ local: Object.keys(localStorage), sesion: Object.keys(sessionStorage) }));
async function esperarFormulario() {
    await page.waitForFunction(() => window.HubTools && window.HubTools.form && window.NexusBloqueNinguna
        && window.NexusBorradorReuma && typeof window.NexusBorradorReuma.borrar === 'function', null, { timeout: 15000 });
    await page.waitForTimeout(1200); // guardado con retardo + restauración tras el prefill
}
// Lo que cambia entre páginas: bloque «Ninguna» y botón de línea de tratamiento.
const PAGINA = { primera: { ninguna: 'toxicos', linea: 'fame' }, seguimiento: { ninguna: 'entesitis', linea: 'cambio-fame' } };
async function rellenar(nombre) {
    const conf = PAGINA[nombre];
    if (nombre === 'primera') await page.fill('#idPaciente', CIP);
    await page.selectOption('#diagnosticoPrimario', 'espa');
    await abrirSecciones('#vsgValue');
    await page.fill('#vsgValue', '22');
    if (await page.locator('#labHemograma:not([open])').count()) await page.locator('#labHemograma > summary').click();
    await page.fill('#colesterolTotal', '201');
    if (await page.locator('#labObservaciones:not([open])').count()) await page.locator('#labObservaciones > summary').click();
    await page.fill('#otrosHallazgosAnalitica', 'hallazgo sintetico');
    await abrirSecciones('[data-nx-bloque="comorbilidad"]');
    await page.click('[data-nx-bloque="comorbilidad"] .toggle-btn[data-value="hta"]');
    await abrirSecciones(`[data-nx-bloque="${conf.ninguna}"]`);
    await page.click(`[data-nx-bloque="${conf.ninguna}"] .nx-bloque__ninguna`);
    await abrirSecciones('#basfiP1');
    for (let i = 1; i <= 10; i++) await page.fill('#basfiP' + i, String(i % 10 + 1));
    await page.evaluate(() => window.HubTools.homunculus.setHomunculusData({ nad: ['mcf2-derecha'], nat: ['muneca-derecha'], dactilitis: [] }));
    await abrirSecciones(`.add-treatment-line-btn[data-type="${conf.linea}"]`);
    await page.click(`.add-treatment-line-btn[data-type="${conf.linea}"]`);
    if (nombre === 'seguimiento') {
        const area = page.locator('#reuMedicacion [data-familia="FAMEs"]');
        await area.locator('.drug-autocomplete__input').fill('leflunomida');
        await area.locator('.drug-autocomplete__item:visible').filter({hasText:/leflunomida/i}).first().click();
        await area.getByRole('button',{name:'Inicio', exact:true}).click();
    }
    await page.waitForTimeout(1200);
}

async function visita(nombre, pagina, rec) {
    await test(`${nombre}: tras F5 el formulario vuelve igual (recolector idéntico) y el borrador solo está en sessionStorage`, async () => {
        await abrir(pagina);
        await esperarFormulario();
        await rellenar(nombre);
        const antes = await recoger(rec);
        assert.equal(antes.basfiResult, '5.5', 'precondición: BASFI calculado');
        const a = await almacen();
        assert.ok(a.sesion.includes(CLAVES[nombre]), 'falta la clave de borrador en sessionStorage: ' + a.sesion.join(','));
        assert.ok(!a.local.some((k) => /borrador/i.test(k)), 'nada de borrador en localStorage');
        const valor = await page.evaluate((k) => sessionStorage.getItem(k), CLAVES[nombre]);
        assert.ok(valor.includes(CIP), 'el borrador va ligado al CIP del paciente');
        await page.reload({ waitUntil: 'load' });
        await page.getByRole('button',{name:'Continuar visita',exact:true}).click();
        await esperarFormulario();
        const despues = await recoger(rec);
        assert.deepEqual(despues, antes);
        const extra = await page.evaluate((n) => ({
            ninguna: window.NexusBloqueNinguna.estado(n),
            solicitud: window.HubTools.medicacionUI.leer().lineas[0]?.fh,
            hta: document.querySelector('[data-nx-bloque="comorbilidad"] .toggle-btn[data-value="hta"]').classList.contains('active'),
            basfi: document.getElementById('basfiResult').value,
            hom: window.HubTools.homunculus.getHomunculusData()
        }), PAGINA[nombre].ninguna);
        assert.equal(extra.ninguna, 'SI', '«Ninguna» restaurado');
        if (nombre === 'seguimiento') assert.equal(extra.solicitud, 'Inicio', 'Solicitud explícita de una prescripción restaurada');
        assert.equal(extra.hta, true, 'chip HTA restaurado');
        assert.equal(extra.basfi, '5.5', 'BASFI recalculado');
        assert.deepEqual([...extra.hom.nad], ['mcf2-derecha']);
    });

    await test(`${nombre}: NexusBorradorReuma.borrar() quita el borrador y F5 deja el formulario vacío`, async () => {
        await page.evaluate(() => window.NexusBorradorReuma.borrar());
        assert.ok(!(await almacen()).sesion.includes(CLAVES[nombre]));
        await page.reload({ waitUntil: 'load' });
        await esperarFormulario();
        assert.equal(await page.inputValue('#vsgValue'), '');
        assert.equal(await page.inputValue('#colesterolTotal'), '');
    });
}

try {
    // N49. Recorrido de usuario, incluida lectura de la salida de visita completa.
    for (const [tipo, ruta] of [['primera','primera_visita.html'],['seguimiento','seguimiento.html']]) {
        await test(tipo + ' · CIP manual, F5, cancelar, rectificar y empezar de cero', async () => {
            await abrir(ruta);
            await page.fill('#idPaciente', 'PRUEBA-R16-A');
            await page.fill('#fechaVisita','2026-12-27');
            await abrirSecciones('#pcrValue');
            await page.fill('#pcrValue','37');
            await page.selectOption('#pcrUnit','mg/dL');
            await page.waitForTimeout(500);
            const cambiar = async () => {
                await page.fill('#idPaciente','PRUEBA-R16-B');
                await page.press('#idPaciente','Tab');
                await page.waitForSelector('#decisionCip[open]', {timeout: 3000});
            };
            await cambiar();
            await page.waitForTimeout(450);
            await page.reload();
            await page.getByRole('button',{name:'Continuar visita',exact:true}).click();
            await esperarFormulario();
            assert.equal(await page.inputValue('#idPaciente'),'PRUEBA-R16-A');
            assert.equal(await page.inputValue('#pcrValue'),'37');
            await cambiar();
            await page.click('[data-cip="cancelar"]');
            assert.equal(await page.inputValue('#idPaciente'),'PRUEBA-R16-A');
            await page.click('#btnExportarTXT');
            await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('37 mg/dL'));
            await cambiar();
            await page.click('[data-cip="rectificar"]');
            assert.equal(await page.inputValue('#idPaciente'),'PRUEBA-R16-B');
            await page.click('#btnEstructurarCSV');
            await page.waitForTimeout(400);
            assert.equal(await page.locator('#postExportChecklist').count(),0);
            await page.click('#btnExportarTXT');
            await page.waitForTimeout(600);
            await page.click('#btnEstructurarCSV');
            await page.waitForSelector('#postExportChecklist');
            const fila = (await page.evaluate(()=>navigator.clipboard.readText())).split('\t');
            assert.deepEqual([fila.length,fila[0],fila[143],fila[566]],[COLUMNAS_VISITA_COMPLETA,'PRUEBA-R16-B','37','mg/dL']);
            await page.click('#postExportChecklist .post-export-checklist__dismiss');
            await page.fill('#idPaciente','PRUEBA-R16-C');
            await page.press('#idPaciente','Tab');
            await Promise.all([page.waitForNavigation(), page.click('[data-cip="nuevo"]')]);
            await esperarFormulario();
            for(const k of ['idPaciente','pcrValue','pcrUnit']) assert.equal(await page.inputValue('#'+k),'');
        });
    }
    await visita('primera', 'primera_visita.html', 'recopilarDatosFormulario');

    await test('primera: «Nuevo paciente» borra el borrador', async () => {
        await abrirSecciones('#vsgValue');
        await page.fill('#vsgValue', '30');
        await page.waitForTimeout(1200);
        assert.ok((await almacen()).sesion.includes(CLAVES.primera));
        await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#btnNuevoPaciente')]);
        await esperarFormulario();
        assert.equal(await page.inputValue('#vsgValue'), '', 'tras Nuevo paciente no vuelve el borrador');
    });

    // Seguimiento con paciente actual (el prefill corre antes; el borrador se aplica después).
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.evaluate((c) => window.HubTools.currentPatient.set(c, 'espa'), CIP);
    await visita('seguimiento', 'seguimiento.html', 'recopilarDatosFormularioSeguimiento');

    await test('seguimiento: la ficha en curso bloquea búsquedas ajenas y protege el borrador', async () => {
        await abrirSecciones('#vsgValue');
        await page.fill('#vsgValue','31');
        await page.waitForTimeout(500);
        assert.ok((await almacen()).sesion.includes(CLAVES.seguimiento));
        // El lateral admite buscar durante captura, pero cambiar de CIP exige descartar.
        await page.fill('#patientSearch', CIP2);
        await page.locator('.nx-sugerencias__opcion[data-id="' + CIP2 + '"]:visible').click();
        assert.ok(cambioConsultado, 'se solicita autorización para descartar el borrador');
        assert.equal(await page.inputValue('#idPaciente'), CIP);
        assert.equal(await page.inputValue('#vsgValue'), '31');
        assert.ok((await almacen()).sesion.includes(CLAVES.seguimiento));
        await page.goto(base+'reuma_index.html');
        assert.ok(await page.locator('#patientId').isDisabled());
        await page.getByRole('button',{name:'Volver a la visita'}).click();
        await page.getByRole('button',{name:'Continuar visita'}).click();
        assert.equal(await page.inputValue('#idPaciente'),CIP);
        assert.equal(await page.inputValue('#vsgValue'),'31');
    });
    await test('seguimiento: descartar explícitamente el borrador en F5', async () => {
        await page.reload();
        await Promise.all([page.waitForNavigation(), page.getByRole('button',{name:'Descartar borrador',exact:true}).click()]);
        await esperarFormulario();
        assert.ok(!(await almacen()).sesion.includes(CLAVES.seguimiento));
        assert.equal(await page.inputValue('#vsgValue'),'');
    });

    await test('exportar con éxito borra el borrador (mostrarChecklistPostExport y Nuevo paciente lo llaman)', async () => {
        const src = fs.readFileSync(path.join(ROOT, 'modules', 'exportManager.js'), 'utf8');
        const fn = (src.match(/function mostrarChecklistPostExport[\s\S]*?\n\}/) || [''])[0];
        assert.ok(/NexusBorradorReuma[\s\S]*borrar\(/.test(fn), 'mostrarChecklistPostExport no borra el borrador');
        const rcp = fs.readFileSync(path.join(ROOT, 'modules', 'reumaCurrentPatient.js'), 'utf8');
        assert.ok(/PATIENT_BOUND_KEYS[^\n]*HubClinico_BorradorSeguimiento/.test(rcp) && /PATIENT_BOUND_KEYS[^\n]*HubClinico_BorradorPrimeraVisita/.test(rcp),
            'las dos claves de borrador van en PATIENT_BOUND_KEYS');
    });

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_borrador_f5: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
