#!/usr/bin/env node
'use strict';
/**
 * Excel de demo de Reuma (Badajoz y Candelaria) al día con el exportador.
 *
 * Contrato (Sil 09-12-2026): el Excel ficticio del 04-12 es correcto; solo le
 * faltan las columnas que el exportador ha ganado después (580-619). Este check
 * exige:
 *   1. Cabecera de cada hoja clínica = 220 históricas (Hub_Clinico_Maestro.xlsx)
 *      + HubTools.export.FINAL_V2_EXPORT_HEADERS, mismo orden (si el export
 *      gana otra columna, este check falla hasta poner al día el demo).
 *   2. Las 579 primeras columnas, con sus valores, iguales a la versión del
 *      04-12 (huella sha256 por fila en tools/fixtures/reuma_excel_demo/base_20261204.json).
 *   3. Reglas de las columnas nuevas (docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md
 *      §3.8-3.12): CIE-10 fijo por hoja; fecha de nacimiento por paciente;
 *      BASFI solo en EspA con resultado = media con 1 decimal; colesterol y
 *      triglicéridos en mg/dL, a veces vacíos, nunca 0; vía e inducción solo
 *      si hay fármaco en ese hueco; código de consulta NA fuera de EspA/APs.
 *   4. Candelaria = Badajoz salvo Codigo_Consulta (X-REU-SPA marcado por
 *      defecto en EspA/APs, alguna visita desmarcada = vacío).
 *
 * Uso: node tools/reuma_excel_demo_check.mjs   (0 = todo OK, 1 = algún fallo)
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { createLegacySandbox } from './reuma_export_harness.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));

const BADAJOZ = 'data/Hub_Clinico_Maestro_V2_DEMO.xlsx';
const CANDELARIA = 'data/Hub_Clinico_Maestro_V2_DEMO_Candelaria.xlsx';
const BASE_FIXTURE = 'tools/fixtures/reuma_excel_demo/base_20261204.json';
const CLINICAL = ['AR', 'ESPA', 'APS', 'LES', 'SJOGREN'];
const AUX = ['Profesionales', 'Fármacos'];
const CIE10 = { AR: 'M06.9', ESPA: 'M45.9', APS: 'L40.50', LES: 'M32.9', SJOGREN: 'M35.00' };
const BASE_COLS = 579;
const VIAS = ['SC', 'IV', 'Oral', 'IM', 'Otra'];

const results = [];
function record(name, pass, detail = '') {
  results.push({ name, pass });
  console.log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : ` -> ${detail}`}`);
}

function huella(cells) {
  return crypto.createHash('sha256').update(JSON.stringify(cells)).digest('hex');
}

function cellText(v) {
  return v === undefined || v === null ? '' : String(v);
}

function readBook(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return null;
  return XLSX.read(fs.readFileSync(abs), { type: 'buffer' });
}

function sheetMatrix(wb, name) {
  const ws = wb.Sheets[name];
  if (!ws) return null;
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, blankrows: false })
    .map((row) => row.map(cellText));
}

function expectedHeaders() {
  const maestro = XLSX.read(fs.readFileSync(path.join(ROOT, 'Hub_Clinico_Maestro.xlsx')), { type: 'buffer' });
  const legacy = sheetMatrix(maestro, 'ESPA')[0].slice(0, 220);
  const { sandbox } = createLegacySandbox();
  const v2 = sandbox.HubTools?.export?.FINAL_V2_EXPORT_HEADERS;
  if (!Array.isArray(v2)) throw new Error('FINAL_V2_EXPORT_HEADERS no expuesto por exportManager');
  return [...legacy, ...v2];
}

function isIsoDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function years(fromIso, toIso) {
  return (new Date(`${toIso}T00:00:00Z`) - new Date(`${fromIso}T00:00:00Z`)) / (365.25 * 86400000);
}

// Fármaco de cada hueco de vía (mismo orden que §3.11).
function drugColumnFor(viaHeader) {
  const m = viaHeader.match(/^(Trat|Cambio|Previo)_(Sistemico|FAME|Biologico)_(?:Via|Induccion)_(\d)$/);
  if (!m) return null;
  const [, plan, grupo, slot] = m;
  if (plan === 'Previo') return `Previo_${grupo}_${slot}`;
  if (plan === 'Trat') return slot === '1' ? `Trat_${grupo}` : `Trat_${grupo}_${slot}`;
  return slot === '1' ? `Cambio_${grupo}_Farmaco` : `Cambio_${grupo}_Farmaco_${slot}`;
}

function checkBook(label, wb, headers, base) {
  console.log(`\n${label}`);
  if (!wb) { record(`${label}: el fichero existe`, false, 'no existe'); return null; }
  const missing = [...CLINICAL, ...AUX].filter((s) => !wb.Sheets[s]);
  record(`${label}: hojas ${[...CLINICAL, ...AUX].join(', ')}`, missing.length === 0, `faltan ${missing.join(', ')}`);

  const out = {};
  for (const sheet of CLINICAL) {
    const m = sheetMatrix(wb, sheet);
    if (!m) continue;
    const [hdr, ...rows] = m;
    out[sheet] = { hdr, rows };
    const idx = Object.fromEntries(hdr.map((h, i) => [h, i]));
    const col = (r, name) => cellText(r[idx[name]]);

    const firstDiff = headers.findIndex((h, i) => hdr[i] !== h);
    record(`${label} ${sheet}: 646 cabeceras en el orden del exportador`,
      hdr.length === headers.length && firstDiff === -1,
      `longitud ${hdr.length}; primera diferencia en ${firstDiff + 1}: «${hdr[firstDiff]}» ≠ «${headers[firstDiff]}»`);
    if (hdr.length !== headers.length) continue;

    // 2. Base del 04-12 intacta (cabecera y valores de las 579 primeras).
    const b = base[sheet];
    let baseDiff = '';
    if (huella(hdr.slice(0, BASE_COLS)) !== b.header) baseDiff = 'cabecera 1-579 distinta';
    if (!baseDiff && rows.length !== b.rows.length) baseDiff = `${rows.length} filas ≠ ${b.rows.length}`;
    for (let r = 0; !baseDiff && r < b.rows.length; r++) {
      // PCR_Unidad (#1160) se rellenó después del 04-12: se compara como estaba, vacía.
      const prefijo = Array.from({ length: BASE_COLS }, (_, c) => (c === idx.PCR_Unidad ? '' : cellText(rows[r][c])));
      if (huella(prefijo) !== b.rows[r]) baseDiff = `fila ${r + 2} (${prefijo[0]} ${prefijo[3]}) cambiada`;
    }
    record(`${label} ${sheet}: las 579 columnas del 04-12 no cambian`, !baseDiff, baseDiff);

    const badPcr = rows.filter((r) => col(r, 'PCR_Unidad') !== (col(r, 'PCR') === '' ? '' : 'mg/L')).length;
    record(`${label} ${sheet}: PCR_Unidad = mg/L donde hay PCR`, badPcr === 0, `${badPcr} visitas`);

    // 3a. CIE-10 fijo por hoja.
    const badCie = rows.filter((r) => col(r, 'Codigo_CIE10') !== CIE10[sheet]).length;
    record(`${label} ${sheet}: Codigo_CIE10 = ${CIE10[sheet]} en todas las visitas`, badCie === 0, `${badCie} visitas distintas`);

    // 3b. Fecha de nacimiento: siempre, AAAA-MM-DD, la misma por paciente, adulto.
    const porPaciente = new Map();
    let fnErr = '';
    for (const r of rows) {
      const id = col(r, 'ID_Paciente');
      const fn = col(r, 'Fecha_Nacimiento');
      const fv = col(r, 'Fecha_Visita');
      if (!isIsoDate(fn)) { fnErr = `${id}: «${fn}» no es AAAA-MM-DD`; break; }
      if (porPaciente.has(id) && porPaciente.get(id) !== fn) { fnErr = `${id}: dos fechas distintas`; break; }
      porPaciente.set(id, fn);
      const edad = isIsoDate(fv) ? years(fn, fv) : NaN;
      if (!(edad >= 18 && edad <= 90)) { fnErr = `${id}: edad ${edad.toFixed?.(1)} en ${fv}`; break; }
      const fd = col(r, 'Fecha_Diagnostico');
      if (isIsoDate(fd) && fd <= fn) { fnErr = `${id}: diagnóstico antes de nacer`; break; }
    }
    record(`${label} ${sheet}: Fecha_Nacimiento por paciente, adulto, AAAA-MM-DD`, !fnErr, fnErr);

    // 3c. BASFI solo en EspA; resultado = media de los 10 con 1 decimal.
    const basfiCols = Array.from({ length: 10 }, (_, i) => `BASFI_P${i + 1}`);
    let basfiErr = '';
    if (sheet === 'ESPA') {
      let conBasfi = 0;
      for (const r of rows) {
        const items = basfiCols.map((c) => col(r, c));
        const res = col(r, 'BASFI_Result');
        if (items.every((v) => v === '') && res === '') continue;
        if (!items.every((v) => /^(10|[0-9])$/.test(v))) { basfiErr = `${col(r, 'ID_Paciente')}: ítems ${items.join(',')}`; break; }
        const media = (items.reduce((a, v) => a + Number(v), 0) / 10).toFixed(1);
        if (res !== media) { basfiErr = `${col(r, 'ID_Paciente')}: BASFI_Result «${res}» ≠ ${media}`; break; }
        conBasfi++;
      }
      if (!basfiErr && conBasfi < Math.ceil(rows.length / 2)) basfiErr = `solo ${conBasfi} de ${rows.length} visitas con BASFI`;
    } else {
      const lleno = rows.find((r) => [...basfiCols, 'BASFI_Result'].some((c) => col(r, c) !== ''));
      if (lleno) basfiErr = `${col(lleno, 'ID_Paciente')} tiene BASFI fuera de EspA`;
    }
    record(`${label} ${sheet}: BASFI ${sheet === 'ESPA' ? 'en la mayoría de visitas y bien calculado' : 'vacío'}`, !basfiErr, basfiErr);

    // 3d. Colesterol total y triglicéridos (mg/dL): algunos sí, algunos vacíos, nunca 0.
    let lipErr = '';
    let conLip = 0;
    let sinLip = 0;
    for (const r of rows) {
      const ct = col(r, 'Colesterol_Total');
      const tg = col(r, 'Trigliceridos');
      if (ct === '' && tg === '') { sinLip++; continue; }
      if (!(Number(ct) >= 120 && Number(ct) <= 320) || !(Number(tg) >= 40 && Number(tg) <= 450)) {
        lipErr = `${col(r, 'ID_Paciente')}: colesterol «${ct}», triglicéridos «${tg}»`; break;
      }
      conLip++;
    }
    if (!lipErr && (conLip === 0 || sinLip === 0)) lipErr = `con lípidos ${conLip}, sin lípidos ${sinLip}`;
    record(`${label} ${sheet}: colesterol y triglicéridos en algunas visitas, vacíos en otras`, !lipErr, lipErr);

    // 3e. Vía e inducción: solo con fármaco en el hueco; valores cerrados.
    // #1146: 24 del plan/cambio + 9 de vía de los previos (los previos no llevan inducción).
    const viaCols = hdr.filter((h) => /_(Via|Induccion)_\d$/.test(h));
    let viaErr = viaCols.length === 33 ? '' : `${viaCols.length} columnas de vía/inducción`;
    for (const r of rows) {
      if (viaErr) break;
      for (const h of viaCols) {
        const v = col(r, h);
        if (v === '') continue;
        const farmaco = col(r, drugColumnFor(h));
        const valido = h.includes('_Via_') ? VIAS.includes(v) : (v === 'SI' || v === 'NO');
        if (!farmaco || !valido) { viaErr = `${col(r, 'ID_Paciente')} «${h}» = «${v}» (fármaco «${farmaco}»)`; break; }
      }
    }
    record(`${label} ${sheet}: vía e inducción solo con fármaco en su hueco`, !viaErr, viaErr);

    // 3f. Código de consulta fuera de EspA/APs = NA.
    if (sheet !== 'ESPA' && sheet !== 'APS') {
      const mal = rows.filter((r) => col(r, 'Codigo_Consulta') !== 'NA').length;
      record(`${label} ${sheet}: Codigo_Consulta = NA`, mal === 0, `${mal} visitas sin NA`);
    }

    // Todas las celdas nuevas son texto (como las del 04-12), sin «0» inventados en lípidos.
    const nuevasNoTexto = [];
    const ws = wb.Sheets[sheet];
    for (let r = 1; r <= rows.length && nuevasNoTexto.length === 0; r++) {
      for (let c = BASE_COLS; c < hdr.length; c++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })];
        if (cell && cell.t !== 's') { nuevasNoTexto.push(`${hdr[c]} fila ${r + 1} tipo ${cell.t}`); break; }
      }
    }
    record(`${label} ${sheet}: columnas nuevas guardadas como texto`, nuevasNoTexto.length === 0, nuevasNoTexto.join('; '));
  }

  for (const aux of AUX) {
    const a = sheetMatrix(wb, aux);
    const bAux = base[aux];
    const same = a && huella(a) === bAux;
    record(`${label}: hoja ${aux} igual que el 04-12`, !!same, 'cambiada o ausente');
  }
  return out;
}

function main() {
  console.log('Excel de demo de Reuma (Badajoz y Candelaria) al día con el exportador');
  const headers = expectedHeaders();
  record('el exportador da 646 cabeceras', headers.length === 646, `${headers.length}`);
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, BASE_FIXTURE), 'utf8'));

  const bad = checkBook('Badajoz', readBook(BADAJOZ), headers, base);
  const can = checkBook('Candelaria', readBook(CANDELARIA), headers, base);

  console.log('\nCódigo de consulta');
  if (bad) {
    for (const s of ['ESPA', 'APS']) {
      const { hdr, rows } = bad[s];
      const i = hdr.indexOf('Codigo_Consulta');
      const mal = rows.filter((r) => cellText(r[i]) !== '').length;
      record(`Badajoz ${s}: Codigo_Consulta vacío (Extremadura no tiene código)`, mal === 0, `${mal} visitas con valor`);
    }
  }
  if (can) {
    let desmarcadas = 0;
    for (const s of ['ESPA', 'APS']) {
      const { hdr, rows } = can[s];
      const i = hdr.indexOf('Codigo_Consulta');
      const vals = rows.map((r) => cellText(r[i]));
      const raros = vals.filter((v) => v !== 'X-REU-SPA' && v !== '');
      const marcadas = vals.filter((v) => v === 'X-REU-SPA').length;
      desmarcadas += vals.filter((v) => v === '').length;
      record(`Candelaria ${s}: X-REU-SPA en la mayoría, solo X-REU-SPA o vacío`,
        raros.length === 0 && marcadas > rows.length / 2, `marcadas ${marcadas}/${rows.length}; otros: ${raros.slice(0, 3).join(', ')}`);
    }
    record('Candelaria: alguna visita de EspA/APs con la casilla desmarcada (vacío)', desmarcadas > 0, 'ninguna');
  }
  if (bad && can) {
    let diff = '';
    for (const s of CLINICAL) {
      const i = bad[s].hdr.indexOf('Codigo_Consulta');
      for (let r = 0; !diff && r < bad[s].rows.length; r++) {
        for (let c = 0; c < bad[s].hdr.length; c++) {
          if (c === i) continue;
          if (cellText(bad[s].rows[r][c]) !== cellText(can[s]?.rows[r]?.[c])) { diff = `${s} fila ${r + 2} «${bad[s].hdr[c]}»`; break; }
        }
      }
    }
    record('Candelaria = Badajoz salvo Codigo_Consulta', !diff, diff);
  }

  const fails = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - fails}/${results.length} OK`);
  process.exit(fails ? 1 : 0);
}

main();
