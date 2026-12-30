// REU-22F · Agregado único de medicación vigente a hoy (motor R17 real, datos sintéticos).
'use strict';
const assert = require('node:assert/strict');

globalThis.window = globalThis;
require('../modules/hubTools.js');
const R = require('../modules/reumaR17.js');
globalThis.HubTools.reumaR17 = R;
globalThis.HubTools.reumaProfile = require('../modules/reuma_visit_profile.js');
globalThis.HubTools.data = {
    perfilLibro: () => ({ version: 'reuma-r17', carga: 'libro-1' }),
    getPatientHistory: () => ({ allVisits: [] })
};
require('../modules/r17/adaptador2c.js');
require('../modules/r17/motor2a.js');
require('../modules/r17/historia.js');
globalThis.HubTools.medicacionVigente = require('../modules/reumaMedicacionVigente.js');
const Medicacion = require('../modules/reumaEstadisticasMedicacion.js');

let pasos = 0;
function ok(condicion, mensaje) {
    assert.ok(condicion, mensaje);
    pasos += 1;
}

function acto(hoja, cip, id, anteriorId, fecha, lineas) {
    const fila = R17Adaptador.aFila({ hoja, cip, id, anteriorId: anteriorId || '', fecha, lineas });
    fila.pathology = hoja;
    return fila;
}

const base = {
    familia: 'Biologicos', decision: 'Prescribir', episodioId: 'E1',
    farmaco: 'Humira', principio: 'Adalimumab', dosis: '40 mg', via: 'SC',
    pauta: 'SEMANAL', efectiva: '2026-01-10', unidad: 'INDETERMINADA'
};
const fame = {
    familia: 'FAMEs', decision: 'Prescribir', episodioId: 'F1',
    farmaco: 'Metotrexato', principio: 'Metotrexato', dosis: '15 mg', via: 'Oral',
    pauta: 'SEMANAL', efectiva: '2026-01-10', unidad: 'INDETERMINADA'
};
const sistemico = {
    familia: 'Sistemicos', decision: 'Prescribir', episodioId: 'S1',
    farmaco: 'Prednisona', principio: 'Prednisona', dosis: '5 mg', via: 'Oral',
    pauta: 'DIARIA', efectiva: '2026-01-10', unidad: 'INDETERMINADA'
};

const historias = new Map();

// Ficha A: tres familias y dos innovadores vigentes.
const a1 = acto('AR', 'SYN-F-001', 'A-1', '', '2026-01-10', [
    { ...base, episodioId: 'A-BIO-1', farmaco: 'Humira', principio: 'Adalimumab' },
    { ...base, episodioId: 'A-BIO-2', farmaco: 'Rinvoq', principio: 'Upadacitinib' },
    { ...fame, episodioId: 'A-FAME-1' },
    { ...sistemico, episodioId: 'A-SIS-1' }
]);
// Ficha B: dos líneas del mismo principio en FAMEs (solo cuenta una) y los mismos innovadores.
const b1 = acto('AR', 'SYN-F-002', 'B-1', '', '2026-01-10', [
    { ...base, episodioId: 'B-BIO-1', farmaco: 'Humira', principio: 'Adalimumab' },
    { ...base, episodioId: 'B-BIO-2', farmaco: 'Rinvoq', principio: 'Upadacitinib' },
    { ...fame, episodioId: 'B-FAME-1', farmaco: 'Metotrexato' },
    { ...fame, episodioId: 'B-FAME-2', farmaco: 'Metotrexato copia', principio: 'METOTREXATO' },
    { ...sistemico, episodioId: 'B-SIS-1' }
]);
// Ficha C: episodio válido cerrado, sin vigentes.
const c1 = acto('AR', 'SYN-F-003', 'C-1', '', '2026-01-10', [
    { ...base, episodioId: 'C-BIO-1', farmaco: 'Enbrel', principio: 'Etanercept' }
]);
const c2 = acto('AR', 'SYN-F-003', 'C-2', 'C-1', '2026-11-01', [
    { ...base, decision: 'Discontinuar', episodioId: 'C-BIO-1', farmaco: 'Enbrel', principio: 'Etanercept', efectiva: '2026-11-01' }
]);
// Ficha D: inicio programado a futuro; no debe entrar en vigentes de hoy.
const d1 = acto('AR', 'SYN-F-004', 'D-1', '', '2026-12-01', [
    { ...base, episodioId: 'D-BIO-1', farmaco: 'Fármaco futuro', principio: 'Futuro', efectiva: '2027-02-01' }
]);
// Ficha E: Sjögren con FAME y local fuera de la composición sistémica.
const e1 = acto('SJOGREN', 'SYN-F-005', 'E-1', '', '2026-01-10', [
    { ...fame, episodioId: 'E-FAME-1', farmaco: 'Hidroxicloroquina', principio: 'Hidroxicloroquina' },
    { familia: 'LocalesSjogren', decision: 'Prescribir', episodioId: 'E-LOC-1',
        farmaco: 'Lágrimas artificiales', dosis: 'Una gota', efectiva: '2026-01-10', unidad: 'INDETERMINADA' }
]);
// Ficha F: contador 0 y ningún episodio conocido: no es un cero evaluable.
const f1 = acto('AR', 'SYN-F-006', 'F-1', '', '2026-12-01', []);
// Ficha G: fila inválida (contador incoherente).
const g1 = { ...a1, ID_Paciente: 'SYN-F-007', Acto_ID: 'G-1', Acto_Anterior_ID: '', Medicacion_Lineas: '2' };

