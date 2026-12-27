#!/usr/bin/env node
// REU-00–05. Solo interacción pública. --referencia captura la versión de origen.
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

page.setDefaultTimeout(2800);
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
async function abrir(t, campo) {
    if (await l('#'+campo).isVisible()) return;
    await l('.header-icon-text:visible').filter({hasText:t}).first().click();
}
async function exportar() {
    await l('#btnExportarTXT').click();
    await esperar();
    const nota = await page.evaluate(() => navigator.clipboard.readText());
    await l('#btnEstructurarCSV').click();
    await esperar();
    const fila = (await page.evaluate(() => navigator.clipboard.readText())).split('\t');
    assert.equal(fila.length,646);
    return {fila:[null,...fila],nota}; // Posiciones del contrato (1–646).
}
async function caso(visita, les, completo) {
    const suf = les ? 'Les':'Sjogren';
    await page.goto(base+visita+'.html');
    await esperar();
    await elegir('diagnosticoPrimario',les?'Lupus':'Sjögren');
    await l('#idPaciente').fill('SYN-000-512');
    await l('#fechaVisita').fill('2026-12-27');
    await abrir('Actividad '+(les?'LES':'Sjögren'),les?'sliccOcular':'esspriDolor');
    if (les) {
        console.log('SLEDAI inicial',await l('#sledai2kResult').inputValue());
        await l('#sledaiArthritis').check();
        await l('#sliccOcular').fill('1');
        await elegir('broteActual','Sí leve');
        await l('#tipoBrote').fill('BROTE-SINTETICO');
        await elegir('broteActual','No');
        console.log('tipo tras retirar',await l('#tipoBrote').inputValue());
    } else {
        await l('#essdaiConstitutional').selectOption('1');
        await l('#esspriSequedad').fill('6');
        await l('#esspriFatiga').fill('3');
        assert.equal(await l('#esspriResult').inputValue(),'');
        await l('#esspriDolor').fill('0');
        assert.equal(Number(await l('#esspriResult').inputValue()),3);
        await l('#esspriDolor').fill('');
        assert.equal(await l('#esspriResult').inputValue(),'');
        await l('#esspriDolor').fill('0');
        console.log('opciones',await l('#essdaiConstitutional option').allTextContents());
    }
    await abrir('Pruebas Complementarias','pcrValue');
    await l('#pcrValue').fill('2');
    await elegir('pcrUnit','mg/dL');
    await l('#vsgValue').fill('13');
    await abrir('Índices','evaDolor');
    await l('#evaDolor').fill('7');
    if (!completo) {
        await abrir(les?'Inmunología / Analítica':'Pruebas / Inmunología','pcr'+suf);
        await l('#pcr'+suf).fill('7');
        await l('#vsg'+suf).fill('29');
        if (les) await abrir('Impacto','evaDolorLes');
        await l('#evaDolor'+suf).fill('2');
        await l('#evaFatiga'+suf).fill('8');
    }
    const {fila:f,nota} = await exportar();
    const m = les?374:449;
    console.log(visita,suf,{indices:f.slice(367,372),items:f.slice(403,427),sdi:f.slice(427,439),sj:f.slice(439,444),
        ess:f.slice(480,492),man:f.slice(m,m+10),lab:[f[144],f[145],f[567],f[les?395:473],f[les?396:474]],nota});
}
try {
    await pasarPuerta();
    for (const visita of ['primera_visita','seguimiento']) {
        for (const les of [true,false]) {
            if (process.env.VISITA && process.env.VISITA !== visita) continue;
            await test(visita+' '+(les?'LES':'Sjogren'),()=>caso(visita,les,false));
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
