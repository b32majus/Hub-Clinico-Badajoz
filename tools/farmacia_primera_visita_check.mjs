#!/usr/bin/env node
// tools/farmacia_primera_visita_check.mjs
// Verifica WO7D en Primera visita

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;
const errors = [];

function ok(msg) {
  console.log(`  ✓ ${msg}`);
  passed++;
}

function fail(msg) {
  console.log(`  ✗ ${msg}`);
  failed++;
  errors.push(msg);
}

function assert(condition, label) {
  if (condition) ok(label);
  else fail(label);
}

function assertEqual(actual, expected, label) {
  if (actual === expected) ok(`${label}: ${JSON.stringify(expected)}`);
  else fail(`${label}: esperado ${JSON.stringify(expected)}, recibido ${JSON.stringify(actual)}`);
}

const htmlPath = path.join(ROOT, 'farmacia_primera_visita.html');
const jsPath = path.join(ROOT, 'scripts', 'farmacia_primera_visita.js');
const helperPath = path.join(ROOT, 'scripts', 'farmacia_tratamiento_common.js');
const pautasPath = path.join(ROOT, 'scripts', 'farmacia_pautas_catalog.js');
const excelPath = path.join(ROOT, 'scripts', 'farmacia_excel_row_export.js');

const html = fs.readFileSync(htmlPath, 'utf8');
const js = fs.readFileSync(jsPath, 'utf8');
const helperSrc = fs.readFileSync(helperPath, 'utf8');
const pautasSrc = fs.readFileSync(pautasPath, 'utf8');
const excelSrc = fs.readFileSync(excelPath, 'utf8');

function countMatches(text, pattern) {
  const matches = text.match(pattern);
  return matches ? matches.length : 0;
}

