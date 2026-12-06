#!/usr/bin/env node
// #1119 (Sil 06-12: «si está, que se guarde»): Export V2 de Farmacia con el nombre del paciente en
// una columna nueva AL FINAL (`patient_name`, 154; libro Bridge EA 168 con `patient_name` en la 154 y
// las 14 EA detrás). Solo se guarda un nombre que llegó de verdad (`nombreReal`), nunca el relleno
// «Paciente importado <CIP>»; sin nombre -> null. El libro devuelve el nombre al paciente.
// Libros anteriores (153 / 167 columnas, sin `patient_name`) se siguen leyendo con nombre vacío.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
let fallos = 0;
function caso(nombre, fn) {
  try { fn(); console.log('PASS ' + nombre); } catch (e) { fallos++; console.log('FAIL ' + nombre + ' — ' + String(e && e.message || e).split('\n')[0]); }
}
function cuerpoDe(fuente, firma) {
  const i = fuente.indexOf(firma);
  assert.ok(i >= 0, 'no encuentro ' + firma);
  const resto = fuente.slice(i);
  return resto.slice(0, resto.search(/\r?\n    \}\r?\n/));
}

// --- Núcleo V2 ---
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
global.XLSX = XLSX;
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
require(path.join(ROOT, 'scripts/farmacia_bridge_v2_reader.js'));
const core = global.FarmaciaExportV2Core;
const reader = global.FarmaciaBridgeV2Reader;

caso('núcleo: 154 columnas y la última es patient_name', () => {
  assert.equal(core.ROW_COLUMNS.length, 154);
  assert.equal(core.ROW_COLUMNS[153], 'patient_name');
});
caso('núcleo: patient_name es texto opcional', () => {
  const def = core.FIELD_DEFINITIONS.find((d) => d.name === 'patient_name');
  assert.ok(def, 'definición');
  assert.equal(def.type, 'string');
  assert.equal(def.nullable, true);
});
caso('esquemas de fila y evento: patient_name (string o null) y última en x-column-order', () => {
  for (const f of ['farmacia_export_row_v2.schema.json', 'farmacia_export_event_v2.schema.json']) {
    assert.match(read('schemas', f), /"patient_name":\{"\$ref":"#\/\$defs\/nstring"\}/, f);
  }
  const orden = JSON.parse(read('schemas', 'farmacia_export_row_v2.schema.json'))['x-column-order'];
  assert.equal(orden.length, 154);
  assert.equal(orden[153], 'patient_name');
});
caso('libro Bridge EA: 168 columnas, patient_name en la 154 y las EA detrás', () => {
  const orden = JSON.parse(read('schemas', 'farmacia_bridge_raw_ea_v21.schema.json'))['x-column-order'];
  assert.equal(orden.length, 168);
  assert.equal(orden[153], 'patient_name');
  assert.deepEqual(orden.slice(0, 154), core.ROW_COLUMNS.slice());
  const s = read('scripts', 'farmacia_bridge_raw_ea_v21_core.js');
  assert.match(s, /ROW_COLUMNS\.length!==154/);
  assert.doesNotMatch(s, /\b167\b/, 'no queda 167 fijo en el núcleo EA');
});

// --- Frontera: qué nombre se guarda ---
function frontera() {
  const win = { console };
  win.window = win;
  vm.runInContext(read('modules', 'farmacia_export_boundary.js'), vm.createContext(win));
  return win.FarmaciaExportBoundary;
}
const b = frontera();
caso('frontera: expone patientName', () => assert.equal(typeof b.patientName, 'function'));
caso('frontera: nombre real del mismo CIP -> se guarda (recortado; CIP sin distinguir mayúsculas)', () => {
  assert.equal(b.patientName({ cip: 'CIP-SYN-1', nombre: 'X', nombreReal: '  Ana Sintética  ' }, 'CIP-SYN-1'), 'Ana Sintética');
  assert.equal(b.patientName({ cip: 'cip-syn-1', nombreReal: 'Ana Sintética' }, ' CIP-SYN-1 '), 'Ana Sintética');
});
caso('frontera: relleno o sin nombre real -> null (nunca se usa `nombre`)', () => {
  assert.equal(b.patientName({ cip: 'CIP-SYN-1', nombre: 'Paciente importado CIP-SYN-1', nombreReal: '' }, 'CIP-SYN-1'), null);
  assert.equal(b.patientName({ cip: 'CIP-SYN-1', nombre: 'Paciente importado CIP-SYN-1' }, 'CIP-SYN-1'), null);
  assert.equal(b.patientName({ cip: 'CIP-SYN-1', nombreReal: '   ' }, 'CIP-SYN-1'), null);
});
caso('frontera: otro CIP, sin paciente o sin CIP -> null (no se mezclan pacientes)', () => {
  assert.equal(b.patientName({ cip: 'CIP-SYN-2', nombreReal: 'Ana Sintética' }, 'CIP-SYN-1'), null);
  for (const p of [null, undefined, 'texto', []]) assert.equal(b.patientName(p, 'CIP-SYN-1'), null);
  assert.equal(b.patientName({ cip: 'CIP-SYN-1', nombreReal: 'Ana Sintética' }, ''), null);
  assert.equal(b.patientName({ cip: 'CIP-SYN-1', nombreReal: 'Ana Sintética' }, null), null);
});

