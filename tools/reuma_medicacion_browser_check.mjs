#!/usr/bin/env node
// REU-09.1 · Dos visitas y una nueva lectura con el portapapeles real y CIMA simulada.
import perfil from '../modules/reuma_visit_profile.js';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import fs from 'node:fs';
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
const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
const libro = XLSX.read(fs.readFileSync(path.join(ROOT, 'data', 'ReumaNEXus_REU091_REVISION.xlsx')));
const cip = 'SYN-091-029';
const catalogo = { pruebalfa: 'PRUEBALFA', pruebabeta: 'PRUEBABETA', pruebagama: 'PRUEBAGAMA', cajabeta: 'PRUEBABETA CAJA B' };
const errores = [];
const dialogos = [];
let page;
const l = selector => page.locator(selector);
const grupo = familia => l('#reuMedicacion [data-familia="' + familia + '"]');
const boton = (donde, name) => donde.getByRole('button', { name, exact: true });
const previos = () => l('#reuMedicacion [data-reu-linea="previa"]');

async function sesion() {
    if (page) await page.context().close();
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await context.route('https://cima.aemps.es/**', route => {
        const query = new URL(route.request().url()).searchParams;
        const clave = (query.get('nombre') || query.get('practiv1') || '').toLowerCase();
        const nombre = catalogo[clave];
        const resultados = nombre ? [{ nombre,
            pactivos: clave.endsWith('beta') ? 'BETAFICTICIO' : 'ALFAFICTICIO',
            dosis: clave === 'cajabeta' ? '40 mg BETAFICTICIO' : '',
            nregistro: '9900' + Object.keys(catalogo).indexOf(clave) }] : [];
        return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' },
            json: { resultados, totalFilas: resultados.length, pagina: 1, tamanioPagina: 25 } });
    });
    page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('dialog', d => { dialogos.push(d.type()); return d.accept(); });
    page.on('pageerror', e => errores.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errores.push(m.text());
    });
    await page.goto(base + 'reuma_index.html');
    await page.setInputFiles('#gateExcelInput', {
        name: 'sintetico.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        buffer: Buffer.from(XLSX.write(libro, { type: 'array', bookType: 'xlsx' }))
    });
    await l('#gateStepSelect:not(.hidden)').waitFor();
    const valor = await l('#gateProfessionalSelect option').evaluateAll(opts => opts.map(o => o.value).find(Boolean));
    await l('#gateProfessionalSelect').selectOption(valor);
    await l('#gateConfirmBtn').click();
    await l('#sessionGate').waitFor({ state: 'hidden' });
}

async function abrir(titulo) {
    const cabecera = l('.collapsible-header').filter({ hasText: titulo }).first();
    await cabecera.waitFor();
    if (!await cabecera.evaluate(el => el.classList.contains('active'))) await cabecera.click();
    await l('#reuMedicacion [data-familia="FAMEs"]').waitFor();
}

async function prescribir(familia, clave, dosis, pauta) {
    const fila = grupo(familia);
    await fila.locator('.drug-autocomplete__input').fill(clave);
    await fila.locator('.drug-autocomplete__item').filter({ hasText: catalogo[clave] }).first().click();
    await fila.locator('.treatment-dose-input').fill(dosis);
    await fila.locator('.treatment-pauta-select').selectOption(pauta);
}

async function copiar(id) {
    await page.evaluate(() => navigator.clipboard.writeText(''));
    await l('#' + id).click();
    await page.waitForFunction(async () => (await navigator.clipboard.readText()).length > 10);
    return page.evaluate(() => navigator.clipboard.readText());
}

async function exportar() {
    const celdas = (await copiar('btnEstructurarCSV')).split('\t');
    await l('#postExportChecklist').waitFor();
    const columnas = perfil.tratamiento.cabeceras;
    assert.equal(celdas.length, columnas.length);
    assert.equal(celdas[0], cip);
    XLSX.utils.sheet_add_aoa(libro.Sheets.LES, [celdas], { origin: -1 });
    return Object.fromEntries(columnas.map((columna, i) => [columna, celdas[i]]));
}

