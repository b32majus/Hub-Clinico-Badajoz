#!/usr/bin/env node
// #1040: cortes del IHS4 en la ficha rápida de Farmacia = los publicados
// (Zouboulis et al., Br J Dermatol 2017;177:1401-9, doi:10.1111/bjd.15748): ≤3 leve, 4-10 moderado, ≥11 grave.
// Son los mismos que ya enseñan las leyendas del panel y de la vista longitudinal.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(ROOT, 'scripts', 'farmacia_index.js'), 'utf8');
const m = src.match(/IHS4:\s*(function\s*\([^)]*\)\s*\{[^}]*\})/);
assert.ok(m, 'SCORE_INTERPRETATIONS.IHS4 localizado');
const ihs4 = new Function('return ' + m[1])();
const casos = [[0, 'Leve'], [3, 'Leve'], [4, 'Moderado'], [10, 'Moderado'], [11, 'Grave'], [12, 'Grave'], [30, 'Grave']];
for (const [v, esperado] of casos) assert.equal(ihs4(v), esperado, `IHS4 ${v} -> ${esperado}`);
for (const f of ['farmacia_dashboard_paciente.js', 'farmacia_dashboard_longitudinal.js']) {
  assert.match(fs.readFileSync(path.join(ROOT, 'scripts', f), 'utf8'), /IHS4: 0-3 leve \\u00b7 4-10 moderado \\u00b7 \\u226511 severo/, `${f}: leyenda con los mismos cortes`);
}
console.log('OK farmacia_ihs4_cortes_check');
