// Ejecutar desde la raíz con node tools/reuma_recordatorios_check.cjs
const assert = require('node:assert/strict');
const R = require('../modules/reumaRecordatorios.js');

const REF = '2026-12-30';
const CIP = 'ESP-2026-001';
const visit = (extra = {}) => ({ ID_Paciente: CIP, pathology: 'espa', ...extra });
const byId = (resultado, id) => resultado.instrumentos.find(item => item.id === id);

// Cobertura explícita de las cinco patologías (instrumentos operativos R17).
const nombres = dx => R.cobertura(dx).map(item => item.nombre);
assert.deepEqual(R.cobertura('ar').map(x => x.nombre), ['DAS28', 'CDAI', 'SDAI', 'RAPID3', 'HAQ-DI']);
assert.deepEqual(nombres('aps'), ['DAPSA', 'MDA', 'PASI', 'BSA', 'LEI', 'RAPID3', 'HAQ-DI']);
assert.deepEqual(nombres('espa'), ['BASDAI', 'ASDAS', 'BASFI']);
assert.deepEqual(nombres('les'), ['SLEDAI-2K', 'SLICC/ACR SDI']);
assert.deepEqual(nombres('sjogren'), ['ESSDAI', 'ESSPRI']);
assert.deepEqual(R.cobertura('ar').map(x => [x.categoria, x.plazoMeses]), [
    ['actividad', 6], ['actividad', 6], ['actividad', 6], ['pro', 6], ['funcion', 12]
]);

// Fechas estrictas, sin completar ni interpretar texto libre.
assert.equal(R.fechaISO('2024-02-29'), '2024-02-29');
assert.equal(R.fechaISO('2025-02-29'), '');
assert.equal(R.fechaISO('31/12/2026'), '2026-12-31');
assert.equal(R.fechaISO('31/02/2026'), '');
assert.equal(R.fechaISO('45292'), '');
assert.equal(R.fechaISO('2026-12-30T10:15:00'), '2026-12-30');
assert.equal(R.sumarMeses('2026-08-31', 6), '2027-02-28');
assert.equal(R.sumarMeses('2024-02-29', 12), '2025-02-28');

// Límites de plazo: exactamente 6/12 meses ya vencidos; un día menos, al día.
let r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [
        visit({ Fecha_Visita: '2026-06-30', BASDAI_Result: '0' }),
        visit({ Fecha_Visita: '2025-12-30', BASFI_Result: 0 })
    ]
});
assert.equal(byId(r, 'basdai').estado, 'vencido');
assert.equal(byId(r, 'basdai').fechaUltima, '2026-06-30');
assert.equal(byId(r, 'basdai').valor, 0, 'cero es medición válida');
assert.equal(byId(r, 'basfi').estado, 'vencido');
assert.equal(byId(r, 'basfi').fechaUltima, '2025-12-30');
assert.ok(r.avisos.some(x => x.id === 'basdai'));

r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [
        visit({ Fecha_Visita: '2026-07-01', BASDAI_Result: 0 }),
        visit({ Fecha_Visita: '2025-12-31', BASFI_Result: 0 })
    ]
});
assert.equal(byId(r, 'basdai').estado, 'al_dia');
assert.equal(byId(r, 'basfi').estado, 'al_dia');

// Cero válido en LES (SLEDAI-2K y SLICC/ACR SDI), sin confundirlo con ausente.
r = R.evaluar({
    paciente: 'LES-2026-001', patologia: 'les', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'LES-2026-001', pathology: 'les', Fecha_Visita: '2025-12-01', SLICC_SDI: '0' },
        { ID_Paciente: 'LES-2026-001', pathology: 'les', Fecha_Visita: '2026-12-01', SLEDAI_2K: '0' }
    ]
});
assert.equal(byId(r, 'sledai2k').estado, 'al_dia');
assert.equal(byId(r, 'sledai2k').valor, 0);
assert.equal(byId(r, 'slicc').estado, 'vencido');
assert.equal(byId(r, 'slicc').valor, 0);
assert.equal(byId(r, 'slicc').fechaUltima, '2025-12-01');

