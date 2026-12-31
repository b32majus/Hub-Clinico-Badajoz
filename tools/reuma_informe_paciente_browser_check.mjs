// REU-24A · informe para paciente. Chromium real, rutas soportadas y libro R17 sintético (solo lectura).
// Capturas y PDF opcionales: REU24A_SALIDA=<carpeta>.
import { pestanaReuma } from './lib/pestana_reuma.mjs';
import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
function loadPlaywright() {
  const tryNM = (nm) => {
    if (fs.existsSync(path.join(nm, 'playwright', 'package.json')))
      return createRequire(path.join(nm, '__loader.cjs'))('playwright');
    return null;
  };
  for (const b of String(process.env.PATH || '').split(path.delimiter)) {
    if (!b) continue;
    const prefix = path.resolve(b, '..');
    for (const nm of [prefix, path.join(prefix, 'lib', 'node_modules')]) { const l = tryNM(nm); if (l) return l; }
  }
  const npx = path.join(process.env.HOME || '', '.npm', '_npx');
  if (fs.existsSync(npx)) for (const e of fs.readdirSync(npx).sort().reverse()) { const l = tryNM(path.join(npx, e, 'node_modules')); if (l) return l; }
  const l = tryNM(path.join(ROOT, 'node_modules')); if (l) return l;
  throw new Error('playwright not found');
}
const { chromium } = loadPlaywright();
function chromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const bundled = chromium.executablePath();
  if (fs.existsSync(bundled)) return bundled;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!fs.existsSync(cache)) return bundled;
  const c = fs.readdirSync(cache).filter(e => e.startsWith('chromium_headless_shell-')).sort().reverse()
    .map(e => path.join(cache, e, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  return c.find(fs.existsSync) || bundled;
}
const SALIDA = process.env.REU24A_SALIDA || fs.mkdtempSync(path.join(os.tmpdir(), 'reu24a-'));
fs.mkdirSync(SALIDA, { recursive: true });
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ headless: true, executablePath: chromiumExecutable() });
let fallos = 0;
const check = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`  [${ok ? 'OK ' : 'FAIL'}] ${nombre}${ok ? '' : ' -> ' + detalle}`); };
const SECCIONES = ['Diagnóstico y motivo de consulta', 'Evolución y situación clínica', 'Exploración y valoración de la enfermedad',
    'Pruebas complementarias', 'Tratamiento y decisiones acordadas', 'Plan de seguimiento'];

async function sesion() {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    await ctx.addInitScript(() => { window.__impresiones = 0; window.print = () => { window.__impresiones++; }; });
    const page = await ctx.newPage();
    const errores = [];
    page.on('pageerror', e => errores.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
    await page.goto(base + 'reuma_index.html', { waitUntil: 'load' });
    await page.setInputFiles('#gateExcelInput', path.join(ROOT, 'data', 'ReumaNEXus_R17_DEMO.xlsx'));
    await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout: 30000 });
    const prof = await page.locator('#gateProfessionalSelect option').evaluateAll(o => o.map(x => x.value).find(Boolean));
    await page.selectOption('#gateProfessionalSelect', prof);
    await page.click('#gateConfirmBtn');
    await page.locator('#sessionGate').waitFor({ state: 'hidden' });
    pestanaReuma(ctx);
    return { ctx, page, errores };
}
async function seguimiento(page, cip) {
    await page.goto(`${base}dashboard_paciente.html?id=${cip}`, { waitUntil: 'load' });
    await page.click('#btnSeguimiento');
    await page.waitForURL('**/seguimiento.html');
    await page.waitForSelector('#btnInformePaciente', { state: 'attached' });
    await page.waitForTimeout(1200);
}
// Abre los apartados plegados que contienen el control, como haría la persona.
async function visible(page, sel) {
    const el = page.locator(sel).first();
    for (let i = 0; i < 4 && !(await el.isVisible()); i++) {
        const cabeceras = el.locator('xpath=ancestor::*[contains(@class,"collapsible-section")]/button[contains(@class,"collapsible-header")]');
        for (let k = 0; k < await cabeceras.count(); k++) {
            const h = cabeceras.nth(k);
            if (!(await h.evaluate(e => e.classList.contains('active')))) { await h.click(); await page.waitForTimeout(600); }
        }
    }
    await el.scrollIntoViewIfNeeded();
    return el;
}
const rellenar = async (page, sel, v) => (await visible(page, sel)).fill(v);
const papel = page => page.locator('#reuInformePacientePapel').innerText();
const titulos = page => page.locator('#reuInformePacientePapel h3').allTextContents();
const enOrden = a => JSON.stringify(a.map(x => x.trim())) === JSON.stringify(SECCIONES);
// Texto del PDF con el PDF.js que ya trae el repositorio.
async function textoPdf(page, ruta) {
    const b64 = fs.readFileSync(ruta).toString('base64');
    return page.evaluate(async ({ b64, base }) => {
        const pdfjs = await import(base + 'vendor/pdfjs/pdf.min.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = base + 'vendor/pdfjs/pdf.worker.min.mjs';
        const doc = await pdfjs.getDocument({ data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)), isEvalSupported: false, useWasm: false }).promise;
        const paginas = [];
        for (let i = 1; i <= doc.numPages; i++) paginas.push((await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(' '));
        return paginas.join('\f').replace(/ +/g, ' ');
    }, { b64, base });
}
const almacen = page => page.evaluate(() => JSON.stringify([Object.entries(localStorage).sort(), Object.keys(sessionStorage).sort()]));
const salidas = page => page.evaluate(() => ['btnExportarTXT', 'btnEstructurarCSV', 'btnSolicitudFH'].map(id => {
    const b = document.getElementById(id); return b ? `${id}:${b.disabled}` : id; }).join());

