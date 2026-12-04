#!/usr/bin/env node
'use strict';
/**
 * #1062 tramo 3: el lector debe usar los nombres de columna que escribe el export.
 *  - Motivo del cambio de tratamiento: la columna es Cambio_Motivo (create_excel.py).
 *  - Diagnostico_Primario es la columna del export; el normalizador debe reconocerla.
 * Uso: node tools/reuma_lector_nombres_check.mjs
 */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createLegacySandbox } from './reuma_read_harness.mjs';

const { sandbox } = createLegacySandbox();
let fallos = 0;
function caso(nombre, fn) {
  try { fn(); console.log('PASS ' + nombre); } catch (e) { fallos++; console.log('FAIL ' + nombre + ' :: ' + String(e.message).split('\n')[0]); }
}
const extraer = vm.runInContext('extractTreatmentHistory', sandbox);
const canon = sandbox.HubTools.normalizer.getCanonicalField;

caso('1 historial de tratamientos lee Cambio_Motivo', () => {
  const h = extraer([{ Tratamiento_Actual: 'Adalimumab', Cambio_Motivo: 'Ineficacia' }]);
  assert.equal(h.length, 1);
  assert.equal(h[0].reason, 'Ineficacia');
});
caso('2 sigue valiendo motivoCambio (nombre interno)', () => {
  const h = extraer([{ Tratamiento_Actual: 'Adalimumab', motivoCambio: 'Ineficacia' }]);
  assert.equal(h[0].reason, 'Ineficacia');
});
caso('3 sin motivo el historial lo deja vacío', () => {
  const h = extraer([{ Tratamiento_Actual: 'Adalimumab' }]);
  assert.equal(h[0].reason, '');
});
caso('4 normalizador: motivoCambio desde Cambio_Motivo', () => {
  assert.equal(canon({ Cambio_Motivo: 'Ineficacia' }, 'motivoCambio', ''), 'Ineficacia');
});
caso('5 normalizador: diagnosticoPrimario desde Diagnostico_Primario', () => {
  assert.equal(canon({ Diagnostico_Primario: 'AR' }, 'diagnosticoPrimario', ''), 'AR');
});
caso('6 normalizador: Diagnostico_Principal antiguo sigue valiendo', () => {
  assert.equal(canon({ Diagnostico_Principal: 'AR' }, 'diagnosticoPrimario', ''), 'AR');
});
caso('7 planted lie: un nombre inventado no se reconoce', () => {
  assert.equal(canon({ Motivo_Raro: 'x' }, 'motivoCambio', ''), '');
});
console.log(fallos ? 'RESULT FAIL ' + fallos : 'RESULT PASS');
process.exit(fallos ? 1 : 0);
