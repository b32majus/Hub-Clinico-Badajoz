import { cohorte09, paciente09, vigentes10, nombres10 } from './cohorte.js';
import { fichaRapida, montarPanel } from './longitudinal.js';
import { montarEstadisticas } from './estadisticas.js';
import '../nexus/piezas/nx-shell.js';
import '../buscadorPacientes.js';
import '../buscadorFarmacos.js';
import { confirmar } from '../nexus/avisos.js';
import { abrirCima } from './derma_cima.js';
import { abrirInforme } from './informe_paciente.js';
import { apartadosInformeHS, referenciaHS, montarHS, datosHS, restaurarHS, sincronizarHS, abrirSolicitudHS, accionCierreHS, limpiarHS, controlarHS } from './hs_visitas.js';
import './tarjetas_derma.js';
import { montarRx, copiarFH, textoRx, lineasRx } from './review.js';
import { PSO_VALME_FIELDS, PURE4_OPTIONS } from './pso_valme_fields.js';
import { createPsoDemoVisitDraftRegistry } from './pso_demo_visit_drafts.js';
import { GRUPOS_CHIPS, gruposDeSeccion, grupoDeClave } from './pso_grupos.js';
import {
  LIBRO_SINTETICO_DERMA, VERSION_SESION_DERMA, profesionalesPrueba, turnoValido,
  leerSesionDerma, guardarSesionDerma, limpiarSesionDerma, esErrorCuota
} from './pso_turno.js';
import {
  historiaSinteticaPara, fechaVisitaPosterior, fechaIsoValida,
  CAMPOS_PRECARGA_AUTORIZADOS, tratamientoActualExplicito, fechaInicioTratamientoExplicita
} from './pso_demo_history.js';
import {
  DLQI_WARNING, DLQI_QUESTIONS, DLQI_OPTIONS_FULL, DLQI_OPTIONS_NO_RELATION,
  DLQI_Q7_MAIN_OPTIONS, DLQI_Q7_DETAIL_OPTIONS, dlqiOptionsFor, dlqiKey,
  dlqiQ7Composite, dlqiQ7Label, dlqiAnswerLabel, dlqiResult, dlqiResultText
} from './pso_dlqi.js';
import {
  crearFila, validarFila, generarNota, huella, jsonCanonico, claveEtiqueta, valorLegible,
  extraerLineas, etiquetaLinea, extraerTarjetasMedicacion, etiquetaTarjetaMedicacion, clavesTarjetaMedicacion, erroresTarjetasMedicacion,
  MAX_TARJETAS_MEDICACION, DECISIONES_MEDICACION, calculatePasi, pasiResultText, bsaInvalida
} from './pso_nota_fila.js';
import {
  FAMILIAS_TRATAMIENTO, buscarDemoTratamientos
} from './pso_demo_treatment.js';

const sections = [
  ['02 Historia de PsO', 'Historia de psoriasis'],
  ['03 Comorbilidades', 'Comorbilidades'],
  ['04 Localizaciones', 'Localizaciones y zonas especiales'],
  ['05 Exploración/PASI', 'Exploración clínica · BSA, PGA y PASI'],
  ['06 Síntomas', 'Síntomas e impacto'],
  ['07 DLQI', 'DLQI'],
  ['08 PURE-4', 'PURE-4'],
  ['09 Derivaciones/plan', 'Derivaciones'],
  ['10 Tratamiento primera visita', 'Medicación de entrada y prescripción'],
  ['11 Tratamiento seguimiento', 'Tratamiento documentado · Seguimiento'],
  ['12 Seguimiento terapéutico', 'Seguimiento terapéutico'],
  ['13 Plan', 'Plan y observaciones'],
];
const followupSections = [
  '11 Tratamiento seguimiento', '06 Síntomas',
  '04 Localizaciones', '05 Exploración/PASI', '07 DLQI',
  '12 Seguimiento terapéutico', '03 Comorbilidades', '08 PURE-4',
  '09 Derivaciones/plan', '13 Plan',
];
const followupTitles = {
  '09 Derivaciones/plan': 'Derivaciones documentadas en esta visita',
  '11 Tratamiento seguimiento': 'Medicación y decisiones de esta visita',
  '12 Seguimiento terapéutico': 'Adherencia y tolerabilidad',
  '13 Plan': 'Plan y próxima revisión prevista',
};
const course = ['Brotes', 'Persistente', 'Progresiva', 'Intermitente'];
const phenotypes = ['Placas', 'Guttata', 'Inversa', 'Pustulosa', 'Eritrodérmica', 'Palmoplantar', 'Cuero cabelludo predominante', 'Ungueal predominante', 'Otro'];
const LEGACY_PRIOR_FIELDS = ['tratamiento_previo', 'tipo_tratamiento_previo', 'tratamiento_previo_detalle',
  'motivo_suspension_previo', 'respuesta_previa'];