// Modo dirigido REU24A_SOLO=omitidos: Ajustar, CancelarInicio, Entrada y pauta incompleta.
const tratamiento = page => page.locator('#reuInformePacientePapel .reu-informe-tratamiento').innerText();
const avisosRevision = page => page.locator('#reuInformePacienteRevision').innerText();
const lineasR17 = page => page.evaluate(() => HubTools.medicacionUI.leer());
async function elegirFarmaco(tarjeta, texto, dosis, pauta) {
    const buscar = tarjeta.locator('.drug-autocomplete__input');
    await buscar.fill(texto);
    await tarjeta.page().locator('.drug-autocomplete__item:not(.drug-autocomplete__item--clear):visible').first().click();
    await tarjeta.locator('.treatment-dose-input').fill(dosis);
    await tarjeta.locator('.treatment-pauta-select').selectOption(pauta ? { index: 1 } : '');
    return buscar.inputValue();
}
async function primeraAR(page, cip) {
    await page.goto(base + 'primera_visita.html', { waitUntil: 'load' });
    await rellenar(page, '#idPaciente', cip);
    await page.selectOption('#diagnosticoPrimario', 'ar');
    await rellenar(page, '#fechaVisita', '2026-12-31');
    await page.waitForTimeout(600);
}
const informe = async page => (await visible(page, '#btnInformePaciente')).click();
const volver = page => page.locator('#reuInformePacienteVolver').click();
async function caso(nombre, fn) {
    console.log(nombre);
    const s = await sesion();
    s.page.on('dialog', d => d.accept());
    try {
        await fn(s.page);
        check('sin errores de consola', !s.errores.length, s.errores.slice(0, 2).join(' | '));
    } catch (e) {
        check('recorrido completo', false, String(e).split('\n').slice(0, 5).join(' | '));
    }
    await s.ctx.close();
}
async function omitidos() {
    await caso('Ajustar', async page => {
        await seguimiento(page, 'R17001');
        await (await visible(page, '#reuMedicacion [data-accion="Ajustar"]')).click();
        const tarjeta = page.locator('#reuMedicacion .t2card:has([data-accion="Ajustar"][aria-pressed="true"])');
        await tarjeta.locator('.treatment-dose-input').fill('99 mg ficticios');
        const med = await lineasR17(page);
        const l = (med.lineas || []).find(x => x.decision === 'Ajustar');
        check('la fuente separa anterior y actual', !!l?.anterior && l.actual?.dosis === '99 mg ficticios' && l.anterior.dosis !== l.actual.dosis, med.error || JSON.stringify(med.lineas));
        await informe(page);
        const t = await tratamiento(page);
        fs.writeFileSync(path.join(SALIDA, 'AJUSTAR_tratamiento.txt'), t);
        const [previa, actual] = [t.split('Pauta anterior')[1]?.split('Pauta actual')[0] || '', t.split('Pauta actual')[1] || ''];
        check('Ajustar con anterior y actual sin mezclar', /· Ajustar/.test(t) && previa.includes(l?.anterior?.dosis || '¿?') && !previa.includes('99 mg') && actual.includes('99 mg ficticios'), t);
        check('sin Mantener ni Prescribir inferidos', !/Mantener|Prescribir/.test(t), t);
    });
    await caso('Cancelar inicio', async page => {
        await seguimiento(page, 'R17002');
        await (await visible(page, '#reuMedicacion [data-accion="CancelarInicio"]')).click();
        const med = await lineasR17(page);
        const l = (med.lineas || []).find(x => x.decision === 'CancelarInicio');
        const vigente = (await page.locator('#reuMedicacion .t2card:has([data-accion="Mantener"]) .t2head strong').first().innerText()).trim();
        check('la fuente registra la cancelación', !!l && !med.error, med.error || JSON.stringify(med.lineas));
        await informe(page);
        const t = await tratamiento(page);
        fs.writeFileSync(path.join(SALIDA, 'CANCELAR_tratamiento.txt'), t);
        check('cancelado fuera de la pauta activa', /Cancelar inicio/.test(t) && /no figura entre los tratamientos activos/.test(t) && !/Dosis|Mantener|· Prescribir/.test(t), t);
        check('el vigente sin decisión no se imprime', !!vigente && !t.includes(vigente), vigente + ' / ' + t);
        check('aviso profesional del vigente sin decisión', /sin decisión en esta visita/.test(await avisosRevision(page)));
        const todo = await papel(page);
        check('recuento vacío como «No registrado»', /No registrado en este acto/.test(todo) && !/No explorado/.test(todo), todo.slice(todo.indexOf('Exploración'), todo.indexOf('Exploración') + 250));
    });
    await caso('Entrada', async page => {
        await primeraAR(page, 'SYN-24A-002');
        await (await visible(page, '#reuMedicacion button:has-text("Añadir tratamiento de entrada")')).click();
        const entrada = page.locator('#reuMedicacion .t2card').first();
        const farmaco = await elegirFarmaco(entrada, 'metotrex', '11 mg ficticios', true);
        await informe(page);
        let t = await tratamiento(page);
        check('solo entrada: antecedente, no prescripción', /ya traía/.test(t) && /no (es|constituye) una prescripción/.test(t) && t.includes('· Entrada') && !/· (Prescribir|Mantener|Ajustar)/.test(t), t);
        await volver(page);
        await (await visible(page, '#reuMedicacion button.t2primario')).click();
        const nueva = page.locator('#reuMedicacion .t2card').nth(1);
        const otro = await elegirFarmaco(nueva, 'leflunom', '12 mg ficticios', true);
        await informe(page);
        t = await tratamiento(page);
        let [antes, despues] = t.split(/Tratamiento que el paciente ya traía/);
        check('con prescripción nueva la entrada sigue aparte', antes.includes(otro + ' · Prescribir') && !antes.includes('· Entrada') && (despues || '').includes(farmaco + ' · Entrada') && !despues.includes(otro), farmaco + ' / ' + otro + ' / ' + t);
        await volver(page);
        await entrada.locator('[data-accion="Ajustar"]').click();
        await entrada.locator('.treatment-dose-input:enabled').last().fill('13 mg ficticios');
        await informe(page);
        t = await tratamiento(page);
        fs.writeFileSync(path.join(SALIDA, 'ENTRADA_tratamiento.txt'), t);
        [antes, despues] = t.split(/Tratamiento que el paciente ya traía/);
        const actual = antes.split('Pauta actual')[1] || '';
        check('entrada ajustada: actual en la decisión, entrada como antecedente', antes.includes(farmaco + ' · Ajustar') && actual.includes('13 mg') && (despues || '').includes('11 mg') && !despues.includes('13 mg'), t);
        const todo = await papel(page);
        check('recuento sin registrar en primera visita', !/No explorado/.test(todo), todo.slice(todo.indexOf('Exploración'), todo.indexOf('Exploración') + 250));
    });
    await caso('Pauta incompleta', async page => {
        await primeraAR(page, 'SYN-24A-003');
        for (const [n, dosis, pauta] of [[0, '', true], [1, '14 mg ficticios', false]]) {
            await (await visible(page, '#reuMedicacion button.t2primario')).click();
            await elegirFarmaco(page.locator('#reuMedicacion .t2card').nth(n), n ? 'leflunom' : 'metotrex', dosis, pauta);
        }
        const med = await lineasR17(page);
        check('R17 admite la prescripción incompleta', !med.error && med.lineas.length === 2, med.error || JSON.stringify(med.lineas));
        await informe(page);
        const t = await tratamiento(page);
        fs.writeFileSync(path.join(SALIDA, 'INCOMPLETA_tratamiento.txt'), t + '\n---\n' + await avisosRevision(page));
        check('sin dosis o sin pauta no salen como instrucción', !/· Prescribir|14 mg|Dosis/.test(t) && /no está completa/.test(t), t);
        check('se avisa al profesional de las dos', (await avisosRevision(page)).split('pauta registrada está incompleta').length === 3, await avisosRevision(page));
    });
}

