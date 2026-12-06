/**
 * Frontera de exportación manual de Farmacia (issue #1043, tramo 1; ADR-005/006).
 *
 * Ownership: este módulo es el ÚNICO punto por el que las pantallas de Farmacia
 * (Validación, Primera visita, Seguimiento) obtienen la fila operativa WO8 y la
 * entregan al portapapeles. El writer (`scripts/farmacia_excel_row_export.js`)
 * sigue siendo el productor y no cambia; esta frontera:
 *   1. resuelve el builder de contexto del recorrido explícito soportado;
 *   2. invoca el writer con el contexto del recorrido, aplicando los ganchos
 *      explícitos de la pantalla (`prepareContext` antes de la fila,
 *      `adjustRow` sobre el objeto de fila) sin mutar `patient` ni `opts`;
 *   3. valida el shape ANTES de dejarlo cruzar: exactamente WO8_COLUMNS campos;
 *   4. falla cerrado con error tipado: nunca trunca, rellena ni infiere.
 *
 * Contrato de `buildRow(request)`:
 *   - request: { journey, patient, opts, servicio, prepareContext?, adjustRow? }
 *     · journey: 'validacion' | 'primera_visita' | 'seguimiento';
 *     · patient: paciente explícito de la pantalla (no se muta);
 *     · opts: opciones explícitas del builder de contexto (no se mutan);
 *     · servicio: servicio visible para resolver la hoja de destino.
 *   - resultado ok: { ok: true, fields, row, meta: { journey, sheetName, columnCount } }
 *     donde `row` es el TSV de una línea.
 *   - resultado no-ok: { ok: false, error: { code, message } } con codes:
 *     INVALID_REQUEST | UNSUPPORTED_JOURNEY | EXPORTER_UNAVAILABLE | BUILD_ERROR |
 *     ROW_LENGTH_INVALID.
 *
 * Contrato de `deliverManualCopy(result)`: solo copia un resultado ok; cualquier
 * otro resultado devuelve NOT_DELIVERABLE y no toca el portapapeles.
 *
 * Contrato de `pathologyCodes(label, technicalContext)`: devuelve siempre
 * { pathologyCode, pathologyCie10Code }. Un valor técnico explícito (propiedad
 * propia) manda campo a campo; si no, se leen de la tabla fija
 * `FarmaciaCodigosPatologia` con la patología visible. Sin tabla, sin patología
 * o fuera de la tabla -> null; nunca se infiere ni se inventa un código.
 *
 * Contrato de `patientName(patient, cip)`: devuelve el nombre real del paciente
 * (recortado) solo cuando es del mismo CIP que se exporta; si no consta o es
 * otro paciente -> null. Nunca usa `nombre`, que puede ser el relleno visible
 * «Paciente importado <CIP>»; ausente no se rellena ni se inventa (#1119).
 */
