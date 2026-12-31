// Supported-interaction browser QA for T4 #516 (TRAIN-NEXUS-REUMA-SAFETY-WIRING-12).
// Real Chromium, synthetic workbook gate, both pages. Not part of verify:nexus.
import { pestanaReuma } from './lib/pestana_reuma.mjs';
import { createServer } from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor', 'sheetjs', 'xlsx.full.min.js'));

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
const mime = new Map([['.html','text/html; charset=utf-8'],['.js','text/javascript; charset=utf-8'],['.css','text/css; charset=utf-8'],['.json','application/json; charset=utf-8'],['.svg','image/svg+xml'],['.xlsx','application/octet-stream']]);
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'reuma-mda-'));
const workbookPath = path.join(tempDir, 'synthetic.xlsx');
{
  const wb = XLSX.utils.book_new();
  for (const s of ['ESPA','APS','AR','LES','SJOGREN']) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ ID_Paciente: 'SYN-000-000' }]), s);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Nombre_Completo: 'Sintetico Profesional Uno', Cargo: 'Reumatologia' }]), 'Profesionales');
  fs.writeFileSync(workbookPath, XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
const server = createServer((req,res)=>{
  const p = path.join(ROOT, decodeURIComponent((req.url||'/').split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200,{'Content-Type': mime.get(path.extname(p))||'application/octet-stream'});
  fs.createReadStream(p).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless:true, executablePath: chromiumExecutable() });

const results = [];
const log = (...a)=>console.log(...a);
function check(name, pass, detail) {
  results.push(!!pass);
  log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : (detail ? ` -> ${detail}` : '')}`);
}

async function gate() {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${baseUrl}/reuma_index.html`, { waitUntil:'load', timeout:45000 });
  await page.setInputFiles('#gateExcelInput', workbookPath);
  await page.waitForSelector('#gateStepSelect:not(.hidden)', { timeout:20000 });
  const prof = await page.evaluate(()=>{const s=document.getElementById('gateProfessionalSelect');return s?Array.from(s.options).map(o=>o.value).find(Boolean)||'':'';});
  await page.selectOption('#gateProfessionalSelect', prof);
  await page.click('#gateConfirmBtn');
  await page.waitForFunction(()=>document.getElementById('sessionGate').classList.contains('hidden'), null, {timeout:10000});
  return ctx;
}
async function open(pagePath) {
  const ctx = await gate();
  const page = pestanaReuma(ctx);
  const errs=[]; const perrs=[];
  page.on('console', m=>{ if(m.type()==='error') errs.push(m.text()); });
  page.on('pageerror', e=>perrs.push(String(e)));
  await page.goto(`${baseUrl}/${pagePath}`, { waitUntil:'domcontentloaded' });
  return { ctx, page, errs, perrs };
}
async function isHit(page, sel) {
  return page.evaluate((s)=>{
    const el=document.querySelector(s); if(!el) return {exists:false};
    el.scrollIntoView({block:'center'});
    const r=el.getBoundingClientRect();
    const cs=getComputedStyle(el);
    if(r.width===0||r.height===0) return {exists:true,box:false,disp:cs.display};
    const top=document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
    return {exists:true,box:true,hit:!!top&&(top===el||el.contains(top)),top: top?(top.tagName):null};
  }, sel);
}
async function openCollapsibles(page, sel) {
  for (let i=0;i<6;i++){
    const info = await isHit(page, sel);
    if (info.hit) return info;
    const headers = page.locator(sel).first().locator('xpath=ancestor::*[contains(@class,"collapsible-section")]/button[contains(@class,"collapsible-header")]');
    const n = await headers.count(); let clicked=false;
    for (let k=0;k<n;k++){ const h=headers.nth(k); if(!(await h.evaluate(e=>e.classList.contains('active')))){ await h.click({timeout:5000}); clicked=true; await page.waitForTimeout(650);} }
    if(!clicked) return info;
  }
  return isHit(page, sel);
}
async function readMDA(page) {
  return page.evaluate(() => {
    const txt = (id) => { const el = document.getElementById(id); return el ? el.textContent.trim() : null; };
    const statuses = [], estados = [];
    for (let i = 1; i <= 7; i++) {
      const el = document.getElementById('mdaStatus' + i);
      statuses.push(el ? el.textContent.trim() : null);
      estados.push(el ? el.getAttribute('data-estado') : null);
    }
    const values = Array.from(document.querySelectorAll('.mda-criterio-valor')).map((el) => el.textContent.trim());
    return { final: txt('mdaResultadoFinal'), cumplidos: txt('mdaCumplidos'), statuses, estados, values };
  });
}
async function fill(page, sel, value) {
  await page.locator(sel).first().fill(value);
  await page.waitForTimeout(120);
}
// Contraste del panel MDA visible con la función publicada y las fuentes del DOM.
async function readMdaPublished(page) {
  return page.evaluate(() => {
    const val = (id) => (document.getElementById(id) || {}).value || '';
    const leiPoints = document.querySelectorAll('.lei-point');
    const leiChecked = document.querySelectorAll('.lei-point:checked').length;
    const lei = leiChecked > 0 ? leiChecked
      : (leiPoints.length && window.NexusBloqueNinguna?.estado('lei') === 'SI' ? 0 : '');
    const haqTotal = document.getElementById('haqTotal')?.textContent || '';
    const pub = HubTools.scores.calcularMDA({
      nat: val('asdasNAT'), nad: val('asdasNAD'),
      pasiValue: val('pasiValue'), bsaValue: val('bsaValue'), lei,
      evaDolor: val('evaDolor'), evaGlobal: val('evaGlobal'), haq: haqTotal
    });
    const ps = (pub.criterioEstados || []).find((c) => c.key === 'psoriasis') || {};
    const status3 = document.getElementById('mdaStatus3');
    const expectedGlyph = ps.estado === 'cumplido' ? '✓' : ps.estado === 'no_cumplido' ? '✗' : '—';
    const expectedFinal = pub.veredicto === 'alcanzado' ? 'MDA ALCANZADO ✓'
      : pub.veredicto === 'no_alcanzado' ? 'MDA NO ALCANZADO'
        : 'MDA PENDIENTE — fuentes ausentes: ' + (pub.fuentesPendientes || []).join(', ');
    const expectedCumplidos = pub.veredicto === 'pendiente' ? '—' : String(pub.cumplidosResueltos);
    const observed = {
      pasi: val('pasiValue'), bsa: val('bsaValue'),
      estado3: status3 ? status3.getAttribute('data-estado') : null,
      texto3: status3 ? status3.textContent.trim() : null,
      valor3: document.getElementById('mdaPsoriasis')?.textContent || '',
      final: document.getElementById('mdaResultadoFinal')?.textContent.trim() || '',
      cumplidos: document.getElementById('mdaCumplidos')?.textContent.trim() || ''
    };
    return {
      pub: { estado: ps.estado, glyph: expectedGlyph, valor: pub.psoriasis || '',
        final: expectedFinal, cumplidos: expectedCumplidos },
      observed,
      coherent: observed.estado3 === ps.estado && observed.texto3 === expectedGlyph &&
        observed.valor3 === (pub.psoriasis || '') && observed.final === expectedFinal &&
        observed.cumplidos === expectedCumplidos
    };
  });
}
// Supported interaction: answer six real `.haq-score` categories (re-freeze
// #516 correction: HAQ evidence must be captured, never a static 0.00).
async function answerHAQ(page) {
  await openCollapsibles(page, '.haq-score');
  const total = await page.locator('.haq-score').count();
  for (let i = 0; i < Math.min(6, total); i++) {
    await page.locator('.haq-score').nth(i).selectOption('0');
  }
  await page.waitForTimeout(150);
}
async function markHomunculus(page, mode, region) {
  const btnSel = `.homunculus-mode-btn[data-mode="${mode}"]`;
  await openCollapsibles(page, btnSel);
  await page.locator(btnSel).first().scrollIntoViewIfNeeded();
  await page.locator(btnSel).first().click({ timeout: 8000 });
  await page.waitForTimeout(120);
  const regSel = `[data-region-id="${region}"]`;
  await openCollapsibles(page, regSel);
  await page.locator(regSel).first().click({ timeout: 8000 });
  await page.waitForTimeout(220);
}