// --- De dónde sale nombreReal ---
caso('importación: el candidato lleva nombreReal con el valor importado o vacío (el relleno sigue solo en `nombre`)', () => {
  const cuerpo = cuerpoDe(read('scripts', 'farmacia_common.js'), 'function buildImportedPatientCandidate');
  assert.match(cuerpo, /nombreReal:/);
  assert.match(cuerpo, /'Paciente importado ' \+ cip/, 'el relleno visible se mantiene');
});
caso('pacientes de demostración: nombreReal = su nombre sintético', () => {
  const cuerpo = cuerpoDe(read('scripts', 'farmacia_common.js'), 'function getAvailablePatients');
  assert.match(cuerpo, /nombreReal/);
});

// --- Escritores ---
for (const f of ['farmacia_export_v2_first_visit_adapter.js', 'farmacia_export_v2_followup_active_lines_adapter.js', 'farmacia_export_v2_validation_adapter.js']) {
  caso(`${f}: admite patientName en el contexto y lo lleva a patient_name`, () => {
    const s = read('scripts', f);
    assert.match(s, /'patientName'/);
    assert.match(s, /patientName:\s*'patient_name'/);
  });
}
for (const f of ['farmacia_primera_visita.js', 'farmacia_validacion.js', 'farmacia_seguimiento.js']) {
  caso(`${f}: pide el nombre a la frontera con el CIP exportado y pasa patientName`, () => {
    const s = read('scripts', f);
    assert.match(s, /\.patientName\(/);
    assert.match(s, /patientName:/);
  });
}
caso('Seguimiento admite patientName en el contexto técnico', () => {
  assert.match(read('scripts', 'farmacia_seguimiento.js'), /FOLLOWUP_V2_TECHNICAL_CONTEXT_FIELDS = \[[^\]]*'patientName'/);
});
caso('Seguimiento: la copia del libro pone patient_name', () => {
  const cuerpo = cuerpoDe(read('scripts', 'farmacia_seguimiento.js'), 'function applyFollowupDeclaredDisplayLabels');
  assert.ok(cuerpo.length < 3000, 'cuerpo de la función localizado');
  assert.match(cuerpo, /context\.patient_name\s*=/);
});
caso('adaptador de la copia del libro: deja pasar patient_name', () => {
  assert.match(read('scripts', 'farmacia_bridge_raw_ea_v21_followup_adapter.js'), /'patient_name'/);
});

// --- Lector: el libro devuelve el nombre; libros anteriores siguen abriendo ---
function fixture(name) { return JSON.parse(read('data/demo/farmacia/export_v2', name)); }
function filasValidacion(nombre) {
  const fx = fixture('validation_event_v2.json');
  fx.event.identifier_system = 'urn:promueve:demo';
  fx.event.identifier_value = 'DEMO-001';
  if (nombre !== undefined) fx.event.patient_name = nombre;
  return core.projectEventRows(fx.event, fx.rowPayloads);
}
function libro(filas, opciones = {}) {
  const header = opciones.header || core.ROW_COLUMNS.slice();
  const celdas = (row) => core.serializeRowToTsv(row).split('\t').slice(0, header.length);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([header].concat(filas.map(celdas))), '01_DERMA');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([header]), '03_DIGESTIVO');
  return wb;
}
const leer = (wb) => reader.readWorkbook(wb, { core, xlsx: XLSX, fileName: 'sintetico.xlsx', importedAt: '2026-12-06T10:00:00Z' });

caso('lector: un libro de 154 devuelve patient_name (dato del evento, sale en sus filas)', () => {
  const model = leer(libro(filasValidacion('Ana Sintética')));
  assert.equal(model.events[0].rows[0].canonical_row.patient_name, 'Ana Sintética');
});
caso('lector: un libro anterior de 153 (sin patient_name) se lee con el nombre vacío', () => {
  const anterior = core.ROW_COLUMNS.filter((n) => n !== 'patient_name');
  const model = leer(libro(filasValidacion(), { header: anterior }));
  assert.equal(model.events.length, 1);
  assert.equal(model.events[0].rows[0].canonical_row.patient_name, null);
  assert.equal(model.events[0].rows[0].canonical_row.identifier_value, 'DEMO-001');
});
caso('lector: un libro aún más antiguo (152) sigue rechazado con «versión anterior»', () => {
  const masAntiguo = core.ROW_COLUMNS.filter((n) => n !== 'patient_name' && n !== 'pathology_cie10_code');
  assert.throws(() => leer(libro([], { header: masAntiguo })), (e) => /versión anterior/.test(e.message));
});
caso('lector: acepta el libro EA anterior de 167 (prefijo de 153 + EA) además del de 168', () => {
  const s = read('scripts', 'farmacia_bridge_v2_reader.js');
  assert.doesNotMatch(s, /MIXED_HEADER_COLUMN_COUNT = 167;/);
  assert.match(s, /patient_name/);
});

// --- El nombre vuelve al paciente ---
caso('paciente reconstruido desde el libro: nombre y nombreReal del último patient_name no vacío', () => {
  const s = read('scripts', 'farmacia_patient_flow_runtime.js');
  assert.doesNotMatch(s, /\n\s*nombre: '',\r?\n\s*cip: identifier\.identifier_value/, 'ya no deja el nombre fijo vacío');
  assert.match(s, /patient_name/);
  assert.match(s, /nombreReal/);
});
caso('panel longitudinal y Estadísticas: nombre_demo sale de patient_name', () => {
  const s = read('scripts', 'farmacia_longitudinal_raw_adapter.js');
  assert.doesNotMatch(s, /nombre_demo: '',/);
  assert.match(s, /patient_name/);
});

console.log(fallos ? `FALLOS: ${fallos}` : 'OK farmacia_export_v2_nombre_paciente_check');
process.exit(fallos ? 1 : 0);