// Modo dirigido REU24A_SOLO=aviso: vigente sin decisión, calculado desde los datos R17.
async function avisoVigente() {
    await caso('Aviso de vigente sin decisión', async page => {
        await seguimiento(page, 'R17002');
        const cuenta = () => page.evaluate(() => HubTools.medicacionUI.vigentesSinDecision());
        const hayAviso = async () => /vigentes sin decisión en esta visita/.test(await avisosRevision(page));
        const nombres = accion => page.locator(`#reuMedicacion .t2card:has([data-accion="${accion}"]) .t2head strong`).allTextContents();
        const [vigente] = await nombres('Mantener');
        const [programado] = await nombres('CancelarInicio');
        check('hay un vigente y un inicio programado', !!vigente && !!programado && await cuenta() === 1, `${vigente} / ${programado} / ${await cuenta()}`);
        await informe(page);
        check('sin decisión: hay aviso', await hayAviso());
        check('sin decisión: no se imprime el tratamiento', !(await tratamiento(page)).includes(vigente.trim()));
        await volver(page);
        await (await visible(page, '#reuMedicacion [data-accion="CancelarInicio"]')).click();
        check('decidir sobre el programado no cuenta por el vigente', await cuenta() === 1, String(await cuenta()));
        await (await visible(page, '#reuMedicacion [data-accion="CancelarInicio"]')).click();
        await (await visible(page, '#reuMedicacion [data-accion="Mantener"]')).click();
        check('programado sin decisión no cuenta como vigente', await cuenta() === 0, String(await cuenta()));
        await informe(page);
        check('decidido el vigente: desaparece el aviso', !(await hayAviso()), await avisosRevision(page));
        const t = await tratamiento(page);
        check('el programado sin decisión no se imprime', t.includes('· Mantener') && !t.includes(programado.trim()), programado + ' / ' + t);
    });
}