const adherences = ['Buena', 'Regular', 'Mala'];
const intensity = ['No', 'Leve', 'Moderada', 'Intensa'];
const current = {
  patient: '', pathology: '', visit: 'primera', view: 'home', activeVisitId: '',
  turn: null, patientName: '', patientSex: '', birthDate: '',
  prefills: {}, suggestions: {}, draftRetired: false
};
const pathologyByVisit = new Map();
const FIXTURE_PATIENTS = Object.freeze([
  ...cohorte09.map(p => [p.id, {name:'Caso ' + p.dx + ' ' + p.id.slice(-3), sex:p.sex}]),
  Object.freeze(['DEMO-HS-001', Object.freeze({name:'Paciente sintético HS', sex:'Mujer'})]),
  Object.freeze(['DEMO-PSO-001', Object.freeze({ name: 'Paciente sintético A', sex: '' })]),
  Object.freeze(['DEMO-PSO-002', Object.freeze({ name: 'Paciente sintético B', sex: '' })]),
]);
const DEMO_PATIENTS = new Map(FIXTURE_PATIENTS.map(([id, record]) => [id, { ...record }]));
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
    current.activeVisitId = visitId;current.rx11=[];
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
  const message = [draftNotice, storageNotice].filter(Boolean).join(' · ');
  if (el.textContent !== message) el.textContent = message;
}
function snapshotSession() {
  if (!current.turn) return null;
  const turno = { profesional: current.turn.profesional, libro: current.turn.libro };
  if (current.pathology === 'hs' && ['visit','patient'].includes(current.view)) {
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
      slots: slotsObj
    },
    borrador: {
      version: VERSION_SESION_DERMA, turno, actId: current.activeVisitId,
      identidad, cabecera, rx11:current.rx11 || [], answers: answersCopy, slots: slotsObj,
      prefills, suggestions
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
  if(current.rx11?.length)return true;
  if (current.pathology === 'hs' || $('#secondaryDx').value || $('#dxStatus').value) return true;
  if (valueFor('fecha_visita') || current.birthDate || ($('#visitDate').value && (current.visit !== 'seguimiento' || $('#visitDate').value !== today()))) return true;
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
function invalidateExport(message = 'Visita modificada. Vuelve a preparar la historia clínica para copiar los cambios.') {
  const had = Boolean(noteState.text || noteState.signature || noteState.confirmed || rowPending || (($('#d02RowOut') && $('#d02RowOut').value)));
  if (!had) { updateExportButtons(); return; }
  resetExportState(message);
}
function discardCurrentVisit({ keepPatient = false, keepPathology = false, persist = true } = {}) {
  $('#d02Tools').open=false;
  limpiarHS();
  $('#secondaryDx').value = ''; $('#dxStatus').value = ''; syncSecondary();
  const patient = keepPatient ? current.patient : '';
  const pathology = keepPatient && keepPathology ? current.pathology : '';
  $('#visitDate').value = '';
  $('#birthDate').value = '';
  const fh = $('#fhReview'); if (fh && fh.open) fh.close();
  const fhRows = $('#fhRows'); if (fhRows) fhRows.replaceChildren();
  const fhPatient = $('#fhPatient'); if (fhPatient) fhPatient.textContent = '';
  $('#patientCip').removeAttribute('aria-invalid');
  $('#patientName').readOnly = false;
  drafts.clear();
  slots.clear();
  pathologyByVisit.clear();
  draftRegistry = createPsoDemoVisitDraftRegistry();
  DEMO_PATIENTS.clear();
  for (const [id, record] of FIXTURE_PATIENTS) DEMO_PATIENTS.set(id, { ...record });
  current.activeVisitId = '';current.rx11=[];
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
  $('#dashboardDraftCounts').textContent = ''; $('#dashboardDetails').replaceChildren();
  $('#cipStatus').textContent = 'Introduce un CIP ficticio con prefijo DEMO-.'; $('#cipStatus').dataset.state = 'hint';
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
  if (key.startsWith('pasi_')) updatePasiStatus();
  if (key.startsWith('dlqi_')) updateDlqiStatus();
  persistSession();
}
function updateBsaStatus() {
  const input = $('#psoBsa');
  if (!input) return;
  const invalid = input.validity.badInput || bsaInvalida(valueFor('bsa'));
  const status = $('#bsaStatus');
  if (invalid) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  status.textContent = invalid ? 'Introduce un BSA entre 0 y 100 %.' : '';
  status.hidden = !invalid;
}
function updatePasiStatus() {
  const el = $('#pasiStatus');
  if (!el) return;
  const result = calculatePasi(answers());
  el.dataset.state = result.state;
  el.textContent = pasiResultText(result);
}
function filledCount() { return Object.values(answers()).filter(isConsigned).length; }
function updateStatus() {
  syncDraftToRegistry();
  updateDraftVisitStatus();
  updateExportButtons();
}
function optionHtml(options, selected, emptyLabel = 'Sin consignar') {
  return '<option value="">' + escapeText(emptyLabel) + '</option>' + options.map(o => {
    const v = typeof o === 'string' ? o : o.value, txt = typeof o === 'string' ? o : o.text;
    return '<option value="' + escapeText(v) + '"' + (v === selected ? ' selected' : '') + '>' + escapeText(txt) + '</option>';
  }).join('');
}
// Etiquetas de pantalla. Se conserva el diccionario de intercambio de Valme.
const psoFieldLabels = new Map(Object.entries({
  fecha_inicio_psoriasis: 'Fecha de inicio', fecha_diagnostico_psoriasis: 'Fecha de diagnóstico',
  desenc_infeccion: 'Infección', desenc_estres: 'Estrés', desenc_farmacos: 'Fármacos',
  desenc_traumatismo_friccion: 'Traumatismo o fricción', desenc_retirada_corticoides: 'Retirada de corticoides',
  desenc_otros: 'Otros desencadenantes', comorb_sindrome_metabolico: 'Síndrome metabólico',
  comorb_esteatosis_hepatica: 'Esteatosis hepática', comorb_alteracion_transaminasas: 'Alteración de transaminasas',
  comorb_hepatopatia_cronica: 'Hepatopatía crónica', comorb_cardiopatia_isquemica: 'Cardiopatía isquémica',
  comorb_insuficiencia_cardiaca: 'Insuficiencia cardíaca', comorb_enfermedad_vascular_periferica: 'Enfermedad vascular periférica',
  fisuracion: 'Fisuración', observaciones_clinicas: 'Observaciones clínicas',
  impresion_clinica: 'Impresión clínica', objetivo_terapeutico: 'Objetivo terapéutico',
}));
function fieldHtml(f) {
  const title = escapeText(psoFieldLabels.get(f.key) || f.label);
  const key = f.key;
  const val = valueFor(key);
  const attr = 'data-field="' + escapeText(key) + '"';
  if (['contexto', 'derivado', 'derivado-presentacion', 'triestado', 'tratamiento-explicito', 'cuestionario'].includes(f.kind)) return '';
  const selectOptions = {
    curso_evolutivo: course, fenotipo: phenotypes,
    seguimiento_adherencia_categoria: adherences,
    eva_prurito: globalThis.NexusCuestionarios.eva.enteros,
    eva_dolor: globalThis.NexusCuestionarios.eva.enteros,
  };
  if (selectOptions[key]) return '<label class="nx-campo nx-campo__etiqueta field-block">' + title + '<select class="nx-campo__control" ' + attr + '>' + optionHtml(selectOptions[key], val) + '</select></label>';
  const isDate = ['fecha_inicio_psoriasis', 'fecha_diagnostico_psoriasis'].includes(key);
  const isLong = f.kind === 'texto' || /observaciones|impresion|objetivo|comentarios|motivo_suspension|respuesta_previa|ajuste_terapeutico|motivo_cambio/.test(key);
  if (isLong) {
    const wide = ['impresion_clinica', 'objetivo_terapeutico'].includes(key) ? '' : ' wide';
    return '<label class="nx-campo nx-campo__etiqueta field-block' + wide + '">' + title + '<textarea rows="2" class="nx-campo__control" ' + attr + '>' + escapeText(val) + '</textarea></label>';
  }
  return '<label class="nx-campo nx-campo__etiqueta field-block">' + title + '<input class="nx-campo__control" ' + attr + ' type="' + (isDate ? 'date' : 'text') + '" value="' + escapeText(val) + '"></label>';
}
function dlqiQuestionnaire() {
  const result = DLQI_QUESTIONS.map((question, i) => {
    const label = '<div class="dlqi-candidate__question" id="pso-dlqi-' + i + '">' + (i + 1) + '. ' + escapeText(question) + '</div>';
    if (i === 6) {
      const main = valueFor('extra_dlqi_q7_main');
      const detail = valueFor('extra_dlqi_q7_detail');
      return '<div class="dlqi-candidate__item" data-question="dlqi_q7">' + label +
        '<label class="nx-campo nx-campo__etiqueta">Respuesta<select class="nx-campo__control" aria-labelledby="pso-dlqi-' + i + '" data-field="extra_dlqi_q7_main" data-dlqi-special="main">' +
        optionHtml(DLQI_Q7_MAIN_OPTIONS, main, 'Sin responder') + '</select></label>' +
        (main === 'No' ? '<label class="nx-campo nx-campo__etiqueta">' + escapeText(globalThis.NexusCuestionarios.dlqi.Q7_DETAIL_TEXT) + '<select class="nx-campo__control" data-field="extra_dlqi_q7_detail" data-dlqi-special="detail">' +
          optionHtml(DLQI_Q7_DETAIL_OPTIONS, detail, 'Sin responder') + '</select></label>' : '') +
        '</div>';
    }
    const opts = dlqiOptionsFor(i);
    const k = dlqiKey(i);
    return '<div class="dlqi-candidate__item" data-question="' + k + '">' + label +
      '<label class="nx-campo nx-campo__etiqueta">Respuesta<select class="nx-campo__control" aria-labelledby="pso-dlqi-' + i + '" data-field="' + k + '">' + optionHtml(opts, valueFor(k), 'Sin responder') + '</select></label></div>';
  }).join('');
  return '<div class="dlqi-candidate"><p class="warning-inline">' + escapeText(DLQI_WARNING) + '</p>' +
    '<div class="dlqi-candidate__list">' + result + '</div>' +
    '<div class="derived"><strong>DLQI</strong><span id="dlqiResult" role="status">' +
    escapeText(dlqiResultText(dlqiResult(valueFor))) + '</span></div></div>';
}
function pure4Questionnaire(fields) {
  const questions = fields.filter(f => f.kind === 'cuestionario');
  const hasLegacyAnswers = questions.some(f => ['Sí', 'No'].includes(valueFor(f.key)));
  const controls = questions.map((f, index) =>
    '<div class="dlqi-candidate__item"><label class="dlqi-candidate__question" for="pso-pure-' + index + '">' +
    (index + 1) + '. ' + escapeText(f.label) + '</label>' +
    '<select id="pso-pure-' + index + '" class="nx-campo__control" data-field="' + escapeText(f.key) + '">' +
    optionHtml(PURE4_OPTIONS, valueFor(f.key)) + '</select></div>'
  ).join('');
  return (hasLegacyAnswers ? '<p class="help">Los enunciados se han actualizado. Registra las respuestas a las preguntas de esta versión.</p>' : '') +
    '<div class="dlqi-candidate__list">' + controls + '</div>';
}
function updateDlqiStatus() {
  const el = $('#dlqiResult');
  if (el) {
    const result=dlqiResult(valueFor);
    el.textContent = dlqiResultText(result);
    $('#psoProgress').textContent='DLQI ' + (result.answered ?? 0) + '/10 · Borrador';
  }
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
  let html = '<div class="chip-group nx-bloque" data-chip-group="' + escapeText(group.id) + '"><div class="chip-group__head nx-bloque__cabecera"><strong>' + label + '</strong>';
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
        escapeText(psoFieldLabels.get(key) || f?.label || key) + '</button>';
    }
  }
  html += '</div></div>';
  return html;
}
function triStateHtml(fields) {
  if (!fields.length) return '';
  const groups = gruposDeSeccion(fields[0].section);
  return groups.filter(group => group.id !== 'tratamientoPrevio').map(renderChipGroup).join('');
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
    let html = '<div class="habit-detail"><h4>' + escapeText(c.label) + '</h4>' +
      '<label class="nx-campo nx-campo__etiqueta">Situación<select class="nx-campo__control" data-field="' + c.status + '" data-habit-status="' + name + '">' + choices + '</select></label>';
    if (status === 'Fumador actual' || status === 'Consumo actual') {
      html += '<label class="nx-campo nx-campo__etiqueta">' + (name === 'tabaco' ? 'Cigarrillos por día' : 'Bebidas por semana') +
        '<input class="nx-campo__control" type="number" min="0" max="10000" step="1" data-field="' + c.quantity + '" value="' + escapeText(valueFor(c.quantity)) + '" placeholder="Sin consignar"></label>';
    } else if (status === 'Exfumador' && c.former) {
      html += '<label class="nx-campo nx-campo__etiqueta">Años desde abandono<input class="nx-campo__control" type="number" min="0" max="120" step="0.5" data-field="' + c.former + '" value="' + escapeText(valueFor(c.former)) + '" placeholder="Sin consignar"></label>';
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
  if (!selected.length) return '';
  return '<div class="chips"><strong>Zonas especiales</strong>' +
    selected.map(z => '<span class="tag">' + escapeText(z.label) + '</span>').join('') + '</div>';
}
const MED_CARDS = {
  previo: { title: 'Tratamiento previo', add: '+ Añadir previo' },
  entrada: { title: 'Tratamiento de entrada', add: '+ Añadir tratamiento de entrada' },
  prescripcion: { title: 'Prescripción', add: '+ Prescribir' }
};
const MED_INDEXES = Array.from({ length: MAX_TARJETAS_MEDICACION }, (_, index) => index + 1);
const MED_VIAS = ['Oral', 'Tópica', 'Subcutánea', 'Intramuscular', 'Intravenosa'];
const MED_OTRA = '__pso_med_otra__';

function medPautas() {
  const catalogo = window.FarmaciaPautasCatalog?.PAUTAS_CATALOG || [];
  return [...new Set(catalogo.filter(p => p.pauta_codigo !== 'OTRO').map(p => p.pauta_label).filter(Boolean))];
}

function medSlot(tipo, familia, index) {
  return activeScope() + '|med:' + tipo + '|' + familia + '|' + index;
}
function medCardHasData(tipo, familia, index) {
  return Object.values(clavesTarjetaMedicacion(current.visit, tipo, familia, index)).some(key => isConsigned(valueFor(key)));
}
function medCardIndexes(tipo, familia = '') {
  return MED_INDEXES.filter(index => slots.has(medSlot(tipo, familia, index)) || medCardHasData(tipo, familia, index));
}
function medButtonHtml(tipo, familia = '') {
  const full = medCardIndexes(tipo, familia).length >= MAX_TARJETAS_MEDICACION;
  const label = MED_CARDS[tipo].add;
  const familyName = FAMILIAS_TRATAMIENTO.find(f => f.key === familia)?.name;
  return '<button class="nx-boton nx-boton--secundario nx-boton--pequeno" type="button" data-med-add="' + tipo +
    '" data-med-family="' + familia + '"' + (familyName ? ' aria-label="' + escapeText(label + ' · ' + familyName) + '"' : '') +
    (full ? ' disabled' : '') + '>' + label + '</button>' +
    (full ? '<span class="help">Máximo de ' + MAX_TARJETAS_MEDICACION + ' tarjetas de este tipo.</span>' : '');
}
function medTextField(key, part, label, family, wide = false) {
  const search = part === 'nombre';
  return '<div class="pso-med-field' + (wide || search ? ' pso-med-field--wide' : '') +
    '"><label class="nx-campo nx-campo__etiqueta">' + label + '<input class="nx-campo__control" data-field="' + key +
    '" data-med-part="' + part + '" type="' + (search ? 'search' : 'text') + '"' +
    (search ? ' data-drug-search="1" data-drug-family="' + family + '" aria-controls="med-results-' + key + '"' : '') +
    ' maxlength="' + (wide ? 1000 : 250) + '" value="' + escapeText(valueFor(key)) + '" autocomplete="off" placeholder="' +
    (search ? 'Escribir o buscar en catálogo local' : 'Sin consignar') + '"></label>' +
    (search && family !== 'fototerapia' ? '<button type="button" class="pso-cima nx-boton nx-boton--secundario">Buscar en CIMA</button>' : '') +
    (search ? '<ul id="med-results-' + key + '" class="d02-suggestions" data-suggestions-for="' + key +
      '" aria-label="Sugerencias del catálogo local" hidden></ul>' : '') + '</div>';
}
function medRegimenSelect(key, part, label, options, otherLabel) {
  const value = valueFor(key);
  // El campo guardado conserva el texto clínico, incluido el de borradores anteriores.
  const other = isConsigned(value) && !options.includes(value);
  return '<div class="pso-med-field"><label class="nx-campo nx-campo__etiqueta">' + label +
    '<select class="nx-campo__control" data-field="' + key + '" data-med-part="' + part + '"' +
    ' data-med-regimen-select aria-controls="med-other-' + key + '">' +
    optionHtml([...options, { value: MED_OTRA, text: otherLabel }], other ? MED_OTRA : value) + '</select></label>' +
    '<label class="nx-campo nx-campo__etiqueta pso-med-other" id="med-other-' + key + '"' + (other ? '' : ' hidden') + '>' +
    otherLabel + '<input class="nx-campo__control" type="text" data-med-part="' + part + '_otra" data-med-regimen-other="' + key +
    '" maxlength="250" autocomplete="off" value="' + escapeText(other ? value : '') + '"></label></div>';
}
function medRegimenHtml(keys, family, ajuste = false) {
  const prefijo = ajuste ? 'ajuste_' : '';
  const fototerapia = family === 'fototerapia';
  const dosis = fototerapia ? 'Dosis o intensidad' : 'Dosis';
  const pauta = fototerapia ? 'Pauta o frecuencia' : 'Pauta';
  return medTextField(keys[prefijo + 'dosis'], prefijo + 'dosis', ajuste ? dosis + ' ajustada' : dosis) +
    (fototerapia ? '' : medRegimenSelect(keys[prefijo + 'via'], prefijo + 'via', ajuste ? 'Vía ajustada' : 'Vía', MED_VIAS, 'Otra vía')) +
    medRegimenSelect(keys[prefijo + 'pauta'], prefijo + 'pauta', ajuste ? pauta + ' ajustada' : pauta,
      medPautas(), fototerapia ? 'Otra frecuencia' : 'Otra pauta');
}
function medPresentationHtml(key, family, nombre) {
  const chosen = valueFor(key);
  const options = nombre.trim() ? buscarDemoTratamientos(family, nombre)
    .filter(result => result.presentacionEtiqueta && result.nombre.toLowerCase() === nombre.trim().toLowerCase())
    .map(result => result.presentacionEtiqueta) : [];
  if (chosen && !options.includes(chosen)) {
    if (chosen.startsWith('CN ')) return '<div class="nx-campo"><span class="nx-campo__etiqueta">Presentación seleccionada</span>' +
      '<output class="dc-presentacion" data-med-part="presentacion">' + escapeText(chosen) + '</output></div>';
    options.push(chosen);
  }
  return options.length ? '<label class="nx-campo nx-campo__etiqueta">Presentación' +
    '<select class="nx-campo__control" data-med-part="presentacion">' +
    optionHtml(options, chosen) + '</select></label>' : '';
}
function medCardHtml(tipo, familia, index) {
  const keys = clavesTarjetaMedicacion(current.visit, tipo, familia, index);
  const family = tipo === 'previo' ? valueFor(keys.familia) : familia;
  const fieldLabel = family === 'fototerapia' ? 'Modalidad' : 'Medicamento';
  const catalogFamily = family === 'otros' ? '' : family;
  const presentation = keys.presentacion ? medPresentationHtml(keys.presentacion, catalogFamily, valueFor(keys.nombre)) : '';
  const presentationField = keys.presentacion ? '<div class="pso-med-field pso-med-field--wide" data-med-presentation="' +
    keys.presentacion + '"' + (presentation ? '' : ' hidden') + '>' + presentation + '</div>' : '';
  const options = [...FAMILIAS_TRATAMIENTO.map(f => ({ value: f.key, text: f.name })), { value: 'otros', text: 'Otros' }];
  const familySelect = tipo === 'previo' ? '<label class="nx-campo nx-campo__etiqueta pso-med-field--wide">Familia' +
    '<select class="nx-campo__control" data-field="' + keys.familia + '" data-med-part="familia">' +
    optionHtml(options, family) + '</select></label>' : '';
  const details = tipo === 'previo'
    ? medTextField(keys.motivo, 'motivo', 'Motivo de suspensión, si consta', '', true) + medTextField(keys.respuesta, 'respuesta', 'Respuesta', '', true)
    : (keys.induccion
      ? '<label class="nx-campo nx-campo__etiqueta">Inducción<select class="nx-campo__control" data-med-part="induccion" data-field="' +
        keys.induccion + '">' + optionHtml(['Sí', 'No'], valueFor(keys.induccion)) + '</select></label>' : '');
  const choice = (part,label,options) => keys[part] ?
    '<label class="nx-campo nx-campo__etiqueta">' + label + '<select class="nx-campo__control" data-med-part="' + part +
    '" data-field="' + keys[part] + '">' + optionHtml(options,valueFor(keys[part])) + '</select></label>' : '';
  const actions = choice('inicio','Inicio',['Nuevo','Ya programado']) + choice('revisar_fh','Revisar con FH (sin envío)',['Sí','No']);
  const title = MED_CARDS[tipo].title + ' ' + index;
  return '<article class="pso-med-card" data-med-card="' + tipo + '" data-med-family="' + familia +
    '" data-med-index="' + index + '" aria-label="' + title + '">' +
    '<div class="pso-med-card__head"><strong>' + title + '</strong>' +
    '<button class="nx-boton nx-boton--peligro nx-boton--pequeno" type="button" data-med-remove title="Quitar ' +
    title.toLowerCase() + '">Quitar</button></div><div class="pso-med-grid">' + familySelect +
    medTextField(keys.nombre, 'nombre', fieldLabel, catalogFamily) + presentationField + medRegimenHtml(keys, family) +
    details + actions + '</div>' + (keys.decision ? medDecisionHtml(keys, family) : '') + '</article>';
}
function medDecisionHtml(keys, family) {
  const currentDecision = valueFor(keys.decision);
  const buttons = DECISIONES_MEDICACION.map(value => {
    const active = value === currentDecision;
    return '<button type="button" class="nx-boton nx-boton--' + (active ? 'principal' : 'secundario') +
      ' nx-boton--pequeno" data-med-decision="' + value + '" aria-pressed="' + active + '">' + value + '</button>';
  }).join('');
  return '<div class="pso-med-decision"><div role="group" aria-label="Decisión en esta visita">' +
    '<span class="nx-campo__etiqueta">Decisión en esta visita</span><div class="nx-acciones pso-med-actions">' + buttons + '</div></div>' +
    (currentDecision ? '<div class="pso-med-grid">' + medTextField(keys.motivo, 'motivo', 'Motivo documentado', '', true) +
      (currentDecision === 'Ajustar' ? '<strong class="pso-med-field--wide">Régimen ajustado</strong>' + medRegimenHtml(keys, family, true) : '') +
      '</div>' : '') + '</div>';
}
function medLegacyHtml(title, values) {
  const consignados = values.filter(Boolean);
  return consignados.length ? '<div class="pso-med-legacy"><strong>' + title + '</strong><ul>' +
    consignados.map(value => '<li>' + escapeText(value) + '</li>').join('') + '</ul></div>' : '';
}
function priorMedHtml() {
  const rows = medCardIndexes('previo').map(index => medCardHtml('previo', '', index)).join('');
  const explicit = LEGACY_PRIOR_FIELDS.filter(key => isConsigned(valueFor(key))).map(key =>
    claveEtiqueta(key) + ': ' + valorLegible(key, valueFor(key)));
  const oldLines = extraerLineas(answers(), 'primera').map(etiquetaLinea);
  return '<div class="pso-med-family"><div class="pso-med-family__head"><h3>Tratamientos previos</h3>' +
    '<div class="nx-acciones pso-med-actions">' + medButtonHtml('previo') + '</div></div>' + rows +
    medLegacyHtml('Antecedentes del formato anterior', explicit) +
    medLegacyHtml('Tratamientos documentados en el formato anterior', oldLines) + '</div>';
}
function renderTherapyBlock(visit) {
  return '<div id="rx11"></div>';
}
function montarMedicacion(){
  const box=$('#rx11');
  if(box&&current.pathology==='pso'&&current.activeVisitId)montarRx(box,current,current.rx11,mem=>{
    current.rx11=mem;markEdited();persistSession();
  });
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
    '<div class="chips">' + chips + '</div></div>';
}
function symptomsHtml(fields) {
  const chips = fields.filter(f => f.kind === 'triestado');
  const base = fields.filter(f => ['eva_prurito', 'eva_dolor'].includes(f.key));
  return triStateHtml(chips) +
    '<div class="fields nx-formulario followup-symptoms-fields">' +
    base.map(f => fieldHtml({ ...f, label: f.label + ' (0–10)' })).join('') + '</div>' +
    '<div class="followup-intensity-grid">' +
    followupChoiceHtml('alteracion_funcional', intensity, 'Alteración funcional') +
    followupChoiceHtml('alteracion_sueno', intensity, 'Alteración del sueño') + '</div>';
}
function pasiHtml(fields) {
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
      return '<label class="nx-campo nx-campo__etiqueta">' + label + '<select class="nx-campo__control" data-field="' + escapeText(f.key) + '">' + optionHtml(choices, valueFor(f.key)) + '</select></label>';
    }).join('');
    return '<div class="followup-pasi-region" role="group" aria-label="' + escapeText(title) + '"><h4>' + escapeText(title) + '</h4><div class="followup-pasi-region-grid">' + controls + '</div></div>';
  }).join('');
  const notes = fields.find(f => f.key === 'observaciones_clinicas');
  const nails = fields.filter(f => f.kind === 'triestado');
  return '<div class="followup-activity-top">' +
    '<div class="nx-campo"><label class="nx-campo__etiqueta" for="psoBsa">BSA (%)</label>' +
    '<input id="psoBsa" class="nx-campo__control" data-field="bsa" type="number" min="0" max="100" step="any" value="' + escapeText(valueFor('bsa')) + '" placeholder="Sin consignar" aria-describedby="bsaStatus">' +
    '<small id="bsaStatus" class="warning-inline" role="status" hidden></small></div>' +
    '<label class="nx-campo nx-campo__etiqueta">PGA (0–5)<select class="nx-campo__control" data-field="pga">' + optionHtml(['0', '1', '2', '3', '4', '5'], valueFor('pga')) + '</select></label></div>' +
    '<div class="derived followup-score"><strong>PASI</strong><span id="pasiStatus" role="status" aria-live="polite"></span></div>' +
    '<div class="followup-pasi-regions">' + html + '</div>' + triStateHtml(nails) +
    '<div class="fields nx-formulario">' + (notes ? fieldHtml(notes) : '') + '</div>';
}
function followupDecisionHtml() {
  const adverse = valueFor('seguimiento_efectos_adversos');
  const adherence = followupChoiceHtml('seguimiento_adherencia_categoria', adherences, 'Adherencia');
  const effects = followupChoiceHtml('seguimiento_efectos_adversos', [
    { value: '1', label: 'Sí, referidos' }, { value: '0', label: 'No referidos' },
  ], 'Efectos adversos');
  const details = adverse === '1' ? '<label class="nx-campo nx-campo__etiqueta followup-conditional-field">Descripción de los efectos adversos<textarea class="nx-campo__control" data-field="extra_seg_efectos_adversos_detalle">' + escapeText(valueFor('extra_seg_efectos_adversos_detalle')) + '</textarea></label>' : '';
  const previous = ['extra_seg_decision_tipo', 'seguimiento_ajuste_terapeutico', 'seguimiento_motivo_cambio']
    .filter(key => isConsigned(valueFor(key))).map(key => claveEtiqueta(key) + ': ' + valorLegible(key, valueFor(key)));
  return '<div class="followup-review-grid"><div class="followup-review-panel">' + adherence + '</div>' +
    '<div class="followup-review-panel">' + effects + details + '</div></div>' +
    medLegacyHtml('Decisión general del formato anterior', previous);
}
function planHtml(fields) {
  const other = fields.filter(f => f.key !== 'proxima_revision');
  return '<div class="fields nx-formulario pso-plan-grid">' + other.map(fieldHtml).join('') + '</div>' +
    '<div class="followup-plan-date"><label class="nx-campo nx-campo__etiqueta">Fecha prevista de revisión' +
    '<input class="nx-campo__control" type="date" data-field="extra_seg_proxima_fecha_prevista" value="' + escapeText(valueFor('extra_seg_proxima_fecha_prevista')) + '"></label>' +
    '<label class="nx-campo nx-campo__etiqueta">Plazo o indicaciones para la próxima revisión' +
    '<textarea class="nx-campo__control" data-field="proxima_revision">' + escapeText(valueFor('proxima_revision')) + '</textarea></label></div>';
}
function renderSection(section) {
  const [key, name] = section;
  const fields = PSO_VALME_FIELDS.filter(f => f.section === key);
  const isTherapy = key === '10 Tratamiento primera visita' || key === '11 Tratamiento seguimiento';
  let body;
  if (isTherapy) body = renderTherapyBlock(current.visit);
  else if (key === '05 Exploración/PASI') body = pasiHtml(fields);
  else if (key === '06 Síntomas') body = symptomsHtml(fields);
  else if (key === '07 DLQI') body = dlqiQuestionnaire();
  else if (key === '08 PURE-4') body = pure4Questionnaire(fields);
  else if (key === '12 Seguimiento terapéutico') body = followupDecisionHtml();
  else if (key === '13 Plan') body = planHtml(fields);
  else {
    const chips = fields.filter(f => f.kind === 'triestado');
    const other = fields.filter(f => f.kind !== 'triestado' && !LEGACY_PRIOR_FIELDS.includes(f.key));
    const history = key === '02 Historia de PsO';
    const initial = history ? other.filter(f => f.key !== 'desenc_otros').map(fieldHtml).join('') : '';
    const rest = other.filter(f => !history || f.key === 'desenc_otros').map(fieldHtml).join('');
    body = initial ? '<div class="anamnesis-group-container pso-history-grid">' + initial + '</div>' : '';
    body += triStateHtml(chips);
    if (history || key === '03 Comorbilidades') body += habitDetails(key);
    if (key === '04 Localizaciones') body += '<div id="zoneSummary">' + zoneSummary() + '</div>';
    if (rest) body += '<div class="fields nx-formulario">' + rest + '</div>';
    if (history) body += priorMedHtml();
  }
  const shownTitle = current.visit === 'seguimiento' ? (followupTitles[key] || name) : name;
  const icons = {'02':'fa-history','03':'fa-notes-medical','04':'fa-map-marker-alt','05':'fa-stethoscope','06':'fa-heartbeat','07':'fa-clipboard-check','08':'fa-list-alt','09':'fa-share-square','10':'fa-pills','11':'fa-pills','12':'fa-clipboard-check','13':'fa-calendar-alt'};
  return '<details class="section collapsible-section" data-section="' + escapeText(key) + '">' +
    '<summary class="collapsible-header"><span class="header-icon-text"><i class="fas ' + (icons[key.slice(0,2)] || 'fa-clipboard-list') + '" aria-hidden="true"></i>' + escapeText(shownTitle) + '</span><i class="fas fa-chevron-down arrow" aria-hidden="true"></i></summary>' +
    '<div class="section-body">' + body + '</div></details>';
}
function actualizarNombre(input, nombre) {
  const {medCard: tipo,medFamily: family,medIndex} = input.closest('[data-med-card]').dataset;
  const keys = clavesTarjetaMedicacion(current.visit,tipo,family,Number(medIndex));
  const previo = valueFor(keys.nombre);
  if (previo && previo!==nombre) {
    const dependientes = Object.entries(keys).filter(([part,key])=>!['nombre','familia'].includes(part) && isConsigned(valueFor(key)));
    if (dependientes.length) {
      if (!window.confirm('¿Cambiar el medicamento o la modalidad y borrar los datos asociados a esta tarjeta?')) {
        input.value=previo;
        return;
      }
      dependientes.forEach(([,key])=>delete answers()[key]);
      setField(keys.nombre,nombre);
      render(true);
      input=$(medCardSelector(tipo,family,medIndex)+' [data-med-part="nombre"]');
      input.focus();
    }
  }
  input.value=nombre;
  setField(keys.nombre, nombre);
  const presentation = input.closest('[data-med-card]').querySelector('[data-med-presentation]');
  if (presentation) {
    presentation.innerHTML = medPresentationHtml(keys.presentacion, input.dataset.drugFamily, nombre);
    presentation.hidden = !presentation.firstElementChild;
  }
  renderDrugSuggestions(input);
}
function renderDrugSuggestions(input) {
  const key = input.dataset.field;
  const list = document.getElementById('med-results-' + key);
  if (!list) return;
  const query = input.value.trim();
  const family = input.dataset.drugFamily;
  const results = query ? buscarDemoTratamientos(family, query).filter(result => family || result.familia !== 'fototerapia') : [];
  list.replaceChildren();
  list.hidden = !results.length;
  for (const name of new Set(results.map(result => result.nombre))) {
    const li = makeEl('li');
    const btn = makeEl('button', 'd02-suggestion');
    btn.type = 'button';
    btn.append(makeEl('span', 'd02-suggestion__name', name));
    btn.addEventListener('click', () => {
      actualizarNombre(input, name);
      const refreshed = document.getElementById('med-results-' + key);
      refreshed.hidden=true;
      $('[data-field="' + key + '"]').focus();
    });
    li.append(btn);
    list.append(li);
  }
}

