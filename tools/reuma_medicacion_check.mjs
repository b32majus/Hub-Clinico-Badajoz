#!/usr/bin/env node
// Datos ficticios. El perfil se prueba sin navegador ni estado persistente.
import assert from 'node:assert/strict';
import datos from '../modules/reumaMedicacionDatos.js';
import perfil from '../modules/reuma_visit_profile.js';

const rx = (farmaco, dosis, pauta) => ({
    farmaco, dosis, pauta, via: 'Oral', pautaOtro: '', induccion: '', registro: '00123', principio: 'DEMO'
});
const a = rx('Alfa', '5 mg', 'DIARIA');
const b = rx('Beta', '1 mg', 'SEMANAL');
const c = rx('Gamma', '2 mg', 'DIARIA');
const d = { ...rx('Delta', '3 mg', 'OTRO'), via: 'SC', induccion: 'NO', pautaOtro: 'Pauta de prueba' };
const base = { familia: 'FAMEs', decision: '', adherencia: '', motivo: '', efectos: '', detalle: '', fh: '' };
const medicacion = {
    lineas: [
        { ...base, anterior: a, actual: a, decision: 'Mantener', adherencia: 'Buena' },
        { ...base, anterior: b, actual: { ...b, pauta: 'CADA_2_SEMANAS' }, decision: 'Ajustar', motivo: 'No consta' },
        { ...base, anterior: c, actual: null, decision: 'Discontinuar', motivo: 'Efectos adversos',
          efectos: 'Sí', detalle: 'Ejemplo', fh: 'Discontinuación' },
        { ...base, familia: 'Biologicos', anterior: null, actual: d, decision: 'Prescribir', fh: 'Inicio' }
    ],
    observaciones: 'Dato sintético\nsegunda línea\tcon tabulador'
};
const tipica = { analiticaManual: { Acto_ID: 'A01' }, medicacion };
assert.deepEqual(datos.leer({Trat_Inmunomodulador:'NA', Trat_Sintomatico_Sequedad:'ND'}), { lineas: [], observaciones: '' });
assert.deepEqual(datos.leer({Trat_Inmunomodulador:'Dato histórico'}).historico, { Trat_Inmunomodulador:'Dato histórico' });
const origen = Array(646).fill('');
origen[623] = 'SEMANAL';
const fila = origen.join('\t');
const cab = perfil.tratamiento.cabeceras;
assert.equal(cab.length, new Set(cab).size);
assert.deepEqual(cab.slice(0, 693), perfil.lab.cabeceras);
assert.equal(cab[623], 'Previo_Sistemico_Pauta_2');
for (const hoja of perfil.hojas) {
    const salida = perfil.proyectarVisita(hoja, tipica, fila);
    assert.equal(salida.error, undefined);
    assert.doesNotMatch(salida.fila, /[\r\n]/);
    const cols = salida.fila.split('\t');
    assert.equal(cols.length, cab.length);
    assert.equal(cols[623], 'SEMANAL');
    const registro = Object.fromEntries(cab.map((k, i) => [k, cols[i]]));
    assert.deepEqual(datos.leer(registro), medicacion);
    const prev = datos.previas(registro);
    assert.deepEqual(prev.map(r => [r.farmaco, r.pauta]), [['Alfa', 'DIARIA'], ['Beta', 'CADA_2_SEMANAS'], ['Delta', 'OTRO']]);
    assert.ok(prev.every(r => !('decision' in r) && !('fh' in r)));
    assert.equal(prev[2].pautaOtro, 'Pauta de prueba');
    assert.equal(prev[2].induccion, 'NO');
    assert.throws(() => datos.previas({ ...registro, Medicacion_Lineas: 3 }));
}
const una = medicacion.lineas[0];
function probar(lineas) {
    return perfil.proyectarVisita('AR', { ...tipica, medicacion: { lineas } }, fila);
}
assert.ok(probar(Array(18).fill(una)).fila);
assert.ok(probar(Array(19).fill(una)).error);
assert.ok(probar([{ ...una, actual: b }]).error);
assert.ok(probar([{ ...medicacion.lineas[2], fh: 'Switch' }]).error);
assert.ok(probar([{ ...una, fh: 'Discontinuación' }]).error);
assert.ok(probar([{ ...una, decision: 'Ajustar' }]).error);
const limpia = { ...base, anterior: a, actual: a, fh: 'Switch' };
const sinRevision = probar([limpia]).fila.split('\t');
const anterior = Object.fromEntries(cab.map((k, i) => [k, sinRevision[i]]));
assert.equal(datos.leer(anterior).lineas[0].decision, '');
assert.equal(datos.previas(anterior)[0].farmaco, 'Alfa');
assert.deepEqual(datos.previas({ Medicacion_Lineas: 0, Trat_FAME: 'Antiguo' }), []);
assert.deepEqual(datos.previas({ Tratamiento_Actual: 'Texto libre', Cambio_FAME_Farmaco: 'No decidido' }), []);
assert.deepEqual(datos.previas({ Decision_Terapeutica_SEG: 'cambiar', Cambio_FAME_Farmaco: 'Cambio' }).map(r => r.farmaco), ['Cambio']);
const previa = datos.previas({ Trat_FAME_2: 'Demo', Trat_FAME_Dosis_2: '1 g', Trat_FAME_Via_2: 'Oral',
    Trat_FAME_Pauta_2: 'SEMANAL', Trat_Biologico: 'NA', Trat_Sistemico: 'No' });
assert.deepEqual(previa.map(r => [r.farmaco, r.dosis, r.via, r.pauta]), [['Demo', '1 g', 'Oral', 'SEMANAL']]);
assert.equal(perfil.proyectarVisita('LES', { analiticaManual: tipica.analiticaManual }, fila).fila.split('\t').length, 693);
const sinMotivo = probar([{ ...medicacion.lineas[1], motivo: '' }]).fila.split('\t');
assert.equal(sinMotivo[cab.indexOf('Med_1_Motivo')], 'No consta');
assert.ok(probar([{ ...medicacion.lineas[1], actual: { ...b, dosis: '' } }]).error);
assert.ok(datos.proyectar({ lineas: [], observaciones: '=2+2' }).celdas[1].startsWith("'"));

// El contrato de cabeceras no requiere interpretar un xlsx ni arrancar la app.
const X = { utils: {
    decode_range: ancho => ({ s: { c: 0, r: 0 }, e: { c: ancho - 1 } }),
    encode_cell: ({ c }) => c
} };
function libro(columnas) {
    return { Sheets: Object.fromEntries(perfil.hojas.map(h => [h, {
        '!ref': columnas.length, ...columnas.map(v => ({ v }))
    }])) };
}
const nuevo = libro(cab);
assert.equal(perfil.inspeccionar(X, nuevo).version, datos.version);
assert.equal(perfil.inspeccionar(X, libro(perfil.lab.cabeceras)).version, perfil.manual);
assert.equal(perfil.inspeccionar(X, libro(perfil.cabeceras)).version, perfil.version);
nuevo.Sheets.AR = libro(perfil.lab.cabeceras).Sheets.AR;
assert.ok(perfil.inspeccionar(X, nuevo).error);
const incompleta = libro(cab.slice(0, -1));
assert.ok(perfil.inspeccionar(X, incompleta).error);
const corrupta = libro(cab);
corrupta.Sheets.LES[693].v = 'Cabecera inválida';
assert.ok(perfil.inspeccionar(X, corrupta).error);
console.log('REU-09 · cinco hojas, relectura, continuidad, selección FH, límites y rechazo de contradicciones correctos.');
