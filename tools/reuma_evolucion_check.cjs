// Ejecutar desde la raíz con node tools/reuma_evolucion_check.cjs
// REU-22 · Pruebas dirigidas de ReumaEvolucion con datos sintéticos.
const assert = require('node:assert/strict');

// Namespace mínimo como en las páginas (hubTools.js se carga primero).
globalThis.HubTools = {
    utils: {}, scores: {}, homunculus: {}, data: {}, normalizer: {},
    export: {}, form: {}, catalog: {}, prebiologic: {}, ui: {}, pharmacy: {}, events: {},
    dashboard: {}
};
require('../modules/fieldNormalizer.js');
require('../modules/scoreCalculators.js');
const R = require('../modules/reumaRecordatorios.js');
const E = require('../modules/reumaEvolucion.js');

const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, msg || (a + ' != ' + b));
const byId = (lista, id) => lista.find(x => x.id === id);

// instrumentos(): patologías, variantes separadas PCR/VSG y MDA booleano.
const ar = E.instrumentos('ar');
assert.deepEqual(ar.map(x => x.id), ['das28_pcr', 'das28_vsg', 'cdai', 'sdai', 'rapid3', 'haq']);
assert.equal(byId(ar, 'das28_pcr').tipo, 'numero');
assert.equal(byId(ar, 'das28_pcr').unidad, '');
assert.ok(byId(ar, 'das28_pcr').claves.includes('das28CrpResult'));
assert.ok(byId(ar, 'das28_vsg').claves.includes('das28EsrResult'));
const espa = E.instrumentos('espa');
assert.deepEqual(espa.map(x => x.id), ['basdai', 'asdas_pcr', 'asdas_vsg', 'basfi']);
assert.deepEqual(byId(espa, 'basdai').claves, HubTools.normalizer.FIELD_ALIASES.basdaiResult);
const aps = E.instrumentos('aps');
assert.deepEqual(aps.map(x => x.id), ['dapsa', 'mda', 'pasi', 'bsa', 'lei', 'rapid3', 'haq']);
assert.equal(byId(aps, 'mda').tipo, 'booleano');
assert.equal(byId(aps, 'bsa').unidad, '%');
assert.deepEqual(byId(aps, 'pasi').claves, ['pasiResult', 'PASI_Score', 'PASI', 'pasi']);
const les = E.instrumentos('les');
assert.deepEqual(les.map(x => x.id), ['sledai2k', 'slicc']);
assert.ok(byId(les, 'slicc').claves.includes('sliccSdi'));
assert.ok(byId(les, 'slicc').claves.includes('sliccOcular'));
assert.ok(byId(les, 'slicc').claves.includes('sliccMalignancy'));
const sj = E.instrumentos('sjogren');
assert.deepEqual(sj.map(x => x.id), ['essdai', 'esspri']);
assert.ok(byId(sj, 'essdai').claves.includes('essdaiResult'));
assert.ok(byId(sj, 'essdai').claves.includes('essdaiBiological'));
assert.deepEqual(E.instrumentos('desconocida'), []);
assert.deepEqual(E.instrumentos(''), []);

// Validez estricta y cero válido: PASI, BSA, LEI y ASDAS-VSG.
const pasi = byId(aps, 'pasi');
assert.equal(pasi.leer({ PASI: '0' }), 0);
assert.equal(pasi.leer({ PASI: '0,0' }), 0);
assert.equal(pasi.leer({ PASI: '-1' }), null);
assert.equal(pasi.leer({ PASI: '12 - moderado' }), null);
assert.equal(pasi.leer({}), null);
const asdasVsg = byId(espa, 'asdas_vsg');
assert.equal(asdasVsg.leer({ ASDAS_ESR: '2,5' }), 2.5);
assert.equal(asdasVsg.leer({ asdasCrpResult: '1.0' }), null, 'VSG no lee claves de PCR');
const mda = byId(aps, 'mda');
assert.equal(mda.leer({ MDA_Cumple: 'Sí' }), 1);
assert.equal(mda.leer({ MDA_Cumple: 'No' }), 0);
assert.equal(mda.leer({ MDA_Cumple: '' }), null);

