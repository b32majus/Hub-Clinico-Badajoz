/**
 * buscadorFarmacos.js — pieza común del buscador de fármacos (#1114, decisión
 * de Sil 06-12): al escribir sale AL INSTANTE el catálogo publicado (ya
 * cargado) y, pasada una espera corta, se pide la AEMPS y sus filas se añaden
 * DEBAJO sin repetir las del catálogo; si la AEMPS no responde, la lista del
 * catálogo se mantiene y se avisa. Una respuesta vacía de la AEMPS no avisa.
 *
 * Solo lógica: sin DOM ni red. Cada pantalla conecta sus fuentes y pinta lo
 * que recibe; Reuma la usa desde #1114 y Farmacia la adoptará más adelante.
 *
 * `conectar(opciones)` devuelve `{ buscar(texto), cancelar() }`. Opciones:
 *   buscarCatalogo(texto) → filas del catálogo ya cargado (vacío si no está),
 *   catalogoListo() → boolean,
 *   cargarCatalogo() → promesa que nunca rechaza (empieza a leer el catálogo),
 *   buscarAemps(texto) → promesa `{ source, results }` que nunca rechaza
 *     (`source === 'aemps'` = respuesta válida, aunque vacía),
 *   clave(fila), nombre(fila) → para no repetir filas del catálogo,
 *   alResultado(filas, aviso) → callback de pintado ('' = sin aviso),
 *   avisoRespaldo, avisoSinNada (textos), maxCatalogo (10), max (15),
 *   esperaMs (250).
 *
 * Namespace: window.NexusBuscadorFarmacos
 */
(function () {
    'use strict';

    function numero(valor, porDefecto) {
        return typeof valor === 'number' && isFinite(valor) && valor >= 0 ? valor : porDefecto;
    }

    /**
     * Primero las filas del catálogo y después las de la AEMPS que no repiten
     * clave de identidad ni nombre. Usa la pieza pura de `HubTools.cimaSearch`
     * si está; sin ella concatena catálogo + AEMPS recortado a `max`.
     */
    function combinar(opciones, catalogo, resultados) {
        var cima = typeof window !== 'undefined' && window.HubTools ? window.HubTools.cimaSearch : null;
        if (cima && typeof cima.combinarCatalogoPrimero === 'function') {
            return cima.combinarCatalogoPrimero(catalogo, resultados, {
                clave: opciones.clave,
                nombre: opciones.nombre,
                maxCatalogo: opciones.maxCatalogo,
                max: opciones.max
            });
        }
        return catalogo.slice(0, opciones.maxCatalogo).concat(resultados).slice(0, opciones.max);
    }

    function conectar(opciones) {
        var config = opciones && typeof opciones === 'object' ? opciones : {};
        var maxCatalogo = numero(config.maxCatalogo, 10);
        var max = numero(config.max, 15);
        var esperaMs = numero(config.esperaMs, 250);
        var avisoRespaldo = typeof config.avisoRespaldo === 'string' ? config.avisoRespaldo : '';
        var avisoSinNada = typeof config.avisoSinNada === 'string' ? config.avisoSinNada : '';
        var secuencia = 0;
        var ronda = null;
        var temporizador = null;

        function emitir(filas, aviso) {
            if (typeof config.alResultado === 'function') config.alResultado(filas, aviso);
        }

        // Con la AEMPS, como mucho `maxCatalogo` filas del catálogo; sin ella
        // (respaldo), el catálogo llena la lista hasta `max`, como en Farmacia.
        function filasCatalogo(texto, limite) {
            if (typeof config.buscarCatalogo !== 'function') return [];
            var filas = config.buscarCatalogo(texto);
            return Array.isArray(filas) ? filas.slice(0, limite === undefined ? maxCatalogo : limite) : [];
        }

        function catalogoListo() {
            return typeof config.catalogoListo === 'function' && !!config.catalogoListo();
        }

        function cargarCatalogo() {
            if (typeof config.cargarCatalogo !== 'function') return Promise.resolve(null);
            return Promise.resolve().then(function () {
                return config.cargarCatalogo();
            }).catch(function () {
                return null;
            });
        }

        function buscarAemps(texto) {
            if (typeof config.buscarAemps !== 'function') return Promise.resolve({ source: 'none', results: [] });
            return Promise.resolve().then(function () {
                return config.buscarAemps(texto);
            }).catch(function () {
                return { source: 'none', results: [] };
            });
        }

        function viva(actual) {
            return !!actual && actual === ronda && actual.token === secuencia;
        }

        /**
         * La AEMPS no responde ('none'): si el catálogo ya está listo se pinta
         * su lista con aviso; si aún se está leyendo, se espera y entonces se
         * pinta con filas (aviso de respaldo) o, sin catálogo disponible, sin
         * filas y con el aviso de que no hay nada.
         */
        function pintarConRespaldo(actual, filas) {
            if (filas.length) { emitir(filas, avisoRespaldo); return; }
            if (catalogoListo()) { emitir([], avisoRespaldo); return; }
            var token = actual.token;
            cargarCatalogo().then(function () {
                if (token !== secuencia || actual !== ronda) return;
                var nuevas = filasCatalogo(actual.texto, max);
                if (nuevas.length) { emitir(nuevas, avisoRespaldo); return; }
                emitir([], catalogoListo() ? avisoRespaldo : avisoSinNada);
            });
        }

        function pintar(actual) {
            if (!viva(actual)) return;
            var filas = filasCatalogo(actual.texto);
            if (!actual.aemps) { emitir(filas, ''); return; }
            if (actual.aemps.source === 'aemps') {
                emitir(combinar(config, filas, Array.isArray(actual.aemps.results) ? actual.aemps.results : []), '');
                return;
            }
            pintarConRespaldo(actual, filasCatalogo(actual.texto, max));
        }

        /**
         * Ronda nueva: el catálogo se pinta al instante (sin esperar a la
         * AEMPS), se empieza a leer el catálogo si hace falta y, tras
         * `esperaMs`, se pide la AEMPS. Las respuestas de una ronda vieja no
         * pintan nunca.
         */
        function buscar(texto) {
            var consulta = String(texto === undefined || texto === null ? '' : texto).trim();
            if (temporizador !== null) {
                clearTimeout(temporizador);
                temporizador = null;
            }
            var actual = { token: ++secuencia, texto: consulta, aemps: null };
            ronda = actual;
            emitir(filasCatalogo(consulta), '');
            if (!catalogoListo()) {
                var token = actual.token;
                cargarCatalogo().then(function () {
                    if (token !== secuencia || actual !== ronda) return;
                    pintar(actual);
                });
            }
            temporizador = setTimeout(function () {
                temporizador = null;
                if (!viva(actual)) return;
                buscarAemps(consulta).then(function (resultado) {
                    if (!viva(actual)) return;
                    actual.aemps = resultado && typeof resultado === 'object'
                        ? resultado : { source: 'none', results: [] };
                    pintar(actual);
                });
            }, esperaMs);
        }

        function cancelar() {
            secuencia += 1;
            ronda = null;
            if (temporizador !== null) {
                clearTimeout(temporizador);
                temporizador = null;
            }
        }

        return { buscar: buscar, cancelar: cancelar };
    }

    window.NexusBuscadorFarmacos = { conectar: conectar };
})();
