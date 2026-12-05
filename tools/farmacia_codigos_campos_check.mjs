#!/usr/bin/env node
// tools/farmacia_codigos_campos_check.mjs
// Issue #1100 — CIE-10 y programa SES como campos de solo lectura junto a la patología
// (Validación, Primera visita, Seguimiento) y CIE-10 en la cabecera del panel del paciente.
// Maqueta aprobada por Sil (05-12): ver comentario de #1100. Estático: tabla en vm + marcado + código fuente.

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
function assert(c, m) { if (c) { console.log('  ✓ ' + m); passed++; } else { console.log('  ✗ ' + m); failed++; } }
function eq(a, b, m) { assert(a === b, m + (a === b ? '' : ' (recibido ' + JSON.stringify(a) + ', esperado ' + JSON.stringify(b) + ')')); }
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const win = {};
vm.runInNewContext(read('scripts/farmacia_codigos_patologia.js'), { window: win });
const T = win.FarmaciaCodigosPatologia;
assert(T && typeof T.camposCodigos === 'function', '1.0 FarmaciaCodigosPatologia.camposCodigos existe');

if (T && typeof T.camposCodigos === 'function') {
  const AVISO = 'Código pendiente de confirmar por la unidad de codificación.';
  // Con código y programa SES, confirmado
  let c = T.camposCodigos('AR');
  eq(c.cie10, 'M06.9', '1.1 AR: CIE-10 solo el código');
  eq(c.ses, 'SES_AR', '1.2 AR: programa SES');
  eq(c.ayuda, 'Artritis reumatoide no especificada. Se asigna con la patología.', '1.3 AR: ayuda con descripción');
  // Pendientes de la unidad de codificación: aviso en la ayuda
  for (const [etq, cie] of [['Psoriasis', 'L40.0'], ['EspA no radiográfica', 'M46.80'], ['Osteoporosis', 'M81.0'],
                            ['Eczema crónico de manos', 'L30.9'], ['EspA radiográfica', 'M45.9'], ['espa', 'M45.9']]) {
    c = T.camposCodigos(etq);
    eq(c.cie10, cie, '1.4 ' + etq + ': código ' + cie);
    assert(c.ayuda.endsWith('. ' + AVISO), '1.5 ' + etq + ': ayuda avisa de código pendiente');
    assert(!c.ayuda.includes('Se asigna con la patología'), '1.6 ' + etq + ': no dice «se asigna» a la vez');
  }
  // Confirmados: sin aviso
  for (const etq of ['Crohn', 'LES', 'Hidradenitis supurativa', 'Vitíligo']) {
    assert(!T.camposCodigos(etq).ayuda.includes('pendiente'), '1.7 ' + etq + ': sin aviso de pendiente');
  }
  // Sin programa SES → «no consta», nunca vacío
  eq(T.camposCodigos('Osteoporosis').ses, 'no consta', '1.8 Osteoporosis: SES «no consta»');
  eq(T.camposCodigos('Eczema crónico de manos').ses, 'no consta', '1.9 Eczema: SES «no consta»');
  // Fuera de la tabla: «no consta» en ambos, sin ayuda
  c = T.camposCodigos('Otra');
  eq(c.cie10, 'no consta', '1.10 «Otra»: CIE-10 «no consta»');
  eq(c.ses, 'no consta', '1.11 «Otra»: SES «no consta»');
  eq(c.ayuda, '', '1.12 «Otra»: sin ayuda');
  // Sin patología elegida: vacío (el placeholder lo pone el marcado)
  for (const v of ['', null, undefined]) {
    c = T.camposCodigos(v);
    assert(c.cie10 === '' && c.ses === '' && c.ayuda === '', '1.13 sin patología (' + JSON.stringify(v) + ') → todo vacío');
  }
  // textoCodigos (informes) no cambia
  eq(T.textoCodigos('AR'), 'Programa SES: SES_AR · CIE-10: M06.9 (Artritis reumatoide no especificada)', '1.14 textoCodigos intacto');
}

// 2. Marcado: dos campos readonly por pantalla, ayuda <p> conservada
const PAGINAS = [
  ['farmacia_validacion.html', 'fhCie10Manual', 'fhSesManual', 'fhCodigosPatologia'],
  ['farmacia_primera_visita.html', 'fhPvCie10', 'fhPvSes', 'fhPvCodigosPatologia'],
  ['farmacia_seguimiento.html', 'fhSegCie10', 'fhSegSes', 'fhSegCodigosPatologia'],
];
for (const [pagina, idCie, idSes, idAyuda] of PAGINAS) {
  const html = read(pagina);
  for (const [id, etq] of [[idCie, 'CIE-10'], [idSes, 'Programa SES']]) {
    const input = (html.match(new RegExp('<input[^>]*\\bid="' + id + '"[^>]*>')) || [''])[0];
    assert(input !== '', '2.1 ' + pagina + ': input #' + id);
    assert(/\breadonly\b/.test(input) && input.includes('nx-campo__control'), '2.2 ' + pagina + ': #' + id + ' readonly y nx-campo__control');
    assert(input.includes('placeholder="Se rellena con la patología"'), '2.3 ' + pagina + ': #' + id + ' con placeholder');
    assert(new RegExp('<label[^>]*nx-campo__etiqueta[^>]*for="' + id + '"[^>]*>\\s*' + etq + '\\s*</label>').test(html), '2.4 ' + pagina + ': etiqueta «' + etq + '»');
  }
  assert(new RegExp('<p[^>]*nx-campo__ayuda[^>]*id="' + idAyuda + '"').test(html), '2.5 ' + pagina + ': ayuda <p> #' + idAyuda);
}

