// Nota legible y fila JSON de prueba (un solo campo) para DermaNEXus.
// Sin Excel, sin red y sin persistencia clínica. Las funciones son puras para
// poder comprobarse con Node; el DOM solo consume sus resultados con textContent.
import { PSO_VALME_FIELDS, PURE4_OPTIONS } from './pso_valme_fields.js';
import { GRUPOS_CHIPS } from './pso_grupos.js';
import {
  DLQI_QUESTIONS, DLQI_WARNING, DLQI_Q7_MAIN_OPTIONS, DLQI_Q7_DETAIL_OPTIONS, dlqiOptionsFor, dlqiAnswerLabel, dlqiQ7Label,
  dlqiResult, dlqiResultText, dlqiKey, dlqiQ7Composite
} from './pso_dlqi.js';
import {
  CAMPOS_PRECARGA_AUTORIZADOS, fechaIsoValida, historiaSinteticaPara
} from './pso_demo_history.js';

export function calculatePasi(draft) {
  let completed = 0, score = 0;
  const invalid = [];
  for (const region of [{ key: 'cabeza', weight: 0.1, label: 'cabeza' }, { key: 'brazos', weight: 0.2, label: 'brazos' },
    { key: 'tronco', weight: 0.3, label: 'tronco' }, { key: 'piernas', weight: 0.4, label: 'piernas' }]) {
    const values = {};
    for (const metric of ['eritema', 'induracion', 'escamas', 'area']) {
      const key = 'pasi_' + region.key + '_' + metric;
      const raw = Object.hasOwn(draft, key) ? draft[key] : '';
      if (raw === null || raw === undefined || String(raw).trim() === '') continue;
      const max = metric === 'area' ? 6 : 4;
      if (!/^[0-9]$/.test(String(raw)) || Number(raw) > max) { invalid.push(region.label + ' · ' + metric); continue; }
      values[metric] = Number(raw);
      completed++;
    }
    if (['eritema', 'induracion', 'escamas', 'area'].every(metric => Object.hasOwn(values, metric))) {
      const severity = values.eritema + values.induracion + values.escamas;
      if (values.area === 0 && severity > 0) invalid.push(region.label + ' (extensión 0 con signos de actividad)');
      if (values.area > 0 && severity === 0) invalid.push(region.label + ' (extensión positiva con signos 0)');
      score += region.weight * values.area * severity;
    }
  }
  if (invalid.length) return { state: 'invalid', completed, invalid };
  if (completed !== 16) return { state: completed === 0 ? 'empty' : 'partial', completed };
  return { state: 'complete', completed, score: Math.round(score * 10) / 10 };
}

export function pasiResultText(result) {
  if (result.state === 'complete') {
    return result.score.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) +
      ' / 72 · cálculo de demostración';
  }
  if (result.state === 'invalid') return 'Revisar coherencia (' + result.invalid.join(', ') + '). Sin total.';
  if (result.state === 'partial') return 'Evaluación incompleta (' + result.completed + '/16). Sin total.';
  return 'Sin datos.';
}

export function bsaInvalida(raw) {
  const value = String(raw ?? '');
  if (value.trim() === '') return false;
  return !/^[0-9]{1,3}(?:\.[0-9]+)?$/.test(value) || Number(value) > 100;
}

export const ROW_VERSION = 'derma-pso-row.v2';
const LEGACY_ROW_VERSION = 'derma-pso-row.v1';
const DX_STATUSES = [
  '', 'En estudio', 'Diagnóstico conocido', 'Confirmado en esta visita',
  'Sospecha', 'Descartada', 'Confirmada'
];
const FAMILIAS = ['topicos', 'sinteticos_convencionales', 'biologicos', 'fototerapia'];
const NOMBRES_FAMILIA = {
  topicos: 'Tópicos',
  sinteticos_convencionales: 'Sistémicos convencionales',
  biologicos: 'Biológicos',
  fototerapia: 'Fototerapia'
};
export const MAX_TARJETAS_MEDICACION = 12;
export const DECISIONES_MEDICACION = Object.freeze(['Mantener', 'Ajustar', 'Discontinuar']);
const PARTES_MEDICACION = {
  previo: ['familia', 'nombre', 'presentacion', 'dosis', 'via', 'pauta', 'motivo', 'respuesta'],
  entrada: ['nombre', 'presentacion', 'dosis', 'via', 'pauta'],
  prescripcion: ['nombre', 'presentacion', 'dosis', 'via', 'pauta', 'induccion', 'inicio']
};
const PARTES_DECISION = ['decision', 'motivo', 'ajuste_dosis', 'ajuste_via', 'ajuste_pauta'];
const ETIQUETAS_MEDICACION = {
  previo: 'Tratamiento previo referido',
  entrada: 'Tratamiento de entrada referido',
  prescripcion: 'Prescripción documentada en esta visita'
};
const ETIQUETAS_PARTES_MEDICACION = {
  familia: 'Familia', nombre: 'Medicamento', presentacion: 'Presentación', dosis: 'Dosis', via: 'Vía', pauta: 'Pauta',
  motivo: 'Motivo', respuesta: 'Respuesta', induccion: 'Inducción', decision: 'Decisión',
  inicio: 'Inicio', revisar_fh: 'Revisar con FH (sin envío)', ajuste_dosis: 'Dosis ajustada', ajuste_via: 'Vía ajustada', ajuste_pauta: 'Pauta ajustada'
};

export function clavesTarjetaMedicacion(visit, tipo, familia, index) {
  const partes = [...PARTES_MEDICACION[tipo]];
  if (tipo !== 'previo' && familia !== 'fototerapia') partes.push('revisar_fh');
  if (visit === 'seguimiento' && tipo === 'entrada') partes.push(...PARTES_DECISION);
  if (tipo === 'prescripcion' && familia !== 'biologicos') partes.splice(partes.indexOf('induccion'), 1);
  if (familia === 'fototerapia') {
    for (const parte of ['presentacion', 'via', 'ajuste_via']) {
      const i = partes.indexOf(parte);
      if (i !== -1) partes.splice(i, 1);
    }
  }
  const prefijo = 'extra_psomed_' + visit + '_' + tipo + (familia ? '_' + familia : '') + '_';
  return Object.fromEntries(partes.map(parte => [parte, prefijo + parte + '_' + index]));
}