// SDI y ESSDAI: cohortScore real con dominios completos; sin desglose es histórico.
const sdi = byId(les, 'slicc');
const sdiDominios = {
    sliccOcular: 0, sliccNeuropsychiatric: 0, sliccRenal: 0, sliccPulmonary: 0,
    sliccCardiovascular: 0, sliccPeripheralVascular: 0, sliccGastrointestinal: 0,
    sliccMusculoskeletal: 0, sliccSkin: 0, sliccEndocrineDiabetes: 0,
    sliccGonadal: 0, sliccMalignancy: 0
};
assert.equal(sdi.leer({ sliccSdi: 0, ...sdiDominios }), 0, 'SDI cero válido con dominios completos');
assert.equal(sdi.leer({ SLICC_ACR_SDI: '2', ...sdiDominios, sliccRenal: 2 }), 2);
assert.equal(sdi.leer({ sliccSdi: 3, ...sdiDominios, sliccRenal: 2 }), null, 'total no coincide');
assert.equal(sdi.leer({ sliccSdi: 3, sliccRenal: 2 }), null, 'desglose incompleto no es válido');
assert.equal(sdi.leer({ sliccSdi: '3' }), 3, 'histórico sin desglose verificable');
assert.equal(sdi.leer({ sliccSdi: '' }), null);

const essdai = byId(sj, 'essdai');
const essdaiDominios = {
    essdaiConstitutional: 0, essdaiLymphadenopathy: 0, essdaiGlandular: 0, essdaiArticular: 0,
    essdaiCutaneous: 0, essdaiPulmonary: 0, essdaiRenal: 0, essdaiMuscular: 0,
    essdaiPeripheralNervousSystem: 0, essdaiCentralNervousSystem: 0,
    essdaiHematological: 0, essdaiBiological: 0
};
assert.equal(essdai.leer({ ESSDAI_Result: 2, ...essdaiDominios, essdaiArticular: 1 }), 2);
assert.equal(essdai.leer({ essdaiResult: 0, ...essdaiDominios }), 0);
assert.equal(essdai.leer({ essdaiResult: 4, ...essdaiDominios }), null, 'ESSDAI no coincide');
assert.equal(essdai.leer({ essdaiResult: '5', essdaiArticular: 1 }), null, 'ESSDAI incompleto');
assert.equal(essdai.leer({ ESSDAI: '5' }), 5, 'histórico sin desglose');

