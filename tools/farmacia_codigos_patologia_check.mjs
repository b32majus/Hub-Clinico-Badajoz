#!/usr/bin/env node
// tools/farmacia_codigos_patologia_check.mjs
// Issue #1079 — Farmacia: código de programa SES y CIE-10 de la patología.
// Decisión de Sil (05-12): un CIE-10 fijo por diagnóstico (CIE-10-ES 6.ª ed.), tabla única;
// EspAax se parte en EspA radiográfica / no radiográfica; se añaden Osteoporosis y
// Eczema crónico de manos; los programas SES inexistentes salen vacíos.
// Excel: dos columnas nuevas DETRÁS de solicitud_id (no se mueve ninguna existente).

import { loadVisitDependencies } from './lib/farmacia_visita_vm.mjs';
import historico from './lib/fh_historico.cjs';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

let passed = 0, failed = 0;
function ok(m) { console.log('  ✓ ' + m); passed++; }
function fail(m) { console.log('  ✗ ' + m); failed++; }
function assert(c, m) { if (c) ok(m); else fail(m); }
function eq(a, b, m) { assert(a === b, m + (a === b ? '' : ' (recibido ' + JSON.stringify(a) + ', esperado ' + JSON.stringify(b) + ')')); }
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

console.log('=== #1079 códigos SES y CIE-10 de la patología (Farmacia) ===');

// 1. Tabla única
const tablaRel = 'scripts/farmacia_codigos_patologia.js';
const tablaExiste = fs.existsSync(path.join(ROOT, tablaRel));
assert(tablaExiste, '1.0 existe ' + tablaRel);
const sandbox = { console };
sandbox.window = sandbox;
vm.createContext(sandbox);
let T = null;
if (tablaExiste) {
  const src = read(tablaRel);
  assert(src.indexOf('inner' + 'HTML') === -1, '1.0b la tabla no usa innerHTML');
  vm.runInContext(src, sandbox);
  T = sandbox.FarmaciaCodigosPatologia;
}
assert(T && typeof T.buscar === 'function' && typeof T.textoCodigos === 'function',
  '1.1 window.FarmaciaCodigosPatologia expone buscar() y textoCodigos()');

const ESPERADO = [
  // [etiquetas que deben resolverse, ses, cie10, texto oficial]
  [['AR', 'Artritis Reumatoide (AR)', 'artritis reumatoide'], 'SES_AR', 'M06.9', 'Artritis reumatoide no especificada'],
  [['APs', 'Artritis Psoriásica (APs)'], 'SES_ARPS', 'L40.50', 'Artropatía psoriásica, no especificada'],
  [['EspA radiográfica'], 'SES_ESAN', 'M45.9', 'Espondilitis anquilosante de localizaciones no especificadas de la columna vertebral'],
  [['EspA no radiográfica'], 'SES_EANR', 'M46.80', 'Otras espondilopatías inflamatorias especificadas, localización no especificada'],
  [['LES'], 'SES_LES', 'M32.9', 'Lupus eritematoso sistémico no especificado'],
  [['Síndrome de Sjögren'], '', 'M35.00', 'Síndrome seco no especificado'],
  [['Osteoporosis'], '', 'M81.0', 'Osteoporosis relacionada con la edad, sin fractura patológica actual'],
  [['Crohn', 'Enfermedad de Crohn'], 'SES_CROH', 'K50.90', 'Enfermedad de Crohn, no especificada, sin complicaciones'],
  [['Colitis ulcerosa'], 'SES_CU', 'K51.90', 'Colitis ulcerosa, no especificada, sin complicaciones'],
  [['Hidradenitis supurativa', 'HIDRADENITIS SUPURATIVA'], 'SES_HS', 'L73.2', 'Hidradenitis supurativa'],
  [['Psoriasis'], 'SES_PSOR', 'L40.0', 'Psoriasis vulgar'],
  [['Dermatitis atópica'], 'SES_DA', 'L20.9', 'Dermatitis atópica, no especificada'],
  [['Vitíligo'], 'SES_VITI', 'L80', 'Vitíligo'],
  [['Alopecia areata'], 'SES_AA', 'L63.9', 'Alopecia areata, no especificada'],
  [['Eczema crónico de manos'], '', 'L30.9', 'Dermatitis, no especificada'],
];
if (T) {
  for (const [etqs, ses, cie, texto] of ESPERADO) {
    for (const e of etqs) {
      const r = T.buscar(e);
      assert(r && r.ses === ses && r.cie10 === cie && r.cie10Texto === texto,
        '1.2 buscar(' + JSON.stringify(e) + ') → ' + (ses || 'sin SES') + ' / ' + cie + (r ? '' : ' (null)'));
    }
  }
  // Ambiguas o sin código: nunca se inventa
  for (const e of ['EspAax', 'Espondiloartritis (EspA)', 'Otra', 'Otro', '', null, undefined, 'Urticaria crónica espontánea', 'Indicación oncológica']) {
    eq(T.buscar(e), null, '1.3 buscar(' + JSON.stringify(e) + ') → null (no se infiere código)');
  }
  eq(T.textoCodigos('AR'), 'Programa SES: SES_AR · CIE-10: M06.9 (Artritis reumatoide no especificada)', '1.4 textoCodigos con SES');
  eq(T.textoCodigos('Osteoporosis'), 'Programa SES: sin código · CIE-10: M81.0 (Osteoporosis relacionada con la edad, sin fractura patológica actual)', '1.5 textoCodigos sin SES');
  eq(T.textoCodigos('EspAax'), '', '1.6 textoCodigos de patología sin tabla → cadena vacía');
}

