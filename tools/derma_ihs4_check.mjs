import assert from 'node:assert/strict';
import { calcularIHS4 } from '../modules/derma/ihs4.mjs';

for (const [nodulos, abscesos, noDrenantes, drenantes, esperado] of [
    [3, 0, 0, 0, 3], [3, 0, 2, 0, 3], [3, 0, 2, 1, 7],
    [0, 0, 8, 0, 0], [0, 0, 0, 1, 4], [0, 1, 2, 2, 10], [1, 1, 2, 2, 11]
]) {
    const datos = Object.freeze({ nodulos, abscesos, noDrenantes, drenantes });
    assert.equal(calcularIHS4(datos), esperado);
}
for (const campo of ['nodulos', 'abscesos', 'drenantes']) {
    for (const valor of [undefined, null, '', '0', false, -1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
        assert.equal(calcularIHS4({ nodulos: 1, abscesos: 1, drenantes: 1, [campo]: valor }), null);
    }
}
assert.equal(calcularIHS4(), null);
assert.equal(calcularIHS4(null), null);
assert.equal(calcularIHS4({ nodulos: 0, abscesos: 0, drenantes: 0 }), 0);
console.log('OK IHS4 Derma · recuentos válidos, límites, cero y ausencias');
