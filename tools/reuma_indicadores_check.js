// REU-09.6. Pruebas de presentación con las calculadoras publicadas, sin DOM simulado.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const contexto = vm.createContext({ console: { log() {} } });
contexto.window = contexto;
for (const fichero of ['hubTools.js', 'scoreCalculators.js', 'reumaIndicadores.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../modules', fichero), 'utf8'), contexto, { filename: fichero });
}
const { scores, indicadores } = contexto.HubTools;
function verificar(tipo, valor, color, etiqueta, original) {
    const cat = scores.categorizeScore(valor, tipo);
    assert.equal(indicadores.tono(tipo, cat, original), color, tipo + ' ' + valor);
    if (etiqueta !== undefined) assert.equal(cat.label, etiqueta);
}
verificar('asdas', 2.10, 'fucsia', 'Actividad Alta');
verificar('asdas', 3.51, 'fucsia', 'Actividad Muy Alta');
verificar('asdas', 1.3, 'verde', 'Baja Actividad');
verificar('das28', 3.2, 'naranja', 'Actividad Moderada');
verificar('basfi', 0, 'verde', 'Buena funcionalidad');
verificar('basfi', 5, 'naranja', 'Funcionalidad moderada');
verificar('basfi', 8, 'fucsia', 'Funcionalidad limitada');
verificar('basdai', 8, 'neutro', '');
verificar('haq', 2, 'neutro', '');
verificar('essdai', 5, 'naranja');
verificar('sledai2k', 0, 'verde');
verificar('dapsa', 29, 'fucsia');
for (const tipo of ['asdas','das28','basfi','cdai','sdai','rapid3','dapsa','essdai','sledai2k']) {
    verificar(tipo, null, 'neutro');
}
const ar = { nad28: 5, nat28: 2, evaPaciente: 2, evaMedico: 2 };
const cdai = scores.calcularCDAI(ar);
verificar('cdai', Number(cdai.total), 'naranja', undefined, cdai.categoria);
const sdai = scores.calcularSDAI({ ...ar, pcr: 0.4, pcrUnit: 'mg/L' });
verificar('sdai', Number(sdai.total), 'naranja', undefined, sdai.categoria);
const rapid = scores.calcularRAPID3({ fnRaw: 0, evaDolor: 0, evaGlobal: 0 });
verificar('rapid3', Number(rapid.total), 'verde', undefined, rapid.categoria);
const espa = { asdasDolorEspalda: 6, asdasDuracionRigidez: 5, asdasEvaGlobal: 4, basdaiP3: 4,
    asdasPCR: 4, asdasPCRUnit: 'mg/L', asdasVSG: 15 };
for (const tipo of ['asdasCRP', 'asdasESR']) {
    verificar('asdas', Number(scores.calcularASDAS(espa)[tipo]), 'fucsia', 'Actividad Alta');
    assert.equal(scores.calcularASDAS({ ...espa, basdaiP3: '' })[tipo], '');
}
console.log('REU-09.6 · Categorías y resultados sintéticos verificados.');
