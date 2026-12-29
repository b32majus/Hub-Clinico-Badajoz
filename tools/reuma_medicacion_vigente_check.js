// REU-09.5 · Datos sintéticos. La selección de visita corresponde a la vista.
'use strict';
const assert = require('node:assert/strict');
const datos = require('../modules/reumaMedicacionDatos.js');
const { leer, formatear } = require('../modules/reumaMedicacionVigente.js');

const referencia = { Fecha_Visita: '2026-12-01', ID_Paciente: 'DEMO-095',
    Tratamiento_Actual: 'Texto antiguo', Trat_Biologico: 'Dato de la demo' };
function visita(acto, lineas) {
    const { celdas, error } = datos.proyectar({ lineas });
    assert.equal(error, undefined);
    return Object.freeze({ ...referencia, Acto_ID: acto,
        ...Object.fromEntries(datos.cabeceras.map((k, i) => [k, celdas[i]])) });
}

const previa = { farmaco: 'Demo A', dosis: 'D1', pauta: 'OTRO', pautaOtro: 'P1' };
const baja = { farmaco: 'Demo B' };
const primera = visita('A', [
    { familia: 'FAMEs', decision: 'Prescribir', actual: previa },
    { familia: 'Biologicos', decision: 'Prescribir', actual: baja }
]);
const segunda = visita('B', [
    { familia: 'FAMEs', decision: 'Ajustar', anterior: previa, actual: { ...previa, dosis: 'D2' } },
    { familia: 'Biologicos', decision: 'Discontinuar', anterior: baja },
    { familia: 'Sistemicos', decision: 'Prescribir', actual: { farmaco: 'Demo C' } }
]);
assert.deepEqual(leer(primera).lineas.map(formatear), ['Demo A · D1 · P1', 'Demo B']);
const resultado = leer(segunda);
assert.equal(resultado.actoId, 'B');
assert.equal(resultado.fecha, referencia.Fecha_Visita);
assert.equal(resultado.estado, 'vigente');
assert.deepEqual(resultado.lineas.map(formatear), ['Demo A · D2 · P1', 'Demo C']);
assert.deepEqual(resultado.lineas, datos.previas(segunda));
assert.equal(datos.leer(segunda).lineas[1].decision, 'Discontinuar');

for (const [fila, esperado] of [
    [referencia, 'ausente'],
    [visita('C', []), 'vacio'],
    [visita('D', [{ familia: 'Biologicos', decision: 'Discontinuar', anterior: baja }]), 'vacio'],
    [{ ...segunda, Medicacion_Lineas: '' }, 'invalido'],
    [{ ...segunda, Med_1_Prescrito_Farmaco: '' }, 'invalido'],
    [{ ...segunda, Medicacion_Lineas: 0 }, 'invalido']
]) {
    const r = leer(fila);
    assert.equal(r.estado, esperado);
    assert.deepEqual(r.lineas, []);
}
console.log('REU-09.5 · OK. Dos actos en la misma fecha, tres familias, ajuste, baja y seis casos límite.');