function medCardSelector(tipo, familia, index) {
  return '[data-med-card="' + tipo + '"][data-med-family="' + familia + '"][data-med-index="' + index + '"]';
}
function elegirCimaPsO(button) {
  const card=button.closest('[data-med-card]');
  const {medCard:tipo,medFamily:familia,medIndex:index}=card.dataset;
  const keys=clavesTarjetaMedicacion(current.visit,tipo,familia,Number(index));
  const scope=activeScope();
  const vigente=()=>button.isConnected && !identityBlocked() && current.view==='visit' &&
    current.pathology==='pso' && scope===activeScope() && (familia || valueFor(keys.familia))!=='fototerapia';
  abrirCima({origen:button,vigente,aplicar:({nombre,cn,presentacion})=>{
    if(!vigente())return;
    const envase=presentacion && cn ? 'CN ' + cn + ' · ' + presentacion : '';
    if(nombre===valueFor(keys.nombre) && envase===valueFor(keys.presentacion))return;
    const datos=Object.entries(keys).filter(([part,key])=>part!=='familia' && isConsigned(valueFor(key)));
    const sustituye=(!valueFor(keys.nombre) && datos.length>0) || !!valueFor(keys.nombre) && valueFor(keys.nombre)!==nombre ||
      !!valueFor(keys.presentacion) && valueFor(keys.presentacion)!==envase;
    if(sustituye && !window.confirm('¿Sustituir el producto y borrar los datos asociados de esta tarjeta? Las demás tarjetas se conservarán.'))return;
    if(sustituye)datos.forEach(([,key])=>delete answers()[key]);
    const a=answers();
    a[keys.nombre]=nombre;
    if(envase)a[keys.presentacion]=envase;
    else delete a[keys.presentacion];
    markEdited();
    render(true);
    $(medCardSelector(tipo,familia,index)+' [data-med-part="nombre"]')?.focus();
  }});
}
function bindMedication() {
  $$('.pso-cima').forEach(button=>button.addEventListener('click',()=>elegirCimaPsO(button)));
  $$('[data-med-add]').forEach(button => button.addEventListener('click', () => {
    const { medAdd: tipo, medFamily: family } = button.dataset;
    const indexes = medCardIndexes(tipo, family);
    let index = indexes.find(i => !medCardHasData(tipo, family, i));
    if (!index) {
      index = MED_INDEXES.find(i => !indexes.includes(i));
      if (!index) return;
      slots.set(medSlot(tipo, family, index), 1);
      markEdited();
      render(true);
    }
    const firstPart = tipo === 'previo' ? 'familia' : 'nombre';
    $(medCardSelector(tipo, family, index) + ' [data-med-part="' + firstPart + '"]')?.focus();
  }));
  $$('[data-med-remove]').forEach(button => button.addEventListener('click', () => {
    const { medCard: tipo, medFamily: family, medIndex } = button.closest('[data-med-card]').dataset;
    const keys = Object.values(clavesTarjetaMedicacion(current.visit, tipo, family, Number(medIndex)));
    if (keys.some(key => isConsigned(valueFor(key))) && !window.confirm('¿Quitar los datos de esta tarjeta del borrador?')) return;
    slots.delete(medSlot(tipo, family, Number(medIndex)));
    keys.forEach(key => delete answers()[key]);
    markEdited();
    render(true);
    $('[data-med-add="' + tipo + '"][data-med-family="' + family + '"]')?.focus();
  }));
  $$('[data-med-decision]').forEach(button => button.addEventListener('click', () => {
    const { medCard: tipo, medFamily: family, medIndex } = button.closest('[data-med-card]').dataset;
    const keys = clavesTarjetaMedicacion(current.visit, tipo, family, Number(medIndex));
    const selected = button.dataset.medDecision;
    const next = valueFor(keys.decision) === selected ? '' : selected;
    const conditional = [keys.motivo, keys.ajuste_dosis, keys.ajuste_via, keys.ajuste_pauta].filter(Boolean);
    if (conditional.some(key => isConsigned(valueFor(key))) &&
        !window.confirm('¿Cambiar la decisión y retirar el motivo o el régimen ajustado de esta tarjeta?')) return;
    conditional.forEach(key => delete answers()[key]);
    setField(keys.decision, next);
    render(true);
    $(medCardSelector(tipo, family, medIndex) + ' [data-med-decision="' + selected + '"]')?.focus();
  }));
  $$('[data-med-regimen-other]').forEach(input => input.addEventListener('input', () => {
    setField(input.dataset.medRegimenOther, input.value);
  }));
  $$('[data-med-presentation]').forEach(field => field.addEventListener('change', event => {
    setField(field.dataset.medPresentation, event.target.value);
  }));
  $$('[data-drug-search]').forEach(input => {
    const list = document.getElementById(input.getAttribute('aria-controls'));
    const field = input.closest('.pso-med-field');
    field.addEventListener('focusout', event => { if (!field.contains(event.relatedTarget)) list.hidden = true; });
    field.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !list.hidden) {
        event.preventDefault();
        list.hidden = true;
        input.focus();
      } else if (event.key === 'ArrowDown' && event.target === input && !list.hidden) {
        event.preventDefault();
        list.querySelector('button')?.focus();
      }
    });
  });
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
// Las respuestas condicionales reconstruyen la sección. Mantener el recorrido de Tab.
function restoreFieldFocus(el) {
  for (const attr of ['data-chip', 'data-chip-no', 'data-chip-none', 'data-field']) {
    if (!el.hasAttribute(attr)) continue;
    const value = CSS.escape(el.getAttribute(attr));
    $('#clinicalSections [' + attr + '="' + value + '"]')?.focus({ preventScroll: true });
    break;
  }
}
function bind() {
  bindMedication();
  $$('[data-choice-field]').forEach(el => el.addEventListener('click', () => {
    const key = el.dataset.choiceField;
    const old = valueFor(key);
    const next = old === el.dataset.choiceValue ? '' : el.dataset.choiceValue;
    if (key === 'seguimiento_efectos_adversos' && old === '1' && next !== '1' &&
        isConsigned(valueFor('extra_seg_efectos_adversos_detalle'))) {
      if (!window.confirm('Este cambio eliminará la descripción de efectos adversos de este borrador. ¿Confirmas?')) return;
      delete answers()['extra_seg_efectos_adversos_detalle'];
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
    restoreFieldFocus(el);
  }));
  $$('[data-chip-no]').forEach(el => el.addEventListener('click', () => {
    const key = el.dataset.chipNo;
    if (!clearHabitIfUnmarked(key)) return;
    handleChipClick(key, true);
    restoreFieldFocus(el);
  }));
  $$('[data-chip-none]').forEach(el => el.addEventListener('click', () => {
    handleNoneClick(el.dataset.chipNone);
    restoreFieldFocus(el);
  }));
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
        restoreFieldFocus(el);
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
        restoreFieldFocus(el);
        return;
      }
      if (el.dataset.medPart === 'familia') {
        const index = Number(el.closest('[data-med-card]').dataset.medIndex);
        const keys = clavesTarjetaMedicacion(current.visit, 'previo', '', index);
        const farmacologicos = [keys.via, keys.presentacion].filter(key => isConsigned(valueFor(key)));
        if (el.value === 'fototerapia' && farmacologicos.length) {
          if (!window.confirm('¿Cambiar a fototerapia y quitar la vía o la presentación farmacológica registrada?')) {
            el.value = valueFor(keys.familia);
            return;
          }
          for (const key of farmacologicos) delete answers()[key];
        }
        setField(keys.familia, el.value);
        render(true);
        $(medCardSelector('previo', '', index) + ' [data-med-part="familia"]')?.focus();
        return;
      }
      if (el.hasAttribute('data-med-regimen-select')) {
        const label = document.getElementById(el.getAttribute('aria-controls'));
        const detail = label.querySelector('input');
        const other = el.value === MED_OTRA;
        label.hidden = !other;
        detail.value = '';
        setField(el.dataset.field, other ? '' : el.value);
        if (other) detail.focus();
        return;
      }
      if (el.dataset.drugSearch) actualizarNombre(el, el.value);
      else setField(el.dataset.field, el.value);
      if (el.dataset.field === 'bsa') updateBsaStatus();
    });
  });

}
function identityBlocked() {
  return !current.turn || !current.patient || $('#patientCip').value.trim().toUpperCase() !== current.patient;
}
function canBuildRow() {
  return Boolean(current.turn && current.activeVisitId && current.patient && current.pathology === 'pso' &&
    fechaIsoValida(valueFor('fecha_visita')) && /^DEMO-[A-Z0-9-]{3,24}$/.test(current.patient));
}
function currentSignature() {
  return huella(jsonCanonico({rx11:current.rx11||[],
    turno: current.turn, patient: current.patient, patientName: current.patientName,
    patientSex: current.patientSex, birthDate: current.birthDate, pathology: current.pathology,
    visit: current.visit, activeVisitId: current.activeVisitId,
    ...diagnosticHeader(), date: valueFor('fecha_visita'), answers: cleanAnswersCopy(), prefills: current.prefills
  }));
}
function updateExportButtons() {
  const blocked = identityBlocked();
  const inVisit = current.view === 'visit' && current.pathology === 'pso' && Boolean(current.activeVisitId) && Boolean(current.patient);
  const sig = inVisit ? currentSignature() : '';
  const txt = $('#d02Txt'), row = $('#d02Row'), txtConfirm = $('#d02TxtConfirm'), rowConfirm = $('#d02RowConfirm');
  const restore = $('#d02Restore'), input = $('#d02Input');
  const hs = current.view==='visit' && current.pathology==='hs' && current.visit!=='multidisciplinar' && Boolean(current.patient && current.turn);
  $('#dermaInformeBtn').hidden=!(inVisit || hs);
  $('#dermaInformeBtn').disabled=blocked || !(inVisit || hs);
  $('#d02Export').hidden=!inVisit;
  $('#d02Tools .d02-export__nota').textContent=current.rx11?.length?'El formato anterior no admite las tarjetas R17. Usa Historia Clínica para conservar la medicación.':'JSON de ensayo. No escribe en Excel.';
  $('#d02Export').inert=blocked;
  txt.hidden=!inVisit;
  for (const btn of [$('#hsTxt'),$('#hsReview')]) {
    btn.hidden=!hs;
    btn.disabled=!hs || blocked;
  }
  $('#d02SelectNote').hidden=!inVisit || !noteState.text || noteState.signature!==sig;
  if (txt) txt.disabled = blocked || !inVisit;
  if (restore) restore.disabled = blocked || !inVisit;
  if (input) input.disabled = blocked || !inVisit;
  if (txtConfirm) {
    const show = Boolean(noteState.text && !noteState.confirmed && noteState.signature === sig);
    txtConfirm.hidden = !show;
    txtConfirm.disabled = blocked || !show;
  }
  if (row) row.disabled = !!current.rx11?.length || blocked || !inVisit || !noteState.confirmed || noteState.signature !== sig || !canBuildRow();
  if (rowConfirm) {
    const show = Boolean(rowPending && rowPending.signature === sig);
    rowConfirm.hidden = !show;
    rowConfirm.disabled = blocked || !show;
  }
  const reviewFH = $('#reviewFH');
  const fhBlocked = blocked || !current.activeVisitId || current.pathology !== 'pso' || current.view !== 'visit';
  if (reviewFH) reviewFH.disabled = current.visit === 'multidisciplinar' || (current.pathology==='hs' ? blocked : fhBlocked);
  if (noteState.confirmed && noteState.signature === sig && inVisit && !fechaIsoValida(valueFor('fecha_visita'))) {
    const status = $('#d02ExportStatus');
    if (status && !status.textContent) status.textContent = 'Indica una fecha de visita válida (AAAA-MM-DD) para poder copiar la fila.';
  }
}
function applyIdentityLock() {
  const blocked = identityBlocked();
  const turnOnlyBlocked = !current.turn;
  controlarHS(blocked);
  $('#secondaryChoice').disabled = $('#secondaryDx').disabled = $('#dxStatus').disabled = blocked || !current.pathology;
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
  if (rectify) rectify.disabled = !valid || current.pathology === 'hs' || Boolean(fixturePatientRecord(typed));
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
  const reference = $('#psoVisitReference');
  const show = current.view === 'visit' && current.visit === 'seguimiento' &&
    current.pathology === 'pso' && Boolean(current.activeVisitId);
  const persona = show ? paciente09(current.patient) : null;
  const fechaActo = valueFor('fecha_visita');
  const anterior = persona?.dx === 'PsO' && fechaIsoValida(fechaActo)
    ? persona.visits.findLast(v => v.date < fechaActo) : null;
  const hist = anterior ? { date: anterior.date, lastVisit: {
      tratamientoActual: nombres10(anterior), fechaInicioTratamiento: vigentes10(anterior)[0]?.started
    }} : show ? historiaSinteticaPara(current.patient, current.pathology, current.visit) : null;
  $('#psoReferenceEmpty').textContent = persona?.dx === 'PsO'
    ? (fechaIsoValida(fechaActo) ? 'Sin visita anterior a la fecha indicada' : 'Indica la fecha de visita')
    : 'Sin visita previa registrada';
  reference.hidden = !show;
  panel.classList.toggle('hidden', !hist);
  content.replaceChildren();
  if (!show) return;

  const date = hist ? formatDate(hist.date) : '';
  const referenceDate = $('#psoReferenceDate');
  referenceDate.textContent = date;
  referenceDate.hidden = !hist;
  if (hist) referenceDate.dateTime = hist.date;
  else referenceDate.removeAttribute('datetime');
  $('#psoReferenceEmpty').hidden = Boolean(hist);
  $('#psoReferenceTherapy').hidden = !hist;
  $('#psoReferenceTherapyStart').hidden = !hist;
  $('#txCurrent').textContent = tratamientoActualExplicito(hist) || 'Sin consignar';
  $('#txStart').textContent = formatDate(fechaInicioTratamientoExplicita(hist)) || 'Sin consignar';
  if (!hist) return;

  if (anterior) {
    const activas=vigentes10(anterior);
    if(activas.length!==1){
      $('#psoReferenceTherapyStart').hidden=true;
      $('#txCurrent').textContent=activas.map(t=>[t.drug,t.pauta,formatDate(t.started)].filter(Boolean).join(' · ')).join(' / ') || 'Sin consignar';
    }
    content.append(makeEl('p', '', anterior.note + ' · ' + anterior.zones));
    return;
  }
  const list = makeEl('ul', 'd02-history__antecedentes');
  for (const [key, value] of Object.entries(hist.antecedents || {})) {
    if (CAMPOS_PRECARGA_AUTORIZADOS.includes(key)) continue;
    const label = makeEl('span', 'd02-history__label', claveEtiqueta(key));
    const text = fechaIsoValida(value) ? formatDate(value) : valorLegible(key, value);
    const li = makeEl('li');
    li.append(label, makeEl('span', '', text));
    list.append(li);
  }
  content.append(list);

  const visitDate = valueFor('fecha_visita');
  const dateOk = fechaVisitaPosterior(visitDate, hist.date);
  if (!dateOk) prefillSelected.clear();

  const fields = makeEl('fieldset', 'd02-history__prefill');
  fields.append(makeEl('legend', 'd02-history__subtitulo', 'Recuperar en esta visita'));
  fields.append(makeEl('p', 'd02-history__nota', dateOk
    ? 'Marca los antecedentes que quieras recuperar. Se conservan las respuestas actuales.'
    : 'Para recuperar antecedentes, indica una fecha de visita posterior al ' + date + '.'));
  for (const field of CAMPOS_PRECARGA_AUTORIZADOS) {
    if (!Object.hasOwn(hist.prefill, field)) continue;
    const alreadyConsigned = valueFor(field) !== '';
    const canApply = dateOk && !alreadyConsigned;
    const row = makeEl('label', 'd02-history__check');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = 'd02Prefill_' + field;
    cb.dataset.prefillField = field;
    cb.disabled = !canApply;
    if (!canApply) prefillSelected.delete(field);
    cb.checked = canApply && prefillSelected.has(field);

    const label = field === 'loc_cuero_cabelludo' ? 'Afectación del cuero cabelludo' : claveEtiqueta(field);
    const details = makeEl('span', 'd02-history__check-copy');
    details.append(makeEl('strong', '', label + ': ' + valorLegible(field, hist.prefill[field])));
    if (alreadyConsigned) details.append(makeEl('small', '', 'Ya consignado en esta visita'));
    row.append(cb, details);
    fields.append(row);
  }
  const btn = makeEl('button', 'nx-boton nx-boton--secundario d02-history__aplicar', 'Recuperar seleccionados');
  btn.type = 'button';
  btn.id = 'd02ApplyPrefill';
  btn.disabled = !prefillSelected.size;
  fields.append(btn);
  content.append(fields);

  const status = makeEl('p', 'd02-history__estado');
  status.id = 'd02PrefillStatus';
  status.setAttribute('role', 'status');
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
  prefillSelected = new Set();
  markEdited();
  updateStatus();
  persistSession();
  render(true);
  const st = $('#d02PrefillStatus');
  if (st) st.textContent = applied === 1 ? 'Se ha recuperado 1 antecedente.' : 'Se han recuperado ' + applied + ' antecedentes.';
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
  $('.dv-pharmacy').hidden=conjunta || !current.pathology;
  $('#fhDestination').textContent='Solicitud FH';
  $('#reviewFH').title='Copiar solicitud al portapapeles';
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
  $('#statsView').hidden = current.view !== 'stats';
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
  syncSecondary();
  const patientNav = $('#patientNav');
  if (patientNav) {
    patientNav.disabled = !current.patient;
    const small = patientNav.querySelector('small');
    if (small) small.textContent = current.patient ? 'Resumen sintético' : 'Selecciona primero un CIP';
  }
  if (current.view === 'patient') { renderPatientDashboard(); return; }
  if (current.view === 'stats') {
    montarEstadisticas($('#statsContent'), cohorte09, id => {
      if (!paciente09(id) || !selectPatient(id)) return;
      activateView('patient');
    });
    return;
  }
  const form = $('#visitForm'), empty = $('#emptyState');
  const esHS = current.pathology==='hs' && current.view==='visit' && current.turn && current.patient;
  $('#dvDisease').textContent=esHS?'Hidradenitis supurativa':current.pathology==='pso'?'Psoriasis':'Dermatología';
  const codigo = window.FarmaciaCodigosPatologia.buscar(esHS?'Hidradenitis supurativa':current.pathology==='pso'?'Psoriasis':'');
  $('#dxCode').textContent = codigo ? 'CIE-10 · ' + codigo.cie10 + ' · ' + codigo.cie10Texto +
    (window.FarmaciaCodigosPatologia.TABLA.some(row=>row.cie10 === codigo.cie10 && row.pendiente) ? ' (correspondencia pendiente)' : '') : '';
  $('#patientName').readOnly=Boolean((conjunta || current.visit==='seguimiento') && fixturePatientRecord(current.patient)?.name);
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
    $('#dxTitle').textContent = 'Diagnóstico';
    $('#dxIcon').className = followup ? 'fas fa-notes-medical' : 'fas fa-stethoscope';
    $('#visitSubtitle').textContent = '';
  } else {
    $('#dxTitle').textContent = 'Diagnóstico';
    $('#dxIcon').className = followup ? 'fas fa-notes-medical' : 'fas fa-stethoscope';
    $('#visitSubtitle').textContent = '';
  }
  empty.classList.toggle('dv-error',Boolean(draftNotice));
  $('#emptyStateTitle').textContent = draftNotice;
  $('#emptyStateHint').textContent = '';
  applyIdentityLock();
  updateHistoryPanel();
  if (esHS) {
    empty.classList.add('hidden');
    $('#patientCip').value=current.patient;
    $('#patientName').value=current.patientName;
    $('#patientSex').value=current.patientSex;
    $('#birthDate').value=current.birthDate;
    $('#pathology').value='hs';
    $('#visitSubtitle').textContent='';
    montarHS(current,persistSession);
    applyIdentityLock();
    return;
  }
  if (current.view !== 'visit' || !ready) {
    updateExportButtons();
    return;
  }
  const opened = preserveOpen ? new Set($$('.section[open]').map(x => x.dataset.section)) : null;
  const selected = followup
    ? followupSections.map(key => sections.find(([sectionKey]) => sectionKey === key)).filter(Boolean)
    : sections.filter(([key]) => !['11 Tratamiento seguimiento', '12 Seguimiento terapéutico'].includes(key));
  $('#clinicalSections').innerHTML = selected.map(renderSection).join('');
  montarMedicacion();
  if (opened) $$('.section').forEach(el => { el.open = opened.has(el.dataset.section); });
  updateBsaStatus();
  updatePasiStatus();
  updateDlqiStatus();
  bind();
  updateStatus();
  persistSession();
}
const diseases = { pso:'Psoriasis', hs:'Hidradenitis supurativa' };
function diagnosticHeader() {
  return { dxStatus: $('#dxStatus').value, secondaryDx: $('#secondaryDx').value };
}
function syncSecondary() {
  const choice = $('#secondaryChoice'), input = $('#secondaryDx');
  for (const option of choice.options) option.disabled = Boolean(current.pathology && option.value === current.pathology);
  const known = Object.keys(diseases).find(key => diseases[key] === input.value);
  choice.value = known || (input.value ? 'otro' : '');
  input.hidden = choice.value !== 'otro';
  $('#secondaryError').hidden = true;
  input.removeAttribute('aria-invalid');
}
function formatDate(date) { return date ? date.split('-').reverse().join('/') : ''; }
function today() {
  const d = new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
// El catálogo sintético es la única fuente de antecedentes. El borrador no registra una historia.
function sourceFor(id) {
  if (!/^DEMO-[A-Z0-9-]{3,24}$/.test(id)) return { state:'invalid' };
  try {
    const record = fixturePatientRecord(id);
    if (!record) return { state:'new', id, refs:[] };
    const refs = [];
    const persona = paciente09(id);
    if (persona) {
      const last = persona.visits.at(-1);
      return {state:'found', id, record, persona, refs:[{
        path:persona.dx === 'HS' ? 'hs' : 'pso', date:last.date
      }]};
    }
    const ps = historiaSinteticaPara(id,'pso','seguimiento');
    if (ps && ps.patientCip === id && ps.pathology === 'pso') {
      refs.push({ path:'pso', date:ps.date, summary:ps.antecedents.tratamiento_previo_detalle || '',
        treatment:tratamientoActualExplicito(ps), indices:{ PASI:'', BSA:'', PGA:'', DLQI:'' } });
    }
    const hs = referenciaHS(id);
    if (hs) refs.push({ ...hs, path:'hs' });
    return { state:'found', id, record, refs };
  } catch { return { state:'error' }; }
}
function summaryCards(source, quick=false) {
  const cls = quick ? 'quick-view-panel-card' : 'dashboard-panel';
  const card = (title, body) => '<section class="'+cls+'"><h3>'+escapeText(title)+'</h3>'+body+'</section>';
  if (source.state === 'error') return card('Lectura no disponible','<p>No se pudo consultar el libro. Vuelve a intentarlo.</p>');
  if (!source.refs?.length) return card('Resumen clínico','<p>Sin datos registrados. No consta un diagnóstico previo.</p>');
  return source.refs.map(ref => {
    const date = formatDate(ref.date);
    const metrics = Object.entries(ref.indices).map(([k,v]) =>
      '<div>'+escapeText(k)+'<strong>'+escapeText(v === '' || v == null ? 'Sin registrar' : v)+'</strong></div>').join('');
    return card(diseases[ref.path],'<p>Última visita · '+date+'</p><p>'+escapeText(ref.summary || 'Sin antecedentes registrados')+'</p>'+
      (ref.path === 'pso' ? '<p>Tratamiento en esa visita · '+escapeText(ref.treatment || 'Sin consignar')+'</p>' : '')+
      '<p>Situación diagnóstica · '+escapeText(ref.dxStatus || 'Sin consignar')+'</p>')+
      card('Índices · '+diseases[ref.path],'<p>'+date+'</p><div class="metric-grid">'+metrics+'</div>');
  }).join('');
}
let dashboardOrigin = 'home';
function renderPatientDashboard() {
  const source = sourceFor(current.patient);
  $('#dashboardPatientId').textContent = current.patientName || current.patient;
  $('#dashboardDraftCounts').textContent = [current.patientName ? current.patient : '',source.refs?.map(r=>diseases[r.path]).join(' · ') || 'Sin diagnóstico acreditado'].filter(Boolean).join(' · ');
  const container = $('#dashboardDetails');
  container.classList.toggle('longitudinal09', Boolean(source.persona));
  $('#panelQuick').hidden = !source.record;
  if (source.persona) {
    $('#dashboardPatientId').textContent = current.patient;
    $('#dashboardDraftCounts').textContent = source.persona.visits.length === 1 ? '1 visita registrada' : source.persona.visits.length + ' visitas registradas';
    montarPanel(container, source.persona);
  } else container.innerHTML = summaryCards(source);
  $('#dashboardSeguimiento').disabled = source.state === 'error';
  $('#dashboardBack').textContent = dashboardOrigin === 'visit' ? 'Volver a la visita' : dashboardOrigin === 'stats' ? 'Volver a Estadísticas' : 'Volver a Inicio';
}
function openFromSummary(id, visit) {
  const source = sourceFor(id);
  if (!['found','new'].includes(source.state)) return;
  if (!confirmDiscardVisit()) return;
  discardCurrentVisit({persist:false});
  current.view = 'visit';
  current.visit = visit;
  $('#patientCip').value = id;
  lookupCip();
  if (visit !== 'seguimiento' || current.patient !== id) return;
  if (source.refs.length === 1) {
    const ref = source.refs[0];
    $('#pathology').value = ref.path;
    $('#pathology').dispatchEvent(new Event('change'));
    if (ref.secondaryDx) { $('#secondaryDx').value = ref.secondaryDx; syncSecondary(); }
  } else if (source.refs.length > 1) {
    $('#cipStatus').textContent = 'Hay varios diagnósticos. Elige el de esta visita.';
  }
  persistSession();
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
  const source = sourceFor(id);
  const known = source.state === 'found';
  const content = $('#quickViewContent');
  $('#quickViewTitle').textContent = known ? 'Vista rápida · ' + id : 'Consulta de paciente';
  if (!known) {
    const message = source.state === 'error' ? 'No se pudo consultar el libro. Reintenta la lectura.' :
      source.state === 'invalid' ? 'Utiliza un CIP ficticio como DEMO-PRUEBA-123.' : 'Sin coincidencias en el libro de prueba.';
    content.innerHTML = '<div class="quick-view-empty-card"><p>'+message+'</p>' +
      (source.state === 'new' ? '<button type="button" class="nx-boton nx-boton--principal" data-quick-action="create">Iniciar primera visita</button>' : '') + '</div>';
  } else if (source.persona) {
    content.innerHTML = fichaRapida(source.persona) +
      '<div class="quick-view-actions"><button type="button" class="nx-boton nx-boton--secundario" data-quick-action="primera">Abrir primera visita</button>' +
      '<button type="button" class="nx-boton nx-boton--secundario" data-quick-action="patient">Ver panel longitudinal</button>' +
      '<button type="button" class="nx-boton nx-boton--principal" id="quickFollow" data-quick-action="seguimiento">Registrar seguimiento</button></div>';
  } else {
    content.innerHTML = '<div class="quick-view-summary-card"><h3>'+escapeText(source.record.name || id)+'</h3>'+
      '<button type="button" class="nx-boton nx-boton--secundario" data-quick-action="patient">Ver resumen del paciente</button></div>'+
      '<div class="quick-view-two-col">'+summaryCards(source,true)+'</div><div class="quick-view-actions">'+
      '<button type="button" class="nx-boton nx-boton--secundario" data-quick-action="primera">Abrir primera visita</button>'+
      '<button type="button" class="nx-boton nx-boton--principal" id="quickFollow" data-quick-action="seguimiento">Registrar seguimiento</button></div>';
  }
  content.querySelectorAll('[data-quick-action]').forEach(btn => btn.addEventListener('click', () => {
    const action = btn.dataset.quickAction;
    closeQuickView();
    if (action === 'patient') {
      if (current.patient !== id) {
        if (!confirmDiscardVisit()) return;
        discardCurrentVisit({persist:false});
        if (current.view !== 'stats') current.view = 'home';
        if (!selectPatient(id)) return;
      }
      activateView('patient');
    } else openFromSummary(id, action === 'create' ? 'primera' : action);
  }));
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
    'Introduce un CIP ficticio con prefijo DEMO-.';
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
  const source = sourceFor(id);
  if (source.state === 'error') {
    $('#cipStatus').dataset.state = 'error';
    $('#cipStatus').textContent = 'No se pudo leer el libro de prueba. Reintenta la lectura. No se ha iniciado una ficha.';
    applyIdentityLock();
    return;
  }
  if (source.state === 'invalid') {
    $('#patientCip').value = attempted;
    $('#patientCip').setAttribute('aria-invalid', 'true');
    $('#cipStatus').dataset.state = 'error';
    $('#cipStatus').textContent = 'CIP no válido. Escribe DEMO- seguido de 3 a 24 letras, números o guiones.';
    applyIdentityLock();
    maybeUpdateCipDecision();
    return;
  }
  $('#patientCip').removeAttribute('aria-invalid');
  if (!current.patient) {
    const isNew = source.state === 'new';
    if (!selectPatient(id)) return;
    $('#cipStatus').dataset.state = source.state;
    $('#cipStatus').textContent = isNew ? 'CIP sin coincidencias. Puedes completar la ficha.' : 'Paciente encontrado en el libro de prueba.';
    if (current.visit === 'seguimiento' && !$('#visitDate').value) $('#visitDate').value = today();
    if (isNew || !$('#patientName').readOnly) $('#patientName').focus();
    else $('#visitDate').focus();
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
  $('#cipStatus').textContent = 'Cambio de CIP pendiente.';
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
  current.draftRetired = false;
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
  if (sourceFor(newId).state === 'error') {
    $('#cipStatus').textContent = 'No se pudo leer el libro. Se conserva la visita actual.';
    return;
  }
  discardCurrentVisit({ persist: false });
  current.view = 'visit';
  input.value = newId;
  lookupCip();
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
  if (view === 'patient') {
    if (identityBlocked()) return false;
    dashboardOrigin = current.view;
    current.view = 'patient';
    render();
    return true;
  }
  if (current.activeVisitId || hasUnsavedVisitData()) {
    if (!confirmDiscardVisit()) return false;
    discardCurrentVisit({ keepPatient: view === 'patient', persist: false });
  } else if (view === 'home' || view === 'stats') discardCurrentVisit({ persist: false });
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
    $('#visitView').scrollIntoView();
    return true;
  }
  if (current.activeVisitId || hasUnsavedVisitData()) {
    if (!confirmDiscardVisit()) return false;
    discardCurrentVisit({ keepPatient: true, persist: false });
  }
  $('#visitDate').value = current.patient && visit === 'seguimiento' ? today() : '';
  current.visit = visit;
  current.pathology = '';
  $('#pathology').value = '';
  current.view = 'visit';
  render();
  persistSession();
  return true;
}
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
  current.patient = ''; current.pathology = ''; current.visit = 'primera'; current.view = 'home'; current.activeVisitId = '';current.rx11=[];
  current.patientName = ''; current.patientSex = ''; current.birthDate = '';
  current.prefills = {}; current.suggestions = {}; current.draftRetired = false;
  draftRegistry = createPsoDemoVisitDraftRegistry();
  drafts.clear(); slots.clear(); pathologyByVisit.clear();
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
  $('#secondaryDx').value = ''; $('#dxStatus').value = ''; syncSecondary();
  current.turn = null;
  current.patient = ''; current.pathology = ''; current.visit = 'primera'; current.view = 'home'; current.activeVisitId = '';current.rx11=[];
  current.patientName = ''; current.patientSex = ''; current.birthDate = '';
  current.prefills = {}; current.suggestions = {}; current.draftRetired = false;
  draftRegistry = createPsoDemoVisitDraftRegistry();
  drafts.clear(); slots.clear(); pathologyByVisit.clear();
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
function startEmptyVisit() {
  discardCurrentVisit({ persist:false });
  current.view = 'visit';
  render();
  persistSession();
  $('#patientCip').focus();
}
async function newPatientCase() {
  if (!current.turn) return;
  if (hasCaseChanges() && !await confirmar({titulo:'¿Abrir otro paciente?', texto:'Se descartará la visita de ' + current.patient +
    ' y los cambios sin exportar. El turno seguirá abierto.', aceptar:'Nuevo Paciente', cancelar:'Cancelar', peligro:true})) return;
  startEmptyVisit();
}
async function resumeVisit() {
  const kind = {primera:'Primera visita',seguimiento:'Seguimiento',multidisciplinar:'Consulta multidisciplinar'}[current.visit];
  // Escape equivale a conservar. Solo el botón explícito puede retirar el borrador.
  const choice = confirmar({titulo:'¿Continuar la visita?', texto:[current.patient,kind,diseases[current.pathology],formatDate($('#visitDate').value)].filter(Boolean).join(' · '),
    aceptar:'Continuar visita', cancelar:'Descartar borrador'});
  const dialog = $('dialog.nx-dialogo[open]');
  if (dialog) dialog.addEventListener('cancel',e=>{ e.preventDefault(); dialog.close('aceptar'); },{once:true});
  if (!await choice) startEmptyVisit();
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
      $('#cipStatus').textContent = 'Borrador recuperado. Comprueba el CIP y la fecha.';
      current.visit = b.identidad.visitType;
      current.pathology = b.identidad.pathology;
      current.activeVisitId = b.actId;current.rx11=Array.isArray(b.rx11)?b.rx11:[];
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
    current.patient = ''; current.pathology = ''; current.activeVisitId = '';current.rx11=[];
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
  if (!rejectedDraft && (b || data.hs)) {
    const handoff = data.hs?.datos?.visit === 'multidisciplinar' && data.hs.datos.enlace &&
      performance.getEntriesByType('navigation')[0]?.type === 'navigate' && source === 'load';
    if (!handoff) resumeVisit();
  }
  if (source !== 'load' && !current.turn) openAccessDialog('');
  return true;
}
function installDemoNavigation() {
  const shell = $('nx-shell');
  if (!shell) return;
  const links = shell.querySelectorAll('.nx-shell__enlace');
  const actions = { estadisticas: ['view','stats','Estadísticas'], inicio: ['view', 'home', 'Inicio'], primera: ['visit', 'primera', 'Primera Visita'], seguimiento: ['visit', 'seguimiento', 'Seguimiento'], multidisciplinar: ['visit','multidisciplinar','Multidisciplinar HS'] };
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
  const medErrors = erroresTarjetasMedicacion(answers(), current.visit);
  if (medErrors.length) {
    const status = $('#d02ExportStatus');
    if (status) status.textContent = 'Revisa la medicación antes de convertir el TXT. ' + medErrors.join(' · ');
    return;
  }
  const sig = currentSignature();
  const prefills = {};
  for (const [field, p] of Object.entries(current.prefills || {})) if (Object.hasOwn(answers(), field)) prefills[field] = p;
  let rxNota;
  try {rxNota=textoRx($('#rx11'))} catch(e){alert(e.message);return}
  const note = generarNota({
    turno: { profesional: current.turn.profesional, libro: LIBRO_SINTETICO_DERMA.etiqueta }, patientCip: current.patient, patientName: current.patientName,
    patientSex: current.patientSex, birthDate: current.birthDate,
    visitType: current.visit, date: valueFor('fecha_visita'),
    ...diagnosticHeader(), answers: answers(), prefills
  }) + (rxNota?'\nMedicación de la visita\n'+rxNota:'');
  noteState = { signature: sig, text: note, confirmed: false, mode: '' };
  rowPending = null;
  const noteEl = $('#d02Note');
  noteEl.textContent = note;
  noteEl.hidden = false;
  noteEl.focus();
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
    if (status) status.textContent = 'Texto copiado al portapapeles. No se ha guardado en la historia clínica.';
    updateExportButtons();
  }).catch(() => {
    if (noteState.signature !== sig) return;
    if (status) status.textContent = 'Selecciona el texto, cópialo con Ctrl+C y confirma la copia manual.';
    updateExportButtons();
  });
}
function handleTxtManualConfirm() {
  if (!noteState.text || noteState.signature !== currentSignature()) return;
  noteState.confirmed = true;
  noteState.mode = 'manual';
  const status = $('#d02ExportStatus');
  if (status) status.textContent = 'Copia manual confirmada.';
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
      ...diagnosticHeader(), patientName: current.patientName, patientSex: current.patientSex, birthDate: current.birthDate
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
  if(current.rx11?.length){alert('La fila experimental anterior no admite estas tarjetas. Conserva la visita y usa Historia Clínica.');return}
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
  const legacy = res.fila.version === 'derma-pso-row.v1';
  const warning = legacy ? 'Fila v1 sin situación diagnóstica ni diagnóstico secundario. Ambos quedarán sin consignar. ' : '';
  if (existing || legacy || res.fila.actId !== current.activeVisitId) {
    if (!window.confirm(warning + 'Se sustituirá el borrador actual por la visita del ' + formatDate(res.fila.date) + ' de ' + current.patient + '. ¿Continuar?')) {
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
    current.activeVisitId = fila.actId;current.rx11=[];
    current.patientName = fila.context.patientName || '';
    current.patientSex = fila.context.patientSex || '';
    current.birthDate = fila.context.birthDate || '';
    $('#dxStatus').value = fila.context.dxStatus ?? '';
    $('#secondaryDx').value = fila.context.secondaryDx ?? '';
    syncSecondary();
    $('#cipStatus').textContent = 'CIP de la fila comprobado.';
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
    draftRegistry.createDraft({
      visitId: current.activeVisitId, siteId: DRAFT_SITE_ID, patientCip: current.patient,
      visitType: current.visit, pathology: 'pso', clinicalDate: fila.date,
      provenance: 'synthetic-manual-entry'
    });
    bumpDraftSequence(current.activeVisitId);
    resetExportState('');
    render();
    persistSession();
    $('#d02Tools').open=true;
    if (status) status.textContent = 'Formulario reconstruido desde la fila validada. ' + (legacy ? 'Fila v1: situación diagnóstica y diagnóstico secundario sin consignar.' : 'Revisa los campos antes de continuar.');
  } catch (error) {
    if (status) status.textContent = 'No se pudo reconstruir la fila: ' + error.message;
  }
}

// Inicialización de eventos y arranque.
function apartadosInformePsO() {
  const a=answers(), apartados=[];
  function agregar(titulo,filas) {
    const validas=filas.filter(([,v])=>isConsigned(v)).map(([etiqueta,valor])=>({etiqueta,valor:String(valor)}));
    if(validas.length)apartados.push({titulo,filas:validas});
  }
  agregar('Plan de la visita', [['Objetivo',a.objetivo_terapeutico],['Derivaciones',a.otras_derivaciones]]);
  for(const card of extraerTarjetasMedicacion(a,current.visit)) {
    const k=card.keys;
    if(!a[k.nombre] || card.tipo==='previo')continue;
    const nueva=card.tipo==='prescripcion';
    const decision=a[k.decision];
    if(!nueva && !decision)continue;
    const ajuste=decision==='Ajustar';
    const pauta=ajuste ? a[k.ajuste_pauta] : a[k.pauta];
    const dosis=ajuste ? a[k.ajuste_dosis] : a[k.dosis];
    const via=ajuste ? a[k.ajuste_via] : a[k.via];
    const foto=card.family==='fototerapia';
    const filas=[[foto?'Modalidad':'Medicamento',a[k.nombre]],['Presentación',a[k.presentacion]],
      ['Inicio registrado',a[k.inicio]],['Decisión registrada',decision]];
    if(decision!=='Discontinuar'){
      if(dosis && pauta && (foto || via)){
        filas.push([foto?'Intensidad':'Dosis',dosis],['Vía',via],['Pauta',pauta]);
      }else filas.push(['Pauta','Datos incompletos. Consulta la pauta con tu equipo asistencial.']);
    }
    agregar(nueva?'Prescripción registrada en consulta':'Tratamiento revisado en consulta',filas);
  }
  for(const t of lineasRx($('#rx11'))){
    if(t.decision==='Entrada')continue;
    const pauta=t.pautaOtro||window.FarmaciaPautasCatalog.getPautaOptions().find(p=>p.value===t.pauta)?.label||t.pauta;
    const filas=[['Medicamento',t.farmaco],['Decisión',t.decision]];
    if(!['Discontinuar','CancelarInicio'].includes(t.decision)){
      if(t.dosis&&t.via&&pauta)filas.push(['Dosis',t.dosis],['Vía',t.via],['Pauta',pauta]);
      else filas.push(['Pauta','Datos incompletos. Consulta la pauta con tu equipo asistencial.']);
    }
    agregar('Tratamiento revisado en consulta',filas);
  }
  const prevista=a.extra_seg_proxima_fecha_prevista;
  agregar('Próxima revisión',[['Fecha orientativa',fechaIsoValida(prevista)?prevista.split('-').reverse().join('/'):''],['Indicaciones',a.proxima_revision]]);
  return apartados;
}
function leerInformeDerma(){
  if(identityBlocked() || current.view!=='visit' || !['primera','seguimiento'].includes(current.visit))return null;
  const hs=current.pathology==='hs';
  if(!hs && (current.pathology!=='pso' || !current.activeVisitId))return null;
  const clave=hs ? datosHS(current).datos.acto : current.activeVisitId;
  const apartados=hs?apartadosInformeHS():apartadosInformePsO();
  const situacion=$('#dxStatus').value;
  if(situacion)apartados.unshift({titulo:'Valoración de la visita',filas:[{etiqueta:'Situación diagnóstica',valor:situacion}]});
  const fecha=$('#visitDate').value;
  return {clave:current.patient+'|'+clave,patologia:current.pathology,visita:current.visit,
    fecha:fechaIsoValida(fecha)?fecha:'',apartados};
}
function initEvents() {
  const limpiarAvisoFH=()=>{const aviso=$('#estadoFH11');aviso.hidden=true;aviso.textContent=''};
  document.addEventListener('input',limpiarAvisoFH,true);
  document.addEventListener('click',event=>{if(!event.target.closest?.('#reviewFH'))limpiarAvisoFH()},true);
  $('#dermaInformeBtn').addEventListener('click',()=>abrirInforme(leerInformeDerma));
  $('#psoTop').addEventListener('click',()=>{
    $('#visitTitle').scrollIntoView({block:'start'});
    $('#patientCip').focus({preventScroll:true});
  });
  const access = $('#d02Access');
  if (access) access.addEventListener('cancel', event => event.preventDefault());
  for (const id of ['#d02Pro', '#d02Book']) {
    const el = $(id);
    if (el) el.addEventListener('change', updateStartEnabled);
  }
  const start = $('#d02Start'); if (start) start.addEventListener('click', startTurnFromDialog);
  $('#newPatientBtn').addEventListener('click', newPatientCase);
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
  $('#d02CipCancel')?.addEventListener('click', cancelCipChange);
  $('#d02CipRectify')?.addEventListener('click', applyRectifyCip);
  $('#d02CipDiscard')?.addEventListener('click', applyDiscardForNewCip);
  const patientCip = $('#patientCip');
  patientCip.addEventListener('change', () => {
    // Si hay una identidad activa, el panel ya se ha actualizado con input.
    // No desplazar sus botones entre el inicio y el final de una pulsación.
    if (!current.patient) lookupCip();
    else patientCip.setAttribute('aria-invalid', String(!/^DEMO-[A-Z0-9-]{3,24}$/.test(patientCip.value.trim().toUpperCase())));
  });
  patientCip.addEventListener('keydown', e => {
    if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey && !current.patient && /^DEMO-[A-Z0-9-]{3,24}$/.test(patientCip.value.trim().toUpperCase()))) {
      e.preventDefault();
      lookupCip();
    }
  });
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
      $('#cipStatus').textContent = 'Cambio de CIP pendiente.';
    } else if ($('#cipStatus').dataset.state === 'error') {
      $('#cipStatus').dataset.state = 'hint';
      $('#cipStatus').textContent = 'Comprueba el prefijo DEMO-.';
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
  $('#secondaryChoice').addEventListener('change', e => {
    if (identityBlocked()) return;
    $('#secondaryError').hidden = true;
    $('#secondaryDx').removeAttribute('aria-invalid');
    const field = $('#secondaryDx');
    field.value = diseases[e.target.value] || '';
    field.hidden = e.target.value !== 'otro';
    if (!field.hidden) field.focus();
    field.dispatchEvent(new Event('input'));
  });
  $('#secondaryDx').addEventListener('change', e => {
    const value = e.target.value.trim().toLowerCase();
    const duplicate = Boolean(value && [current.pathology, diseases[current.pathology]?.toLowerCase()].includes(value));
    $('#secondaryError').hidden = !duplicate;
    e.target.setAttribute('aria-invalid',String(duplicate));
    if (duplicate) {
      e.target.value = '';
      markEdited();
      persistSession();
    }
  });
  for (const id of ['#secondaryDx','#dxStatus']) $(id).addEventListener('input',()=>{
    if(!identityBlocked()){markEdited();persistSession();}
  });
  $('#reviewFH').addEventListener('click',()=>{
    if(identityBlocked()||current.view!=='visit'||current.visit==='multidisciplinar')return;
    if(current.pathology==='hs')return abrirSolicitudHS();
    if(current.pathology!=='pso'||!current.activeVisitId)return;
    const pasi=calculatePasi(answers()),dlqi=dlqiResult(valueFor);
    copiarFH($('#rx11'),current,{pso_pasi:pasi.state==='complete'?pasi.score:'',pso_bsa:bsaInvalida(valueFor('bsa'))?'':valueFor('bsa'),pso_pga:valueFor('pga'),pso_dlqi:dlqi.state==='complete'?dlqi.total:''});
  });
  $('#birthDate').addEventListener('input',sincronizarHS);
  $('#visitDate')?.addEventListener('input', () => {
    if(current.pathology==='hs'&&!identityBlocked()){sincronizarHS();persistSession();return;}
    if (!current.activeVisitId || identityBlocked()) return;
    setField('fecha_visita', $('#visitDate').value);montarMedicacion();
    reconcilePrefillWithDate();
    updateHistoryPanel();
    updateExportButtons();
    persistSession();
  });
  $('#pathology')?.addEventListener('change', e => {
    const desired = e.target.value;
    const declaredDate = $('#visitDate').value;
    if ((current.activeVisitId || current.pathology==='hs') && desired !== current.pathology) {
      if (!confirmDiscardVisit()) { e.target.value = current.pathology; return; }
      const cabecera = { name: current.patientName, sex: current.patientSex, birth: current.birthDate };
      discardCurrentVisit({ keepPatient: true, persist: false });
      current.patientName = cabecera.name;
      current.patientSex = cabecera.sex;
      current.birthDate = cabecera.birth;
      if (current.patient) {
        const rec = DEMO_PATIENTS.get(current.patient);
        if (rec) { rec.name = cabecera.name; rec.sex = cabecera.sex; }
        else DEMO_PATIENTS.set(current.patient, { name: cabecera.name, sex: cabecera.sex });
      }
      $('#patientName').value = cabecera.name;
      $('#patientSex').value = cabecera.sex;
      $('#birthDate').value = cabecera.birth;
    }
    current.pathology = desired;
    if (current.patient) pathologyByVisit.set(current.patient + '|' + current.visit, current.pathology);
    if (desired === 'hs' && declaredDate) $('#visitDate').value = declaredDate;
    render();
    if (desired === 'pso' && declaredDate && current.activeVisitId) {
      $('#visitDate').value = declaredDate;
      setField('fecha_visita', declaredDate);
      syncDraftToRegistry();
      reconcilePrefillWithDate();
      updateHistoryPanel();
      updateExportButtons();
      persistSession();
    } else {
      persistSession();
    }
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
  $('#hsTxt').addEventListener('click',()=>accionCierreHS('txt'));
  $('#hsReview').addEventListener('click',()=>accionCierreHS('revisar'));
  $('#d02SelectNote').addEventListener('click',()=>{
    if(identityBlocked() || noteState.signature!==currentSignature()) return;
    const r=document.createRange(), selection=window.getSelection();
    r.selectNodeContents($('#d02Note'));
    selection.removeAllRanges();
    selection.addRange(r);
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
  $$('[data-visit]').forEach(btn => btn.addEventListener('click', () => selectVisit(btn.dataset.visit)));
  $$('[data-view]').forEach(btn => btn.addEventListener('click', () => activateView(btn.dataset.view)));
  $('#btnMultiHS')?.addEventListener('click', () => selectVisit('multidisciplinar'));
  $('#btnNuevaVisita')?.addEventListener('click', () => selectVisit('primera'));
  $('#btnSeguimientoHome')?.addEventListener('click', () => selectVisit('seguimiento'));
  $$('[data-caso09]').forEach(btn=>btn.addEventListener('click',()=>openQuickView(btn.dataset.caso09,btn)));
  $('#panelQuick').addEventListener('click', e=>openQuickView(current.patient,e.currentTarget));
  $('#dashboardSeguimiento').addEventListener('click', () => openFromSummary(current.patient,'seguimiento'));
  $('#dashboardBack').addEventListener('click', () => {
    if (dashboardOrigin === 'visit') {
      current.view = 'visit';
      render(true);
    } else activateView(dashboardOrigin === 'stats' ? 'stats' : 'home');
  });
}
initEvents();
populateAccessControls();
updateStartEnabled();
restoreFromStorage({ source: 'load' });
