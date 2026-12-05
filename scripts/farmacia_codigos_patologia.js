/* scripts/farmacia_codigos_patologia.js
 * Issue #1079 — código de programa SES y CIE-10 de la patología (Farmacia).
 * Tabla única diagnóstico → programa SES / CIE-10 fijo, compartida por Validación,
 * Primera visita, Seguimiento y el exportador Excel.
 *
 * Fuente SES: Programas_CHUB_2025_def.xls (26-11-2025).
 * CIE-10-ES 6.ª ed. (eCIE-Maps).
 * Pendientes de confirmar con la unidad de codificación: M46.80, L40.0, M81.0, L30.9.
 * Sjögren, osteoporosis y eczema de manos no tienen programa SES asignado
 * (lo asignará el grupo).
 *
 * Solo se codifica lo que está en la tabla: una patología ausente (EspAax,
 * «Otra», urticaria…) no lleva código y nunca se infiere.
 * Reuma: la clave `espa` (EspA axial, un solo valor) usa M45.9 y está PENDIENTE
 * de confirmar por la unidad de codificación (no distingue radiográfica/no
 * radiográfica).
 */
(function () {
    "use strict";

    var SIN_SES = "";

    var TABLA = [
        {
            ses: 'SES_AR',
            cie10: 'M06.9',
            cie10Texto: 'Artritis reumatoide no especificada',
            etiquetas: ['AR', 'Artritis Reumatoide (AR)', 'artritis reumatoide']
        },
        {
            ses: 'SES_ARPS',
            cie10: 'L40.50',
            cie10Texto: 'Artropatía psoriásica, no especificada',
            etiquetas: ['APs', 'Artritis Psoriásica (APs)']
        },
        {
            ses: 'SES_ESAN',
            cie10: 'M45.9',
            cie10Texto: 'Espondilitis anquilosante de localizaciones no especificadas de la columna vertebral',
            pendiente: true,
            etiquetas: ['EspA radiográfica', 'espa']
        },
        {
            ses: 'SES_EANR',
            cie10: 'M46.80',
            cie10Texto: 'Otras espondilopatías inflamatorias especificadas, localización no especificada',
            pendiente: true,
            etiquetas: ['EspA no radiográfica']
        },
        {
            ses: 'SES_LES',
            cie10: 'M32.9',
            cie10Texto: 'Lupus eritematoso sistémico no especificado',
            etiquetas: ['LES']
        },
        {
            ses: SIN_SES,
            cie10: 'M35.00',
            cie10Texto: 'Síndrome seco no especificado',
            etiquetas: ['Síndrome de Sjögren', 'sjogren']
        },
        {
            ses: SIN_SES,
            cie10: 'M81.0',
            cie10Texto: 'Osteoporosis relacionada con la edad, sin fractura patológica actual',
            pendiente: true,
            etiquetas: ['Osteoporosis']
        },
        {
            ses: 'SES_CROH',
            cie10: 'K50.90',
            cie10Texto: 'Enfermedad de Crohn, no especificada, sin complicaciones',
            etiquetas: ['Crohn', 'Enfermedad de Crohn']
        },
        {
            ses: 'SES_CU',
            cie10: 'K51.90',
            cie10Texto: 'Colitis ulcerosa, no especificada, sin complicaciones',
            etiquetas: ['Colitis ulcerosa']
        },
        {
            ses: 'SES_HS',
            cie10: 'L73.2',
            cie10Texto: 'Hidradenitis supurativa',
            etiquetas: ['Hidradenitis supurativa']
        },
        {
            ses: 'SES_PSOR',
            cie10: 'L40.0',
            cie10Texto: 'Psoriasis vulgar',
            pendiente: true,
            etiquetas: ['Psoriasis']
        },
        {
            ses: 'SES_DA',
            cie10: 'L20.9',
            cie10Texto: 'Dermatitis atópica, no especificada',
            etiquetas: ['Dermatitis atópica']
        },
        {
            ses: 'SES_VITI',
            cie10: 'L80',
            cie10Texto: 'Vitíligo',
            etiquetas: ['Vitíligo']
        },
        {
            ses: 'SES_AA',
            cie10: 'L63.9',
            cie10Texto: 'Alopecia areata, no especificada',
            etiquetas: ['Alopecia areata']
        },
        {
            ses: SIN_SES,
            cie10: 'L30.9',
            cie10Texto: 'Dermatitis, no especificada',
            pendiente: true,
            etiquetas: ['Eczema crónico de manos']
        }
    ];

    // Minúsculas, sin tildes, sin espacios sobrantes: misma patología escrita
    // como la escribe la e-Orden o el selector.
    function normalizar(texto) {
        if (texto === null || texto === undefined) return "";
        return String(texto)
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    var INDICE = {};
    TABLA.forEach(function (fila) {
        fila.etiquetas.forEach(function (etiqueta) {
            INDICE[normalizar(etiqueta)] = fila;
        });
    });

    /* Devuelve { ses, cie10, cie10Texto } o null. ses = '' si no hay programa SES. */
    function buscar(texto) {
        var clave = normalizar(texto);
        if (!clave) return null;
        var fila = INDICE[clave];
        if (!fila) return null;
        return { ses: fila.ses, cie10: fila.cie10, cie10Texto: fila.cie10Texto };
    }

    /* Texto de pantalla e informe; '' cuando la patología no está en la tabla. */
    function textoCodigos(texto) {
        var codigos = buscar(texto);
        if (!codigos) return "";
        return 'Programa SES: ' + (codigos.ses || 'sin código') + ' · CIE-10: ' +
            codigos.cie10 + ' (' + codigos.cie10Texto + ')';
    }

    /* #1100: campos de solo lectura junto a la patología.
       { cie10, ses, ayuda }; sin patología, todo vacío. Fuera de la tabla,
       «no consta» en ambos: ausente no es «no». */
    function camposCodigos(texto) {
        var clave = normalizar(texto);
        if (!clave) return { cie10: '', ses: '', ayuda: '' };
        var fila = INDICE[clave];
        if (!fila) return { cie10: 'no consta', ses: 'no consta', ayuda: '' };
        var ayuda = fila.cie10Texto + (fila.pendiente
            ? '. Código pendiente de confirmar por la unidad de codificación.'
            : '. Se asigna con la patología.');
        return { cie10: fila.cie10, ses: fila.ses || 'no consta', ayuda: ayuda };
    }

    window.FarmaciaCodigosPatologia = {
        TABLA: TABLA,
        buscar: buscar,
        textoCodigos: textoCodigos,
        camposCodigos: camposCodigos
    };
})();
