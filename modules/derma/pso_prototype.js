import '../nexus/piezas/nx-shell.js';
import '../buscadorPacientes.js';
import '../buscadorFarmacos.js';
import { confirmar } from '../nexus/avisos.js';
import { montarHS, datosHS, restaurarHS, sincronizarHS, abrirSolicitudHS, limpiarHS, controlarHS } from './hs_visitas.js';
import { installReview } from './review.js';
import { PSO_VALME_FIELDS } from './pso_valme_fields.js';
import { createPsoDemoVisitDraftRegistry } from './pso_demo_visit_drafts.js';
import { GRUPOS_CHIPS, gruposDeSeccion, grupoDeClave } from './pso_grupos.js';
import {
  LIBRO_SINTETICO_DERMA, VERSION_SESION_DERMA, profesionalesPrueba, turnoValido,
  leerSesionDerma, guardarSesionDerma, limpiarSesionDerma, esErrorCuota
} from './pso_turno.js';
import {
  HISTORIA_PSO_SINTETICA, historiaSinteticaPara, fechaVisitaPosterior, fechaIsoValida,
  CAMPOS_PRECARGA_AUTORIZADOS, tratamientoActualExplicito, fechaInicioTratamientoExplicita
} from './pso_demo_history.js';
import {
  DLQI_WARNING, DLQI_QUESTIONS, DLQI_OPTIONS_FULL, DLQI_OPTIONS_NO_RELATION,
  DLQI_Q7_MAIN_OPTIONS, DLQI_Q7_DETAIL_OPTIONS, dlqiOptionsFor, dlqiKey,
  dlqiQ7Composite, dlqiQ7Label, dlqiAnswerLabel, dlqiResult, dlqiResultText
} from './pso_dlqi.js';
import {
  crearFila, validarFila, generarNota, huella, jsonCanonico, claveEtiqueta
} from './pso_nota_fila.js';
import {
  FAMILIAS_TRATAMIENTO, buscarDemoTratamientos, propuestaDesdeResultado
} from './pso_demo_treatment.js';

