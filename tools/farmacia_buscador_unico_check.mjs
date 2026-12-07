#!/usr/bin/env node
// #1058 tramo 2: Farmacia usa la pieza común modules/buscadorFarmacos.js
// (window.NexusBuscadorFarmacos.conectar) y ya no lleva su propia copia de la
// lógica «catálogo al instante + AEMPS debajo». Check estático, sin navegador.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (f) => readFileSync(path.join(ROOT, f), 'utf8');
let fallos = 0;
function caso(nombre, fn) {
    try { fn(); console.log('PASS ' + nombre); } catch (e) { fallos++; console.log('FAIL ' + nombre + ': ' + e.message); }
}

const PAGINAS = ['farmacia_primera_visita.html', 'farmacia_seguimiento.html', 'farmacia_validacion.html'];
for (const pagina of PAGINAS) {
    caso(pagina + ' carga buscadorFarmacos.js con defer y antes del widget', () => {
        const html = leer(pagina);
        const a = html.search(/<script[^>]*src="modules\/buscadorFarmacos\.js\?v=[^"]+"[^>]*\bdefer\b/);
        const b = html.indexOf('scripts/farmacia_drug_autocomplete.js');
        assert.ok(a >= 0, 'falta <script defer src="modules/buscadorFarmacos.js?v=...">');
        assert.ok(a < b, 'buscadorFarmacos.js debe ir antes de farmacia_drug_autocomplete.js');
        assert.equal((html.match(/modules\/buscadorFarmacos\.js/g) || []).length, 1, 'una sola carga');
    });
}

const widget = leer('scripts/farmacia_drug_autocomplete.js');
caso('el widget conecta la pieza común', () => {
    assert.ok(/NexusBuscadorFarmacos\.conectar\s*\(/.test(widget), 'no llama a NexusBuscadorFarmacos.conectar');
    assert.ok(/buscarAemps/.test(widget) && /searchPresentations/.test(widget), 'debe pasar buscarAemps con searchPresentations');
});
caso('el widget ya no duplica la lógica de combinar y rondas', () => {
    for (const viejo of ['combinarCatalogoPrimero', 'searchCommon', 'whenFullCatalogLoads', 'combinarFarmacia', 'repaintRound', 'rondaActual', 'CIMA_DEBOUNCE_MS']) {
        assert.ok(!widget.includes(viejo), 'sigue la copia: ' + viejo);
    }
});
caso('se conserva lo propio de Farmacia', () => {
    for (const nombre of ['replacementDecision', 'hasWrittenData', 'confirmReplacement', 'MESSAGES', 'AEMPS_FALLBACK_NOTICE']) {
        assert.ok(widget.includes(nombre), 'falta ' + nombre);
    }
    assert.ok(!/innerHTML/.test(widget), 'sin innerHTML');
});
caso('el widget queda más corto (< 480 líneas)', () => {
    assert.ok(widget.split('\n').length < 480, 'tiene ' + widget.split('\n').length + ' líneas');
});

console.log(fallos ? 'RESULT: ' + fallos + ' fallos' : 'RESULT: OK');
process.exit(fallos ? 1 : 0);