function parseTarjetaMedicacion(key) {
  const m = /^extra_psomed_(primera|seguimiento)_(previo|entrada|prescripcion)(?:_(topicos|sinteticos_convencionales|biologicos|fototerapia))?_([a-z_]+)_([1-9][0-9]?)$/.exec(key);
  if (!m) return null;
  const [, visit, tipo, family = '', part, n] = m;
  const index = Number(n);
  if (index > MAX_TARJETAS_MEDICACION) return null;
  if (tipo === 'previo' ? (visit !== 'primera' || family) : !family) return null;
  const keys = clavesTarjetaMedicacion(visit, tipo, family, index);
  return Object.hasOwn(keys, part) && keys[part] === key ? { visit, tipo, family, part, index, keys } : null;
}

export function extraerTarjetasMedicacion(answers, visitType) {
  const cards = new Map();
  for (const key of Object.keys(answers)) {
    const card = parseTarjetaMedicacion(key);
    if (!card || card.visit !== visitType) continue;
    const id = [card.tipo, card.family, card.index].join('|');
    if (!cards.has(id)) cards.set(id, card);
  }
  return [...cards.values()].sort((a, b) => a.tipo.localeCompare(b.tipo) ||
    FAMILIAS.indexOf(a.family) - FAMILIAS.indexOf(b.family) || a.index - b.index);
}

export function etiquetaTarjetaMedicacion(card, answers) {
  const familia = card.family || answers[card.keys.familia];
  const partes = [];
  for (const [part, key] of Object.entries(card.keys)) {
    if (part === 'familia' || !answers[key]) continue;
    const label = part === 'nombre' && familia === 'fototerapia' ? 'Modalidad' :
      part === 'motivo' && card.tipo === 'previo' ? 'Motivo de suspensión' : ETIQUETAS_PARTES_MEDICACION[part];
    partes.push(label + ' ' + answers[key]);
  }
  const nombreFamilia = NOMBRES_FAMILIA[familia] || (familia === 'otros' ? 'Otros' : '');
  return ETIQUETAS_MEDICACION[card.tipo] + (nombreFamilia ? ' · ' + nombreFamilia : '') +
    ' · ' + card.index + ': ' + partes.join(' · ');
}

const RELACIONES = ['actual_referido', 'anterior_referido', 'propuesto_no_validado'];
const RELACION_LABEL = {
  actual_referido: 'Actual, referido',
  anterior_referido: 'Previo, referido',
  propuesto_no_validado: 'Plan / cambio propuesto, no validado'
};

const OPTIONS = {
  procedencia: ['Atención Primaria', 'Dermatología general', 'Multidisciplinar Derma–Reuma'],
  curso_evolutivo: ['Brotes', 'Persistente', 'Progresiva', 'Intermitente'],
  fenotipo: ['Placas', 'Guttata', 'Inversa', 'Pustulosa', 'Eritrodérmica', 'Palmoplantar', 'Cuero cabelludo predominante', 'Ungueal predominante', 'Otro'],
  tipo_tratamiento_previo: ['Tópico', 'Fototerapia', 'Sistémico convencional', 'Biológico', 'Otros'],
  seguimiento_adherencia_categoria: ['Buena', 'Regular', 'Mala'],
  alteracion_funcional: ['No', 'Leve', 'Moderada', 'Intensa'],
  alteracion_sueno: ['No', 'Leve', 'Moderada', 'Intensa'],
  extra_tabaco_situacion: ['Fumador actual', 'Exfumador'],
  extra_alcohol_situacion: ['Consumo actual', 'Consumo anterior'],
  extra_seg_decision_tipo: ['continuidad_explicita', 'ajuste_declarado', 'cambio_propuesto', 'suspension_documentada'],
  extra_dlqi_q7_main: DLQI_Q7_MAIN_OPTIONS,
  extra_dlqi_q7_detail: DLQI_Q7_DETAIL_OPTIONS.map(o => o.value)
};

const EXTRAS_FIJAS = [
  'extra_tabaco_situacion', 'extra_tabaco_cigarrillos_dia', 'extra_tabaco_anos_abandono',
  'extra_alcohol_situacion', 'extra_alcohol_bebidas_semana',
  'extra_dlqi_q7_main', 'extra_dlqi_q7_detail',
  'extra_seg_decision_tipo', 'extra_seg_efectos_adversos_detalle',
  'extra_seg_proxima_fecha_prevista'
];

export const ETIQUETAS_EXTRA = Object.freeze({
  extra_tabaco_situacion: 'Tabaco · situación declarada',
  extra_tabaco_cigarrillos_dia: 'Tabaco · cigarrillos por día',
  extra_tabaco_anos_abandono: 'Tabaco · años desde abandono',
  extra_alcohol_situacion: 'Alcohol · situación declarada',
  extra_alcohol_bebidas_semana: 'Alcohol · bebidas por semana',
  extra_dlqi_q7_main: 'DLQI pregunta 7 · impedimento total para trabajar o estudiar',
  extra_dlqi_q7_detail: 'DLQI pregunta 7 · dificultad para trabajar o estudiar',
  extra_seg_decision_tipo: 'Decisión registrada en esta visita',
  extra_seg_efectos_adversos_detalle: 'Descripción de efectos adversos referidos',
  extra_seg_proxima_fecha_prevista: 'Fecha prevista de revisión (orientativa)'
});

const SECCIONES = [...new Set(PSO_VALME_FIELDS.map(f => f.section))];
const CAMPOS_POR_CLAVE = new Map(PSO_VALME_FIELDS.map(f => [f.key, f]));
const TRIESTADO = new Set(PSO_VALME_FIELDS.filter(f => f.kind === 'triestado').map(f => f.key));

const CAMPOS_BASE = new Set(PSO_VALME_FIELDS
  .filter(f => !['derivado', 'derivado-presentacion'].includes(f.kind) && !['nusha', 'tipo_visita'].includes(f.key))
  .map(f => f.key));
const CAMPOS_SEGUIMIENTO_PROHIBIDOS = new Set([
  'fecha_inicio_psoriasis', 'fecha_diagnostico_psoriasis', 'curso_evolutivo', 'fenotipo',
  'antecedentes_familiares_psoriasis', 'tratamiento_previo', 'tipo_tratamiento_previo',
  'tratamiento_previo_detalle', 'motivo_suspension_previo', 'respuesta_previa',
  ...PSO_VALME_FIELDS.filter(f => f.key.startsWith('desenc_')).map(f => f.key)
]);