const sections = [
  ['01 Datos de consulta', 'Datos de la consulta'],
  ['02 Historia de PsO', 'Historia de psoriasis'],
  ['03 Comorbilidades', 'Comorbilidades'],
  ['04 Localizaciones', 'Localizaciones y zonas especiales'],
  ['05 Exploración/PASI', 'Exploración clínica y PASI'],
  ['06 Síntomas', 'Síntomas e impacto'],
  ['07 DLQI', 'DLQI · cuestionario'],
  ['08 PURE-4', 'PURE-4 · cribado'],
  ['09 Derivaciones/plan', 'Derivaciones'],
  ['10 Tratamiento primera visita', 'Tratamiento documentado · Primera Visita'],
  ['11 Tratamiento seguimiento', 'Tratamiento documentado · Seguimiento'],
  ['12 Seguimiento terapéutico', 'Seguimiento terapéutico'],
  ['13 Plan', 'Plan y observaciones'],
];
const followupSections = [
  '01 Datos de consulta', '11 Tratamiento seguimiento', '06 Síntomas',
  '04 Localizaciones', '05 Exploración/PASI', '07 DLQI',
  '12 Seguimiento terapéutico', '03 Comorbilidades', '08 PURE-4',
  '09 Derivaciones/plan', '13 Plan',
];
const followupTitles = {
  '01 Datos de consulta': 'Contexto de esta visita',
  '03 Comorbilidades': 'Revisión opcional de comorbilidades',
  '04 Localizaciones': 'Localizaciones actuales',
  '05 Exploración/PASI': 'Actividad actual · BSA, PGA y PASI',
  '06 Síntomas': 'Síntomas actuales e impacto',
  '07 DLQI': 'DLQI · cuestionario candidato de esta visita',
  '08 PURE-4': 'PURE-4 · pendiente de autorización',
  '09 Derivaciones/plan': 'Derivaciones documentadas en esta visita',
  '11 Tratamiento seguimiento': 'Tratamiento referido o propuesto en esta visita',
  '12 Seguimiento terapéutico': 'Adherencia, tolerabilidad y decisión expresa',
  '13 Plan': 'Plan y próxima revisión prevista',
};
const course = ['Brotes', 'Persistente', 'Progresiva', 'Intermitente'];
const phenotypes = ['Placas', 'Guttata', 'Inversa', 'Pustulosa', 'Eritrodérmica', 'Palmoplantar', 'Cuero cabelludo predominante', 'Ungueal predominante', 'Otro'];
const priorTherapies = ['Tópico', 'Fototerapia', 'Sistémico convencional', 'Biológico', 'Otros'];
const origin = ['Atención Primaria', 'Dermatología general', 'Multidisciplinar Derma–Reuma'];
const adherences = ['Buena', 'Regular', 'Mala'];
const intensity = ['No', 'Leve', 'Moderada', 'Intensa'];
const current = {
  patient: '', pathology: '', visit: 'primera', view: 'home', activeVisitId: '',
  turn: null, patientName: '', patientSex: '', birthDate: '',
  prefills: {}, suggestions: {}, draftRetired: false
};
const pathologyByVisit = new Map();
const FIXTURE_PATIENTS = Object.freeze([
  Object.freeze(['DEMO-HS-001', Object.freeze({name:'Paciente sintético HS', sex:'Mujer'})]),
  Object.freeze(['DEMO-PSO-001', Object.freeze({ name: 'Paciente sintético A', sex: '' })]),
  Object.freeze(['DEMO-PSO-002', Object.freeze({ name: 'Paciente sintético B', sex: '' })]),
]);
const DEMO_PATIENTS = new Map(FIXTURE_PATIENTS.map(([id, record]) => [id, { ...record }]));
const followupFamilyByDraft = new Map();
function followupFamily() { return current.activeVisitId ? (followupFamilyByDraft.get(current.activeVisitId) || '') : ''; }
function setFollowupFamily(value) { if (current.activeVisitId) followupFamilyByDraft.set(current.activeVisitId, value); }
const DRAFT_SITE_ID = 'DEMO-SITE-NEXUS';
let draftRegistry = createPsoDemoVisitDraftRegistry();
const drafts = new Map();
const slots = new Map();
const draftAnswersFallback = Object.freeze(Object.create(null));
let draftSequence = 0;
let draftNotice = '';
let storageNotice = '';
let storageErrorActive = false;
let noteState = { signature: '', text: '', confirmed: false, mode: '' };
let rowPending = null;
let lastScreen = '';
let prefillSelected = new Set();
const byKey = new Map(PSO_VALME_FIELDS.map(f => [f.key, f]));
window.__dermaPrototypeFieldKeys = PSO_VALME_FIELDS.map(f => f.key);
const $ = q => document.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];
const escapeText = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}
function fixturePatientRecord(id) {
  const match = FIXTURE_PATIENTS.find(([key]) => key === id);
  return match ? match[1] : null;
}
function isConsigned(value) {
  return value !== null && value !== undefined && (typeof value !== 'string' || value.trim().length > 0);
}
function activeScope() { return current.activeVisitId; }
function draftStore(visitId) {
  if (!drafts.has(visitId)) drafts.set(visitId, Object.create(null));
  return drafts.get(visitId);
}
function answers() { return current.activeVisitId ? draftStore(current.activeVisitId) : draftAnswersFallback; }
function valueFor(key) { return Object.hasOwn(answers(), key) ? answers()[key] : ''; }
function bumpDraftSequence(id) {
  const m = /^DEMO-VISIT-(\d+)$/.exec(String(id || ''));
  if (m) draftSequence = Math.max(draftSequence, Number(m[1]));
}
function nextDraftId() {
  const bytes = new Uint8Array(12);
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return 'DEMO-VISIT-' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}
const F3A_UI_ONLY_KINDS = new Set(['contexto', 'derivado', 'derivado-presentacion', 'cuestionario']);
function f3aApprovedField(key, visitType) {
  const field = byKey.get(key);
  if (!field || F3A_UI_ONLY_KINDS.has(field.kind)) return false;
  if (visitType === 'primera') return !key.startsWith('seguimiento_') && !key.startsWith('tx_seguimiento_');
  return !key.startsWith('tx_primera_');
}
function sanitizePrefills(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [field, p] of Object.entries(raw)) {
    if (!CAMPOS_PRECARGA_AUTORIZADOS.includes(field) || !p || typeof p !== 'object') continue;
    if (typeof p.source !== 'string' || typeof p.sourceId !== 'string' || !fechaIsoValida(p.date)) continue;
    out[field] = { source: p.source, sourceId: p.sourceId, date: p.date };
  }
  return out;
}
function sanitizeSuggestions(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'string' && v) out[k] = v;
  return out;
}
function cleanAnswersCopy() {
  const out = {};
  for (const key of Object.keys(answers()).sort()) {
    const value = answers()[key];
    if (isConsigned(value)) out[key] = String(value);
  }
  return out;
}
function createDraftRecord() {
  if (!current.patient || current.pathology !== 'pso') return null;
  const visitId = nextDraftId();
  try {
    const record = draftRegistry.createDraft({
      visitId, siteId: DRAFT_SITE_ID, patientCip: current.patient,
      visitType: current.visit, pathology: 'pso', clinicalDate: null,
      provenance: 'synthetic-manual-entry'
    });
    draftStore(visitId);
    current.activeVisitId = visitId;
    current.draftRetired = false;
    current.prefills = {};
    current.suggestions = {};
    draftNotice = '';
    return record;
  } catch (error) {
    draftNotice = 'No se pudo crear el borrador DEMO: ' + error.message;
    return null;
  }
}
function restoreDraftRecord(visitId, answersObj, clinicalDate, patientCip, visitType) {
  draftRegistry = createPsoDemoVisitDraftRegistry();
  draftRegistry.createDraft({
    visitId, siteId: DRAFT_SITE_ID, patientCip, visitType, pathology: 'pso',
    clinicalDate: fechaIsoValida(clinicalDate) ? clinicalDate : null,
    provenance: 'synthetic-manual-entry'
  });
  draftStore(visitId);
  const store = draftStore(visitId);
  for (const k of Object.keys(store)) delete store[k];
  for (const [k, v] of Object.entries(answersObj || {})) if (isConsigned(v)) store[k] = String(v);
  bumpDraftSequence(visitId);
  syncDraftToRegistry();
}
function ensureActiveDraft() {
  if (current.activeVisitId) {
    try {
      const record = draftRegistry.readDraft(current.activeVisitId);
      if (record.patientCip === current.patient && record.visitType === current.visit &&
          record.pathology === current.pathology) return true;
    } catch {
      // Tras reconstruir el registro (F5/relectura) se recrea con el mismo ID estable.
      try {
        const old = draftStore(current.activeVisitId);
        restoreDraftRecord(current.activeVisitId, { ...old }, valueFor('fecha_visita'), current.patient, current.visit);
        return true;
      } catch (error) {
        draftNotice = 'No hay visita DEMO válida: ' + error.message;
        return false;
      }
    }
    draftNotice = 'Identidad de visita DEMO incoherente.';
    return false;
  }
  return Boolean(createDraftRecord());
}
function syncDraftToRegistry() {
  const visitId = current.activeVisitId;
  if (!visitId) return;
  try {
    let record = draftRegistry.readDraft(visitId);
    const store = draftStore(visitId);
    const patch = {};
    for (const key of new Set([...Object.keys(record.answers), ...Object.keys(store)])) {
      if (!f3aApprovedField(key, record.visitType)) continue;
      const next = isConsigned(store[key]) ? String(store[key]) : null;
      const previous = Object.hasOwn(record.answers, key) ? record.answers[key] : null;
      if (next !== previous) patch[key] = next;
    }
    if (Object.keys(patch).length)
      record = draftRegistry.setAnswers(visitId, patch, { expectedRevision: record.revision });
    const clinicalDate = isConsigned(store.fecha_visita) ? String(store.fecha_visita).trim() : null;
    if (clinicalDate !== record.clinicalDate)
      record = draftRegistry.setClinicalDate(visitId, clinicalDate, { expectedRevision: record.revision });
    draftNotice = '';
  } catch (error) {
    draftNotice = 'Aviso del registro DEMO: ' + error.message;
  }
}
function draftDateText(date) { return date ? 'fecha declarada ' + date : 'fecha no consignada'; }
function updateStorageNotice() {
  const el = $('#d02StorageStatus');
  if (el) el.textContent = storageNotice;
}
function updateDraftVisitStatus() {
  const el = $('#draftVisitStatus');
  if (!el) return;
  let message;
  if (!current.activeVisitId) {
    message = 'BORRADOR DEMO · SOLO ESTA PESTAÑA' + (draftNotice ? ' · ' + draftNotice : '') + (storageNotice ? ' · ' + storageNotice : '');
  } else {
    let date = null;
    try { date = draftRegistry.readDraft(current.activeVisitId).clinicalDate; } catch { date = null; }
    message = current.activeVisitId + ' · ' + draftDateText(date) + ' · BORRADOR DEMO · SOLO ESTA PESTAÑA' +
      (draftNotice ? ' · ' + draftNotice : '') + (storageNotice ? ' · ' + storageNotice : '');
  }
  if (el.textContent !== message) el.textContent = message;
}
function snapshotSession() {
  if (!current.turn) return null;
  const turno = { profesional: current.turn.profesional, libro: current.turn.libro };
  if (current.pathology === 'hs' && current.view === 'visit') {
    return { version:VERSION_SESION_DERMA, turno, caso:null, borrador:null, hs:datosHS(current) };
  }
  if (current.draftRetired || !current.activeVisitId) {
    return { version: VERSION_SESION_DERMA, turno, caso: null, borrador: null };
  }
  const answersCopy = cleanAnswersCopy();
  const cabecera = {
    secundario: $('#secondaryDx').value, estado: $('#dxStatus').value,
    patientName: current.patientName || '', patientSex: current.patientSex || '',
    birthDate: current.birthDate || '', visitDate: valueFor('fecha_visita') || ''
  };
  const prefills = {};
  for (const [field, p] of Object.entries(current.prefills || {})) {
    if (!Object.hasOwn(answersCopy, field)) continue;
    prefills[field] = { ...p };
  }
  const slotsObj = {};
  for (const [k, v] of slots.entries()) if (Number.isInteger(v)) slotsObj[k] = v;
  const suggestions = { ...(current.suggestions || {}) };
  const identidad = { patientCip: current.patient, visitType: current.visit, pathology: current.pathology };
  return {
    version: VERSION_SESION_DERMA,
    turno,
    caso: {
      view: current.view, patient: current.patient, pathology: current.pathology, visit: current.visit,
      activeVisitId: current.activeVisitId, ...cabecera, prefills, suggestions,
      slots: slotsObj, followupFamily: followupFamily()
    },
    borrador: {
      version: VERSION_SESION_DERMA, turno, actId: current.activeVisitId,
      identidad, cabecera, answers: answersCopy, slots: slotsObj,
      followupFamily: followupFamily(), prefills, suggestions
    }
  };
}
function persistSession() {
  if (!current.turn) return false;
  const payload = snapshotSession();
  const result = guardarSesionDerma(payload);
  if (!result.ok) {
    limpiarSesionDerma();
    storageErrorActive = true;
    storageNotice = esErrorCuota(result.error)
      ? 'No se pudo guardar en esta pestaña: almacenamiento lleno. Se retiró la copia anterior para no restaurar datos desfasados; los datos siguen en pantalla.'
      : 'No se pudo guardar el borrador en esta pestaña (almacenamiento no disponible). Se retiró la copia anterior para no restaurar datos desfasados; los datos siguen en pantalla.';
  } else if (storageErrorActive) {
    storageNotice = '';
    storageErrorActive = false;
  }
  updateStorageNotice();
  updateDraftVisitStatus();
  return result.ok;
}
function hasUnsavedVisitData() {
  if (current.pathology === 'hs' || $('#secondaryDx').value || $('#dxStatus').value) return true;
  if (valueFor('fecha_visita') || current.birthDate) return true;
  const values = current.activeVisitId ? drafts.get(current.activeVisitId) : null;
  if (values && Object.values(values).some(isConsigned)) return true;
  const record = DEMO_PATIENTS.get(current.patient);
  const baseline = fixturePatientRecord(current.patient);
  return Boolean(record && ((record.name || '') !== (baseline?.name || '') ||
    (record.sex || '') !== (baseline?.sex || '')));
}
function confirmDiscardVisit() {
  return !hasUnsavedVisitData() || window.confirm(
    'Si continúas, se descartarán los datos de esta visita en esta pestaña. ¿Descartar la visita actual?');
}
function clearRestoreUi() {
  const input = $('#d02Input'); if (input) input.value = '';
  const status = $('#d02RestoreStatus'); if (status) status.textContent = '';
  const rowOut = $('#d02RowOut'); if (rowOut) { rowOut.value = ''; rowOut.hidden = true; }
  const suggestions = $$('.d02-suggestions'); for (const el of suggestions) el.replaceChildren();

  prefillSelected = new Set();
}
function resetExportState(message = '') {
  noteState = { signature: '', text: '', confirmed: false, mode: '' };
  rowPending = null;
  const noteEl = $('#d02Note');
  if (noteEl) { noteEl.textContent = ''; noteEl.hidden = true; }
  clearRestoreUi();
  const rowOut = $('#d02RowOut');
  if (rowOut) { rowOut.value = ''; rowOut.hidden = true; }
  const rowConf = $('#d02RowConfirm');
  if (rowConf) rowConf.hidden = true;
  const txtConf = $('#d02TxtConfirm');
  if (txtConf) txtConf.hidden = true;
  const status = $('#d02ExportStatus');
  if (status && message !== null) status.textContent = message;
  updateExportButtons();
}
function invalidateExport(message = 'Cambios detectados: vuelve a convertir la nota y copiar la fila para esta captura.') {
  const had = Boolean(noteState.text || noteState.signature || noteState.confirmed || rowPending || (($('#d02RowOut') && $('#d02RowOut').value)));
  if (!had) { updateExportButtons(); return; }
  resetExportState(message);
}
function discardCurrentVisit({ keepPatient = false, keepPathology = false, persist = true } = {}) {
  limpiarHS();
  $('#secondaryDx').value = ''; $('#dxStatus').value = '';
  const patient = keepPatient ? current.patient : '';
  const pathology = keepPatient && keepPathology ? current.pathology : '';
  $('#visitDate').value = '';
  $('#birthDate').value = '';
  const fh = $('#fhReview'); if (fh && fh.open) fh.close();
  const fhRows = $('#fhRows'); if (fhRows) fhRows.replaceChildren();
  const fhPatient = $('#fhPatient'); if (fhPatient) fhPatient.textContent = '';
  $('#patientCip').removeAttribute('aria-invalid');
  drafts.clear();
  slots.clear();
  followupFamilyByDraft.clear();
  pathologyByVisit.clear();
  draftRegistry = createPsoDemoVisitDraftRegistry();
  DEMO_PATIENTS.clear();
  for (const [id, record] of FIXTURE_PATIENTS) DEMO_PATIENTS.set(id, { ...record });
  current.activeVisitId = '';
  current.patient = patient;
  current.pathology = pathology;
  current.patientName = '';
  current.patientSex = '';
  current.birthDate = '';
  current.prefills = {};
  current.suggestions = {};
  current.draftRetired = false;
  if (patient && !DEMO_PATIENTS.has(patient)) DEMO_PATIENTS.set(patient, { name: '', sex: '' });
  draftNotice = '';
  const clinical = $('#clinicalSections'); if (clinical) clinical.replaceChildren();
  $('#patientCip').value = patient;
  if (patient) {
    const rec = DEMO_PATIENTS.get(patient);
    current.patientName = rec?.name || '';
    current.patientSex = rec?.sex || '';
  }
  $('#patientName').value = current.patientName;
  $('#patientSex').value = current.patientSex;
  $('#patientName').disabled = !patient;
  $('#patientSex').disabled = !patient;
  $('#pathology').value = pathology;
  $('#homeSearch').value = '';
  $('#patientSearch').value = '';
  const qv = $('#quickViewContent'); if (qv) qv.replaceChildren();
  const qvt = $('#quickViewTitle'); if (qvt) qvt.textContent = 'Quick View';
  $('#dashboardPatientId').textContent = 'Sin paciente seleccionado';
  $('#dashboardDraftCounts').textContent = 'Sin datos de consulta';
  $('#draftScope').textContent = 'Sin visita abierta';
  $('#draftStatus').textContent = 'Sin datos de visita';
  $('#draftVisitStatus').textContent = 'BORRADOR DEMO · SOLO ESTA PESTAÑA';
  $('#visitForm').inert = false;
  const dec = $('#d02CipDecision'); if (dec) dec.hidden = true;
  prefillSelected = new Set();
  $('#homeSearch').value = '';
  $('#patientSearch').value = '';
  resetExportState('');
  updateHistoryPanel();
  if (persist) persistSession();
}
function markEdited() {
  current.draftRetired = false;
  invalidateExport();
}
function setField(key, value, { skipInvalidate = false } = {}) {
  if (!current.activeVisitId) {
    draftNotice = 'Sin ID de borrador DEMO válido: respuesta no registrada.';
    updateDraftVisitStatus();
    return;
  }
  const store = answers();
  const hadKey = Object.hasOwn(store, key);
  const oldValue = hadKey ? String(store[key]) : '';
  const nextValue = value === null || value === undefined ? '' : String(value);
  if (hadKey && oldValue === nextValue && nextValue !== '') {
    if (key.startsWith('dlqi_')) updateDlqiStatus();
    return;
  }
  if (nextValue === '') {
    if (hadKey) delete store[key];
    if (current.prefills[key]) delete current.prefills[key];
  } else {
    store[key] = nextValue;
    if (current.prefills[key]) delete current.prefills[key];
  }
  if (!skipInvalidate) markEdited();
  updateStatus();
  if (current.visit === 'seguimiento' && key.startsWith('pasi_')) updatePasiStatus();
  if (key.startsWith('dlqi_')) updateDlqiStatus();
  if (key.startsWith('tx_') || key.startsWith('extra_tx_')) updateFollowupTherapyPreview();
  persistSession();
}
function calculatePasi(draft) {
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
function updatePasiStatus() {
  if (current.visit !== 'seguimiento') return;
  const el = $('#pasiStatus');
  if (!el) return;
  const result = calculatePasi(answers());
  el.dataset.state = result.state;
  if (result.state === 'complete') {
    el.textContent = 'PASI calculado: ' + result.score.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) +
      ' / 72 · cálculo de demo, no validado clínicamente';
  } else if (result.state === 'invalid') {
    el.textContent = 'Revisar coherencia (' + result.invalid.join('; ') + '). Sin PASI calculado.';
  } else {
    el.textContent = result.completed + '/16 componentes consignados · ' +
      (result.state === 'empty' ? 'sin datos' : 'evaluación incompleta') + '. Sin PASI calculado.';
  }
}
function filledCount() { return Object.values(answers()).filter(isConsigned).length; }
function updateStatus() {
  syncDraftToRegistry();
  $('#draftScope').textContent = (current.patient || 'Sin paciente') + ' · ' +
    (current.visit === 'primera' ? 'Primera Visita' : 'Seguimiento') + ' · ' + (current.activeVisitId || 'sin visita activa');
  const countDV = filledCount();
  $('#draftStatus').textContent = countDV + (countDV === 1 ? ' respuesta de borrador' : ' respuestas de borrador') + ' · demostración local';
  updateDraftVisitStatus();
  updateExportButtons();
}
function optionHtml(options, selected, emptyLabel = 'Sin consignar') {
  return '<option value="">' + escapeText(emptyLabel) + '</option>' + options.map(o => {
    const v = typeof o === 'string' ? o : o.value, txt = typeof o === 'string' ? o : o.text;
    return '<option value="' + escapeText(v) + '"' + (v === selected ? ' selected' : '') + '>' + escapeText(txt) + '</option>';
  }).join('');
}
function fieldHtml(f) {
  const key = f.key;
  const val = valueFor(key);
  const attr = 'data-field="' + escapeText(key) + '"';
  if (key === 'fecha_visita') return '';
  if (f.kind === 'derivado') return '<div class="derived wide"><strong>' + escapeText(f.label) + '</strong><span' + (key === 'pasi' ? ' id="pasiStatus"' : '') + '>Sin cálculo clínico · no homologado</span></div>';
  if (f.kind === 'derivado-presentacion' || key === 'nusha' || key === 'tipo_visita') return '';
  if (key === 'tratamiento_previo_consulta') return '<div class="field-block"><label>' + escapeText(f.label) + '<input readonly value="" placeholder="Sin fuente clínica conectada"></label><p class="help">No se infiere tratamiento previo desde otra visita.</p></div>';
  if (f.kind === 'triestado') return '';
  if (f.kind === 'tratamiento-explicito') return '';
  if (key.startsWith('pasi_')) {
    const max = key.endsWith('_area') ? 6 : 4;
    return '<label class="field-block">' + escapeText(f.label) + '<select ' + attr + '>' + optionHtml(Array.from({ length: max + 1 }, (_, i) => String(i)), val) + '</select></label>';
  }
  if (f.kind === 'cuestionario') {
    if (key.startsWith('dlqi_')) return '';
    const options = ['Sí', 'No'];
    return '<label class="field-block">' + escapeText(f.label) + '<select ' + attr + '>' + optionHtml(options, val, 'Sin responder') + '</select></label>';
  }
  const selectOptions = {
    procedencia: origin, curso_evolutivo: course, fenotipo: phenotypes,
    tipo_tratamiento_previo: priorTherapies, seguimiento_adherencia_categoria: adherences,
    alteracion_funcional: intensity, alteracion_sueno: intensity,
    pga: ['0', '1', '2', '3', '4', '5'],
    eva_prurito: globalThis.NexusCuestionarios.eva.enteros,
    eva_dolor: globalThis.NexusCuestionarios.eva.enteros,
  };
  if (selectOptions[key]) return '<label class="field-block">' + escapeText(f.label) + '<select ' + attr + '>' + optionHtml(selectOptions[key], val) + '</select></label>';
  const isDate = ['fecha_inicio_psoriasis', 'fecha_diagnostico_psoriasis'].includes(key);
  const isNumeric = key === 'bsa';
  const isLong = f.kind === 'texto' || /observaciones|impresion|objetivo|comentarios|motivo_suspension|respuesta_previa|ajuste_terapeutico|motivo_cambio/.test(key);
  if (isLong) return '<label class="field-block wide">' + escapeText(f.label) + '<textarea ' + attr + ' placeholder="Registrar explícitamente…">' + escapeText(val) + '</textarea></label>';
  return '<label class="field-block">' + escapeText(f.label) + '<input ' + attr + ' type="' + (isDate ? 'date' : isNumeric ? 'number' : 'text') + '"' + (isNumeric ? ' min="0" max="100" step="0.1"' : '') + ' value="' + escapeText(val) + '"></label>';
}
function dlqiQuestionnaire() {
  const result = DLQI_QUESTIONS.map((question, i) => {
    const label = '<div class="dlqi-candidate__question">' + (i + 1) + '. ' + escapeText(question) + '</div>';
    if (i === 6) {
      const main = valueFor('extra_dlqi_q7_main');
      const detail = valueFor('extra_dlqi_q7_detail');
      return '<div class="dlqi-candidate__item" data-question="dlqi_q7">' + label +
        '<label>Respuesta<select data-field="extra_dlqi_q7_main" data-dlqi-special="main">' +
        optionHtml(DLQI_Q7_MAIN_OPTIONS, main, 'Sin responder') + '</select></label>' +
        (main === 'No' ? '<label>' + escapeText(globalThis.NexusCuestionarios.dlqi.Q7_DETAIL_TEXT) + '<select data-field="extra_dlqi_q7_detail" data-dlqi-special="detail">' +
          optionHtml(DLQI_Q7_DETAIL_OPTIONS, detail, 'Sin responder') + '</select></label>' : '') +
        '</div>';
    }
    const opts = dlqiOptionsFor(i);
    const k = dlqiKey(i);
    return '<div class="dlqi-candidate__item" data-question="' + k + '">' + label +
      '<label>Respuesta<select data-field="' + k + '">' + optionHtml(opts, valueFor(k), 'Sin responder') + '</select></label></div>';
  }).join('');
  return '<div class="dlqi-candidate"><p class="warning-inline">' + escapeText(DLQI_WARNING) + '</p>' +
    '<div class="dlqi-candidate__list">' + result + '</div>' +
    '<div class="derived"><strong>DLQI · resultado técnico de prueba</strong><span id="dlqiResult">' +
    escapeText(dlqiResultText(dlqiResult(valueFor))) + '</span></div></div>';
}
function updateDlqiStatus() {
  const el = $('#dlqiResult');
  if (el) el.textContent = dlqiResultText(dlqiResult(valueFor));
}
function updateDlqiSpecial() {
  const main = valueFor('extra_dlqi_q7_main');
  let detail = valueFor('extra_dlqi_q7_detail');
  if (main !== 'No' && detail) {
    delete answers()['extra_dlqi_q7_detail'];
    detail = '';
  }
  const composite = dlqiQ7Composite(main, detail);
  if (composite) setField('dlqi_q7', composite, { skipInvalidate: true });
  else if (Object.hasOwn(answers(), 'dlqi_q7')) { delete answers()['dlqi_q7']; updateStatus(); persistSession(); }
}
function renderChipGroup(group) {
  const label = escapeText(group.label);
  let html = '<div class="chip-group" data-chip-group="' + escapeText(group.id) + '"><div class="chip-group__head"><strong>' + label + '</strong>';
  if (group.tipo === 'multiple') {
    const allZero = group.keys.some(k => isConsigned(valueFor(k))) && group.keys.every(k => valueFor(k) === '0');
    html += '<button type="button" class="chip d02-chip-none" data-chip-none="' + escapeText(group.id) + '" aria-pressed="' + String(allZero) + '">' + escapeText(group.ninguna || 'Ninguna') + '</button>';
  }
  html += '</div><div class="chips" role="group" aria-label="' + label + '">';
  if (group.tipo === 'binario') {
    const val = valueFor(group.keys[0]);
    html += '<button type="button" class="chip" data-chip="' + escapeText(group.keys[0]) + '" data-chip-value="1" aria-pressed="' + String(val === '1') + '">Sí</button>' +
      '<button type="button" class="chip" data-chip-no="' + escapeText(group.keys[0]) + '" data-chip-value="0" aria-pressed="' + String(val === '0') + '">No</button>';
  } else {
    for (const key of group.keys) {
      const val = valueFor(key);
      const f = byKey.get(key);
      html += '<button type="button" class="chip" data-chip="' + escapeText(key) + '" aria-pressed="' + String(val === '1') + '"' +
        (val === '0' ? ' data-status="absent"' : '') + ' title="' + (val === '0' ? 'Negativo explícito en este grupo' : 'Seleccionar presencia') + '">' +
        escapeText(f ? f.label : key) + '</button>';
    }
  }
  html += '</div></div>';
  return html;
}
function triStateHtml(fields) {
  if (!fields.length) return '';
  const groups = gruposDeSeccion(fields[0].section);
  return groups.map(renderChipGroup).join('');
}
const habitControls = {
  tabaco: {
    keys: ['desenc_tabaco', 'comorb_tabaquismo'], label: 'Consumo de tabaco',
    status: 'extra_tabaco_situacion', quantity: 'extra_tabaco_cigarrillos_dia', former: 'extra_tabaco_anos_abandono',
  },
  alcohol: {
    keys: ['desenc_alcohol', 'comorb_alcohol'], label: 'Consumo de alcohol',
    status: 'extra_alcohol_situacion', quantity: 'extra_alcohol_bebidas_semana',
  },
};
function habitDetails(section) {
  const related = Object.entries(habitControls).filter(([, c]) => c.keys.some(k =>
    PSO_VALME_FIELDS.some(f => f.key === k && f.section === section) && valueFor(k) === '1'));
  if (!related.length) return '';
  return '<div class="habit-detail-group">' + related.map(([name, c]) => {
    if (section === '03 Comorbilidades' && current.visit === 'primera' &&
        c.keys.some(k => byKey.get(k)?.section === '02 Historia de PsO' && valueFor(k) === '1')) {
      return '<p class="help" data-habit-reference="' + name + '">' + escapeText(c.label) +
        ' · Puedes consultar y editar el detalle en Historia de psoriasis.</p>';
    }
    const status = valueFor(c.status);
    const choices = optionHtml(name === 'tabaco' ? ['Fumador actual', 'Exfumador'] : ['Consumo actual', 'Consumo anterior'], status);
    let html = '<div class="habit-detail"><h4>' + escapeText(c.label) + ' · Datos ampliados</h4>' +
      '<p class="help">Información registrada únicamente si el profesional la consigna. No se calcula exposición ni riesgo.</p>' +
      '<label>Situación declarada<select data-field="' + c.status + '" data-habit-status="' + name + '">' + choices + '</select></label>';
    if (status === 'Fumador actual' || status === 'Consumo actual') {
      html += '<label>' + (name === 'tabaco' ? 'Cigarrillos por día' : 'Bebidas por semana') +
        '<input type="number" min="0" max="10000" step="1" data-field="' + c.quantity + '" value="' + escapeText(valueFor(c.quantity)) + '" placeholder="Sin consignar"></label>';
    } else if (status === 'Exfumador' && c.former) {
      html += '<label>Años desde abandono<input type="number" min="0" max="120" step="0.5" data-field="' + c.former + '" value="' + escapeText(valueFor(c.former)) + '" placeholder="Sin consignar"></label>';
    }
    return html + '</div>';
  }).join('') + '</div>';
}
function clearHabitIfUnmarked(chipKey) {
  const entry = Object.entries(habitControls).find(([, c]) => c.keys.includes(chipKey));
  if (!entry) return true;
  const [, c] = entry;
  if (c.keys.some(key => key !== chipKey && valueFor(key) === '1')) return true;
  const keys = [c.status, c.quantity, c.former].filter(Boolean);
  if (!keys.some(k => isConsigned(valueFor(k)))) return true;
  if (!window.confirm('Al retirar el consumo se eliminarán los detalles adicionales de este borrador. ¿Confirmar?')) return false;
  for (const key of keys) delete answers()[key];
  return true;
}
function zoneSummary() {
  const zones = PSO_VALME_FIELDS.filter(f => f.kind === 'derivado-presentacion');
  const selected = zones.filter(f => valueFor('loc_' + f.key.replace(/^zona_esp_/, '')) === '1');
  return '<p class="note">Zonas especiales: reflejo de localizaciones marcadas por el profesional, no un diagnóstico independiente.</p><div class="chips" aria-label="Zonas especiales">' +
    (selected.length ? selected.map(z => '<span class="tag">' + escapeText(z.label) + '</span>').join('') : '<span class="tag">No se han marcado zonas especiales</span>') + '</div>';
}
function therapyGroups() { return FAMILIAS_TRATAMIENTO.map(f => ({ key: f.key, name: f.name })); }
function therapyLineHtml(visit, family, i) {
  const prefix = visit === 'primera' ? 'tx_primera' : 'tx_seguimiento';
  const drugKey = prefix + '_' + family + '_farmaco_' + i;
  const posKey = prefix + '_' + family + '_posologia_' + i;
  const doseKey = 'extra_' + prefix + '_' + family + '_dosis_' + i;
  const routeKey = 'extra_' + prefix + '_' + family + '_via_' + i;
  const otherKey = 'extra_' + prefix + '_' + family + '_pauta_otra_' + i;
  const relationKey = 'extra_tx_seguimiento_' + family + '_relacion_' + i;
  const inductionKey = 'extra_tx_seguimiento_biologicos_induccion_' + i;
  const relation = visit === 'seguimiento' ? valueFor(relationKey) : '';
  let html = '<div class="therapy-line" data-treatment-line="' + family + '-' + i + '">' +
    '<label>' + (family === 'fototerapia' ? 'Modalidad' : 'Fármaco') + ' ' + i + ' (buscador local DEMO)' +
    '<input type="search" data-field="' + drugKey + '" data-drug-search="1" data-drug-family="' + family +
    '" data-drug-visit="' + visit + '" data-drug-index="' + i + '" value="' + escapeText(valueFor(drugKey)) +
    '" autocomplete="off" placeholder="Escribir para buscar en catálogo local…"></label>' +
    '<ul class="d02-suggestions" data-suggestions-for="' + drugKey + '" role="listbox" aria-label="Sugerencias locales de demostración" hidden></ul>' +
    '<label>Dosis (explícita)<input type="text" data-field="' + doseKey + '" data-treatment-part="dosis" value="' + escapeText(valueFor(doseKey)) + '" autocomplete="off" placeholder="Sin consignar"></label>' +
    '<label>Vía (explícita)<input type="text" data-field="' + routeKey + '" data-treatment-part="via" value="' + escapeText(valueFor(routeKey)) + '" autocomplete="off" placeholder="Sin consignar"></label>' +
    '<label>Pauta (explícita)<input type="text" data-field="' + posKey + '" data-treatment-part="pauta" value="' + escapeText(valueFor(posKey)) + '" autocomplete="off" placeholder="Sin consignar"></label>' +
    '<label>Otra pauta (explícita)<input type="text" data-field="' + otherKey + '" data-treatment-part="otra_pauta" value="' + escapeText(valueFor(otherKey)) + '" autocomplete="off" placeholder="Sin consignar"></label>';
  if (visit === 'seguimiento') {
    html += followupChoiceHtml(relationKey, [
      { value: 'actual_referido', label: 'Actual, referido' },
      { value: 'anterior_referido', label: 'Previo, referido' },
      { value: 'propuesto_no_validado', label: 'Plan / cambio propuesto, no validado' },
    ], 'Relación de la línea con esta visita (declaración explícita)');
    if (family === 'biologicos' && relation === 'propuesto_no_validado') {
      html += '<label class="therapy-induction">Inducción (solo plan/cambio biológico)' +
        '<select data-field="' + inductionKey + '">' + optionHtml(['Sí', 'No'], valueFor(inductionKey)) + '</select></label>';
    }
  }
  return html + '</div>';
}
function renderTherapyBlock(visit) {
  const intro = visit === 'primera'
    ? '<p class="warning-inline">Catálogo local de demostración sin red. El nombre solo identifica. Solo una presentación DEMO explícita de producto ficticio (Ensayo A o Ensayo B) puede proponer dosis y vía única editables, y solo si el campo está vacío o conserva la sugerencia anterior. No se infiere pauta, otra pauta, inducción ni relación.</p>' +
      '<p class="note">Tratamientos previos documentados en esta visita. La inducción no se ofrece en previos.</p>'
    : '<p class="warning-inline">Catálogo local de demostración sin red. El nombre solo identifica. Solo una presentación DEMO explícita de producto ficticio (Ensayo A o Ensayo B) puede proponer dosis y vía única editables, y solo si el campo está vacío o conserva la sugerencia anterior. No se infiere pauta, otra pauta, inducción ni relación.</p>' +
      '<p class="note">Declara expresamente si cada línea es actual, previa o plan/cambio. La inducción solo aparece en una línea biológica de plan/cambio propuesto, nunca en previas.</p>';
  if (visit === 'primera') {
    const groupsHtml = therapyGroups().map(group => {
      const count = slots.get(activeScope() + '|' + group.key) || 1;
      const rows = Array.from({ length: count }, (_, idx) => therapyLineHtml('primera', group.key, idx + 1)).join('');
      const otherKey = 'tx_primera_' + group.key + '_otros';
      return '<div class="therapy-group" data-treatment-family="' + group.key + '"><h3>' + escapeText(group.name) + '</h3>' + rows +
        (count < 3 ? '<button class="more-row" type="button" data-more="' + group.key + '">+ Añadir línea</button>' : '') +
        '<label class="therapy-other">Otros / comentario explícito<input data-field="' + otherKey + '" type="text" value="' + escapeText(valueFor(otherKey)) + '" placeholder="Opcional"></label></div>';
    }).join('');
    return intro + groupsHtml;
  }
  const chosen = followupFamily();
  const familyButtons = therapyGroups().map(g => '<button type="button" class="chip followup-family-chip" data-followup-family="' +
    escapeText(g.key) + '" aria-pressed="' + String(chosen === g.key) + '">' + escapeText(g.name) + '</button>').join('');
  let rows = '';
  const active = therapyGroups().find(g => g.key === chosen);
  if (active) {
    const count = slots.get(activeScope() + '|' + active.key) || 1;
    const lineHtml = Array.from({ length: count }, (_, idx) => therapyLineHtml('seguimiento', active.key, idx + 1)).join('');
    const otherKey = 'tx_seguimiento_' + active.key + '_otros';
    rows = '<div class="followup-therapy-selected"><h3>' + escapeText(active.name) + '</h3>' + lineHtml +
      (count < 3 ? '<button class="more-row" type="button" data-more="' + escapeText(active.key) + '">+ Añadir línea de esta familia</button>' : '') +
      '<label class="followup-other-field">Otros / comentario explícito<input type="text" data-field="' + otherKey + '" value="' + escapeText(valueFor(otherKey)) + '" placeholder="Opcional"></label></div>';
  } else {
    rows = '<p class="followup-no-selection">Elige una familia para documentar alguna línea. Ninguna familia está seleccionada por defecto y la selección no crea un tratamiento.</p>';
  }
  return intro + '<div class="chips followup-family-row" role="group" aria-label="Familia terapéutica para introducir">' + familyButtons + '</div>' + rows;
}
function followupChoiceHtml(key, options, label) {
  const selected = valueFor(key);
  const chips = options.map(o => {
    const v = typeof o === 'string' ? o : o.value;
    const title = typeof o === 'string' ? o : o.label;
    const chosen = selected === v;
    return '<button type="button" class="chip followup-choice" data-choice-field="' + escapeText(key) +
      '" data-choice-value="' + escapeText(v) + '" aria-pressed="' + String(chosen) + '">' + escapeText(title) + '</button>';
  }).join('');
  return '<div class="followup-choice-group" role="group" aria-label="' + escapeText(label) + '">' +
    '<strong class="followup-choice-label">' + escapeText(label) + '</strong>' +
    '<p class="help">Sin selección = sin consignar; pulsa para registrar o retirar una declaración.</p>' +
    '<div class="chips">' + chips + '</div></div>';
}
function followupConsultationHtml(fields) {
  const visible = fields.filter(f => ['fecha_visita', 'procedencia'].includes(f.key));
  return '<p class="followup-intro">Datos de la visita que se está documentando. La historia sintética previa se consulta en el panel de historia y no se precarga automáticamente.</p>' +
    '<div class="fields">' + visible.map(fieldHtml).join('') + '</div>' +
    '<div class="followup-source-note"><strong>Tratamiento actual: solo dato explícito de la última visita</strong>' +
    '<p>Si la historia sintética no trae un tratamiento actual explícito, el campo de cabecera queda vacío. No se busca en una visita más antigua ni en el plan.</p>' +
    '<p id="followupTherapyPreview" class="followup-preview">Todavía no hay líneas terapéuticas registradas en este borrador.</p></div>';
}
function followupTherapyPreviewText() {
  const rows = [];
  for (const family of therapyGroups()) {
    for (let i = 1; i <= 3; i++) {
      const key = 'tx_seguimiento_' + family.key + '_farmaco_' + i;
      const drug = valueFor(key);
      if (!isConsigned(drug)) continue;
      const rel = valueFor('extra_tx_seguimiento_' + family.key + '_relacion_' + i);
      const state = {
        actual_referido: 'actual referido', anterior_referido: 'previo referido',
        propuesto_no_validado: 'plan/cambio propuesto, no validado'
      }[rel] || 'relación sin consignar';
      rows.push(drug + ' (' + state + ')');
    }
  }
  return rows.length ? 'Solo datos de ESTE borrador: ' + rows.join(' · ') : 'Todavía no hay líneas terapéuticas registradas en este borrador.';
}
function updateFollowupTherapyPreview() {
  const el = $('#followupTherapyPreview');
  if (el) el.textContent = followupTherapyPreviewText();
}
function followupSymptomsHtml(fields) {
  const chips = fields.filter(f => f.kind === 'triestado');
  const base = fields.filter(f => ['eva_prurito', 'eva_dolor'].includes(f.key));
  return '<p class="followup-intro">Síntomas manifestados en esta consulta. Los chips usan negativa explícita por grupo; sin interacción queda vacío. EVA 0–10: vacío no es cero; 0 es un valor explícito.</p>' +
    triStateHtml(chips) +
    '<div class="fields followup-symptoms-fields">' + base.map(fieldHtml).join('') + '</div>' +
    '<div class="followup-intensity-grid">' +
    followupChoiceHtml('alteracion_funcional', intensity, 'Alteración funcional declarada') +
    followupChoiceHtml('alteracion_sueno', intensity, 'Alteración del sueño declarada') + '</div>';
}
function followupLocationsHtml(fields) {
  return '<p class="followup-intro">Localizaciones observadas o declaradas EN ESTA visita. Usa «Sin hallazgos» solo si se declara; sin interacción queda vacío.</p>' +
    triStateHtml(fields.filter(f => f.kind === 'triestado')) + '<div id="zoneSummary">' + zoneSummary() + '</div>';
}
function followupPasiHtml(fields) {
  const regions = [['cabeza', 'Cabeza'], ['tronco', 'Tronco'], ['brazos', 'Brazos'], ['piernas', 'Piernas']];
  const html = regions.map(([key, title]) => {
    const metrics = ['eritema', 'induracion', 'escamas', 'area'];
    const controls = metrics.map(metric => {
      const f = fields.find(x => x.key === 'pasi_' + key + '_' + metric);
      if (!f) return '';
      const label = { eritema: 'Eritema', induracion: 'Induración', escamas: 'Descamación', area: 'Extensión' }[metric];
      const choices = metric === 'area' ? [
        { value: '0', text: '0 · 0 %' }, { value: '1', text: '1 · 1–9 %' },
        { value: '2', text: '2 · 10–29 %' }, { value: '3', text: '3 · 30–49 %' },
        { value: '4', text: '4 · 50–69 %' }, { value: '5', text: '5 · 70–89 %' },
        { value: '6', text: '6 · 90–100 %' },
      ] : Array.from({ length: 5 }, (_, i) => String(i));
      return '<label>' + label + '<select data-field="' + escapeText(f.key) + '">' + optionHtml(choices, valueFor(f.key)) + '</select></label>';
    }).join('');
    return '<div class="followup-pasi-region"><h4>' + escapeText(title) + '</h4><div class="followup-pasi-region-grid">' + controls + '</div></div>';
  }).join('');
  const notes = fields.find(f => f.key === 'observaciones_clinicas');
  const nails = fields.filter(f => f.kind === 'triestado');
  return '<p class="followup-intro">Valoración de actividad actual. Consigna solo las medidas examinadas; cero es un valor válido, vacío es pendiente.</p>' +
    '<div class="followup-activity-top">' +
    '<label>BSA (%)<input data-field="bsa" type="number" min="0" max="100" step="0.1" value="' + escapeText(valueFor('bsa')) + '" placeholder="Sin consignar"></label>' +
    '<label>PGA (0–5)<select data-field="pga">' + optionHtml(['0', '1', '2', '3', '4', '5'], valueFor('pga')) + '</select></label></div>' +
    '<div class="derived followup-score"><strong>PASI · total</strong><span id="pasiStatus" data-state="empty" role="status" aria-live="polite">0/16 componentes consignados · sin datos. Sin PASI calculado.</span></div>' +
    '<p class="help">Cálculo automático de demostración solo con 16/16 categorías explícitas, sin imputar ceros. Cabeza 10 %, brazos 20 %, tronco 30 % y piernas 40 %. BSA y PGA no entran en la fórmula. No está homologado para uso clínico ni se guarda en historia.</p>' +
    '<div class="followup-pasi-regions">' + html + '</div>' + triStateHtml(nails) +
    '<div class="fields">' + (notes ? fieldHtml(notes) : '') + '</div>';
}
function followupUnavailableInstrument(title) {
  return '<div class="followup-instrument-blocked" role="note"><strong>' + escapeText(title) + ' no habilitado</strong>' +
    '<p>Los ítems disponibles son marcadores de posición sin enunciado válido. No se puede responder ni obtener puntuación mientras no se aprueben texto, versión, derechos de uso y reglas del instrumento.</p>' +
    '<span class="tag">Pendiente de homogenización clínica</span></div>';
}
function followupDecisionHtml() {
  const adverse = valueFor('seguimiento_efectos_adversos');
  const decision = valueFor('extra_seg_decision_tipo');
  const adherence = followupChoiceHtml('seguimiento_adherencia_categoria', adherences, 'Adherencia descrita en esta visita');
  const effects = followupChoiceHtml('seguimiento_efectos_adversos', [
    { value: '1', label: 'Sí, referidos' }, { value: '0', label: 'No referidos, declarado' },
  ], 'Efectos adversos referidos en esta visita');
  const details = adverse === '1' ? '<label class="followup-conditional-field">Descripción de los efectos referidos<textarea data-field="extra_seg_efectos_adversos_detalle" placeholder="Solo lo declarado">' + escapeText(valueFor('extra_seg_efectos_adversos_detalle')) + '</textarea></label>' : '';
  const decisionChips = followupChoiceHtml('extra_seg_decision_tipo', [
    { value: 'continuidad_explicita', label: 'Continuidad declarada' },
    { value: 'ajuste_declarado', label: 'Ajuste documentado' },
    { value: 'cambio_propuesto', label: 'Cambio propuesto' },
    { value: 'suspension_documentada', label: 'Suspensión documentada' },
  ], 'Decisión registrada expresamente en la visita');
  const followupText = decision ? '<div class="followup-conditional-fields">' +
    '<label>Detalle de la decisión o ajuste<textarea data-field="seguimiento_ajuste_terapeutico" placeholder="No deducir pauta ni acción clínica">' + escapeText(valueFor('seguimiento_ajuste_terapeutico')) + '</textarea></label>' +
    (decision === 'cambio_propuesto' || decision === 'suspension_documentada' ?
      '<label>Motivo documentado<textarea data-field="seguimiento_motivo_cambio" placeholder="Solo causa expresamente referida">' + escapeText(valueFor('seguimiento_motivo_cambio')) + '</textarea></label>' : '') +
    '</div>' : '';
  return '<p class="followup-intro">Revisión terapéutica exclusivamente a partir de lo expresado o evaluado EN ESTA VISITA. Ningún estado se deduce de medicación o cuestionarios.</p>' +
    '<div class="followup-review-grid"><div class="followup-review-panel">' + adherence + '</div>' +
    '<div class="followup-review-panel">' + effects + details + '</div></div>' +
    '<div class="followup-review-panel followup-decision-panel">' + decisionChips + followupText + '</div>' +
    '<p class="warning-inline">Una decisión propuesta no es una solicitud a Farmacia ni un tratamiento validado. Morisky no se muestra como cuestionario respondible: sus ítems aún no están homologados.</p>' +
    followupUnavailableInstrument('Morisky-Green');
}
function followupPlanHtml(fields) {
  const other = fields.filter(f => f.key !== 'proxima_revision');
  return '<p class="followup-intro">Plan consignado explícitamente. Fecha prevista no equivale a cita programada.</p>' +
    '<div class="followup-plan-date"><label>Fecha prevista de revisión (orientativa, sin cita creada)' +
    '<input type="date" data-field="extra_seg_proxima_fecha_prevista" value="' + escapeText(valueFor('extra_seg_proxima_fecha_prevista')) + '"></label>' +
    '<label>Plazo / indicaciones para la próxima revisión' +
    '<textarea data-field="proxima_revision" placeholder="Texto libre de origen Valme, sin programación">' + escapeText(valueFor('proxima_revision')) + '</textarea></label></div>' +
    '<div class="fields">' + other.map(fieldHtml).join('') + '</div>';
}
function renderFollowupSectionContent(key, fields) {
  if (key === '01 Datos de consulta') return followupConsultationHtml(fields);
  if (key === '11 Tratamiento seguimiento') return renderTherapyBlock('seguimiento');
  if (key === '06 Síntomas') return followupSymptomsHtml(fields);
  if (key === '04 Localizaciones') return followupLocationsHtml(fields);
  if (key === '05 Exploración/PASI') return followupPasiHtml(fields);
  if (key === '08 PURE-4') return followupUnavailableInstrument('PURE-4');
  if (key === '12 Seguimiento terapéutico') return followupDecisionHtml();
  if (key === '13 Plan') return followupPlanHtml(fields);
  if (key === '03 Comorbilidades') return '<p class="followup-intro">Revisión opcional de hallazgos. La negativa explícita es un dato; sin interacción queda vacío. La precarga desde historia es separada y revisable.</p>' +
    triStateHtml(fields.filter(f => f.kind === 'triestado')) + habitDetails(key);
  if (key === '09 Derivaciones/plan') return '<p class="followup-intro">Registra únicamente derivaciones realizadas y confirmadas, no sospechas ni recomendaciones automáticas.</p>' +
    triStateHtml(fields.filter(f => f.kind === 'triestado'));
  return '';
}
function renderSection(section) {
  const [key, name] = section;
  const fields = PSO_VALME_FIELDS.filter(f => f.section === key);
  const isTherapy = key === '10 Tratamiento primera visita' || key === '11 Tratamiento seguimiento';
  let body;
  if (current.visit === 'seguimiento' && key !== '07 DLQI') body = renderFollowupSectionContent(key, fields);
  else if (isTherapy) body = renderTherapyBlock(current.visit);
  else if (key === '07 DLQI') body = dlqiQuestionnaire();
  else {
    const chips = fields.filter(f => f.kind === 'triestado');
    const other = fields.filter(f => f.kind !== 'triestado');
    body = triStateHtml(chips);
    if (key === '02 Historia de PsO' || key === '03 Comorbilidades') body += habitDetails(key);
    if (key === '04 Localizaciones') body += '<div id="zoneSummary">' + zoneSummary() + '</div>';
    if (key === '08 PURE-4' || key === '12 Seguimiento terapéutico') body += '<p class="warning-inline">Texto, versión, derechos de uso y puntuación requieren aprobación. Respuestas solo para ilustrar el flujo; no constituyen evaluación clínica.</p>';
    body += '<div class="fields">' + other.map(fieldHtml).join('') + '</div>';
  }
  const shownTitle = current.visit === 'seguimiento' ? (followupTitles[key] || name) : name;
  const defaultOpen = current.visit === 'seguimiento'
    ? ['01 Datos de consulta', '11 Tratamiento seguimiento', '06 Síntomas', '04 Localizaciones'].includes(key)
    : ['01 Datos de consulta', '02 Historia de PsO', '03 Comorbilidades'].includes(key);
  return '<details class="section" data-section="' + escapeText(key) + '"' + (defaultOpen ? ' open' : '') + '>' +
    '<summary><span>' + escapeText(shownTitle) + '</span><i class="fas fa-chevron-down" aria-hidden="true"></i></summary>' +
    '<div class="section-body">' + body + '</div></details>';
}
function suggestionKeys(visit, family, index) {
  const prefix = visit === 'primera' ? 'tx_primera' : 'tx_seguimiento';
  return {
    drugKey: prefix + '_' + family + '_farmaco_' + index,
    doseKey: 'extra_' + prefix + '_' + family + '_dosis_' + index,
    routeKey: 'extra_' + prefix + '_' + family + '_via_' + index
  };
}
function clearSuggestionForDrugField(drugKey, visit, family, index) {
  const keys = suggestionKeys(visit, family, index);
  const prevDose = current.suggestions[keys.doseKey] || '';
  const prevRoute = current.suggestions[keys.routeKey] || '';
  if (prevDose && valueFor(keys.doseKey) === prevDose) {
    const el = document.querySelector('[data-field="' + keys.doseKey + '"]');
    if (el) el.value = '';
    if (Object.hasOwn(answers(), keys.doseKey)) delete answers()[keys.doseKey];
  }
  if (prevRoute && valueFor(keys.routeKey) === prevRoute) {
    const el = document.querySelector('[data-field="' + keys.routeKey + '"]');
    if (el) el.value = '';
    if (Object.hasOwn(answers(), keys.routeKey)) delete answers()[keys.routeKey];
  }
  delete current.suggestions[keys.doseKey];
  delete current.suggestions[keys.routeKey];
}
function renderDrugSuggestions(input) {
  const key = input.dataset.field;
  const list = document.querySelector('[data-suggestions-for="' + key + '"]');
  if (!list) return;
  const family = input.dataset.drugFamily;
  const visit = input.dataset.drugVisit;
  const index = input.dataset.drugIndex;
  const query = input.value;
  const results = buscarDemoTratamientos(family, query);
  list.replaceChildren();
  if (!results.length) { list.hidden = true; return; }
  for (const result of results) {
    const li = makeEl('li');
    const btn = makeEl('button', 'd02-suggestion', '');
    btn.type = 'button';
    btn.setAttribute('role', 'option');
    const main = makeEl('span', 'd02-suggestion__name', result.nombre + ' (DEMO)');
    btn.append(main);
    if (result.presentacionId) {
      const detail = makeEl('span', 'd02-suggestion__detail',
        'Presentación explícita DEMO: ' + result.presentacionEtiqueta +
        (result.dosis ? ' · propuesta editable: ' + result.dosis : '') +
        (result.vias.length === 1 ? ' · vía única: ' + result.vias[0] : ' · vía múltiple: no se propone'));
      btn.append(detail);
    } else {
      btn.append(makeEl('span', 'd02-suggestion__detail', 'Solo nombre identificador; sin presentación DEMO ni propuesta de dosis/vía.'));
    }
    btn.addEventListener('click', () => {
      const keys = suggestionKeys(visit, family, index);
      const prop = propuestaDesdeResultado(result);
      const aplica = window.NexusBuscadorFarmacos && typeof window.NexusBuscadorFarmacos.debeAplicarPropuesta === 'function'
        ? window.NexusBuscadorFarmacos.debeAplicarPropuesta
        : (actual, anterior) => { const v = String(actual || '').trim(); return !v || v === '—' || v === String(anterior || '').trim(); };
      const prevDose = current.suggestions[keys.doseKey] || '';
      const prevRoute = current.suggestions[keys.routeKey] || '';
      const actualDose = valueFor(keys.doseKey);
      const actualRoute = valueFor(keys.routeKey);
      const canReplaceDose = aplica(actualDose, prevDose);
      const canReplaceRoute = aplica(actualRoute, prevRoute);
      setField(keys.drugKey, result.nombre, { skipInvalidate: true });
      input.value = result.nombre;
      if (prop && prop.dosis) {
        if (canReplaceDose) {
          setField(keys.doseKey, prop.dosis, { skipInvalidate: true });
          current.suggestions[keys.doseKey] = prop.dosis;
          const doseEl = document.querySelector('[data-field="' + keys.doseKey + '"]');
          if (doseEl) doseEl.value = prop.dosis;
        }
      } else if (prevDose && actualDose === prevDose) {
        setField(keys.doseKey, '', { skipInvalidate: true });
        const doseEl = document.querySelector('[data-field="' + keys.doseKey + '"]');
        if (doseEl) doseEl.value = '';
        delete current.suggestions[keys.doseKey];
      }
      if (prop && prop.via) {
        if (canReplaceRoute) {
          setField(keys.routeKey, prop.via, { skipInvalidate: true });
          current.suggestions[keys.routeKey] = prop.via;
          const routeEl = document.querySelector('[data-field="' + keys.routeKey + '"]');
          if (routeEl) routeEl.value = prop.via;
        }
      } else if (prevRoute && actualRoute === prevRoute) {
        setField(keys.routeKey, '', { skipInvalidate: true });
        const routeEl = document.querySelector('[data-field="' + keys.routeKey + '"]');
        if (routeEl) routeEl.value = '';
        delete current.suggestions[keys.routeKey];
      }
      list.hidden = true;
      markEdited();
      updateStatus();
      persistSession();
      input.focus();
    });
    li.append(btn);
    list.append(li);
  }
  list.hidden = false;
}
function refreshZoneSummary() {
  const zone = document.getElementById('zoneSummary');
  if (zone) zone.innerHTML = zoneSummary();
}
function applyGroupChanges(nextMap) {
  const prospective = { ...answers() };
  for (const [k, v] of Object.entries(nextMap)) {
    if (v === '') delete prospective[k]; else prospective[k] = v;
  }
  for (const [name, c] of Object.entries(habitControls)) {
    const hadPositive = c.keys.some(k => valueFor(k) === '1');
    const willPositive = c.keys.some(k => prospective[k] === '1');
    const detailKeys = [c.status, c.quantity, c.former].filter(Boolean);
    if (hadPositive && !willPositive && detailKeys.some(k => isConsigned(prospective[k]))) {
      if (!window.confirm('Al retirar el consumo de ' + c.label.toLowerCase() + ' se eliminarán sus datos ampliados de este borrador. ¿Confirmar?')) return false;
      for (const dk of detailKeys) delete prospective[dk];
    }
  }
  const store = answers();
  for (const k of Object.keys(store)) delete store[k];
  Object.assign(store, prospective);
  for (const k of Object.keys(nextMap)) if (current.prefills[k]) delete current.prefills[k];
  markEdited();
  updateStatus();
  persistSession();
  render(true);
  return true;
}
function handleChipClick(key, isNo = false) {
  if (!current.activeVisitId) return;
  const group = grupoDeClave(key);
  if (!group) return;
  const next = {};
  if (group.tipo === 'binario') {
    const currentVal = valueFor(key);
    const target = isNo ? '0' : '1';
    next[key] = currentVal === target ? '' : target;
  } else {
    const val = valueFor(key);
    if (val === '1') {
      const others = group.keys.filter(k => k !== key && valueFor(k) === '1');
      if (others.length) {
        next[key] = '0';
      } else {
        for (const k of group.keys) next[k] = '';
      }
    } else {
      for (const k of group.keys) next[k] = k === key ? '1' : (valueFor(k) === '1' ? '1' : '0');
    }
  }
  applyGroupChanges(next);
}
function handleNoneClick(groupId) {
  for (const groups of Object.values(GRUPOS_CHIPS)) {
    const group = groups.find(g => g.id === groupId);
    if (!group) continue;
    const allZero = group.keys.some(k => isConsigned(valueFor(k))) && group.keys.every(k => valueFor(k) === '0');
    const next = {};
    for (const k of group.keys) next[k] = allZero ? '' : '0';
    applyGroupChanges(next);
    return;
  }
}
function bind() {
  $$('[data-followup-family]').forEach(el => el.addEventListener('click', () => {
    const chosen = el.dataset.followupFamily;
    setFollowupFamily(chosen === followupFamily() ? '' : chosen);
    invalidateExport();
    persistSession();
    render(true);
    const next = document.querySelector('[data-followup-family="' + followupFamily() + '"]');
    if (next) next.focus();
  }));
  $$('[data-choice-field]').forEach(el => el.addEventListener('click', () => {
    const key = el.dataset.choiceField;
    const old = valueFor(key);
    const next = old === el.dataset.choiceValue ? '' : el.dataset.choiceValue;
    if (key === 'seguimiento_efectos_adversos' && old === '1' && next !== '1' &&
        isConsigned(valueFor('extra_seg_efectos_adversos_detalle'))) {
      if (!window.confirm('Este cambio eliminará la descripción de efectos adversos de este borrador. ¿Confirmas?')) return;
      delete answers()['extra_seg_efectos_adversos_detalle'];
    }
    if (key === 'extra_seg_decision_tipo' && old !== next) {
      const extras = ['seguimiento_ajuste_terapeutico', 'seguimiento_motivo_cambio'];
      if (extras.some(k => isConsigned(valueFor(k)))) {
        if (!window.confirm('Este cambio eliminará los detalles de la decisión anterior del borrador. ¿Confirmas?')) return;
        extras.forEach(k => delete answers()[k]);
      }
    }
    if (key.startsWith('extra_tx_seguimiento_') && key.includes('_relacion_')) {
      const suffix = key.split('_relacion_')[1];
      const inductionKey = 'extra_tx_seguimiento_biologicos_induccion_' + suffix;
      if (next !== 'propuesto_no_validado' && Object.hasOwn(answers(), inductionKey)) delete answers()[inductionKey];
    }
    setField(key, next);
    render(true);
    const nextEl = Array.from(document.querySelectorAll('[data-choice-field]')).find(x =>
      x.dataset.choiceField === key && x.dataset.choiceValue === el.dataset.choiceValue);
    if (nextEl) nextEl.focus();
  }));
  $$('[data-chip]').forEach(el => el.addEventListener('click', () => {
    const key = el.dataset.chip;
    if (!clearHabitIfUnmarked(key)) return;
    handleChipClick(key, false);
  }));
  $$('[data-chip-no]').forEach(el => el.addEventListener('click', () => {
    const key = el.dataset.chipNo;
    if (!clearHabitIfUnmarked(key)) return;
    handleChipClick(key, true);
  }));
  $$('[data-chip-none]').forEach(el => el.addEventListener('click', () => handleNoneClick(el.dataset.chipNone)));
  $$('#clinicalSections [data-field]').forEach(el => {
    const eventType = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ? 'input' : 'change';
    el.addEventListener(eventType, () => {
      if (el.dataset.habitStatus) {
        const control = habitControls[el.dataset.habitStatus];
        const old = valueFor(control.status), next = el.value;
        const obsolete = [(next === 'Fumador actual' || next === 'Consumo actual') ? control.former : control.quantity].filter(Boolean);
        if (next !== old && obsolete.some(key => isConsigned(valueFor(key)))) {
          if (!window.confirm('El cambio de situación eliminará el detalle anterior incompatible (cantidad o años desde abandono). ¿Confirmar?')) {
            el.value = old; return;
          }
          for (const key of obsolete) delete answers()[key];
        }
        setField(el.dataset.field, next);
        render(true);
        return;
      }
      if (el.dataset.dlqiSpecial) {
        setField(el.dataset.field, el.value);
        if (el.dataset.dlqiSpecial === 'main' && el.value !== 'No') delete answers()['extra_dlqi_q7_detail'];
        updateDlqiSpecial();
        updateDlqiStatus();
        markEdited();
        updateStatus();
        persistSession();
        render(true);
        return;
      }
      if (el.dataset.drugSearch) {
        setField(el.dataset.field, el.value);
        clearSuggestionForDrugField(el.dataset.field, el.dataset.drugVisit, el.dataset.drugFamily, el.dataset.drugIndex);
        markEdited();
        updateStatus();
        persistSession();
        renderDrugSuggestions(el);
        return;
      }
      setField(el.dataset.field, el.value);
      if (el.dataset.field.startsWith('pasi_')) updatePasiStatus();
    });
  });
  $$('[data-more]').forEach(el => el.addEventListener('click', () => {
    const key = activeScope() + '|' + el.dataset.more;
    slots.set(key, Math.min(3, (slots.get(key) || 1) + 1));
    persistSession();
    render(true);
  }));
}
function identityBlocked() {
  return !current.turn || !current.patient || $('#patientCip').value.trim().toUpperCase() !== current.patient;
}
function canBuildRow() {
  return Boolean(current.turn && current.activeVisitId && current.patient && current.pathology === 'pso' &&
    fechaIsoValida(valueFor('fecha_visita')) && /^DEMO-[A-Z0-9-]{3,24}$/.test(current.patient));
}
function currentSignature() {
  return huella(jsonCanonico({
    turno: current.turn, patient: current.patient, patientName: current.patientName,
    patientSex: current.patientSex, birthDate: current.birthDate, pathology: current.pathology,
    visit: current.visit, activeVisitId: current.activeVisitId,
    date: valueFor('fecha_visita'), answers: cleanAnswersCopy(), prefills: current.prefills
  }));
}
function updateExportButtons() {
  const blocked = identityBlocked();
  const inVisit = current.view === 'visit' && current.pathology === 'pso' && Boolean(current.activeVisitId) && Boolean(current.patient);
  const sig = inVisit ? currentSignature() : '';
  const txt = $('#d02Txt'), row = $('#d02Row'), txtConfirm = $('#d02TxtConfirm'), rowConfirm = $('#d02RowConfirm');
  const restore = $('#d02Restore'), input = $('#d02Input');
  if (txt) txt.disabled = blocked || !inVisit;
  if (restore) restore.disabled = blocked || !inVisit;
  if (input) input.disabled = blocked || !inVisit;
  if (txtConfirm) {
    const show = Boolean(noteState.text && !noteState.confirmed && noteState.signature === sig);
    txtConfirm.hidden = !show;
    txtConfirm.disabled = blocked || !show;
  }
  if (row) row.disabled = blocked || !inVisit || !noteState.confirmed || noteState.signature !== sig || !canBuildRow();
  if (rowConfirm) {
    const show = Boolean(rowPending && rowPending.signature === sig);
    rowConfirm.hidden = !show;
    rowConfirm.disabled = blocked || !show;
  }
  const reviewFH = $('#reviewFH'), bottomFH = $('#bottomFH');
  const fhBlocked = blocked || !current.activeVisitId || current.pathology !== 'pso' || current.view !== 'visit';
  if (reviewFH) reviewFH.disabled = current.visit === 'multidisciplinar' || (current.pathology==='hs' ? blocked : fhBlocked);
  if (bottomFH) bottomFH.disabled = fhBlocked;
  if (noteState.confirmed && noteState.signature === sig && inVisit && !fechaIsoValida(valueFor('fecha_visita'))) {
    const status = $('#d02ExportStatus');
    if (status && !status.textContent) status.textContent = 'Indica una fecha de visita válida (AAAA-MM-DD) para poder copiar la fila.';
  }
}
function applyIdentityLock() {
  const blocked = identityBlocked();
  const turnOnlyBlocked = !current.turn;
  controlarHS(blocked);
  $('#secondaryDx').disabled = $('#dxStatus').disabled = blocked || !current.pathology;
  for (const id of ['#visitDate', '#birthDate', '#patientName', '#patientSex', '#pathology', '#patientNav']) {
    const el = $(id);
    if (el) el.disabled = blocked || turnOnlyBlocked || (id==='#pathology' && current.visit === 'multidisciplinar');
  }
  const form = $('#visitForm');
  if (form) form.inert = blocked || turnOnlyBlocked;
  const reviewFH = $('#reviewFH');
  if (reviewFH) reviewFH.disabled = blocked || turnOnlyBlocked || !current.activeVisitId || current.pathology !== 'pso';
  updateExportButtons();
}
function maybeUpdateCipDecision() {
  const input = $('#patientCip');
  const panel = $('#d02CipDecision');
  const text = $('#d02CipDecisionText');
  const rectify = $('#d02CipRectify');
  const discard = $('#d02CipDiscard');
  if (!panel || !input) return;
  const typed = input.value.trim().toUpperCase();
  const differs = Boolean(current.patient) && typed !== current.patient;
  panel.hidden = !differs;
  if (!differs) return;
  const valid = /^DEMO-[A-Z0-9-]{3,24}$/.test(typed);
  if (rectify) rectify.disabled = !valid || current.pathology === 'hs';
  if (discard) discard.disabled = !valid;
  if(text&&current.pathology==='hs'){
    text.textContent='Cambio de CIP pendiente. El histórico de HS está vinculado a la identidad actual. Cancela o descarta para iniciar otra persona.';return;
  }
  if (text) text.textContent = 'CIP distinto del paciente actual (' + current.patient + ' → ' + (typed || 'vacío') +
    '). La edición, la nota, la fila y la revisión FH están bloqueadas. ' +
    (valid ? 'Elige cancelar, rectificar el CIP de la misma persona o descartar e iniciar otra persona.'
      : 'Solo se admiten CIP sintéticos DEMO-. Corrige el valor o cancela el cambio.');
}
function updateHistoryPanel() {
  const panel = $('#d02HistoryPanel');
  const content = $('#d02HistoryContent');
  if (!panel || !content) return;
  const show = current.view === 'visit' && current.visit === 'seguimiento' &&
    current.pathology === 'pso' && Boolean(current.activeVisitId);
  panel.classList.toggle('hidden', !show);
  const txCurrent = $('#txCurrent');
  const txStart = $('#txStart');
  if (!show) {
    content.replaceChildren();
    if (txCurrent) txCurrent.value = '';
    if (txStart) txStart.value = '';
    return;
  }
  content.replaceChildren();
  const hist = historiaSinteticaPara(current.patient, current.pathology, current.visit);
  if (txCurrent) txCurrent.value = tratamientoActualExplicito(hist);
  if (txStart) txStart.value = fechaInicioTratamientoExplicita(hist);
  if (!hist) {
    content.append(makeEl('p', 'd02-history__vacio', 'Sin antecedentes sintéticos previos para ' + current.patient + '; captura manual.'));
    return;
  }
  const prov = makeEl('p', 'd02-history__fuente');
  prov.textContent = hist.provenance + ' Fuente: ' + hist.source + ' · ' + hist.sourceId + ' · fecha clínica ' + hist.date + '.';
  content.append(prov);
  const sep = makeEl('p', 'd02-history__separacion', 'Antecedentes separados (solo lectura; no son respuestas actuales y no se arrastran):');
  content.append(sep);
  const list = makeEl('ul', 'd02-history__antecedentes');
  for (const [key, value] of Object.entries(hist.antecedents || {})) {
    const li = makeEl('li');
    const label = byKey.get(key)?.label || claveEtiqueta(key);
    li.textContent = label + ': ' + (value === '1' ? 'Sí' : value === '0' ? 'No' : value);
    list.append(li);
  }
  content.append(list);
  const note = makeEl('p', 'd02-history__nota', 'La historia no arrastra mediciones ni decisiones. La precarga revisable solo puede aplicar las casillas marcadas abajo; el resto de grupos permanece intacto y nunca se sobrescriben datos existentes.');
  content.append(note);
  const dateOk = fechaVisitaPosterior(valueFor('fecha_visita'), hist.date);
  if (!fechaIsoValida(valueFor('fecha_visita'))) {
    content.append(makeEl('p', 'd02-history__aviso', 'Indica una fecha de visita posterior a ' + hist.date + ' para ofrecer la precarga revisable. No se ha aplicado ningún dato.'));
    return;
  }
  if (!dateOk) {
    content.append(makeEl('p', 'd02-history__aviso', 'La fecha de visita no es posterior a ' + hist.date + '; no se ofrece precarga de historia. No se introducen datos futuros.'));
    return;
  }
  const prefillTitle = makeEl('h3', 'd02-history__subtitulo', 'Precarga revisable explícita (solo si la aceptas)');
  content.append(prefillTitle);
  const form = makeEl('div', 'd02-history__prefill');
  let available = 0;
  for (const field of CAMPOS_PRECARGA_AUTORIZADOS) {
    const value = hist.prefill[field];
    if (!Object.hasOwn(hist.prefill, field)) continue;
    const currentVal = valueFor(field);
    const canApply = currentVal === '';
    const row = makeEl('label', 'd02-history__check');
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.id = 'd02Prefill_' + field;
    cb.dataset.prefillField = field;
    cb.disabled = !canApply;
    if (!canApply) prefillSelected.delete(field);
    cb.checked = canApply && prefillSelected.has(field);
    const text = hist.prefillNotes?.[field] || (claveEtiqueta(field) + ': ' + (value === '1' ? 'presente' : value));
    row.append(cb, document.createTextNode(' ' + text + (canApply ? ' [se aplicará solo si lo marcas]' : ' [ya tiene valor: no se pisa]')));
    form.append(row);
    if (canApply) available++;
  }
  const btn = makeEl('button', 'nx-boton nx-boton--secundario d02-history__aplicar', 'Aplicar precarga seleccionada');
  btn.type = 'button'; btn.id = 'd02ApplyPrefill';
  btn.disabled = !CAMPOS_PRECARGA_AUTORIZADOS.some(f => prefillSelected.has(f) && Object.hasOwn(hist.prefill, f) && valueFor(f) === '');
  form.append(btn);
  content.append(form);
  const status = makeEl('p', 'd02-history__estado');
  status.id = 'd02PrefillStatus';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = available ? 'Ninguna casilla precargada por defecto. Marca solo lo que quieras revisar y aplicar.' :
    'Los campos autorizados ya tienen valor en esta visita; la precarga no pisa datos ni borrador.';
  content.append(status);
}
function applySelectedPrefill() {
  const hist = historiaSinteticaPara(current.patient, current.pathology, current.visit);
  if (!hist) return;
  if (!fechaVisitaPosterior(valueFor('fecha_visita'), hist.date)) return;
  const checked = $$('#d02HistoryContent input[data-prefill-field]:checked').filter(el => !el.disabled);
  if (!checked.length) {
    const st = $('#d02PrefillStatus'); if (st) st.textContent = 'Marca al menos un campo para aplicar la precarga revisable.';
    return;
  }
  let applied = 0;
  for (const cb of checked) {
    const field = cb.dataset.prefillField;
    if (!CAMPOS_PRECARGA_AUTORIZADOS.includes(field)) continue;
    if (valueFor(field) !== '') continue;
    const raw = hist.prefill[field];
    if (!isConsigned(raw)) continue;
    answers()[field] = String(raw);
    current.prefills[field] = { source: hist.source, sourceId: hist.sourceId, date: hist.date };
    applied++;
  }
  if (!applied) return;
  if (applied) prefillSelected = new Set();
  markEdited();
  updateStatus();
  persistSession();
  render(true);
  const st = $('#d02PrefillStatus');
  if (st) st.textContent = 'Precarga aplicada solo a ' + applied + ' campo(s) seleccionado(s); los demás grupos permanecen intactos.';
}
function reconcilePrefillWithDate() {
  const date = valueFor('fecha_visita');
  const hist = historiaSinteticaPara(current.patient, current.pathology, current.visit);
  let removed = false;
  for (const [field, p] of Object.entries({ ...current.prefills })) {
    if (fechaIsoValida(date) && fechaVisitaPosterior(date, p.date)) continue;
    const expected = hist?.prefill?.[field];
    if (isConsigned(valueFor(field)) && String(valueFor(field)) === String(expected)) {
      delete answers()[field];
      removed = true;
    }
    delete current.prefills[field];
  }
  if (removed) {
    const status = $('#d02ExportStatus');
    if (status) status.textContent = 'Se retiraron datos precargados de una historia posterior a la nueva fecha de visita.';
    syncDraftToRegistry();
    updateStatus();
    render(true);
  }
}
function render(preserveOpen = false) {
  const conjunta = current.view === 'visit' && current.visit === 'multidisciplinar';
  if (conjunta && current.patient && current.turn) current.pathology='hs';
  $('.dv-pharmacy').hidden=conjunta;
  const screen = current.view === 'visit' ? current.visit : current.view;
  if (screen !== lastScreen) {
    lastScreen = screen;
    const firstSheet = $('#firstSheet'), followSheet = $('#followSheet');
    if (firstSheet) firstSheet.media = screen === 'primera' || conjunta ? 'all' : 'not all';
    if (followSheet) followSheet.media = screen === 'seguimiento' ? 'all' : 'not all';
    window.scrollTo(0, 0);
    const content = $('.nx-marco__contenido'); if (content) content.scrollTop = 0;
  }
  syncTurnUI();
  const home = $('#homeView'), visit = $('#visitView'), dash = $('#patientDashboardView');
  if (home) home.classList.toggle('hidden', current.view !== 'home');
  if (visit) visit.classList.toggle('hidden', current.view !== 'visit');
  if (dash) dash.classList.toggle('hidden', current.view !== 'patient');
  $$('[data-view]').forEach(btn => {
    const on = btn.dataset.view === current.view;
    btn.classList.toggle('active', on);
    if (on) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
  });
  $$('[data-visit]').forEach(btn => {
    const on = current.view === 'visit' && btn.dataset.visit === current.visit;
    btn.classList.toggle('active', on);
    if (on) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
  });
  const patientNav = $('#patientNav');
  if (patientNav) {
    patientNav.disabled = !current.patient;
    const small = patientNav.querySelector('small');
    if (small) small.textContent = current.patient ? 'Resumen sintético' : 'Selecciona primero un CIP';
  }
  if (current.view === 'patient') renderPatientDashboard();
  const form = $('#visitForm'), empty = $('#emptyState');
  const esHS = current.pathology==='hs' && current.view==='visit' && current.turn && current.patient;
  $('#dvDisease').textContent=esHS?'Hidradenitis supurativa':current.pathology==='pso'?'Psoriasis':'Dermatología';
  const codigo = window.FarmaciaCodigosPatologia.buscar(esHS?'Hidradenitis supurativa':current.pathology==='pso'?'Psoriasis':'');
  $('#dxCode').textContent=codigo?'CIE-10 · '+codigo.cie10+' · '+codigo.ses:'';
  $('#patientName').readOnly=Boolean(esHS && (conjunta || current.visit==='seguimiento') && fixturePatientRecord(current.patient)?.name);
  if (!esHS) limpiarHS();
  let ready = Boolean(current.turn) && Boolean(current.patient) && current.pathology === 'pso';
  if (ready && current.view === 'visit') ready = ensureActiveDraft();
  else if (current.activeVisitId && current.view !== 'visit') {
    discardCurrentVisit({ keepPatient: current.view === 'patient', persist: true });
    ready = false;
  }
  if (form) form.classList.toggle('hidden', !ready);
  if (empty) empty.classList.toggle('hidden', Boolean(ready));
  const followup = current.visit === 'seguimiento';
  if (visit) visit.classList.toggle('visit--followup', followup);
  const visitTitle = $('#visitTitle'); if (visitTitle) visitTitle.textContent = conjunta ? 'Consulta multidisciplinar de HS' : followup ? 'Visita de seguimiento' : 'Primera visita';
  if (ready) {
    $('#patientCip').value = current.patient;
    $('#patientName').value = current.patientName;
    $('#patientSex').value = current.patientSex;
    $('#birthDate').value = current.birthDate;
    $('#visitDate').value = valueFor('fecha_visita');
    $('#pathology').value = current.pathology;
    $('#dxTitle').textContent = (conjunta || followup) ? 'Diagnóstico' : 'Sospecha diagnóstica';
    $('#dxIcon').className = followup ? 'fas fa-notes-medical' : 'fas fa-stethoscope';
    $('#visitSubtitle').textContent = 'Borrador local de esta pestaña; no es historia clínica.';
  } else {
    $('#dxTitle').textContent = (conjunta || followup) ? 'Diagnóstico' : 'Sospecha diagnóstica';
    $('#dxIcon').className = followup ? 'fas fa-notes-medical' : 'fas fa-stethoscope';
    $('#visitSubtitle').textContent = conjunta ? 'Busca un CIP ficticio para iniciar el registro de HS.' : followup ? 'Seleccione diagnóstico para adaptar el formulario' : 'Seleccione sospecha diagnóstica para adaptar el formulario';
  }
  $$('.dv-follow').forEach(el => { el.hidden = !followup; });
  $('#emptyStateTitle').textContent = current.patient ? 'Selecciona la patología de esta visita' : 'Busca un paciente de prueba';
  $('#emptyStateHint').textContent = draftNotice || (current.patient ? 'El formulario se adaptará a tu selección.' : 'Introduce un CIP ficticio en el campo superior y pulsa Buscar.');
  $('#visitSummaryHeading').textContent = followup ? 'Seguimiento de Psoriasis' : 'Formulario de Psoriasis';
  $('#visitSummaryHint').textContent = followup
    ? 'Exploración, síntomas, instrumentos candidatos, tratamiento y evolución de esta visita. La historia sintética previa se consulta aparte.'
    : 'Secciones plegables adaptadas a controles de selección rápida. Sin historia clínica conectada.';
  const followupContext = $('#followupContext');
  if (followupContext) followupContext.classList.toggle('hidden', !followup || !ready || current.view !== 'visit');
  applyIdentityLock();
  updateHistoryPanel();
  if (esHS) {
    empty.classList.add('hidden');
    $('#patientCip').value=current.patient;
    $('#patientName').value=current.patientName;
    $('#patientSex').value=current.patientSex;
    $('#birthDate').value=current.birthDate;
    $('#pathology').value='hs';
    $('#visitSubtitle').textContent='Borrador de HS en esta pestaña · Solo datos sintéticos';
    montarHS(current,persistSession);
    applyIdentityLock();
    return;
  }
  if (current.view !== 'visit' || !ready) {
    updateExportButtons();
    return;
  }
  const followupStatus = $('#followupContextStatus');
  if (followup && followupStatus) {
    followupStatus.textContent = historiaSinteticaPara(current.patient, current.pathology, current.visit)
      ? 'Historia sintética previa disponible en el panel de historia; la precarga revisable solo se aplica si la marcas y la fecha de visita es posterior.'
      : 'Sin antecedentes sintéticos previos para este paciente; captura manual.';
  }
  const opened = preserveOpen ? new Set($$('.section[open]').map(x => x.dataset.section)) : null;
  const selected = followup
    ? followupSections.map(key => sections.find(([sectionKey]) => sectionKey === key)).filter(Boolean)
    : sections.filter(([key]) => !['11 Tratamiento seguimiento', '12 Seguimiento terapéutico'].includes(key));
  $('#clinicalSections').innerHTML = selected.map(renderSection).join('');
  if (opened) $$('.section').forEach(el => { el.open = opened.has(el.dataset.section); });
  if (followup) { updateFollowupTherapyPreview(); updatePasiStatus(); }
  updateDlqiStatus();
  bind();
  updateStatus();
  persistSession();
}
function renderPatientDashboard() {
  $('#dashboardPatientId').textContent = current.patient || 'Sin paciente';
  $('#dashboardDraftCounts').textContent = 'Sin visitas guardadas ni historia clínica conectada. El borrador de esta pestaña no se presenta como historia.';
}
const overlay = $('#quickViewOverlay');
let lastSearchTrigger = null;
function closeQuickView() {
  if (!overlay || overlay.classList.contains('hidden')) return;
  overlay.classList.add('hidden');
  document.body.classList.remove('quick-view-open');
  lastSearchTrigger?.focus();
}
function openQuickView(patientId, trigger) {
  const id = String(patientId || '').trim().toUpperCase();
  lastSearchTrigger = trigger || null;
  const known = DEMO_PATIENTS.has(id);
  $('#quickViewTitle').textContent = known ? 'Vista rápida · ' + id : 'Paciente no encontrado';
  if (!known) {
    const canStart = /^DEMO-[A-Z0-9-]{3,24}$/.test(id);
    $('#quickViewContent').innerHTML = '<div class="quick-view-empty-card"><h3>No hay ficha en los datos sintéticos</h3>' +
      (canStart ? '<p>El CIP de prueba no tiene ficha. Puedes preparar su <strong>Primera Visita</strong> sin crear una historia clínica real.</p>' +
        '<button type="button" class="action-btn action-primary" data-quick-action="create">Iniciar Primera Visita (CIP de prueba)</button>' +
        '<p>El siguiente paso será introducir nombre, apellidos, sexo y seleccionar la patología.</p>' :
        '<p>Este entorno solo admite CIP sintéticos con formato DEMO-..., por ejemplo DEMO-PRUEBA-123. No introduzcas identificadores reales.</p>') +
      '</div>';
    if (canStart) $('#quickViewContent').querySelector('[data-quick-action="create"]').addEventListener('click', () => {
      closeQuickView();
      if (!selectVisit('primera')) return;
      $('#patientCip').value = id;
      lookupCip();
    });
  } else {
    if (!selectPatient(id)) return;
    if (current.view === 'home') $('#homeSearch').value = id;
    $('#quickViewContent').innerHTML =
      '<div class="quick-view-summary-card"><div><span class="eyebrow">Paciente ficticio</span><h3>' + escapeText(DEMO_PATIENTS.get(id).name || 'Paciente sin nombre') + '</h3><p><strong>CIP demo:</strong> ' + escapeText(id) + '</p><p><strong>Patología registrada:</strong> No consta · <strong>Última visita:</strong> No consta</p></div><button type="button" class="action-btn action-primary" data-quick-action="patient">Ver resumen del paciente</button></div>' +
      '<div class="quick-view-two-col"><div class="quick-view-panel-card"><h3>Resumen clínico</h3><p>Sin historia conectada ni tratamiento activo verificado. El borrador de esta pestaña no es historia clínica.</p></div>' +
      '<div class="quick-view-panel-card"><h3>Índices clínicos</h3><div class="metric-grid"><div>PASI<strong>No evaluable</strong></div><div>BSA<strong>No evaluable</strong></div><div>PGA<strong>No evaluable</strong></div><div>DLQI<strong>No evaluable</strong></div></div><p class="help">Puntuaciones pendientes de homologación clínica.</p></div></div>' +
      '<div class="quick-view-panel-card"><h3>Acciones rápidas</h3><div class="quick-view-actions"><button type="button" class="action-btn action-primary" data-quick-action="primera">Abrir Primera Visita</button><button type="button" class="action-btn action-secondary" data-quick-action="seguimiento">Abrir Seguimiento</button></div><p class="help">Las acciones no crean ni guardan actos clínicos.</p></div>';
    $('#quickViewContent').querySelectorAll('[data-quick-action]').forEach(btn => btn.addEventListener('click', () => {
      const action = btn.dataset.quickAction;
      closeQuickView();
      if (action === 'patient') activateView('patient');
      else selectVisit(action);
    }));
  }
  overlay.classList.remove('hidden');
  document.body.classList.add('quick-view-open');
  overlay.querySelector('[role="dialog"]').focus();
}
function runSearch(input, trigger) { openQuickView(input.value, trigger); }
function selectPatient(id) {
  const normalized = /^DEMO-[A-Z0-9-]{3,24}$/.test(id) ? id : '';
  if (current.patient !== normalized) {
    if (!confirmDiscardVisit()) {
      $('#patientCip').value = current.patient;
      applyIdentityLock();
      maybeUpdateCipDecision();
      $('#cipStatus').textContent = 'Cambio cancelado. Se conserva la visita actual.';
      return false;
    }
    discardCurrentVisit({ persist: false });
    current.patient = normalized;
    if (normalized && !DEMO_PATIENTS.has(normalized)) DEMO_PATIENTS.set(normalized, { name: '', sex: '' });
    current.pathology = '';
    current.patientName = DEMO_PATIENTS.get(normalized)?.name || '';
    current.patientSex = DEMO_PATIENTS.get(normalized)?.sex || '';
  }
  const record = DEMO_PATIENTS.get(current.patient);
  $('#patientCip').value = current.patient;
  $('#patientName').disabled = !record || !current.turn;
  $('#patientSex').disabled = !record || !current.turn;
  $('#patientName').value = current.patientName;
  $('#patientSex').value = current.patientSex;
  $('#pathology').value = current.pathology;
  $('#cipStatus').dataset.state = record ? 'found' : 'hint';
  $('#cipStatus').textContent = record ? 'CIP de prueba seleccionado. Sin historia clínica conectada.' :
    'Introduce un CIP DEMO y pulsa Buscar. No hay historia hospitalaria conectada.';
  $('#patientNav').disabled = !current.patient;
  const small = $('#patientNav small'); if (small) small.textContent = current.patient ? 'Resumen sintético' : 'Selecciona primero un CIP';
  $('#d02CipDecision').hidden = true;
  render();
  persistSession();
  return true;
}
function lookupCip() {
  const attempted = $('#patientCip').value.trim();
  const id = attempted.toUpperCase();
  if (!/^DEMO-[A-Z0-9-]{3,24}$/.test(id)) {
    $('#patientCip').value = attempted;
    $('#patientCip').setAttribute('aria-invalid', 'true');
    $('#cipStatus').dataset.state = 'error';
    $('#cipStatus').textContent = 'CIP no aceptado: esta demostración solo permite identificadores ficticios como DEMO-PRUEBA-123. No introduzcas CIP reales. Corrige el valor y vuelve a pulsar Buscar.';
    applyIdentityLock();
    maybeUpdateCipDecision();
    $('#patientCip').focus();
    return;
  }
  $('#patientCip').removeAttribute('aria-invalid');
  if (!current.patient) {
    const isNew = !DEMO_PATIENTS.has(id);
    if (!selectPatient(id)) return;
    if (isNew) {
      $('#cipStatus').dataset.state = 'new';
      $('#cipStatus').textContent = current.visit === 'multidisciplinar' ? 'Sin monográfica previa. Completa la identidad ficticia para la conjunta.' : current.visit === 'seguimiento'
        ? 'CIP ficticio nuevo en esta demo: prepara el Seguimiento sin primera visita guardada. Indica nombre/sexo si procede y selecciona la patología.'
        : 'CIP ficticio nuevo preparado. Siguiente paso: escribe nombre y apellidos ficticios, indica sexo y selecciona la patología para abrir el formulario.';
      $('#patientName').focus();
    } else {
      $('#cipStatus').dataset.state = 'found';
      $('#cipStatus').textContent = 'CIP de prueba localizado. Comprueba los datos del paciente.';
    }
    return;
  }
  if (id === current.patient) {
    $('#patientCip').value = id;
    $('#d02CipDecision').hidden = true;
    $('#patientCip').removeAttribute('aria-invalid');
    applyIdentityLock();
    maybeUpdateCipDecision();
    $('#cipStatus').textContent = 'Paciente de prueba seleccionado.';
    return;
  }
  // Cambio de CIP: nunca se descarta automáticamente. Se bloquean edición y salidas
  // hasta elegir cancelar, rectificar la misma persona o descartar e iniciar otra.
  $('#patientCip').value = id;
  maybeUpdateCipDecision();
  applyIdentityLock();
  $('#cipStatus').dataset.state = 'hint';
  $('#cipStatus').textContent = 'CIP en edición distinto del paciente actual. La edición, la nota, la fila y la revisión FH están bloqueadas hasta elegir una opción.';
}
function applyRectifyCip() {
  // Un histórico HS asociado al identificador de prueba no se puede atribuir a otro.
  if (current.pathology==='hs') return;
  const input = $('#patientCip');
  const newId = input.value.trim().toUpperCase();
  if (!current.patient || newId === current.patient || !/^DEMO-[A-Z0-9-]{3,24}$/.test(newId)) return;
  if (DEMO_PATIENTS.has(newId) && newId !== current.patient) {
    input.setAttribute('aria-invalid', 'true');
    $('#cipStatus').dataset.state = 'error';
    $('#cipStatus').textContent = 'No se puede rectificar hacia ' + newId + ': ya existe otro paciente sintético con ese CIP. Elige un CIP DEMO- nuevo o cancela el cambio.';
    return;
  }
  if (!window.confirm('¿Rectificar el CIP de la MISMA persona de ' + current.patient + ' a ' + newId +
    '? Se conservarán los datos de esta visita, se retirará la precarga de la identidad anterior y se invalidarán la nota y la fila.')) return;
  const oldId = current.patient;
  const record = DEMO_PATIENTS.get(oldId) || { name: current.patientName, sex: current.patientSex };
  DEMO_PATIENTS.delete(oldId);
  DEMO_PATIENTS.set(newId, { name: current.patientName || record.name || '', sex: current.patientSex || record.sex || '' });
  current.patient = newId;
  current.patientName = DEMO_PATIENTS.get(newId).name;
  current.patientSex = DEMO_PATIENTS.get(newId).sex;
  input.value = newId;
  input.removeAttribute('aria-invalid');
  const prefilledKeys = Object.keys(current.prefills || {});
  current.prefills = {};
  prefillSelected = new Set();
  if (current.activeVisitId) {
    const oldAnswers = cleanAnswersCopy();
    for (const field of prefilledKeys) delete oldAnswers[field];
    const store = draftStore(current.activeVisitId);
    for (const key of Object.keys(store)) delete store[key];
    const date = oldAnswers.fecha_visita || '';
    restoreDraftRecord(current.activeVisitId, oldAnswers, date, current.patient, current.visit);
  }
  const panel = $('#d02CipDecision'); if (panel) panel.hidden = true;
  resetExportState('Nota y fila invalidadas por rectificación del CIP. Vuelve a convertir la nota para esta captura.');
  applyIdentityLock();
  $('#cipStatus').dataset.state = 'found';
  $('#cipStatus').textContent = 'CIP rectificado de la misma persona. Se conservan los datos; la nota y la fila anteriores quedan invalidadas.';
  render(true);
  persistSession();
}
function applyDiscardForNewCip() {
  const input = $('#patientCip');
  const newId = input.value.trim().toUpperCase();
  if (!current.patient || newId === current.patient || !/^DEMO-[A-Z0-9-]{3,24}$/.test(newId)) return;
  if (!window.confirm('¿Descartar la visita actual e iniciar otra persona con el CIP ' + newId + '? Se perderán los datos no exportados de esta pestaña.')) return;
  discardCurrentVisit({ keepPatient: false, persist: false });
  current.patient = newId;
  input.value = newId;
  if (!DEMO_PATIENTS.has(newId)) DEMO_PATIENTS.set(newId, { name: '', sex: '' });
  current.patientName = DEMO_PATIENTS.get(newId).name || '';
  current.patientSex = DEMO_PATIENTS.get(newId).sex || '';
  current.pathology = '';
  current.view = 'visit';
  input.value = newId;
  input.removeAttribute('aria-invalid');
  $('#cipStatus').dataset.state = 'new';
  $('#cipStatus').textContent = current.visit === 'multidisciplinar' ? 'Nueva persona de prueba. Confirma los datos de identificación.' : 'Nueva persona de prueba preparada. Indica nombre/sexo si procede y selecciona la patología para abrir el formulario.';
  maybeUpdateCipDecision();
  applyIdentityLock();
  render();
  persistSession();
  $('#patientName').focus();
}
function cancelCipChange() {
  $('#patientCip').value = current.patient;
  $('#patientCip').removeAttribute('aria-invalid');
  const panel = $('#d02CipDecision'); if (panel) panel.hidden = true;
  applyIdentityLock();
  $('#cipStatus').dataset.state = 'found';
  $('#cipStatus').textContent = 'Cambio de CIP cancelado. Se conserva la visita actual.';
}
function activateView(view) {
  if (view === current.view) return true;
  if (view === 'patient' && !current.patient) return false;
  if (current.activeVisitId || hasUnsavedVisitData()) {
    if (!confirmDiscardVisit()) return false;
    discardCurrentVisit({ keepPatient: view === 'patient', persist: false });
  } else if (view === 'home') discardCurrentVisit({ persist: false });
  current.view = view;
  render();
  persistSession();
  return true;
}
function selectVisit(visit) {
  if (!['primera', 'seguimiento', 'multidisciplinar'].includes(visit)) return false;
  if (current.view === 'home' && current.patient && $('#homeSearch').value.trim().toUpperCase() !== current.patient)
    discardCurrentVisit({ persist: false });
  if (current.visit === visit && current.view === 'visit') {
    if(current.pathology==='hs'){ $('#visitView').scrollIntoView(); return true; }
    if (current.activeVisitId) return createAdditionalDemoVisit();
    render(); return true;
  }
  if (current.activeVisitId || hasUnsavedVisitData()) {
    if (!confirmDiscardVisit()) return false;
    discardCurrentVisit({ keepPatient: true, persist: false });
  }
  current.visit = visit;
  current.pathology = '';
  $('#pathology').value = '';
  current.view = 'visit';
  render();
  persistSession();
  return true;
}
function createAdditionalDemoVisit() {
  if (!current.patient || current.pathology !== 'pso') return false;
  if (!confirmDiscardVisit()) return false;
  discardCurrentVisit({ keepPatient: true, keepPathology: true, persist: false });
  if (!createDraftRecord()) { render(); return false; }
  render();
  $('#newDemoVisit').focus();
  return true;
}
function updateFollowupPreviewIfNeeded() { updateFollowupTherapyPreview(); }
function openAccessDialog(notice = '') {
  const dialog = $('#d02Access');
  const noticeEl = $('#d02AccessNotice');
  if (noticeEl) noticeEl.textContent = notice;
  if (!dialog) return;
  if (!dialog.open) {
    try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); }
  }
  const pro = $('#d02Pro');
  if (pro && !pro.value) pro.focus();
}
function closeAccessDialog() {
  const dialog = $('#d02Access');
  if (dialog && dialog.open) dialog.close();
}
function syncTurnUI() {
  const bar = $('#d02Bar');
  if (bar) bar.hidden = !current.turn;
  const pro = $('#d02TurnPro'), book = $('#d02TurnBook');
  if (pro) pro.textContent = current.turn?.profesional || '';
  if (book) book.textContent = 'Libro de prueba · Dermatología';
  const shellPro = document.querySelector('.nx-profesional span');
  if (shellPro) shellPro.textContent = current.turn?.profesional || 'Profesional de prueba';
  updateStorageNotice();
}
function populateAccessControls() {
  const proSel = $('#d02Pro'), bookSel = $('#d02Book');
  if (proSel && proSel.options.length <= 1) {
    for (const name of profesionalesPrueba()) {
      const opt = document.createElement('option');
      opt.value = name; opt.textContent = name;
      proSel.append(opt);
    }
  }
  if (bookSel && bookSel.options.length <= 1) {
    const opt = document.createElement('option');
    opt.value = LIBRO_SINTETICO_DERMA.id; opt.textContent = LIBRO_SINTETICO_DERMA.etiqueta;
    bookSel.append(opt);
  }
}
function updateStartEnabled() {
  const pro = $('#d02Pro'), book = $('#d02Book'), start = $('#d02Start');
  if (!start) return;
  start.disabled = !(pro && book && pro.value && book.value && turnoValido({ profesional: pro.value, libro: book.value }));
}
function startTurnFromDialog() {
  const pro = $('#d02Pro')?.value || '';
  const book = $('#d02Book')?.value || '';
  if (!turnoValido({ profesional: pro, libro: book })) {
    const notice = $('#d02AccessNotice');
    if (notice) notice.textContent = 'Selecciona un profesional de prueba y el libro sintético incorporado Derma.';
    return;
  }
  current.turn = { profesional: pro, libro: book };
  current.patient = ''; current.pathology = ''; current.visit = 'primera'; current.view = 'home'; current.activeVisitId = '';
  current.patientName = ''; current.patientSex = ''; current.birthDate = '';
  current.prefills = {}; current.suggestions = {}; current.draftRetired = false;
  draftRegistry = createPsoDemoVisitDraftRegistry();
  drafts.clear(); slots.clear(); followupFamilyByDraft.clear(); pathologyByVisit.clear();
  DEMO_PATIENTS.clear(); for (const [id, record] of FIXTURE_PATIENTS) DEMO_PATIENTS.set(id, { ...record });
  draftSequence = 0; draftNotice = ''; storageNotice = ''; storageErrorActive = false;
  closeAccessDialog();
  syncTurnUI();
  render();
  persistSession();
  $('#homeSearch').focus();
}
function resetAllForNoTurn() {
  limpiarHS();
  $('#secondaryDx').value = ''; $('#dxStatus').value = '';
  current.turn = null;
  current.patient = ''; current.pathology = ''; current.visit = 'primera'; current.view = 'home'; current.activeVisitId = '';
  current.patientName = ''; current.patientSex = ''; current.birthDate = '';
  current.prefills = {}; current.suggestions = {}; current.draftRetired = false;
  draftRegistry = createPsoDemoVisitDraftRegistry();
  drafts.clear(); slots.clear(); followupFamilyByDraft.clear(); pathologyByVisit.clear();
  DEMO_PATIENTS.clear(); for (const [id, record] of FIXTURE_PATIENTS) DEMO_PATIENTS.set(id, { ...record });
  draftSequence = 0; draftNotice = ''; storageNotice = ''; storageErrorActive = false;
  const qv = overlay; if (qv && !qv.classList.contains('hidden')) closeQuickView();
  const fh = $('#fhReview'); if (fh && fh.open) fh.close();
  const form = $('#visitForm'); if (form) form.inert = false;
  const patientCip = $('#patientCip'); if (patientCip) { patientCip.value = ''; patientCip.removeAttribute('aria-invalid'); }
  const clinical = $('#clinicalSections'); if (clinical) clinical.replaceChildren();
  const dec = $('#d02CipDecision'); if (dec) dec.hidden = true;
  prefillSelected = new Set();
  $('#homeSearch').value = '';
  $('#patientSearch').value = '';
  resetExportState('');
  updateHistoryPanel();
}
function hasCaseChanges() {
  return Boolean(current.activeVisitId || current.patient || current.pathology || hasUnsavedVisitData());
}
function endTurn() {
  limpiarSesionDerma();
  prefillSelected = new Set();
  resetAllForNoTurn();
  syncTurnUI();
  render();
  const pro = $('#d02Pro'); if (pro) pro.value = '';
  const book = $('#d02Book'); if (book) book.value = '';
  updateStartEnabled();
  openAccessDialog('');
}
function newPatientCase() {
  if (!current.turn) return;
  if (hasCaseChanges()) {
    if (!window.confirm('¿Descartar el caso actual y abrir Nuevo paciente? Se conservará el turno de prueba de esta pestaña.')) return;
  }
  prefillSelected = new Set();
  discardCurrentVisit({ keepPatient: false, keepPathology: false, persist: false });
  current.view = 'home';
  current.visit = 'primera';
  current.pathology = '';
  render();
  persistSession();
  const homeSearch = $('#homeSearch'); if (homeSearch) homeSearch.focus();
}
function restoreFromStorage({ source = 'load' } = {}) {
  const res = leerSesionDerma();
  if (res.status === 'empty') {
    if (source !== 'load') { resetAllForNoTurn(); syncTurnUI(); render(); }
    openAccessDialog('');
    return false;
  }
  if (res.status === 'unavailable') {
    resetAllForNoTurn(); syncTurnUI(); render();
    openAccessDialog('No se pudo acceder al almacenamiento de esta pestaña. Puedes continuar en memoria, pero el borrador no se conservará al recargar.');
    return false;
  }
  if (res.status === 'invalid') {
    limpiarSesionDerma();
    resetAllForNoTurn(); syncTurnUI(); render();
    openAccessDialog('Los datos guardados en esta pestaña no son compatibles con esta versión y se han descartado: ' + res.reason + '.');
    return false;
  }
  const data = res.data;
  current.turn = { profesional: data.turno.profesional, libro: data.turno.libro };
  discardCurrentVisit({ persist: false });
  current.turn = { profesional: data.turno.profesional, libro: data.turno.libro };
  let rejectedDraft = false;
  const b = data.borrador;
  if(data.hs) {
    rejectedDraft=Boolean(b||data.caso) || !restaurarHS(current,data.hs);
    if (!rejectedDraft) {
      $('#patientCip').value=current.patient;
      $('#cipStatus').textContent='Borrador de HS recuperado. Comprueba el CIP y la fecha.';
    }
  } else if (b) {
    const validBorrador = b && typeof b === 'object' && !Array.isArray(b) &&
      b.version === VERSION_SESION_DERMA &&
      b.turno && b.turno.profesional === data.turno.profesional && b.turno.libro === data.turno.libro &&
      b.identidad && typeof b.identidad === 'object' &&
      /^DEMO-[A-Z0-9-]{3,24}$/.test(b.identidad.patientCip || '') &&
      ['primera', 'seguimiento'].includes(b.identidad.visitType) &&
      b.identidad.pathology === 'pso' &&
      /^DEMO-VISIT-[A-Z0-9-]{3,32}$/.test(b.actId || '') &&
      b.answers && typeof b.answers === 'object' && !Array.isArray(b.answers) &&
      Object.values(b.answers).every(v => typeof v === 'string') &&
      b.cabecera && typeof b.cabecera === 'object' && !Array.isArray(b.cabecera);
    let coherent = validBorrador && data.caso && typeof data.caso === 'object' && !Array.isArray(data.caso);
    if (validBorrador && data.caso && typeof data.caso === 'object') {
      if (data.caso.patient && data.caso.patient !== b.identidad.patientCip) coherent = false;
      if (data.caso.visit && data.caso.visit !== b.identidad.visitType) coherent = false;
      if (data.caso.pathology && data.caso.pathology !== b.identidad.pathology) coherent = false;
      if (data.caso.activeVisitId && data.caso.activeVisitId !== b.actId) coherent = false;
    }
    if (validBorrador && coherent) {
      current.patient = b.identidad.patientCip;
      current.visit = b.identidad.visitType;
      current.pathology = b.identidad.pathology;
      current.activeVisitId = b.actId;
      current.view = 'visit';
      $('#secondaryDx').value = typeof b.cabecera.secundario==='string'?b.cabecera.secundario:'';
      $('#dxStatus').value = typeof b.cabecera.estado==='string'?b.cabecera.estado:'';
      current.patientName = typeof b.cabecera.patientName === 'string' ? b.cabecera.patientName : '';
      current.patientSex = typeof b.cabecera.patientSex === 'string' ? b.cabecera.patientSex : '';
      current.birthDate = typeof b.cabecera.birthDate === 'string' && fechaIsoValida(b.cabecera.birthDate) ? b.cabecera.birthDate : '';
      current.prefills = sanitizePrefills(b.prefills);
      const histRestore = historiaSinteticaPara(current.patient, current.pathology, current.visit);
      for (const [field, p] of Object.entries(current.prefills)) {
        if (!histRestore || p.sourceId !== histRestore.sourceId || p.source !== histRestore.source) delete current.prefills[field];
      }
      current.suggestions = sanitizeSuggestions(b.suggestions);
      current.draftRetired = false;
      const savedAnswers = { ...b.answers };
      draftRegistry = createPsoDemoVisitDraftRegistry();
      draftStore(current.activeVisitId);
      const store = draftStore(current.activeVisitId);
      for (const [k, v] of Object.entries(savedAnswers)) if (isConsigned(v)) store[k] = String(v);
      // Filtrar residuos DLQI incoherentes al restaurar.
      const q7main = store.extra_dlqi_q7_main || '';
      if (q7main !== 'No' && store.extra_dlqi_q7_detail) delete store.extra_dlqi_q7_detail;
      const q7comp = dlqiQ7Composite(q7main, store.extra_dlqi_q7_detail || '');
      if (q7comp) store.dlqi_q7 = q7comp; else delete store.dlqi_q7;
      slots.clear();
      if (b.slots && typeof b.slots === 'object' && !Array.isArray(b.slots)) {
        for (const [k, v] of Object.entries(b.slots)) if (Number.isInteger(v) && v >= 1 && v <= 3) slots.set(k, v);
      }
      followupFamilyByDraft.clear();
      if (typeof b.followupFamily === 'string' && b.followupFamily) followupFamilyByDraft.set(current.activeVisitId, b.followupFamily);
      draftRegistry.createDraft({
        visitId: current.activeVisitId, siteId: DRAFT_SITE_ID, patientCip: current.patient,
        visitType: current.visit, pathology: 'pso',
        clinicalDate: fechaIsoValida(store.fecha_visita) ? store.fecha_visita : null,
        provenance: 'synthetic-manual-entry'
      });
      bumpDraftSequence(current.activeVisitId);
      if (current.patientName || current.patientSex) DEMO_PATIENTS.set(current.patient, { name: current.patientName, sex: current.patientSex });
      storageNotice = '';
    } else {
      rejectedDraft = true;
    }
  }
  syncTurnUI();
  if (rejectedDraft) {
    current.view = 'home';
    current.patient = ''; current.pathology = ''; current.activeVisitId = '';
    storageNotice = 'Se ha rechazado un borrador que no corresponde a este turno, paciente, visita o patología.';
    updateStorageNotice();
    persistSession();
  } else {
    if (!b && !data.hs) current.view = 'home';
    if (res.status === 'ok') {
      storageNotice = '';
      updateStorageNotice();
    }
  }
  render();
  if (source !== 'load' && !current.turn) openAccessDialog('');
  return true;
}
function installDemoNavigation() {
  const shell = $('nx-shell');
  if (!shell) return;
  const links = shell.querySelectorAll('.nx-shell__enlace');
  const actions = { inicio: ['view', 'home', 'Inicio'], primera: ['visit', 'primera', 'Primera Visita'], seguimiento: ['visit', 'seguimiento', 'Seguimiento'], multidisciplinar: ['visit','multidisciplinar','Multidisciplinar HS'] };
  function asButton(el) {
    el.removeAttribute('href');
    el.setAttribute('role', 'button'); el.tabIndex = 0;
    el.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); el.click(); } });
  }
  for (const link of links) {
    const key = (link.getAttribute('href') || '').split('/').pop();
    if (!actions[key]) {
      link.removeAttribute('href'); link.setAttribute('aria-disabled', 'true'); link.title = 'Pendiente de integración';
      continue;
    }
    const [attr, value, name] = actions[key]; asButton(link);
    link.dataset[attr] = value; link.setAttribute('aria-label', name);
  }
  const brand = shell.querySelector('.nx-shell__marca');
  if (brand) { asButton(brand); brand.addEventListener('click', () => activateView('home')); }
  shell.addEventListener('nx-terminar', async event => {
    event.preventDefault();
    if (await confirmar({ titulo: '¿Terminar la demostración?', texto: 'Se limpiará el turno completo y volverás al acceso de la demostración.', aceptar: 'Terminar', cancelar: 'Seguir aquí' })) {
      endTurn();
    }
  });
}
function handleNoteRequest() {
  if (identityBlocked() || !current.activeVisitId) return;
  const sig = currentSignature();
  const pasi = calculatePasi(answers());
  const derived = {
    pasi: pasi.state === 'complete' ? 'PASI ' + pasi.score.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' / 72 · cálculo de demostración no validado' :
      pasi.state === 'partial' ? 'evaluación incompleta (sin total)' : pasi.state === 'invalid' ? 'revisar coherencia (sin total)' : 'sin datos'
  };
  const prefills = {};
  for (const [field, p] of Object.entries(current.prefills || {})) if (Object.hasOwn(answers(), field)) prefills[field] = p;
  const note = generarNota({
    turno: { profesional: current.turn.profesional, libro: LIBRO_SINTETICO_DERMA.etiqueta }, patientCip: current.patient, patientName: current.patientName,
    patientSex: current.patientSex, birthDate: current.birthDate,
    visitType: current.visit, date: valueFor('fecha_visita'),
    answers: answers(), prefills, derived
  });
  noteState = { signature: sig, text: note, confirmed: false, mode: '' };
  rowPending = null;
  const noteEl = $('#d02Note');
  noteEl.textContent = note;
  noteEl.hidden = false;
  const rowOut = $('#d02RowOut'); if (rowOut) { rowOut.value = ''; rowOut.hidden = true; }
  const rowConfirm = $('#d02RowConfirm'); if (rowConfirm) rowConfirm.hidden = true;
  const status = $('#d02ExportStatus');
  if (status) status.textContent = 'Nota generada para la captura actual. Intentando copia al portapapeles…';
  updateExportButtons();
  const done = async () => {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') throw new Error('sin portapapeles');
    await navigator.clipboard.writeText(note);
  };
  done().then(() => {
    if (noteState.signature !== sig) return;
    noteState.confirmed = true;
    noteState.mode = 'clipboard';
    if (status) status.textContent = 'TXT generado y copiado al portapapeles para esta captura. Copiar no equivale a guardar en historia clínica. Ya puedes copiar la fila.';
    updateExportButtons();
  }).catch(() => {
    if (noteState.signature !== sig) return;
    if (status) status.textContent = 'TXT generado. No se pudo copiar automáticamente; revisa el texto y pulsa «Confirmar copia manual del TXT» para habilitar la fila.';
    updateExportButtons();
  });
}
function handleTxtManualConfirm() {
  if (!noteState.text || noteState.signature !== currentSignature()) return;
  noteState.confirmed = true;
  noteState.mode = 'manual';
  const status = $('#d02ExportStatus');
  if (status) status.textContent = 'Copia manual del TXT confirmada para esta captura. Ya puedes copiar la fila.';
  updateExportButtons();
}
function buildRowNow() {
  const prefills = [];
  for (const field of Object.keys(current.prefills || {}).sort()) {
    if (!Object.hasOwn(answers(), field)) continue;
    const p = current.prefills[field];
    prefills.push({ field, source: p.source, sourceId: p.sourceId, date: p.date });
  }
  return crearFila({
    context: {
      siteId: DRAFT_SITE_ID, bookId: current.turn.libro, patientCip: current.patient,
      visitType: current.visit, pathology: current.pathology,
      patientName: current.patientName, patientSex: current.patientSex, birthDate: current.birthDate
    },
    author: current.turn.profesional,
    actId: current.activeVisitId,
    date: valueFor('fecha_visita'),
    answers: { ...cleanAnswersCopy(), fecha_visita: valueFor('fecha_visita') },
    provenance: {
      mode: 'synthetic-manual-entry',
      declared: 'Captura sintética manual de demostración; copiar no equivale a guardar ni a historia clínica.',
      prefills
    }
  });
}
function handleRowRequest() {
  if (identityBlocked() || !current.activeVisitId) return;
  const sig = currentSignature();
  if (!noteState.confirmed || noteState.signature !== sig) {
    const status = $('#d02ExportStatus');
    if (status) status.textContent = 'Primero convierte el TXT y copia o confirma manualmente la nota de esta misma captura.';
    updateExportButtons();
    return;
  }
  if (!canBuildRow()) {
    const status = $('#d02ExportStatus');
    if (status) status.textContent = 'Indica una fecha de visita válida (AAAA-MM-DD) y completa los mínimos para copiar la fila.';
    updateExportButtons();
    return;
  }
  let fila;
  try { fila = buildRowNow(); } catch (error) {
    const status = $('#d02ExportStatus');
    if (status) status.textContent = 'No se pudo construir la fila: ' + error.message;
    return;
  }
  const json = JSON.stringify(fila);
  const relectura = validarFila(json, {
    profesional: current.turn.profesional, libro: current.turn.libro,
    patientCip: current.patient, visitType: current.visit, pathology: current.pathology
  });
  if (!relectura.ok) {
    rowPending = null;
    const status = $('#d02ExportStatus');
    if (status) status.textContent = 'Fila no admitida para relectura; no se copia ni se retira el borrador: ' + relectura.errors.join(' · ');
    const out = $('#d02RowOut'); if (out) { out.value = ''; out.hidden = true; }
    updateExportButtons();
    return;
  }
  const out = $('#d02RowOut');
  if (out) { out.value = json; out.hidden = false; }
  rowPending = { signature: sig, json };
  const status = $('#d02ExportStatus');
  if (status) status.textContent = 'Fila JSON generada. Intentando copia al portapapeles…';
  updateExportButtons();
  const markSuccess = () => {
    if (!rowPending || rowPending.signature !== sig) return;
    rowPending = null;
    current.draftRetired = true;
    persistSession();
    const s = $('#d02ExportStatus');
    if (s) s.textContent = 'Fila JSON copiada para ensayo sintético. El borrador de esta pestaña se ha limpiado; copiar no equivale a guardar en historia clínica.';
    const rowConfirm = $('#d02RowConfirm'); if (rowConfirm) rowConfirm.hidden = true;
    updateExportButtons();
  };
  const done = async () => {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') throw new Error('sin portapapeles');
    await navigator.clipboard.writeText(json);
  };
  done().then(markSuccess).catch(() => {
    if (!rowPending || rowPending.signature !== sig) return;
    if (status) status.textContent = 'Fila generada. No se pudo copiar automáticamente; copia el texto mostrado y pulsa «Confirmar copia manual de la fila».';
    updateExportButtons();
  });
}
function handleRowManualConfirm() {
  if (!rowPending || rowPending.signature !== currentSignature()) return;
  rowPending = null;
  current.draftRetired = true;
  persistSession();
  const s = $('#d02ExportStatus');
  if (s) s.textContent = 'Copia manual de la fila confirmada para ensayo sintético. El borrador de esta pestaña se ha limpiado; copiar no equivale a guardar en historia clínica.';
  const rowConfirm = $('#d02RowConfirm'); if (rowConfirm) rowConfirm.hidden = true;
  updateExportButtons();
}
function handleRestoreRequest() {
  if (identityBlocked() || !current.turn) return;
  const input = $('#d02Input');
  const status = $('#d02RestoreStatus');
  const text = input.value;
  const esperado = {
    profesional: current.turn.profesional, libro: current.turn.libro,
    patientCip: current.patient, visitType: current.visit, pathology: current.pathology
  };
  const res = validarFila(text, esperado);
  if (!res.ok) {
    if (status) status.textContent = 'Fila rechazada sin modificar el borrador: ' + res.errors.join(' · ');
    return;
  }
  const existing = Boolean(current.activeVisitId) && (hasUnsavedVisitData() || Object.values(answers()).some(isConsigned));
  if (existing) {
    if (!window.confirm('La fila es válida para este turno, paciente y visita. Si aceptas, se reconstruirá el formulario y se sustituirá el borrador actual de esta pestaña. ¿Continuar?')) {
      if (status) status.textContent = 'Relectura cancelada. Se conserva el borrador actual sin cambios.';
      return;
    }
  }
  const fila = res.fila;
  try {
    discardCurrentVisit({ keepPatient: false, persist: false });
    current.turn = { profesional: esperado.profesional, libro: esperado.libro };
    current.patient = fila.context.patientCip;
    current.visit = fila.context.visitType;
    current.pathology = fila.context.pathology;
    current.view = 'visit';
    current.activeVisitId = fila.actId;
    current.patientName = fila.context.patientName || '';
    current.patientSex = fila.context.patientSex || '';
    current.birthDate = fila.context.birthDate || '';
    current.draftRetired = false;
    current.prefills = {};
    for (const p of fila.provenance.prefills || []) {
      current.prefills[p.field] = { source: p.source, sourceId: p.sourceId, date: p.date };
    }
    current.suggestions = {};
    DEMO_PATIENTS.set(current.patient, { name: current.patientName, sex: current.patientSex });
    const savedAnswers = { ...fila.answers };
    // El actId puede coincidir o no con el actual; se reconstruye con el ID de la fila.
    draftRegistry = createPsoDemoVisitDraftRegistry();
    draftStore(current.activeVisitId);
    const store = draftStore(current.activeVisitId);
    for (const [k, v] of Object.entries(savedAnswers)) if (isConsigned(v)) store[k] = String(v);
    store.fecha_visita = fila.date;
    slots.clear();
    for (const family of FAMILIAS_TRATAMIENTO) {
      let max = 0;
      for (let i = 1; i <= 3; i++) {
        const keys = [
          'tx_' + current.visit + '_' + family.key + '_farmaco_' + i,
          'tx_' + current.visit + '_' + family.key + '_posologia_' + i,
          'extra_tx_' + current.visit + '_' + family.key + '_dosis_' + i,
          'extra_tx_' + current.visit + '_' + family.key + '_via_' + i,
          'extra_tx_' + current.visit + '_' + family.key + '_pauta_otra_' + i,
          ...(current.visit === 'seguimiento' ? ['extra_tx_seguimiento_' + family.key + '_relacion_' + i] : []),
          ...(current.visit === 'seguimiento' && family.key === 'biologicos' ? ['extra_tx_seguimiento_biologicos_induccion_' + i] : [])
        ];
        if (keys.some(k => Object.hasOwn(store, k))) max = Math.max(max, i);
      }
      if (max) slots.set(current.activeVisitId + '|' + family.key, max);
    }
    followupFamilyByDraft.clear();
    if (current.visit === 'seguimiento') {
      const withLines = FAMILIAS_TRATAMIENTO.find(f => slots.has(current.activeVisitId + '|' + f.key));
      if (withLines) followupFamilyByDraft.set(current.activeVisitId, withLines.key);
    }
    draftRegistry.createDraft({
      visitId: current.activeVisitId, siteId: DRAFT_SITE_ID, patientCip: current.patient,
      visitType: current.visit, pathology: 'pso', clinicalDate: fila.date,
      provenance: 'synthetic-manual-entry'
    });
    bumpDraftSequence(current.activeVisitId);
    resetExportState('');
    render();
    persistSession();
    if (status) status.textContent = 'Formulario reconstruido desde la fila validada. Revisa los campos antes de continuar; los datos anteriores se sustituyeron tras confirmar.';
  } catch (error) {
    if (status) status.textContent = 'No se pudo reconstruir la fila: ' + error.message;
  }
}