(function () {
    'use strict';

    var BOUNDARY_VERSION = 'farmacia-export-boundary-v1';
    var SUPPORTED_JOURNEYS = Object.freeze(['validacion', 'primera_visita', 'seguimiento']);
    var CONTEXT_BUILDERS = Object.freeze({
        validacion: 'buildContextFromValidacion',
        primera_visita: 'buildContextFromPrimeraVisita',
        seguimiento: 'buildContextFromSeguimiento'
    });

    /* El exportador se resuelve en cada llamada, nunca al cargar: la frontera
       no depende de window.HubTools. */
    function getExporter() {
        return typeof window !== 'undefined' && window.FarmaciaExcelRowExport ? window.FarmaciaExcelRowExport : null;
    }

    function boundaryError(code, message) {
        return Object.freeze({ ok: false, error: Object.freeze({ code: code, message: message }) });
    }

    function columns() {
        var exporter = getExporter();
        if (!exporter || !Array.isArray(exporter.WO8_COLUMNS)) return [];
        return exporter.WO8_COLUMNS.slice();
    }

    function buildRow(request) {
        if (!request || typeof request !== 'object' || Array.isArray(request)) {
            return boundaryError('INVALID_REQUEST', 'Frontera export Farmacia: se requiere request { journey, patient, opts, servicio }.');
        }
        var patient = request.patient;
        if (!patient || typeof patient !== 'object' || Array.isArray(patient)) {
            return boundaryError('INVALID_REQUEST', 'Frontera export Farmacia: el paciente explícito de la pantalla es obligatorio.');
        }
        var journey = request.journey;
        if (SUPPORTED_JOURNEYS.indexOf(journey) === -1) {
            return boundaryError('UNSUPPORTED_JOURNEY', 'Frontera export Farmacia: recorrido no soportado: ' + String(request.journey) + '.');
        }
        var exporter = getExporter();
        var builderName = CONTEXT_BUILDERS[journey];
        if (!exporter
            || typeof exporter.buildExcelRowObject !== 'function'
            || typeof exporter.buildExcelRowArray !== 'function'
            || typeof exporter[builderName] !== 'function'
            || !Array.isArray(exporter.WO8_COLUMNS)) {
            return boundaryError('EXPORTER_UNAVAILABLE', 'Frontera export Farmacia: FarmaciaExcelRowExport no está disponible para ' + journey + '.');
        }

        var fields;
        var sheetName;
        try {
            var context = exporter[builderName](patient, request.opts || {});
            if (typeof request.prepareContext === 'function') request.prepareContext(context);
            var rowObject = exporter.buildExcelRowObject(context);
            if (typeof request.adjustRow === 'function') request.adjustRow(rowObject);
            fields = exporter.buildExcelRowArray(rowObject);
            sheetName = typeof exporter.getServiceSheetName === 'function'
                ? (exporter.getServiceSheetName(request.servicio) || '')
                : '';
        } catch (error) {
            return boundaryError('BUILD_ERROR', 'Frontera export Farmacia: el writer falló para ' + journey + ': ' + (error && error.message ? error.message : String(error)));
        }

        var expectedColumns = exporter.WO8_COLUMNS.length;
        if (!Array.isArray(fields) || fields.length !== expectedColumns) {
            var produced = Array.isArray(fields) ? fields.length : 'no-array';
            return boundaryError('ROW_LENGTH_INVALID', 'Frontera export Farmacia: shape incompatible para ' + journey + ': se esperaban ' + expectedColumns + ' campos y se generaron ' + produced + '. No se trunca, rellena ni infiere.');
        }

        var frozenFields = Object.freeze(fields);
        return Object.freeze({
            ok: true,
            fields: frozenFields,
            row: frozenFields.join('\t'),
            meta: Object.freeze({
                journey: journey,
                sheetName: sheetName,
                columnCount: expectedColumns
            })
        });
    }

    /* #1033: código de programa SES (`pathologyCode`) y CIE-10
       (`pathologyCie10Code`) de la patología visible. La tabla se resuelve en
       cada llamada; un valor técnico explícito manda campo a campo. */
    function pathologyCodes(label, technicalContext) {
        var technical = technicalContext !== null && typeof technicalContext === 'object' && !Array.isArray(technicalContext)
            ? technicalContext
            : null;
        var table = typeof window !== 'undefined' && window.FarmaciaCodigosPatologia ? window.FarmaciaCodigosPatologia : null;
        var row = null;
        if (table && typeof table.buscar === 'function' && typeof label === 'string' && label.trim()) {
            row = table.buscar(label);
        }
        var codes = {
            pathologyCode: row && row.ses ? row.ses : null,
            pathologyCie10Code: row && row.cie10 ? row.cie10 : null
        };
        if (technical && Object.prototype.hasOwnProperty.call(technical, 'pathologyCode')) codes.pathologyCode = technical.pathologyCode;
        if (technical && Object.prototype.hasOwnProperty.call(technical, 'pathologyCie10Code')) codes.pathologyCie10Code = technical.pathologyCie10Code;
        return codes;
    }

    /* #1119: nombre real del paciente para el export. Solo se guarda un nombre
       que llegó de verdad (`nombreReal`) y del mismo CIP que se exporta; el
       relleno visible (`nombre`) nunca cruza la frontera ni se infiere. */
    function patientName(patient, cip) {
        if (!patient || typeof patient !== 'object' || Array.isArray(patient)) return null;
        if (typeof cip !== 'string' || !cip.trim()) return null;
        if (String(patient.cip).trim().toUpperCase() !== cip.trim().toUpperCase()) return null;
        var real = typeof patient.nombreReal === 'string' ? patient.nombreReal.trim() : '';
        return real ? real : null;
    }

    function deliverManualCopy(result) {
        if (!result || result.ok !== true) {
            return boundaryError('NOT_DELIVERABLE', 'Frontera export Farmacia: solo se entrega una fila construida con éxito.');
        }
        var exporter = getExporter();
        if (!exporter || typeof exporter.copyTSVRowToClipboard !== 'function') {
            return boundaryError('EXPORTER_UNAVAILABLE', 'Frontera export Farmacia: FarmaciaExcelRowExport no puede entregar la fila.');
        }
        var sheetName = result.meta && result.meta.sheetName ? result.meta.sheetName : 'hoja correspondiente';
        return exporter.copyTSVRowToClipboard(result.fields, { sheetName: sheetName });
    }

    window.FarmaciaExportBoundary = Object.freeze({
        BOUNDARY_VERSION: BOUNDARY_VERSION,
        SUPPORTED_JOURNEYS: SUPPORTED_JOURNEYS,
        columns: columns,
        buildRow: buildRow,
        pathologyCodes: pathologyCodes,
        patientName: patientName,
        deliverManualCopy: deliverManualCopy
    });
})();
