#!/usr/bin/env node
/* Comprueba que el libro Bridge de demo con pacientes sintéticos lo carga el lector de Farmacia. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
global.XLSX = XLSX;
require(path.join(ROOT, 'scripts/farmacia_export_v2_core.js'));
require(path.join(ROOT, 'scripts/farmacia_bridge_v2_reader.js'));
const core = global.FarmaciaExportV2Core;
const reader = global.FarmaciaBridgeV2Reader;

const file = 'templates/PROMueve_FH_Caceres_Bridge_DEMO_pacientes.xlsx';
const workbook = XLSX.read(fs.readFileSync(path.join(ROOT, file)), { type: 'buffer' });
const model = reader.readWorkbook(workbook, { core, xlsx: XLSX, fileName: path.basename(file), importedAt: '2026-12-09T10:00:00Z' });

assert.strictEqual(model.source_errors.length, 0, 'el lector no debe dar errores');
assert.strictEqual(model.warnings.length, 0, 'el lector no debe dar avisos');
assert.strictEqual(model.excluded_events.length, 0, 'no debe excluir eventos');
assert.strictEqual(model.events.length, 20, 'debe leer 20 eventos');
const patients = Array.isArray(model.patients) ? model.patients : Object.keys(model.patients);
assert.strictEqual(patients.length, 20, 'debe leer 20 pacientes sintéticos');
console.log('farmacia_bridge_demo_pacientes_check OK (20 pacientes, 0 errores)');
