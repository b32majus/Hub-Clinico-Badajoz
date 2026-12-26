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
// #1160: PCR con su unidad, CDAI/SDAI con texto y biomarcadores del historial.
const N = sandbox.HubTools.normalizer;
const metrica = vm.runInContext('getMetricValue', sandbox);
caso('8 PCR en mg/L según PCR_Unidad; sin unidad no hay valor', () => {
  assert.equal(N.pcrEnMgL({ PCR: '2,4', PCR_Unidad: 'mg/dL' }), 24);
  assert.equal(N.pcrEnMgL({ PCR: '2.4', PCR_Unidad: 'mg/L' }), 2.4);
  assert.equal(N.pcrEnMgL({ PCR: 0, PCR_Unidad: 'mg/dL' }), 0);
  assert.equal(N.pcrEnMgL({ PCR: '  ', PCR_Unidad: 'mg/L' }), null);
  assert.equal(N.pcrEnMgL({ PCR: '2.4' }), null);
  assert.equal(N.pcrEnMgL({ PCR: '2.4', PCR_Unidad: 'g/L' }), null);
  assert.equal(metrica({ PCR: '0.7', PCR_Unidad: 'mg/dL' }, 'PCR'), 7);
  assert.equal(metrica({ PCR: '0.7' }, 'PCR'), null);
});
caso('9 CDAI/SDAI: número solo o con su categoría; otro texto no es un valor', () => {
  assert.equal(metrica({ CDAI_Result: '16.0 - Actividad Moderada (10-22)' }, 'CDAI'), 16);
  assert.equal(metrica({ SDAI_Result: '18.4' }, 'SDAI'), 18.4);
  assert.equal(metrica({ CDAI_Result: 'Incompleto' }, 'CDAI'), null);
  assert.equal(metrica({ CDAI_Result: '10-22' }, 'CDAI'), null);
  assert.equal(N.normalizeRecord({ CDAI_Result: '0.0 - Remisión (≤2.8)' }).cdaiResult, '0.0');
});
caso('10 biomarcador: último registrado y desde cuándo consta', () => {
  const v = (Fecha_Visita, FR) => ({ Fecha_Visita, FR });
  const historial = [v('2026-01-10', 'NEGATIVO'), v('2026-12-01', 'ND'), v('2026-05-10', 'POSITIVO'), v('2026-08-10', 'POSITIVO')];
  const r = N.ultimoBiomarcador(historial, 'fr');
  assert.equal(r.valor, 'POSITIVO');
  assert.equal(r.desde, '2026-05-10');
  assert.equal(N.ultimoBiomarcador([v('2026-03-10', 'POSITIVO'), v('31/02/2026', 'POSITIVO')], 'fr').desde, '2026-03-10');
  assert.equal(N.ultimoBiomarcador([v('2026-01-10', 'ND'), v('2026-02-10', '')], 'fr'), null);
});
console.log(fallos ? 'RESULT FAIL ' + fallos : 'RESULT PASS');
process.exit(fallos ? 1 : 0);