async function seguimiento(n) {
    await sesion();
    await l('#patientId').fill(cip);
    await l('.nx-sugerencias__opcion[data-id="' + cip + '"]:visible').click();
    await l('#quickViewSeguimientoLink').click();
    await page.waitForFunction(id => document.getElementById('idPaciente')?.value === id, cip);
    await abrir('Tratamiento y Plan');
    await previos().nth(n - 1).waitFor();
    assert.equal(await previos().count(), n);
    assert.equal(await l('#reuMedicacion button[aria-pressed="true"]').count(), 0);
}

try {
    await sesion();
    await l('#btnNuevaVisita').click();
    await l('#reuMedicacion #sistemicoSelect').waitFor({ state: 'attached' });
    await l('#idPaciente').fill(cip);
    await l('#nombrePaciente').fill('Caso ficticio 091');
    await l('#fechaVisita').fill('2026-12-20');
    const selector = l('#diagnosticoPrimario + .custom-select__trigger');
    if (await selector.isVisible()) {
        await selector.click();
        await l('[role="option"]:visible').filter({ hasText: 'Lupus' }).first().click();
    } else await l('#diagnosticoPrimario').selectOption('les');
    await abrir('Plan Terapéutico');
    assert.equal(await l('#reuMedicacion button[aria-pressed="true"]').count(), 0);
    for (const familia of ['Sistemicos','FAMEs','Biologicos'])
        assert.equal(await grupo(familia).locator('select.treatment-select').getAttribute('data-drug-category'),familia);
    await prescribir('Sistemicos', 'pruebalfa', '5 mg', 'DIARIA');
    await prescribir('FAMEs', 'pruebabeta', '10 mg', 'SEMANAL');
    await prescribir('Biologicos', 'pruebagama', '20 mg', 'CADA_2_SEMANAS');
    await boton(grupo('Biologicos'), 'Inicio').click();
    const capturar = async nombre => {
        const seleccion = l('#reuMedicacion button[aria-pressed="true"]');
        assert.equal(await seleccion.count(), nombre === 'primera' ? 1 : 7);
        for (const activo of await seleccion.all()) {
            await activo.hover();
            const estilo = await activo.evaluate(el => {
                const otro = el.parentElement.querySelector('button[aria-pressed="false"]');
                return {
                    decoracion: getComputedStyle(el).textDecorationLine,
                    distinto: !otro || getComputedStyle(el).backgroundColor !== getComputedStyle(otro).backgroundColor
                };
            });
            assert.equal(estilo.decoracion, 'none', await activo.innerText());
            assert.ok(estilo.distinto, await activo.innerText());
        }
        for (const familia of ['Sistemicos', 'FAMEs', 'Biologicos']) {
            const columna = grupo(familia);
            assert.equal(await columna.evaluate(el => el.scrollWidth <= el.clientWidth + 1),true, familia);
        }
        if (process.env.REU091_CAPTURAS) {
            await page.waitForTimeout(450);
            await l('#reuMedicacion').screenshot({path: path.join(process.env.REU091_CAPTURAS, nombre + '.png')});
        }
    };
    await capturar('primera');
    const inicio = await copiar('btnSolicitudFH');
    assert.match(inicio, /Inicio.*PRUEBAGAMA/);
    assert.doesNotMatch(inicio, /PRUEBALFA|PRUEBABETA/);
    const nota = await copiar('btnExportarTXT');
    for (const nombre of [catalogo.pruebalfa, catalogo.pruebabeta, catalogo.pruebagama]) assert.ok(nota.includes(nombre), nota);
    assert.ok(!nota.includes(catalogo.cajabeta));
    const pv = await exportar();
    assert.equal(pv.Medicacion_Lineas, '3');
    assert.equal(pv.Med_3_Solicitud_FH, 'Inicio');
    assert.equal(pv.Med_2_Decision, 'Prescribir');
    console.log('PASS Primera visita LES, tres prescripciones, Inicio selectivo, nota y Excel.');

    // A1 y A2: con un único acto se consulta la Primera.
    await sesion();
    await l('#patientId').fill(cip);
    await l('.nx-sugerencias__opcion[data-id="' + cip + '"]:visible').click();
    await l('#quickViewUltimaLink').click();
    for (let vuelta = 0; vuelta < 2; vuelta++) {
        if (vuelta) await page.reload();
        await l('.reu-consulta-lista #idPaciente').waitFor();
        assert.equal(await l('#idPaciente').inputValue(), cip);
        assert.equal(await l('#fechaVisita').inputValue(), '2026-12-20');
        assert.equal(await l('#lab_Acto_ID').inputValue(), pv.Acto_ID);
        assert.ok(!page.url().includes(cip));
        await abrir('Plan Terapéutico');
        for (const [i, familia] of ['Sistemicos','FAMEs','Biologicos'].entries()) {
            const campo = grupo(familia).locator('.drug-autocomplete__input');
            assert.equal(await campo.inputValue(), pv['Med_' + (i+1) + '_Prescrito_Farmaco']);
            assert.equal(await campo.isEditable(), false);
        }
        assert.equal(await l('#famePauta').inputValue(), 'SEMANAL');
        assert.equal(await l('#fameDose').isEditable(), false);
        assert.equal(await l('#reuMedicacion button:enabled:visible').count(), 0);
        const marca = grupo('Biologicos').locator('button[aria-pressed="true"]');
        assert.equal(await marca.innerText(), 'Inicio');
        const fondo = b => b.evaluate(el => getComputedStyle(el).backgroundColor);
        assert.notEqual(await fondo(marca), await fondo(grupo('Biologicos').locator('button[aria-pressed="false"]').first()));
        assert.equal(await l('#btnExportarTXT:visible,#btnEstructurarCSV:visible,#btnSolicitudFH:visible').count(), 0);
        assert.equal(await page.evaluate(() => sessionStorage.getItem('HubClinico_BorradorPrimeraVisita')), null);
    }
    console.log('PASS Primera exacta en sus controles, sin edición, exportaciones ni borrador tras F5.');
    await seguimiento(3);
    await l('#fechaVisita').fill('2026-12-28');
    await boton(grupo('Sistemicos'), 'Mantener').click();
    await boton(grupo('Sistemicos'), 'Buena').click();
    const beta = grupo('FAMEs');
    await boton(beta, 'Ajustar').click();
    const buscar = beta.locator('.drug-autocomplete__input');
    await buscar.fill('pruebalfa');
    await beta.locator('.drug-autocomplete__item').filter({ hasText: catalogo.pruebalfa }).first().click();
    assert.match(await beta.innerText(), /principio activo diferente/);
    assert.equal(await buscar.inputValue(), 'PRUEBABETA');
    await buscar.fill('cajabeta');
    await beta.locator('.drug-autocomplete__item').filter({ hasText: catalogo.cajabeta }).first().click();
    assert.equal(await buscar.inputValue(), catalogo.cajabeta);
    assert.equal(await beta.locator('.treatment-dose-input').inputValue(), '10 mg');
    assert.equal(await beta.locator('.treatment-pauta-select').inputValue(), 'SEMANAL');
    await beta.locator('.treatment-pauta-select').selectOption('CADA_2_SEMANAS');
    await boton(beta, 'Switch').click();
    const gama = grupo('Biologicos');
    await boton(gama, 'Discontinuar').click();
    await gama.getByLabel('Motivo de la discontinuación').selectOption('Efectos adversos');
    await boton(gama, 'Sí').click();
    await gama.getByLabel('Efecto comunicado').fill('Reacción ficticia');
    assert.equal(await boton(gama, 'Inicio').count(), 0);
    assert.doesNotMatch(await copiar('btnSolicitudFH'), /PRUEBAGAMA/);
    await boton(gama, 'Notificar a FH').click();

    await page.waitForTimeout(1250);
    dialogos.length = 0;
    await page.reload();
    await boton(page,'Continuar visita').click();
    await page.waitForFunction(id => document.getElementById('idPaciente')?.value === id, cip);
    await abrir('Tratamiento y Plan');
    assert.deepEqual(dialogos.filter(t => t === 'confirm'), [], 'Confirmar una sola vez al recargar');
    for (const nombre of ['Mantener', 'Buena', 'Ajustar', 'Switch', 'Discontinuar', 'Sí', 'Notificar a FH']) {
        assert.equal(await boton(l('#reuMedicacion'), nombre).and(l('[aria-pressed="true"]')).count(), 1, nombre);
    }
    assert.equal(await beta.locator('.treatment-pauta-select').inputValue(), 'CADA_2_SEMANAS');
    assert.equal(await gama.getByLabel('Efecto comunicado').inputValue(), 'Reacción ficticia');
    await capturar('seguimiento');
    const fh = await copiar('btnSolicitudFH');
    assert.match(fh, /Switch.*PRUEBABETA/);
    assert.match(fh, /DISCONTINUACIÓN[\s\S]+interrumpir la dispensación[\s\S]+PRUEBAGAMA/);
    assert.doesNotMatch(fh, /PRUEBALFA|Reacción ficticia/);
    const txt = await copiar('btnExportarTXT');
    assert.match(txt, /Mantener.*PRUEBALFA.*Buena/);
    assert.match(txt, /Ajustar.*PRUEBABETA.*Semanal.*PRUEBABETA.*Cada 2 semanas/);
    assert.match(txt, /Discontinuar.*PRUEBAGAMA.*Reacción ficticia/);
    const seg = await exportar();
    assert.equal(seg.Med_2_Antes_Farmaco, 'PRUEBABETA');
    assert.equal(seg.Med_2_Prescrito_Farmaco, catalogo.cajabeta);
    assert.equal(seg.Med_2_Prescrito_Dosis, '10 mg');
    assert.equal(seg.Med_2_Antes_Pauta, 'SEMANAL');
    assert.equal(seg.Med_2_Prescrito_Pauta, 'CADA_2_SEMANAS');
    assert.equal(seg.Med_2_Motivo, 'No consta');
    assert.equal(seg.Med_3_Prescrito_Farmaco, '');
    assert.equal(seg.Med_3_Solicitud_FH, 'Discontinuación');
    console.log('PASS Seguimiento mixto, F5 con confirmación, copia FH, TXT y Excel.');

    // El último acto incluye la baja y las decisiones exactas. No son las de hoy.
    await sesion();
    await l('#patientId').fill(cip);
    await l('.nx-sugerencias__opcion[data-id="' + cip + '"]:visible').click();
    await l('#quickViewUltimaLink').click();
    for (let vuelta = 0; vuelta < 2; vuelta++) {
        if (vuelta) await page.reload();
        await l('.reu-consulta-lista #idPaciente').waitFor();
        assert.equal(await l('#fechaVisita').inputValue(), '2026-12-28');
        assert.equal(await l('#lab_Acto_ID').inputValue(), seg.Acto_ID);
        await abrir('Tratamiento y Plan');
        for (const nombre of ['Mantener', 'Buena', 'Ajustar', 'Switch', 'Discontinuar', 'Sí', 'Notificar a FH']) {
            const eleccion = boton(l('#reuMedicacion'), nombre).and(l('[aria-pressed="true"]'));
            assert.equal(await eleccion.count(), 1, nombre);
            assert.ok(await eleccion.isDisabled());
        }
        assert.equal(await grupo('FAMEs').locator('.treatment-pauta-select').inputValue(),'CADA_2_SEMANAS');
        assert.equal(await grupo('Biologicos').getByLabel('Efecto comunicado').inputValue(),'Reacción ficticia');
        assert.equal(await l('#btnExportarTXT:visible,#btnEstructurarCSV:visible,#btnSolicitudFH:visible').count(),0);
        assert.equal(await page.evaluate(()=>sessionStorage.getItem('HubClinico_BorradorSeguimiento')),null);
    }
    console.log('PASS Seguimiento en lectura antes y después de F5 con ajuste, baja, marcas y sin salidas.');
    await seguimiento(2);
    assert.match(await grupo('FAMEs').innerText(), /PRUEBABETA[\s\S]*Cada 2 semanas/);
    assert.doesNotMatch(await l('#reuMedicacion').innerText(), /PRUEBAGAMA/);
    assert.deepEqual(errores, []);
    console.log('PASS Relectura de la última visita sin reactivar la baja ni repetir decisiones.');
} catch (error) {
    if (page && !page.isClosed()) console.error(page.url(), errores, (await l('body').innerText()).slice(-900));
    throw error;
} finally {
    await browser.close();
    server.close();
}
