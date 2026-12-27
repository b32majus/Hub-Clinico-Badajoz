#!/usr/bin/env node
'use strict';
/**
 * #1062 tramo 1 — generador único de la fila de exportación de Reuma.
 *
 * Contrato (decidido con Sil 04-12):
 *  - Las 5 patologías (AR, EspA, APs, LES, Sjögren) en Primera visita y
 *    Seguimiento salen del MISMO generador por número de columna; ninguna
 *    lista posicional escrita a mano y ningún relleno/splice que tape
 *    desplazamientos. Son 646 columnas (534 + 45 de la captura 2c).
 *  - Lo que el payload trae llega a su columna en todas las patologías
 *    (EspA/APs en Primera visita ya no dejan en blanco PROs, PCR, BASDAI,
 *    ASDAS, metrología, HAQ…).
 *  - Ausente ≠ NO. Regla de bloque de chips: un bloque cuenta como
 *    respondido solo si tiene algún 'SI'; entonces sus claves presentes con
 *    'NO' salen NO. Bloque sin ningún 'SI' (todo 'NO' o ausente) = celdas
 *    vacías. Clave ausente = celda vacía aunque el bloque esté respondido.
 *    Un chip suelto (dolor nocturno): 'SI' → SI; cualquier otra cosa → vacío.
 *  - Nada inventado: ni 'Primera Visita' en Tratamiento_Actual, ni 'NO' en
 *    efectos adversos si no hay cambio de tratamiento.
 *  - La decisión de Seguimiento va a Decision_Terapeutica_SEG (212) en todas
 *    las patologías; la 200 (PV) queda vacía en Seguimiento.
 *  - Mielopatía cervical (data-tipo 'mielopatia-cervical') llega a la 299.
 *  - ASAS/CASPAR (315-321) se exportan en AR, EspA y APs; NA en LES y Sjögren.
 *  - MDA_Cumple (193) de APs se mantiene (veredicto), vacío en el resto.
 *  - AR, LES y Sjögren: con el corpus sintético, la fila solo cambia
 *    respecto a a13be07 en las columnas afectadas por la regla de bloque.
 *
 * Uso: node tools/reuma_export_generador_unico_check.mjs   (0 = PASS)
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createLegacySandbox } from './reuma_export_harness.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE_COMMIT = 'a13be07';
const CORPUS = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/fixtures/reuma_export/corpus_v1.json'), 'utf8'));

let failures = 0;
function record(name, pass, detail = '') {
  if (!pass) failures++;
  console.log(`  [${pass ? 'OK ' : 'FAIL'}] ${name}${pass ? '' : ` -> ${detail}`}`);
}

const TOKENS = { ar: 'AR', espa: 'EspA', aps: 'APs', les: 'LES', sjogren: 'SJOGREN' };
const SUFFIX = { primera: 'PrimeraVisita', seguimiento: 'Seguimiento' };
const PATHS = Object.keys(TOKENS);
const VISITS = Object.keys(SUFFIX);

const { sandbox } = createLegacySandbox();
// Validar los totales con el mismo código que usa la página.
for (const file of ['modules/fieldNormalizer.js', 'modules/scoreCalculators.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file });
}
const EX = sandbox.HubTools.export;

function gen(api, pathology, visita, datos) {
  const fn = api[`generarFilaCSV_${TOKENS[pathology]}_${SUFFIX[visita]}`];
  return fn(JSON.parse(JSON.stringify(datos)), visita).split('\t');
}
const row = (p, v, d) => gen(EX, p, v, d);
const col = (r, n) => r[n - 1];

function baseId(p) {
  return { idPaciente: `SYN-${p}`, nombrePaciente: 'SYN Paciente', sexoPaciente: 'M', fechaVisita: '2026-12-01', profesional: 'SYN Prof', diagnosticoPrimario: p };
}

// ---------- 1. Estructura: un solo generador ----------
console.log('1. Generador único');
const src = fs.readFileSync(path.join(ROOT, 'modules/exportManager.js'), 'utf8');
for (const p of ['EspA', 'APs']) {
  for (const v of ['PrimeraVisita', 'Seguimiento']) {
    const body = String(EX[`generarFilaCSV_${p}_${v}`]);
    record(`1.${p}_${v} sin lista posicional a mano`, !/const\s+valores\s*=\s*\[/.test(body) && body.length < 600, `cuerpo de ${body.length} caracteres`);
  }
}
record('1.finalizeExportRow sin splice de compatibilidad 219', !/row\.length\s*===\s*219/.test(src), 'sigue el splice que tapa desplazamientos');
record('1.finalizeExportRow sin relleno de filas cortas', !/while\s*\(\s*row\.length\s*<\s*LEGACY_BASE_COLUMN_COUNT/.test(src), 'sigue el relleno con vacíos');
for (const p of PATHS) for (const v of VISITS) {
  const r = row(p, v, baseId(p));
  record(`1.${p}/${v} 646 columnas`, r.length === 646, String(r.length));
}

// ---------- 2. Todo lo que trae el payload llega (EspA/APs incluidas) ----------
console.log('2. Paridad de campos');
const CAMPOS = {
  102: 'evaGlobal', 103: 'evaDolor', 104: 'evaFatiga', 105: 'rigidezMatutinaMin',
  144: 'pcr', 145: 'vsg', 146: 'otrosHallazgosAnalitica', 147: 'hallazgosRadiografia', 148: 'hallazgosRMN',
  149: 'basdaiP1', 150: 'basdaiP2', 151: 'basdaiP3', 152: 'basdaiP4', 153: 'basdaiP5', 154: 'basdaiP6', 155: 'basdaiResult',
  156: 'asdasDolorEspalda', 157: 'asdasDuracionRigidez', 158: 'asdasEvaGlobal', 159: 'asdasCrpResult', 160: 'asdasEsrResult',
  161: 'schober', 162: 'rotacionCervical', 163: 'distanciaOP', 164: 'distanciaTP', 165: 'expansionToracica', 166: 'distanciaIntermaleolar',
  167: 'pasiScore', 168: 'bsaPercentage', 169: 'psoriasisDescripcion',
  170: 'haqVestirse', 171: 'haqLevantarse', 172: 'haqComer', 173: 'haqCaminar', 174: 'haqHigiene', 175: 'haqAlcanzar', 176: 'haqAgarrar', 177: 'haqActividades', 178: 'haqTotal',
  185: 'leiScore', 186: 'mdaNAT', 187: 'mdaNAD', 188: 'mdaPASI', 189: 'mdaDolor', 190: 'mdaGlobal', 191: 'mdaHAQ', 192: 'mdaEntesitis',
  194: 'rapid3Funcion', 195: 'rapid3Dolor', 196: 'rapid3Global', 197: 'rapid3Total',
  198: 'tratamientoActual', 199: 'fechaInicioTratamiento',
  12: 'inicioSintomas', 13: 'inicioPsoriasis', 14: 'dolorAxial', 15: 'rigidezMatutina', 16: 'duracionRigidez', 17: 'irradiacionNalgas', 18: 'clinicaAxialPresente',
  98: 'peso', 99: 'talla', 100: 'imc', 101: 'ta', 143: 'otrasEntesitis', 219: 'fechaProximaRevision', 220: 'comentariosAdicionales',
};
for (const p of ['espa', 'aps']) for (const v of VISITS) {
  const d = baseId(p);
  for (const [, k] of Object.entries(CAMPOS)) d[k] = `SYN-${k}`;
  const r = row(p, v, d);
  // #518: el ASDAS (156-160) es solo de EspA; en APs sale vacío.
  const esperado = (n, k) => ((p === 'aps' && n >= 156 && n <= 160) || (p !== 'aps' && n >= 185 && n <= 192) ? '' : `SYN-${k}`); // N03. LEI y MDA solo en APs (#1160)
  const perdidos = Object.entries(CAMPOS).filter(([n, k]) => col(r, Number(n)) !== esperado(Number(n), k)).map(([n, k]) => `${n}:${k}=${JSON.stringify(col(r, Number(n)))}`);
  record(`2.${p}/${v} cada campo en su columna`, perdidos.length === 0, perdidos.slice(0, 8).join(' ') + (perdidos.length > 8 ? ` (+${perdidos.length - 8})` : ''));
}
// AR no lleva ASDAS (NA), el resto sí.
{
  const d = { ...baseId('ar'), asdasDolorEspalda: 'SYN-asdas' };
  record('2.ar ASDAS = NA', col(row('ar', 'primera', d), 156) === 'NA', col(row('ar', 'primera', d), 156));
  for (const p of ['aps', 'les', 'sjogren']) {
    const x = col(row(p, 'seguimiento', { ...baseId(p), asdasDolorEspalda: 'SYN-asdas' }), 156);
    record(`2.${p} ASDAS vacío (#518, solo EspA)`, x === '', JSON.stringify(x));
  }
  const e = { ...baseId('les'), diagnosticoPrimario: '', asdasDolorEspalda: 'SYN-asdas' };
  record('2.les sin diagnosticoPrimario: Diagnostico_Primario = les', col(row('les', 'primera', e), 7) === 'les', col(row('les', 'primera', e), 7));
}

// ---------- 3. Decisión terapéutica ----------
console.log('3. Decisión terapéutica');
for (const p of PATHS) {
  const r = row(p, 'seguimiento', { ...baseId(p), decisionTerapeutica: 'cambiar', tratamientoData: { cambio: { motivoCambio: 'SYN-motivo', efectosAdversos: false } } });
  record(`3.${p} seguimiento: decisión en 212 y 200 vacía`, col(r, 212) === 'cambiar' && col(r, 200) === '', `200=${JSON.stringify(col(r, 200))} 212=${JSON.stringify(col(r, 212))}`);
  record(`3.${p} cambio sin efectos adversos: 204 = NO`, col(r, 204) === 'NO' && col(r, 203) === 'SYN-motivo', `203=${col(r, 203)} 204=${col(r, 204)}`);
  const c = row(p, 'seguimiento', { ...baseId(p), decisionTerapeutica: 'continuar', tratamientoData: { continuar: { adherencia: 'SYN-adh' } } });
  record(`3.${p} continuar: 204 vacía, 201 adherencia`, col(c, 204) === '' && col(c, 201) === 'SYN-adh', `201=${col(c, 201)} 204=${JSON.stringify(col(c, 204))}`);
  const s = row(p, 'seguimiento', { ...baseId(p), decisionTerapeutica: 'cambiar', tratamientoData: { cambio: { efectosAdversos: true, descripcionEfectos: 'SYN-ef' } } });
  record(`3.${p} cambio con efectos adversos: 204 = SI`, col(s, 204) === 'SI' && col(s, 205) === 'SYN-ef', `204=${col(s, 204)} 205=${col(s, 205)}`);
}

// ---------- 4. Nada inventado con payload mínimo ----------
console.log('4. Nada inventado');
const SIEMPRE_VACIAS = [106, ...range(107, 127), 127, 129, 131, ...range(133, 143), ...range(179, 185), 193, 198, 199, 200, 201, 202, 203, 204, 205, 212];
function range(a, b) { const o = []; for (let i = a; i < b; i++) o.push(i); return o; }
for (const p of PATHS) for (const v of VISITS) {
  const r = row(p, v, baseId(p));
  const malas = [...new Set(SIEMPRE_VACIAS)].filter((n) => col(r, n) !== '').map((n) => `${n}=${col(r, n)}`);
  record(`4.${p}/${v} sin valores inventados`, malas.length === 0, malas.slice(0, 10).join(' ') + (malas.length > 10 ? ` (+${malas.length - 10})` : ''));
  if (p === 'ar') {
    const extra = range(288, 302).filter((n) => col(r, n) !== '').map((n) => `${n}=${col(r, n)}`);
    record(`4.ar/${v} extraarticulares AR sin respuesta = vacías`, extra.length === 0, extra.join(' '));
  }
}

// ---------- 5. Regla de bloque de chips ----------
console.log('5. Regla de bloque');
const BLOQUES = [
  { nombre: 'afectacionPsoriasis', clave: 'afectacionPsoriasis', cols: { 'cuero-cabelludo': 107, ungueal: 108, extensora: 109, pliegues: 110, palmoplantar: 111 } },
  { nombre: 'extraArticular', clave: 'extraArticular', cols: { digestiva: 112, uveitis: 113, psoriasis: 114 } },
  { nombre: 'comorbilidad', clave: 'comorbilidad', cols: { hta: 115, dm: 116, dlp: 117, ecv: 118, gastritis: 119, obesidad: 120, osteoporosis: 121, gota: 122 } },
  { nombre: 'antecedentesFamiliares', clave: 'antecedentesFamiliares', cols: { psoriasis: 123, artritis: 124, eii: 125, uveitis: 126 } },
  { nombre: 'toxicos', clave: 'toxicos', cols: { tabaco: 127, alcohol: 129, drogas: 131 } },
  { nombre: 'entesitis', clave: 'entesitis', cols: { 'aquiles-der': 133, 'fascia-der': 134, 'epicondilo-lat-der': 135, 'epicondilo-med-der': 136, 'trocanter-der': 137, 'aquiles-izq': 138, 'fascia-izq': 139, 'epicondilo-lat-izq': 140, 'epicondilo-med-izq': 141, 'trocanter-izq': 142 } },
  { nombre: 'LEI', clave: null, cols: { leiEpicondiloLatIzq: 179, leiEpicondiloLatDer: 180, leiEpicondiloMedIzq: 181, leiEpicondiloMedDer: 182, leiAquilesIzq: 183, leiAquilesDer: 184 } },
];
function conBloque(p, b, valores) {
  const d = baseId(p);
  if (b.clave) d[b.clave] = valores; else Object.assign(d, valores);
  return d;
}
for (const p of PATHS) for (const v of VISITS) for (const b of BLOQUES) {
  const claves = Object.keys(b.cols);
  const todoNo = Object.fromEntries(claves.map((k) => [k, 'NO']));
  const r0 = row(p, v, conBloque(p, b, todoNo));
  const mal0 = claves.filter((k) => col(r0, b.cols[k]) !== '').map((k) => `${b.cols[k]}=${col(r0, b.cols[k])}`);
  record(`5.${p}/${v} ${b.nombre}: todo 'NO' (no respondido) = vacías`, mal0.length === 0, mal0.join(' '));

  const [primera, ...resto] = claves;
  const falta = resto[resto.length - 1];
  const uno = Object.fromEntries(claves.filter((k) => k !== falta).map((k) => [k, k === primera ? 'SI' : 'NO']));
  const r1 = row(p, v, conBloque(p, b, uno));
  const esperado = (k) => b.nombre === 'LEI' && p !== 'aps' ? '' : (k === primera ? 'SI' : k === falta ? '' : 'NO');
  const mal1 = claves.filter((k) => col(r1, b.cols[k]) !== esperado(k)).map((k) => `${b.cols[k]}=${JSON.stringify(col(r1, b.cols[k]))}≠${esperado(k)}`);
  record(`5.${p}/${v} ${b.nombre}: respondido → SI/NO solo si aplica, ausencia vacía`, mal1.length === 0, mal1.join(' '));
}
for (const p of PATHS) {
  const si = row(p, 'primera', { ...baseId(p), dolorNocturno: 'SI' });
  const no = row(p, 'primera', { ...baseId(p), dolorNocturno: 'NO' });
  record(`5.${p} dolor nocturno: SI → SI, NO → vacío`, col(si, 106) === 'SI' && col(no, 106) === '', `${col(si, 106)} / ${JSON.stringify(col(no, 106))}`);
}
// Extraarticulares de AR (288-301), con mielopatía cervical en la 299.
{
  const AR_EXTRA = ['pulmonar-niu', 'pulmonar-nine', 'nodulos-pulmonares', 'derrame-pleural', 'epiescleritis', 'escleritis', 'queratitis', 'vasculitis', 'anemia', 'felty', 'neuropatia', 'mielopatia-cervical', 'pericarditis', 'amiloidosis'];
  const todoNo = Object.fromEntries(AR_EXTRA.map((k) => [k, 'NO']));
  const r0 = row('ar', 'primera', { ...baseId('ar'), extraArticularAR: todoNo });
  const mal0 = range(288, 302).filter((n) => col(r0, n) !== '').map((n) => `${n}=${col(r0, n)}`);
  record('5.ar extraarticulares AR todo NO = vacías', mal0.length === 0, mal0.join(' '));
  const r1 = row('ar', 'primera', { ...baseId('ar'), extraArticularAR: { ...todoNo, 'mielopatia-cervical': 'SI' } });
  record('5.ar mielopatía cervical llega a la 299', col(r1, 299) === 'SI' && col(r1, 288) === 'NO', `299=${col(r1, 299)} 288=${col(r1, 288)}`);
}

// ---------- 6. ASAS/CASPAR y MDA ----------
console.log('6. ASAS/CASPAR y MDA');
const ASAS = { maniobrasSacroiliacas: 'SYN-man', comentariosSacroiliacas: 'SYN-com', asasLumbalgia3Meses: 'SI', asasCriteriosCumplidos: 'SYN-asas-n', asasResultado: 'SYN-asas-r', casparPuntuacion: 'SYN-cas-n', casparResultado: 'SYN-cas-r' };
const ASAS_ESPERADO = { 315: 'SYN-man', 316: 'SYN-com', 317: 'SI', 318: 'SYN-asas-n', 319: 'SYN-asas-r', 320: 'SYN-cas-n', 321: 'SYN-cas-r' };
for (const p of PATHS) {
  const r = row(p, 'primera', { ...baseId(p), ...ASAS });
  const esperaNA = p === 'les' || p === 'sjogren';
  const mal = Object.entries(ASAS_ESPERADO).filter(([n, val]) => col(r, Number(n)) !== (esperaNA ? 'NA' : val)).map(([n]) => `${n}=${col(r, Number(n))}`);
  record(`6.${p} ASAS/CASPAR ${esperaNA ? 'NA' : 'exportados'}`, mal.length === 0, mal.join(' '));
}
for (const p of PATHS) {
  const r = row(p, 'seguimiento', { ...baseId(p), mdaVeredicto: 'alcanzado' });
  const esperado = p === 'aps' ? 'SI' : '';
  record(`6.${p} MDA_Cumple (193) = ${JSON.stringify(esperado)}`, col(r, 193) === esperado, JSON.stringify(col(r, 193)));
}

// #1160: índices solo con el número y categorías solo donde el índice aplica.
{
  const ci = (n) => EX.FINAL_V2_EXPORT_HEADERS.indexOf(n) + 221;
  const d = { cdaiResult: '0.0 - Remisión (≤2.8)', sdaiResult: 'Incompleto', dapsaCategoria: 'Remisión', rapid3Categoria: 'Actividad Baja (3.1-6)', mdhaqData: { mdhaqA: '2', mdhaqJ: '0' } };
  const de = (p, n) => col(row(p, 'primera', { ...baseId(p), ...d }), ci(n));
  record('6.ar CDAI sin su categoría (0 es dato) e «Incompleto» vacío', de('ar', 'CDAI_Result') === '0.0' && de('ar', 'SDAI_Result') === '', `${de('ar', 'CDAI_Result')} / ${de('ar', 'SDAI_Result')}`);
  record('6.DAPSA_Categoria solo en APs', de('aps', 'DAPSA_Categoria') === 'Remisión' && ['ar', 'espa', 'les', 'sjogren'].every((p) => de(p, 'DAPSA_Categoria') === 'NA'), PATHS.map((p) => de(p, 'DAPSA_Categoria')).join(' '));
  const mdhaqA = ci('RAPID3_Categoria') - 10;
  const preguntas = (p) => row(p, 'primera', { ...baseId(p), ...d }).slice(mdhaqA - 1, mdhaqA + 9).join('|');
  record('6.preguntas MDHAQ en AR y APs, NA en EspA', preguntas('aps') === '2|||||||||0' && preguntas('ar') === preguntas('aps') && preguntas('espa') === Array(10).fill('NA').join('|'), PATHS.map(preguntas).join(' / '));
  record('6.RAPID3_Categoria en AR y APs', de('aps', 'RAPID3_Categoria') === d.rapid3Categoria && de('ar', 'RAPID3_Categoria') === d.rapid3Categoria && de('espa', 'RAPID3_Categoria') === 'NA', PATHS.map((p) => de(p, 'RAPID3_Categoria')).join(' '));
}

// ---------- 7. AR/LES/Sjögren: solo cambia lo decidido ----------
console.log('7. Sin cambios no previstos en AR/LES/Sjögren');
let baseSrc;
try {
  baseSrc = execFileSync('git', ['-C', ROOT, 'show', `${BASE_COMMIT}:modules/exportManager.js`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
} catch (e) {
  baseSrc = null;
}
// El CI de GitHub clona sin historial: allí no hay versión base y esta sección se salta (en local es obligatoria).
if (baseSrc === null && process.env.CI) console.log('SALTADO 7 (CI sin historial git)');
else record('7.versión base disponible', baseSrc !== null, `git show ${BASE_COMMIT} falló`);
if (baseSrc) {
  const { sandbox: baseBox } = createLegacySandbox();
  // Sandbox nuevo con hubTools + exportManager de la versión base.
  const fresh = vm.createContext({ ...baseBox, HubTools: undefined });
  fresh.window = fresh; fresh.self = fresh; fresh.globalThis = fresh;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'modules/hubTools.js'), 'utf8'), fresh, { filename: 'hubTools.js' });
  vm.runInContext(baseSrc, fresh, { filename: 'exportManager.base.js' });
  const BASE = fresh.HubTools.export;
  const PERMITIDAS = new Set([106, ...range(107, 127), 127, 129, 131, ...range(133, 143), ...range(179, 185), 204, ...range(288, 302), ...range(315, 322), 366, ...range(403, 427)]); // 366: #1062 2c, SLEDAI antiguo vacío por decisión de Sil; 403-426: ítems SLEDAI-2K, NO solo si el bloque está contestado (#1083)
  for (const j of CORPUS.journeys.filter((x) => ['ar', 'les', 'sjogren'].includes(x.pathology))) {
    const a = gen(BASE, j.pathology, j.tipoVisita, j.datos);
    const b = gen(EX, j.pathology, j.tipoVisita, j.datos);
    // #1179. El corpus antiguo usa «SI» como subtotal de dominio. Es inválido.
    // Fijar cada posición esperada sin excluir del comparador las nuevas reglas.
    const esperado = a.slice();
    if (j.pathology === 'les' || j.pathology === 'sjogren') esperado[269 - 1] = 'ND';
    const primera = j.tipoVisita === 'primera';
    if (j.pathology === 'les') {
      esperado[368 - 1] = '';
      esperado.splice(374 - 1, 10, ...(primera
        ? ['NO','SI','SI','NO','NO','NO','ND','ND','ND','ND']
        : ['ND','SI','NO','ND','ND','ND','ND','ND','ND','ND']));
    }
    if (j.pathology === 'sjogren') {
      esperado[443 - 1] = '';
      esperado.splice(449 - 1, 10, ...(primera
        ? ['SI','SI','NO','SI','ND','ND','ND','ND','ND','ND']
        : ['SI','SI','ND','NO','ND','ND','ND','ND','ND','ND']));
    }
    const dif = [];
    for (let i = 0; i < 534; i++) if (esperado[i] !== b[i] && !PERMITIDAS.has(i + 1)) dif.push(`${i + 1}:${JSON.stringify(esperado[i])}→${JSON.stringify(b[i])}`);
    record(`7.${j.pathology}/${j.tipoVisita} igual a ${BASE_COMMIT} salvo columnas decididas`, dif.length === 0, dif.slice(0, 6).join(' '));
    record(`7.${j.pathology}/${j.tipoVisita} fila nueva mide 646 columnas`, b.length === 646, String(b.length));
  }
}

// ---------- 8. Falsación: el check sabe fallar ----------
console.log('8. Falsación');
{
  const r = row('espa', 'primera', { ...baseId('espa'), comorbilidad: { hta: 'SI', dm: 'NO' } });
  const plantado = col(r, 116) === 'SI';
  record('8.esperanza falsa detectada (dm debe ser NO, no SI)', !plantado, 'el check aceptaría un SI falso');
}

if (failures) {
  console.error(`reuma_export_generador_unico_check: ${failures} FAIL`);
  process.exit(1);
}
console.log('reuma_export_generador_unico_check: PASS');