// 3. Código: cada pintor rellena los campos desde camposCodigos
for (const [fichero, fn, idCie, idSes, idAyuda] of [
  ['scripts/farmacia_validacion.js', 'paintCodigosPatologia', 'fhCie10Manual', 'fhSesManual', 'fhCodigosPatologia'],
  ['scripts/farmacia_primera_visita.js', 'paintPvCodigosPatologia', 'fhPvCie10', 'fhPvSes', 'fhPvCodigosPatologia'],
  ['scripts/farmacia_seguimiento.js', 'paintSegCodigosPatologia', 'fhSegCie10', 'fhSegSes', 'fhSegCodigosPatologia'],
]) {
  const src = read(fichero);
  const i = src.indexOf('function ' + fn);
  const cuerpo = i === -1 ? '' : src.slice(i, i + 1200);
  assert(cuerpo.includes('camposCodigos'), '3.1 ' + fichero + ': ' + fn + ' usa camposCodigos');
  for (const id of [idCie, idSes, idAyuda]) assert(cuerpo.includes(id), '3.2 ' + fichero + ': ' + fn + ' escribe #' + id);
  assert(!cuerpo.includes('innerHTML'), '3.3 ' + fichero + ': sin innerHTML');
}
// Validación: el pintor usa la patología seleccionada (manual o de solicitud)
{
  const v = read('scripts/farmacia_validacion.js');
  const i = v.indexOf('function paintCodigosPatologia');
  const cuerpo = v.slice(i, i + 900);
  assert(!cuerpo.includes('currentManualPatologia()'), '3.5 Validación: el pintor no depende solo de la patología manual (usa selectedPatologia())');
}

// 4. Panel del paciente: CIE-10 en la cabecera, leído de la tabla; el script de la tabla se carga
{
  const html = read('farmacia_dashboard_paciente.html');
  assert(/<span[^>]*id="patientCie10"/.test(html), '4.1 cabecera con #patientCie10');
  assert(/farmacia_codigos_patologia\.js/.test(html), '4.2 el panel carga farmacia_codigos_patologia.js');
  const js = read('scripts/farmacia_dashboard_paciente.js');
  const idx = js.lastIndexOf("setText('patientDiagnosis'");
  const trozo = idx === -1 ? '' : js.slice(idx, idx + 900);
  assert(trozo.includes('patientCie10') && trozo.includes('camposCodigos'), '4.3 scripts/farmacia_dashboard_paciente.js rellena #patientCie10 con camposCodigos');
  assert(trozo.includes('hidden'), '4.4 sin código no se muestra nada (hidden)');
}


// 5. Validación con origen «solicitud» (Derma, Digestivo, Reuma): mismos campos en su tarjeta
{
  const html = read('farmacia_validacion.html');
  const v = read('scripts/farmacia_validacion.js');
  const bloque = (id) => { const i = html.indexOf('id="' + id + '"'); const j = html.indexOf('<section', i + 10); return i === -1 ? '' : html.slice(i, j === -1 ? undefined : j); };
  for (const [tarjeta, idCie, idSes, idAyuda] of [['formDerma', 'fhDermaCie10', 'fhDermaSes', 'fhDermaCodigosAyuda'], ['formDigestivo', 'fhDigCie10', 'fhDigSes', 'fhDigCodigosAyuda']]) {
    const b = bloque(tarjeta);
    for (const id of [idCie, idSes]) {
      const input = (b.match(new RegExp('<input[^>]*\\bid="' + id + '"[^>]*>')) || [''])[0];
      assert(/\breadonly\b/.test(input) && input.includes('nx-campo__control') && input.includes('placeholder="Se rellena con la patología"'), '5.1 ' + tarjeta + ': input #' + id + ' readonly');
    }
    assert(b.includes('id="' + idAyuda + '"') && b.includes('nx-campo__ayuda'), '5.2 ' + tarjeta + ': ayuda #' + idAyuda);
  }
  const r = bloque('formReuma');
  assert(/id="fhReumaCie10"/.test(r) && /id="fhReumaSes"/.test(r) && /id="fhReumaCodigosAyuda"/.test(r), '5.3 formReuma: #fhReumaCie10, #fhReumaSes y #fhReumaCodigosAyuda');
  const i = v.indexOf('function paintCodigosPatologia');
  const cuerpo = v.slice(i, i + 3000);
  for (const id of ['fhDermaCie10', 'fhDermaSes', 'fhDermaCodigosAyuda', 'fhDigCie10', 'fhDigSes', 'fhDigCodigosAyuda', 'fhReumaCie10', 'fhReumaSes', 'fhReumaCodigosAyuda', 'fhDermaPatologia', 'fhDigPatologia']) {
    assert(cuerpo.includes(id), '5.4 paintCodigosPatologia usa #' + id);
  }
  assert(/fhDermaPatologia[\s\S]{0,400}paintCodigosPatologia|paintCodigosPatologia[\s\S]{0,400}fhDermaPatologia/.test(v.replace(cuerpo, '')), '5.5 cambiar la patología de Derma repinta los códigos');
  assert(/fhDigPatologia[\s\S]{0,400}paintCodigosPatologia|paintCodigosPatologia[\s\S]{0,400}fhDigPatologia/.test(v.replace(cuerpo, '')), '5.6 cambiar la patología de Digestivo repinta los códigos');
}

console.log(`\n${passed} OK, ${failed} fallos`);
process.exit(failed ? 1 : 0);
