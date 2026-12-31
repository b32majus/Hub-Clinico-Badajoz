/* catalogoFarmacos.js — único lector de las filas del catálogo de fármacos
 * publicado (#1058, decisión de Sil 05-12-2026).
 *
 * Reuma (`HubTools.catalog`) y Farmacia (`FarmaciaCatalog`) ya no leen el
 * catálogo cada uno por su cuenta: piden aquí las filas y conservan cada uno
 * su normalización, su búsqueda, su API pública y sus eventos.
 *
 * Orden de lectura: primero el JSON ligero (mismas filas, solo las columnas
 * que usa Farmacia); solo si el JSON no se puede leer, el Excel completo de
 * siempre, que necesita SheetJS. Una única promesa por página: si falla, la
 * promesa rechazada se conserva y no se reintenta.
 *
 * Este fichero no decide nada clínico: solo entrega las filas publicadas.
 * Namespace: window.NexusCatalogoFarmacos
 */
(function () {
    'use strict';

    var RUTA_JSON = 'data/catalogos/farmacia/hub_catalogo_farmacologico_cima.json';
    var RUTA_EXCEL = 'data/catalogos/farmacia/hub_catalogo_farmacologico_cima.xlsx';
    var HOJA_CIMA = 'CATALOGO_CIMA';
    var HOJA_LOCAL = 'CATALOGO_LOCAL_ESPECIAL';

    var estadoActual = 'nada'; // 'nada' | 'cargando' | 'listo' | 'fallo'
    var fuente = null; // null | 'json' | 'excel'
    var cargaPromise = null;

    // La librería de Excel se busca al usarla, nunca al cargar este script.
    function libreria() {
        if (typeof XLSX === 'undefined' || !XLSX.utils || typeof XLSX.utils.sheet_to_json !== 'function') {
            throw new Error('SheetJS (XLSX) no está disponible. Cargue vendor/sheetjs/xlsx.full.min.js antes.');
        }
        return XLSX;
    }

    // Workbook de SheetJS → filas de las dos hojas, tal cual vienen.
    function filasDesdeLibro(workbook) {
        var xlsx = libreria();
        var cimaSheet = workbook && workbook.Sheets ? workbook.Sheets[HOJA_CIMA] : null;
        var localSheet = workbook && workbook.Sheets ? workbook.Sheets[HOJA_LOCAL] : null;
        if (!cimaSheet || !localSheet) {
            throw new Error('El Excel no contiene las hojas esperadas: ' + HOJA_CIMA + ' y ' + HOJA_LOCAL + '.');
        }
        return {
            cima: xlsx.utils.sheet_to_json(cimaSheet, { defval: '' }),
            local: xlsx.utils.sheet_to_json(localSheet, { defval: '' })
        };
    }

    function filasDesdeExcel(arrayBuffer) {
        return filasDesdeLibro(libreria().read(new Uint8Array(arrayBuffer), { type: 'array' }));
    }

    function asegurarSheetJS() {
        if (typeof XLSX !== 'undefined') return Promise.resolve();
        if (typeof window !== 'undefined' && window.NexusExcel && typeof window.NexusExcel.cargar === 'function') {
            return window.NexusExcel.cargar().then(function () { return undefined; });
        }
        if (typeof document === 'undefined') return Promise.reject(new Error('SheetJS no disponible.'));
        return new Promise(function (resolve, reject) {
            var script = document.createElement('script');
            script.src = 'vendor/sheetjs/xlsx.full.min.js?v=0.20.3';
            script.onload = function () { resolve(); };
            script.onerror = function () { reject(new Error('No se pudo cargar SheetJS.')); };
            document.head.appendChild(script);
        });
    }

    function leerJson() {
        if (typeof fetch !== 'function') return Promise.reject(new Error('fetch no disponible.'));
        return fetch(RUTA_JSON)
            .then(function (response) {
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return response.json();
            })
            .then(function (json) {
                if (!json || !Array.isArray(json[HOJA_CIMA]) || !Array.isArray(json[HOJA_LOCAL])) {
                    throw new Error('El JSON del catálogo no tiene las dos hojas esperadas.');
                }
                return { cima: json[HOJA_CIMA], local: json[HOJA_LOCAL], fuente: 'json' };
            });
    }

    function leerExcel() {
        if (typeof fetch !== 'function') return Promise.reject(new Error('fetch no disponible.'));
        return asegurarSheetJS()
            .then(function () { return fetch(RUTA_EXCEL); })
            .then(function (response) {
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return response.arrayBuffer();
            })
            .then(function (arrayBuffer) {
                var filas = filasDesdeExcel(arrayBuffer);
                return { cima: filas.cima, local: filas.local, fuente: 'excel' };
            });
    }

    function cargarFilas() {
        if (cargaPromise) return cargaPromise;
        estadoActual = 'cargando';
        cargaPromise = leerJson().catch(leerExcel).then(function (filas) {
            estadoActual = 'listo';
            fuente = filas.fuente;
            return filas;
        }, function (error) {
            estadoActual = 'fallo';
            fuente = null;
            throw error;
        });
        return cargaPromise;
    }

    function estado() {
        return { estado: estadoActual, fuente: fuente };
    }

    var api = {
        RUTA_JSON: RUTA_JSON,
        RUTA_EXCEL: RUTA_EXCEL,
        filasDesdeLibro: filasDesdeLibro,
        filasDesdeExcel: filasDesdeExcel,
        cargarFilas: cargarFilas,
        estado: estado
    };

    if (typeof window !== 'undefined') window.NexusCatalogoFarmacos = api;
})();