// Inicialización de eventos y arranque.
function initEvents() {
  const access = $('#d02Access');
  if (access) access.addEventListener('cancel', event => event.preventDefault());
  for (const id of ['#d02Pro', '#d02Book']) {
    const el = $(id);
    if (el) el.addEventListener('change', updateStartEnabled);
  }
  const start = $('#d02Start'); if (start) start.addEventListener('click', startTurnFromDialog);
  const d02New = $('#d02New'); if (d02New) d02New.addEventListener('click', newPatientCase);
  for (const [inputId, buttonId] of [['#patientSearch', '#sidebarSearchButton'], ['#homeSearch', '#homeSearchButton']]) {
    const input = $(inputId), button = $(buttonId);
    if (!input || !button) continue;
    const search = window.NexusBuscadorPacientes.conectarCampo(input, {
      obtenerPacientes: () => FIXTURE_PATIENTS.map(([id, p]) => ({ id, nombre: p.name })),
      alElegir: patient => openQuickView(patient.id, input)
    });
    button.addEventListener('click', () => { search.cerrar(); runSearch(input, button); });
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); search.cerrar(); runSearch(input, input); } });
  }
  const closeQV = $('#closeQuickView'); if (closeQV) closeQV.addEventListener('click', closeQuickView);
  const backdrop = $('#quickViewBackdrop'); if (backdrop) backdrop.addEventListener('click', closeQuickView);
  document.addEventListener('keydown', e => {
    if (!overlay || overlay.classList.contains('hidden')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeQuickView(); }
    else if (e.key === 'Tab') {
      const controls = [...overlay.querySelectorAll('[role="dialog"] button:not([disabled])')].filter(el => el.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $('#lookupCip')?.addEventListener('click', lookupCip);
  $('#newDemoVisit')?.addEventListener('click', createAdditionalDemoVisit);
  $('#d02CipCancel')?.addEventListener('click', cancelCipChange);
  $('#d02CipRectify')?.addEventListener('click', applyRectifyCip);
  $('#d02CipDiscard')?.addEventListener('click', applyDiscardForNewCip);
  const patientCip = $('#patientCip');
  patientCip?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); lookupCip(); } });
  patientCip?.addEventListener('input', () => {
    const input = patientCip;
    input.removeAttribute('aria-invalid');
    const changed = Boolean(current.patient) && input.value.trim().toUpperCase() !== current.patient;
    maybeUpdateCipDecision();
    applyIdentityLock();
    if (!changed && current.patient) {
      $('#cipStatus').dataset.state = 'found';
      $('#cipStatus').textContent = 'Paciente de prueba seleccionado.';
    } else if (changed) {
      $('#cipStatus').dataset.state = 'hint';
      $('#cipStatus').textContent = 'CIP en edición. La visita anterior sigue activa y bloqueada. Confirma cancelar, rectificar la misma persona o descartar e iniciar otra persona.';
    } else if ($('#cipStatus').dataset.state === 'error') {
      $('#cipStatus').dataset.state = 'hint';
      $('#cipStatus').textContent = 'Comprueba el prefijo DEMO- y pulsa Buscar. Sin conexión clínica.';
    }
  });
  $('#patientName')?.addEventListener('input', e => {
    if (!current.turn || identityBlocked()) return;
    current.patientName = e.target.value;
    const record = DEMO_PATIENTS.get(current.patient);
    if (record) record.name = e.target.value;
    markEdited(); updateStatus(); persistSession();
  });
  $('#patientSex')?.addEventListener('change', e => {
    if (!current.turn || identityBlocked()) return;
    current.patientSex = e.target.value;
    const record = DEMO_PATIENTS.get(current.patient);
    if (record) record.sex = e.target.value;
    markEdited(); updateStatus(); persistSession();
  });
  $('#birthDate')?.addEventListener('input', e => {
    if (!current.turn || identityBlocked()) return;
    current.birthDate = e.target.value;
    markEdited(); updateStatus(); persistSession();
  });
  for (const id of ['#secondaryDx','#dxStatus']) $(id).addEventListener('input',()=>{
    if(!identityBlocked()){markEdited();persistSession();}
  });
  $('#reviewFH').addEventListener('click',e=>{
    if(current.pathology==='hs'){e.stopImmediatePropagation();if(current.visit!=='multidisciplinar'&&!identityBlocked())abrirSolicitudHS();}
  },true);
  $('#birthDate').addEventListener('input',sincronizarHS);
  $('#visitDate')?.addEventListener('input', () => {
    if(current.pathology==='hs'&&!identityBlocked()){sincronizarHS();persistSession();return;}
    if (!current.activeVisitId || identityBlocked()) return;
    setField('fecha_visita', $('#visitDate').value);
    reconcilePrefillWithDate();
    updateHistoryPanel();
    updateExportButtons();
    persistSession();
  });
  $('#pathology')?.addEventListener('change', e => {
    const desired = e.target.value;
    if ((current.activeVisitId || current.pathology==='hs') && desired !== current.pathology) {
      if (!confirmDiscardVisit()) { e.target.value = current.pathology; return; }
      const nacimiento = current.birthDate;
      const fecha = $('#visitDate').value;
      discardCurrentVisit({ keepPatient: true, persist: false });
      current.birthDate = nacimiento;
      $('#birthDate').value = nacimiento;
      if(desired==='hs') $('#visitDate').value=fecha;
    }
    current.pathology = desired;
    if (current.patient) pathologyByVisit.set(current.patient + '|' + current.visit, current.pathology);
    render();
    persistSession();
  });
  const histContent = $('#d02HistoryContent');
  histContent?.addEventListener('change', e => {
    if (!e.target.matches('input[data-prefill-field]')) return;
    const field = e.target.dataset.prefillField;
    if (e.target.checked && !e.target.disabled) prefillSelected.add(field);
    else prefillSelected.delete(field);
    const btn = $('#d02ApplyPrefill');
    if (btn) {
      const any = $$('#d02HistoryContent input[data-prefill-field]:checked').some(el => !el.disabled);
      btn.disabled = !any;
    }
  });
  histContent?.addEventListener('click', e => {
    if (e.target && e.target.id === 'd02ApplyPrefill') applySelectedPrefill();
  });
  $('#d02Txt')?.addEventListener('click', handleNoteRequest);
  $('#d02TxtConfirm')?.addEventListener('click', handleTxtManualConfirm);
  $('#d02Row')?.addEventListener('click', handleRowRequest);
  $('#d02RowConfirm')?.addEventListener('click', handleRowManualConfirm);
  $('#d02Restore')?.addEventListener('click', handleRestoreRequest);
  const dateField = $('#visitDate');
  if (dateField) dateField.addEventListener('change', () => { if (current.activeVisitId && !identityBlocked()) { setField('fecha_visita', dateField.value); reconcilePrefillWithDate(); updateHistoryPanel(); updateExportButtons(); } });
  window.addEventListener('pagehide', () => {
    // Cada cambio ya se guarda de forma síncrona en sessionStorage; pagehide
    // no descarta la visita ni sobrescribe una copia externa de la pestaña.
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      restoreFromStorage({ source: 'bfcache' });
    }
  });
  installDemoNavigation();
  const fieldCoverage = $('#fieldCoverage');
  if (fieldCoverage) fieldCoverage.textContent = 'Demo basada en el inventario de ' + PSO_VALME_FIELDS.length + ' claves de Valme. Borrador local de esta pestaña; sin historia clínica.';
  $$('[data-visit]').forEach(btn => btn.addEventListener('click', () => selectVisit(btn.dataset.visit)));
  $$('[data-view]').forEach(btn => btn.addEventListener('click', () => activateView(btn.dataset.view)));
  $('#btnMultiHS')?.addEventListener('click', () => selectVisit('multidisciplinar'));
  $('#btnNuevaVisita')?.addEventListener('click', () => selectVisit('primera'));
  $('#btnSeguimientoHome')?.addEventListener('click', () => selectVisit('seguimiento'));
  $('#dashboardSeguimiento')?.addEventListener('click', () => selectVisit('seguimiento'));
}
initEvents();
populateAccessControls();
updateStartEnabled();
installReview({ current, valueFor });
restoreFromStorage({ source: 'load' });