// 2. Listas de patologías (las cuatro copias)
function bloque(src, inicio, fin) {
  const i = src.indexOf(inicio);
  if (i === -1) return '';
  const j = src.indexOf(fin, i);
  return src.slice(i, j === -1 ? i + 3000 : j);
}
const sharedChoices = loadVisitDependencies({window: {FarmaciaDemo: {}}, document: {addEventListener() {}}});
const listas = [
  ['scripts/farmacia_validacion.js', 'SERVICIO_PATOLOGIAS', '};'],
  ['scripts/farmacia_common.js', 'patologiaPorServicio', '};'],
  ['scripts/farmacia_primera_visita.js', 'function initServicioPatologiaSync', '};'],
  ['scripts/farmacia_seguimiento.js', 'function initSegServicioPatologiaSync', '};'],
];
const NO_CLINICAS = /^(Otra|Otro|Especificar en observaciones|Indicación oncológica( demo)?|Urticaria crónica espontánea)$/;
for (const [rel, ini, fin] of listas) {
  let b = bloque(read(rel), ini, fin);
  if (ini.startsWith('function init')) {
    assert(b.includes('F.indicacionesVisita[servicioValue]'), '2.0 ' + rel + ': usa las indicaciones compartidas');
    b = Object.values(sharedChoices).flat().map(label => "'" + label + "'").join(', ');
  }
  assert(b.length > 0, '2.0 ' + rel + ': lista localizada');
  assert(b.indexOf("'EspAax'") === -1 && b.indexOf("'Espondiloartritis (EspA)'") === -1, '2.1 ' + rel + ': ya no ofrece la EspA sin partir');
  for (const nueva of ['EspA radiográfica', 'EspA no radiográfica', 'Osteoporosis', 'Eczema crónico de manos']) {
    assert(b.indexOf("'" + nueva + "'") !== -1, '2.2 ' + rel + ': ofrece «' + nueva + '»');
  }
  if (T) {
    const etqs = (b.match(/'([^']+)'/g) || []).map(s => s.slice(1, -1))
      .filter(s => !/^[a-z]+$/.test(s) && !/^(Dermatología|Reumatología|Digestivo|Alergología|Farmacia Hospitalaria|Oncología|Otro|Medicina Interna)$/.test(s) || s === 'Otro');
    const sinCodigo = etqs.filter(s => !NO_CLINICAS.test(s) && !T.buscar(s));
    eq(sinCodigo.join(', '), '', '2.3 ' + rel + ': toda patología clínica de la lista tiene código en la tabla');
  }
}

