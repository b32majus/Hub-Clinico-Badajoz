// Ejecutar desde la raíz con node tools/reuma_cobertura_check.cjs
const assert = require('node:assert/strict');
const R = require('../modules/reumaRecordatorios.js');
const C = require('../modules/reumaCobertura.js');

const REF = '2026-12-30';
const byId = (res, id) => res.instrumentos.find(x => x.id === id);
const suma = item => item.actualizado + item.vencido + item.sinMedicion + item.historialInsuficiente;
const todo = res => res.instrumentos.every(item => suma(item) === res.elegibles);

// Claves necesarias: claves de resultado y componentes de cada instrumento, sin repetir.
const cEspa = C.claves('espa');
assert.equal(new Set(cEspa).size, cEspa.length);
for (const clave of ['basdaiResult', 'BASDAI_P1', 'basdaiP6', 'asdasCrpResult', 'asdasEsrResult', 'ASDAS_Dolor_Espalda', 'basfiResult', 'BASFI_P1']) {
    assert.ok(cEspa.includes(clave), 'falta ' + clave);
}
const cAr = C.claves('ar');
for (const clave of ['das28CrpResult', 'das28EsrResult', 'cdaiResult', 'RAPID3_Funcion', 'HAQ_Vestirse']) {
    assert.ok(cAr.includes(clave), 'falta ' + clave);
}
assert.ok(C.claves('aps').includes('MDA_Criterios_Cumplidos'));
assert.deepEqual(C.claves('desconocida'), []);

//Espa: vigente, cero, límite exacto, un día antes, fecha futura, fecha inexistente y otra patología.
let c = C.crear('EspA', REF);
assert.equal(c.resultado().fechaReferencia, REF);
c.paciente('CIP-1', [
    { ID_Paciente: 'CIP-1', pathology: 'espa', Fecha_Visita: '2026-12-01', BASDAI_Result: '0' },
    { ID_Paciente: 'CIP-1', pathology: 'espa', Fecha_Visita: '2025-12-30', BASFI_Result: 0 }
]);
c.paciente('CIP-2', [
    { ID_Paciente: 'CIP-2', pathology: 'espa', Fecha_Visita: '2025-12-31', BASFI_Result: 0 },
    { ID_Paciente: 'CIP-2', pathology: 'espa', Fecha_Visita: '2026-06-30', BASDAI_Result: 5 },
    { ID_Paciente: 'CIP-2', pathology: 'espa', Fecha_Visita: '2027-01-15', ASDAS_CRP_Result: 1 },
    { ID_Paciente: 'CIP-2', pathology: 'espa', Fecha_Visita: '2026-02-30', ASDAS_CRP_Result: 1 },
    { ID_Paciente: 'CIP-2', pathology: 'ar', Fecha_Visita: '2026-12-01', DAS28_CRP_Result: 2 },
    { ID_Paciente: 'CIP-2', pathology: 'espa', Fecha_Visita: '2026-12-01', BASDAI_Result: '' }
]);
const resEspa = c.resultado();
assert.equal(resEspa.patologia, 'espa');
assert.equal(resEspa.patologiaTexto, 'EspA');
assert.equal(resEspa.elegibles, 2);
// Cero y vigente: al día; exactamente 12 meses: vencido; un día antes: al día.
assert.deepEqual(
    [byId(resEspa, 'basdai').actualizado, byId(resEspa, 'basdai').vencido, byId(resEspa, 'basdai').cobertura],
    [1, 1, 50]
);
assert.deepEqual(
    [byId(resEspa, 'basfi').actualizado, byId(resEspa, 'basfi').vencido, byId(resEspa, 'basfi').cobertura],
    [1, 1, 50]
);
// ASDAS sin medición válida: futura e inexistente no cuentan; historial cubre 6 meses.
assert.equal(byId(resEspa, 'asdas').sinMedicion, 2);
assert.equal(byId(resEspa, 'asdas').cobertura, 0);
assert.equal(todo(resEspa), true);
assert.equal(JSON.stringify(resEspa).includes('CIP-'), false, 'resultado sin CIP');

// Paciente sin historia y registro parcial.
c = C.crear('espa', REF);
c.paciente('CIP-3', []);
c.paciente('CIP-4', [
    { ID_Paciente: 'CIP-4', pathology: 'espa', Fecha_Visita: '2026-01-01', BASDAI_P1: 3, BASDAI_P2: 4 }
]);
let res = c.resultado();
assert.equal(res.elegibles, 2);
assert.deepEqual(
    [byId(res, 'basdai').actualizado, byId(res, 'basdai').vencido, byId(res, 'basdai').sinMedicion,
        byId(res, 'basdai').historialInsuficiente, byId(res, 'basdai').noEvaluable],
    [0, 0, 1, 1, 1]
);
assert.deepEqual(
    [byId(res, 'asdas').sinMedicion, byId(res, 'asdas').historialInsuficiente, byId(res, 'asdas').noEvaluable],
    [1, 1, 0]
);
assert.deepEqual(
    [byId(res, 'basfi').sinMedicion, byId(res, 'basfi').historialInsuficiente, byId(res, 'basfi').noEvaluable],
    [0, 2, 0]
);
assert.equal(todo(res), true);
assert.equal(byId(res, 'basdai').cobertura, 0);
assert.equal(JSON.stringify(res).includes('CIP-4'), false);

// Sin elegibles: cobertura null, instrumentos presentes y contadores a cero.
res = C.crear('ar', REF).resultado();
assert.equal(res.elegibles, 0);
assert.deepEqual(res.instrumentos.map(x => x.id), ['das28', 'cdai', 'sdai', 'rapid3', 'haq']);
assert.ok(res.instrumentos.every(x => x.cobertura === null && suma(x) === 0));

// Segunda patología: AR con DAS28 agrupado PCR/VSG y cero válido.
c = C.crear('ar', REF);
c.paciente('AR-1', [
    { ID_Paciente: 'AR-1', pathology: 'ar', Fecha_Visita: '2026-01-01', DAS28_ESR_Result: '2.5' },
    { ID_Paciente: 'AR-1', pathology: 'ar', Fecha_Visita: '2026-12-01', DAS28_CRP_Result: '2.1', HAQ_Total: '0' }
]);
res = c.resultado();
assert.equal(res.patologia, 'ar');
assert.equal(res.patologiaTexto, 'AR');
assert.equal(res.elegibles, 1);
assert.equal(res.instrumentos.filter(x => x.id === 'das28').length, 1);
assert.equal(byId(res, 'das28').actualizado, 1);
assert.equal(byId(res, 'das28').cobertura, 100);
assert.equal(byId(res, 'cdai').sinMedicion, 1);
assert.equal(byId(res, 'haq').actualizado, 1, 'cero válido en HAQ');
assert.equal(todo(res), true);

// APs: MDA agrupado como un solo instrumento.
c = C.crear('aps', REF);
c.paciente('APS-1', [
    { ID_Paciente: 'APS-1', pathology: 'aps', Fecha_Visita: '2026-12-01', MDA_Cumple: 'NO' }
]);
res = c.resultado();
assert.equal(res.instrumentos.filter(x => x.id === 'mda').length, 1);
assert.equal(byId(res, 'mda').actualizado, 1);
assert.equal(todo(res), true);

console.log('PASS REU-22B cobertura · claves, vigente, vencido, límites 6/12 m, fecha inválida/futura, cero, otra patología, sin historia, parcial, suma estados, sin CIP y 3 patologías');