const TOP_KEYS = ['version', 'context', 'author', 'actId', 'date', 'lines', 'answers', 'provenance', 'integrity'];
const LEGACY_CONTEXT_KEYS = ['siteId', 'bookId', 'patientCip', 'visitType', 'pathology', 'patientName', 'patientSex', 'birthDate'];
const CONTEXT_KEYS = [...LEGACY_CONTEXT_KEYS, 'dxStatus', 'secondaryDx'];
const PROVENANCE_KEYS = ['mode', 'declared', 'prefills'];
const PREFILL_KEYS = ['field', 'source', 'sourceId', 'date'];
const INTEGRITY_KEYS = ['algorithm', 'digest'];

export function jsonCanonico(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return '[' + value.map(jsonCanonico).join(',') + ']';
  if (typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(k =>
      JSON.stringify(k) + ':' + jsonCanonico(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

export function huella(texto) {
  const s = String(texto == null ? '' : texto);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return ('00000000' + (h >>> 0).toString(16)).slice(-8);
}

function parseTreatmentKey(key) {
  let m = /^tx_(primera|seguimiento)_(topicos|sinteticos_convencionales|biologicos|fototerapia)_(farmaco|posologia)_([1-3])$/.exec(key);
  if (m) return { visit: m[1], family: m[2], kind: m[3], index: Number(m[4]) };
  m = /^tx_(primera|seguimiento)_(topicos|sinteticos_convencionales|biologicos|fototerapia)_otros$/.exec(key);
  if (m) return { visit: m[1], family: m[2], kind: 'otros', index: 0 };
  m = /^extra_tx_(primera|seguimiento)_(topicos|sinteticos_convencionales|biologicos|fototerapia)_(dosis|via|pauta_otra)_([1-3])$/.exec(key);
  if (m) return { visit: m[1], family: m[2], kind: m[3], index: Number(m[4]) };
  m = /^extra_tx_(primera|seguimiento)_(topicos|sinteticos_convencionales|biologicos|fototerapia)_relacion_([1-3])$/.exec(key);
  if (m) return { visit: m[1], family: m[2], kind: 'relacion', index: Number(m[3]) };
  m = /^extra_tx_(primera|seguimiento)_biologicos_induccion_([1-3])$/.exec(key);
  if (m) return { visit: m[1], family: 'biologicos', kind: 'induccion', index: Number(m[2]) };
  return null;
}

function esClaveTratamiento(key) {
  return parseTreatmentKey(key) !== null;
}

function esClavePermitida(key) {
  return CAMPOS_BASE.has(key) || EXTRAS_FIJAS.includes(key) || esClaveTratamiento(key) || parseTarjetaMedicacion(key) !== null;
}

export function claveEtiqueta(key) {
  if (CAMPOS_POR_CLAVE.has(key)) return CAMPOS_POR_CLAVE.get(key).label;
  if (ETIQUETAS_EXTRA[key]) return ETIQUETAS_EXTRA[key];
  const card = parseTarjetaMedicacion(key);
  if (card) return ETIQUETAS_MEDICACION[card.tipo] + (card.family ? ' · ' + NOMBRES_FAMILIA[card.family] : '') +
    ' · ' + card.index + ' · ' + ETIQUETAS_PARTES_MEDICACION[card.part];
  const t = parseTreatmentKey(key);
  if (t) {
    const fam = NOMBRES_FAMILIA[t.family];
    if (t.kind === 'farmaco') return fam + (t.family === 'fototerapia' ? ' · modalidad ' : ' · fármaco ') + t.index;
    if (t.kind === 'posologia') return fam + ' · pauta ' + t.index;
    if (t.kind === 'dosis') return fam + ' · dosis ' + t.index;
    if (t.kind === 'via') return fam + ' · vía ' + t.index;
    if (t.kind === 'pauta_otra') return fam + ' · otra pauta ' + t.index;
    if (t.kind === 'relacion') return fam + ' · relación ' + t.index;
    if (t.kind === 'induccion') return fam + ' · inducción ' + t.index;
    if (t.kind === 'otros') return fam + ' · otros / comentario';
  }
  if (key === 'dlqi_q7') return 'DLQI pregunta 7 (respuesta compuesta)';
  if (key === 'fecha_visita') return 'Fecha de la visita';
  return key;
}

export function valorLegible(key, value) {
  if (value === undefined || value === null || value === '') return '';
  if (key.startsWith('dlqi_q') && key !== 'dlqi_q7') {
    const n = Number(key.slice(6));
    if (n >= 1 && n <= 10) return dlqiAnswerLabel(n - 1, value);
  }
  if (key === 'dlqi_q7') {
    if (String(value).startsWith('No|')) return dlqiQ7Label('No', String(value).slice(3));
    return String(value);
  }
  if (TRIESTADO.has(key) || ['tratamiento_previo'].includes(key)) {
    if (String(value) === '1') return 'Sí';
    if (String(value) === '0') return 'No';
  }
  if (key === 'extra_seg_decision_tipo') {
    return {
      continuidad_explicita: 'Continuidad declarada',
      ajuste_declarado: 'Ajuste documentado',
      cambio_propuesto: 'Cambio propuesto',
      suspension_documentada: 'Suspensión documentada'
    }[value] || String(value);
  }
  if (key.startsWith('extra_tx_') && key.includes('_relacion_')) {
    return RELACION_LABEL[value] || String(value);
  }
  if (key.startsWith('extra_tx_') && key.includes('_induccion_')) {
    return value === 'Sí' ? 'Sí' : value === 'No' ? 'No' : String(value);
  }
  return String(value);
}

function respuestaClean(answers) {
  const out = {};
  if (!answers || typeof answers !== 'object') return out;
  for (const key of Object.keys(answers).sort()) {
    const raw = answers[key];
    if (raw === null || raw === undefined) continue;
    const value = String(raw);
    if (value.trim() === '') continue;
    out[key] = value;
  }
  return out;
}

export function extraerLineas(answers, visitType) {
  const a = answers || {};
  const lines = [];
  for (const family of FAMILIAS) {
    for (let i = 1; i <= 3; i++) {
      const line = {
        familia: family,
        linea: i,
        farmaco: a['tx_' + visitType + '_' + family + '_farmaco_' + i] || '',
        dosis: a['extra_tx_' + visitType + '_' + family + '_dosis_' + i] || '',
        via: a['extra_tx_' + visitType + '_' + family + '_via_' + i] || '',
        pauta: a['tx_' + visitType + '_' + family + '_posologia_' + i] || '',
        pautaOtra: a['extra_tx_' + visitType + '_' + family + '_pauta_otra_' + i] || '',
        induccion: visitType === 'seguimiento' && family === 'biologicos'
          ? (a['extra_tx_seguimiento_biologicos_induccion_' + i] || '') : '',
        relacion: visitType === 'seguimiento'
          ? (a['extra_tx_seguimiento_' + family + '_relacion_' + i] || '') : '',
        otros: ''
      };
      const contentKeys = ['farmaco', 'dosis', 'via', 'pauta', 'pautaOtra', 'induccion', 'relacion', 'otros'];
      if (contentKeys.some(k => line[k] !== '')) lines.push(line);
    }
    const otros = a['tx_' + visitType + '_' + family + '_otros'] || '';
    if (otros) {
      lines.push({
        familia: family, linea: 0, farmaco: '', dosis: '', via: '', pauta: '',
        pautaOtra: '', induccion: '', relacion: '', otros
      });
    }
  }
  return lines;
}

export function crearFila({ context, author, actId, date, answers, provenance }) {
  if (typeof context?.dxStatus !== 'string' || typeof context?.secondaryDx !== 'string') {
    throw new TypeError('La situación diagnóstica y el diagnóstico secundario deben ser texto.');
  }
  const clean = respuestaClean(answers);
  if (typeof date === 'string' && date) clean.fecha_visita = date;
  const contextOut = {
    siteId: String(context?.siteId || 'DEMO-SITE-NEXUS'),
    bookId: String(context?.bookId || ''),
    patientCip: String(context?.patientCip || ''),
    visitType: String(context?.visitType || ''),
    pathology: String(context?.pathology || ''),
    patientName: String(context?.patientName || ''),
    patientSex: String(context?.patientSex || ''),
    birthDate: String(context?.birthDate || ''),
    dxStatus: context.dxStatus,
    secondaryDx: context.secondaryDx
  };
  const provOut = {
    mode: String(provenance?.mode || 'synthetic-manual-entry'),
    declared: String(provenance?.declared || 'Captura sintética manual de demostración; no es historia clínica.'),
    prefills: Array.isArray(provenance?.prefills) ? provenance.prefills.map(p => ({
      field: String(p.field || ''), source: String(p.source || ''),
      sourceId: String(p.sourceId || ''), date: String(p.date || '')
    })) : []
  };
  const base = {
    version: ROW_VERSION,
    context: contextOut,
    author: String(author || ''),
    actId: String(actId || ''),
    date: String(date || ''),
    lines: extraerLineas(clean, contextOut.visitType),
    answers: clean,
    provenance: provOut
  };
  const digest = huella(jsonCanonico(base));
  return { ...base, integrity: { algorithm: 'fnv1a32-canonical', digest } };
}

function error(errors, message) {
  if (errors.length < 24) errors.push(message);
}

function validarTexto(errors, key, value) {
  if (typeof value !== 'string') { error(errors, 'Valor no textual en ' + claveEtiqueta(key)); return false; }
  if (value.trim() === '') { error(errors, 'Respuesta vacía en ' + claveEtiqueta(key)); return false; }
  if (value.length > 20000) { error(errors, 'Respuesta demasiado larga en ' + claveEtiqueta(key)); return false; }
  return true;
}

function validarDominio(errors, key, value) {
  const label = claveEtiqueta(key);
  if (TRIESTADO.has(key)) {
    if (!['0', '1'].includes(value)) error(errors, label + ': valor no admitido (use Sí/No explícito)');
    return;
  }
  if (['fecha_visita', 'fecha_inicio_psoriasis', 'fecha_diagnostico_psoriasis', 'extra_seg_proxima_fecha_prevista'].includes(key)) {
    if (!fechaIsoValida(value)) error(errors, label + ': fecha no válida');
    return;
  }
  if (OPTIONS[key]) {
    if (!OPTIONS[key].includes(value)) error(errors, label + ': valor fuera de las opciones aplicables');
    return;
  }
  if (key === 'bsa') {
    if (bsaInvalida(value)) error(errors, label + ': BSA fuera de rango');
    return;
  }
  if (key === 'pga') {
    if (!/^[0-5]$/.test(value)) error(errors, label + ': PGA fuera de rango');
    return;
  }
  if (key.startsWith('pasi_')) {
    const max = key.endsWith('_area') ? 6 : 4;
    if (!/^[0-9]$/.test(value) || Number(value) > max) error(errors, label + ': valor PASI fuera de rango');
    return;
  }
  if (/^pure4_q[1-4]$/.test(key)) {
    if (!['Sí', 'No'].includes(value) && !PURE4_OPTIONS.some(option => option.value === value))
      error(errors, label + ': respuesta PURE-4 no válida');
    return;
  }
  if (key === 'eva_prurito' || key === 'eva_dolor') {
    if (!globalThis.NexusCuestionarios.eva.enteros.includes(value)) error(errors, label + ': EVA fuera de 0–10');
    return;
  }
  if (/^dlqi_q(?:[1-9]|10)$/.test(key) && key !== 'dlqi_q7') {
    const n = Number(key.slice(6));
    const allowed = dlqiOptionsFor(n - 1).map(o => o.value);
    if (!allowed.includes(value)) error(errors, label + ': respuesta DLQI no aplicable');
    return;
  }
  if (key === 'dlqi_q7') {
    if (![...DLQI_Q7_MAIN_OPTIONS.filter(v => v !== 'No'), ...DLQI_Q7_DETAIL_OPTIONS.map(o => dlqiQ7Composite('No',o.value))].includes(value)) error(errors, label + ': respuesta DLQI 7 no aplicable');
    return;
  }
  if (key === 'extra_tabaco_cigarrillos_dia' || key === 'extra_alcohol_bebidas_semana') {
    if (!/^[0-9]{1,5}$/.test(value) || Number(value) > 10000) error(errors, label + ': cantidad fuera de rango');
    return;
  }
  if (key === 'extra_tabaco_anos_abandono') {
    if (!/^[0-9]{1,3}(?:\.[0-9]+)?$/.test(value) || Number(value) > 120) error(errors, label + ': años fuera de rango');
    return;
  }
  const card = parseTarjetaMedicacion(key);
  if (card) {
    if (card.part === 'familia' && ![...FAMILIAS, 'otros'].includes(value))
      error(errors, label + ': familia no admitida');
    if (card.part === 'decision' && !DECISIONES_MEDICACION.includes(value))
      error(errors, label + ': decisión no admitida');
    if (card.part === 'inicio' && !['Nuevo', 'Ya programado'].includes(value))
      error(errors, label + ': inicio no reconocido');
    if (card.part === 'revisar_fh' && !['Sí','No'].includes(value))
      error(errors, label + ': revisión de FH no reconocida');
    if (card.part === 'induccion' && !['Sí', 'No'].includes(value))
      error(errors, label + ': inducción no admitida');
    return;
  }
  const t = parseTreatmentKey(key);
  if (t) {
    if (t.kind === 'relacion' && !RELACIONES.includes(value)) error(errors, label + ': relación no admitida');
    if (t.kind === 'induccion' && !['Sí', 'No'].includes(value)) error(errors, label + ': inducción no admitida');
  }
}

function validarDependencias(errors, a) {
  const q7main = a.extra_dlqi_q7_main || '';
  const q7detail = a.extra_dlqi_q7_detail || '';
  if (q7detail && q7main !== 'No') error(errors, 'DLQI 7: el detalle solo aplica cuando la respuesta principal es No');
  if (q7main === 'No' && !q7detail && a.dlqi_q7) error(errors, 'DLQI 7: falta el detalle 2/1/0');
  const q7expected = dlqiQ7Composite(q7main, q7detail);
  if (a.dlqi_q7 && a.dlqi_q7 !== q7expected) error(errors, 'DLQI 7: respuesta compuesta incoherente');
  if (q7expected && !a.dlqi_q7) error(errors, 'DLQI 7: falta la respuesta compuesta de la pregunta 7');

  if (a.extra_seg_efectos_adversos_detalle && a.seguimiento_efectos_adversos !== '1')
    error(errors, 'Efectos adversos: el detalle requiere declaración positiva');
  if ((a.seguimiento_ajuste_terapeutico || a.seguimiento_motivo_cambio) && !a.extra_seg_decision_tipo)
    error(errors, 'Decisión terapéutica: detalle sin decisión declarada');
  if (a.seguimiento_motivo_cambio && !['cambio_propuesto', 'suspension_documentada'].includes(a.extra_seg_decision_tipo))
    error(errors, 'Motivo de cambio sin cambio o suspensión declarada');

  const tabacoActivo = a.desenc_tabaco === '1' || a.comorb_tabaquismo === '1';
  if ((a.extra_tabaco_situacion || a.extra_tabaco_cigarrillos_dia || a.extra_tabaco_anos_abandono) && !tabacoActivo)
    error(errors, 'Tabaco: detalle sin consumo declarado');
  if (a.extra_tabaco_situacion === 'Exfumador' && a.extra_tabaco_cigarrillos_dia)
    error(errors, 'Tabaco: cigarrillos/día no aplica a exfumador');
  if (a.extra_tabaco_situacion === 'Fumador actual' && a.extra_tabaco_anos_abandono)
    error(errors, 'Tabaco: años de abandono no aplica a fumador actual');
  if ((a.extra_tabaco_cigarrillos_dia || a.extra_tabaco_anos_abandono) && !a.extra_tabaco_situacion)
    error(errors, 'Tabaco: detalle cuantitativo sin situación declarada');
  const alcoholActivo = a.desenc_alcohol === '1' || a.comorb_alcohol === '1';
  if ((a.extra_alcohol_situacion || a.extra_alcohol_bebidas_semana) && !alcoholActivo)
    error(errors, 'Alcohol: detalle sin consumo declarado');
  if (a.extra_alcohol_situacion === 'Consumo anterior' && a.extra_alcohol_bebidas_semana)
    error(errors, 'Alcohol: bebidas/semana no aplica a consumo anterior');
  if (a.extra_alcohol_bebidas_semana && !a.extra_alcohol_situacion)
    error(errors, 'Alcohol: detalle cuantitativo sin situación declarada');

  for (const [key, value] of Object.entries(a)) {
    const t = parseTreatmentKey(key);
    if (!t) continue;
    if (t.kind === 'induccion' && (t.visit !== 'seguimiento' || t.family !== 'biologicos' ||
        a['extra_tx_seguimiento_biologicos_relacion_' + t.index] !== 'propuesto_no_validado')) {
      error(errors, 'Inducción solo aplica a plan/cambio biológico, nunca a previos ni a otras líneas');
    }
  }
  // Un atributo de línea (dosis, vía, pauta u otra pauta) exige fármaco o
  // modalidad identificada en esa misma línea. Solo el comentario de familia
  // (_otros) puede existir sin nombre.
  for (const visit of ['primera', 'seguimiento']) {
    for (const family of FAMILIAS) {
      for (let i = 1; i <= 3; i++) {
        const hasDrug = Boolean(a['tx_' + visit + '_' + family + '_farmaco_' + i]);
        const attributes = [
          'extra_tx_' + visit + '_' + family + '_dosis_' + i,
          'extra_tx_' + visit + '_' + family + '_via_' + i,
          'tx_' + visit + '_' + family + '_posologia_' + i,
          'extra_tx_' + visit + '_' + family + '_pauta_otra_' + i
        ];
        if (visit === 'seguimiento') {
          attributes.push('extra_tx_seguimiento_' + family + '_relacion_' + i);
          if (family === 'biologicos')
            attributes.push('extra_tx_seguimiento_biologicos_induccion_' + i);
        }
        if (!hasDrug && attributes.some(k => Object.hasOwn(a, k))) {
          error(errors, NOMBRES_FAMILIA[family] + ' · línea ' + i +
            ': hay dosis/vía/pauta/relación/inducción sin fármaco o modalidad identificada');
        }
      }
    }
  }
}

export function erroresTarjetasMedicacion(answers, visitType) {
  const clean = respuestaClean(answers);
  const errors = [];
  for (const card of extraerTarjetasMedicacion(clean, visitType)) {
    const label = claveEtiqueta(card.keys.nombre);
    const value = part => clean[card.keys[part]] || '';
    if (!value('nombre')) error(errors, label + ': identifica el medicamento o la modalidad');
    if (card.tipo === 'previo' && value('familia') === 'fototerapia') {
      if (value('via')) error(errors, label + ': la fototerapia se registra como modalidad, sin vía farmacológica');
      if (value('presentacion')) error(errors, label + ': la fototerapia se registra como modalidad, sin presentación farmacológica');
    }
    if (card.tipo !== 'entrada' || visitType !== 'seguimiento') continue;
    if (value('motivo') && !value('decision')) error(errors, label + ': motivo sin decisión declarada');
    if (['ajuste_dosis', 'ajuste_via', 'ajuste_pauta'].some(value) && value('decision') !== 'Ajustar')
      error(errors, label + ': régimen ajustado sin decisión de ajustar');
  }
  return errors;
}

function validarContexto(errors, context, esperado, date, answers, version) {
  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    error(errors, 'Contexto ausente o no válido'); return;
  }
  const keys = version === ROW_VERSION ? CONTEXT_KEYS : LEGACY_CONTEXT_KEYS;
  if (jsonCanonico(Object.keys(context).sort()) !== jsonCanonico(keys.slice().sort()))
    error(errors, 'Contexto con campos inesperados o incompletos');
  for (const key of LEGACY_CONTEXT_KEYS) {
    if (typeof context[key] !== 'string') error(errors, 'Contexto: ' + key + ' debe ser texto');
  }
  if (version === ROW_VERSION) {
    if (!DX_STATUSES.includes(context.dxStatus)) error(errors, 'Contexto: situación diagnóstica no válida');
    const secondaryDx = context.secondaryDx;
    if (typeof secondaryDx !== 'string') {
      error(errors, 'Contexto: el diagnóstico secundario debe ser texto');
    } else if (secondaryDx !== '' && (secondaryDx.length > 150 || !secondaryDx.trim() ||
        /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(secondaryDx) ||
        /^(?:psoriasis|pso)$/i.test(secondaryDx.trim()))) {
      error(errors, 'Contexto: diagnóstico secundario no válido');
    }
  }
  if (!/^DEMO-[A-Z0-9-]{3,24}$/.test(context.patientCip || '')) error(errors, 'Contexto: CIP debe ser sintético DEMO-');
  if (!['primera', 'seguimiento'].includes(context.visitType)) error(errors, 'Contexto: visita no válida');
  if (context.pathology !== 'pso') error(errors, 'Contexto: patología debe ser psoriasis (pso)');
  if (!/^DEMO-SITE-[A-Z0-9-]{2,32}$/.test(context.siteId || '')) error(errors, 'Contexto: centro sintético no válido');
  if (typeof context.bookId !== 'string' || !context.bookId.startsWith('DEMO-')) error(errors, 'Contexto: libro sintético no válido');
  if ((context.patientName || '').length > 100) error(errors, 'Contexto: nombre demasiado largo');
  if (!['', 'Hombre', 'Mujer', 'Otro'].includes(context.patientSex || '')) error(errors, 'Contexto: sexo no válido');
  if (context.birthDate && !fechaIsoValida(context.birthDate)) error(errors, 'Contexto: fecha de nacimiento no válida');
  if (esperado) {
    if (context.bookId !== esperado.libro) error(errors, 'Contexto: el libro no corresponde al turno actual');
    if (context.patientCip !== esperado.patientCip) error(errors, 'Contexto: la fila es de otro paciente');
    if (context.visitType !== esperado.visitType) error(errors, 'Contexto: la fila es de otra visita');
    if (context.pathology !== esperado.pathology) error(errors, 'Contexto: la fila es de otra patología');
  }
  if (date && answers && typeof answers === 'object') {
    if (answers.fecha_visita !== date) error(errors, 'La fecha de la fila no coincide con la fecha de la captura');
  }
}

export function validarFila(texto, esperado) {
  const errors = [];
  if (typeof texto !== 'string' || texto.trim() === '') return { ok: false, errors: ['Pega la fila JSON antes de releer.'] };
  if (texto.length > 250000) return { ok: false, errors: ['La fila supera el tamaño máximo admitido.'] };
  let fila;
  try { fila = JSON.parse(texto); } catch { return { ok: false, errors: ['JSON no válido: no se ha modificado el borrador actual.'] }; }
  if (!fila || typeof fila !== 'object' || Array.isArray(fila))
    return { ok: false, errors: ['La fila debe ser un único objeto JSON.'] };
  if (jsonCanonico(Object.keys(fila).sort()) !== jsonCanonico(TOP_KEYS.slice().sort()))
    error(errors, 'Esquema de fila inesperado: faltan campos o hay campos no admitidos');
  if (![ROW_VERSION, LEGACY_ROW_VERSION].includes(fila.version)) error(errors, 'Versión de fila incompatible');
  if (typeof fila.author !== 'string' || fila.author.trim() === '') error(errors, 'Autor ausente o no válido');
  if (esperado && fila.author !== esperado.profesional) error(errors, 'La fila pertenece a otro profesional/turno');
  if (typeof fila.actId !== 'string' || !/^DEMO-VISIT-[A-Z0-9-]{3,32}$/.test(fila.actId))
    error(errors, 'ID de acto estable no válido');
  if (typeof fila.date !== 'string' || !fechaIsoValida(fila.date)) error(errors, 'Fecha de la fila no válida');
  validarContexto(errors, fila.context, esperado, fila.date, fila.answers, fila.version);

  if (!fila.answers || typeof fila.answers !== 'object' || Array.isArray(fila.answers)) {
    error(errors, 'Respuestas ausentes o no válidas');
  } else {
    const ctxVisit = fila.context && typeof fila.context === 'object' && !Array.isArray(fila.context)
      ? fila.context.visitType : '';
    for (const [key, value] of Object.entries(fila.answers)) {
      if (!esClavePermitida(key)) { error(errors, 'Campo desconocido o no admitido: ' + key); continue; }
      if (!validarTexto(errors, key, value)) continue;
      const card = parseTarjetaMedicacion(key);
      if (card && fila.version !== ROW_VERSION) error(errors, 'Tarjeta de medicación no admitida en fila v1');
      if (card && ctxVisit && card.visit !== ctxVisit) error(errors, 'Medicación de otro circuito: ' + claveEtiqueta(key));
      const t = parseTreatmentKey(key);
      if (t && ctxVisit && t.visit !== ctxVisit) error(errors, 'Tratamiento de otro circuito: ' + claveEtiqueta(key));
      if (ctxVisit === 'primera' &&
          (key.startsWith('seguimiento_') ||
          (key.startsWith('extra_seg_') && key !== 'extra_seg_proxima_fecha_prevista') ||
          key.startsWith('extra_tx_seguimiento_')))
        error(errors, 'Campo de Seguimiento no aplicable a Primera: ' + claveEtiqueta(key));
      if (ctxVisit === 'seguimiento' &&
          (key.startsWith('tx_primera_') || key.startsWith('extra_tx_primera_') || CAMPOS_SEGUIMIENTO_PROHIBIDOS.has(key)))
        error(errors, 'Campo de Primera o historia no aplicable a Seguimiento: ' + claveEtiqueta(key));
      validarDominio(errors, key, value);
    }
    validarDependencias(errors, fila.answers);
    for (const message of erroresTarjetasMedicacion(fila.answers, ctxVisit)) error(errors, message);
  }

  if (!Array.isArray(fila.lines)) {
    error(errors, 'Líneas de tratamiento ausentes o no válidas');
  } else if (fila.context && ['primera', 'seguimiento'].includes(fila.context.visitType) && fila.answers &&
             typeof fila.answers === 'object' && !Array.isArray(fila.answers)) {
    const expectedLines = extraerLineas(fila.answers, fila.context.visitType);
    if (jsonCanonico(fila.lines) !== jsonCanonico(expectedLines))
      error(errors, 'Las líneas de tratamiento no coinciden con las respuestas (posible pérdida o manipulación)');
  }

  if (!fila.provenance || typeof fila.provenance !== 'object' || Array.isArray(fila.provenance)) {
    error(errors, 'Procedencia ausente o no válida');
  } else {
    if (jsonCanonico(Object.keys(fila.provenance).sort()) !== jsonCanonico(PROVENANCE_KEYS.slice().sort()))
      error(errors, 'Procedencia con campos no admitidos');
    if (fila.provenance.mode !== 'synthetic-manual-entry') error(errors, 'Procedencia sintética no válida');
    if (typeof fila.provenance.declared !== 'string' || fila.provenance.declared.trim() === '')
      error(errors, 'Declaración de procedencia ausente');
    if (!Array.isArray(fila.provenance.prefills)) {
      error(errors, 'Procedencia de precarga no válida');
    } else {
      const hist = fila.context && typeof fila.context === 'object' && !Array.isArray(fila.context)
        ? historiaSinteticaPara(fila.context.patientCip, fila.context.pathology, fila.context.visitType) : null;
      for (const p of fila.provenance.prefills) {
        if (!p || typeof p !== 'object' || Array.isArray(p) ||
            jsonCanonico(Object.keys(p).sort()) !== jsonCanonico(PREFILL_KEYS.slice().sort())) {
          error(errors, 'Entrada de precarga con esquema no válido'); continue;
        }
        if (!CAMPOS_PRECARGA_AUTORIZADOS.includes(p.field)) error(errors, 'Precarga de campo no autorizado');
        if (typeof p.source !== 'string' || !p.source || typeof p.sourceId !== 'string' || !p.sourceId)
          error(errors, 'Procedencia de precarga incompleta');
        if (!fechaIsoValida(p.date) || (fechaIsoValida(fila.date) && !(p.date < fila.date)))
          error(errors, 'Precarga no anterior a la fecha de visita');
        if (!hist || p.sourceId !== hist.sourceId || p.source !== hist.source) {
          error(errors, 'Precarga de una identidad o historia ajena al contexto');
        } else if (hist.prefill && Object.hasOwn(hist.prefill, p.field) &&
                   fila.answers && fila.answers[p.field] !== hist.prefill[p.field]) {
          error(errors, 'Precarga declarada con valor distinto de su fuente');
        }
        if (fila.answers && typeof fila.answers === 'object' && !Object.hasOwn(fila.answers, p.field))
          error(errors, 'Precarga declarada sin respuesta en la fila (pérdida)');
      }
    }
  }

  if (!fila.integrity || typeof fila.integrity !== 'object' || Array.isArray(fila.integrity)) {
    error(errors, 'Integridad ausente');
  } else {
    if (jsonCanonico(Object.keys(fila.integrity).sort()) !== jsonCanonico(INTEGRITY_KEYS.slice().sort()))
      error(errors, 'Integridad con esquema no válido');
    if (fila.integrity.algorithm !== 'fnv1a32-canonical') error(errors, 'Algoritmo de integridad no admitido');
    const { integrity, ...rest } = fila;
    const expectedDigest = huella(jsonCanonico(rest));
    if (fila.integrity.digest !== expectedDigest)
      error(errors, 'Integridad no coincide: posible manipulación o pérdida de datos');
  }
  return errors.length ? { ok: false, errors } : { ok: true, fila };
}

export function etiquetaLinea(line) {
  if (line.linea === 0) return NOMBRES_FAMILIA[line.familia] + ' · otros / comentario: ' + line.otros;
  const parts = [];
  if (line.farmaco) parts.push((line.familia === 'fototerapia' ? 'modalidad ' : 'fármaco ') + line.farmaco);
  if (line.dosis) parts.push('dosis ' + line.dosis);
  if (line.via) parts.push('vía ' + line.via);
  if (line.pauta) parts.push('pauta ' + line.pauta);
  if (line.pautaOtra) parts.push('otra pauta ' + line.pautaOtra);
  if (line.relacion) parts.push('relación ' + (RELACION_LABEL[line.relacion] || line.relacion));
  if (line.induccion) parts.push('inducción ' + line.induccion);
  if (line.otros) parts.push('comentario ' + line.otros);
  if (!parts.length) return '';
  return NOMBRES_FAMILIA[line.familia] + ' · línea ' + line.linea + ': ' + parts.join('; ');
}

export function generarNota({
  turno, patientCip, patientName, patientSex, birthDate, visitType, date, dxStatus, secondaryDx, answers, prefills
}) {
  const a = respuestaClean(answers);
  const lines = [];
  const push = (s = '') => lines.push(s);
  const symbols = { primera: 'Primera visita', seguimiento: 'Seguimiento' };
  push('DERMATOLOGÍA · DEMONSTRACIÓN LOCAL · ' + (symbols[visitType] || 'Visita'));
  push('CIP: ' + (patientCip || 'sin consignar'));
  if (patientName) push('Paciente: ' + patientName);
  if (patientSex) push('Sexo: ' + patientSex);
  if (birthDate) push('Fecha de nacimiento: ' + birthDate);
  push('Fecha de la visita: ' + (fechaIsoValida(date) ? date : 'sin consignar'));
  push('Profesional: ' + (turno?.profesional || 'sin consignar'));
  push('Patología: Psoriasis');
  push('Situación diagnóstica: ' + (dxStatus || 'sin consignar'));
  push('Diagnóstico secundario: ' + (secondaryDx || 'sin consignar'));
  push('Contexto: Dermatología · ' + (symbols[visitType] || 'visita') + ' · libro sintético local');
  if (turno?.libro) push('Libro sintético: ' + turno.libro);
  push('Procedencia: captura sintética manual de demostración; no es historia clínica.');
  push('Copiar o convertir esta nota no equivale a guardar ni a enviar a Farmacia.');
  push('');

  const medicacion = extraerTarjetasMedicacion(a, visitType);
  const grupoClaves = new Set();
  for (const groups of Object.values(GRUPOS_CHIPS)) for (const g of groups) for (const k of g.keys) grupoClaves.add(k);

  for (const section of SECCIONES) {
    const sectionLines = [];
    const fields = PSO_VALME_FIELDS.filter(f => f.section === section);
    if (section === '07 DLQI') {
      let any = false;
      for (let i = 0; i < 10; i++) {
        if (i === 6) {
          const main = a.extra_dlqi_q7_main || '';
          const detail = a.extra_dlqi_q7_detail || '';
          if (main) {
            any = true;
            sectionLines.push((i + 1) + '. ' + DLQI_QUESTIONS[i] + ': ' + dlqiQ7Label(main, detail));
          }
        } else {
          const key = dlqiKey(i);
          if (a[key]) {
            any = true;
            sectionLines.push((i + 1) + '. ' + DLQI_QUESTIONS[i] + ': ' + dlqiAnswerLabel(i, a[key]));
          }
        }
      }
      if (any) {
        const res = dlqiResult(k => a[k] || '');
        sectionLines.push('DLQI · ' + dlqiResultText(res));
        sectionLines.push(DLQI_WARNING);
        push('07 DLQI (cuestionario candidato)');
        sectionLines.forEach(x => push(x));
        push('');
      }
      continue;
    }
    if (section === '10 Tratamiento primera visita' || section === '11 Tratamiento seguimiento') {
      const vt = section.startsWith('10') ? 'primera' : 'seguimiento';
      if (vt !== visitType) continue;
      const nuevas = medicacion.filter(card => card.tipo !== 'previo');
      const historicas = vt === 'seguimiento' ? extraerLineas(a, vt).map(etiquetaLinea).filter(Boolean) : [];
      if (nuevas.length || historicas.length) {
        push((section.startsWith('10') ? '10' : '11') + ' MEDICACIÓN · ' + (vt === 'primera' ? 'PRIMERA VISITA' : 'SEGUIMIENTO'));
        nuevas.forEach(card => push('- ' + etiquetaTarjetaMedicacion(card, a)));
        if (historicas.length) {
          push('Tratamientos documentados en el formato anterior');
          historicas.forEach(x => push('- ' + x));
        }
        push('');
      }
      continue;
    }
    const groups = GRUPOS_CHIPS[section] || [];
    for (const group of groups) {
      const present = group.keys.filter(k => Object.hasOwn(a, k));
      if (!present.length) continue;
      if (group.tipo === 'multiple' && group.keys.every(k => a[k] === '0')) {
        sectionLines.push(group.label + ': ' + (group.ninguna || 'Ninguna'));
      } else {
        for (const k of present) {
          const label = CAMPOS_POR_CLAVE.get(k)?.label || k;
          sectionLines.push(label + ': ' + valorLegible(k, a[k]));
        }
      }
    }
    for (const f of fields) {
      if (f.kind === 'triestado' || f.kind === 'derivado' || f.kind === 'derivado-presentacion') continue;
      if (['nusha', 'tipo_visita', 'fecha_visita'].includes(f.key)) continue;
      if (!Object.hasOwn(a, f.key)) continue;
      if (f.kind === 'cuestionario') {
        if (section === '08 PURE-4') {
          const response = PURE4_OPTIONS.find(option => option.value === a[f.key]);
          if (response) sectionLines.push(f.label + ' ' + response.text);
        }
        continue;
      }
      const text = f.key === 'bsa' && bsaInvalida(a.bsa) ? 'Pendiente de corregir' : valorLegible(f.key, a[f.key]);
      sectionLines.push(f.label + ': ' + text);
    }
    if (section === '02 Historia de PsO') {
      medicacion.filter(card => card.tipo === 'previo').forEach(card => sectionLines.push('- ' + etiquetaTarjetaMedicacion(card, a)));
      if (visitType === 'primera') {
        const anteriores = extraerLineas(a, 'primera').map(etiquetaLinea).filter(Boolean);
        if (anteriores.length) {
          sectionLines.push('Tratamientos documentados en el formato anterior');
          anteriores.forEach(linea => sectionLines.push('- ' + linea));
        }
      }
    }
    if (section === '05 Exploración/PASI') {
      sectionLines.push('PASI: ' + pasiResultText(calculatePasi(a)));
    }
    if (section === '03 Comorbilidades') {
      for (const key of ['extra_tabaco_situacion', 'extra_tabaco_cigarrillos_dia', 'extra_tabaco_anos_abandono',
        'extra_alcohol_situacion', 'extra_alcohol_bebidas_semana']) {
        if (Object.hasOwn(a, key)) sectionLines.push(ETIQUETAS_EXTRA[key] + ': ' + valorLegible(key, a[key]));
      }
    }
    if (section === '12 Seguimiento terapéutico') {
      for (const key of ['extra_seg_decision_tipo', 'extra_seg_efectos_adversos_detalle']) {
        if (Object.hasOwn(a, key)) sectionLines.push(ETIQUETAS_EXTRA[key] + ': ' + valorLegible(key, a[key]));
      }
    }
    if (section === '13 Plan' && Object.hasOwn(a, 'extra_seg_proxima_fecha_prevista')) {
      sectionLines.push(ETIQUETAS_EXTRA.extra_seg_proxima_fecha_prevista + ': ' + valorLegible('extra_seg_proxima_fecha_prevista', a.extra_seg_proxima_fecha_prevista));
    }
    if (sectionLines.length) {
      push(section === '05 Exploración/PASI' ? '05 EXPLORACIÓN CLÍNICA' : section.toUpperCase());
      sectionLines.forEach(x => push(x));
      push('');
    }
  }

  const prefillList = Object.entries(prefills || {}).filter(([, p]) => p && typeof p === 'object');
  if (prefillList.length) {
    push('PROCEDENCIA DE DATOS PRECARGADOS');
    for (const [field, p] of prefillList) {
      push(claveEtiqueta(field) + ': precargado desde ' + (p.source || 'fuente sintética') +
        ' · fecha ' + (p.date || 'sin fecha') + ' · ' + (p.sourceId || 'sin identificador'));
    }
    push('');
  }
  // Garantiza que no se cuelen claves técnicas sueltas por etiquetas ausentes.
  const blocklisted = Object.keys(a).filter(k => !CAMPOS_POR_CLAVE.has(k) && !ETIQUETAS_EXTRA[k] && !esClaveTratamiento(k) && !parseTarjetaMedicacion(k));
  if (blocklisted.length) push('OTROS DATOS DE DEMOSTRACIÓN: ' + blocklisted.length + ' campo(s) fuera del inventario visible.');
  push('FIN DE LA NOTA DE DEMOSTRACIÓN');
  return lines.join('\n');
}