// Parcial no es medición válida; historial insuficiente no es histórico sin medición.
r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [
        visit({ Fecha_Visita: '2026-01-01', BASDAI_P1: 3, BASDAI_P2: 4, BASDAI_P3: 2, BASDAI_P4: 5, BASDAI_P5: 6 }),
        visit({ Fecha_Visita: '2026-12-01', BASDAI_Result: 'Incompleto' })
    ]
});
assert.equal(byId(r, 'basdai').estado, 'sin_medicion');
assert.equal(byId(r, 'basdai').parcial, true);
assert.match(byId(r, 'basdai').mensaje, /parcial/i);
assert.ok(r.avisos.some(x => x.id === 'basdai'));
assert.equal(byId(r, 'basfi').estado, 'historial_insuficiente');
assert.ok(!r.avisos.some(x => x.id === 'basfi'));
assert.ok(r.insuficientes.some(x => x.id === 'basfi'));

r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [visit({ Fecha_Visita: '2026-08-01' })]
});
assert.equal(byId(r, 'basdai').estado, 'historial_insuficiente');
assert.equal(byId(r, 'basdai').historialDesde, '2026-08-01');
assert.equal(byId(r, 'basdai').mensaje.includes('/2026'), false, 'sin fecha inventada');
assert.equal(r.avisos.length, 0);

r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [visit({ Fecha_Visita: '2026-06-01' })]
});
assert.equal(byId(r, 'basdai').estado, 'sin_medicion');
assert.equal(byId(r, 'basdai').mensaje.includes('/2026'), false, 'sin fecha inventada');
assert.equal(byId(r, 'basfi').estado, 'historial_insuficiente');

// Futura o fecha inválida no cuentan como medición ni amplían el historial.
r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [
        visit({ Fecha_Visita: '2026-01-01', BASDAI_Result: 2 }),
        visit({ Fecha_Visita: '2027-01-15', BASDAI_Result: 0 }),
        visit({ Fecha_Visita: '2026-02-30', BASDAI_Result: 0 })
    ]
});
assert.equal(byId(r, 'basdai').estado, 'vencido');
assert.equal(byId(r, 'basdai').fechaUltima, '2026-01-01');
assert.equal(byId(r, 'asdas').estado, 'sin_medicion');
assert.equal(byId(r, 'basfi').estado, 'historial_insuficiente');

r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [
        visit({ Fecha_Visita: '2027-01-15', BASDAI_Result: 0 }),
        visit({ Fecha_Visita: 'no-es-fecha', BASDAI_Result: 0 })
    ]
});
assert.equal(byId(r, 'basdai').estado, 'historial_insuficiente');
assert.equal(r.historialDesde, null);
assert.equal(r.avisos.length, 0);

// Otro paciente u otra patología no aportan medición ni historial.
r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'OTRO-001', pathology: 'espa', Fecha_Visita: '2024-01-01', BASDAI_Result: 1 },
        { ID_Paciente: CIP, pathology: 'ar', Fecha_Visita: '2024-01-01', DAS28_CRP_Result: 2 },
        { ID_Paciente: CIP, pathology: 'aps', Fecha_Visita: '2024-01-01', DAPSA_Result: 8 }
    ]
});
assert.equal(r.historialDesde, null);
assert.equal(byId(r, 'basdai').estado, 'historial_insuficiente');
assert.equal(r.instrumentos.every(x => x.estado === 'historial_insuficiente'), true);
assert.equal(r.avisos.length, 0);

// DAS28 PCR/VSG equivalente: un solo instrumento y un solo aviso.
r = R.evaluar({
    paciente: 'AR-2026-001', patologia: 'ar', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'AR-2026-001', pathology: 'ar', Fecha_Visita: '2026-01-01', DAS28_CRP_Result: '2.1' },
        { ID_Paciente: 'AR-2026-001', pathology: 'ar', Fecha_Visita: '2026-02-01', DAS28_ESR_Result: '2.5' }
    ]
});
const das28 = r.instrumentos.filter(x => x.id === 'das28');
assert.equal(das28.length, 1);
assert.equal(das28[0].estado, 'vencido');
assert.equal(das28[0].fechaUltima, '2026-02-01');
assert.equal(das28[0].variante, 'VSG');
assert.equal(r.avisos.filter(x => x.id === 'das28').length, 1);

