// Tramo 3 (seguridad Reuma): sin SheetJS por CDN; todo recurso externo restante lleva SRI. Solo lectura.
import fs from 'node:fs';
const root = new URL('../', import.meta.url);
const fails = [];
const REUMA = ['dashboard_paciente', 'dashboard_search', 'estadisticas', 'manage_professionals', 'primera_visita', 'reuma_index', 'seguimiento'];
for (const p of REUMA) {
  const h = fs.readFileSync(new URL(p + '.html', root), 'utf8');
  for (const tag of h.match(/<(script|link)\b[^>]*>/g) || []) {
    const url = (tag.match(/(?:src|href)="(https?:[^"]+)"/) || [])[1];
    if (!url) continue;
    if (/xlsx/.test(url)) fails.push(p + ': SheetJS por CDN (' + url + ')');
    else if (!/integrity="sha384-[A-Za-z0-9+/=]+"/.test(tag) || !/crossorigin="anonymous"/.test(tag)) fails.push(p + ': sin SRI/crossorigin (' + url + ')');
  }
  // #956 (25-11): la librería se pide al usarla, a través del cargador local.
  if (/xlsx/i.test(h) && !/src="modules\/cargadorExcel\.js/.test(h)) fails.push(p + ': no carga el cargador local de Excel');
}
if (!/'vendor\/sheetjs\/xlsx\.full\.min\.js\?v=0\.20\.3'/.test(fs.readFileSync(new URL('modules/cargadorExcel.js', root), 'utf8'))) fails.push('el cargador de Excel no pide vendor/sheetjs local');
const v = fs.readFileSync(new URL('vendor/sheetjs/xlsx.full.min.js', root), 'utf8');
if (!/version="0\.20\.3"/.test(v)) fails.push('vendor/sheetjs no es 0.20.3');
if (fails.length) { console.error('FALLA:\n- ' + fails.join('\n- ')); process.exit(1); }
console.log('reuma_cdn_sri_check OK');

// PREP-04A. Ida y vuelta en memoria con las opciones del lector compatible.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const X = require('../vendor/sheetjs/xlsx.full.min.js');
const R = require('../modules/reumaR17.js');
assert.equal(X.version, '0.20.3');
for (const date1904 of [false, true]) {
    const libro = R.crearLibro(X);
    libro.Workbook = { WBProps: { date1904 } };
    const fechas = ['2026-01-15', '2026-07-15'];
    for (const hoja of R.hojas) {
        const filas = fechas.map((fecha, i) => R.cabeceras[hoja].map(campo => ({
            ID_Paciente: '000' + i,
            Fecha_Visita: Date.parse(fecha) / 86400000 + (date1904 ? 24107 : 25569),
            PCR: i === 0 ? 0 : undefined
        })[campo]));
        X.utils.sheet_add_aoa(libro.Sheets[hoja], filas, {origin:'A2'});
    }
    const bytes = X.write(libro, { type:'buffer', bookType:'xlsx' });
    const abrir = dense => X.read(bytes, { dense, cellText:false, cellHTML:false, cellFormula:true });
    const base = R.inspeccionar(X, abrir(false), {disperso:true});
    assert.ifError(base.error);
    for (const hoja of R.hojas) {
        const filas = base.filas[hoja];
        assert.deepEqual(filas.map(f => f.Fecha_Visita), fechas);
        assert.deepEqual(filas.map(f => f.ID_Paciente), ['0000','0001']);
        assert.deepEqual(filas.map(f => f.PCR), [0,undefined]);
    }
    const moderno = abrir(true);
    assert.ok(Array.isArray(moderno.Sheets.AR['!data']));
    assert.deepEqual(R.inspeccionar(X, moderno, {disperso:true}), base);
    const previo = abrir(true);
    for (const hoja of R.hojas) {
        const ws = previo.Sheets[hoja];
        previo.Sheets[hoja] = Object.assign(ws['!data'], {'!ref':ws['!ref']});
    }
    assert.deepEqual(R.inspeccionar(X, previo, {disperso:true}), base);
    const mal = abrir(true);
    mal.Sheets.AR['!data'][0][0].v = 'Cabecera inválida';
    assert.match(R.inspeccionar(X, mal).error, /A1/);
    const formula = abrir(true);
    formula.Sheets.AR['!data'][1][0].f = '1+1';
    assert.match(R.inspeccionar(X, formula).error, /Fórmula/);
}
console.log('PASS SheetJS R17 · 5 hojas, 1900/1904, dos estaciones, CIP, cero/vacío, densa nueva y anterior, dispersa y rechazos');
