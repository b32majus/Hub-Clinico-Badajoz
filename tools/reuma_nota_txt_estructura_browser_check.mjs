#!/usr/bin/env node
// Nota TXT de Reuma con estructura de informe (#1068; maqueta aprobada por Sil 05-12).
// Comprueba: reglas de formato en 30 notas reales (5 patologías x Primera visita/Seguimiento x variantes a/b/c),
// la maqueta de AR (Primera visita) y un Seguimiento de AR palabra por palabra, y los apartados propios de
// EspA, APs, LES y Sjögren. Solo datos sintéticos. Ejecutar con un PATH que exponga Playwright.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CIP = 'CIP-DEMO-FH-002';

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
    const caso = process.argv[2];
    if (caso && name !== caso) return;
    try { await fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.message}`); }
}

const browser = await chromium.launch({ executablePath: chromiumExecutable(), headless: true });
const consoleErrors = [];
let context, page;
async function iniciarPagina() {
    context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    page = await context.newPage();
    page.on('dialog', dialog => dialog.accept());
    page.on('console', message => { if (message.type() === 'error' && !message.text().includes('Failed to load resource')) consoleErrors.push(message.text()); });
    page.on('pageerror', error => consoleErrors.push(String(error)));
    await page.addInitScript(() => document.addEventListener('nx-formulario-listo', () => {
        window.__formularioPreparado = true;
    }, { once: true }));
}
await iniciarPagina();

// Issue #1068: nota TXT de Reuma con estructura de informe (maqueta aprobada por Sil 05-12).
// Genera notas reales con el recolector de cada pantalla (variantes a=casi vacío, b=todo relleno y chips pulsados,
// c=«Ninguna»/«Sin cambios» pulsados) y afirma las reglas; además compara con la maqueta (AR primera) y un
// seguimiento AR palabra por palabra. Solo datos sintéticos.

const R17 = createRequire(import.meta.url)(path.join(ROOT, 'modules/reumaR17.js'));
const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));
let workbookInput;
{
    const wb = XLSX.utils.book_new();
    for (const hoja of ['ESPA', 'APS', 'AR', 'LES', 'SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), hoja);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
    workbookInput = { name:'nota.xlsx', mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        buffer: Buffer.from(XLSX.write(wb, { type:'array', bookType:'xlsx' })) };
}
const workbookR17 = path.join(ROOT, 'data', 'ReumaNEXus_R17_DEMO.xlsx');
let puertaPasada = false;
async function pasarPuerta() {
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', workbookInput);
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 20000 });
    const prof = await page.evaluate(() => [...document.getElementById('gateProfessionalSelect').options].map((o) => o.value).find(Boolean) || '');
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.waitForFunction(() => document.getElementById('sessionGate').classList.contains('hidden'), null, { timeout: 10000 });
    puertaPasada = true;
}
// Se conserva la fixture de los casos históricos no afectados. Los casos
// de salida R17 usan el libro de demo canónico en un contexto aislado.
async function usarR17() {
    if (workbookInput === workbookR17) return;
    await context.close();
    await iniciarPagina();
    workbookInput = workbookR17;
    puertaPasada = false;
}
async function abrir(pagina, patologia) {
    if (!puertaPasada) await pasarPuerta();
    // Cada nota parte de un formulario limpio: sin el borrador que deja la nota anterior (#1076).
    await page.evaluate(() => window.NexusBorradorReuma?.borrar());
    await page.evaluate(() => { sessionStorage.removeItem('HubClinico_BorradorPrimeraVisita'); sessionStorage.removeItem('HubClinico_BorradorSeguimiento'); });
    await page.goto(base + pagina, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__formularioPreparado && window.HubTools && window.HubTools.form && window.HubTools.export
        && typeof window.HubTools.form.recopilarDatosFormulario === 'function'
        && typeof window.HubTools.form.recopilarDatosFormularioSeguimiento === 'function'
        && typeof window.HubTools.export.generarNotaClinica === 'function', null, { timeout: 15000 });
    const residuos = await page.evaluate(() => ['nombrePaciente','idPaciente','diagnosticoSecundario']
        .filter(id => document.getElementById(id)?.value));
    assert.deepEqual(residuos, [], pagina + ' conserva datos del caso anterior');
    await page.selectOption('#diagnosticoPrimario', patologia);
}

const RELLENAR = () => {
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const fire = (el) => { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    for (const el of document.querySelectorAll('input, select, textarea')) {
        if (!vis(el) || el.disabled || el.readOnly || el.id === 'diagnosticoPrimario') continue;
        const t = (el.type || '').toLowerCase();
        if (['file', 'hidden', 'button', 'submit', 'range'].includes(t)) continue;
        if (el.tagName === 'SELECT') { const o = [...el.options].filter((x) => x.value && !x.disabled); if (o.length && !el.value) { el.value = o[Math.min(1, o.length - 1)].value; fire(el); } }
        else if (t === 'checkbox') { if (!el.checked && !/ningun|sin.?hallaz|sin.?cambios/i.test((el.value || '') + el.id + (el.name || ''))) el.click(); }
        else if (t === 'radio') { if (!document.querySelector(`input[type=radio][name="${el.name}"]:checked`)) el.click(); }
        else if (t === 'date') { if (!el.value) { el.value = '2026-11-15'; fire(el); } }
        else if (t === 'number') { if (!el.value) { const mn = el.min !== '' ? +el.min : 0, mx = el.max !== '' ? +el.max : 10; el.value = String(Math.round((mn + (mx - mn) / 3) * 10) / 10); fire(el); } }
        else if (!el.value) { el.value = el.tagName === 'TEXTAREA' ? 'Texto sintetico de prueba.' : 'Sintetico'; fire(el); }
    }
};
const PULSAR_CHIPS = () => {
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    document.querySelectorAll('.nx-bloque .toggle-btn').forEach((b) => { if (vis(b) && !b.classList.contains('active')) b.click(); });
    window.HubTools.homunculus.setHomunculusData({ nad: ['mcf2-derecha', 'mcf3-derecha', 'ifp2-izquierda', 'muneca-derecha'], nat: ['mcf2-derecha', 'muneca-derecha'], dactilitis: [] });
};
const PULSAR_NINGUNA = () => {
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    document.querySelectorAll('.nx-bloque__ninguna').forEach((b) => { if (vis(b)) b.click(); });
    for (const id of ['sinCambiosManifestaciones', 'sinCambiosComorbilidades']) {
        const c = document.getElementById(id);
        if (c && vis(c) && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }
    }
};

const VISITAS = { primera: 'primera_visita.html', seguimiento: 'seguimiento.html' };
const PATOLOGIAS = ['ar', 'espa', 'aps', 'les', 'sjogren'];
const NOMBRES = { ar: 'Artritis reumatoide', espa: 'Espondiloartritis axial', aps: 'Artritis psoriásica', les: 'Lupus eritematoso sistémico', sjogren: 'Síndrome de Sjögren' };
const CIE10 = { ar: 'M06.9', espa: 'M45.9', aps: 'L40.50', les: 'M32.9', sjogren: 'M35.00' };
const TITULOS = ['DIAGNÓSTICO', 'ANTECEDENTES', 'ANAMNESIS', 'MANIFESTACIONES', 'EXPLORACIÓN', 'PRUEBAS', 'ACTIVIDAD Y FUNCIÓN', 'EVOLUCIÓN Y VALORACIÓN', 'TRATAMIENTO', 'PREBIOLÓGICO', 'PLAN', 'COMENTARIOS'];
// «Ninguna»/«Sin hallazgos» marcados -> línea fija (texto del botón de cada bloque).
const LINEA_NINGUNA = {
    comorbilidad: 'Comorbilidades: ninguna.', antecedentesFamiliares: 'Antecedentes familiares: ninguna.', toxicos: 'Tóxicos: ninguna.',
    extraArticular: 'Manifestaciones extraarticulares: ninguna.', extraArticularAR: 'Manifestaciones extraarticulares de AR: ninguna.',
    afectacionPsoriasis: 'Afectación de psoriasis: sin hallazgos.', entesitis: 'Entesitis: sin hallazgos.', lei: 'LEI: sin hallazgos.'
};

// Genera la nota con los datos que da el recolector de la pantalla (variante a/b/c) y, si se pide, con un solape de datos.
async function nota(visita, patologia, variante, solape, completar) {
    await abrir(VISITAS[visita], patologia);
    if (completar) await completar();
    if (variante === 'b') {
        for (let i = 0; i < 4; i++) { await page.evaluate(RELLENAR); await page.waitForTimeout(120); }
        await page.evaluate(PULSAR_CHIPS);
    }
    if (variante === 'c') await page.evaluate(PULSAR_NINGUNA);
    return page.evaluate(([seg, sol]) => {
        const datos = seg ? window.HubTools.form.recopilarDatosFormularioSeguimiento() : window.HubTools.form.recopilarDatosFormulario();
        const copia = JSON.parse(JSON.stringify(datos));
        if (sol) Object.assign(copia, sol);
        return { datos, texto: window.HubTools.export.generarNotaClinica(JSON.parse(JSON.stringify(copia))) };
    }, [visita === 'seguimiento', solape || null]);
}

async function registrarAnaliticaYPrescripcion(vsg = '') {
    async function desplegar(campo) {
        const seccion = campo.locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " collapsible-section ")][1]');
        const cabecera = seccion.locator(':scope > .collapsible-header');
        if (!await cabecera.evaluate(el => el.classList.contains('active'))) await cabecera.click();
    }
    const pcr = page.locator('#pcrValue');
    await desplegar(pcr);
    await pcr.fill('3.3');
    const unidad = page.locator('#pcrUnit');
    if (await unidad.isVisible()) await unidad.selectOption('mg/L');
    else {
        await page.locator('#pcrUnit + .custom-select__trigger').click();
        await page.getByRole('option', { name: 'mg/L', exact: true }).click();
    }
    const velocidad = page.locator('#vsgValue');
    if (vsg) await velocidad.fill(vsg);
    assert.equal(await velocidad.inputValue(), vsg);

    const familia = page.locator('#reuMedicacion [data-familia="FAMEs"]');
    await desplegar(familia);
    if (!await familia.locator('.drug-autocomplete__input').count()) {
        await familia.locator('.add-treatment-line-btn').click();
    }
    const buscar = familia.locator('.drug-autocomplete__input');
    await buscar.fill('leflunomida');
    const opcion = familia.getByRole('option').first();
    await opcion.waitFor({ state: 'visible' });
    assert.match(await opcion.innerText(), /leflunomida/i);
    await buscar.press('ArrowDown');
    await buscar.press('Enter');
    await familia.locator('.treatment-dose-input').fill('10 mg');
    await familia.getByRole('button', { name: 'Inicio', exact: true }).click();
}

async function desplegar(campo) {
    for (const seccion of await campo.locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " collapsible-section ")]').all()) {
        const cabecera = seccion.locator(':scope > .collapsible-header');
        if (!await cabecera.evaluate((el) => el.classList.contains('active'))) await cabecera.click();
    }
}
// waitForFunction no espera promesas: se sondea el portapapeles desde Node.
async function esperarTxt() {
    for (let i = 0; i < 50; i++) {
        if ((await page.evaluate(() => navigator.clipboard.readText())).startsWith('REUMATOLOGÍA')) return;
        await page.waitForTimeout(100);
    }
    assert.fail('el TXT no se copió: ' + await page.evaluate(() => document.body.innerText.match(/Faltan campos obligatorios[^\n]*/)?.[0] || 'sin aviso'));
}
function reglas(texto, visita, patologia, etiqueta) {
    const ctx = `${etiqueta}: `;
    assert.ok(typeof texto === 'string' && texto.length > 0, ctx + 'nota vacía');
    assert.ok(!/[═▓]/.test(texto), ctx + 'sin ═══ ni ▓▓▓');
    assert.ok(!/HISTORIA CL|Generado el|Tipo de visita|\bCIP\b|Nombre:|Sexo:/.test(texto), ctx + 'sin CIP, nombre, sexo, tipo de visita ni pie');
    assert.ok(!/\bN\/A\b|undefined|null|NaN|\[object/.test(texto), ctx + 'sin N/A/undefined/null/NaN');
    assert.ok(!/(^|[\s:(])-($|[\s,).])/m.test(texto), ctx + 'sin «-» suelto');
    assert.ok(!/\b(SI|NO|ND|NA)\b|_PENDIENTE|NO_SOLICITADA|SOLICITADA/.test(texto), ctx + 'sin códigos internos');
    assert.ok(!/\n\n\n/.test(texto) && !/^\s|\s$/.test(texto), ctx + 'sin dobles líneas en blanco ni espacios en los extremos');
    assert.ok(!/ \n|\r/.test(texto), ctx + 'sin espacios al final de línea ni CR');
    const bloques = texto.split('\n\n');
    const cab = bloques[0].split('\n');
    const esperada = `REUMATOLOGÍA · ${visita === 'primera' ? 'PRIMERA VISITA' : 'SEGUIMIENTO'}`;
    assert.ok(cab[0] === esperada || cab[0].startsWith(esperada + ' · '), ctx + 'cabecera «' + cab[0] + '»');
    assert.ok(/^REUMATOLOGÍA · (PRIMERA VISITA|SEGUIMIENTO)( · \d{2}\/\d{2}\/\d{4})?$/.test(cab[0]), ctx + 'formato de cabecera');
    assert.ok(cab.length === 1 || /^Profesional: \S/.test(cab[1]), ctx + 'segunda línea «Profesional: …»');
    assert.ok(cab.length <= 2, ctx + 'la cabecera solo tiene dos líneas');
    const titulos = bloques.slice(1).map((b) => b.split('\n')[0]);
    let ultimo = -1;
    for (const [i, b] of bloques.slice(1).entries()) {
        const lineas = b.split('\n');
        assert.ok(lineas.length >= 2 && lineas.slice(1).every((l) => l.trim() !== ''), ctx + `apartado «${lineas[0]}» sin contenido`);
        const pos = TITULOS.indexOf(titulos[i]);
        assert.ok(pos >= 0, ctx + `título desconocido «${titulos[i]}»`);
        assert.ok(pos > ultimo, ctx + `orden de apartados («${titulos[i]}»)`);
        ultimo = pos;
    }
    assert.equal(titulos[0], 'DIAGNÓSTICO', ctx + 'el primer apartado es DIAGNÓSTICO');
    return { bloques, titulos };
}

try {
    // 1) Reglas en las 30 notas (5 patologías x 2 visitas x 3 variantes) y contenido mínimo por variante.
    for (const visita of Object.keys(VISITAS)) {
        for (const pat of PATOLOGIAS) {
            await test(`${visita} ${pat}: reglas en variantes a/b/c`, async () => {
                const a = await nota(visita, pat, 'a');
                const ra = reglas(a.texto, visita, pat, `${visita}/${pat}/a`);
                assert.deepEqual(ra.titulos, pat === 'les' ? ['DIAGNÓSTICO', 'ACTIVIDAD Y FUNCIÓN'] : ['DIAGNÓSTICO']);
                if (pat === 'les') assert.equal(ra.bloques.at(-1), 'ACTIVIDAD Y FUNCIÓN\nSLEDAI-2K pendiente.');
                assert.ok(a.texto.includes(`${NOMBRES[pat]} (CIE-10 ${CIE10[pat]})`), 'a: diagnóstico legible con CIE-10');
                assert.ok(!/\b0[.,]0+\b/.test(a.texto), 'a: sin 0,0 de índices sin datos');

                const b = await nota(visita, pat, 'b');
                const rb = reglas(b.texto, visita, pat, `${visita}/${pat}/b`);
                assert.ok(rb.titulos.length >= 5, `b: varios apartados (${rb.titulos.join(',')})`);
                assert.ok(/^Comorbilidades: hipertensión, diabetes, dislipemia/m.test(b.texto), 'b: chips de comorbilidades en palabras');
                assert.ok(/^Dolorosas \(NAD\d*\): 4 — MCF2 y MCF3 dcha\., IFP2 izq\., muñeca dcha\.$/m.test(b.texto) || pat === 'les' || pat === 'sjogren', 'b: NAD con lista legible');
                assert.ok(/solicitada, pendiente/.test(b.texto), 'b: estados prebiológicos en palabras');
                assert.ok(/^COMENTARIOS\nTexto sintetico de prueba\.$/m.test(b.texto), 'b: comentarios');

                const c = await nota(visita, pat, 'c');
                reglas(c.texto, visita, pat, `${visita}/${pat}/c`);
                for (const [k, linea] of Object.entries(LINEA_NINGUNA)) {
                    if (c.datos.ninguna && c.datos.ninguna[k] === 'SI') assert.ok(c.texto.split('\n').includes(linea), `c: «${linea}» (ninguna.${k})`);
                }
                if (visita === 'seguimiento') {
                    assert.ok(c.texto.split('\n').includes('Comorbilidades: ninguna.') || c.texto.split('\n').includes('Comorbilidades: sin cambios.'), 'c: seguimiento comorbilidades');
                    assert.ok(c.texto.split('\n').includes('Manifestaciones extraarticulares: sin cambios.') || c.texto.split('\n').includes('Manifestaciones extraarticulares: ninguna.'), 'c: seguimiento extraarticulares');
                }
            });
        }
    }

    // 2) «Sin cambios» sin chips: línea propia (casillas de Seguimiento).
    await test('seguimiento: «Sin cambios» -> «<Bloque>: sin cambios.»', async () => {
        const r = await nota('seguimiento', 'ar', 'a', { sinCambiosComorbilidades: 'SI', sinCambiosManifestaciones: 'SI' });
        const lineas = r.texto.split('\n');
        assert.ok(lineas.includes('Comorbilidades: sin cambios.'), r.texto);
        assert.ok(lineas.includes('Manifestaciones extraarticulares: sin cambios.'), r.texto);
    });

    await test('comorbilidades hidradenitis supurativa y esteatosis hepática salen en la nota (#1035)', async () => {
        const r = await nota('primera', 'espa', 'a', { comorbilidad: { hta: 'NO', dm: 'NO', dlp: 'NO', ecv: 'NO', gastritis: 'NO', obesidad: 'NO',
            osteoporosis: 'NO', gota: 'NO', hidradenitis: 'SI', esteatosis: 'SI' } });
        assert.ok(r.texto.split('\n').includes('Comorbilidades: hidradenitis supurativa, esteatosis hepática.'), r.texto);
    });

    // 3) AR primera visita: la maqueta aprobada por Sil, palabra por palabra.
    const NO9 = { hta: 'NO', dm: 'NO', dlp: 'NO', ecv: 'NO', gastritis: 'NO', obesidad: 'NO', osteoporosis: 'NO', hidradenitis: 'NO', esteatosis: 'NO' };
    await test('AR primera visita: igual que la maqueta aprobada', async () => {
        const r = await nota('primera', 'ar', 'a', {
            fechaVisita: '2026-11-15', profesional: 'Dra. Sintética', diagnosticoSecundario: 'síndrome seco',
            comorbilidad: { ...NO9, hta: 'SI', dlp: 'SI' }, antecedentesFamiliares: { psoriasis: 'SI', artritis: 'NO', eii: 'NO', uveitis: 'NO' },
            toxicos: { tabaco: 'SI', tabaco_desc: 'exfumadora', alcohol: 'NO', alcohol_desc: '', drogas: 'NO', drogas_desc: '' },
            inicioSintomas: '2026-03-10', rigidezMatutinaAR: '60', dolorNocturno: 'SI', sequedadOcular: 'SI', sequedadOral: 'SI',
            extraArticularAR: { epiescleritis: 'SI', escleritis: 'NO' },
            nad: ['mcf2-derecha', 'mcf3-derecha', 'ifp2-izquierda', 'muneca-derecha'], nat: ['mcf2-derecha', 'muneca-derecha'], das28NAD: '4', das28NAT: '2',
            peso: '64', talla: '162', imc: '24.4', ta: '125/80',
            hlaB27: 'ND', fr: 'POSITIVO', apcc: 'POSITIVO', ana: 'ND', hallazgosRadiografia: 'erosiones en MCF2 dcha.',
            das28CrpResult: '2.69', cdaiResult: '6.6 - Actividad Baja (2.8-10)', sdaiResult: '9.9 - Actividad Baja (3.3-11)',
            haqTotal: '0.75', rapid3Dolor: '3.3', rapid3Global: '3.3', rapid3Total: '6.6', rapid3Categoria: '\n   Actividad Moderada (6.1-12)\n  ',
            evaGlobal: '3.3', evaDolor: '3.3', evaMedico: '2',
            acrArticulaciones: '5', acrTotalResult: '7', acrResultadoTexto: 'Clasifica como AR definida (≥6)',
            previoFamesEntries: [{ farmaco: 'Metotrexato', dosis: '15 mg', via: 'Subcutánea', pauta: 'SEMANAL', pautaOtro: '' }],
            estadoPrebiologicoAnalitica: 'SOLICITADA_PENDIENTE', estadoPrebiologicoMedicinaPreventiva: 'SOLICITADA_PENDIENTE',
            fechaProximaRevision: '2027-02-15', comentariosAdicionales: 'Paciente estable.\n\nRevisar en consulta.  '
        }, () => registrarAnaliticaYPrescripcion('18'));
        const esperado = [
            'REUMATOLOGÍA · PRIMERA VISITA · 15/11/2026',
            'Profesional: Dra. Sintética',
            '',
            'DIAGNÓSTICO',
            'Artritis reumatoide (CIE-10 M06.9). Secundario: síndrome seco.',
            '',
            'ANTECEDENTES',
            'Comorbilidades: hipertensión, dislipemia.',
            'Antecedentes familiares: psoriasis.',
            'Tóxicos: tabaco (exfumadora).',
            '',
            'ANAMNESIS',
            'Inicio de síntomas: 10/03/2026. Rigidez matutina: 60 min. Dolor nocturno: sí.',
            'Sequedad: ocular y oral.',
            'Manifestaciones extraarticulares de AR: epiescleritis.',
            '',
            'EXPLORACIÓN',
            'Dolorosas (NAD28): 4 — MCF2 y MCF3 dcha., IFP2 izq., muñeca dcha.',
            'Tumefactas (NAT28): 2 — MCF2 dcha., muñeca dcha.',
            'Peso 64 kg · Talla 162 cm · IMC 24,4 · TA 125/80.',
            '',
            'PRUEBAS',
            'Sangre (sin fecha de muestra) · PCR 3,3 mg/L · VSG 18 mm/h',
            'Analítica: FR positivo · ACPA positivo.',
            'Radiografía: erosiones en MCF2 dcha.',
            '',
            'ACTIVIDAD Y FUNCIÓN',
            'DAS28-PCR 2,69 (baja) · CDAI 6,6 (baja) · SDAI 9,9 (baja).',
            'HAQ 0,75 · RAPID3 6,6 (moderada).',
            'EVA global paciente 3,3 · EVA dolor 3,3 · EVA médico 2.',
            'Criterios ACR/EULAR 2010: 7 (clasifica como AR definida).',
            'Criterios ACR/EULAR 2010 elegidos: >10 articulaciones (al menos 1 pequeña) (5 puntos).',
            '',
            'TRATAMIENTO',
            'Previo: FAME: Metotrexato 15 mg semanal.',
            'Prescripción: ARAVA 10 mg COMPRIMIDOS RECUBIERTOS CON PELICULA · 10 mg · Oral.',
            '',
            'PREBIOLÓGICO',
            'Analítica: solicitada, pendiente. Medicina preventiva: solicitada, pendiente.',
            '',
            'PLAN',
            'Próxima revisión: 15/02/2027.',
            '',
            'COMENTARIOS',
            'Paciente estable.',
            'Revisar en consulta.'
        ].join('\n');
        assert.equal(r.texto, esperado);
        reglas(r.texto, 'primera', 'ar', 'maqueta');
    });

    // 4) AR seguimiento: bloques marcados y estados.
    await test('AR seguimiento: «Sin cambios», «Ninguna» y decisión terapéutica', async () => {
        const r = await nota('seguimiento', 'ar', 'a', {
            fechaVisita: '2026-12-01', profesional: 'Dra. Sintética',
            sinCambiosComorbilidades: 'SI', sinCambiosManifestaciones: 'SI',
            ninguna: { afectacionPsoriasis: '', extraArticular: '', comorbilidad: '', antecedentesFamiliares: '', toxicos: '', entesitis: 'SI', lei: '', extraArticularAR: 'SI' },
            rigidezMatutinaMin: '15', das28CrpResult: '2.1', cdaiResult: '2.4 - Remisión (≤2.8)', sdaiResult: 'Incompleto',
            haqTotal: '0.25', evaGlobal: '2', evaDolor: '2', fechaProximaRevision: '2027-03-01'
        }, registrarAnaliticaYPrescripcion);
        const esperado = [
            'REUMATOLOGÍA · SEGUIMIENTO · 01/12/2026',
            'Profesional: Dra. Sintética',
            '',
            'DIAGNÓSTICO',
            'Artritis reumatoide (CIE-10 M06.9).',
            '',
            'ANTECEDENTES',
            'Comorbilidades: sin cambios.',
            '',
            'ANAMNESIS',
            'Rigidez matutina: 15 min.',
            'Manifestaciones extraarticulares: sin cambios.',
            'Manifestaciones extraarticulares de AR: ninguna.',
            '',
            'EXPLORACIÓN',
            'Entesitis: sin hallazgos.',
            '',
            'PRUEBAS',
            'Sangre (sin fecha de muestra) · PCR 3,3 mg/L',
            '',
            'ACTIVIDAD Y FUNCIÓN',
            'DAS28-PCR 2,1 (remisión) (sin articulaciones marcadas) · CDAI 2,4 (remisión) (sin articulaciones marcadas).',
            'HAQ 0,25.',
            'EVA global paciente 2 · EVA dolor 2.',
            '',
            'TRATAMIENTO',
            'Prescripción: ARAVA 10 mg COMPRIMIDOS RECUBIERTOS CON PELICULA · 10 mg · Oral.',
            '',
            'PLAN',
            'Próxima revisión: 01/03/2027.'
        ].join('\n');
        assert.equal(r.texto, esperado);
    });

    // 5) Apartados propios de cada patología.
    await test('EspA primera: serología, BASDAI, ASDAS con categoría y exploración axial', async () => {
        const r = await nota('primera', 'espa', 'a', {
            hlaB27: 'POSITIVO', fr: 'NEGATIVO', ana: 'ND', dolorAxial: 'inflamatorio', rigidezMatutina: 'si', duracionRigidez: '45', irradiacionNalgas: 'ambas',
            basdaiResult: '5.2', asdasCrpResult: '3.24', asdasEsrResult: '1.68', schober: '3.3', rotacionCervical: '60', distanciaOP: '2', expansionToracica: '4',
            asasCriteriosCumplidos: '5', asasResultado: 'Criterios ASAS CUMPLIDOS', maniobrasSacroiliacas: 'positivas', apofisalgia: 'SI', pcr: '4', pcrUnit: 'mg/L',
            extraArticular: { digestiva: 'SI', uveitis: 'NO', psoriasis: 'SI' },
            dactilitis: ['dactilitis-dedo2-mano-derecha'], hallazgosRMN: 'sacroilitis bilateral'
        });
        reglas(r.texto, 'primera', 'espa', 'espa');
        for (const frag of ['HLA-B27 positivo', 'FR negativo', 'Dolor axial: inflamatorio', 'Rigidez matutina: 45 min', 'Irradiación a nalgas: ambas',
            'BASDAI 5,2', 'ASDAS-PCR 3,24 (alta)', 'ASDAS-VSG 1,68 (baja)', 'Schöber 3,3', 'Rotación cervical 60', 'Criterios ASAS: 5', 'Apofisalgia: sí',
            'Maniobras sacroilíacas: positivas', 'Manifestaciones extraarticulares: EII, psoriasis.', 'Dactilitis: dedo 2 mano dcha.', 'RMN: sacroilitis bilateral', 'PCR 4 mg/L']) {
            assert.ok(r.texto.includes(frag), `falta «${frag}»\n${r.texto}`);
        }
        assert.ok(!/ANA positivo|ANA negativo/.test(r.texto));
    });
    await test('APs seguimiento: DAPSA, PASI, BSA, LEI, CASPAR y línea MDA propia', async () => {
        const r = await nota('seguimiento', 'aps', 'a', {
            dapsaResult: '15.9', dapsaCategoria: 'Actividad Moderada', pasiScore: '24', bsaPercentage: '33.3', leiScore: '2', leiEpicondiloLatIzq: 'SI',
            mdaVeredicto: 'alcanzado', mdaCriteriosCumplidos: '6', casparPuntuacion: '8', casparResultado: 'Cumple criterios CASPAR', haqTotal: '0.5',
            nad: ['rodilla-derecha'], nat: [], dapsaNAD68: '1', dapsaNAT66: '0',
            psoriasisDescripcion: 'placas en codos', psoriasisTopicosEntries: [{ farmaco: 'Calcipotriol', dosis: '1/dia' }], psoriasisFototerapiasEntries: [{ farmaco: 'UVB', dosis: '3/semana' }]
        });
        reglas(r.texto, 'seguimiento', 'aps', 'aps');
        const lineas = r.texto.split('\n');
        for (const frag of ['DAPSA 15,9 (moderada)', 'PASI 24', 'BSA 33,3 %', 'LEI 2', 'CASPAR 8 (cumple criterios)', 'HAQ 0,5',
            'Descripción de la psoriasis: placas en codos.', 'tópico: Calcipotriol 1/dia', 'fototerapia: UVB 3/semana']) assert.ok(r.texto.includes(frag), `falta «${frag}»`);
        assert.ok(lineas.some((l) => /^MDA: alcanzado \(6\/7 criterios\)\.?$/.test(l)), 'línea MDA propia');
        assert.ok(lineas.includes('Dolorosas (NAD68): 1 — rodilla dcha.'), 'NAD68 con lista');
    });
    await test('LES primera: SLEDAI, SLICC, prednisona, brote, manifestaciones e inmunología', async () => {
        const r = await nota('primera', 'les', 'a', {
            sledai2kResult: '6', sliccAcrSdi: '2', dosisPrednisona: '5', broteActual: 'Sí leve', tipoBrote: 'cutáneo', actividadGlobalMedico: '2', actividadGlobalPaciente: '3',
            lesCutaneo: 'SI', lesArticular: 'SI', lesRenal: 'NO', lesManifestacionesDescripcion: 'artritis en manos',
            anaLes: '1/320', antiDnaLes: 'positivo', complementoC3: '80', complementoC4: '12', proteinuriaLes: '0,3 g/24h', creatininaLes: '1', pcrLes: '2', colesterolTotal: '190',
            sledaiArthritis: true, sledaiRash: true, evaDolorLes: '4'
        });
        reglas(r.texto, 'primera', 'les', 'les');
        for (const frag of ['MANIFESTACIONES\nSistemas afectados: cutáneo, articular.', 'SLEDAI-2K 6', 'SLICC/ACR SDI 2', 'Prednisona: 5 mg/día', 'Brote actual: sí leve (cutáneo)',
            'ANA LES 1/320', 'Anti-DNA positivo', 'C3 80', 'artritis en manos']) assert.ok(r.texto.includes(frag), `falta «${frag}»\n${r.texto}`);
        assert.ok(!/Artritis, Rash|ítems activos|TRAZABILIDAD/i.test(r.texto), 'nada ítem a ítem del SLEDAI');
        // El colesterol queda en Sangre. Conservar los valores de Analítica e Inmunología.
        assert.ok(r.texto.includes('PRUEBAS\nSangre (sin fecha de muestra) · Colesterol total 190 mg/dL\nAnalítica: PCR LES 2 mg/L · Creatinina 1 · Proteinuria 0,3 g/24h.\nInmunología: ANA LES 1/320 · Anti-DNA positivo · C3 80 · C4 12.'), `LES: Analítica e Inmunología separadas\n${r.texto}`);
    });
    await test('Sjögren seguimiento: ESSDAI y ESSPRI solo total; pruebas', async () => {
        const r = await nota('seguimiento', 'sjogren', 'a', {
            essdaiResult: '12', esspriResult: '5.3', esspriSequedad: '6', esspriFatiga: '5', esspriDolor: '5',
            evaSequedadOral: '6', sjogrenOcular: 'SI', sjogrenOral: 'SI', sjogrenManifestacionesDescripcion: 'xeroftalmia',
            anaSjogren: '1/160', antiRoSjogren: 'positivo', pcrSjogren: '5', frSjogren: 'negativo', colesterolTotal: '200', testSchirmer: '4 mm', flujoSalival: 'disminuido', tratSintomaticoSequedad: 'Lágrimas artificiales', tratSintomaticoSequedadDosis: '4 veces al día'
        });
        reglas(r.texto, 'seguimiento', 'sjogren', 'sjogren');
        for (const frag of ['ESSDAI 12', 'ESSPRI 5,3', 'ANA Sjögren 1/160', 'Anti-Ro positivo', 'Schirmer 4 mm', 'Sistemas afectados: ocular, oral.', 'Lágrimas artificiales 4 veces al día', 'xeroftalmia']) assert.ok(r.texto.includes(frag), `falta «${frag}»\n${r.texto}`);
        assert.ok(!/Sequedad: 6|Fatiga: 5|DOMINIOS|Glandular: 2/.test(r.texto), 'nada ítem a ítem de ESSDAI/ESSPRI');
        assert.ok(r.texto.includes('PRUEBAS\nSangre (sin fecha de muestra) · Colesterol total 200 mg/dL\nAnalítica: PCR Sjögren 5 mg/L.\nInmunología: ANA Sjögren 1/160 · FR Sjögren negativo · Anti-Ro positivo.\nPruebas: Schirmer 4 mm'), `Sjögren: Analítica, Inmunología y Pruebas separadas\n${r.texto}`);
    });

    // 6) Estados prebiológicos, tratamiento con cambio y chips con «Sin cambios» a la vez.
    await test('seguimiento AR: cambio de tratamiento, efectos adversos y prebiológico OK', async () => {
        const r = await nota('seguimiento', 'ar', 'a', {
            medicacion: { lineas: [
                { decision:'Discontinuar', anterior:{farmaco:'Previo sintético'}, actual:null,
                  motivo:'Falta de eficacia', efectos:'Sí', detalle:'náuseas', fh:'' },
                { decision:'Prescribir', anterior:null, actual:{farmaco:'Adalimumab', dosis:'40 mg',
                  pauta:'OTRO', pautaOtro:'cada 14 días'}, fh:'' }
            ] },
            estadoPrebiologicoAnalitica: 'OK', estadoPrebiologicoMedicinaPreventiva: 'NO_SOLICITADA', observacionesPrebiologico: 'Pendiente vacuna.'
        });
        reglas(r.texto, 'seguimiento', 'ar', 'cambio');
        for (const frag of ['Discontinuar Previo sintético. Motivo: Falta de eficacia. Efectos adversos: Sí. náuseas.', 'Prescripción: Adalimumab · 40 mg · cada 14 días',
            'Analítica: correcta', 'Medicina preventiva: no solicitada', 'Observaciones: Pendiente vacuna.']) assert.ok(r.texto.includes(frag), `falta «${frag}»\n${r.texto}`);
    });

    // 7) REU-19B: TXT de AR con lo recogido aunque falten datos o índices. Recorrido por los botones reales.
    // Excel (CSV) y solicitud FH conservan sus requisitos; identidad y fecha siguen siendo obligatorias.
    for (const visita of Object.keys(VISITAS)) {
        await test(`${visita} AR: REU-19B TXT con datos incompletos`, async () => {
            await usarR17();
            await abrir(VISITAS[visita], 'ar');
            const escribir = async (selector, valor) => { const c = page.locator(selector); await desplegar(c); await c.fill(valor); };
            const elegir = (selector, valor) => page.evaluate(([sel, v]) => {
                const c = document.querySelector(sel);
                c.value = v;
                c.dispatchEvent(new Event('input', { bubbles: true }));
                c.dispatchEvent(new Event('change', { bubbles: true }));
            }, [selector, valor]); // los <select> van vestidos por custom-select
            const marcar = async (selector) => { const c = page.locator(selector).first(); await desplegar(c); await c.check(); };
            await escribir('#idPaciente', 'SYN-19B-001');
            await escribir('#fechaVisita', '2026-11-20');
            await escribir('#evaGlobal', '0');
            await escribir('#evaMedico', '4');
            await escribir(visita === 'primera' ? '#rigidezMatutinaAR' : '#rigidezMatutinaARSeg', '0');
            if (visita === 'seguimiento') await escribir('#rigidezMatutinaMin', '30');
            await elegir('.haq-score[data-category="1"]', '0');
            await elegir('.haq-score[data-category="2"]', '1');
            await marcar('.haq-aid[data-category="2"]');
            await marcar('.haq-aid[data-category="7"]');
            await elegir('#mdhaqA', '0');
            await elegir('#mdhaqC', '2');
            if (visita === 'primera') await elegir('#acrDuracion', '1');
            await escribir('#comentariosAdicionales', 'Comentario sintético 19B');
            await escribir('#reuMedicacion > label input.nx-campo__control', 'Observación de tratamiento 19B');

            await page.evaluate(() => navigator.clipboard.writeText(''));
            await page.click('#btnExportarTXT');
            await esperarTxt();
            const texto = await page.evaluate(() => navigator.clipboard.readText());
            reglas(texto, visita, 'ar', visita + ' 19B');
            const esperado = [
                'EVA global paciente 0', 'EVA médico 4',
                'HAQ incompleto (sin índice)', 'Vestirse y Arreglarse 0', 'Levantarse 1 (usa ayudas)', 'Agarrar y Abrir Objetos (usa ayudas)',
                'MDHAQ incompleto (sin RAPID3)', 'a. ¿Vestirse solo/a', ': 0', 'c. ¿Levantar un vaso', ': 2',
                'Comentario sintético 19B', 'Observación de tratamiento 19B'
            ];
            for (const frag of esperado) assert.ok(texto.toLowerCase().includes(frag.toLowerCase()), `falta «${frag}»\n${texto}`);
            assert.ok(texto.includes(visita === 'primera' ? 'Rigidez matutina: 0 min.' : 'Rigidez matutina AR: 0 min'), 'rigidez cero\n' + texto);
            if (visita === 'seguimiento') assert.ok(texto.includes('30 min'), 'la otra rigidez registrada también\n' + texto);
            if (visita === 'primera') {
                assert.ok(texto.includes('Criterios ACR/EULAR 2010 incompletos (sin puntuación)') && texto.includes('≥6 semanas'), 'ACR parcial\n' + texto);
            }
            assert.ok(!/DAS28|SDAI|HAQ \d|RAPID3 \d|PCR|VSG|\bANA\b/.test(texto), 'sin índices ni mediciones que no constan\n' + texto);
            assert.ok(!/CDAI\s+\d/.test(texto), 'CDAI queda vacío si no hay recuentos articulares registrados\n' + texto);

            // Con HAQ y RAPID3 calculados salen el total y las respuestas registradas.
            await escribir('#evaDolor', '2');
            for (let i = 3; i <= 8; i++) await elegir(`.haq-score[data-category="${i}"]`, '1');
            for (const letra of 'BDEFGHIJ') await elegir('#mdhaq' + letra, '1');
            await page.evaluate(() => navigator.clipboard.writeText(''));
            await page.click('#btnExportarTXT');
            await esperarTxt();
            const completo = await page.evaluate(() => navigator.clipboard.readText());
            for (const patron of [/HAQ \d,\d\d/, /RAPID3 \d/, /Vestirse y Arreglarse 0/, /Levantarse 1 \(usa ayudas\)/, /a\. ¿Vestirse solo\/a[^;\n]*: 0/, /j\. ¿Participar[^;\n]*: 1/]) {
                assert.match(completo, patron, completo);
            }
            assert.ok(!/incompleto \(sin (índice|RAPID3)\)/i.test(completo), 'con total no se anuncia incompleto\n' + completo);

            // REU-20: AR admite datos clínicos parciales. Sin una selección FH
            // expresa no se copia solicitud; la fila R17 sí puede estructurarse.
            await page.evaluate(async () => {
                await navigator.clipboard.writeText('');
                window.__avisos = [];
                const original = window.__notificarOriginal || (window.__notificarOriginal = HubTools.utils.mostrarNotificacion);
                HubTools.utils.mostrarNotificacion = (m, t) => { window.__avisos.push(m); return original(m, t); };
            });
            await page.click('#btnSolicitudFH');
            await page.waitForFunction(() => window.__avisos.some(m => /Revisa la selección de Farmacia/.test(m)));
            assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '', 'sin selección FH no copia');
            assert.ok(!(await page.evaluate(() => window.__avisos.join(' | '))).includes('Faltan campos obligatorios'));
            await page.click('#btnEstructurarCSV');
            await page.waitForSelector('#postExportChecklist');
            const fila = (await page.evaluate(() => navigator.clipboard.readText())).split('\t');
            assert.equal(fila.length, R17.cabeceras.AR.length, 'ancho canónico AR R17');
            assert.equal(fila[R17.cabeceras.AR.indexOf('ID_Paciente')], 'SYN-19B-001');
            for (const k of ['DAS28_CRP_Result', 'DAS28_ESR_Result', 'SDAI_Result', 'CDAI_Result']) {
                assert.equal(fila[R17.cabeceras.AR.indexOf(k)], '', k + ' ausente se conserva vacío');
            }
            await page.locator('#postExportChecklist .post-export-checklist__dismiss').click();

            // Sin CIP no hay TXT.
            await escribir('#idPaciente', '');
            await page.evaluate(() => navigator.clipboard.writeText(''));
            await page.click('#btnExportarTXT');
            await page.waitForTimeout(400);
            assert.equal(await page.evaluate(() => navigator.clipboard.readText()), '', 'sin CIP no se copia');
        });
    }

    await test('sin errores de consola', async () => {
        assert.deepEqual(consoleErrors, []);
    });
} finally {
    await browser.close();
    server.close();
}

console.log(`reuma_nota_txt_estructura: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length || !passed) process.exit(1);