try {
    if (process.env.REU24A_SOLO === 'omitidos') await omitidos();
    else if (process.env.REU24A_SOLO === 'aviso') await avisoVigente();
    else {
    console.log('AR seguimiento');
    {
        const { ctx, page, errores } = await sesion();
        await seguimiento(page, 'R17001');
        await rellenar(page, '#evaGlobal', '3');
        await rellenar(page, '#evaDolor', '0');
        await rellenar(page, '#rigidezMatutinaMin', '20');
        await rellenar(page, '#evaMedico', '4');
        await rellenar(page, '#pcrValue', '3');
        const unidadPcr = await page.inputValue('#pcrUnit') || 'mg/L';
        await (await visible(page, '#pcrUnit')).selectOption(unidadPcr);
        await rellenar(page, '[id$="Sangre_Fecha"]', '2026-12-23');
        await (await visible(page, '.homunculus-mode-btn[data-mode="nad"]')).click();
        await (await visible(page, '[data-region-id="hombro-derecho"]')).click();
        await page.waitForTimeout(300);
        const mantener = page.locator('#reuMedicacion [data-accion="Mantener"]').first();
        const hayVigente = await mantener.count() > 0;
        check('hay un tratamiento vigente sobre el que decidir', hayVigente);
        let farmaco = '';
        if (hayVigente) {
            await visible(page, '#reuMedicacion [data-accion="Mantener"]');
            await mantener.click();
        }
        const med = await page.evaluate(() => HubTools.medicacionUI.leer());
        const linea = (med.lineas || []).find(l => l.decision === 'Mantener');
        farmaco = linea?.farmaco || '';
        check('la decisión consta en la fuente R17', !!farmaco && !med.error, med.error || JSON.stringify(med.lineas));
        await rellenar(page, '#fechaProximaRevision', '2027-03-15');
        const antes = { alm: await almacen(page), sal: await salidas(page) };
        await (await visible(page, '#btnInformePaciente')).click();
        const t = await papel(page);
        fs.writeFileSync(path.join(SALIDA, 'AR_papel.txt'), t);
        check('seis secciones en orden', enOrden(await titulos(page)), JSON.stringify(await titulos(page)));
        check('título del informe', t.includes('Informe de consulta de Reumatología'));
        check('sin CIP', !t.includes('R17001'));
        check('decisión y fármaco de la fuente', t.includes(farmaco) && /Mantener/.test(t));
        check('cero registrado visible', /0\s*\/\s*10/.test(t));
        check('rigidez con su unidad', /20\s*min/.test(t));
        check('analítica con valor, unidad y fecha de muestra', t.includes('3 ' + unidadPcr) && t.includes('23/12/2026'), t.slice(t.indexOf('Pruebas complementarias'), t.indexOf('Pruebas complementarias') + 250));
        check('recuento marcado y valoración del profesional', /dolorosas \(recuento de 28\)\s+1\b/.test(t) && /profesional \(EVA 0-10\)\s+4\/10/.test(t), t.slice(t.indexOf('Exploración'), t.indexOf('Exploración') + 300));
        check('sin lenguaje interno en el papel', !/campo estructurado/.test(t));
        check('próxima revisión registrada', t.includes('15/03/2027'));
        check('sin instrucciones no tomadas', !/Prescribir|Discontinuar|Ajustar/.test(t));
        const imprimir = page.locator('#reuInformePacienteImprimir');
        check('imprimir exige revisión', await imprimir.isDisabled());
        await page.screenshot({ path: path.join(SALIDA, 'AR_1440.png'), fullPage: true });
        await page.setViewportSize({ width: 1280, height: 800 });
        check('sin desplazamiento horizontal 1280', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.screenshot({ path: path.join(SALIDA, 'AR_1280.png'), fullPage: true });
        await page.emulateMedia({ media: 'print' });
        check('sin revisar, Ctrl+P no saca el borrador', !(await page.locator('#reuInformePacientePapel').isVisible()));
        await page.emulateMedia({ media: null });
        await page.locator('#reuInformePacienteRevisado').check();
        await imprimir.click();
        check('imprime una vez tras revisar', await page.evaluate(() => window.__impresiones) === 1);
        const pdf = path.join(SALIDA, 'AR_informe.pdf');
        await page.pdf({ path: pdf, format: 'A4', preferCSSPageSize: true, printBackground: true });
        const texto = await textoPdf(page, pdf);
        fs.writeFileSync(path.join(SALIDA, 'AR_pdf.txt'), texto);
        check('PDF con el documento', texto.includes('Informe de consulta') && texto.includes('Plan de seguimiento'));
        const paginas = texto.split('\f');
        check('ninguna página del PDF queda solo con el pie', paginas.every(p => SECCIONES.some(x => p.includes(x.split(' ')[0]))), `${paginas.length} páginas: ` + paginas.map(p => p.slice(0, 60)).join(' / '));
        console.log('  páginas del PDF:', paginas.length);
        check('PDF sin controles ni navegación', !/Imprimir|He revisado|Volver|Historia Cl|Solicitud FH|Estad[ií]sticas/.test(texto),
            texto.match(/Imprimir|He revisado|Volver|Historia Cl|Solicitud FH|Estad[ií]sticas/)?.[0]);
        check('imprimir no cambia salidas ni almacenamiento', await salidas(page) === antes.sal && await almacen(page) === antes.alm);
        await page.locator('#reuInformePacienteVolver').click();
        check('volver conserva los valores', await page.inputValue('#evaGlobal') === '3' && await page.inputValue('#fechaProximaRevision') === '2027-03-15');
        await page.emulateMedia({ media: 'print' });
        check('con el informe cerrado el formulario se imprime como antes', await page.locator('#evaGlobal').isVisible());
        await page.emulateMedia({ media: null });
        await rellenar(page, '#evaGlobal', '7');
        await (await visible(page, '#btnInformePaciente')).click();
        check('reabrir exige revisar de nuevo', !(await page.locator('#reuInformePacienteRevisado').isChecked()) && await imprimir.isDisabled());
        check('reabrir recoge el valor nuevo', /7\s*\/\s*10/.test(await papel(page)));
        check('sin errores de consola', !errores.length, errores.slice(0, 2).join(' | '));
        await ctx.close();
    }
    console.log('Baja de tratamiento');
    {
        const { ctx, page, errores } = await sesion();
        await seguimiento(page, 'R17001');
        page.on('dialog', d => d.accept());
        await (await visible(page, '#reuMedicacion [data-accion="Discontinuar"]')).click();
        await (await visible(page, '#btnInformePaciente')).click();
        const t = await page.locator('#reuInformePacientePapel .reu-informe-tratamiento').innerText();
        fs.writeFileSync(path.join(SALIDA, 'BAJA_tratamiento.txt'), t);
        check('la baja se presenta como retirada y sin pauta activa', /Discontinuar/.test(t) && /no figura entre los tratamientos activos/.test(t) && !/Dosis|Pauta\n|Mantener/.test(t), t);
        check('sin errores de consola', !errores.length, errores.slice(0, 2).join(' | '));
        await ctx.close();
    }
    console.log('LES parcial');
    {
        const { ctx, page, errores } = await sesion();
        await seguimiento(page, 'R17004');
        await (await visible(page, '#btnInformePaciente')).click();
        const t = await papel(page);
        fs.writeFileSync(path.join(SALIDA, 'LES_papel.txt'), t);
        check('parcial con las seis secciones', enOrden(await titulos(page)), JSON.stringify(await titulos(page)));
        check('sin decisión inventada', !/Mantener|Prescribir|Ajustar|Discontinuar/.test(t));
        check('sin arrastre de la persona anterior', !t.includes('R17004') && !t.includes('15/03/2027'));
        check('sin rellenos', !/undefined|null|NaN|\[object|---/.test(t), t.match(/undefined|null|NaN|\[object|---/)?.[0]);
        await page.screenshot({ path: path.join(SALIDA, 'LES_1440.png'), fullPage: true });
        check('sin errores de consola', !errores.length, errores.slice(0, 2).join(' | '));
        await ctx.close();
    }
    console.log('APs primera visita');
    {
        const { ctx, page, errores } = await sesion();
        await page.goto(base + 'primera_visita.html', { waitUntil: 'load' });
        await rellenar(page, '#idPaciente', 'SYN-24A-001');
        await page.selectOption('#diagnosticoPrimario', 'aps');
        await rellenar(page, '#fechaVisita', '2026-12-31');
        await rellenar(page, '#pasiValue', '0');
        await rellenar(page, '#bsaValue', '3');
        await (await visible(page, '#btnInformePaciente')).click();
        const t = await papel(page);
        fs.writeFileSync(path.join(SALIDA, 'APS_papel.txt'), t);
        check('primera visita APs con PASI cero y BSA', /PASI[^\n]*[\t\n ]0\b/.test(t) && /BSA[\s\S]{0,60}\b3\b/.test(t), t.slice(0, 900));
        check('sin CIP ni índices de otra patología', !t.includes('SYN-24A-001') && !/DAS28|BASDAI|SLEDAI|ESSDAI/.test(t));
        check('sin errores de consola', !errores.length, errores.slice(0, 2).join(' | '));
        await ctx.close();
    }
    }
} catch (e) {
    fallos++;
    console.log('  [FAIL] excepción -> ' + String(e).split('\n').slice(0, 6).join(' | '));
} finally {
    await browser.close();
    server.close();
}
console.log(`\nRESULTADO: ${fallos ? 'FALLO (' + fallos + ')' : 'PASS'} · evidencias en ${SALIDA}`);
process.exit(fallos ? 1 : 0);
