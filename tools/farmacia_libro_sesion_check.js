#!/usr/bin/env node
'use strict';
// Copia del libro de Farmacia para sessionStorage (issue #1139, parte 1).
// FarmaciaBridgeV2Reader.snapshotWorkbook(workbook) da una copia de texto plano
// (solo las hojas del libro, celdas como texto) y readSnapshot(copia, opciones)
// reconstruye exactamente el mismo modelo que readWorkbook, sin la librería de Excel.
// Solo datos sintéticos (plantilla de demo).

const historico = require('./lib/fh_historico.cjs');
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
global.window = global;
global.XLSX = XLSX;
global.HubTools = {};
const realConsole = global.console;
global.console = { log() {}, warn() {}, error() {} };
['scripts/farmacia_export_v2_core.js', 'scripts/farmacia_bridge_ea_typed_codec.js',
    'modules/farmacia_act_contract.js', 'modules/farmacia_act_payloads.js', 'modules/farmacia_ea_invariants.js',
    'scripts/farmacia_bridge_raw_ea_v21_core.js', 'scripts/farmacia_bridge_v2_reader.js'
].forEach((file) => require(path.join(ROOT, file)));
global.console = realConsole;
const reader = global.FarmaciaBridgeV2Reader;

let passed = 0;
function test(name, fn) { fn(); passed += 1; console.log('PASS ' + name); }

const LIBRO = historico('PROMueve_FH_Caceres_Bridge_DEMO_pacientes.xlsx');
const opciones = { fileName: 'demo.xlsx', importedAt: '2026-12-11T10:00:00.000Z' };

test('exporta snapshotWorkbook y readSnapshot', () => {
    assert.strictEqual(typeof reader.snapshotWorkbook, 'function');
    assert.strictEqual(typeof reader.readSnapshot, 'function');
});

const workbook = XLSX.read(fs.readFileSync(LIBRO));
const original = reader.readWorkbook(workbook, opciones);

const copia = JSON.parse(JSON.stringify(reader.snapshotWorkbook(workbook)));

test('la copia es texto plano: solo hojas del libro y celdas de texto', () => {
    assert.deepStrictEqual(Object.keys(copia.sheets).sort(), reader.REQUIRED_SHEETS.slice().sort());
    Object.values(copia.sheets).forEach((filas) => {
        assert(Array.isArray(filas) && filas.length >= 1, 'cabecera incluida');
        filas.forEach((fila) => fila.forEach((celda) => assert.strictEqual(typeof celda, 'string')));
    });
    assert.deepStrictEqual(copia.sheet_names, workbook.SheetNames);
});

test('readSnapshot reconstruye el mismo modelo sin la librería de Excel', () => {
    const guardado = global.XLSX;
    delete global.XLSX;
    try {
        const reconstruido = reader.readSnapshot(copia, opciones);
        assert.deepStrictEqual(reconstruido, original);
    } finally {
        global.XLSX = guardado;
    }
});

test('también con cabecera mixta de 168 columnas (EA)', () => {
    const mixto = XLSX.read(fs.readFileSync(LIBRO));
    const columnas = global.FarmaciaBridgeRawEaV21Core.ROW_COLUMNS;
    reader.REQUIRED_SHEETS.forEach((hoja) => {
        const sheet = mixto.Sheets[hoja];
        const rango = XLSX.utils.decode_range(sheet['!ref']);
        for (let c = 154; c < columnas.length; c++) sheet[XLSX.utils.encode_cell({ r: 0, c })] = { t: 's', v: columnas[c] };
        rango.e.c = Math.max(rango.e.c, columnas.length - 1);
        sheet['!ref'] = XLSX.utils.encode_range(rango);
    });
    const esperado = reader.readWorkbook(mixto, opciones);
    assert.strictEqual(esperado.metadata.header_column_count, 168);
    const copiaMixta = JSON.parse(JSON.stringify(reader.snapshotWorkbook(mixto)));
    assert.deepStrictEqual(reader.readSnapshot(copiaMixta, opciones), esperado);
});

test('la copia ocupa poco (sin celdas vacías al final de cada fila)', () => {
    copia.sheets['01_DERMA'].slice(1).forEach((fila) => {
        if (fila.length) assert.notStrictEqual(fila[fila.length - 1], '');
    });
});

test('una copia dañada se rechaza con error', () => {
    assert.throws(() => reader.readSnapshot(null, opciones));
    assert.throws(() => reader.readSnapshot({ sheets: {} }, opciones));
    const alterada = JSON.parse(JSON.stringify(copia));
    alterada.sheets['01_DERMA'][0][0] = 'columna_que_no_existe';
    assert.throws(() => reader.readSnapshot(alterada, opciones));
});

console.log('farmacia_libro_sesion_check: ' + passed + ' PASS');
