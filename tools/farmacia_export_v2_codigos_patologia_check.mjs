#!/usr/bin/env node
// #1033 / #1043 tramo 2 (Sil 05-12): Export V2 lleva el código de programa SES en `pathology_code`
// y el CIE-10 en `pathology_cie10_code`, sacados de la tabla fija `FarmaciaCodigosPatologia`
// a través de la frontera (`FarmaciaExportBoundary.pathologyCodes`). Un código técnico explícito
// manda; sin programa SES o fuera de la tabla -> null (nunca se infiere).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
let fallos = 0;
function caso(nombre, fn) {
  try { fn(); console.log('PASS ' + nombre); } catch (e) { fallos++; console.log('FAIL ' + nombre + ' — ' + e.message.split('\n')[0]); }
}
function contexto(conTabla) {
  const win = { console };
  win.window = win;
  const ctx = vm.createContext(win);
  if (conTabla) vm.runInContext(read('scripts', 'farmacia_codigos_patologia.js'), ctx);
  vm.runInContext(read('modules', 'farmacia_export_boundary.js'), ctx);
  return win;
}

const win = contexto(true);
const b = win.FarmaciaExportBoundary;
const tabla = win.FarmaciaCodigosPatologia;
const plano = (x) => JSON.parse(JSON.stringify(x));

caso('la frontera expone pathologyCodes', () => assert.equal(typeof b.pathologyCodes, 'function'));
caso('patología con programa SES -> SES y CIE-10 de la tabla', () => {
  const t = tabla.buscar('Hidradenitis supurativa');
  assert.ok(t && t.ses && t.cie10, 'la tabla conoce la HS con SES y CIE-10');
  assert.deepEqual(plano(b.pathologyCodes('Hidradenitis supurativa', {})), { pathologyCode: t.ses, pathologyCie10Code: t.cie10 });
});
caso('sin programa SES (Sjögren) -> pathologyCode null, CIE-10 de la tabla', () => {
  const etiqueta = tabla.TABLA.find((f) => f.ses === '' && f.cie10).etiquetas[0];
  const t = tabla.buscar(etiqueta);
  assert.deepEqual(plano(b.pathologyCodes(etiqueta, {})), { pathologyCode: null, pathologyCie10Code: t.cie10 });
});
caso('patología fuera de la tabla -> los dos null', () => {
  assert.deepEqual(plano(b.pathologyCodes('Patología sintética inventada', {})), { pathologyCode: null, pathologyCie10Code: null });
});
caso('sin patología -> los dos null', () => {
  for (const v of [null, undefined, '', '   ']) assert.deepEqual(plano(b.pathologyCodes(v, {})), { pathologyCode: null, pathologyCie10Code: null });
});
caso('un código técnico explícito manda, campo a campo', () => {
  const t = tabla.buscar('Hidradenitis supurativa');
  assert.deepEqual(plano(b.pathologyCodes('Hidradenitis supurativa', { pathologyCode: 'TEC-SES' })), { pathologyCode: 'TEC-SES', pathologyCie10Code: t.cie10 });
  assert.deepEqual(plano(b.pathologyCodes('Hidradenitis supurativa', { pathologyCode: null, pathologyCie10Code: 'TEC-CIE' })), { pathologyCode: null, pathologyCie10Code: 'TEC-CIE' });
});
caso('sin la tabla cargada -> los dos null, sin error', () => {
  const sin = contexto(false).FarmaciaExportBoundary;
  assert.deepEqual(plano(sin.pathologyCodes('Hidradenitis supurativa', {})), { pathologyCode: null, pathologyCie10Code: null });
});

caso('esquemas de fila y evento: pathology_cie10_code (string o null) detrás de pathology_code', () => {
  for (const f of ['farmacia_export_row_v2.schema.json', 'farmacia_export_event_v2.schema.json']) {
    const s = read('schemas', f);
    assert.match(s, /"pathology_code":\{"\$ref":"#\/\$defs\/nstring"\},"pathology_cie10_code":\{"\$ref":"#\/\$defs\/nstring"\}/, f);
  }
  const orden = JSON.parse(read('schemas', 'farmacia_export_row_v2.schema.json'))['x-column-order'];
  assert.equal(orden[orden.indexOf('pathology_code') + 1], 'pathology_cie10_code', 'x-column-order');
});

// Las tres pantallas piden los códigos a la frontera con la patología visible.
const PANTALLAS = {
  'scripts/farmacia_primera_visita.js': /pathologyCodes\(/,
  'scripts/farmacia_validacion.js': /pathologyCodes\(/,
  'scripts/farmacia_seguimiento.js': /pathologyCodes\(/
};
for (const [f, re] of Object.entries(PANTALLAS)) {
  caso(`${f}: usa FarmaciaExportBoundary.pathologyCodes y pasa pathologyCie10Code`, () => {
    const s = read(f);
    assert.match(s, re);
    assert.match(s, /pathologyCie10Code:/);
    assert.doesNotMatch(s, /pathologyCode:\s*null,/, 'ya no deja pathologyCode fijo a null');
  });
}
caso('Seguimiento admite pathologyCie10Code en el contexto técnico', () => {
  assert.match(read('scripts', 'farmacia_seguimiento.js'), /FOLLOWUP_V2_TECHNICAL_CONTEXT_FIELDS = \[[^\]]*'pathologyCie10Code'/);
});

// La salida real del piloto en Seguimiento es la copia del libro (167): también lleva los dos códigos.
caso('Seguimiento: la copia del libro pone SES y CIE-10 junto a la patología visible', () => {
  const s = read('scripts', 'farmacia_seguimiento.js');
  const i = s.indexOf('function applyFollowupDeclaredDisplayLabels');
  assert.ok(i >= 0);
  const resto = s.slice(i);
  const cuerpo = resto.slice(0, resto.search(/\r?\n    \}\r?\n/));
  assert.ok(cuerpo.length > 0 && cuerpo.length < 2000, 'cuerpo de la función localizado');
  assert.match(cuerpo, /pathologyCodes\(/, 'usa la frontera');
  assert.match(cuerpo, /context\.pathology_code\s*=/);
  assert.match(cuerpo, /context\.pathology_cie10_code\s*=/);
});
caso('adaptador de la copia del libro: deja pasar pathology_cie10_code', () => {
  assert.match(read('scripts', 'farmacia_bridge_raw_ea_v21_followup_adapter.js'), /'pathology_code',\s*'pathology_cie10_code'/);
});
console.log(fallos ? `FALLOS: ${fallos}` : 'OK farmacia_export_v2_codigos_patologia_check');
process.exit(fallos ? 1 : 0);