// Serie longitudinal: dos pacientes, cero, ausencia, fuera de periodo, futura,
// fecha inválida, misma fecha repetida, hueco y emparejada por fechas distintas.
const inst = byId(ar, 'das28_pcr');
const serie = E.crear(inst, { desde: '2025-01-01', hasta: '2025-12-31' });
const CIP_A = 'CIP-SINT-AAA';
const CIP_B = 'CIP-SINT-BBB';
serie.paciente([
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2024-12-31', das28CrpResult: 9 }, // fuera
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2099-01-01', das28CrpResult: 8 }, // futura
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2025-02-30', das28CrpResult: 7 }, // inválida
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2025-01-10', das28CrpResult: '3,0' },
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2025-01-10', das28CrpResult: '2,0' }, // misma fecha: última fila
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2025-03-15', DAS28_CRP: '4' },
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2025-03-20', das28EsrResult: '5' }, // VSG no cuenta
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2025-04-01', das28CrpResult: '' }, // ausencia
    { ID_Paciente: CIP_A, pathology: 'ar', Fecha_Visita: '2025-04-02', das28CrpResult: '0' } // cero válido
]);
serie.paciente([
    { ID_Paciente: CIP_B, pathology: 'ar', Fecha_Visita: '2025-01-20', das28CrpResult: 1 },
    { ID_Paciente: CIP_B, pathology: 'ar', Fecha_Visita: '2025-01-20', das28CrpResult: 1.5 }, // misma fecha
    { ID_Paciente: CIP_B, pathology: 'ar', Fecha_Visita: '2025-06-10', das28CrpResult: 2.5 },
    { ID_Paciente: CIP_B, pathology: 'ar', Fecha_Visita: '2025-06-15', das28EsrResult: 4 } // no es PCR
]);
const res = serie.resultado();
assert.deepEqual(res.instrumento, { id: 'das28_pcr', nombre: 'DAS28 (PCR)', unidad: '', tipo: 'numero' });
assert.deepEqual(res.periodo, { desde: '2025-01-10', hasta: '2025-06-10' });
assert.equal(res.intervalo, 'mes');
assert.equal(res.pacientes, 2);
assert.equal(res.conMedicion, 2);
assert.equal(res.mediciones, 5);
assert.deepEqual(res.puntos.map(p => p.etiqueta), ['2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06']);
assert.deepEqual(res.puntos.map(p => p.n), [2, 0, 1, 1, 0, 1]);
close(res.puntos[0].media, (2.0 + 1.5) / 2);
assert.equal(res.puntos[1].media, null, 'hueco sin datos');
close(res.puntos[2].media, 4);
close(res.puntos[3].media, 0, 'cero es media válida');
assert.equal(res.puntos[4].media, null, 'hueco sin datos');
close(res.puntos[5].media, 2.5);
assert.deepEqual(res.pareada, { elegibles: 2, n: 2, mediaInicial: (2.0 + 1.5) / 2, mediaFinal: (0 + 2.5) / 2 });
assert.equal(JSON.stringify(res).includes(CIP_A), false, 'sin CIP en salida');
assert.equal(JSON.stringify(res).includes(CIP_B), false, 'sin CIP en salida');
assert.equal(JSON.stringify(res).includes('ID_Paciente'), false);

// Paciente con una sola fecha distinta (aunque repetida) no entra en pareada.
const soloUna = E.crear('das28_pcr', { desde: '', hasta: '' });
soloUna.paciente([{ ID_Paciente: CIP_A, Fecha_Visita: '2025-01-01', das28CrpResult: 1 }]);
soloUna.paciente([
    { ID_Paciente: CIP_B, Fecha_Visita: '2025-02-01', das28CrpResult: 2 },
    { ID_Paciente: CIP_B, Fecha_Visita: '2025-02-01', das28CrpResult: 3 }
]);
let r = soloUna.resultado();
assert.equal(r.pacientes, 2);
assert.equal(r.conMedicion, 2);
assert.equal(r.mediciones, 2);
assert.equal(r.pareada.elegibles, 2);
assert.equal(r.pareada.n, 0);
assert.equal(r.pareada.mediaInicial, null);
assert.equal(r.pareada.mediaFinal, null);
close(r.puntos[0].media, 1);
close(r.puntos[1].media, 3, 'misma fecha: última fila');

// DAS28 PCR y VSG son series separadas.
const vgs = E.crear(byId(ar, 'das28_vsg'), { desde: '2025-01-01', hasta: '2025-12-31' });
vgs.paciente([{ ID_Paciente: CIP_A, Fecha_Visita: '2025-01-10', das28CrpResult: 2.0 }]);
vgs.paciente([{ ID_Paciente: CIP_B, Fecha_Visita: '2025-01-10', DAS28_ESR: '5,5' }]);
r = vgs.resultado();
assert.equal(r.instrumento.id, 'das28_vsg');
assert.equal(r.conMedicion, 1);
assert.equal(r.mediciones, 1);
close(r.puntos[0].media, 5.5);

// Intervalos por amplitud: trimestre, semestre y año.
const trim = E.crear('basdai', { desde: '', hasta: '' });
trim.paciente([{ Fecha_Visita: '2024-01-15', BASDAI: 2 }]);
trim.paciente([{ Fecha_Visita: '2025-05-15', BASDAI: 4 }]);
r = trim.resultado();
assert.equal(r.intervalo, 'trimestre');
assert.deepEqual(r.puntos.map(p => p.etiqueta), ['2024 T1', '2024 T2', '2024 T3', '2024 T4', '2025 T1', '2025 T2']);
assert.deepEqual(r.puntos.map(p => p.n), [1, 0, 0, 0, 0, 1]);
assert.equal(r.mediciones, 2);
assert.equal(r.pareada.n, 0);