for (const fila of [a1, b1, c1, c2, d1, e1, f1, g1]) {
    const cip = fila.ID_Paciente;
    if (!historias.has(cip)) historias.set(cip, []);
    historias.get(cip).push(fila);
}
globalThis.HubTools.data.getPatientHistory = cip => ({ allVisits: historias.get(cip) || [] });
const filas = [a1, b1, c2, d1, e1, f1, g1];

let llamadasLeer = 0;
const leerOriginal = globalThis.HubTools.medicacionVigente.leer;
const leerContado = (fila, fecha) => {
    llamadasLeer += 1;
    return leerOriginal(fila, fecha);
};
const agg = Medicacion.agregar(filas, { carga: 'libro-1', fecha: '2026-12-30', leer: leerContado });

ok(agg.total === 7, 'total de fichas 7');
ok(agg.evaluables === 5, 'evaluables: A, B, C (cerrada), D (programada), E');
ok(agg.sinInformacion === 2, 'sin información: F (sin historial) y G (inválida)');
ok(agg.coberturaTexto === 'A fecha de hoy (30/12/2026) · 5 de 7 fichas evaluables · 2 sin información', agg.coberturaTexto);
ok(agg.motivos.invalido === 1 && agg.motivos.sinHistorial === 1, JSON.stringify(agg.motivos));
ok(agg.kpiBiologicos.numerador === 2 && agg.kpiBiologicos.denominador === 5 && agg.kpiBiologicos.total === 7,
    JSON.stringify(agg.kpiBiologicos));
ok(Medicacion.formatearPorcentaje(agg.kpiBiologicos.porcentaje) === '40,0 %', 'KPI 2/5 = 40,0 %');
ok(agg.kpiBiologicos.etiqueta === 'Con biológicos / FAME dirigidos', 'etiqueta KPI');

ok(JSON.stringify(agg.innovadores.etiquetas) === JSON.stringify(['Adalimumab', 'Upadacitinib']),
    JSON.stringify(agg.innovadores.etiquetas));
ok(JSON.stringify(agg.innovadores.valores) === JSON.stringify([2, 2]), 'empate por etiqueta');
ok(agg.innovadores.max === 7 && agg.innovadores.denominador === 5, 'escala cohorte y denominador');

const fam = Object.fromEntries(agg.familias.filas.map(f => [f.clave, f]));
ok(fam.Sistemicos.valor === 2 && fam.FAMEs.valor === 3 && fam.Biologicos.valor === 4, JSON.stringify(fam));
ok(agg.familias.totalPares === 9 && agg.familias.localesFuera === 1, 'pares 9 y 1 local fuera');
ok(fam.Sistemicos.porcentaje.toFixed(1) === '22.2' && fam.FAMEs.porcentaje.toFixed(1) === '33.3'
    && fam.Biologicos.porcentaje.toFixed(1) === '44.4', 'porcentajes sobre pares');

