#!/usr/bin/env node
'use strict';
/**
 * Genera el Excel de demo de Reuma (Badajoz y Candelaria) al día con el exportador:
 * conserva las 579 columnas del demo del 04-12 y añade al final las 40 que el
 * exportador ya escribe (CIE-10, nacimiento, BASFI, lípidos, vía/inducción y código
 * de consulta), de forma determinista: repetirlo da el mismo contenido. Cabeceras:
 * 220 históricas de Hub_Clinico_Maestro.xlsx + FINAL_V2_EXPORT_HEADERS (619).
 * Candelaria solo cambia Codigo_Consulta en EspA/APs. Vuelve a ejecutarlo cuando
 * el exportador gane columnas.
 *
 * Uso: node scripts/generar_excel_demo_reuma.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createLegacySandbox } from '../tools/reuma_export_harness.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const XLSX = require(path.join(ROOT, 'vendor/sheetjs/xlsx.full.min.js'));

const MAESTRO = 'Hub_Clinico_Maestro.xlsx';
const ORIGEN = 'data/Hub_Clinico_Maestro_V2_DEMO.xlsx';
const CLINICAL = ['AR', 'ESPA', 'APS', 'LES', 'SJOGREN'];
const BASE_COLS = 579;
const TOTAL_COLS = 646;
const CIE10 = { AR: 'M06.9', ESPA: 'M45.9', APS: 'L40.50', LES: 'M32.9', SJOGREN: 'M35.00' };
const CODIGO_CONSULTA_CANDELARIA = 'X-REU-SPA';

function abort(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function cellText(v) {
  return v === undefined || v === null ? '' : String(v);
}

function sheetMatrix(wb, name) {
  const ws = wb.Sheets[name];
  if (!ws) abort(`falta la hoja «${name}»`);
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false, blankrows: false })
    .map((row) => row.map(cellText));
}

function readBook(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) abort(`no existe ${rel}`);
  return XLSX.read(fs.readFileSync(abs), { type: 'buffer' });
}

function expectedHeaders() {
  const maestro = readBook(MAESTRO);
  const legacy = sheetMatrix(maestro, 'ESPA')[0].slice(0, 220);
  const { sandbox } = createLegacySandbox();
  const v2 = sandbox.HubTools && sandbox.HubTools.export && sandbox.HubTools.export.FINAL_V2_EXPORT_HEADERS;
  if (!Array.isArray(v2)) abort('exportManager no expone FINAL_V2_EXPORT_HEADERS');
  return [...legacy, ...v2];
}

// --- Generador determinista (FNV-1a de 32 bits; nada de azar ni de reloj) ---

function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function seedInt(parts, min, max) {
  return min + (fnv1a(parts.join('|')) % (max - min + 1));
}

function isoParts(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return null;
  return { y, mo, d };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function minusYears(iso, years) {
  const p = isoParts(iso);
  if (!p) return '';
  const y = p.y - years;
  const lastDay = new Date(Date.UTC(y, p.mo, 0)).getUTCDate();
  return `${y}-${pad2(p.mo)}-${pad2(Math.min(p.d, lastDay))}`;
}

function ageYears(fromIso, toIso) {
  return (new Date(`${toIso}T00:00:00Z`) - new Date(`${fromIso}T00:00:00Z`)) / (365.25 * 86400000);
}

function fechaNacimiento(id, primeraVisita, fechaDiagnostico) {
  const porVisita = seedInt(['edad', id], 26, 66);
  let nacimiento = minusYears(primeraVisita, porVisita);
  if (!nacimiento) return '';
  if (fechaDiagnostico && isoParts(fechaDiagnostico)) {
    const topeDiagnostico = minusYears(fechaDiagnostico, 16 + seedInt(['diag', id], 0, 6));
    if (topeDiagnostico && topeDiagnostico < nacimiento) nacimiento = topeDiagnostico;
  }
  const edad = ageYears(nacimiento, primeraVisita);
  if (!(edad >= 25 && edad <= 70)) abort(`${id}: edad ${edad.toFixed(1)} fuera de 25-70 en ${primeraVisita}`);
  if (fechaDiagnostico && isoParts(fechaDiagnostico) && ageYears(nacimiento, fechaDiagnostico) < 16) {
    abort(`${id}: menos de 16 años entre nacimiento y diagnóstico`);
  }
  return nacimiento;
}

function basfiItems(id, visita, basdai) {
  let base;
  if (/^\d+(\.\d+)?$/.test(basdai) && Number(basdai) >= 0 && Number(basdai) <= 10) {
    base = Math.round(Number(basdai));
  } else {
    base = seedInt(['basfi-base', id], 1, 6);
  }
  const items = [];
  for (let i = 1; i <= 10; i++) {
    const v = base + seedInt(['basfi', id, visita, i], -2, 2);
    items.push(Math.max(0, Math.min(10, v)));
  }
  return items;
}

function lipidos(id, visita, dlp) {
  if (visita !== 0 && visita !== 2) return { colesterol: '', trigliceridos: '' };
  const conDlp = String(dlp).trim().toUpperCase() === 'SI';
  return {
    colesterol: String(seedInt(['colesterol', id, visita], conDlp ? 220 : 160, conDlp ? 290 : 240)),
    trigliceridos: String(seedInt(['trigliceridos', id, visita], conDlp ? 150 : 70, conDlp ? 300 : 180)),
  };
}

function nuevasColumnas(sheet, ctx) {
  const { id, visita, primeraVisita, fechaDiagnostico, dlp, basdai, consulta } = ctx;
  const out = new Map();
  out.set('Codigo_CIE10', CIE10[sheet]);
  out.set('Fecha_Nacimiento', fechaNacimiento(id, primeraVisita, fechaDiagnostico));
  if (sheet === 'ESPA') {
    const items = basfiItems(id, visita, basdai);
    items.forEach((v, i) => out.set(`BASFI_P${i + 1}`, String(v)));
    out.set('BASFI_Result', (items.reduce((a, v) => a + v, 0) / 10).toFixed(1));
  } else {
    for (let i = 1; i <= 10; i++) out.set(`BASFI_P${i}`, '');
    out.set('BASFI_Result', '');
  }
  const lip = lipidos(id, visita, dlp);
  out.set('Colesterol_Total', lip.colesterol);
  out.set('Trigliceridos', lip.trigliceridos);
  // Vía e inducción: vacías. No hay fármaco en los huecos del demo y nunca se deducen.
  for (let i = 1; i <= 3; i++) {
    for (const grupo of ['Trat_Sistemico', 'Trat_FAME', 'Trat_Biologico', 'Cambio_Sistemico', 'Cambio_FAME', 'Cambio_Biologico']) {
      out.set(`${grupo}_Via_${i}`, '');
    }
  }
  for (let i = 1; i <= 3; i++) {
    out.set(`Trat_Biologico_Induccion_${i}`, '');
    out.set(`Cambio_Biologico_Induccion_${i}`, '');
  }
  // Vía y pauta de los tratamientos previos (#1146): vacías. El demo no tiene
  // previos con vía/pauta y nunca se deducen.
  for (let i = 1; i <= 3; i++) {
    for (const grupo of ['Previo_Sistemico', 'Previo_FAME', 'Previo_Biologico']) {
      out.set(`${grupo}_Via_${i}`, '');
      out.set(`${grupo}_Pauta_${i}`, '');
      out.set(`${grupo}_Pauta_Otro_${i}`, '');
    }
  }
  out.set('Codigo_Consulta', consulta);
  return out;
}

function filasClinicas(sheet, matrix, headers, centro) {
  const [hdr, ...rows] = matrix;
  const idx = Object.fromEntries(hdr.map((h, i) => [h, i]));
  const col = (r, name) => (idx[name] === undefined ? '' : cellText(r[idx[name]]));

  const visitas = new Map();
  const ordenPacientes = [];
  const visitaDeFila = rows.map((r) => {
    const id = col(r, 'ID_Paciente');
    if (!visitas.has(id)) { visitas.set(id, 0); ordenPacientes.push(id); }
    const n = visitas.get(id);
    visitas.set(id, n + 1);
    return { id, visita: n };
  });

  const primeraVisita = new Map();
  const fechaDiag = new Map();
  for (let i = 0; i < rows.length; i++) {
    const { id } = visitaDeFila[i];
    if (!primeraVisita.has(id) && isoParts(col(rows[i], 'Fecha_Visita'))) primeraVisita.set(id, col(rows[i], 'Fecha_Visita'));
    if (!fechaDiag.has(id) && isoParts(col(rows[i], 'Fecha_Diagnostico'))) fechaDiag.set(id, col(rows[i], 'Fecha_Diagnostico'));
  }

  // Candelaria: la última visita del 2.º paciente de la hoja queda desmarcada.
  let filaDesmarcada = -1;
  if (centro === 'candelaria' && ordenPacientes.length > 1) {
    const segundo = ordenPacientes[1];
    visitaDeFila.forEach((v, i) => { if (v.id === segundo) filaDesmarcada = i; });
  }

  return rows.map((r, i) => {
    const { id, visita } = visitaDeFila[i];
    let consulta;
    if (sheet === 'AR' || sheet === 'LES' || sheet === 'SJOGREN') {
      consulta = 'NA';
    } else if (centro !== 'candelaria') {
      consulta = '';
    } else {
      consulta = i === filaDesmarcada ? '' : CODIGO_CONSULTA_CANDELARIA;
    }
    const ctx = {
      id,
      visita,
      primeraVisita: primeraVisita.get(id) || '',
      fechaDiagnostico: fechaDiag.get(id) || '',
      dlp: col(r, 'Comorbilidad_DLP'),
      basdai: col(r, 'BASDAI_Result'),
      consulta,
    };
    const nuevas = nuevasColumnas(sheet, ctx);
    const fila = [];
    for (let c = 0; c < TOTAL_COLS; c++) {
      if (c < BASE_COLS) {
        // #1160: la PCR del demo está en mg/L; sin unidad el panel no la clasifica.
        const v = headers[c] === 'PCR_Unidad' && col(r, 'PCR') !== '' ? 'mg/L' : cellText(r[c]);
        fila.push(v === '' ? null : v);
      } else {
        const v = nuevas.get(headers[c]);
        fila.push(v === undefined || v === '' ? null : v);
      }
    }
    return fila;
  });
}

function main() {
  const headers = expectedHeaders();
  if (headers.length !== TOTAL_COLS) abort(`el exportador da ${headers.length} cabeceras, se esperaban ${TOTAL_COLS}`);

  const origen = readBook(ORIGEN);
  const matrices = {};
  for (const sheet of CLINICAL) {
    const m = sheetMatrix(origen, sheet);
    const firstDiff = headers.slice(0, BASE_COLS).findIndex((h, i) => m[0][i] !== h);
    if (m[0].length < BASE_COLS || firstDiff !== -1) {
      abort(`${sheet}: las cabeceras 1-${BASE_COLS} no coinciden con las esperadas (primera diferencia en ${firstDiff + 1})`);
    }
    matrices[sheet] = m;
  }

  const salidas = {
    Badajoz: 'data/Hub_Clinico_Maestro_V2_DEMO.xlsx',
    Candelaria: 'data/Hub_Clinico_Maestro_V2_DEMO_Candelaria.xlsx',
  };

  for (const [centro, salida] of Object.entries(salidas)) {
    const out = { SheetNames: [], Sheets: {} };
    for (const name of origen.SheetNames) {
      out.SheetNames.push(name);
      if (CLINICAL.includes(name)) {
        const filas = filasClinicas(name, matrices[name], headers, centro.toLowerCase());
        out.Sheets[name] = XLSX.utils.aoa_to_sheet([headers, ...filas]);
      } else {
        out.Sheets[name] = origen.Sheets[name];
      }
    }
    const abs = path.join(ROOT, salida);
    fs.writeFileSync(abs, XLSX.write(out, { bookType: 'xlsx', type: 'buffer', compression: true }));
    console.log(`Escrito ${salida}`);
  }
}

main();