// 3. Excel: dos columnas detrás de solicitud_id
const expSrc = read('scripts/farmacia_excel_row_export.js');
vm.runInContext(expSrc, sandbox);
const X = sandbox.FarmaciaExcelRowExport;
const cols = X && X.WO8_COLUMNS;
assert(Array.isArray(cols) || (cols && cols.length), '3.0 WO8_COLUMNS accesible');
if (cols) {
  eq(cols.length, 64, '3.1 WO8_COLUMNS tiene 64 columnas');
  eq(cols[61], 'solicitud_id', '3.2 solicitud_id sigue en su sitio (posición 62)');
  eq(cols[62], 'codigo_programa_ses', '3.3 columna 63 = codigo_programa_ses');
  eq(cols[63], 'codigo_cie10', '3.4 columna 64 = codigo_cie10');
}
if (X && typeof X.buildExcelRowObject === 'function') {
  const r1 = X.buildExcelRowObject({ servicio: 'Reumatología', patologia: 'Artritis Reumatoide (AR)', tipoActo: 'primera_visita' });
  eq(r1.codigo_programa_ses, 'SES_AR', '3.5 fila AR → codigo_programa_ses');
  eq(r1.codigo_cie10, 'M06.9', '3.6 fila AR → codigo_cie10');
  const r2 = X.buildExcelRowObject({ servicio: 'Reumatología', patologia: 'Osteoporosis', tipoActo: 'primera_visita' });
  eq(r2.codigo_programa_ses, '', '3.7 fila Osteoporosis → SES vacío');
  eq(r2.codigo_cie10, 'M81.0', '3.8 fila Osteoporosis → M81.0');
  const r3 = X.buildExcelRowObject({ servicio: 'Reumatología', patologia: 'EspAax', tipoActo: 'primera_visita' });
  eq(r3.codigo_cie10 + '|' + r3.codigo_programa_ses, '|', '3.9 patología ambigua → los dos códigos vacíos');
  if (typeof X.buildExcelRowArray === 'function') {
    const arr = X.buildExcelRowArray(r1);
    eq(arr.length, 64, '3.10 la fila en array tiene 64 celdas');
    eq(arr[63], 'M06.9', '3.11 la celda 64 lleva el CIE-10');
  }
}

// 4. Plantillas Excel: cabeceras de las hojas de servicio
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
for (const rel of ['farmacia_excel_operativo_FH_WO8_v1.xlsx', 'farmacia_excel_operativo_FH_WO8_v1_sintetico.xlsx']) {
  const wb = XLSX.read(fs.readFileSync(historico(path.basename(rel))), { type: 'buffer' });
  let hojas = 0, malas = [];
  for (const n of wb.SheetNames) {
    const filas = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' });
    const fila = filas.find(f => f.indexOf('solicitud_id') !== -1);
    if (!fila) continue;
    hojas++;
    const h = fila.map(String).filter(s => s !== '');
    if (!(h.length === 64 && h[61] === 'solicitud_id' && h[62] === 'codigo_programa_ses' && h[63] === 'codigo_cie10')) malas.push(n + '(' + h.length + ')');
  }
  assert(hojas > 0, '4.0 ' + rel + ': hay hojas de servicio');
  eq(malas.join(', '), '', '4.1 ' + rel + ': todas las hojas de servicio acaban en solicitud_id, codigo_programa_ses, codigo_cie10');
}

// 5. Páginas: la tabla se carga antes del exportador, y hay hueco en pantalla
for (const [pag, campo] of [['farmacia_validacion.html', 'fhCodigosPatologia'], ['farmacia_primera_visita.html', 'fhPvCodigosPatologia'], ['farmacia_seguimiento.html', 'fhSegCodigosPatologia']]) {
  const h = read(pag);
  const iT = h.search(/<script type="module" src="scripts\/farmacia_codigos_patologia\.js\?v=[^"]+"><\/script>/);
  const iX = h.indexOf('scripts/farmacia_excel_row_export.js');
  assert(iT !== -1 && iT < iX, '5.1 ' + pag + ': carga farmacia_codigos_patologia.js (type=module, ?v=) antes del exportador');
  assert(new RegExp('<p class="nx-campo__ayuda" id="' + campo + '"').test(h), '5.2 ' + pag + ': p.nx-campo__ayuda#' + campo + ' para los códigos');
}

// 6. Texto exportado: cada pantalla añade la línea de códigos
for (const rel of ['scripts/farmacia_validacion.js', 'scripts/farmacia_primera_visita.js', 'scripts/farmacia_seguimiento.js']) {
  const s = read(rel);
  assert(/FarmaciaCodigosPatologia\.textoCodigos\(/.test(s), '6.1 ' + rel + ': usa textoCodigos para pantalla y texto');
}

console.log(`\n Total: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
