import assert from 'node:assert/strict';
import { analizarExploracion as evaluar, comparar, celda, zonas } from '../modules/derma/hs_actividad.mjs';
assert.equal(zonas.length, 18);
assert.equal(new Set(zonas).size, 18);
function zona(i, ...v) {
    return Object.fromEntries(v.map((x, j) => [celda(i, j), String(x)]));
}
const completo = { EX01: 'Completa', EX05: true };
const a = { ...completo, ...zona(0, 1, 1, 0, 1), ...zona(3, 0, 1, 5, 0) };
assert.equal(evaluar(a).total, 9);
assert.deepEqual(evaluar(a).totales, [1, 2, 5, 1]);
for (const i of [0, 1, 2, 3, 4, 10, 11, 15, 17]) {
    const test = { ...completo, ...zona(i, i, 0, 50, 0), otraZona: 'Otra de prueba' };
    assert.equal(evaluar(test).total, i);
    assert.equal(evaluar(test).grado, i < 4 ? 'Leve' : i <= 10 ? 'Moderada' : 'Grave');
}
for (const v of ['', -1, '1.2', '2e4', 'text', '99999999999999999'])
    assert.equal(evaluar({ ...a, zona_0_0: String(v) }).total, null);
for (const s of [
    completo,
    { ...a, EX01: 'Focal' },
    { ...a, EX01: 'No realizada' },
    { ...a, EX05: false },
    { ...a, zona_0_2: '2' },
    { ...a, ...zona(17, 0, 0, 0, 1) },
])
    assert.equal(evaluar(s).total, null);
assert.equal(evaluar({ ...a, zona_0_2: '9', distintas: true }).total, 9);
assert.equal(evaluar({ ...a, eco_nodulos: '18' }).total, 9);
const ref = { valor: 20, fecha: '2026-09-02' };
assert.equal(comparar(9, '2026-12-27', ref).respuesta, true);
assert.equal(comparar(10, '2026-12-27', ref).respuesta, false);
assert.equal(comparar(9, '2026-12-27', { ...ref, valor: 12 }).porcentaje, 25);
assert.equal(comparar(0, '2026-12-27', { ...ref, valor: 0 }).respuesta, null);
assert.equal(comparar(0, ref.fecha, ref), null);
assert.equal(comparar(null, '2026-12-27', ref), null);
console.log('HS · matriz, cobertura, umbrales y respuesta OK');