const resA = agg.porFila.get(a1);
ok(resA.texto.includes('Humira') && resA.texto.includes('Rinvoq') && resA.texto.includes('Metotrexato')
    && resA.texto.includes('Prednisona'), resA.texto);
const resB = agg.porFila.get(b1);
ok(resB.texto.split('Metotrexato').length - 1 === 1 && !resB.texto.includes('copia'),
    'dedup principio y conserva primer nombre presentado: ' + resB.texto);
ok(agg.porFila.get(c2).texto === 'Sin prescripciones vigentes registradas', 'cerrado válido');
ok(agg.porFila.get(d1).texto === 'Sin prescripciones vigentes registradas', 'programado válido sin vigentes');
ok(agg.porFila.get(e1).texto.includes('Lágrimas artificiales'), 'local visible en tabla');
ok(agg.porFila.get(f1).texto === 'No consta', 'vacio sin historial es No consta');
ok(agg.porFila.get(g1).texto === 'No evaluable', 'fila inválida es No evaluable');
ok(!resA.texto.includes('Futuro') && !resB.texto.includes('Futuro'), 'no incluye programados');

// Memo por libro/carga, objeto e fecha: no vuelve a resolver al repetir la misma foto.
const llamadasAntes = llamadasLeer;
const segunda = Medicacion.agregar(filas, { carga: 'libro-1', fecha: '2026-12-30', leer: leerContado });
ok(llamadasLeer === llamadasAntes, 'memo no vuelve a llamar a leer()');
ok(segunda.porFila.get(a1) === agg.porFila.get(a1), 'mismo resultado memoizado');

// Cambio de fecha invalida el memo y actualiza la vigencia (el programado pasa a vigente).
Medicacion.agregar(filas, { carga: 'libro-1', fecha: '2027-03-01', leer: leerContado });
ok(llamadasLeer > llamadasAntes, 'cambio de fecha invalida el memo');
const futuro = Medicacion.agregar(filas, { carga: 'libro-1', fecha: '2027-03-01', leer: leerContado });
ok(futuro.porFila.get(d1).texto.includes('Fármaco futuro'), 'a fecha futura el programado es vigente');
const innovFuturo = Object.fromEntries(futuro.innovadores.etiquetas.map((e, i) => [e, futuro.innovadores.valores[i]]));
ok(innovFuturo.Futuro === 1 && innovFuturo.Adalimumab === 2, 'innovadores a fecha futura');

// Cambio de libro invalida el memo.
const otras = Medicacion.agregar(filas, { carga: 'libro-2', fecha: '2027-03-01', leer: leerContado });
ok(otras.porFila.get(d1) !== futuro.porFila.get(d1), 'cambio de libro invalida el memo');

// Sin R17 activo no hay evaluación de vigencia.
const sinR17 = Medicacion.agregar(filas, { carga: 'libro-1', fecha: '2026-12-30', activa: false });
ok(sinR17.evaluables === 0 && sinR17.motivos.sinR17 === 7 && sinR17.kpiBiologicos.porcentaje === null,
    'sin R17: todo no evaluable');
ok(sinR17.coberturaTexto.endsWith('0 de 7 fichas evaluables · 7 sin información'), sinR17.coberturaTexto);

// Cero evaluable válido: KPI 0,0 % distinto de Sin datos.
const soloCerrada = Medicacion.agregar([c2], { carga: 'libro-1', fecha: '2026-12-30' });
ok(soloCerrada.evaluables === 1 && soloCerrada.kpiBiologicos.numerador === 0
    && soloCerrada.kpiBiologicos.porcentaje === 0, 'cero evaluable válido');
ok(Medicacion.formatearPorcentaje(soloCerrada.kpiBiologicos.porcentaje) === '0,0 %', '0,0 %');
ok(soloCerrada.familias.totalPares === 0 && soloCerrada.familias.filas.every(f => f.porcentaje === null),
    'denominador cero no produce porcentaje ficticio');

Medicacion.limpiarCache();
console.log('REU-22F medicación vigente: PASS ' + pasos + ' comprobaciones');