assert(countMatches(html, /id="fhPvFarmaco"/g) === 1, 'solo hay un campo fhPvFarmaco editable');
assert(countMatches(html, /id="fhPvDosis"/g) === 1, 'solo hay un campo fhPvDosis editable');
assert(countMatches(html, /id="fhPvPauta"/g) === 1, 'solo hay un campo fhPvPauta editable');
assert(countMatches(html, /id="fhPvVia"/g) === 1, 'solo hay un campo fhPvVia editable');
const pvIds = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
assert(new Set(pvIds).size === pvIds.length, 'HTML de Primera Visita no contiene IDs duplicados');
const pvViaMarkup = (html.match(/<select[^>]+id="fhPvVia"[\s\S]*?<\/select>/) || [''])[0];
const pvViaLabels = [...pvViaMarkup.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map((match) => match[1].trim());
assert(JSON.stringify(pvViaLabels) === JSON.stringify(['Seleccionar…', 'SC', 'IV', 'Oral', 'IM', 'Otra']), 'fhPvVia ofrece exactamente las rutas canónicas visibles');

const treatmentSectionPos = html.indexOf('Tratamiento de la primera visita');
const farmacoPos = html.indexOf('id="fhPvFarmaco"');
assert(treatmentSectionPos !== -1 && farmacoPos > treatmentSectionPos, 'el bloque editable de tratamiento está en la tarjeta de tratamiento de la visita');
assert(html.includes('scripts/farmacia_tratamiento_common.js'), 'Primera visita carga FarmaciaTratamiento');
assert(countMatches(html, /<input[^>]+type="date"/g) === 1, 'Primera visita mantiene un único control de fecha canónica');
for (const id of ['fhPvInduccionRealizada', 'fhPvEstratificacion', 'fhPvProms']) {
  const markup = (html.match(new RegExp(`<select[^>]+id="${id}"[\\s\\S]*?<\\/select>`)) || [''])[0];
  assert(/<option value="">No informado<\/option>/.test(markup), `${id} comienza en No informado`);
}
const coreScriptPos = html.indexOf('scripts/farmacia_export_v2_core.js');
const adapterScriptPos = html.indexOf('scripts/farmacia_export_v2_first_visit_adapter.js');
const pageScriptPos = html.indexOf('scripts/farmacia_primera_visita.js');
assert(coreScriptPos !== -1 && coreScriptPos < adapterScriptPos && adapterScriptPos < pageScriptPos, 'core y adaptador v2 cargan antes del bridge de Primera Visita');
assert(!/<button[^>]*>[^<]*v2/i.test(html) && !/download[^>]*v2/i.test(html), 'Primera visita no publica botón ni descarga v2');

// WO7D.1: no debe existir tarjeta azul informativa
assert(!html.includes('fhPvTreatmentNotice'), 'no existe la tarjeta azul informativa');
// WO7D.1: no debe existir subbloque redundante de búsqueda
assert(!html.includes('fhPvAutocompleteBlock'), 'no existe subbloque redundante Buscar fármaco en catálogo');
// WO7D.1: fhPvFarmaco debe estar dentro de autocomplete-wrapper
const wrapperStart = html.indexOf('autocomplete-wrapper');
const farmacoInWrapper = wrapperStart !== -1 && html.indexOf('id="fhPvFarmaco"') > wrapperStart;
assert(farmacoInWrapper, 'fhPvFarmaco está dentro de autocomplete-wrapper');
// WO7D.1: dropdown debe existir junto a fhPvFarmaco
assert(html.includes('fhPvAutocompleteDropdown'), 'dropdown autocomplete presente en HTML');
// WO7D.1: no debe referenciar fhPvDrugSearch en JS (eliminado)
assert(!js.includes('fhPvDrugSearch'), 'JS no referencia fhPvDrugSearch (eliminado)');
// WO7D.1: z-index style para dropdown
assert(html.includes('z-index: 1000'), 'estilo z-index para dropdown presente');
// WO7D.2: servicio origen como select con opciones
assert(html.indexOf('id=\"fhPvServicio\"') !== -1 && html.indexOf('select') < html.indexOf('id=\"fhPvServicio\"'), 'Servicio origen es un select');
assert(html.includes('Dermatología') && html.includes('Reumatología') && html.includes('Digestivo'), 'Servicio origen tiene opciones guiadas');
assert(html.includes('fhPvServicioOtro'), 'Servicio origen tiene campo Otro');
// WO7D.2: patología como select con opciones guiadas
assert(html.indexOf('id=\"fhPvPatologia\"') !== -1 && html.indexOf('select') < html.indexOf('id=\"fhPvPatologia\"'), 'Patología / indicación es un select');
assert(html.includes('fhPvPatologiaOtro'), 'Patología tiene campo Otra');
// WO7D.2: tratamiento no se ha eliminado
assert(html.includes('fhPvFarmaco'), 'Campo fhPvFarmaco sigue presente');
assert(html.includes('fhPvAutocompleteDropdown'), 'Dropdown autocomplete sigue presente');

const sandbox = {
  window: {
    FarmaciaDemo: {
      readQueryContextSync: () => ({}),
      readPatientContext: async () => ({}),
      readPatientByCipSync: () => ({ status: 'not_found', patient: null, source: null, patient_id: null, errorCode: null }),
      getQueryContext: () => ({}),
      clearChildren: () => {},
      renderFields: () => {},
      setValue: () => {},
      insertNoCipBanner: () => {},
      findPatientByCip: () => null,
      downloadFile: () => {}
    }
  },
  console,
  module: { exports: {} },
  exports: {},
  document: {
    addEventListener: () => {},
    getElementById: () => null,
    createElement: () => ({ appendChild: () => {}, setAttribute: () => {}, classList: { add: () => {}, remove: () => {}, toggle: () => {} } }),
    querySelector: () => null,
    querySelectorAll: () => [],
    activeElement: null
  },
  setTimeout,
  clearTimeout
};
vm.createContext(sandbox);
const commonFixture = { window: {}, document: sandbox.document, console, setTimeout, clearTimeout };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'scripts', 'farmacia_common.js'), 'utf8'), commonFixture);
for (const name of ['visibleVisitChoice','restoreVisitChoice','populateSelect','indicacionesVisita']) {
  sandbox.window.FarmaciaDemo[name] = commonFixture.window.FarmaciaDemo[name];
}
vm.runInContext(pautasSrc, sandbox);
vm.runInContext(helperSrc, sandbox);
vm.runInContext(excelSrc, sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'modules', 'farmacia_export_boundary.js'), 'utf8'), sandbox); // #1043
const drugConfirms = [];
vm.runInContext(fs.readFileSync(path.join(ROOT, 'scripts', 'farmacia_drug_autocomplete.js'), 'utf8'), sandbox);
sandbox.window.confirm = function (message) { drugConfirms.push(message); return true; };
sandbox.window.alert = function () {};
vm.runInContext(fs.readFileSync(new URL('../modules/cuestionarios.js', import.meta.url), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(new URL('../modules/farmacia_proms_servicio.js', import.meta.url), 'utf8'), sandbox);
vm.runInContext(js, sandbox);

const api = sandbox.window.FarmaciaPrimeraVisita;
assert(api && typeof api.buildPrimaryTreatmentFromContext === 'function', 'FarmaciaPrimeraVisita expone API de tratamiento');
assert(api && typeof api.buildFirstVisitExcelExport === 'function', 'FarmaciaPrimeraVisita expone el adaptador público Excel de primera visita');
assert(api && ['buildFirstVisitV2Input', 'buildFirstVisitV2Projection', 'buildFirstVisitPromsV2', 'buildFirstVisitVisibleLineV2'].every((name) => typeof api[name] === 'function'), 'FarmaciaPrimeraVisita expone los cuatro builders internos v2');
assert(api && typeof api.searchCIP === 'function' && typeof api.setActivePatientCip === 'function', 'Primera visita exposes testable guarded CIP search');
assert(sandbox.window.FarmaciaTratamiento, 'FarmaciaTratamiento está disponible en el entorno cargado');
if (api && typeof api.searchCIP === 'function') {
  const ids = ['fhPvCip', 'fhPvServicio', 'fhPvPatologia', 'fhPvFarmaco', 'fhPvDosis', 'fhPvVia', 'fhPvPauta', 'fhPvPautaOtro', 'fhPvProms', 'fhPvNotas', 'fhPvTratamientoGrid'];
  const elements = Object.fromEntries(ids.map((id) => [id, { id, value: '', textContent: '', children: [], readOnly: false, classList: { add: () => {}, remove: () => {}, toggle: () => {} }, closest: () => null }]));
  elements.fhPvCip.value = 'CIP-B';
  elements.fhPvProms.value = 'No';
  sandbox.document.getElementById = (id) => elements[id] || null;
  sandbox.document.createTextNode = (text) => ({ textContent: text });
  sandbox.window.FarmaciaDemo.setValue = (id, value) => { if (elements[id]) elements[id].value = value || ''; };
  sandbox.window.FarmaciaDemo.clearChildren = (el) => { if (el) el.children = []; };
  /* F4.3 re-binding: the page coordinator now consumes the published seam
     read operation (readPatientByCipSync). The injected double keeps the
     exact same behavioral contract the findPatientByCip double had. */
  sandbox.window.FarmaciaDemo.readPatientByCipSync = (cip) => String(cip).trim().toUpperCase() === 'CIP-B'
    ? { status: 'loaded', source: 'legacy_coexistence', patient: { cip: 'CIP-B', servicio: 'Reumatología', patologia: 'LES', /* PV-001 #482: el double legacy lleva ahora el estado explícito del contrato demo; sin evidencia de validación la captura no se prehidrata (fail closed). */ estado: 'validated', estadoLabel: 'Validado', farmaco: 'Drug B', dosis: '20 mg', via: 'SC', pauta: 'Cada 4 semanas' } }
    : { status: 'not_found', patient: null, source: null, patient_id: null, errorCode: null };
  sandbox.window.FarmaciaDemo.resolvePatientContextSwitch = (current, requested, hasContext, confirmed) => {
    if (String(current).trim().toUpperCase() === String(requested).trim().toUpperCase()) return { action: 'same' };
    if (hasContext && confirmed === undefined) return { action: 'confirm' };
    if (hasContext && confirmed === false) return { action: 'cancel' };
    return { action: 'switch' };
  };
  sandbox.window.FarmaciaCatalog = { clearSnapshot: () => {} };
  let confirmation = false;
  let confirmationCalls = 0;
  sandbox.window.confirm = () => { confirmationCalls++; return confirmation; };
  api.searchCIP();
  assertEqual(confirmationCalls, 0, 'Primera visita fresh screen ignores neutral PROM default');
  elements.fhPvNotas.value = 'A-only note';
  elements.fhPvFarmaco.value = 'A-only drug';
  elements.fhPvCip.value = 'CIP-B';
  api.setActivePatientCip('CIP-A');
  api.searchCIP();
  assertEqual(elements.fhPvCip.value, 'CIP-A', 'Primera visita cancel restores previous CIP');
  assertEqual(elements.fhPvNotas.value, 'A-only note', 'Primera visita cancel preserves edits');
  confirmation = true;
  elements.fhPvCip.value = 'CIP-B';
  api.searchCIP();
  assertEqual(elements.fhPvFarmaco.value, 'Drug B', 'Primera visita confirmed switch loads patient B');
  assertEqual(elements.fhPvNotas.value, '', 'Primera visita confirmed switch clears A-only notes');
  elements.fhPvCip.value = 'CIP-UNKNOWN';
  api.searchCIP();
  assertEqual(elements.fhPvCip.value, 'CIP-UNKNOWN', 'Primera visita unknown CIP remains typed');
  assertEqual(elements.fhPvFarmaco.value, '', 'Primera visita unknown CIP enters clean manual mode');

  const makeInteractive = (element) => {
    element.listeners = {};
    element.dataset = {};
    element.addEventListener = function (type, handler) { (this.listeners[type] ||= []).push(handler); };
    element.dispatchEvent = function (event) { event.target = this; (this.listeners[event.type] || []).forEach((handler) => handler.call(this, event)); };
    element.querySelectorAll = function (selector) { return selector === '.autocomplete-item' ? this.children.filter((child) => child.classList.contains('autocomplete-item')) : []; };
    element.contains = function (node) { return node === this || this.children.includes(node); };
    return element;
  };
  Object.values(elements).forEach(makeInteractive);
  const makeNode = (tag = 'div') => {
    const node = makeInteractive({ tagName: tag.toUpperCase(), value: '', textContent: '', children: [], options: [], classNames: new Set(), setAttribute(name, value) { this[name] = String(value); }, appendChild(child) { this.children.push(child); if (this.tagName === 'SELECT') this.options.push(child); return child; } });
    node.classList = { add: (name) => node.classNames.add(name), remove: (name) => node.classNames.delete(name), contains: (name) => node.classNames.has(name), toggle: (name, force) => force ? node.classNames.add(name) : node.classNames.delete(name) };
    Object.defineProperty(node, 'className', { set(value) { node.classNames = new Set(String(value).split(/\s+/).filter(Boolean)); }, get() { return [...node.classNames].join(' '); } });
    node.click = () => node.dispatchEvent({ type: 'click', preventDefault() {} });
    return node;
  };
  elements.fhPvAutocompleteDropdown = makeNode('div');
  elements.fhPvAutocompleteDropdown.classList.add('hidden');
  elements.fhPvVia.options = ['', 'SC', 'IV', 'Oral', 'IM', 'Otra'].map((value) => ({ value, text: value, textContent: value }));
  sandbox.document.createElement = makeNode;
  sandbox.document.activeElement = null;
  sandbox.window.FarmaciaDemo.clearChildren = (el) => { if (el) { el.children = []; el.options = el.tagName === 'SELECT' ? [] : el.options; } };
  const pvSnapshots = new Map();
  const pvProducts = [
    { drug_id: 'CIMA-PV-A', source_type: 'CIMA', display_name: 'Producto PV A', nombre_comercial: 'Producto PV A', nombre_presentacion: 'Producto PV A 300 mg vial', principio_activo: 'Activo PV A', dosis: '300 mg', via: 'IV' },
    { drug_id: 'CIMA-PV-B', source_type: 'CIMA', display_name: 'Producto PV B', nombre_comercial: 'Producto PV B', nombre_presentacion: 'Producto PV B 120 mg jeringa', principio_activo: 'Activo PV B', dosis: '120 mg', via: 'VÍA INTRAMUSCULAR' }
  ];
  sandbox.window.FarmaciaCatalog = {
    loaded: true,
    autoLoad() {},
    search: () => pvProducts,
    isConcreteCatalogSelection: (drug) => Boolean(drug?.drug_id && drug?.nombre_presentacion),
    snapshotContextKey: (ctx) => ctx?.slot && ctx?.cip ? `${ctx.slot}|${ctx.cip}` : '',
    getSnapshot: (ctx) => pvSnapshots.get(`${ctx.slot}|${ctx.cip}`) || null,
    selectDrug: (drug, ctx, metadata) => pvSnapshots.set(`${ctx.slot}|${ctx.cip}`, { context: { ...ctx }, proposal_values: { ...metadata.proposal_values } }),
    mapCatalogViaToSelect: (value) => /intramus|^IM$/i.test(value) ? 'IM' : (/intraven|^IV$/i.test(value) ? 'IV' : (/subcut|^SC$/i.test(value) ? 'SC' : (/oral|^VO$/i.test(value) ? 'Oral' : (value ? 'Otra' : ''))))
  };
  elements.fhPvCip.value = 'CIP-PV-EVENT';
  elements.fhPvFarmaco.value = 'prod';
  elements.fhPvDosis.value = 'Dosis profesional PV';
  elements.fhPvVia.value = 'Oral';
  api.initDrugAutocomplete();
  elements.fhPvFarmaco.dispatchEvent({ type: 'input' });
  assert(elements.fhPvDosis.value === 'Dosis profesional PV' && elements.fhPvVia.value === 'Oral', 'PV typing does not mutate combined dose or route');
  elements.fhPvAutocompleteDropdown.children[0].click();
  assert(elements.fhPvFarmaco.value === 'Producto PV A', 'PV click replaces partial query with catalog product identity');
  assert(elements.fhPvDosis.value === 'Dosis profesional PV' && elements.fhPvVia.value === 'Oral' && drugConfirms.length === 0, 'PV click preserves professional combined dose and route edits');
  elements.fhPvDosis.value = '';
  elements.fhPvVia.value = '';
  elements.fhPvFarmaco.value = 'segundo';
  elements.fhPvFarmaco.dispatchEvent({ type: 'input' });
  elements.fhPvAutocompleteDropdown.children[1].click();
  assert(elements.fhPvDosis.value === 'Producto PV B 120 mg jeringa' && elements.fhPvVia.value === 'IM', 'PV selection proposes one full presentation and canonical route');

  ['fhPvServicioOtro', 'fhPvPatologiaOtro', 'fhPvFecha', 'fhPvPromsExpanded', 'fhPvDlqiTotal', 'fhPvEvaDolorValue'].forEach((id) => {
    elements[id] = makeNode(id === 'fhPvFecha' ? 'input' : 'div');
    elements[id].id = id;
  });
  let queryContext = { cip: 'CIP-STALE', patient: { cip: 'CIP-STALE', edad: 99, sexo: 'X', farmaco: 'Tratamiento stale' } };
  let foundPatient = null;
  /* F4.3 re-binding: the page coordinator consumes the published seam sync
     context read (readQueryContextSync) and the typed sync CIP read
     (readPatientByCipSync). Doubles keep the exact same behavioral contract
     the getQueryContext/findPatientByCip doubles had. */
  sandbox.window.FarmaciaDemo.readQueryContextSync = () => queryContext;
  sandbox.window.FarmaciaDemo.readPatientByCipSync = () => foundPatient
    ? { status: 'loaded', source: 'legacy_coexistence', patient: foundPatient }
    : { status: 'not_found', patient: null, source: null, patient_id: null, errorCode: null };

  elements.fhPvCip.value = '  Visible-Cip  ';
  elements.fhPvServicio.value = 'Reumatología';
  elements.fhPvPatologia.value = 'LES';
  elements.fhPvFecha.value = '';
  elements.fhPvNotas.value = 'Nota visible actual';
  elements.fhPvFarmaco.value = 'Tratamiento visible actual';
  elements.fhPvDosis.value = '0 mg';
  elements.fhPvVia.value = 'SC';
  elements.fhPvPauta.value = '';
  elements.fhPvProms.value = 'Sí';
  elements.fhPvPromsExpanded.classList.remove('hidden');
  elements.fhPvDlqiTotal.textContent = 0;
  elements.fhPvEvaDolorValue.textContent = 0;
  foundPatient = {
    cip: ' visible-cip ', edad: 0, sexo: 0, nhc: 'NHC-NO-EXPORTAR',
    servicio: 'Dermatología', patologia: 'Psoriasis', farmaco: 'Tratamiento del paciente',
    proms: { morisky_green: 'verde', haq: '2' }
  };

  const visibleExport = api.buildFirstVisitExcelExport();
  assertEqual(visibleExport.canCopy, true, 'Excel permite copiar con CIP visible arbitrario');
  assertEqual(visibleExport.rowObject.patient_id, 'Visible-Cip', 'Excel conserva el literal CIP visible recortado');
  assertEqual(visibleExport.rowObject.cip_demo_o_hash, 'Visible-Cip', 'Excel usa CIP visible aunque el contexto inicial sea stale');
  assertEqual(visibleExport.rowObject.fecha_nacimiento_o_edad, '0', 'Excel conserva edad cero del único paciente same-CIP');
  assertEqual(visibleExport.rowObject.sexo, '0', 'Excel conserva sexo cero del único paciente same-CIP');
  assertEqual(visibleExport.rowObject.nhc_o_codigo_interno, '', 'Excel no incorpora otros demográficos del paciente same-CIP');
  assertEqual(visibleExport.rowObject.servicio_origen, 'Reumatología', 'Excel usa servicio visible y no el del paciente');
  assertEqual(visibleExport.rowObject.patologia_indicacion, 'LES', 'Excel usa patología visible y no la del paciente');
  assertEqual(visibleExport.rowObject.marca_comercial, 'Tratamiento visible actual', 'Excel genera tratamiento desde el formulario actual');
  assertEqual(visibleExport.rowObject.fecha_acto, '', 'Excel conserva fecha visible vacía sin sustituirla por hoy');
  assertEqual(visibleExport.rowObject.dlqi, '', 'Excel no exporta DLQI sin respuestas aunque PROM esté activo (ausente ≠ 0, #1104)');
  assertEqual(visibleExport.rowObject.eva_dolor, '', 'Excel no exporta EVA dolor sin tocar aunque PROM esté activo (ausente ≠ 0, #1104)');
  assertEqual(visibleExport.rowObject.adherencia_morisky, '', 'Excel deja Morisky vacío aunque exista en paciente');
  assertEqual(visibleExport.rowObject.haq, '', 'Excel deja HAQ vacío aunque exista en paciente');
  assertEqual(visibleExport.rowObject.observaciones_seguimiento, 'Nota visible actual', 'Excel mapea notas visibles a observaciones de seguimiento');
  assertEqual(visibleExport.rowArray.length, 64, 'Excel construye exactamente 64 columnas (issue #366)');
  assertEqual(visibleExport.sheetName, '02_REUMA', 'Excel resuelve hoja desde el servicio visible');

  elements.fhPvServicio.value = 'Otro';
  elements.fhPvServicioOtro.value = '';
  elements.fhPvPatologia.value = 'Otra';
  elements.fhPvPatologiaOtro.value = '  Indicación visible libre  ';
  const otherExport = api.buildFirstVisitExcelExport();
  assertEqual(otherExport.rowObject.servicio_origen, '', 'Excel no registra Otro sin servicio explícito');
  assertEqual(otherExport.rowObject.patologia_indicacion, 'Indicación visible libre', 'Excel usa texto libre explícito para patología Otra');
  assertEqual(otherExport.sheetName, 'hoja correspondiente', 'Excel preserva destino genérico para servicio sin hoja mapeada');
  elements.fhPvServicioOtro.value = '  Unidad visible libre  ';
  elements.fhPvPatologiaOtro.value = '';
  const complementaryOtherExport = api.buildFirstVisitExcelExport();
  assertEqual(complementaryOtherExport.rowObject.servicio_origen, 'Unidad visible libre', 'Excel usa texto libre explícito para servicio Otro');
  assertEqual(complementaryOtherExport.rowObject.patologia_indicacion, '', 'Excel no registra Otra sin indicación explícita');

  elements.fhPvProms.value = 'No';
  elements.fhPvDlqiTotal.textContent = '27';
  elements.fhPvEvaDolorValue.textContent = '8';
  const inactivePromExport = api.buildFirstVisitExcelExport();
  assertEqual(inactivePromExport.rowObject.dlqi, '', 'Excel vacía DLQI cuando PROM actual no está activo');
  assertEqual(inactivePromExport.rowObject.eva_dolor, '', 'Excel vacía EVA dolor cuando PROM actual no está activo');
  elements.fhPvProms.value = 'Sí';
  elements.fhPvPromsExpanded.classList.add('hidden');
  const hiddenPromExport = api.buildFirstVisitExcelExport();
  assertEqual(hiddenPromExport.rowObject.dlqi, '', 'Excel vacía DLQI cuando el bloque PROM actual está oculto');
  assertEqual(hiddenPromExport.rowObject.eva_dolor, '', 'Excel vacía EVA dolor cuando el bloque PROM actual está oculto');

  elements.fhPvServicio.value = 'Reumatología';
  elements.fhPvPatologia.value = 'LES';
  elements.fhPvFarmaco.value = '';
  elements.fhPvDosis.value = '';
  elements.fhPvVia.value = '';
  foundPatient = { cip: 'CIP-OTRO', edad: 88, sexo: 'F', farmaco: 'Tratamiento incompatible' };
  queryContext = { patient: { cip: 'CIP-STALE', edad: 77, sexo: 'M', farmaco: 'Tratamiento stale' } };
  const mismatchExport = api.buildFirstVisitExcelExport();
  assertEqual(mismatchExport.rowObject.fecha_nacimiento_o_edad, '', 'Paciente con CIP distinto no aporta edad');
  assertEqual(mismatchExport.rowObject.sexo, '', 'Paciente con CIP distinto no aporta sexo');
  assertEqual(mismatchExport.rowObject.marca_comercial, '', 'Paciente con CIP distinto no aporta tratamiento');

  queryContext = { patient: { cip: ' visible-cip ', edad: 7, sexo: 'F', farmaco: 'Tratamiento contexto same-CIP' } };
  const contextMatchExport = api.buildFirstVisitExcelExport();
  assertEqual(contextMatchExport.rowObject.fecha_nacimiento_o_edad, '7', 'Excel usa paciente del contexto actual solo si coincide el CIP');
  assertEqual(contextMatchExport.rowObject.sexo, 'F', 'Excel usa sexo del paciente de contexto same-CIP');
  assertEqual(contextMatchExport.rowObject.marca_comercial, '', 'Paciente same-CIP no aporta tratamiento si el formulario está vacío');

  pvSnapshots.set('primera_visita.tratamiento|Visible-Cip', {
    context: { slot: 'primera_visita.tratamiento', cip: 'Visible-Cip' },
    selected_drug_id: 'CIMA-SNAPSHOT-PV', source_type: 'CIMA', display_name: 'Tratamiento snapshot',
    nombre_comercial: 'Marca snapshot', principio_activo: 'Activo snapshot',
    nombre_presentacion: 'Presentación snapshot', dosis: 'Presentación snapshot', via: 'IV'
  });
  const cleared = api.buildFirstVisitExcelExport().rowObject;
  assertEqual(cleared.marca_comercial, '', 'Un campo borrado no recupera la marca');
  assertEqual(cleared.principio_activo, '', 'Un campo borrado no recupera el principio activo');
  elements.fhPvFarmaco.value = 'Marca snapshot';
  const snapshotExport = api.buildFirstVisitExcelExport();
  assertEqual(snapshotExport.rowObject.marca_comercial, 'Marca snapshot', 'Excel conserva tratamiento del snapshot de catálogo same-CIP');
  assertEqual(snapshotExport.rowObject.principio_activo, 'Activo snapshot', 'Excel conserva principio activo del snapshot same-CIP');
  pvSnapshots.delete('primera_visita.tratamiento|Visible-Cip');

  elements.fhPvCip.value = '   ';
  const originalBuildContext = sandbox.window.FarmaciaExcelRowExport.buildContextFromPrimeraVisita;
  sandbox.window.FarmaciaExcelRowExport.buildContextFromPrimeraVisita = () => { throw new Error('no debe construir fila sin CIP'); };
  const blockedExport = api.buildFirstVisitExcelExport();
  sandbox.window.FarmaciaExcelRowExport.buildContextFromPrimeraVisita = originalBuildContext;
  assertEqual(blockedExport.canCopy, false, 'Excel bloquea CIP visible vacío antes de construir fila');
  assert(Boolean(blockedExport.reason && /CIP/.test(blockedExport.reason)), 'Excel devuelve razón española clara al bloquear CIP vacío');
  assert(blockedExport.rowObject === null && blockedExport.rowArray === null, 'Excel no construye ni copia fila con CIP vacío');
}

function sha256(value) {
  return crypto.createHash('sha256').update(value.replace(/\r?\n/g, '\r\n')).digest('hex');
}

const jaraStart = js.indexOf("        const exportTxt = document.getElementById('fhPvExportTxt');");
const csvStart = js.indexOf("        const exportCsv = document.getElementById('fhPvExportCsv');");
const excelStart = js.indexOf('        var runtime = window.FarmaciaPatientFlowRuntime;',csvStart);
// La revisión se interpone antes de ambas salidas. Se mantiene la referencia del resto del bloque.
function contenidoTrasRevision(block) {
  const guard = /^            if \(!beforeFirstVisitCopy\(\)\) return;\r?\n/m;
  assert(guard.test(block) && js.includes('if (!confirmPresentationProposalBeforeCopy()) return false;'), 'R27 pide revisar la presentación antes de copiar');
  return block.replace(guard, '');
}
const jaraBlock = contenidoTrasRevision(js.slice(jaraStart, csvStart));
const csvBlock = contenidoTrasRevision(js.slice(csvStart, excelStart));
const excelBlock = js.slice(js.indexOf('window.FarmaciaContinuidad?.bind'),js.indexOf('initDrugAutocomplete();',js.indexOf('window.FarmaciaContinuidad?.bind')));
assert(jaraStart !== -1 && csvStart > jaraStart && excelStart > csvStart, 'límites estructurales JARA, CSV y Excel permanecen separados');
assertEqual(sha256(jaraBlock), '0c28300d67529bb8146c452fa080581b2e765dfd41d3d4b0b1c1a37c24b97798', 'snapshot fuente del bloque JARA permanece intacto');
assert(csvBlock.includes("'TratamientoPrimeraVisita'") && !csvBlock.includes("'TratamientoValidado'"), 'CSV identifica la visita sin atribuir validación');
assertEqual(sha256(csvBlock), 'bf99820fea89b73eee1dd76c193146f8ae7ac89f05304dbc2e85f23ca1cf5949', 'CSV con servicio e indicación literales de Primera visita');
assert(!/\.patients\b|CIP-DEMO-FH-001/.test(excelBlock), 'bloque Excel no contiene fallback de pacientes demo');
assert(excelBlock.includes('build:buildFirstVisitV2Projection'), 'El libro recibe la proyección estructurada');
assert(excelBlock.includes('!pendingPatientSwitch()'), 'La identidad pendiente bloquea el acto');
assert(excelBlock.includes('copy:copyFirstVisitV2TsvExact') && !js.includes('deliverManualCopy('), 'Una sola salida de Excel');

const ctxTreatment = api.buildPrimaryTreatmentFromContext({ cip: 'CIP-PV-001', patient: null });
assertEqual(ctxTreatment.paciente_cip, 'CIP-PV-001', 'paciente sin tratamiento conserva paciente_cip');
assert('tratamiento_id' in ctxTreatment && 'pauta_codigo' in ctxTreatment && 'tipo_relacion' in ctxTreatment, 'seleccion genera objeto con shape común');

const selectedTreatment = api.buildPrimaryTreatmentFromSelection({
  display_name: 'Secukinumab 300 mg',
  nombre_comercial: 'Cosentyx',
  principio_activo: 'Secukinumab',
  nombre_presentacion: '300 mg pluma',
  dosis: '300 mg',
  via: 'SC',
  codigo_nacional: '123456',
  nregistro: 'EU/1/99/999',
  drug_id: 'CIMA-TEST',
  source_type: 'CIMA'
}, { cip: 'CIP-PV-002' });
assertEqual(selectedTreatment.paciente_cip, 'CIP-PV-002', 'paciente con CIP conserva paciente_cip');
assertEqual(selectedTreatment.source_type, 'CIMA', 'selección catálogo conserva source_type');
assertEqual(selectedTreatment.tipo_relacion, 'principal', 'selección manual desde primera visita usa relación principal');
assertEqual(selectedTreatment.codigo_nacional, '123456', 'selección catálogo conserva CN');

const sandboxNoHelper = {
  window: {
    FarmaciaDemo: sandbox.window.FarmaciaDemo,
    FarmaciaPautasCatalog: sandbox.window.FarmaciaPautasCatalog
  },
  console,
  module: { exports: {} },
  exports: {},
  document: sandbox.document,
  setTimeout,
  clearTimeout
};
vm.createContext(sandboxNoHelper);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'scripts', 'farmacia_drug_autocomplete.js'), 'utf8'), sandboxNoHelper);
sandboxNoHelper.window.confirm = function (message) { drugConfirms.push(message); return true; };
sandboxNoHelper.window.alert = function () {};
vm.runInContext(fs.readFileSync(new URL('../modules/cuestionarios.js', import.meta.url), 'utf8'), sandboxNoHelper);
vm.runInContext(fs.readFileSync(new URL('../modules/farmacia_proms_servicio.js', import.meta.url), 'utf8'), sandboxNoHelper);
vm.runInContext(js, sandboxNoHelper);
const fallbackApi = sandboxNoHelper.window.FarmaciaPrimeraVisita;
const fallbackTreatment = fallbackApi.buildPrimaryTreatmentFromContext({ cip: 'CIP-PV-003', patient: null });
assertEqual(fallbackTreatment.paciente_cip, 'CIP-PV-003', 'degrada de forma controlada sin helper común');
assertEqual(fallbackTreatment.farmaco_nombre, '', 'sin tratamiento no genera tratamiento fantasma');

const forbidden = 'inner' + 'HTML';
assert(html.indexOf(forbidden) === -1, 'HTML de primera visita no usa markup prohibido');
assert(js.indexOf(forbidden) === -1, 'JS de primera visita no usa markup prohibido');

console.log('\n┌──────────────────────────────────────────────┐');
console.log(`│ Resultados: ${passed} passed, ${failed} failed${errors.length ? ' (' + errors.length + ' errores)' : ''}   │`);
console.log('└──────────────────────────────────────────────┘');

if (failed > 0) process.exit(1);