log('T4 #516 MDA supported-interaction browser QA (AFTER)');

for (const pagePath of ['primera_visita.html', 'seguimiento.html']) {
  log(`\n########## ${pagePath} ##########`);
  const { ctx, page, errs, perrs } = await open(pagePath);
  try {
    // --- D: visibility APs-only + no manual controls ----------------------
    await page.selectOption('#diagnosticoPrimario', 'espa');
    await page.waitForTimeout(300);
    const espaDisp = await page.evaluate(() => getComputedStyle(document.getElementById('mdaSection')).display);
    const espaPsoriasisDisp = await page.evaluate(() => {
      const el = document.getElementById('psoriasisSection');
      return el ? getComputedStyle(el).display : null;
    });
    await page.selectOption('#diagnosticoPrimario', 'aps');
    await page.waitForTimeout(300);
    const apsDisp = await page.evaluate(() => getComputedStyle(document.getElementById('mdaSection')).display);
    const apsPsoriasisDisp = await page.evaluate(() => {
      const el = document.getElementById('psoriasisSection');
      return el ? getComputedStyle(el).display : null;
    });
    check(`${pagePath} #mdaSection APs-only (none en EspA, visible en APs)`, espaDisp === 'none' && apsDisp !== 'none', `espa='${espaDisp}', aps='${apsDisp}'`);
    check(`${pagePath} #psoriasisSection APs-only (none en EspA, visible en APs)`,
      espaPsoriasisDisp === 'none' && apsPsoriasisDisp !== null && apsPsoriasisDisp !== 'none',
      `espa='${espaPsoriasisDisp}', aps='${apsPsoriasisDisp}'`);
    const controls = await page.evaluate(() => document.querySelectorAll('#mdaSection input, #mdaSection select, #mdaSection textarea, #mdaSection button').length);
    check(`${pagePath} #mdaSection sin controles manuales`, controls === 0, `controls=${controls}`);

    await openCollapsibles(page, '#mdaSection');

    // --- (a) no sources -> pending, no fabricated 'not fulfilled' ----------
    const base = await readMDA(page);
    check(`${pagePath} SIN FUENTES: cumplidos '—', sin ALCANZADO, sin filas ✗`,
      base.cumplidos === '—' && !base.final.toUpperCase().includes('ALCANZADO') && !base.statuses.includes('✗'),
      JSON.stringify(base));
    log(`    ${pagePath} SIN FUENTES: final='${base.final}' cumplidos='${base.cumplidos}' statuses=${JSON.stringify(base.statuses)} estados=${JSON.stringify(base.estados)}`);
    check(`${pagePath} fuentes pendientes nombradas en el panel`,
      base.final.toLowerCase().includes('fuentes ausentes') && base.final.includes('EVA Dolor') && base.final.includes('EVA Global'),
      `final='${base.final}'`);
    // Re-freeze #516 correction: the seven COLLECTED value spans (legacy 534
    // columns 186-192) never render '—'; absent source -> ''. #haqTotal empty.
    check(`${pagePath} SIN FUENTES: los 7 spans de valor recogidos quedan '' (nunca '—')`,
      base.values.length === 7 && base.values.every((v) => v === ''), JSON.stringify(base.values));
    check(`${pagePath} #haqTotal arranca vacío (sin HAQ fabricado)`,
      await page.evaluate(() => { const el = document.getElementById('haqTotal'); return !!el && el.textContent.trim() === ''; }));

    // --- page-specific source availability --------------------------------
    const availability = await page.evaluate(() => ({
      pasi: !!document.getElementById('pasiValue'),
      bsa: !!document.getElementById('bsaValue'),
      lei: document.querySelectorAll('.lei-point').length
    }));
    log(`    ${pagePath} disponibilidad: pasi=${availability.pasi} bsa=${availability.bsa} lei-point=${availability.lei}`);

    // --- NAT/NAD via homunculus + EVA sources -----------------------------
    await markHomunculus(page, 'nat', 'hombro-derecho');
    await markHomunculus(page, 'nad', 'hombro-izquierdo');
    await fill(page, '#evaDolor', '1');
    await fill(page, '#evaGlobal', '1');
    const mid = await readMDA(page);
    log(`    ${pagePath} CON NAT/NAD+EVA: final='${mid.final}' cumplidos='${mid.cumplidos}' statuses=${JSON.stringify(mid.statuses)} valores=${JSON.stringify(mid.values)}`);
    // Re-freeze #516 correction: HAQ is never fulfilled without captured
    // answers, and no collected value span ever shows the '—' glyph.
    check(`${pagePath} HAQ sin responder -> criterio HAQ pendiente`,
      mid.estados[6] === 'pendiente' && mid.statuses[6] === '—' && mid.values[6] === '',
      `e7='${mid.estados[6]}', s7='${mid.statuses[6]}', v7='${mid.values[6]}'`);
    check(`${pagePath} ningún span de valor recogido contiene '—'`,
      mid.values.every((v) => !v.includes('—')), JSON.stringify(mid.values));

    if (pagePath === 'seguimiento.html') {
      async function leiOutput() {
        return page.evaluate(() => {
          const data = window.HubTools.form.recopilarDatosFormularioSeguimiento();
          const row = window.generarFilaCSV_Base(data, 'seguimiento', 'aps');
          const note = window.HubTools.export.generarNotaClinica(data);
          return {sites:row.slice(178,184), total:row[184], criterion:row[191],
            noteClear:note.includes('LEI: sin hallazgos'), notePositive:note.includes('LEI 2')};
        });
      }
      const none = await leiOutput();
      check('LEI sin explorar queda pendiente también en nota y fila', mid.estados[3] === 'pendiente' &&
        mid.values[3] === '' && none.total === '' && none.criterion === '' && none.sites.every(v=>v==='') &&
        !none.noteClear && !none.notePositive, JSON.stringify(none));
      const clearLei = '#leiSection .nx-bloque__ninguna';
      await openCollapsibles(page,clearLei);
      await page.click(clearLei,{timeout:5000});
      const explicit = await leiOutput();
      check('LEI negativo explícito, seis NO y cero', explicit.total === '0' && explicit.criterion === '0' &&
        explicit.sites.every(v=>v==='NO') && explicit.noteClear, JSON.stringify(explicit));
      await page.click(clearLei);
      const undone = await leiOutput();
      check('Deshacer sin hallazgos vuelve a pendiente', undone.total === '' && undone.criterion === '' &&
        !undone.noteClear && (await readMDA(page)).estados[3] === 'pendiente', JSON.stringify(undone));
      await page.locator('#leiSection .lei-point').nth(0).check({timeout:5000});
      await page.locator('#leiSection .lei-point').nth(1).check({timeout:5000});
      const positive = await leiOutput();
      check('Dos hallazgos LEI en pantalla, nota y Excel', positive.total === '2' && positive.criterion === '' && // #1160 oculta las columnas MDA mientras el veredicto está pendiente
        (await readMDA(page)).final.startsWith('MDA PENDIENTE') &&
        positive.notePositive && positive.sites.filter(v=>v==='SI').length===2 &&
        (await readMDA(page)).estados[3] === 'no_cumplido', JSON.stringify(positive));
      for (const diagnosis of ['espa', 'ar', 'aps']) {
        await openCollapsibles(page, '#diagnosticoPrimario');
        await page.locator('#diagnosticoPrimario + button').click();
        await page.locator(`.custom-select__option[data-value="${diagnosis}"]:visible`).click();
        const result = await page.evaluate(p => {
          const data = window.HubTools.form.recopilarDatosFormularioSeguimiento();
          const fn = { ar: window.generarFilaCSV_AR_Seguimiento, espa: window.generarFilaCSV_EspA_Seguimiento,
            aps: window.generarFilaCSV_APs_Seguimiento }[p];
          const row = fn(data).split('\t');
          return [row.length, data.leiScore, row.slice(178,193), window.HubTools.export.generarNotaClinica(data).includes('LEI 2')];
        }, diagnosis);
        check('LEI y MDA tras cambiar a ' + diagnosis, result[0] === 646 && (diagnosis === 'aps'
          ? result[1] === '2' && result[2][6] === '2' && result[3]
          : !result[1] && result[2].every(v => v === '') && !result[3]), JSON.stringify(result));
      }
      await openCollapsibles(page,clearLei);
      await page.click(clearLei);
      // --- (b) HAQ: pendiente until actually answered ----------------------
      check('seguimiento psoriasis pendiente antes de BSA', mid.statuses[2] === '—' && mid.estados[2] === 'pendiente', JSON.stringify({ s3: mid.statuses[2], e3: mid.estados[2] }));
      await answerHAQ(page);
      const haqTotal = await page.evaluate(() => { const el = document.getElementById('haqTotal'); return el ? el.textContent.trim() : null; });
      check('seguimiento HAQ respondido (6 selects) -> #haqTotal derivado 0.00', haqTotal === '0.00', `haqTotal='${haqTotal}'`);
      const afterHaq = await readMDA(page);
      check('seguimiento HAQ respondido -> criterio HAQ cumplido', afterHaq.estados[6] === 'cumplido' && afterHaq.statuses[6] === '✓', JSON.stringify({ e7: afterHaq.estados[6], s7: afterHaq.statuses[6] }));

      // --- (c) only PASI > 1 -> psoriasis pendiente, real value visible ----
      await fill(page, '#pasiValue', '1.1');
      const afterPasi = await readMDA(page);
      check('seguimiento sólo PASI 1.1 -> psoriasis pendiente (nunca negativo)',
        afterPasi.estados[2] === 'pendiente' && afterPasi.statuses[2] === '—',
        `e3='${afterPasi.estados[2]}', s3='${afterPasi.statuses[2]}'`);
      check('seguimiento PASI 1.1 presente se muestra como valor real (no \u2014, no vacío)',
        afterPasi.values[2] === 'PASI: 1.1', `v3='${afterPasi.values[2]}'`);

      // --- (d) BSA alone flips the psoriasis row ---------------------------
      await fill(page, '#bsaValue', '3');
      const afterBsa = await readMDA(page);
      check('seguimiento sólo BSA flipa psoriasis a cumplido (nuevo trigger)',
        afterBsa.statuses[2] === '✓' && afterBsa.estados[2] === 'cumplido',
        `s3='${afterBsa.statuses[2]}'(${afterBsa.estados[2]})`);

      // --- full derivation: also set PASI ----------------------------------
      await fill(page, '#pasiValue', '0');
      const full = await readMDA(page);
      check('seguimiento 7/7 -> MDA ALCANZADO ✓',
        full.final === 'MDA ALCANZADO ✓' && full.cumplidos === '7' &&
          full.statuses.every((s) => s === '✓') && full.estados.every((e) => e === 'cumplido'),
        JSON.stringify(full));
      log(`    seguimiento FULL: final='${full.final}' cumplidos='${full.cumplidos}' statuses=${JSON.stringify(full.statuses)} valores=${JSON.stringify(full.values)}`);

      // --- both skin sources present, neither satisfies -> no_cumplido -----
      await fill(page, '#pasiValue', '2');
      await fill(page, '#bsaValue', '5');
      const neg = await readMDA(page);
      check('seguimiento PASI 2 + BSA 5 (ambas presentes, ninguna satisface) -> no_cumplido',
        neg.estados[2] === 'no_cumplido' && neg.statuses[2] === '✗',
        `e3='${neg.estados[2]}', s3='${neg.statuses[2]}'`);

      // --- regression: DAPSA still computes under APs ----------------------
      await fill(page, '#evaDolor', '2');
      await fill(page, '#evaGlobal', '4');
      // #956 (25-11): una sección cerrada ya no coloca su contenido; hay que abrirla como haría el usuario.
      await openCollapsibles(page, '#pcrValue');
      await fill(page, '#pcrValue', '30');
      await page.selectOption('#pcrUnit', 'mg/L');
      await page.waitForTimeout(150);
      const dapsa = await page.locator('#dapsaResult').inputValue();
      check('seguimiento DAPSA APs intacto (11.0)', dapsa === '11.0', `dapsa='${dapsa}'`);
      const crpAps = await page.locator('#asdasCrpResult').inputValue();
      check('seguimiento ASDAS-CRP vacío en APs (T1 intacto)', crpAps === '', `crp='${crpAps}'`);
    } else {
      // --- (e) primera_visita: controles PASI/BSA APs con contrato nuevo ----
      check('primera_visita controles PASI/BSA presentes; LEI sigue sin controles',
        availability.pasi === true && availability.bsa === true && availability.lei === 0, JSON.stringify(availability));
      const block = await page.evaluate(() => {
        const sec = document.getElementById('psoriasisSection');
        const pasi = document.getElementById('pasiValue');
        const bsa = document.getElementById('bsaValue');
        const attrs = (el) => el ? { tag: el.tagName, type: el.type, min: el.min, max: el.max,
          step: el.step, placeholder: el.placeholder, cls: el.className } : null;
        const labels = ['pasiValue', 'bsaValue'].map((id) => {
          const l = document.querySelector('label[for="' + id + '"]');
          return l ? l.textContent.trim() : '';
        });
        const r = sec ? sec.getBoundingClientRect() : null;
        return { exists: !!sec, cls: sec ? sec.className : '',
          visible: !!r && r.width > 0 && r.height > 0,
          beforeMda: !!sec && sec.nextElementSibling && sec.nextElementSibling.id === 'mdaSection',
          inputs: sec ? sec.querySelectorAll('input').length : -1,
          textareas: sec ? sec.querySelectorAll('textarea').length : -1,
          heading: sec ? (sec.querySelector('h5')?.textContent || '').replace(/\s+/g, ' ').trim() : '',
          pasi: attrs(pasi), bsa: attrs(bsa), labels };
      });
      check('primera_visita bloque APs «Evaluación cutánea de psoriasis» compacto antes de MDA',
        block.exists && /\baps-only\b/.test(block.cls) && /\bindices-apartado\b/.test(block.cls) &&
        block.visible && block.beforeMda && block.inputs === 2 && block.textareas === 0 &&
        /Evaluación cutánea de psoriasis/i.test(block.heading) &&
        block.labels[0].includes('PASI Score (0-72)') && block.labels[1].includes('BSA - Body Surface Area (%)'),
        JSON.stringify(block));
      check('primera_visita PASI/BSA numéricos con rango, step, placeholder y nx-campo__control',
        block.pasi && block.pasi.tag === 'INPUT' && block.pasi.type === 'number' &&
        block.pasi.min === '0' && block.pasi.max === '72' && block.pasi.step === '0.1' &&
        block.pasi.placeholder === 'Opcional' && /\bnx-campo__control\b/.test(block.pasi.cls) &&
        block.bsa && block.bsa.tag === 'INPUT' && block.bsa.type === 'number' &&
        block.bsa.min === '0' && block.bsa.max === '100' && block.bsa.step === '1' &&
        block.bsa.placeholder === 'Opcional' && /\bnx-campo__control\b/.test(block.bsa.cls),
        JSON.stringify({ pasi: block.pasi, bsa: block.bsa }));
      // Re-freeze #516 correction: HAQ is not answered here either, so only
      // criterios 1,2,5,6 resolve; psoriasis/LEI/HAQ stay pendiente.
      const four = [0, 1, 4, 5].every((i) => mid.statuses[i] === '✓');
      check('primera_visita psoriasis, LEI y HAQ pendientes; cuatro resueltos',
        mid.statuses[2] === '—' && mid.statuses[3] === '—' && mid.statuses[6] === '—' &&
          mid.estados[6] === 'pendiente' && four && mid.cumplidos === '—',
        `s3='${mid.statuses[2]}', s4='${mid.statuses[3]}', s7='${mid.statuses[6]}'(e7=${mid.estados[6]}), otros=${JSON.stringify([0,1,4,5].map((i)=>mid.statuses[i]))}, cumplidos='${mid.cumplidos}'`);
      const label4 = await page.evaluate(() => {
        const el = document.getElementById('mdaStatus4');
        return { title: el.getAttribute('title') || '', aria: el.getAttribute('aria-label') || '' };
      });
      check('primera_visita #mdaStatus4 nombra LEI como fuente ausente',
        (label4.title + ' ' + label4.aria).includes('LEI') && mid.final.includes('LEI') && mid.final.includes('PASI o BSA') && mid.final.includes('HAQ') && !mid.final.toUpperCase().includes('ALCANZADO'),
        JSON.stringify({ label4, final: mid.final }));

      // Ausencia: en blanco nunca es cero; contraste con calcularMDA publicada.
      const noneCut = await readMdaPublished(page);
      check('primera_visita PASI/BSA en blanco -> psoriasis pendiente, valor vacío y MDA coherente',
        noneCut.observed.pasi === '' && noneCut.observed.bsa === '' &&
        noneCut.observed.estado3 === 'pendiente' && noneCut.observed.texto3 === '—' &&
        noneCut.observed.valor3 === '' && noneCut.coherent, JSON.stringify(noneCut));

      // Cero real: PASI 0.
      await fill(page, '#pasiValue', '0');
      const zero = await readMdaPublished(page);
      check('primera_visita PASI 0 válido -> psoriasis cumplido, valor PASI: 0.0 y MDA coherente',
        zero.observed.pasi === '0' && zero.observed.estado3 === 'cumplido' &&
        zero.observed.texto3 === '✓' && zero.observed.valor3 === 'PASI: 0.0' && zero.coherent,
        JSON.stringify(zero));
      const expCero = await page.evaluate(() => {
        const data = HubTools.form.recopilarDatosFormulario();
        const row = HubTools.export.generarFilaCSV_APs_PrimeraVisita(JSON.parse(JSON.stringify(data))).split('\t');
        const nota = HubTools.export.generarNotaClinica(JSON.parse(JSON.stringify(data)));
        const headers = HubTools.reumaProfile.cabeceras;
        return { pasiDato: data.pasiScore, bsaDato: data.bsaPercentage, len: row.length,
          pasiCol: row[headers.indexOf('PASI_Score')], bsaCol: row[headers.indexOf('BSA_Percentage')],
          r17Pasi: HubTools.reumaR17.cabeceras.APS.includes('PASI_Score'),
          r17Bsa: HubTools.reumaR17.cabeceras.APS.includes('BSA_Percentage'),
          txtPasi: nota.includes('PASI 0'), txtBsa: nota.includes('BSA '), txtMda: /MDA: alcanzado/.test(nota) };
      });
      check('primera_visita PASI 0 en TXT y columnas PASI_Score/BSA_Percentage existentes; BSA ausente no se inventa',
        expCero.pasiDato === '0' && expCero.bsaDato === '' && expCero.len === 646 &&
        expCero.pasiCol === '0' && expCero.bsaCol === '' && expCero.r17Pasi && expCero.r17Bsa &&
        expCero.txtPasi && !expCero.txtBsa && expCero.txtMda, JSON.stringify(expCero));

      // Otro valor válido: PASI 12.5 + BSA 15.
      await fill(page, '#pasiValue', '12.5');
      await fill(page, '#bsaValue', '15');
      const valid = await readMdaPublished(page);
      check('primera_visita PASI 12.5 + BSA 15 válidos -> psoriasis no cumplido y MDA coherente',
        valid.observed.pasi === '12.5' && valid.observed.bsa === '15' &&
        valid.observed.estado3 === 'no_cumplido' && valid.observed.texto3 === '✗' && valid.coherent,
        JSON.stringify(valid));
      const expValid = await page.evaluate(() => {
        const data = HubTools.form.recopilarDatosFormulario();
        const row = HubTools.export.generarFilaCSV_APs_PrimeraVisita(JSON.parse(JSON.stringify(data))).split('\t');
        const nota = HubTools.export.generarNotaClinica(JSON.parse(JSON.stringify(data)));
        const headers = HubTools.reumaProfile.cabeceras;
        return { pasiDato: data.pasiScore, bsaDato: data.bsaPercentage,
          pasiCol: row[headers.indexOf('PASI_Score')], bsaCol: row[headers.indexOf('BSA_Percentage')],
          txtPasi: nota.includes('PASI 12,5'), txtBsa: nota.includes('BSA 15 %') };
      });
      check('primera_visita otro valor válido llega a TXT y fila en columnas existentes',
        expValid.pasiDato === '12.5' && expValid.bsaDato === '15' &&
        expValid.pasiCol === '12.5' && expValid.bsaCol === '15' &&
        expValid.txtPasi && expValid.txtBsa, JSON.stringify(expValid));

      // Una sola fuente presente que no satisface -> pendiente, no negativo.
      await fill(page, '#pasiValue', '');
      const bsaOnlyHigh = await readMdaPublished(page);
      check('primera_visita PASI ausente + BSA 15 -> psoriasis pendiente (no negativo) y MDA coherente',
        bsaOnlyHigh.observed.pasi === '' && bsaOnlyHigh.observed.bsa === '15' &&
        bsaOnlyHigh.observed.estado3 === 'pendiente' && bsaOnlyHigh.observed.texto3 === '—' &&
        bsaOnlyHigh.coherent, JSON.stringify(bsaOnlyHigh));

      // BSA sola satisfactoria sin PASI.
      await fill(page, '#bsaValue', '3');
      const bsaOnlyOk = await readMdaPublished(page);
      check('primera_visita BSA 3 sin PASI -> psoriasis cumplido, valor BSA: 3% y MDA coherente',
        bsaOnlyOk.observed.pasi === '' && bsaOnlyOk.observed.bsa === '3' &&
        bsaOnlyOk.observed.estado3 === 'cumplido' && bsaOnlyOk.observed.texto3 === '✓' &&
        bsaOnlyOk.observed.valor3 === 'BSA: 3%' && bsaOnlyOk.coherent, JSON.stringify(bsaOnlyOk));

      // Vaciar devuelve ausencia y pendiente.
      await fill(page, '#bsaValue', '');
      const absentAgain = await readMdaPublished(page);
      check('primera_visita tras vaciar PASI/BSA vuelve ausencia y psoriasis pendiente',
        absentAgain.observed.pasi === '' && absentAgain.observed.bsa === '' &&
        absentAgain.observed.estado3 === 'pendiente' && absentAgain.observed.valor3 === '' &&
        absentAgain.coherent, JSON.stringify(absentAgain));

      // Cambiar diagnóstico no arrastra valores ajenos y no los exporta.
      await fill(page, '#pasiValue', '12.5');
      await fill(page, '#bsaValue', '15');
      await page.selectOption('#diagnosticoPrimario', 'espa');
      await page.waitForTimeout(300);
      const otroDx = await page.evaluate(() => {
        const sec = document.getElementById('psoriasisSection');
        const data = HubTools.form.recopilarDatosFormulario();
        const row = HubTools.export.generarFilaCSV_EspA_PrimeraVisita(JSON.parse(JSON.stringify(data))).split('\t');
        const nota = HubTools.export.generarNotaClinica(JSON.parse(JSON.stringify(data)));
        const headers = HubTools.reumaProfile.cabeceras;
        return { display: sec ? getComputedStyle(sec).display : null,
          pasi: document.getElementById('pasiValue')?.value, bsa: document.getElementById('bsaValue')?.value,
          dataPasi: data.pasiScore, dataBsa: data.bsaPercentage,
          rowPasi: row[headers.indexOf('PASI_Score')], rowBsa: row[headers.indexOf('BSA_Percentage')],
          txtPasi: nota.includes('PASI'), txtBsa: nota.includes('BSA') };
      });
      check('primera_visita otro diagnóstico oculta bloque y no exporta datos cutáneos ajenos',
        otroDx.display === 'none' && otroDx.pasi === '' && otroDx.bsa === '' &&
        otroDx.dataPasi === '' && otroDx.dataBsa === '' &&
        otroDx.rowPasi === '' && otroDx.rowBsa === '' && !otroDx.txtPasi && !otroDx.txtBsa,
        JSON.stringify(otroDx));
      await page.selectOption('#diagnosticoPrimario', 'aps');
      await page.waitForTimeout(300);
      const vuelveAps = await readMdaPublished(page);
      const vuelve = await page.evaluate(() => ({
        display: getComputedStyle(document.getElementById('psoriasisSection')).display,
        pasi: document.getElementById('pasiValue')?.value, bsa: document.getElementById('bsaValue')?.value
      }));
      check('primera_visita volver a APs no arrastra valores y psoriasis queda pendiente',
        vuelve.display !== 'none' && vuelve.pasi === '' && vuelve.bsa === '' &&
        vuelveAps.observed.estado3 === 'pendiente' && vuelveAps.coherent,
        JSON.stringify({ vuelve, vuelveAps }));
    }

    check(`${pagePath} console.error=0 pageerror=0`, errs.length === 0 && perrs.length === 0, JSON.stringify([...errs, ...perrs].slice(0, 3)));
  } finally {
    await ctx.close();
  }
}

