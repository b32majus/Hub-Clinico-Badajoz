#!/usr/bin/env node
/* Comprueba que el libro Bridge de demo con pacientes sintéticos lo carga el lector de Farmacia. */
'use strict';
const historico = require('./lib/fh_historico.cjs');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
global.XLSX = XLSX;
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
require(path.join(ROOT, 'scripts/farmacia_bridge_v2_reader.js'));
require(path.join(ROOT, 'scripts/farmacia_avisos_paciente.js'));
const core = global.FarmaciaExportV2Core;
const reader = global.FarmaciaBridgeV2Reader;

const file = historico('PROMueve_FH_Caceres_Bridge_DEMO_pacientes.xlsx');
const workbook = XLSX.read(fs.readFileSync(file), { type: 'buffer' });
const model = reader.readWorkbook(workbook, { core, xlsx: XLSX, fileName: path.basename(file), importedAt: '2026-12-09T10:00:00Z' });

assert.strictEqual(model.source_errors.length, 0, 'el lector no debe dar errores');
assert.strictEqual(model.warnings.length, 0, 'el lector no debe dar avisos');
assert.strictEqual(model.excluded_events.length, 0, 'no debe excluir eventos');
assert.strictEqual(model.events.length, 23, 'debe leer 20 eventos y 3 recogidas perdidas');
const patients = Array.isArray(model.patients) ? model.patients : Object.keys(model.patients);
assert.strictEqual(patients.length, 20, 'debe leer 20 pacientes sintéticos');

// La página de renovaciones no debe salir vacía en la demo (fecha fija: 12-12-2026).
const filas = global.FarmaciaAvisosPaciente.filasDelModelo(model);
const hoy = { hoy: '2026-12-12' };
const renovaciones = global.FarmaciaAvisosPaciente.renovaciones(filas, hoy);
assert.deepStrictEqual(renovaciones.map(function (r) { return r.tramo; }).sort(), ['caducada', 'plazo-1', 'plazo-1', 'plazo-2'], 'la demo debe dar 4 renovaciones: 2 plazo-1, 1 plazo-2, 1 caducada');
const recogidas = global.FarmaciaAvisosPaciente.recogidas(filas, hoy);
assert.strictEqual(recogidas.length, 3, 'la demo debe dar 3 recogidas perdidas');
console.log('farmacia_bridge_demo_pacientes_check OK (20 pacientes, 4 renovaciones, 3 recogidas, 0 errores)');