r = R.evaluar({
    paciente: 'AR-2026-001', patologia: 'ar', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'AR-2026-001', pathology: 'ar', Fecha_Visita: '2026-12-01', DAS28_CRP_Result: '2.1', DAS28_ESR_Result: '2.5' }
    ]
});
assert.equal(byId(r, 'das28').estado, 'al_dia');
assert.equal(byId(r, 'das28').variante, 'PCR');

// ASDAS PCR/VSG también agrupado; MDA es estado explícito y sus datos parciales no cuentan.
r = R.evaluar({
    paciente: CIP, patologia: 'espa', fechaReferencia: REF,
    visitas: [
        visit({ Fecha_Visita: '2026-12-01', ASDAS_CRP_Result: '1.8', ASDAS_ESR_Result: '2.0' })
    ]
});
assert.equal(r.instrumentos.filter(x => x.id === 'asdas').length, 1);
assert.equal(byId(r, 'asdas').estado, 'al_dia');
assert.equal(byId(r, 'asdas').variante, 'PCR');

r = R.evaluar({
    paciente: 'APS-2026-001', patologia: 'aps', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'APS-2026-001', pathology: 'aps', Fecha_Visita: '2026-12-01', MDA_Cumple: 'NO' },
        { ID_Paciente: 'APS-2026-001', pathology: 'aps', Fecha_Visita: '2026-11-01', MDA_NAT: 2, MDA_NAD: 2 }
    ]
});
assert.equal(byId(r, 'mda').estado, 'al_dia');
assert.equal(byId(r, 'mda').valor, false, 'NO de MDA es medición válida');
assert.equal(byId(r, 'mda').fechaUltima, '2026-12-01');

r = R.evaluar({
    paciente: 'APS-2026-001', patologia: 'aps', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'APS-2026-001', pathology: 'aps', Fecha_Visita: '2026-01-01', MDA_Cumple: '' },
        { ID_Paciente: 'APS-2026-001', pathology: 'aps', Fecha_Visita: '2026-12-01', MDA_NAT: 2, MDA_NAD: 2 }
    ]
});
assert.equal(byId(r, 'mda').estado, 'sin_medicion');
assert.equal(byId(r, 'mda').parcial, true);

// Cobertura efectiva en Sjögren y AR: resultado con categoría válida y parcial no válido.
r = R.evaluar({
    paciente: 'SJ-2026-001', patologia: 'sjogren', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'SJ-2026-001', pathology: 'sjogren', Fecha_Visita: '2026-12-01', ESSDAI_Result: '0', ESSPRI_Result: '0,0' }
    ]
});
assert.equal(byId(r, 'essdai').estado, 'al_dia');
assert.equal(byId(r, 'essdai').valor, 0);
assert.equal(byId(r, 'esspri').estado, 'al_dia');
assert.equal(byId(r, 'esspri').valor, 0);

r = R.evaluar({
    paciente: 'AR-2026-001', patologia: 'ar', fechaReferencia: REF,
    visitas: [
        { ID_Paciente: 'AR-2026-001', pathology: 'ar', Fecha_Visita: '2026-12-01', CDAI_Result: '16.0 - Actividad Moderada', SDAI_Result: 'Incompleto', HAQ_Total: '0' }
    ]
});
assert.equal(byId(r, 'cdai').estado, 'al_dia');
assert.equal(byId(r, 'cdai').valor, 16);
assert.equal(byId(r, 'sdai').estado, 'historial_insuficiente');
assert.equal(byId(r, 'sdai').parcial, true);
assert.equal(byId(r, 'haq').estado, 'al_dia');
assert.equal(byId(r, 'haq').valor, 0);

// El historial de entrada no se muta; los resultados se calculan sin escribir fuera.
const entradas = [
    visit({ Fecha_Visita: '2026-12-01', BASDAI_Result: '0' })
];
const copia = JSON.parse(JSON.stringify(entradas));
R.evaluar({ paciente: CIP, patologia: 'espa', visitas: entradas, fechaReferencia: REF });
assert.deepEqual(entradas, copia);

console.log('PASS REU-19AC recordatorios · cobertura 5 patologías, límites 6/12 m, cero, parcial, futuro/fecha inválida, paciente/patología y agrupación DAS28/ASDAS');