const sem = E.crear('basdai', { desde: '', hasta: '' });
sem.paciente([{ Fecha_Visita: '2021-02-01', BASDAI: 1 }]);
sem.paciente([{ Fecha_Visita: '2025-02-01', BASDAI: 3 }]);
assert.equal(sem.resultado().intervalo, 'semestre');
assert.equal(sem.resultado().puntos[0].etiqueta, '2021 S1');
assert.equal(sem.resultado().puntos.at(-1).etiqueta, '2025 S1');

const anio = E.crear('basdai', { desde: '', hasta: '' });
anio.paciente([{ Fecha_Visita: '2015-02-01', BASDAI: 1 }]);
anio.paciente([{ Fecha_Visita: '2025-02-01', BASDAI: 3 }]);
r = anio.resultado();
assert.equal(r.intervalo, 'año');
assert.equal(r.puntos.length, 11);
assert.equal(r.puntos[0].etiqueta, '2015');

// PACIENTE con más de una medición en el mismo intervalo: solo la más reciente;
// misma fecha, la última fila del libro.
const mismo = E.crear('basdai', { desde: '2025-01-01', hasta: '2025-12-31' });
mismo.paciente([
    { Fecha_Visita: '2025-03-01', BASDAI: 1 },
    { Fecha_Visita: '2025-03-20', BASDAI: 6 },
    { Fecha_Visita: '2025-03-20', BASDAI: 7 }
]);
r = mismo.resultado();
assert.equal(r.mediciones, 1);
assert.equal(r.puntos.length, 1);
assert.equal(r.puntos[0].etiqueta, '2025-03');
assert.equal(r.puntos[0].n, 1);
close(r.puntos[0].media, 7);
assert.deepEqual(r.periodo, { desde: '2025-03-01', hasta: '2025-03-20' });
assert.equal(r.pareada.n, 1, 'dos fechas distintas aunque un solo mes');
close(r.pareada.mediaInicial, 1);
close(r.pareada.mediaFinal, 7);

// Sin mediciones: resultado definido, sin datos inventados.
const vacio = E.crear(inst, { desde: '', hasta: '' });
vacio.paciente([]);
vacio.paciente([{ ID_Paciente: CIP_A, Fecha_Visita: '2025-01-01', das28CrpResult: '' }]);
r = vacio.resultado();
assert.deepEqual(r.periodo, { desde: '', hasta: '' });
assert.equal(r.intervalo, 'mes');
assert.equal(r.pacientes, 2);
assert.equal(r.conMedicion, 0);
assert.equal(r.mediciones, 0);
assert.deepEqual(r.puntos, []);
assert.deepEqual(r.pareada, { elegibles: 2, n: 0, mediaInicial: null, mediaFinal: null });

// SIN llamadas a paciente().
r = E.crear(inst, { desde: '', hasta: '' }).resultado();
assert.equal(r.pacientes, 0);
assert.equal(r.conMedicion, 0);
assert.equal(r.mediciones, 0);
assert.deepEqual(r.puntos, []);
assert.deepEqual(r.pareada, { elegibles: 0, n: 0, mediaInicial: null, mediaFinal: null });

// MDA booleano: media = proporción que cumple.
const mdaSerie = E.crear(mda, { desde: '2025-01-01', hasta: '2025-12-31' });
mdaSerie.paciente([{ Fecha_Visita: '2025-02-01', MDA_Cumple: 'Sí' }]);
mdaSerie.paciente([{ Fecha_Visita: '2025-02-01', MDA_Cumple: 'No' }]);
r = mdaSerie.resultado();
assert.equal(r.instrumento.tipo, 'booleano');
assert.equal(r.mediciones, 2);
close(r.puntos[0].media, 0.5);

console.log('OK reuma_evolucion_check');
