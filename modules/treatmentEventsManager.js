// Los colores de los gráficos salen de los tokens (--nx-*): el canvas de Chart.js
// no lee var(), así que se resuelven al usarlos (H-15).
function nxColor(nombre) {
    if (typeof getComputedStyle !== 'function' || typeof document === 'undefined' || !document.documentElement) return '';
    return getComputedStyle(document.documentElement).getPropertyValue('--nx-color-' + nombre).trim();
}

/**
 * treatmentEventsManager.js — Eventos terapéuticos en dashboard
 *
 * Módulo de derivación de eventos terapéuticos desde el historial de visitas.
 * Principio rector: derivar eventos desde datos existentes, sin modelo paralelo.
 *
 * Namespace: HubTools.events
 * Versión: 20261010
 */

(function () {
    'use strict';

    // ── Constantes ────────────────────────────────────────────────────

    /**
     * Tipos de eventos terapéuticos detectables.
     * @enum {string}
     */
    var EVENT_TYPES = {
        TREATMENT_START: 'treatment_start',
        TREATMENT_CHANGE: 'treatment_change',
        TREATMENT_SUSPEND: 'treatment_suspend',
        BIOLOGIC_START: 'biologic_start',
        BIOLOGIC_CHANGE: 'biologic_change',
        ADVERSE_EVENT: 'adverse_event',
        FLARE: 'flare',
        REMISSION: 'remission',
        PREBIOLOGIC_APTO: 'prebiologic_apto',
        FH_REQUEST: 'fh_request'
    };

    /**
     * Colores para anotaciones en gráficos.
     * Verde = inicio/remisión, Ámbar = cambio/apto, Rojo = suspensión/flare/adverse, Gris = prebiológico/fh.
     */
    var EVENT_COLORS = {
        treatment_start: 'rgba(40,167,69,0.85)',
        treatment_change: 'rgba(255,193,7,0.85)',
        treatment_suspend: 'rgba(220,53,69,0.85)',
        biologic_start: 'rgba(40,167,69,0.85)',
        biologic_change: 'rgba(255,193,7,0.85)',
        adverse_event: 'rgba(220,53,69,0.85)',
        flare: 'rgba(220,53,69,0.85)',
        remission: 'rgba(40,167,69,0.85)',
        prebiologic_apto: 'rgba(255,193,7,0.85)',
        fh_request: 'rgba(108,117,125,0.85)'
    };

    // ── Helpers privados ──────────────────────────────────────────────

    /**
     * Normaliza texto de tratamiento para comparación robusta.
     * @param {string|null|undefined} text
     * @returns {string} Texto normalizado (trim, lowercase, espacios dobles colapsados)
     */
    function normalizeTreatmentText(text) {
        if (text === null || text === undefined) return '';
        if (typeof text !== 'string') return '';
        return text.trim().toLowerCase().replace(/\s{2,}/g, ' ');
    }

    /**
     * Determina si el texto de tratamiento (ya normalizado por
     * getTreatmentCurrent) declara explícitamente que NO hay tratamiento.
     * «no» = sin tratamiento explícito; vacío = no consta (la suspensión
     * solo se declara de forma explícita, nunca se inventa).
     * @param {string} tx - Texto de tratamiento normalizado.
     * @returns {boolean}
     */
    function isExplicitNoTreatment(tx) {
        return tx === 'no';
    }

    /**
     * Determina si la fila de visita declara explícitamente que es un Seguimiento.
     *
     * Conjunto de tokens aceptados (decisión cerrada T22-03): exactamente
     * 'seguimiento' tras trim y lowercase — es decir, 'Seguimiento',
     * 'seguimiento' y ' SEGUIMIENTO ' son el mismo valor explícito
     * (precedente del repo: scripts/generate_demo_db.py usa .strip().toLowerCase()).
     * Cualquier otro valor, o la ausencia de la clave, NUNCA suprime nada
     * (fail-safe: la supresión solo se activa con el token explícito).
     *
     * Fuente del discriminador: la propia fila de visita. Las filas cargadas
     * del workbook llevan `Tipo_Visita` (valor canónico del writer: 'Seguimiento');
     * `normalizeRecord` preserva la clave cruda y además expone `tipoVisita`.
     *
     * @param {Object|null|undefined} visit
     * @returns {boolean}
     */
    function isExplicitFollowUpVisit(visit) {
        if (!visit) return false;
        var raw = visit.Tipo_Visita !== undefined ? visit.Tipo_Visita : visit.tipoVisita;
        if (raw === null || raw === undefined) return false;
        return String(raw).trim().toLowerCase() === 'seguimiento';
    }

    function parseStrictNumber(value) {
        if (value === undefined || value === null || value === '') return null;
        var raw = typeof value === 'string' ? value.trim().replace(',', '.') : value;
        var parsed = Number(raw);
        return Number.isFinite(parsed) ? parsed : null;
    }

    /**
     * Delega en el lector común de la página (parseVisitDate de dataManager.js): acepta DD/MM/YYYY, YYYY-MM-DD, serie de Excel y Date.
     * @param {string|number|Date} dateStr
     * @returns {Date|null} Objeto Date válido o null si la fecha es ilegible (o si no existe el lector común).
     */
    function parseDate(dateStr) {
        if (typeof parseVisitDate !== 'function') return null;
        var d = parseVisitDate(dateStr);
        return (d && !isNaN(d.getTime())) ? d : null;
    }

    /**
     * Genera un ID simple para eventos.
     * @param {string} type - Tipo de evento
     * @param {string} date - Fecha ISO
     * @param {number} index - Índice para desambiguar
     * @returns {string} ID del evento
     */
    function generateEventId(type, date, index) {
        return type + '_' + (date || 'nodate') + '_' + index;
    }

    /**
     * Convierte una fecha a string ISO (YYYY-MM-DD).
     * @param {string|Date} value
     * @returns {string} Fecha ISO o string vacío
     */
    function toISODate(value) {
        if (!value) return '';
        var d = parseDate(value); // también un Date: si es inválido, ilegible
        if (!d) return '';
        var yyyy = d.getFullYear();
        var mm = String(d.getMonth() + 1).padStart(2, '0');
        var dd = String(d.getDate()).padStart(2, '0');
        return yyyy + '-' + mm + '-' + dd;
    }

    /**
     * Obtiene la fecha de una visita de forma robusta.
     * @param {Object} visit
     * @returns {string} Fecha ISO
     */
    function getVisitDate(visit) {
        return toISODate(getVisitDateRaw(visit));
    }

    /**
     * Valor de fecha de la visita tal como viene (mismo orden de columnas que dataManager.js).
     * @param {Object} visit
     * @returns {*} Valor crudo o ''
     */
    function getVisitDateRaw(visit) {
        return visit.Fecha_Visita || visit.fechaVisita || visit.Fecha || visit.fecha || '';
    }

    /**
     * Extrae el tratamiento actual de una visita (normalizado).
     * @param {Object} visit
     * @returns {string}
     */
    function getTreatmentCurrent(visit) {
        if (!visit) return '';
        var raw = visit.Tratamiento_Actual !== undefined ? visit.Tratamiento_Actual :
                  visit.tratamientoActual !== undefined ? visit.tratamientoActual : '';
        return normalizeTreatmentText(raw);
    }

    /**
     * Obtiene la decisión terapéutica de una visita (normalizada).
     * @param {Object} visit
     * @returns {string} 'continuar'|'cambiar'|'suspender'|'iniciar'|''
     */
    function getDecisionTerapeutica(visit) {
        if (!visit) return '';
        return normalizeTreatmentText(visit.Decision_Terapeutica || '');
    }

    /**
     * Extrae array de nombres de biológicos de una visita.
     * Prioriza planBiologicoEntries, fallback a biologicoSelect.
     * @param {Object} visit
     * @returns {string[]} Array de nombres de fármacos biológicos
     */
    function getBiologics(visit) {
        if (!visit) return [];
        var list = [];

        var entrySources = [
            visit.planBiologicoEntries,
            visit.planBiologicosEntries,
            visit.cambioBiologicoEntries,
            visit.cambioBiologicosEntries
        ];
        for (var s = 0; s < entrySources.length; s++) {
            var src = entrySources[s];
            if (src && Array.isArray(src)) {
                for (var i = 0; i < src.length; i++) {
                    var entry = src[i];
                    if (entry && entry.farmaco) {
                        list.push(normalizeTreatmentText(entry.farmaco));
                    }
                }
            }
            if (list.length > 0) break;
        }

        if (list.length === 0) {
            var sel = visit.biologicoSelect || visit.Biologico;
            if (sel) {
                if (Array.isArray(sel)) {
                    for (var j = 0; j < sel.length; j++) {
                        if (sel[j]) list.push(normalizeTreatmentText(String(sel[j])));
                    }
                } else if (typeof sel === 'string' && sel.trim() !== '') {
                    list.push(normalizeTreatmentText(sel));
                }
            }
        }

        return list;
    }

    /**
     * Comprueba si hay efectos adversos en la visita.
     * @param {Object} visit
     * @returns {boolean}
     */
    function hasAdverseEffects(visit) {
        if (!visit) return false;

        // Fuente 1: tratamientoData.cambio.efectosAdversos
        if (visit.tratamientoData && visit.tratamientoData.cambio && visit.tratamientoData.cambio.efectosAdversos === true) {
            return true;
        }

        // Fuente 2: Cambio_Efectos_Adversos
        var cae = visit.Cambio_Efectos_Adversos;
        if (cae === 'Sí' || cae === 'SI' || cae === 'si' || cae === true || cae === 'true' || cae === 1 || cae === '1') {
            return true;
        }

        return false;
    }

    /**
     * Obtiene descripción de los efectos adversos.
     * @param {Object} visit
     * @returns {string}
     */
    function getAdverseDescription(visit) {
        if (!visit) return '';
        if (visit.tratamientoData && visit.tratamientoData.cambio && visit.tratamientoData.cambio.descripcionEfectos) {
            return String(visit.tratamientoData.cambio.descripcionEfectos);
        }
        if (visit.Cambio_Descripcion_Efectos) {
            return String(visit.Cambio_Descripcion_Efectos);
        }
        return '';
    }

    /**
     * Determina severidad del evento adverso basado en descripción.
     * @param {string} description
     * @returns {string} 'leve'|'moderado'|'grave'
     */
    function classifyAdverseSeverity(description) {
        if (!description || description.trim().length <= 3) return 'leve';
        var lower = normalizeTreatmentText(description);
        if (lower.indexOf('grave') !== -1 || lower.indexOf('serio') !== -1 ||
            lower.indexOf('sever') !== -1 || lower.indexOf('hospital') !== -1 ||
            lower.indexOf('urgencia') !== -1 || lower.indexOf('anafil') !== -1) {
            return 'grave';
        }
        if (description.trim().length >= 20) return 'moderado';
        return 'leve';
    }

    // ── Funciones de detección ────────────────────────────────────────

    /**
     * Detecta inicio de tratamiento entre visita actual y previa.
     * @param {Object} currentVisit - Visita actual
     * @param {Object|null} previousVisit - Visita anterior (puede ser null)
     * @returns {Object|null} Evento o null
     */
    function detectTreatmentStart(currentVisit, previousVisit) {
        var currentTx = getTreatmentCurrent(currentVisit);

        // Un inicio requiere un fármaco actual: «no» es sin tratamiento
        // explícito y una celda vacía es «no consta» → sin evento
        if (currentTx === '' || isExplicitNoTreatment(currentTx)) return null;

        // Caso 1: primera visita (no hay visita previa)
        if (!previousVisit) {
            // T22-03: un primer registro histórico de tipo Seguimiento con
            // Tratamiento_Actual explícito es un baseline preexistente, no un
            // inicio observado. No se fabrica treatment_start retrospectivo.
            if (isExplicitFollowUpVisit(currentVisit)) return null;
            return {
                type: EVENT_TYPES.TREATMENT_START,
                description: 'Inicio de tratamiento: ' + currentTx,
                previousValue: null,
                currentValue: currentTx
            };
        }

        // Caso 2: inicio solo si la visita previa declaró explícitamente «no».
        // Una celda vacía en la previa es «no consta» y no inventa un inicio.
        var prevTx = getTreatmentCurrent(previousVisit);
        if (isExplicitNoTreatment(prevTx)) {
            return {
                type: EVENT_TYPES.TREATMENT_START,
                description: 'Inicio de tratamiento: ' + currentTx,
                previousValue: null,
                currentValue: currentTx
            };
        }

        return null;
    }

    /**
     * Detecta cambio de tratamiento entre visitas.
     * @param {Object} currentVisit
     * @param {Object|null} previousVisit
     * @returns {Object|null} Evento o null
     */
    function detectTreatmentChange(currentVisit, previousVisit) {
        if (!previousVisit) return null;

        var currentTx = getTreatmentCurrent(currentVisit);
        var prevTx = getTreatmentCurrent(previousVisit);

        // Ambos deben ser fármaco («no» explícito o celda vacía no generan cambio)
        if (currentTx === '' || prevTx === '' || isExplicitNoTreatment(currentTx) || isExplicitNoTreatment(prevTx)) return null;

        // Diferente → cambio
        if (currentTx !== prevTx) {
            return {
                type: EVENT_TYPES.TREATMENT_CHANGE,
                description: 'Cambio de tratamiento: "' + prevTx + '" → "' + currentTx + '"',
                previousValue: prevTx,
                currentValue: currentTx
            };
        }

        // Mismo tratamiento pero Decision_Terapeutica indica cambio
        var decision = getDecisionTerapeutica(currentVisit);
        if (decision === 'cambiar') {
            return {
                type: EVENT_TYPES.TREATMENT_CHANGE,
                description: 'Decisión terapéutica de cambio de tratamiento',
                previousValue: prevTx,
                currentValue: currentTx,
                notes: 'Decision_Terapeutica = cambiar'
            };
        }

        return null;
    }

    /**
     * Detecta suspensión de tratamiento entre visitas.
     * @param {Object} currentVisit
     * @param {Object|null} previousVisit
     * @returns {Object|null} Evento o null
     */
    function detectTreatmentSuspend(currentVisit, previousVisit) {
        // Caso 1: se suspende explícitamente por decision
        var decision = getDecisionTerapeutica(currentVisit);
        if (decision === 'suspender') {
            var prevTx = getTreatmentCurrent(previousVisit);
            return {
                type: EVENT_TYPES.TREATMENT_SUSPEND,
                description: 'Suspensión de tratamiento' + (prevTx ? ': ' + prevTx : ''),
                previousValue: prevTx || null,
                currentValue: null,
                notes: 'Decision_Terapeutica = suspender'
            };
        }

        // Caso 2: la visita previa tenía fármaco y la actual declara
        // explícitamente «no» (sin tratamiento). Una celda vacía es «no
        // consta» y no inventa una suspensión (regla de Farmacia).
        if (!previousVisit) return null;
        var currentTx = getTreatmentCurrent(currentVisit);
        var prevTxForSuspend = getTreatmentCurrent(previousVisit);

        if (currentTx === '') return null;
        if (prevTxForSuspend !== '' && !isExplicitNoTreatment(prevTxForSuspend) && isExplicitNoTreatment(currentTx)) {
            return {
                type: EVENT_TYPES.TREATMENT_SUSPEND,
                description: 'Suspensión de tratamiento: ' + prevTxForSuspend,
                previousValue: prevTxForSuspend,
                currentValue: null
            };
        }

        return null;
    }

    /**
     * Detecta eventos de biológicos (inicio, cambio, suspensión).
     * @param {Object} currentVisit
     * @param {Object|null} previousVisit
     * @returns {Object[]} Array de eventos detectados (puede ser múltiple)
     */
    function detectBiologicEvent(currentVisit, previousVisit) {
        var events = [];
        var currentBio = getBiologics(currentVisit);
        var prevBio = getBiologics(previousVisit);

        // Si no hay biológicos ni ahora ni antes → nada
        if (currentBio.length === 0 && prevBio.length === 0) return events;

        // T24: el plan del primer Seguimiento es baseline, no un inicio
        // observado. No reinterpretar decisiones explícitas ni entradas de
        // cambio; las visitas posteriores conservan su detección publicada.
        var decision = getDecisionTerapeutica(currentVisit);
        if (!previousVisit && isExplicitFollowUpVisit(currentVisit) &&
            (decision === '' || decision === 'continuar' || decision === 'mantener') &&
            !(Array.isArray(currentVisit.cambioBiologicoEntries) && currentVisit.cambioBiologicoEntries.length > 0) &&
            !(Array.isArray(currentVisit.cambioBiologicosEntries) && currentVisit.cambioBiologicosEntries.length > 0)) {
            return events;
        }

        // Biológicos nuevos que no estaban antes → biologic_start
        for (var i = 0; i < currentBio.length; i++) {
            if (prevBio.indexOf(currentBio[i]) === -1) {
                events.push({
                    type: EVENT_TYPES.BIOLOGIC_START,
                    description: 'Inicio de biológico: ' + currentBio[i],
                    previousValue: null,
                    currentValue: currentBio[i]
                });
            }
        }

        // Biológicos que desaparecieron → treatment_suspend
        for (var j = 0; j < prevBio.length; j++) {
            if (currentBio.indexOf(prevBio[j]) === -1) {
                events.push({
                    type: EVENT_TYPES.TREATMENT_SUSPEND,
                    description: 'Suspensión de biológico: ' + prevBio[j],
                    previousValue: prevBio[j],
                    currentValue: null
                });
            }
        }

        // Si mismo número de biológicos pero distintos → biologic_change (por simplificación)
        if (currentBio.length > 0 && prevBio.length > 0 &&
            currentBio.length === prevBio.length) {
            var same = true;
            for (var k = 0; k < currentBio.length; k++) {
                if (prevBio.indexOf(currentBio[k]) === -1) {
                    same = false;
                    break;
                }
            }
            if (!same) {
                events.push({
                    type: EVENT_TYPES.BIOLOGIC_CHANGE,
                    description: 'Cambio de biológico: [' + prevBio.join(', ') + '] → [' + currentBio.join(', ') + ']',
                    previousValue: prevBio.join(', '),
                    currentValue: currentBio.join(', ')
                });
            }
        }

        return events;
    }

    /**
     * Detecta eventos adversos en una visita.
     * @param {Object} currentVisit
     * @returns {Object|null} Evento o null
     */
    function detectAdverseEvent(currentVisit) {
        if (!hasAdverseEffects(currentVisit)) return null;

        var description = getAdverseDescription(currentVisit);
        var severity = classifyAdverseSeverity(description);

        return {
            type: EVENT_TYPES.ADVERSE_EVENT,
            description: 'Efecto adverso' + (description ? ': ' + description : ''),
            severity: severity,
            currentValue: description || null
        };
    }

    /**
     * Detecta evento prebiológico (9B.4 — completo).
     *
     * Tipos de evento según estado:
     *   APTO       → prebiologic_apto  "Validación prebiológica: APTO"
     *   EN_CURSO   → prebiologic_apto  "Validación prebiológica: EN CURSO"
     *   NO_APTO    → prebiologic_apto  "Validación prebiológica: NO APTO"
     *   NO_EVALUADO → no genera evento (default)
     *
     * Fecha del evento: prebiologicStatus.fechaValidacion o fechaRegistro.
     *
     * @param {string} cip - CIP del paciente
     * @param {Object|null} prebiologicStatus - Estado prebiológico desde sessionStorage (fallback temporal). El dato persistente está en la hoja Excel de la visita.
     * @returns {Object|null} Detection result compatible con buildEvent, o null
     */
    function detectPrebiologicEvent(cip, prebiologicStatus) {
        if (!prebiologicStatus || !prebiologicStatus.estado) return null;

        var estado = prebiologicStatus.estado;

        // NO_EVALUADO es el default — no genera evento
        if (estado === 'NO_EVALUADO') return null;

        // Estados que generan evento: APTO, EN_CURSO, NO_APTO
        var esValido = (estado === 'APTO' || estado === 'EN_CURSO' || estado === 'NO_APTO');
        if (!esValido) return null;

        var fechaStr = toISODate(prebiologicStatus.fechaValidacion || prebiologicStatus.fechaRegistro || '');

        return {
            type: EVENT_TYPES.PREBIOLOGIC_APTO,
            description: 'Validaci\u00f3n prebiol\u00f3gica: ' + estado +
                (fechaStr ? ' (' + fechaStr + ')' : ''),
            currentValue: estado,
            notes: 'CIP: ' + (cip || 'desconocido')
        };
    }

    /**
     * Detecta flare o remisión comparando scores entre visitas (9B.3).
     *
     * Umbrales por patología:
     *   AR:      DAS28      > 5.1 + delta > 1.2 = flare    | < 2.6 + delta < -1.2 = remission
     *   EspA:    sin inferencia automática desde BASDAI.
     *   APS:     DAPSA      > 14  + delta > 5   = flare    | ≤ 5   + delta < -5   = remission
     *   LES:     SLEDAI-2K  > 6   + delta > 3   = flare    | ≤ 2   + delta < -3   = remission
     *   Sjögren: ESSDAI     > 13  + delta > 4   = flare    | < 5   + delta < -4   = remission
     *
     * @param {Object} currentVisit
     * @param {Object|null} previousVisit
     * @param {string} pathology - Código de patología normalizado (ar|espa|aps|les|sjogren)
     * @returns {Object|null} Detection result compatible con buildEvent, o null
     */
    function getNumericScoreFromVisit(visit, aliases) {
        if (!visit || !aliases) return null;
        var invalid = ['NA', 'ND', '---', 'N/A', 'n/a', 'na', ''];
        for (var i = 0; i < aliases.length; i++) {
            var val = visit[aliases[i]];
            if (val === null || val === undefined) continue;
            var str = String(val).trim().replace(',', '.');
            if (invalid.indexOf(str) !== -1) continue;
            var num = parseStrictNumber(str);
            if (num !== null) return num;
        }
        return null;
    }

    function detectFlareRemission(currentVisit, previousVisit, pathology) {
        if (!currentVisit || !previousVisit || !pathology) return null;

        var normalizedPathology;
        if (typeof HubTools !== 'undefined' && HubTools.normalizer &&
            typeof HubTools.normalizer.normalizePathology === 'function') {
            normalizedPathology = HubTools.normalizer.normalizePathology(pathology);
        } else {
            normalizedPathology = (pathology || '').toString().toLowerCase().trim();
        }

        var currentScore, previousScore, scoreName;

        switch (normalizedPathology) {
            case 'ar':
                // No calcular un cambio entre dos variantes diferentes.
                var variants = [
                    ['DAS28-PCR', ['DAS28_CRP_Result', 'DAS28_CRP', 'das28CrpResult', 'das28Crp']],
                    ['DAS28-VSG', ['DAS28_ESR_Result', 'DAS28_ESR', 'das28EsrResult', 'das28Esr']],
                    ['DAS28', ['DAS28', 'das28']]
                ];
                for (var i = 0; i < variants.length; i++) {
                    currentScore = getNumericScoreFromVisit(currentVisit, variants[i][1]);
                    if (currentScore === null) continue;
                    previousScore = getNumericScoreFromVisit(previousVisit, variants[i][1]);
                    scoreName = variants[i][0];
                    break;
                }
                break;
            case 'espa':
                // N22. La variación de BASDAI no genera brotes ni remisiones.
                return null;
            case 'aps':
                currentScore = getNumericScoreFromVisit(currentVisit, ['DAPSA_Result', 'DAPSA', 'dapsaResult', 'dapsa']);
                previousScore = getNumericScoreFromVisit(previousVisit, ['DAPSA_Result', 'DAPSA', 'dapsaResult', 'dapsa']);
                scoreName = 'DAPSA';
                break;
            case 'les':
                currentScore = getNumericScoreFromVisit(currentVisit, ['SLEDAI_2K_Result', 'SLEDAI_2K', 'SLEDAI', 'SLEDAI_Result', 'sledai2k']);
                previousScore = getNumericScoreFromVisit(previousVisit, ['SLEDAI_2K_Result', 'SLEDAI_2K', 'SLEDAI', 'SLEDAI_Result', 'sledai2k']);
                scoreName = 'SLEDAI-2K';
                break;
            case 'sjogren':
                currentScore = getNumericScoreFromVisit(currentVisit, ['ESSDAI_Result', 'ESSDAI', 'essdai']);
                previousScore = getNumericScoreFromVisit(previousVisit, ['ESSDAI_Result', 'ESSDAI', 'essdai']);
                scoreName = 'ESSDAI';
                break;
            default:
                return null;
        }

        if (currentScore === null || previousScore === null) return null;

        var delta = currentScore - previousScore;

        // ── Umbrales por patología ──────────────────────────────────
        var flareThreshold, remissionThreshold, minDeltaFlare, minDeltaRemission;

        switch (normalizedPathology) {
            case 'ar':
                var dasLevel = HubTools.dashboard.activityCutoffs.das28.bands.level(currentScore);
                if (dasLevel === null) return null;
                minDeltaFlare = 1.2; minDeltaRemission = -1.2; break;
            case 'aps':
                flareThreshold = 14; remissionThreshold = 4;
                minDeltaFlare = 5; minDeltaRemission = -5; break;
            case 'les':
                flareThreshold = 6; remissionThreshold = 2;
                minDeltaFlare = 3; minDeltaRemission = -3; break;
            case 'sjogren':
                flareThreshold = 13; remissionThreshold = 5;
                minDeltaFlare = 4; minDeltaRemission = -4; break;
            default:
                return null;
        }

        var eventType = null;
        var description = '';

        var above = normalizedPathology === 'ar' ? dasLevel === 3 : currentScore > flareThreshold;
        var below = normalizedPathology === 'ar' ? dasLevel === 0 : currentScore <= remissionThreshold;
        if (above && delta >= minDeltaFlare) {
            eventType = EVENT_TYPES.FLARE;
            description = 'Brote de actividad: ' + scoreName + ' ' +
                previousScore + ' \u2192 ' + currentScore;
        } else if (below && delta <= minDeltaRemission) {
            eventType = EVENT_TYPES.REMISSION;
            description = 'Remisi\u00f3n: ' + scoreName + ' ' +
                previousScore + ' \u2192 ' + currentScore;
        }

        if (!eventType) return null;

        return {
            type: eventType,
            description: description,
            previousValue: previousScore,
            currentValue: currentScore,
            notes: 'scoreName=' + scoreName + ' | delta=' +
                delta.toFixed(2) + ' | pathology=' + normalizedPathology
        };
    }

    /**
     * Construye anotaciones para Chart.js desde eventos (9B.6).
     *
     * Genera objetos de anotación tipo 'line' vertical en las fechas de los eventos,
     * compatibles con chartjs-plugin-annotation v3. Límite máximo de 5 anotaciones
     * visibles, priorizando eventos críticos (adverse_event > flare > cambios > resto).
     *
     * @param {Object[]} events - Array de eventos (de extractTreatmentEvents)
     * @param {string[]} chartLabels - Labels del eje X del gráfico (fechas ISO)
     * @returns {Object} Objeto de anotaciones clave-valor para merge en options.plugins.annotation.annotations
     */
    function buildChartAnnotationsFromEvents(events, chartLabels) {
        if (!events || !chartLabels || chartLabels.length === 0) return {};

        // Filtrar eventos anotables (excluir fh_request)
        var annotableEvents = events.filter(function (e) {
            return e && e.type !== 'fh_request' && e.date;
        });

        if (annotableEvents.length === 0) return {};

        // Orden de prioridad: adverse_event > flare > treatment_change > biologic_change
        // > treatment_start > remission > prebiologic_apto > biologic_start > treatment_suspend
        var priorityOrder = {
            'adverse_event': 1,
            'flare': 2,
            'treatment_change': 3,
            'biologic_change': 4,
            'treatment_start': 5,
            'remission': 6,
            'prebiologic_apto': 7,
            'biologic_start': 8,
            'treatment_suspend': 9
        };

        var sortedByPriority = annotableEvents.slice().sort(function (a, b) {
            var pa = priorityOrder[a.type] || 99;
            var pb = priorityOrder[b.type] || 99;
            if (pa !== pb) return pa - pb;
            // Desempate por fecha (más antiguo primero dentro de misma prioridad)
            return new Date(a.date) - new Date(b.date);
        });

        var maxAnnotations = 5;
        var selectedEvents = sortedByPriority.slice(0, maxAnnotations);

        var annotations = {};

        for (var i = 0; i < selectedEvents.length; i++) {
            var event = selectedEvents[i];
            var eventIsoDate = toISODate(event.date);

            // Buscar coincidencia exacta de fecha en chartLabels
            var labelIndex = -1;
            for (var j = 0; j < chartLabels.length; j++) {
                var labelIsoDate = toISODate(chartLabels[j]);
                if (labelIsoDate === eventIsoDate) {
                    labelIndex = j;
                    break;
                }
            }

            // Si no hay coincidencia exacta, buscar la fecha más cercana
            if (labelIndex === -1) {
                var eventTs = new Date(eventIsoDate).getTime();
                if (isNaN(eventTs)) continue;
                var minDiff = Infinity;
                for (var k = 0; k < chartLabels.length; k++) {
                    var labelTs = new Date(toISODate(chartLabels[k])).getTime();
                    if (isNaN(labelTs)) continue;
                    var diff = Math.abs(labelTs - eventTs);
                    if (diff < minDiff) {
                        minDiff = diff;
                        labelIndex = k;
                    }
                }
            }

            if (labelIndex === -1) continue;

            // Usar la fecha del label para xMin/xMax (compatible con time scale)
            var xValue = chartLabels[labelIndex];
            var color = EVENT_COLORS[event.type] || 'rgba(149,165,166,0.85)';
            var annotationId = 'event_' + event.id.replace(/[^a-zA-Z0-9_]/g, '_');
            var shortLabel = translateEventTypeShort(event.type);

            annotations[annotationId] = {
                type: 'line',
                xMin: xValue,
                xMax: xValue,
                borderColor: color,
                borderWidth: 2,
                borderDash: [6, 4],
                label: {
                    display: true,
                    content: shortLabel,
                    position: 'start',
                    color: nxColor('superficie'),
                    backgroundColor: color,
                    font: { size: 10 },
                    padding: 4
                }
            };
        }

        return annotations;
    }

    // ── Helpers de renderizado (9B.5) ─────────────────────────────────

    /**
     * Obtiene el icono (emoji) para un tipo de evento.
     * @param {string} type - Tipo de evento
     * @returns {string} Emoji o carácter representativo
     */
    function getEventIcon(type) {
        var icons = {
            treatment_start: '\uD83D\uDFE2',       // 🟢
            treatment_change: '\uD83D\uDFE1',      // 🟡
            treatment_suspend: '\uD83D\uDD34',     // 🔴
            biologic_start: '\uD83D\uDC89',        // 💉
            biologic_change: '\uD83D\uDD04',       // 🔄
            adverse_event: '\u26A0\uFE0F',         // ⚠️
            flare: '\uD83D\uDD25',                 // 🔥
            remission: '\u2705',                   // ✅
            prebiologic_apto: '\uD83C\uDFE5',      // 🏥
            fh_request: '\uD83D\uDCCB'             // 📋
        };
        return icons[type] || '\u2753';             // ❓ fallback
    }

    /**
     * Devuelve clase CSS de color según tipo de evento.
     * @param {string} type - Tipo de evento
     * @returns {string} Clase CSS de color semántico
     */
    function getEventColorClass(type) {
        var classMap = {
            treatment_start: 'event-green',
            treatment_change: 'event-amber',
            treatment_suspend: 'event-red',
            biologic_start: 'event-blue',
            biologic_change: 'event-amber',
            adverse_event: 'event-red',
            flare: 'event-red',
            remission: 'event-green',
            prebiologic_apto: 'event-amber',
            fh_request: 'event-gray'
        };
        return classMap[type] || 'event-gray';
    }

    /**
     * Traduce tipo de evento a texto legible en español (largo).
     * @param {string} type - Tipo de evento
     * @returns {string} Texto en español
     */
    function translateEventType(type) {
        var labels = {
            treatment_start: 'Inicio de tratamiento',
            treatment_change: 'Cambio de tratamiento',
            treatment_suspend: 'Suspensión de tratamiento',
            biologic_start: 'Inicio de biológico',
            biologic_change: 'Cambio de biológico',
            adverse_event: 'Efecto adverso',
            flare: 'Brote de actividad',
            remission: 'Remisión',
            prebiologic_apto: 'Validación prebiológica',
            fh_request: 'Solicitud FH'
        };
        return labels[type] || type;
    }

    /**
     * Traduce tipo de evento a abreviatura corta (para anotaciones en gráfico).
     * @param {string} type - Tipo de evento
     * @returns {string} Abreviatura en español
     */
    function translateEventTypeShort(type) {
        var shortLabels = {
            treatment_start: 'Inicio',
            treatment_change: 'Cambio tx',
            treatment_suspend: 'Suspensión',
            biologic_start: 'Biológico',
            biologic_change: 'Cambio bio',
            adverse_event: 'Ef. adverso',
            flare: 'Brote',
            remission: 'Remisión',
            prebiologic_apto: 'Prebio',
            fh_request: 'FH'
        };
        return shortLabels[type] || type.substring(0, 8);
    }

    /**
     * Formatea fecha a DD/MM/YYYY legible.
     * @param {string} dateStr - Fecha en cualquier formato parseable
     * @returns {string} Fecha formateada DD/MM/YYYY
     */
    function formatEventDate(dateStr) {
        if (!dateStr) return 'Sin fecha';
        var d = parseDate(dateStr);
        if (!d) return dateStr;
        var dd = String(d.getDate()).padStart(2, '0');
        var mm = String(d.getMonth() + 1).padStart(2, '0');
        var yyyy = d.getFullYear();
        return dd + '/' + mm + '/' + yyyy;
    }

    /**
     * Escapa HTML para prevenir XSS básico.
     * @param {string} str - Texto a escapar
     * @returns {string} Texto escapado
     */
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Renderiza timeline de eventos en contenedor (9B.5).
     *
     * Muestra máximo 5 eventos recientes visibles, con botón "Ver más"
     * para expandir los eventos anteriores. Cada evento es clickable para
     * resaltar en el gráfico (via window.highlightChartEvent si existe).
     *
     * @param {Object[]} events - Array de eventos (de extractTreatmentEvents)
     * @param {string} containerId - ID del elemento DOM contenedor
     */
    function renderTreatmentTimeline(events, containerId) {
        var container = document.getElementById(containerId);
        if (!container) return;

        // Filtrar eventos relevantes (excluir fh_request que es placeholder)
        var relevantEvents = (events || []).filter(function (e) {
            return e && e.type !== 'fh_request';
        });

        if (relevantEvents.length === 0) {
            container.innerHTML = '<p class="info-note">No hay eventos terapéuticos registrados para este paciente.</p>';
            return;
        }

        // Ordenar por fecha descendente (más reciente primero)
        var sorted = relevantEvents.slice().sort(function (a, b) {
            return new Date(b.date) - new Date(a.date);
        });

        // Mostrar máximo 5 eventos recientes, con opción de expandir
        var maxVisible = 5;
        var visible = sorted.slice(0, maxVisible);
        var hidden = sorted.slice(maxVisible);

        function buildItemHTML(event) {
            var icon = getEventIcon(event.type);
            var colorClass = getEventColorClass(event.type);
            var dateStr = event.metadata?.fechaActo
                ? 'Acto del ' + escapeHtml(event.date.split('-').reverse().join('/'))
                : formatEventDate(event.date);
            var html = '';

            html += '<div class="timeline-item ' + colorClass + '" data-event-id="' + escapeHtml(event.id) + '" style="padding: 8px 0; border-bottom: 1px solid var(--nx-color-borde); cursor: pointer;">';
            html += '<div style="display: flex; align-items: flex-start; gap: 10px;">';
            html += '<span class="timeline-icon" style="min-width: 24px; text-align: center; font-size: 16px;">' + icon + '</span>';
            html += '<div style="flex: 1;">';
            html += '<div style="font-weight: 600; font-size: 13px; color: var(--nx-color-texto);">' + escapeHtml(event.description) + '</div>';
            html += '<div style="font-size: 11px; color: var(--nx-color-texto-suave); margin-top: 2px;">' + dateStr + ' · ' + translateEventType(event.type) + '</div>';
            if (event.metadata && event.metadata.scoreDelta) {
                var sign = event.metadata.scoreDelta > 0 ? '+' : '';
                html += '<div style="font-size: 11px; color: var(--nx-color-aviso); margin-top: 2px;">Δ ' + escapeHtml(event.metadata.scoreName || 'Puntuación') + ': ' + sign + event.metadata.scoreDelta.toFixed(1) + '</div>';
            }
            html += '</div>';
            html += '</div>';
            html += '</div>';

            return html;
        }

        var html = '<div class="timeline-list">';

        // Eventos visibles
        for (var i = 0; i < visible.length; i++) {
            html += buildItemHTML(visible[i]);
        }

        // Botón "Ver más" si hay eventos ocultos
        if (hidden.length > 0) {
            html += '<div class="timeline-more" style="padding: 10px 0; text-align: center;">';
            html += '<button type="button" class="btn btn-sm btn-link" id="btnShowMoreEvents">Ver ' + hidden.length + ' eventos anteriores</button>';
            html += '</div>';
            html += '<div id="timelineHidden" style="display: none;">';
            for (var j = 0; j < hidden.length; j++) {
                html += buildItemHTML(hidden[j]);
            }
            html += '</div>';
        }

        html += '</div>';
        container.innerHTML = html;

        // Wiring del botón "ver más"
        var btnMore = document.getElementById('btnShowMoreEvents');
        if (btnMore) {
            btnMore.addEventListener('click', function () {
                var hiddenDiv = document.getElementById('timelineHidden');
                if (hiddenDiv) {
                    hiddenDiv.style.display = 'block';
                    btnMore.style.display = 'none';
                }
            });
        }

        // Click en evento → resaltar en gráfico (si la función existe)
        var items = container.querySelectorAll('.timeline-item');
        for (var k = 0; k < items.length; k++) {
            items[k].addEventListener('click', function () {
                var eventId = this.getAttribute('data-event-id');
                if (window.highlightChartEvent && eventId) {
                    window.highlightChartEvent(eventId);
                }
            });
        }
    }

    // ── Función principal de extracción ───────────────────────────────

    /**
     * Extrae todos los eventos terapéuticos del historial completo del paciente.
     *
     * @param {Object} patientHistory - Objeto con propiedad `allVisits` (array ordenado cronológicamente)
     * @param {Object|null} prebiologicStatus - Estado prebiológico desde sessionStorage (fallback temporal, opcional). El dato persistente está en la hoja Excel de la visita.
     * @param {Object[]} [actosR17] Actos normalizados hasta la visita seleccionada. Sustituyen el indicador global de efectos adversos.
     * @returns {Object[]} Array de eventos ordenados por fecha.
     */
    function extractTreatmentEvents(patientHistory, prebiologicStatus, actosR17) {
        const porActo = actosR17 && new Map(actosR17.map(a => [a.id, a]));
        var events = [];

        if (!patientHistory || !patientHistory.allVisits || !Array.isArray(patientHistory.allVisits)) {
            return events;
        }

        // Decisión de Sil (13-11): una visita con fecha ilegible no se usa para
        // deducir eventos: no genera eventos ni hace de visita anterior.
        var visits = patientHistory.allVisits.filter(function(v) {
            return getVisitDate(v) !== '';
        }).sort(function(a, b) {
            // Fecha y hora completas (dos visitas del mismo día conservan su orden real)
            return parseDate(getVisitDateRaw(a)) - parseDate(getVisitDateRaw(b));
        });

        // ── Inferir patología ──────────────────────────────────────
        // Fuente 1: patientHistory.pathology (establecido por el dashboard)
        // Fuente 2: primera visita con Diagnostico_Primario / diagnosticoPrimario
        var pathology = patientHistory.pathology || '';
        if (!pathology) {
            var pathologyVisit = visits[0] || patientHistory.allVisits[0];
            if (pathologyVisit) {
                pathology = pathologyVisit.Diagnostico_Primario || pathologyVisit.diagnosticoPrimario || '';
            }
        }
        if (typeof HubTools !== 'undefined' && HubTools.normalizer &&
            typeof HubTools.normalizer.normalizePathology === 'function') {
            pathology = HubTools.normalizer.normalizePathology(pathology);
        } else {
            pathology = (pathology || '').toString().toLowerCase().trim();
        }

        for (var i = 0; i < visits.length; i++) {
            var currentVisit = visits[i];
            var previousVisit = i > 0 ? visits[i - 1] : null;

            // 1. Inicio de tratamiento
            var startEvt = detectTreatmentStart(currentVisit, previousVisit);
            if (startEvt) {
                events.push(buildEvent(startEvt, currentVisit, i));
            }

            // 2. Cambio de tratamiento
            var changeEvt = detectTreatmentChange(currentVisit, previousVisit);
            if (changeEvt) {
                events.push(buildEvent(changeEvt, currentVisit, i));
            }

            // 3. Suspensión de tratamiento
            var suspendEvt = detectTreatmentSuspend(currentVisit, previousVisit);
            if (suspendEvt) {
                events.push(buildEvent(suspendEvt, currentVisit, i));
            }

            // 4. Biológicos
            var bioEvents = detectBiologicEvent(currentVisit, previousVisit);
            for (var b = 0; b < bioEvents.length; b++) {
                events.push(buildEvent(bioEvents[b], currentVisit, i));
            }

            // 5. Efectos adversos
            // En R17 la afirmación pertenece a una línea del acto, sin graduar el texto.
            if (porActo) {
                const acto = porActo.get(currentVisit.Acto_ID);
                if (acto) {
                    acto.lineas.forEach((linea, posicion) => {
                        if (linea.efectos !== 'Sí') return;
                        const evento = buildEvent({
                            type: EVENT_TYPES.ADVERSE_EVENT,
                            description: [linea.farmaco, linea.detalle].filter(Boolean).join(' · ') || 'Efecto adverso comunicado'
                        }, currentVisit, i);
                        evento.id = 'ea_' + JSON.stringify([acto.id, linea.episodioId, posicion]);
                        evento.date = acto.fecha;
                        evento.metadata.fechaActo = true;
                        events.push(evento);
                    });
                    porActo.delete(acto.id);
                }
            }
            var adverseEvt = porActo ? null : detectAdverseEvent(currentVisit);
            if (adverseEvt) {
                events.push(buildEvent(adverseEvt, currentVisit, i));
            }

            // 6. Flare/remission — 9B.3: multipatología con umbrales por score
            if (previousVisit && pathology) {
                var flareEvt = detectFlareRemission(currentVisit, previousVisit, pathology);
                if (flareEvt) {
                    events.push(buildEvent(flareEvt, currentVisit, i));
                }
            }
        }

        // 7. Eventos prebiológicos — 9B.4: APTO, EN_CURSO, NO_APTO
        // CIP puede venir de patientHistory o de la primera visita
        var cipVisit = visits[0] || patientHistory.allVisits[0];
        var cip = patientHistory.cip || patientHistory.ID_Paciente ||
            (cipVisit ? (cipVisit.CIP || cipVisit.ID_Paciente || cipVisit.cip || '') : '');
        var prebioEvt = detectPrebiologicEvent(cip, prebiologicStatus);
        if (prebioEvt) {
            var prebioDate = (prebiologicStatus && prebiologicStatus.fechaValidacion) ?
                toISODate(prebiologicStatus.fechaValidacion) : '';
            events.push({
                id: generateEventId(prebioEvt.type, prebioDate, events.length),
                date: prebioDate,
                type: prebioEvt.type,
                description: prebioEvt.description,
                source: 'prebiologic',
                visitIndex: null,
                metadata: {
                    currentValue: prebioEvt.currentValue,
                    notes: prebioEvt.notes || ''
                }
            });
        }

        // 8. Placeholder FH request — 9B.4
        // fh_request no es trazable desde visitas actualmente.
        // Requiere campo trazable específico (Solicitud_FH) en futura versión del Excel.
        // Por ahora no se generan eventos falsos ni vacíos.
        // Cuando el campo esté disponible, añadir:
        //   if (visit.Solicitud_FH) events.push(buildEvent({ type: EVENT_TYPES.FH_REQUEST, ... }, visit, i));

        // Ordenar por fecha
        events.sort(function (a, b) {
            if (!a.date && !b.date) return 0;
            if (!a.date) return 1;
            if (!b.date) return -1;
            return a.date.localeCompare(b.date);
        });

        return events;
    }

    /**
     * Construye el objeto de evento inmutable según el modelo de datos del PLAN.
     * @param {Object} detectionResult - Resultado de la función de detección
     * @param {Object} visit - Visita fuente
     * @param {number} visitIndex - Índice en allVisits
     * @returns {Object} Evento inmutable
     */
    function buildEvent(detectionResult, visit, visitIndex) {
        var date = getVisitDate(visit);
        var type = detectionResult.type;
        var eventIndex = visitIndex; // puede sobrescribirse si hay múltiples por visita

        var metadata = {};
        if (detectionResult.previousValue !== undefined) metadata.previousValue = detectionResult.previousValue;
        if (detectionResult.currentValue !== undefined) metadata.currentValue = detectionResult.currentValue;
        if (detectionResult.severity) metadata.severity = detectionResult.severity;
        if (detectionResult.notes) metadata.notes = detectionResult.notes;

        return {
            id: generateEventId(type, date, visitIndex),
            date: date,
            type: type,
            description: detectionResult.description || '',
            source: 'visit',
            visitIndex: visitIndex,
            metadata: metadata
        };
    }

    // ── Anotaciones de fármacos (9B.9-pre) ─────────────────────────────

    /**
     * Construye anotaciones de fármacos/tratamientos para gráficos Chart.js
     * al estilo HS Canarias: marcadores "Tx:", "Bio:", "Susp:" sobre el gráfico.
     * @param {Array} treatmentHistory - Array de {startDate, name, type, status, dose, reason}
     * @param {string[]} chartLabels - Labels del eje X
     * @param {Object} options - { maxVisible: number }
     * @returns {Object} Objeto de anotaciones para chartjs-plugin-annotation
     */
    function buildTreatmentDrugAnnotations(treatmentHistory, chartLabels, options) {
        options = options || {};
        var maxVisible = options.maxVisible || 8;

        if (!treatmentHistory || !chartLabels || chartLabels.length === 0) return {};

        var annotations = {};
        var count = 0;

        treatmentHistory.forEach(function(treatment, index) {
            if (count >= maxVisible) return;
            if (!treatment.startDate) return;

            var startDate = toISODate(treatment.startDate);
            var labelIndex = -1;

            // Buscar fecha exacta
            for (var i = 0; i < chartLabels.length; i++) {
                if (toISODate(chartLabels[i]) === startDate) {
                    labelIndex = i;
                    break;
                }
            }

            // Fallback a fecha más cercana
            if (labelIndex === -1) {
                var startTs = new Date(startDate).getTime();
                if (isNaN(startTs)) return;
                var minDiff = Infinity;
                for (var j = 0; j < chartLabels.length; j++) {
                    var labelTs = new Date(toISODate(chartLabels[j])).getTime();
                    if (isNaN(labelTs)) continue;
                    var diff = Math.abs(labelTs - startTs);
                    if (diff < minDiff) {
                        minDiff = diff;
                        labelIndex = j;
                    }
                }
            }

            if (labelIndex === -1) return;

            var xValue = chartLabels[labelIndex];
            var drugName = (treatment.name || 'Tratamiento').substring(0, 20);
            var prefix = 'Tx:';
            if (treatment.type === 'biologico' || treatment.type === 'biologic') prefix = 'Bio:';
            if (treatment.status === 'suspendido' || treatment.status === 'suspended') prefix = 'Susp:';

            var labelText = prefix + ' ' + drugName;
            var safeName = (treatment.name || 'tx').replace(/[^a-zA-Z0-9]/g, '_');
            var annotationId = 'treatment_' + index + '_' + safeName;

            annotations[annotationId] = {
                type: 'line',
                xMin: xValue,
                xMax: xValue,
                borderColor: treatment.type === 'biologico' || treatment.type === 'biologic' ? nxColor('serie-2') : nxColor('serie-1'),
                borderWidth: 2,
                borderDash: [6, 4],
                label: {
                    display: true,
                    content: labelText,
                    position: 'start',
                    color: nxColor('superficie'),
                    backgroundColor: treatment.type === 'biologico' || treatment.type === 'biologic' ? nxColor('serie-2') : nxColor('serie-1'),
                    font: { size: 9 },
                    padding: 3
                }
            };

            count++;
        });

        return annotations;
    }

    // ── Exposición pública ────────────────────────────────────────────

    var api = {
        // Constantes
        EVENT_TYPES: EVENT_TYPES,
        EVENT_COLORS: EVENT_COLORS,

        // Extracción principal
        extractTreatmentEvents: extractTreatmentEvents,

        // Detectores individuales
        detectTreatmentStart: detectTreatmentStart,
        detectTreatmentChange: detectTreatmentChange,
        detectTreatmentSuspend: detectTreatmentSuspend,
        detectBiologicEvent: detectBiologicEvent,
        detectAdverseEvent: detectAdverseEvent,
        detectPrebiologicEvent: detectPrebiologicEvent,
        detectFlareRemission: detectFlareRemission,

        // Renderizado y anotaciones (9B.5 + 9B.6 + 9B.9-pre)
        buildChartAnnotationsFromEvents: buildChartAnnotationsFromEvents,
        buildTreatmentDrugAnnotations: buildTreatmentDrugAnnotations,
        renderTreatmentTimeline: renderTreatmentTimeline,

        // Helpers exportados para testing
        _normalizeTreatmentText: normalizeTreatmentText,
        _parseDate: parseDate,
        _generateEventId: generateEventId
    };

    // Asignar al namespace existente
    window.HubTools.events = window.HubTools.events || {};
    Object.assign(window.HubTools.events, api);

    console.log('✅ HubTools.events: treatmentEventsManager inicializado');

})();