// --- EspA path regression for segumiento MDA still derives there ----------
{
  const { ctx, page, errs, perrs } = await open('seguimiento.html');
  try {
    await page.selectOption('#diagnosticoPrimario', 'espa');
    await page.waitForTimeout(300);
    const fresh = await page.evaluate(() => {
      const nat = document.getElementById('asdasNAT');
      return { asdasNAT: nat ? nat.value : null, haem: (document.getElementById('haqTotal')||{}).textContent };
    });
    const st = await page.evaluate(() => {
      const el = document.getElementById('mdaStatus1');
      return { disp: getComputedStyle(document.getElementById('mdaSection')).display, s1: el ? el.textContent.trim() : null };
    });
    log(`    seguimiento EspA: asdasNAT='${fresh.asdasNAT}' haqTotal='${fresh.haem}' -> ${JSON.stringify(st)}`);
    check('seguimiento EspA: MDA oculto (APs-only)', st.disp === 'none', JSON.stringify(st));
    check('seguimiento EspA console.error=0 pageerror=0', errs.length === 0 && perrs.length === 0, JSON.stringify([...errs, ...perrs].slice(0, 3)));
  } finally { await ctx.close(); }
}

// --- Primera visita: borrador/recarga conserva PASI/BSA y recalcula MDA ---
{
  const { ctx, page, errs, perrs } = await open('primera_visita.html');
  try {
    await page.selectOption('#diagnosticoPrimario', 'aps');
    await page.waitForTimeout(300);
    await fill(page, '#idPaciente', 'SYN-000-000');
    await openCollapsibles(page, '#mdaSection');
    await fill(page, '#pasiValue', '0');
    await fill(page, '#bsaValue', '3');
    await page.waitForTimeout(700);
    await page.reload({ waitUntil: 'load' });
    await page.getByRole('button', { name: 'Continuar visita', exact: true }).click({ timeout: 10000 });
    await page.waitForFunction(() => document.getElementById('pasiValue')?.value === '0' &&
      document.getElementById('bsaValue')?.value === '3', null, { timeout: 10000 });
    await page.waitForTimeout(400);
    const restored = await readMdaPublished(page);
    const visible = await page.evaluate(() => getComputedStyle(document.getElementById('psoriasisSection')).display);
    check('primera_visita recarga restaura PASI/BSA y recalcula psoriasis cumplido',
      visible !== 'none' && restored.observed.pasi === '0' && restored.observed.bsa === '3' &&
      restored.observed.estado3 === 'cumplido' && restored.observed.texto3 === '✓' &&
      restored.coherent, JSON.stringify(restored));
    check('primera_visita recarga console.error=0 pageerror=0', errs.length === 0 && perrs.length === 0,
      JSON.stringify([...errs, ...perrs].slice(0, 3)));
  } finally { await ctx.close(); }
}

const passed = results.filter(Boolean).length;
const failed = results.length - passed;
log(`\nRESULTADO: ${passed} OK / ${failed} FALLIDO`);
log(failed === 0 ? 'reuma_mda_browser_check PASS' : 'reuma_mda_browser_check FAILED');

await browser.close();
server.close();
fs.rmSync(tempDir, { recursive: true, force: true });
if (failed > 0) process.exit(1);
