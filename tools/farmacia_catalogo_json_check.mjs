#!/usr/bin/env node
// Check estático — catálogo de Farmacia en JSON ligero (issue #1031, tramo 1b; Sil 04-12-2026).
// Medido el 04-12: leer el Excel del catálogo (16.000 filas) con SheetJS tarda ~4 s en el VPS y
// ~13 s en un PC lento, con la página congelada; el mismo catálogo en JSON se lee en ~50 ms.
// El JSON es una copia del Excel (mismas filas, sin filtrar) con solo las columnas que usa Farmacia;
// lo genera tools/update_cima_catalog.mjs junto al Excel y la actualización mensual lo sube.
// Solo datos públicos del catálogo de la AEMPS; sin datos de pacientes.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XLSX_PATH = 'data/catalogos/farmacia/hub_catalogo_farmacologico_cima.xlsx';
const JSON_PATH = 'data/catalogos/farmacia/hub_catalogo_farmacologico_cima.json';
const EXPECTED_COLUMNS = ['activo_en_catalogo', 'biosimilar', 'codigo_nacional', 'display_name', 'dosis_presentacion', 'dosis_texto',
    'drug_source_id', 'es_hospitalario_derivado', 'forma_farmaceutica', 'local_drug_id', 'nombre_comercial', 'nombre_comercial_si_existe',
    'nombre_presentacion', 'nregistro', 'presentacion_texto', 'principio_activo', 'principio_activo_o_molecula', 'tipo_situacion', 'via'];

let passed = 0;
const failures = [];
async function test(name, fn) {
    try { await fn(); passed += 1; console.log(`PASS ${name}`); } catch (error) { failures.push(name); console.log(`FAIL ${name} — ${error.message}`); }
}

const XLSX = createRequire(import.meta.url)(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));
const wb = XLSX.read(fs.readFileSync(path.join(ROOT, XLSX_PATH)));
const sheets = {};
for (const name of ['CATALOGO_CIMA', 'CATALOGO_LOCAL_ESPECIAL']) sheets[name] = XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: '' });
let data = null;

await test('1. el JSON existe, se lee y tiene las dos hojas como listas', () => {
    assert.ok(fs.existsSync(path.join(ROOT, JSON_PATH)), 'falta ' + JSON_PATH);
    data = JSON.parse(fs.readFileSync(path.join(ROOT, JSON_PATH), 'utf8'));
    assert.ok(Array.isArray(data.CATALOGO_CIMA), 'CATALOGO_CIMA no es lista');
    assert.ok(Array.isArray(data.CATALOGO_LOCAL_ESPECIAL), 'CATALOGO_LOCAL_ESPECIAL no es lista');
});

await test('2. mismas filas que el Excel (sin filtrar) y en el mismo orden', () => {
    assert.ok(data);
    assert.equal(data.CATALOGO_CIMA.length, sheets.CATALOGO_CIMA.length);
    assert.ok(data.CATALOGO_CIMA.length >= 10000, 'el catálogo completo tiene más de 10.000 comercializados');
    assert.equal(data.CATALOGO_LOCAL_ESPECIAL.length, sheets.CATALOGO_LOCAL_ESPECIAL.length);
});

await test('3. cada fila lleva exactamente las columnas que usa Farmacia que tenga el Excel, con el mismo valor', () => {
    assert.ok(data);
    for (const name of ['CATALOGO_CIMA', 'CATALOGO_LOCAL_ESPECIAL']) {
        sheets[name].forEach((row, i) => {
            const expected = {};
            for (const col of EXPECTED_COLUMNS) if (Object.prototype.hasOwnProperty.call(row, col)) expected[col] = row[col];
            assert.deepEqual(data[name][i], expected, `${name} fila ${i + 1}`);
        });
    }
});

await test('4. tools/update_cima_catalog.mjs exporta JSON_PATH, JSON_COLUMNS y buildCatalogJson', async () => {
    const mod = await import(pathToFileURL(path.join(ROOT, 'tools/update_cima_catalog.mjs')).href);
    assert.equal(mod.JSON_PATH, JSON_PATH);
    assert.deepEqual([...mod.JSON_COLUMNS].sort(), [...EXPECTED_COLUMNS].sort());
    const out = mod.buildCatalogJson(
        [{ nombre_comercial: 'SINTETICO', nregistro: '1', laboratorio: 'LAB', url_ficha_tecnica: 'x', via: '' }],
        [{ local_drug_id: 'L1', display_name: 'Local', notas_internas: 'no' }]
    );
    assert.deepEqual(out, {
        CATALOGO_CIMA: [{ nombre_comercial: 'SINTETICO', nregistro: '1', via: '' }],
        CATALOGO_LOCAL_ESPECIAL: [{ local_drug_id: 'L1', display_name: 'Local' }]
    });
});

await test('5. la actualización mensual sube también el JSON', () => {
    const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/update-cima-catalog.yml'), 'utf8');
    assert.ok(yml.includes('git add data/catalogos/farmacia/hub_catalogo_farmacologico_cima.xlsx') || yml.includes(XLSX_PATH), 'sigue subiendo el Excel');
    assert.ok(yml.includes(JSON_PATH), 'el workflow no hace git add del JSON');
    const src = fs.readFileSync(path.join(ROOT, 'tools/update_cima_catalog.mjs'), 'utf8');
    assert.ok(/--solo-json/.test(src), 'falta la opción --solo-json (regenerar el JSON desde el Excel sin red)');
});

await test('6. el JSON pesa menos de 10 MB sin comprimir', () => {
    const size = fs.statSync(path.join(ROOT, JSON_PATH)).size;
    assert.ok(size < 10 * 1024 * 1024, 'pesa ' + size);
});

console.log(`farmacia_catalogo_json_check: ${passed} PASS, ${failures.length} FAIL`);
if (failures.length) process.exit(1);
