'use strict';

(function () {
    const F = window.FarmaciaDemo;
    const M = window.FarmaciaValidationModel;
    var P = window.FarmaciaPautasCatalog;
    const correctAnswers = { mg1: 'no', mg2: 'si', mg3: 'no', mg4: 'no' };

    function isTruthyRobust(value) {
        if (value === true || value === 1 || value === '1') return true;
        if (value === false || value === 0 || value === '0') return false;
        if (value === null || value === undefined || value === '') return false;
        var s = String(value).trim().toUpperCase();
        return s === 'TRUE' || s === 'SI' || s === 'SÍ' || s === 'YES' || s === '1';
    }

    function firstNonEmpty() {
        for (var i = 0; i < arguments.length; i++) {
            if (arguments[i] == null) continue;
            var value = String(arguments[i]).trim();
            if (value) return value;
        }
        return '';
    }

    function getTreatmentHelper() {
        return window.FarmaciaTratamiento || null;
    }

    function mapRouteToSelect(value) {
        var catalog = getCatalog();
        if (catalog && typeof catalog.mapCatalogViaToSelect === 'function') return catalog.mapCatalogViaToSelect(value);
        var helper = getTreatmentHelper();
        if (helper && typeof helper.mapViaToSelect === 'function') return helper.mapViaToSelect(value);
        return value ? 'Otra' : '';
    }

    function followupCatalogContext(slot, uid) {
        var line = slot === 'seguimiento.tratamiento' ? getCurrentSelectedLine() : null;
        var cipEl = document.getElementById('fhSegCip');
        return {
            slot: uid ? ('seguimiento.relacionado:' + uid) : (slot || 'seguimiento.tratamiento'),
            cip: firstNonEmpty(cipEl && cipEl.value, currentSegPatient && currentSegPatient.cip),
            tratamiento_id: '',
            linea_id: line && line.linea_id || ''
        };
    }

    function hasMeaningfulTreatment(t) {
        if (!t) return false;
        return !!firstNonEmpty(t.farmaco_nombre, t.nombre_comercial, t.principio_activo, t.selected_drug_id);
    }

    function renderSegTreatmentSummary(treatment) {
        var container = document.getElementById('fhSegTratamientoGrid');
        if (!container) return;
        F.clearChildren(container);
        if (!hasMeaningfulTreatment(treatment)) return;
        var helper = getTreatmentHelper();
        var summary = helper && typeof helper.buildTreatmentSummary === 'function'
            ? helper.buildTreatmentSummary(treatment)
            : { titulo: treatment.farmaco_nombre || treatment.nombre_comercial || '—', subtitulo: '', meta: [] };
        var fields = [
            { label: 'Tratamiento actual', value: summary.titulo || '—' },
            { label: 'Principio activo', value: treatment.principio_activo || '—' },
            { label: 'Presentación / dosis', value: treatment.dosis_texto || treatment.presentacion || '—' },
            { label: 'Vía', value: treatment.via || '—' },
            { label: 'Pauta / intervalo', value: treatment.pauta || '—' },
            { label: 'Estado línea', value: treatment.estado_linea || '—' },
            { label: 'Movimiento', value: treatment.tipo_movimiento || '—' },
            { label: 'Relación', value: treatment.tipo_relacion || '—' },
            { label: 'Origen catálogo', value: treatment.source_type || (treatment.fuente || '—') }
        ];
        if (treatment.fecha_inicio) fields.push({ label: 'Inicio de la línea', value: treatment.fecha_inicio });
        F.renderFields(container, fields);
    }

    var segDrugAutocompleteClear = null;
    var currentSegPatient = null;
    var currentBiologicLines = [];
    var currentFollowupVisit = null;
    var followupOtherDrugs = [];
    var followupOtherDrugSeq = 0;
    var SWITCH_MESSAGE = 'Vas a cambiar de paciente. Se limpiarán los datos no guardados de esta pantalla. ¿Quieres continuar?';
    var LINE_DISCARD_MESSAGE = 'Esta línea contiene datos introducidos en la visita actual. Si la desmarca, se perderán.';
    var SUSPECT_DISCARD_MESSAGE = 'Este fármaco tiene una evaluación de causalidad en la visita actual. Si lo desmarca, se perderá.';
    var RELATED_DISCARD_MESSAGE = 'Este tratamiento está vinculado al efecto adverso o tiene una evaluación de causalidad. Si lo elimina, se perderán esos datos.';
    var EA_DISABLE_MESSAGE = 'Al desactivar el efecto adverso se eliminarán los sospechosos y las evaluaciones de causalidad de esta visita.';
    /* T01 (#795): mensajes de la captura EA 0..N del acto en edición. */
    var EA_DRAFT_DISCARD_MESSAGE = 'Este EA es un borrador sin incorporar. Si lo descarta, se perderá. ¿Continuar?';
    var EA_DISCARD_MESSAGE = 'Este EA está incorporado al acto en edición. Si lo descarta, se perderá de este acto. ¿Continuar?';
    var EA_DRAFTS_ON_ABSENCE_MESSAGE = 'Hay borradores de EA sin incorporar. Si registra «No» o «No consta», los borradores se descartan. ¿Continuar?';
    var LINE_CONTROL_IDS = ['fhSegTipoRelacionTerapia', 'fhSegOptimiza', 'fhSegNuevaDosis', 'fhSegNuevaPauta', 'fhSegNuevaPautaOtro', 'fhSegMotivoOpt', 'fhSegSuspension', 'fhSegMotivoSusp', 'fhSegObservacionesLinea'];
    var LINE_CONTROL_DEFAULTS = {
        fhSegTipoRelacionTerapia: '', fhSegOptimiza: '', fhSegNuevaDosis: '',
        fhSegNuevaPauta: '', fhSegNuevaPautaOtro: '', fhSegMotivoOpt: '',
        fhSegSuspension: '', fhSegMotivoSusp: '', fhSegObservacionesLinea: ''
    };

    var FOLLOWUP_RELATION_OPTIONS = [
        'Tratamiento activo previo / línea existente',
        'Biológico previo/histórico',
        'Concomitante',
        'Exposición'
    ];

    function byId(id) {
        return document.getElementById(id);
    }

    function textOrDash(value) {
        return value === null || value === undefined || String(value).trim() === '' ? '—' : String(value).trim();
    }

    /* Texto visible para los valores internos de la visita (#1099). El texto
       JARA muestra lo que se ve en pantalla; un valor no conocido se deja tal
       cual para no inventar etiquetas. */
    var FOLLOWUP_VISIBLE_LABELS = {
        sin_cambios: 'Sin cambios',
        optimizacion: 'Optimización',
        suspension: 'Suspensión',
        no_consta: 'No consta',
        no: 'No',
        si: 'Sí',
        en_seguimiento: 'En seguimiento',
        reduccion_dosis: 'Reducción de dosis',
        cambio_farmaco: 'Cambio de fármaco',
        tratamiento_sintomatico: 'Tratamiento sintomático',
        suspension_temporal: 'Suspensión temporal',
        otro: 'Otro'
    };

    function followupVisibleValue(value) {
        if (value === null || value === undefined) return value;
        var token = String(value).trim();
        return Object.prototype.hasOwnProperty.call(FOLLOWUP_VISIBLE_LABELS, token) ? FOLLOWUP_VISIBLE_LABELS[token] : value;
    }

    function createElement(tag, className, text) {
        var el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    function buildSelectControl(options, selectedValue, placeholder) {
        var select = createElement('select', 'nx-campo__control');
        if (placeholder !== undefined) {
            var placeholderOption = document.createElement('option');
            placeholderOption.value = '';
            placeholderOption.textContent = placeholder;
            select.appendChild(placeholderOption);
        }
        options.forEach(function (option) {
            var opt = document.createElement('option');
            if (typeof option === 'string') {
                opt.value = option;
                opt.textContent = option;
            } else {
                opt.value = option.value;
                opt.textContent = option.label;
            }
            if (opt.value === selectedValue) opt.selected = true;
            select.appendChild(opt);
        });
        return select;
    }

    function biologicStateLabel(state) {
        if (!state) return '—';
        var s = String(state).toLowerCase().trim();
        if (s === 'activo' || s === 'active') return 'Activo';
        if (s === 'suspendido' || s === 'suspended') return 'Suspendido';
        if (s === 'finalizado' || s === 'finished' || s === 'completed') return 'Finalizado';
        if (s === 'validado_pendiente_inicio' || s === 'validated_not_started') return 'Validado, pendiente de inicio';
        if (s === 'desconocido' || s === 'unknown') return 'No registrado';
        if (s === 'historico' || s === 'historical' || s === 'previo') return 'Histórico';
        if (s === 'validado' || s === 'validated') return 'Validado';
        if (s === 'no_aplica' || s === 'n/a') return 'No aplica';
        if (s === 'anadido' || s === 'añadido') return 'Añadido';
        return state.charAt(0).toUpperCase() + state.slice(1);
    }

    function biologicRelationLabel(type) {
        if (type === 'primary' || type === 'principal' || type === 'base') return 'Principal';
        if (type === 'additional' || type === 'adicional') return 'Adicional';
        if (type === 'unknown' || !type) return 'Relación no registrada';
        if (type === 'cambio_terapeutico' || type === 'cambio_farmaco') return 'Cambio terapéutico';
        if (type === 'tratamiento_anadido' || type === 'tratamiento_añadido') return 'Tratamiento añadido';
        return 'Sin cambios';
    }

    function setSegValue(id, value) {
        var el = document.getElementById(id);
        if (el) el.value = value || '';
    }

    function setSegPautaActualNormalized(pautaText, line) {
        var select = byId('fhSegPautaActual');
        var otro = byId('fhSegPautaActualOtro');
        var pautaObj = getTreatmentHelper().resolveDeclaredPauta(P, pautaText, line && line.pauta_codigo, line && line.pauta_otro_texto);
        if (!select) return pautaObj;
        if (pautaObj && pautaObj.pauta_codigo) {
            select.value = pautaObj.pauta_codigo;
            if (pautaObj.pauta_codigo === 'OTRO' && otro) {
                otro.value = pautaObj.pauta_otro_texto || '';
                otro.classList.remove('hidden');
            } else if (otro) {
                otro.value = '';
                otro.classList.add('hidden');
            }
        } else {
            select.value = '';
            if (otro) { otro.value = ''; otro.classList.add('hidden'); }
        }
        return pautaObj;
    }

    function populatePautaSelectSeg(id, otroId) {
        var select = byId(id);
        var otro = byId(otroId);
        if (!select) return;
        F.clearChildren(select);
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleccionar...';
        select.appendChild(placeholder);
        if (P && typeof P.getPautaOptions === 'function') {
            P.getPautaOptions().forEach(function (opt) {
                var option = document.createElement('option');
                option.value = opt.value;
                option.textContent = opt.label;
                select.appendChild(option);
            });
        } else {
            console.warn('[farmacia_seguimiento] FarmaciaPautasCatalog no disponible para poblar pautas.');
        }
        select.addEventListener('change', function () {
            if (otro) {
                otro.classList.toggle('hidden', select.value !== 'OTRO');
                if (select.value !== 'OTRO') otro.value = '';
            }
        });
    }

    function getSegNuevaPautaLabel() {
        var select = byId('fhSegNuevaPauta');
        var otro = byId('fhSegNuevaPautaOtro');
        if (!select || !select.value) return '';
        if (select.value === 'OTRO') return otro ? otro.value : '';
        var pauta = P && typeof P.getPautaByCodigo === 'function' ? P.getPautaByCodigo(select.value) : null;
        return P && typeof P.getLegacyPautaLabel === 'function' ? P.getLegacyPautaLabel(pauta) : select.value;
    }

    function canonicalRelationship(value) {
        var normalized = String(value || '').toLowerCase().trim();
        if (normalized === 'primary' || normalized === 'principal') return 'primary';
        if (normalized === 'additional' || normalized === 'adicional') return 'additional';
        if (normalized === 'unknown' || normalized === 'desconocido') return 'unknown';
        return 'unknown';
    }

    function canonicalLineStatus(value) {
        var normalized = String(value || '').toLowerCase().trim();
        if (normalized === 'active' || normalized === 'activo') return 'active';
        if (normalized === 'suspended' || normalized === 'suspendido') return 'suspended';
        if (normalized === 'completed' || normalized === 'finalizado' || normalized === 'historical' || normalized === 'historico') return 'completed';
        if (normalized === 'validated_not_started' || normalized === 'validado_pendiente_inicio') return 'validated_not_started';
        if (normalized === 'unknown' || normalized === 'desconocido') return 'unknown';
        return 'unknown';
    }

    function normalizeBiologicLine(line, patient, overrides) {
        overrides = overrides || {};
        return {
            cip: patient.cip,
            linea_id: line.linea_id,
            orden: line.orden || '',
            farmaco_nombre: line.farmaco_nombre || '',
            nombre_linea: line.nombre_linea || line.farmaco_nombre || line.principio_activo || line.nombre_comercial || '',
            nombre_comercial: line.nombre_comercial || line.nombre_linea || '',
            principio_activo: line.principio_activo || '',
            dosis: line.dosis || '',
            dosis_texto: line.dosis_texto || '',
            presentacion: line.presentacion || line.presentacion_dosis || '',
            via: line.via || '',
            pauta: line.pauta || '',
            pauta_codigo: line.pauta_codigo || '',
            pauta_label: line.pauta_label || '',
            pauta_otro_texto: line.pauta_otro_texto || '',
            fecha_inicio: line.fecha_inicio || '',
            fecha_fin: line.fecha_fin || '',
            codigo_nacional: line.codigo_nacional || '',
            nregistro: line.nregistro || '',
            source_type: line.source_type || '',
            selected_drug_id: line.selected_drug_id || '',
            fuente: line.fuente || '',
            etiquetas: line.etiquetas == null ? '' : line.etiquetas,
            candidate_explicit: line.candidate_explicit !== false,
            estado_linea: overrides.estado_linea || canonicalLineStatus(line.estado_linea),
            tipo_relacion: overrides.tipo_relacion || canonicalRelationship(line.tipo_relacion),
            es_principal: (overrides.tipo_relacion || canonicalRelationship(line.tipo_relacion)) === 'primary',
            tratamiento_id_principal: line.tratamiento_id_principal || line.id || '',
            optimizado: line.optimizado === true
        };
    }

    var DEMO_LINE_CONTRACT = {
        'CIP-DEMO-FH-001': [{ linea_id: 'BIO-FH-001-L1', estado_linea: 'active', tipo_relacion: 'primary' }],
        'CIP-DEMO-FH-002': [],
        'CIP-DEMO-FH-003': [{ linea_id: 'BIO-FH-003-L1', estado_linea: 'validated_not_started', tipo_relacion: 'primary' }],
        'CIP-DEMO-FH-004': [
            { linea_id: 'BIO-FH-004-L1', estado_linea: 'completed', tipo_relacion: 'primary' },
            { linea_id: 'BIO-FH-004-L2', estado_linea: 'active', tipo_relacion: 'primary' },
            { linea_id: 'BIO-FH-004-L3', estado_linea: 'active', tipo_relacion: 'additional' }
        ]
    };

    function findPatientLineById(patient, lineId) {
        if (!patient || !Array.isArray(patient.biologicos)) return null;
        for (var i = 0; i < patient.biologicos.length; i++) {
            if (patient.biologicos[i].linea_id === lineId) return patient.biologicos[i];
        }
        return null;
    }

    function getPatientBiologicLines(patient) {
        if (!patient) return [];
        if (!patient.cip) return [];
        if (Object.prototype.hasOwnProperty.call(DEMO_LINE_CONTRACT, patient.cip)) {
            return DEMO_LINE_CONTRACT[patient.cip].map(function (contractLine) {
                var source = findPatientLineById(patient, contractLine.linea_id);
                var explicitCandidate = !!source;
                if (!source) source = {
                    linea_id: contractLine.linea_id,
                    farmaco_nombre: patient.farmaco || '',
                    principio_activo: patient.principioActivo || '',
                    dosis: patient.dosis || '',
                    via: patient.via || '',
                    pauta: patient.pauta || '',
                    fecha_inicio: ''
                };
                var merged = Object.assign({}, source, contractLine);
                merged.candidate_explicit = explicitCandidate;
                return normalizeBiologicLine(merged, patient, contractLine);
            });
        }
        if (Array.isArray(patient.biologicos) && patient.biologicos.length) {
            return patient.biologicos.filter(function (line) {
                return !!line.linea_id;
            }).map(function (line) {
                return normalizeBiologicLine(line, patient);
            });
        }
        return [];
    }

    function getCurrentSelectedLine() {
        var select = document.getElementById('fhSegLineaPrincipal');
        if (!currentBiologicLines.length) return null;
        if (!select || !select.value) return null;
        for (var i = 0; i < currentBiologicLines.length; i++) {
            if (currentBiologicLines[i].linea_id === select.value) return currentBiologicLines[i];
        }
        return null;
    }

    function declaredBridgeRawDemoContext(cip) {
        var provider = window.FarmaciaBridgeRawEaV21DemoContext;
        var normalized = String(cip || '').trim();
        if (!normalized || !provider || provider.PROVIDER_VERSION !== '1.0.0-draft.1' || typeof provider.getContext !== 'function') return null;
        try {
            return provider.getContext('followupAct', normalized);
        } catch (error) {
            return null;
        }
    }

    function followupNewUnitId() {
        var cryptoObject = typeof crypto !== 'undefined' ? crypto : null;
        if (cryptoObject && typeof cryptoObject.randomUUID === 'function') return cryptoObject.randomUUID().toUpperCase();
        return (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)).toUpperCase();
    }

    function createFollowupVisit(cip) {
        var declaredDemo = declaredBridgeRawDemoContext(cip);
        var normalizedCip = String(cip || '').trim();
        // Identidad declarada por el libro: se lee del paciente de sesión tal
        // como la dejó Inicio. Si no es utilizable se guarda el motivo; nunca
        // se completa ni se elige una identidad alternativa.
        function declaredWorkbookIdentity() {
            var runtime = window.FarmaciaPatientFlowRuntime;
            if (!runtime || typeof runtime.getCurrentPatient !== 'function') return { identity: null, block: null };
            var patient = null;
            try {
                patient = runtime.getCurrentPatient();
            } catch (error) {
                patient = null;
            }
            if (!patient || String(patient.cip || '').trim() !== normalizedCip) return { identity: null, block: null };
            var declared = patient.bridge_raw_identity;
            if (!declared || typeof declared !== 'object') return { identity: null, block: null };
            if (declared.status === 'ok') return { identity: copyDeclaredValue(declared), block: null };
            var reason = typeof declared.reason === 'string' && declared.reason.trim() ? declared.reason : declared.status;
            return { identity: null, block: reason ? String(reason) : null };
        }
        function copyDeclaredValue(value) {
            if (Array.isArray(value)) return value.map(copyDeclaredValue);
            if (value && Object.prototype.toString.call(value) === '[object Object]') {
                var copy = {};
                Object.keys(value).forEach(function (key) { copy[key] = copyDeclaredValue(value[key]); });
                return copy;
            }
            return value;
        }
        // El acto emite su propia identidad UNA vez, al crearse. Copiar el acto
        // reutiliza estos valores: no se regeneran.
        var workbook = declaredDemo ? { identity: null, block: null } : declaredWorkbookIdentity();
        /* En demo la identidad de visita se vincula EXPLÍCITAMENTE al crear
           el acto: la visita abierta adopta el visitId declarado por la
           fuente de identidad y conserva el vínculo para rechazar
           cualquier desajuste posterior. Sin identidad declarada se
           mantiene el identificador local de la visita. */
        var visitId = declaredDemo && declaredDemo.visitId
            ? declaredDemo.visitId
            : 'FH-VISIT-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        var close = byId('fhSegCloseCopied');
        if (close) { close.hidden = true; close.classList.add('hidden'); }
        currentFollowupVisit = {
            cip: normalizedCip,
            visit_id: visitId,
            bridge_raw_act_identity: declaredDemo ? {
                identifierValue: declaredDemo.identifierValue,
                actId: declaredDemo.actId,
                patientRef: declaredDemo.patientRef,
                visitId: declaredDemo.visitId,
                eventId: declaredDemo.eventId,
                sourceEventId: declaredDemo.sourceEventId,
                demoFlag: true
            } : (workbook.identity ? {
                source: 'workbook',
                bookLoad: window.FarmaciaDataImports?.getBridgeReadModel?.()?.metadata?.imported_at,
                identity: workbook.identity,
                actId: 'FH-ACT-' + followupNewUnitId(),
                eventId: 'FH-EVT-' + followupNewUnitId(),
                sourceEventId: 'FH-SRC-' + followupNewUnitId(),
                visitId: visitId
            } : null),
            bridge_raw_identity_block: declaredDemo ? null : workbook.block,
            bridge_raw_recorded_at: null,
            created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
            selected_line_ids: [], dispensed_line_ids: [], editing_line_id: '', line_state: {},
            /* Tramo E2: marcas de «tocado» por el clínico. Lo que el clínico no
               toca viaja como «no registrado» (o vacío), nunca como el valor
               por defecto del control. Viajan con la visita en edición. */
            recorded_controls: {},
            line_recorded: {},
            adverse_event: { present: 'no_consta', severity: '', resolved: 'no_consta', corrected: 'no_consta', observations: '', suspect_ids: [], causality_editing_id: '' },
            /* T01 (#795): colección EA 0..N del acto en edición. Vive SOLO en
               memoria de edición; nunca en almacenamiento del navegador ni en
               el ledger heredado. */
            adverse_events: [],
            /* C-088 SPEC-03: la fecha del acto solo cuenta como registrada
               cuando el profesional la anota; el autorrelleno no marca. */
            act_date_recorded: false,
            causality_by_suspect: {}
        };
        updateFollowupBridgeRawExportAvailability();
        return currentFollowupVisit;
    }

    function clearMoriskyControls(disabled) {
        document.querySelectorAll('.mg-chip').forEach(function (chip) {
            chip.classList.remove('mg-chip--active');
            chip.disabled = disabled;
        });
        F.setText('fhSegMoriskyResultado', 'Resultado Morisky-Green: pendiente de completar');
        var result = byId('fhSegMoriskyResultado');
        if (result) result.classList.remove('mg-result--high', 'mg-result--medium', 'mg-result--low');
    }

    function readVisibleLineState() {
        var state = { controls: {}, morisky: {} };
        LINE_CONTROL_IDS.forEach(function (id) { state.controls[id] = fv(id); });
        document.querySelectorAll('.mg-chip--active').forEach(function (chip) {
            state.morisky[chip.getAttribute('data-mg-name')] = chip.getAttribute('data-mg-value');
        });
        return state;
    }

    /* Tramo E2: el clínico tocó el control; los cambios hechos por código
       (restitución del editor, arranque de demo) no marcan nada. */
    var suppressRecordedMarks = false;
    var VISIT_RECORDED_CONTROL_IDS = ['fhSegCambiaNivel', 'fhSegProms', 'fhSegEvaDolorRange', 'fhSegEvaPruritoRange', 'fhSegEvaGlobalRange'];
    var LINE_RECORDED_CONTROL_IDS = ['fhSegDispensado', 'fhSegTipoRelacionTerapia', 'fhSegOptimiza', 'fhSegSuspension', 'fhSegNuevaPauta'];

    function recordControlMark(event) {
        if (suppressRecordedMarks || !currentFollowupVisit) return;
        var target = event && event.target;
        if (!target || target.nodeType !== 1 || typeof target.getAttribute !== 'function') return;
        // Responder cualquier pregunta DLQI acredita valores recogidos.
        if (target.getAttribute('data-dlqi-q') !== null) {
            currentFollowupVisit.recorded_controls = currentFollowupVisit.recorded_controls || {};
            currentFollowupVisit.recorded_controls.fhSegProms = true;
            return;
        }
        var id = target.id || '';
        if (!id) return;
        if (LINE_RECORDED_CONTROL_IDS.indexOf(id) !== -1) {
            var editing = currentFollowupVisit.editing_line_id;
            if (!editing) return;
            currentFollowupVisit.line_recorded = currentFollowupVisit.line_recorded || {};
            var marks = currentFollowupVisit.line_recorded[editing] || {};
            marks[id] = !!target.value;
            currentFollowupVisit.line_recorded[editing] = marks;
            return;
        }
        if (VISIT_RECORDED_CONTROL_IDS.indexOf(id) === -1) return;
        currentFollowupVisit.recorded_controls = currentFollowupVisit.recorded_controls || {};
        currentFollowupVisit.recorded_controls[id] = target.value !== '';
        // Mover una EVA acredita también valores recogidos para los PROMs.
        if (id === 'fhSegEvaDolorRange' || id === 'fhSegEvaPruritoRange' || id === 'fhSegEvaGlobalRange') {
            currentFollowupVisit.recorded_controls.fhSegProms = true;
        }
    }

    document.addEventListener('input', recordControlMark);
    document.addEventListener('change', recordControlMark);

    function lineStateIsDirty(state, lineId) {
        if (lineId && currentFollowupVisit && currentFollowupVisit.line_recorded &&
            Object.keys(currentFollowupVisit.line_recorded[lineId] || {}).length > 0) return true;
        return !!state && (LINE_CONTROL_IDS.some(function (id) {
            return String((state.controls || {})[id] == null ? LINE_CONTROL_DEFAULTS[id] : state.controls[id]) !== LINE_CONTROL_DEFAULTS[id];
        }) || Object.keys(state.morisky || {}).length > 0);
    }

    function isLineDispensed(lineId) {
        return !!currentFollowupVisit && currentFollowupVisit.dispensed_line_ids.indexOf(lineId) >= 0;
    }

    function setLineDispensed(lineId, dispensed) {
        if (!currentFollowupVisit || currentFollowupVisit.selected_line_ids.indexOf(lineId) < 0) return false;
        var line = currentBiologicLines.find(function (item) { return item.linea_id === lineId && item.estado_linea === 'active'; });
        if (!line) return false;
        var ids = currentFollowupVisit.dispensed_line_ids;
        var index = ids.indexOf(lineId);
        if (dispensed && index < 0) ids.push(lineId);
        if (!dispensed && index >= 0) ids.splice(index, 1);
        restoreDispensedControl();
        updateExportInterlock();
        return true;
    }

    function restoreDispensedControl() {
        var control = byId('fhSegDispensado');
        if (!control) return;
        var editing = currentFollowupVisit && currentFollowupVisit.editing_line_id;
        control.disabled = !editing;
        control.value = editing ? (isLineDispensed(editing) ? 'si' : currentFollowupVisit.line_recorded?.[editing]?.fhSegDispensado ? 'no' : '') : '';
    }

    function captureEditingLineState() {
        if (currentFollowupVisit && currentFollowupVisit.editing_line_id) {
            currentFollowupVisit.line_state[currentFollowupVisit.editing_line_id] = readVisibleLineState();
        }
    }

    function restoreEditingLineState() {
        var editing = currentFollowupVisit && currentFollowupVisit.editing_line_id;
        var state = editing && currentFollowupVisit.line_state[editing] || { controls: {}, morisky: {} };
        LINE_CONTROL_IDS.forEach(function (id) {
            var el = byId(id);
            if (!el) return;
            el.disabled = !editing;
            el.value = editing
                ? (Object.prototype.hasOwnProperty.call(state.controls, id) ? state.controls[id] : LINE_CONTROL_DEFAULTS[id])
                : '';
        });
        clearMoriskyControls(!editing);
        if (editing) {
            document.querySelectorAll('.mg-chip').forEach(function (chip) {
                chip.disabled = false;
                if (state.morisky[chip.getAttribute('data-mg-name')] === chip.getAttribute('data-mg-value')) chip.classList.add('mg-chip--active');
            });
            updateMorisky();
        }
        var help = byId('fhSegLineEditorHelp');
        if (help) help.classList.toggle('hidden', !!editing);
        restoreDispensedControl();
        suppressRecordedMarks = true;
        try {
            ['fhSegOptimiza', 'fhSegSuspension', 'fhSegNuevaPauta'].forEach(function (id) {
                var el = byId(id);
                if (editing && el) el.dispatchEvent(new Event('change'));
            });
        } finally {
            suppressRecordedMarks = false;
        }
    }

    function syncEditorOptions() {
        var select = byId('fhSegLineaPrincipal');
        if (!select || !currentFollowupVisit) return;
        F.clearChildren(select);
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleccionar línea...';
        select.appendChild(placeholder);
        currentFollowupVisit.selected_line_ids.forEach(function (lineId) {
            var line = currentBiologicLines.find(function (item) { return item.linea_id === lineId; });
            if (!line) return;
            var option = document.createElement('option');
            option.value = lineId;
            option.textContent = line.nombre_linea || line.nombre_comercial || line.principio_activo || lineId;
            select.appendChild(option);
        });
        select.value = currentFollowupVisit.editing_line_id || '';
    }

    function pendingSegCip() {
        var bound = currentFollowupVisit?.cip || currentSegPatient?.cip;
        return !!bound && String(bound).trim() !== visibleFollowupCip();
    }

    function showPreviousLevels() {
        var hint = byId('fhSegNivelesPrevios');
        if (!hint) return;
        var patient = currentSegPatient;
        var first = patient?.firstVisitData;
        var parts = [];
        if (first?.stratification_level) parts.push('Basal: ' + first.stratification_level + ' (' + (first.first_visit_date || 'sin fecha') + ')');
        var events = window.FarmaciaDataImports?.getBridgeReadModel?.()?.events || [];
        var reviews = events.filter(function (e) {
            return patient?.patient_id && e.patient_id === patient.patient_id && e.event_type === 'pharmacy_followup';
        }).map(function (e) { return e.rows[0]?.canonical_row; }).filter(function (row) {
            return row?.stratification_review_status === 'yes' && row.visit_date;
        });
        var latest = reviews.map(function (row) { return row.visit_date; }).sort().pop();
        if (latest) {
            var levels = new Set(reviews.filter(function (row) { return row.visit_date === latest; }).map(function (row) { return row.new_stratification_level; }));
            parts.push('Último cambio (' + latest + '): ' + (levels.size > 1 ? 'Revisar niveles de esa fecha' : Array.from(levels)[0] || 'No consta'));
        }
        hint.textContent = parts.join(' · ');
        hint.hidden = !parts.length;
    }

    function syncSegIdentity() {
        if (!pendingSegCip()) showPreviousLevels();
        var warning = byId('fhSegCambioCip');
        if (warning) {
            var pending = pendingSegCip();
            warning.hidden = !pending;
            var fields = '#modTratamientoPrincipal > .nx-formulario:first-of-type > .nx-campo:not(:first-child), #fhSegCambioCip ~ *, #modTratamientoPrincipal ~ section';
            document.querySelectorAll(fields).forEach(function (el) {
                if (pending && !el.hidden) {
                    el.dataset.segCipHidden = '1';
                    el.hidden = true;
                } else if (!pending && el.dataset.segCipHidden) {
                    el.hidden = false;
                    delete el.dataset.segCipHidden;
                }
            });
        }
        updateExportInterlock();
        updateFollowupBridgeRawExportAvailability();
    }

    // Regla pura compartida por los controles de copia y de exportación Excel.
    function validarControlesLinea(c) {
        var movement = c.fhSegTipoRelacionTerapia;
        var opt = c.fhSegOptimiza;
        var stop = c.fhSegSuspension;
        var conflict = (movement === 'sin_cambios' && (stop === 'Sí' || opt === 'Sí')) ||
            (movement === 'suspension' && (stop === 'No' || opt === 'Sí')) ||
            (movement === 'optimizacion' && (opt === 'No' || stop === 'Sí')) ||
            (opt === 'Sí' && stop === 'Sí');
        var details = (opt !== 'Sí' && (c.fhSegNuevaDosis || c.fhSegNuevaPauta || c.fhSegNuevaPautaOtro || followupRecordedReason(c.fhSegMotivoOpt))) ||
            (stop !== 'Sí' && followupRecordedReason(c.fhSegMotivoSusp));
        if (!conflict && !details) return '';
        return (conflict ? 'El movimiento, la optimización y la suspensión se contradicen.' :
                    'Quedan detalles de una decisión anterior. Vuelve a abrirla para revisarlos o retirarlos.');
    }

    // Contrastar cada línea, sin elegir una respuesta por el profesional.
    function desdeRespuestaRenovacion() {
        return typeof window !== 'undefined' && /[?&]entrada=renovacion(?:&|$)/.test(window.location?.search || '');
    }

    function segLineConflict() {
        var visit = currentFollowupVisit;
        if (!visit || !visit.selected_line_ids) return '';
        for (var index = 0; index < visit.selected_line_ids.length; index++) {
            var id = visit.selected_line_ids[index];
            var c = id === visit.editing_line_id ? readVisibleLineState().controls : visit.line_state?.[id]?.controls || {};
            var issue = validarControlesLinea(c);
            if (!issue && (c.fhSegSuspension === 'Sí' || c.fhSegTipoRelacionTerapia === 'suspension') &&
                desdeRespuestaRenovacion()) {
                const fecha = byId('fhSegFecha')?.value;
                if (c.fhSegSuspension !== 'Sí' || !visit.act_date_recorded || !fecha || fecha > new Date().toLocaleDateString('sv-SE') ||
                    !followupRecordedReason(c.fhSegMotivoSusp) || c.fhSegMotivoSusp === 'No aplica') {
                    issue = 'Confirma la suspensión, registra la fecha en Fecha seguimiento y selecciona un motivo válido.';
                }
            }
            if (issue) {
                var line = currentBiologicLines.find(function (l) { return l.linea_id === id; });
                return 'Revisa la línea ' + (line?.farmaco_nombre || line?.nombre_linea || id) + '. ' +
                    issue;
            }
        }
        return '';
    }

    function syncSegDecisions() {
        updateExportInterlock();
        updateFollowupBridgeRawExportAvailability();
    }

    function updateExportInterlock() {
        var count = currentFollowupVisit ? currentFollowupVisit.selected_line_ids.length : 0;
        var jara = byId('fhSegExportTxt');
        var pending = pendingSegCip();
        var conflict = pending ? '' : segLineConflict();
        var notice = byId('fhSegConflicto');
        if (notice) {
            notice.textContent = conflict;
            notice.hidden = !conflict;
        }
        if (jara) jara.disabled = count < 1 || pending || !!conflict;
    }

    function setEditingLine(lineId) {
        if (!currentFollowupVisit) return null;
        captureEditingLineState();
        currentFollowupVisit.editing_line_id = currentFollowupVisit.selected_line_ids.indexOf(lineId) >= 0 ? lineId : '';
        syncEditorOptions();
        restoreEditingLineState();
        applySelectedBiologicLine();
        document.querySelectorAll('#fhSegLineCards .fh30-card-open').forEach(function (button) {
            button.setAttribute('aria-current', String(button.dataset.lineId === currentFollowupVisit.editing_line_id));
        });
        return getCurrentSelectedLine();
    }

    function toggleBiologicLineSelection(lineId, selected) {
        if (!currentFollowupVisit) return false;
        var line = currentBiologicLines.find(function (item) { return item.linea_id === lineId; });
        if (!line || line.estado_linea !== 'active') return false;
        var ids = currentFollowupVisit.selected_line_ids;
        var index = ids.indexOf(lineId);
        captureEditingLineState();
        if (selected && index < 0) {
            ids.push(lineId);
            if (!currentFollowupVisit.editing_line_id && ids.length === 1) currentFollowupVisit.editing_line_id = lineId;
        } else if (!selected && index >= 0) {
            if ((lineStateIsDirty(currentFollowupVisit.line_state[lineId], lineId) || isLineDispensed(lineId)) && !window.confirm(LINE_DISCARD_MESSAGE)) {
                renderBiologicLineCards();
                return false;
            }
            ids.splice(index, 1);
            currentFollowupVisit.dispensed_line_ids = currentFollowupVisit.dispensed_line_ids.filter(function (id) { return id !== lineId; });
            delete currentFollowupVisit.line_state[lineId];
            if (currentFollowupVisit.line_recorded) delete currentFollowupVisit.line_recorded[lineId];
            if (currentFollowupVisit.editing_line_id === lineId) currentFollowupVisit.editing_line_id = ids.length === 1 ? ids[0] : '';
        }
        syncEditorOptions();
        renderBiologicLineCards();
        restoreEditingLineState();
        applySelectedBiologicLine();
        updateExportInterlock();
        updateFollowupBridgeRawExportAvailability();
        return true;
    }

    function createFollowupOtherDrug() {
        followupOtherDrugSeq += 1;
        return {
            uid: 'seg-other-' + followupOtherDrugSeq,
            relationType: FOLLOWUP_RELATION_OPTIONS[0],
            farmaco: '',
            principioActivo: '',
            dosis: '',
            presentacion: '',
            via: '',
            pauta: '',
            pautaCodigo: '',
            pautaOtro: '',
            codigoNacional: '',
            nregistro: '',
            selectedDrugId: '',
            origenCatalogo: '',
            sourceType: '',
            fechaInicio: '',
            fechaFin: '',
            motivo: '',
            line_id: '',
            treatment_id: ''
        };
    }

    // #871 A3: un «otro fármaco» ACTIVO (línea existente o concomitante) es la
    // misma entidad que el primer fármaco: una línea de ESTA visita. La línea
    // es una proyección sincronizada de lo que el clínico escribió; nunca se
    // infiere pauta, dosis, vía ni fecha de inicio.
    function followupOtherDrugIsActiveLine(drug) {
        if (!drug) return false;
        return drug.relationType === 'Tratamiento activo previo / línea existente' ||
            drug.relationType === 'Concomitante';
    }

    function followupOtherDrugDisplayName(drug) {
        return drug ? firstNonEmpty(drug.farmaco, drug.principioActivo) : '';
    }

    function applyOtherDrugLineFields(line, drug) {
        var display = followupOtherDrugDisplayName(drug);
        line.farmaco_nombre = drug.farmaco || '';
        line.principio_activo = drug.principioActivo || '';
        line.presentacion = drug.presentacion || '';
        line.dosis_texto = drug.dosis || '';
        line.via = drug.via || '';
        line.pauta_label = drug.pauta || '';
        line.pauta_codigo = drug.pautaCodigo || '';
        line.pauta_otro_texto = drug.pautaOtro || '';
        line.codigo_nacional = drug.codigoNacional || '';
        line.nregistro = drug.nregistro || '';
        line.selected_drug_id = drug.selectedDrugId || '';
        line.source_type = drug.sourceType || '';
        line.nombre_linea = display;
        line.nombre_comercial = drug.farmaco || '';
        line.fuente = 'seguimiento_otro_farmaco';
        line.candidate_explicit = true;
        return display;
    }

    function createOtherDrugLine(drug) {
        if (!drug.line_id) {
            var identity = followupSessionLineIdentity(currentBiologicLines);
            drug.line_id = identity.lineId;
            drug.treatment_id = identity.treatmentId;
        }
        var line = normalizeBiologicLine({
            linea_id: drug.line_id,
            tratamiento_id_principal: drug.treatment_id || '',
            farmaco_nombre: drug.farmaco || '',
            principio_activo: drug.principioActivo || '',
            presentacion: drug.presentacion || '',
            dosis_texto: drug.dosis || '',
            via: drug.via || '',
            pauta_label: drug.pauta || '',
            pauta_codigo: drug.pautaCodigo || '',
            pauta_otro_texto: drug.pautaOtro || '',
            codigo_nacional: drug.codigoNacional || '',
            nregistro: drug.nregistro || '',
            selected_drug_id: drug.selectedDrugId || '',
            source_type: drug.sourceType || '',
            fuente: 'seguimiento_otro_farmaco',
            candidate_explicit: true
        }, { cip: currentFollowupVisit.cip }, { estado_linea: 'active', tipo_relacion: 'additional' });
        line.session_new = true;
        line.other_uid = drug.uid;
        applyOtherDrugLineFields(line, drug);
        return line;
    }

    function findProjectedOtherDrugLine(drug) {
        if (!drug || !drug.line_id) return null;
        for (var i = 0; i < currentBiologicLines.length; i += 1) {
            if (currentBiologicLines[i].linea_id === drug.line_id) return currentBiologicLines[i];
        }
        return null;
    }

    function removeOtherDrugLine(drug) {
        var line = findProjectedOtherDrugLine(drug);
        if (!line || !currentFollowupVisit) return true;
        var lineId = line.linea_id;
        if (currentFollowupVisit.selected_line_ids.indexOf(lineId) >= 0 &&
            toggleBiologicLineSelection(lineId, false) === false) {
            return false;
        }
        currentBiologicLines = currentBiologicLines.filter(function (item) { return item.linea_id !== lineId; });
        currentFollowupVisit.dispensed_line_ids = currentFollowupVisit.dispensed_line_ids.filter(function (id) { return id !== lineId; });
        delete currentFollowupVisit.line_state[lineId];
        if (currentFollowupVisit.line_recorded) delete currentFollowupVisit.line_recorded[lineId];
        if (currentFollowupVisit.editing_line_id === lineId) currentFollowupVisit.editing_line_id = '';
        // Desmarcar la línea ya repintó la lista antes de retirarla del
        // modelo: hay que volver a pintar para que la tarjeta desaparezca.
        renderBiologicLineCards();
        syncEditorOptions();
        return true;
    }

    function syncOtherDrugLines() {
        if (!currentFollowupVisit) return false;
        var structural = false;
        followupOtherDrugs.forEach(function (drug) {
            var active = followupOtherDrugIsActiveLine(drug);
            var line = findProjectedOtherDrugLine(drug);
            if (active && !line) {
                if (!followupOtherDrugDisplayName(drug)) return;
                var created = createOtherDrugLine(drug);
                currentBiologicLines.push(created);
                toggleBiologicLineSelection(created.linea_id, true);
                structural = true;
                return;
            }
            if (!active) {
                if (line && removeOtherDrugLine(drug) !== false) structural = true;
                return;
            }
            if (line) {
                var previousName = line.nombre_linea || '';
                if (applyOtherDrugLineFields(line, drug) !== previousName) structural = true;
            }
        });
        if (structural) {
            renderBiologicLineCards();
            syncEditorOptions();
            updateSuspectDrugSelector();
            updateFollowupBridgeRawExportAvailability();
        }
        // El panel «Tratamiento actual» refleja la línea seleccionada: si es la
        // de un otro fármaco, se repinta con lo recién editado (dosis, vía, pauta).
        var selectedLine = getCurrentSelectedLine();
        if (selectedLine && selectedLine.other_uid) applySelectedBiologicLine();
        return structural;
    }

    function followupEmptyState() {
        var empty = byId('segOtrosFarmacosEmpty');
        if (empty) empty.classList.toggle('hidden', followupOtherDrugs.length > 0);
    }

    // La identidad de un tratamiento relacionado no puede cambiar detrás
    // de una sospecha ya declarada expresamente en una ficha EA. Requiere
    // desvincularlo antes de sustituir nombre o identificadores de fármaco.
    function hasEaEpisodeSuspectForLine(lineId) {
        if (!lineId) return false;
        return eaEventsCollection().some(function (event) {
            return Array.isArray(event.suspect_ids) && event.suspect_ids.indexOf('line:' + lineId) >= 0;
        });
    }

    function hasEaEpisodeSuspectForOtherDrug(uid) {
        var drug = followupOtherDrugs.find(function (item) { return item.uid === uid; });
        var suspectIds = ['other:' + uid];
        // #871 A3: un fármaco activo proyectado es sospechoso por su línea.
        if (drug && drug.line_id && hasEaEpisodeSuspectForLine(drug.line_id)) return true;
        return eaEventsCollection().some(function (event) {
            return Array.isArray(event.suspect_ids) && suspectIds.some(function (suspectId) {
                return event.suspect_ids.indexOf(suspectId) >= 0;
            });
        });
    }

    function blockRelatedDrugIdentityChange(uid) {
        if (!hasEaEpisodeSuspectForOtherDrug(uid)) return false;
        window.alert('Este medicamento está marcado como sospechoso en una ficha EA. Desvincúlelo antes de cambiar su identidad o seleccionar otro medicamento.');
        return true;
    }

    function updateFollowupOtherDrug(uid, key, value) {
        var drug = followupOtherDrugs.find(function (item) { return item.uid === uid; });
        // #871 A3: cambiar entre activo y no activo crea o retira la línea de
        // la visita. Detrás de una sospecha explícita el tipo no se puede
        // cambiar, y perder una línea con datos exige confirmación: en ambos
        // casos se restaura la lista visible sin mutar nada.
        if (drug && key === 'relationType' &&
            followupOtherDrugIsActiveLine(drug) !== followupOtherDrugIsActiveLine({ relationType: value })) {
            if (hasEaEpisodeSuspectForOtherDrug(uid)) {
                window.alert('Este medicamento está marcado como sospechoso en una ficha EA. Desvincúlelo antes de cambiar su tipo.');
                renderFollowupOtherDrugs();
                return false;
            }
            if (!followupOtherDrugIsActiveLine({ relationType: value }) && removeOtherDrugLine(drug) === false) {
                renderFollowupOtherDrugs();
                return false;
            }
        }
        // Solo los campos de identidad del fármaco quedan bloqueados detrás de
        // una sospecha explícita; dosis, vía, pauta y demás datos no
        // identitarios permanecen editables.
        var identityField = ['farmaco', 'principioActivo', 'selectedDrugId', 'codigoNacional', 'nregistro', 'sourceType'].indexOf(key) >= 0;
        if (drug && identityField && String(drug[key] || '') !== String(value || '') && blockRelatedDrugIdentityChange(uid)) {
            // El evento input ya modificó visualmente el campo: revertirlo
            // para que interfaz y modelo clínico permanezcan coherentes.
            var control = document.querySelector('[data-uid="' + uid + '"][data-field="' + key + '"]');
            if (control) control.value = drug[key] || '';
            return false;
        }
        followupOtherDrugs = followupOtherDrugs.map(function (item) {
            if (item.uid === uid) {
                item[key] = value;
                // Tramo 2a: dosis, vía y pauta tocadas por el clínico son
                // «datos escritos» para la política de reemplazo. Nunca se
                // marca al pintar ni al aplicar el catálogo.
                if (['dosis', 'via', 'pauta', 'pautaCodigo', 'pautaOtro'].indexOf(key) >= 0) item.written_by_hand = true;
            }
            return item;
        });
        updateSuspectDrugSelector();
        syncOtherDrugLines();
        return true;
    }

    function buildFollowupField(labelText, control) {
        var group = createElement('div', 'nx-campo');
        var label = createElement('label', 'nx-campo__etiqueta', labelText);
        group.appendChild(label);
        group.appendChild(control);
        return group;
    }

    function buildPautaSelectForOtherDrug(drug) {
        var pautaOptions = [];
        if (P && typeof P.getPautaOptions === 'function') {
            pautaOptions = P.getPautaOptions();
        }
        var select = buildSelectControl(pautaOptions, drug.pautaCodigo, 'Seleccionar...');
        var otroInput = createElement('input', 'nx-campo__control hidden');
        otroInput.type = 'text';
        otroInput.value = drug.pautaOtro || '';
        otroInput.placeholder = 'Especificar otra pauta';
        otroInput.setAttribute('data-field', 'pautaOtro');
        otroInput.setAttribute('data-uid', drug.uid);
        otroInput.addEventListener('input', function () {
            updateFollowupOtherDrug(drug.uid, 'pautaOtro', this.value);
        });
        select.addEventListener('change', function () {
            var isOtro = this.value === 'OTRO';
            otroInput.classList.toggle('hidden', !isOtro);
            if (!isOtro) {
                otroInput.value = '';
                updateFollowupOtherDrug(drug.uid, 'pautaOtro', '');
            }
            updateFollowupOtherDrug(drug.uid, 'pautaCodigo', this.value);
            var label = '';
            if (this.value && P && typeof P.getPautaByCodigo === 'function') {
                var pautaObj = P.getPautaByCodigo(this.value);
                if (pautaObj) label = pautaObj.pauta_label || '';
            }
            updateFollowupOtherDrug(drug.uid, 'pauta', label);
        });
        if (drug.pautaCodigo === 'OTRO') {
            otroInput.classList.remove('hidden');
        }
        var wrapper = createElement('div', 'other-drug-pauta-wrapper');
        wrapper.appendChild(select);
        wrapper.appendChild(otroInput);
        return wrapper;
    }

    function deleteFollowupOtherDrug(uid) {
        var drug = followupOtherDrugs.find(function (item) { return item.uid === uid; });
        if (!drug) return false;
        var suspectId = 'other:' + uid;
        // No destruir el medicamento origen de una sospecha aún vinculada en
        // una ficha EA: exigir desvinculación explícita antes de eliminarlo.
        if (hasEaEpisodeSuspectForOtherDrug(uid)) {
            window.alert('Medicamento marcado como sospechoso en una ficha EA. Desvincúlelo en esa ficha antes de eliminarlo.');
            return false;
        }
        var linked = currentFollowupVisit && (currentFollowupVisit.adverse_event.suspect_ids.indexOf(suspectId) >= 0 || currentFollowupVisit.causality_by_suspect[suspectId]);
        if (linked && !window.confirm(RELATED_DISCARD_MESSAGE)) return false;
        // #871 A3: retirar la línea proyectada antes de eliminar el fármaco y
        // no borrar nada si el clínico no confirma la pérdida de sus datos.
        if (removeOtherDrugLine(drug) === false) return false;
        var C = getCatalog();
        if (C && C.clearSnapshot) C.clearSnapshot(followupCatalogContext('', uid));
        followupOtherDrugs = followupOtherDrugs.filter(function (item) { return item.uid !== uid; });
        removeSuspectData(suspectId);
        renderFollowupOtherDrugs(); updateSuspectDrugSelector();
        return true;
    }

    function fichaButton(readIdentity) {
        const button = createElement('button', 'nx-boton nx-boton--secundario', 'Ver ficha de fármaco');
        button.type = 'button';
        button.setAttribute('aria-haspopup', 'dialog');
        button.setAttribute('aria-controls', 'fhFicha');
        button.addEventListener('click', function () {
            document.dispatchEvent(new CustomEvent('farmacia:consultar-ficha', {detail: readIdentity()}));
        });
        return button;
    }

    function renderFollowupOtherDrugRow(drug) {
        var card = createElement('section', 'other-drug-card');
        var header = createElement('div', 'other-drug-card__header');
        header.appendChild(createElement('h4', 'other-drug-card__title', 'Tratamiento relacionado'));
        var removeBtn = createElement('button', 'btn btn-outline btn-remove-drug', 'Eliminar');
        removeBtn.type = 'button';
        removeBtn.addEventListener('click', function () { deleteFollowupOtherDrug(drug.uid); });
        header.appendChild(removeBtn);
        card.appendChild(header);

        var grid = createElement('div', 'nx-formulario other-drug-card__grid');
        var relationSelect = buildSelectControl(FOLLOWUP_RELATION_OPTIONS, drug.relationType);
        relationSelect.addEventListener('change', function () { updateFollowupOtherDrug(drug.uid, 'relationType', this.value); });
        grid.appendChild(buildFollowupField('Tipo de relación', relationSelect));

        var farmacoInput = createElement('input', 'nx-campo__control js-cima-autocomplete');
        farmacoInput.type = 'text';
        farmacoInput.value = drug.farmaco || '';
        farmacoInput.setAttribute('data-field', 'farmaco');
        farmacoInput.setAttribute('data-uid', drug.uid);
        farmacoInput.setAttribute('autocomplete', 'off');
        farmacoInput.addEventListener('input', function () { updateFollowupOtherDrug(drug.uid, 'farmaco', this.value); });
        var autocompleteWrapper = createElement('div', 'autocomplete-wrapper');
        autocompleteWrapper.id = drug.uid + '-autocomplete-wrapper';
        autocompleteWrapper.appendChild(farmacoInput);
        var autocompleteDropdown = createElement('div', 'autocomplete-dropdown hidden');
        autocompleteDropdown.id = drug.uid + '-dropdown';
        autocompleteWrapper.appendChild(autocompleteDropdown);
        grid.appendChild(buildFollowupField('Fármaco', autocompleteWrapper));

        [
            { key: 'principioActivo', label: 'Principio activo', type: 'text' },
            { key: 'dosis', label: 'Dosis', type: 'text' },
            { key: 'presentacion', label: 'Presentación', type: 'text' }
        ].forEach(function (field) {
            var input = createElement('input', 'nx-campo__control');
            input.type = field.type;
            input.value = drug[field.key] || '';
            input.setAttribute('data-field', field.key);
            input.setAttribute('data-uid', drug.uid);
            input.addEventListener('input', function () { updateFollowupOtherDrug(drug.uid, field.key, this.value); });
            grid.appendChild(buildFollowupField(field.label, input));
        });

        var viaSelect = buildSelectControl([
            { value: 'SC', label: 'SC' },
            { value: 'IV', label: 'IV' },
            { value: 'Oral', label: 'Oral' },
            { value: 'IM', label: 'IM' },
            { value: 'Otra', label: 'Otra' }
        ], mapRouteToSelect(drug.via), 'Seleccionar…');
        viaSelect.setAttribute('data-field', 'via');
        viaSelect.setAttribute('data-uid', drug.uid);
        viaSelect.addEventListener('change', function () { updateFollowupOtherDrug(drug.uid, 'via', this.value); });
        grid.appendChild(buildFollowupField('Vía', viaSelect));

        var pautaWrapper = buildPautaSelectForOtherDrug(drug);
        grid.appendChild(buildFollowupField('Pauta', pautaWrapper));

        [
            { key: 'codigoNacional', label: 'Cód. Nacional', type: 'text' },
            { key: 'nregistro', label: 'Nº Registro', type: 'text' }
        ].forEach(function (field) {
            var input = createElement('input', 'nx-campo__control');
            input.type = field.type;
            input.value = drug[field.key] || '';
            input.setAttribute('data-field', field.key);
            input.setAttribute('data-uid', drug.uid);
            input.addEventListener('input', function () { updateFollowupOtherDrug(drug.uid, field.key, this.value); });
            grid.appendChild(buildFollowupField(field.label, input));
        });

        var origenInput = createElement('input', 'nx-campo__control');
        origenInput.type = 'text';
        origenInput.value = drug.origenCatalogo || '';
        origenInput.setAttribute('data-field', 'origenCatalogo');
        origenInput.setAttribute('data-uid', drug.uid);
        origenInput.addEventListener('input', function () { updateFollowupOtherDrug(drug.uid, 'origenCatalogo', this.value); });
        grid.appendChild(buildFollowupField('Origen catálogo', origenInput));

        [
            { key: 'fechaInicio', label: 'Fecha inicio', type: 'date' },
            { key: 'fechaFin', label: 'Fecha fin', type: 'date' },
            { key: 'motivo', label: 'Motivo/contexto', type: 'text' }
        ].forEach(function (field) {
            var input = createElement('input', 'nx-campo__control');
            input.type = field.type;
            input.value = drug[field.key] || '';
            input.setAttribute('data-field', field.key);
            input.setAttribute('data-uid', drug.uid);
            input.addEventListener('input', function () { updateFollowupOtherDrug(drug.uid, field.key, this.value); });
            grid.appendChild(buildFollowupField(field.label, input));
        });

        card.appendChild(grid);
        card.appendChild(fichaButton(() => ({
            name: drug.farmaco, code: drug.codigoNacional, registration: drug.nregistro
        })));
        return card;
    }

    function renderFollowupOtherDrugs() {
        var list = byId('segOtrosFarmacosList');
        if (!list) return;
        F.clearChildren(list);
        followupOtherDrugs.forEach(function (drug) {
            list.appendChild(renderFollowupOtherDrugRow(drug));
        });
        followupOtherDrugs.forEach(function (drug) {
            initOtherDrugAutocomplete(drug.uid);
        });
        followupEmptyState();
    }

    function initOtherDrugAutocomplete(uid) {
        var input = document.querySelector('input[data-uid="' + uid + '"].js-cima-autocomplete');
        if (!input) return;
        var dropdownId = uid + '-dropdown';
        // Sin widget (checks de Node con DOM de mentira) no se engancha nada.
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (DrugAutocomplete && typeof DrugAutocomplete.attach === 'function') {
            DrugAutocomplete.attach({
                input: input,
                dropdown: document.getElementById(dropdownId),
                getCatalog: getCatalog,
                onSelect: function (d) { applyCatalogSelectionToOtherDrug(uid, d); },
                maxResults: 15
            });
        }
    }

    function setOtherDrugField(uid, key, value) {
        updateFollowupOtherDrug(uid, key, value);
        var input = document.querySelector('[data-uid="' + uid + '"][data-field="' + key + '"]');
        if (input) {
            if (input.tagName === 'SELECT') {
                input.value = value || '';
            } else {
                input.value = value || '';
            }
        }
    }

    function mergeRelatedTreatmentCatalogIdentity(existing, d, previous) {
        existing = existing || {};
        d = d || {};
        var helper = getTreatmentHelper();
        var sourceType = String(d.source_type || '').toUpperCase();
        var origenLabel = '';
        if (sourceType === 'CIMA') origenLabel = 'CIMA';
        else if (sourceType === 'LOCAL') origenLabel = 'Local Especial';
        else if (sourceType === 'LOCAL_PENDIENTE_DEMO') origenLabel = 'Demo/local pendiente';
        else origenLabel = d.source_type || 'Demo';

        var reconciled = helper && typeof helper.reconcileCatalogSelection === 'function'
            ? helper.reconcileCatalogSelection({
                farmaco_nombre: existing.farmaco,
                principio_activo: existing.principioActivo,
                presentacion: existing.presentacion,
                dosis_texto: existing.dosis,
                via: existing.via,
                codigo_nacional: existing.codigoNacional,
                nregistro: existing.nregistro
            }, previous, d, 'seguimiento.relacionado:' + existing.uid)
            : { values: {}, proposal_values: {} };
        var catalog = getCatalog();
        var relatedViaValue = reconciled.values.via || '';
        if (catalog && typeof catalog.mapCatalogViaToSelect === 'function') relatedViaValue = catalog.mapCatalogViaToSelect(relatedViaValue);
        else if (helper && typeof helper.mapViaToSelect === 'function') relatedViaValue = helper.mapViaToSelect(relatedViaValue);
        reconciled.values.via = relatedViaValue;
        if (Object.prototype.hasOwnProperty.call(reconciled.proposal_values, 'via')) reconciled.proposal_values.via = relatedViaValue;
        return {
            values: {
                farmaco: reconciled.values.farmaco_nombre || '',
                principioActivo: reconciled.values.principio_activo || '',
                presentacion: reconciled.values.presentacion || '',
                dosis: reconciled.values.dosis_texto || '',
                via: reconciled.values.via || '',
                codigoNacional: reconciled.values.codigo_nacional || '',
                nregistro: reconciled.values.nregistro || '',
                selectedDrugId: reconciled.values.selected_drug_id || '',
                origenCatalogo: origenLabel,
                sourceType: sourceType
            },
            proposal_values: reconciled.proposal_values
        };
    }

    function applyCatalogSelectionToOtherDrug(uid, d) {
        var existing = followupOtherDrugs.find(function (drug) { return drug.uid === uid; });
        if (!existing || !d) return;
        // Elegir otra entrada de catálogo mutaría la identidad de la misma
        // referencia other:uid. No trasladar automáticamente la sospecha.
        if (blockRelatedDrugIdentityChange(uid)) return false;
        var C = getCatalog();
        if (C && C.isConcreteCatalogSelection && !C.isConcreteCatalogSelection(d)) return;
        var context = followupCatalogContext('', uid);
        var contextValid = !C || typeof C.snapshotContextKey !== 'function' || Boolean(C.snapshotContextKey(context));
        // Tramo 2a: política común solo cuando el fármaco ya tiene identidad
        // de catálogo (selectedDrugId o codigoNacional); la primera elección
        // se aplica directamente, con la guarda EA de arriba como hoy. Sin
        // widget (checks de Node con DOM de mentira) no hay política.
        var replacedViaPolicy = false;
        if (existing.selectedDrugId || existing.codigoNacional) {
            var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
            if (DrugAutocomplete && typeof DrugAutocomplete.confirmReplacement === 'function') {
                captureEditingLineState();
                var decision = DrugAutocomplete.confirmReplacement({
                    eaSuspect: hasEaEpisodeSuspectForOtherDrug(uid),
                    dispensed: !!(existing.line_id && isLineDispensed(existing.line_id)),
                    writtenData: existing.written_by_hand === true ||
                        !!(existing.line_id && lineStateIsDirty(currentFollowupVisit ? currentFollowupVisit.line_state[existing.line_id] : null, existing.line_id))
                });
                if (!decision) {
                    renderFollowupOtherDrugs();
                    return false;
                }
                // Reemplazo aceptado: lo escrito a mano se borra antes de
                // reconciliar (solo queda la propuesta del catálogo) y se
                // descartan los datos de la visita de su línea. La línea
                // conserva su line_id; relación, fechas y motivo se conservan.
                existing.dosis = '';
                existing.via = '';
                existing.pauta = '';
                existing.pautaCodigo = '';
                existing.pautaOtro = '';
                delete existing.written_by_hand;
                if (existing.line_id && currentFollowupVisit) {
                    delete currentFollowupVisit.line_state[existing.line_id];
                    if (currentFollowupVisit.line_recorded) delete currentFollowupVisit.line_recorded[existing.line_id];
                }
                replacedViaPolicy = true;
            }
        }
        var previous = contextValid && C && typeof C.getSnapshot === 'function' ? C.getSnapshot(context) : null;
        var reconciled = mergeRelatedTreatmentCatalogIdentity(existing, d, previous);
        Object.keys(reconciled.values).forEach(function (key) { existing[key] = reconciled.values[key]; });
        Object.keys(reconciled.values).forEach(function (key) {
            var control = document.querySelector('[data-uid="' + uid + '"][data-field="' + key + '"]');
            if (control) control.value = reconciled.values[key] || '';
        });
        if (contextValid && C && typeof C.selectDrug === 'function') C.selectDrug(d, context, reconciled);
        updateSuspectDrugSelector();
        syncOtherDrugLines();
        // Repintar la tarjeta para que se vean los campos vaciados.
        if (replacedViaPolicy) renderFollowupOtherDrugs();
    }

    function addFollowupOtherDrug() {
        followupOtherDrugs.push(createFollowupOtherDrug());
        renderFollowupOtherDrugs();
        updateSuspectDrugSelector();
    }

    function normalizeFollowupDrugCategory(relationType) {
        if (relationType === 'Tratamiento activo previo / línea existente') return 'Tratamiento activo previo';
        if (relationType === 'Biológico previo/histórico') return 'Biológico previo/histórico';
        if (relationType === 'Exposición') return 'Exposición';
        return 'Concomitante';
    }

    function mapOtherDrugToContract(drug) {
        var relation = 'concomitante';
        var estado_linea = 'activo';
        var tipo_movimiento = 'no_aplica';
        if (drug.relationType === 'Tratamiento activo previo / línea existente') {
            relation = 'adicional';
            tipo_movimiento = '';
        } else if (drug.relationType === 'Biológico previo/histórico') {
            relation = 'historico';
            tipo_movimiento = '';
            estado_linea = 'historico';
        } else if (drug.relationType === 'Exposición') {
            relation = 'exposicion';
            tipo_movimiento = '';
            estado_linea = 'no_aplica';
        }
        return {
            tipo_relacion: relation,
            estado_linea: estado_linea,
            tipo_movimiento: tipo_movimiento
        };
    }

    function getRelevantDrugCandidates() {
        var candidates = [];
        var seenIds = {};
        // Añadir todas las líneas biológicas (principales, activas, históricas)
        currentBiologicLines.forEach(function (line) {
            if (!line.linea_id || line.candidate_explicit === false) return;
            var id = 'line:' + line.linea_id;
            if (seenIds[id]) return;
            seenIds[id] = true;
            var cat = 'Biológico no clasificado';
            var linePriority = 6;
            // #871 A3: la línea proyectada de un «otro fármaco» conserva la
            // categoría y la prioridad que ese fármaco tenía como other:<uid>.
            var linkedDrug = null;
            if (line.other_uid) {
                linkedDrug = followupOtherDrugs.find(function (drug) { return drug.uid === line.other_uid; }) || null;
            }
            if (linkedDrug) {
                cat = normalizeFollowupDrugCategory(linkedDrug.relationType);
                linePriority = mapOtherDrugToContract(linkedDrug).tipo_relacion === 'concomitante' ? 3 : 4;
            } else if (line.estado_linea === 'active') {
                cat = 'Biológico activo';
                linePriority = line.es_principal ? 1 : 2;
            } else if (line.estado_linea === 'validated_not_started') {
                cat = 'Biológico validado pendiente de inicio';
                linePriority = 4;
            } else if (line.estado_linea === 'suspended') {
                cat = 'Biológico suspendido';
                linePriority = 5;
            } else if (line.estado_linea === 'completed') {
                cat = 'Biológico finalizado/histórico';
                linePriority = 5;
            }
            var name = line.nombre_linea || line.farmaco_nombre || line.nombre_comercial || line.principio_activo || '';
            candidates.push({
                id: id,
                category: cat,
                label: name ? (name + ' — ' + cat) : 'Tratamiento principal',
                source: 'principal',
                tipo_relacion: line.tipo_relacion || (line.es_principal ? 'principal' : 'historico'),
                prioridad: linePriority
            });
        });
        // Añadir todos los otros fármacos (existentes, concomitantes, históricos, exposiciones)
        followupOtherDrugs.forEach(function (drug) {
            // #871 A3: un fármaco con línea proyectada vigente ya sale como
            // line:<id>; nunca se duplica como other:<uid>.
            if (findProjectedOtherDrugLine(drug)) return;
            var name = drug.farmaco || drug.principioActivo || 'Tratamiento relacionado ' + drug.uid;
            var oid = 'other:' + drug.uid;
            if (seenIds[oid]) return;
            seenIds[oid] = true;
            var contract = mapOtherDrugToContract(drug);
            var category = normalizeFollowupDrugCategory(drug.relationType);
            var p = 5;
            if (contract.tipo_relacion === 'concomitante') p = 3;
            else if (contract.tipo_relacion === 'adicional') p = 4;
            candidates.push({
                id: oid,
                category: category,
                label: name + ' — ' + category,
                source: 'other',
                tipo_relacion: contract.tipo_relacion,
                prioridad: p
            });
        });
        // Ordenar: principal, activos, concomitantes, líneas previas, históricos/exposiciones
        candidates.sort(function (a, b) { return (a.prioridad || 9) - (b.prioridad || 9); });
        return candidates;
    }

    function updateLegacySuspectSummary(candidates) {
        var container = byId('fhSegEaSospechosos');
        if (!container) return;
        F.clearChildren(container);
        var text = 'Sin fármacos relevantes disponibles.';
        if (candidates.length) {
            var marked = currentFollowupVisit ? currentFollowupVisit.adverse_event.suspect_ids : [];
            text = marked.length ? 'Sospechosos marcados: ' + candidates.filter(function (candidate) { return marked.indexOf(candidate.id) >= 0; }).map(function (candidate) { return candidate.label; }).join(' | ') : 'Ningún fármaco marcado como sospechoso.';
        }
        container.appendChild(document.createTextNode(text));
    }

    function updateSuspectDrugSelector() {
        var row = byId('fhSeguimientoEaFarmacoRow');
        var select = byId('fhSeguimientoEaFarmacoSospechoso');
        var list = byId('fhSeguimientoEaSuspectCandidates');
        if (!row || !select || !list || !currentFollowupVisit) return;
        var candidates = getRelevantDrugCandidates();
        var adverse = currentFollowupVisit.adverse_event;
        var previousSuspects = adverse.suspect_ids.slice();
        adverse.suspect_ids = adverse.suspect_ids.filter(function (id) { return candidates.some(function (candidate) { return candidate.id === id; }); });
        previousSuspects.forEach(function (id) { if (adverse.suspect_ids.indexOf(id) < 0) delete currentFollowupVisit.causality_by_suspect[id]; });
        if (previousSuspects.length !== adverse.suspect_ids.length) adverse.causality_editing_id = adverse.suspect_ids.length === 1 ? adverse.suspect_ids[0] : '';
        F.clearChildren(list);
        candidates.forEach(function (candidate) {
            var label = createElement('label', 'ea-suspect-option');
            var checkbox = createElement('input');
            checkbox.type = 'checkbox'; checkbox.value = candidate.id;
            checkbox.checked = adverse.suspect_ids.indexOf(candidate.id) >= 0;
            checkbox.addEventListener('change', function () { toggleEaSuspect(candidate.id, checkbox.checked); });
            label.appendChild(checkbox); label.appendChild(document.createTextNode(candidate.label)); list.appendChild(label);
        });
        F.clearChildren(select);
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleccionar sospechoso...';
        select.appendChild(placeholder);
        candidates.filter(function (candidate) { return adverse.suspect_ids.indexOf(candidate.id) >= 0; }).forEach(function (candidate) {
            var option = document.createElement('option');
            option.value = candidate.id;
            option.textContent = candidate.label;
            select.appendChild(option);
        });
        if (adverse.suspect_ids.indexOf(adverse.causality_editing_id) < 0) adverse.causality_editing_id = '';
        select.value = adverse.causality_editing_id;
        select.disabled = adverse.suspect_ids.length === 0;
        updateLegacySuspectSummary(candidates);
        refreshEaCausalityEditor();
        refreshEaEpisodeSuspects();
        updateExportInterlock();
    }

    // Memoria de la huella de identidad de la fuente EN EL MOMENTO de marcar
    // cada sospechoso por episodio (solo memoria de edición, nunca
    // persistida). La huella cubre TODOS los campos de identidad disponibles
    // de la fuente, no solo su nombre visible.
    var eaSuspectMarkedSources = {};

    function eaSuspectSourceKey(episodeId, suspectId) {
        return episodeId + '|' + suspectId;
    }

    function eaOtherDrugFingerprint(drug) {
        drug = drug || {};
        return JSON.stringify({
            farmaco: drug.farmaco || '',
            principioActivo: drug.principioActivo || '',
            selectedDrugId: drug.selectedDrugId || '',
            codigoNacional: drug.codigoNacional || '',
            nregistro: drug.nregistro || '',
            // Identitario también en updateFollowupOtherDrug: la huella debe
            // cubrirlo para no transferir la sospecha entre orígenes de
            // catálogo distinto con igual nombre.
            sourceType: drug.sourceType || ''
        });
    }

    function eaLineFingerprint(line) {
        line = line || {};
        return JSON.stringify({
            nombre_linea: line.nombre_linea || '',
            farmaco_nombre: line.farmaco_nombre || '',
            nombre_comercial: line.nombre_comercial || '',
            principio_activo: line.principio_activo || '',
            // Identificadores de fuente de la línea (nombres exactos de la
            // fuente; nada que ver con el sourceType de «Otros fármacos»).
            codigo_nacional: line.codigo_nacional || '',
            nregistro: line.nregistro || '',
            source_type: line.source_type || ''
        });
    }

    function eaSuspectSourceFingerprint(suspectId) {
        if (suspectId.indexOf('line:') === 0) {
            var lineId = suspectId.slice('line:'.length);
            var line = currentBiologicLines.find(function (item) { return item.linea_id === lineId; });
            // Fuente realmente ausente (find === undefined): centinela
            // explícito, nunca una huella válida calculada sobre un objeto
            // vacío.
            return line === undefined ? null : eaLineFingerprint(line);
        }
        if (suspectId.indexOf('other:') === 0) {
            var uid = suspectId.slice('other:'.length);
            var drug = followupOtherDrugs.find(function (item) { return item.uid === uid; });
            return drug === undefined ? null : eaOtherDrugFingerprint(drug);
        }
        return '';
    }

    function rememberEaSuspectSource(episodeId, suspectId) {
        eaSuspectMarkedSources[eaSuspectSourceKey(episodeId, suspectId)] = {
            fingerprint: eaSuspectSourceFingerprint(suspectId),
            pending: false
        };
    }

    function forgetEaSuspectSource(episodeId, suspectId) {
        delete eaSuspectMarkedSources[eaSuspectSourceKey(episodeId, suspectId)];
    }

    // Estado PEGAJOSO de la marca: una huella distinta o una fuente perdida
    // degradan la marca a «pendiente de reconciliación» de forma permanente;
    // ninguna coincidencia posterior de identidad la restaura automáticamente
    // (ni siquiera recuperar la fuente original). La única vía de
    // reconciliación es desvincular y volver a marcar de forma expresa. Una
    // marca sin huella registrada (p. ej. restaurada sin memoria de sesión)
    // tampoco se presenta jamás como sospecha vigente sobre una identidad no
    // verificada.
    function eaSuspectMarkIsPending(episodeId, suspectId) {
        var record = eaSuspectMarkedSources[eaSuspectSourceKey(episodeId, suspectId)];
        if (!record) return true;
        var fingerprint = eaSuspectSourceFingerprint(suspectId);
        // Sin huella registrada o fuente realmente ausente (centinela null):
        // la marca pasa a pendiente de forma irreversible; la identidad no se
        // verifica y no se restaura automáticamente aunque la fuente exacta
        // reaparezca después.
        if (!fingerprint) { record.pending = true; return true; }
        if (!record.pending && fingerprint !== record.fingerprint) record.pending = true;
        return record.pending;
    }

    // G0 FH-EA-02: estos candidatos son referencias de tratamientos ya
    // identificados explícitamente en esta visita/paciente, NUNCA
    // sospechosos automáticos. Se exige un nombre real: no se ofrecen
    // etiquetas técnicas de relleno y nada se preselecciona.
    function getEaNamedDrugCandidates() {
        return getRelevantDrugCandidates().map(function (candidate) {
            var name = '';
            if (candidate.source === 'principal') {
                var lineId = candidate.id.slice('line:'.length);
                var line = currentBiologicLines.find(function (item) { return item.linea_id === lineId; });
                name = line && firstNonEmpty(line.nombre_linea, line.farmaco_nombre, line.nombre_comercial, line.principio_activo) || '';
            } else if (candidate.source === 'other') {
                var uid = candidate.id.slice('other:'.length);
                var drug = followupOtherDrugs.find(function (item) { return item.uid === uid; });
                name = drug && firstNonEmpty(drug.farmaco, drug.principioActivo) || '';
            }
            if (!name) return null;
            // Rotulación de origen: la distinción histórica ya calculada por
            // getRelevantDrugCandidates se preserva como sufijo rotulado;
            // nunca presume actividad, exposición ni sospecha, y no altera
            // la identidad estable del candidato.
            var historicCategory = /histórico|suspendido|pendiente de inicio/i.test(candidate.category || '') ? candidate.category : '';
            return { id: candidate.id, label: name, historicCategory: historicCategory };
        }).filter(Boolean);
    }

    // D05: la sospecha se vincula al EPISODIO, por selección explícita, y es
    // solo memoria de edición. El estado legacy de sospechosos (singular y
    // vinculado a causalidad de visita) NO se lee ni se altera desde aquí.
    function setEaEpisodeSuspect(episodeId, candidateId, selected) {
        var event = findEaEvent(episodeId);
        if (!event || typeof candidateId !== 'string' || !candidateId) return false;
        if (!Array.isArray(event.suspect_ids)) event.suspect_ids = [];
        var index = event.suspect_ids.indexOf(candidateId);
        if (selected) {
            var candidate = getEaNamedDrugCandidates().find(function (item) { return item.id === candidateId; });
            if (!candidate) return false;
            if (index < 0) {
                event.suspect_ids.push(candidateId);
                rememberEaSuspectSource(episodeId, candidateId);
            }
        } else if (index >= 0) {
            event.suspect_ids.splice(index, 1);
            forgetEaSuspectSource(episodeId, candidateId);
        }
        refreshEaCausalityEditor();
        return true;
    }

    // Tratamiento visual del máster G0 v0.4: casilla teal + borde teal en el
    // estado marcado; tratamiento neutro sin marcar.
    function applyEaSuspectChipState(label, checkbox) {
        if (checkbox.checked) {
            applyEaStyle(label, { border: '1px solid var(--nx-color-farmacia)', background: 'var(--nx-color-farmacia-suave)' });
            applyEaStyle(checkbox, { accentColor: 'var(--nx-color-farmacia)' });
        } else {
            applyEaStyle(label, { border: '1px solid var(--nx-color-borde)', background: 'var(--nx-color-superficie)' });
            applyEaStyle(checkbox, { accentColor: '' });
        }
    }

    function renderEaEpisodeSuspects(event, container) {
        F.clearChildren(container);
        var marked = Array.isArray(event.suspect_ids) ? event.suspect_ids.slice() : [];
        var candidates = getEaNamedDrugCandidates();
        var candidatesById = {};
        candidates.forEach(function (candidate) { candidatesById[candidate.id] = candidate; });
        // Fuente perdida, identidad de fuente cambiada tras marcar o marca
        // sin huella verificable: la referencia se conserva rotulada como
        // pendiente de reconciliación, sin reasociarla al nuevo nombre ni
        // fabricar una identidad nueva.
        var missing = [];
        marked.forEach(function (id) {
            var candidate = candidatesById[id];
            // Sin cortocircuito: el estado de la marca se evalúa para TODAS
            // las referencias marcadas, exista o no candidato. Así la
            // ausencia de fuente fija pending=true antes de que la identidad
            // pueda reintroducirse idéntica y reaparecer como vigente.
            var pending = eaSuspectMarkIsPending(event.episode_id, id);
            if (!candidate || pending) {
                missing.push({ id: id, label: 'Referencia pendiente de reconciliación (' + id + ')', missing: true });
                if (candidate) delete candidatesById[id];
            }
        });
        var options = candidates.filter(function (candidate) { return !!candidatesById[candidate.id]; }).concat(missing);
        if (!options.length) {
            container.appendChild(createElement('p', 'search-card__hint', 'Sin medicamentos identificados explícitamente en esta visita. Regístrelos antes de seleccionarlos.'));
            return;
        }
        // B (#869): con un único sospechoso marcado la pareja ya es inequívoca.
        // Con dos o más marcas en la misma fila se ofrece un botón explícito por
        // sospechoso; nunca se elige un sospechoso por el clínico.
        var markedEvaluable = options.filter(function (candidate) {
            return !candidate.missing && marked.indexOf(candidate.id) >= 0;
        });
        var showOpenButtons = markedEvaluable.length >= 2;
        options.forEach(function (candidate) {
            var labelText = candidate.label;
            if (candidate.missing) labelText += ' · fuente no disponible';
            else if (candidate.historicCategory) labelText += ' — ' + candidate.historicCategory;
            var label = createElement('label', 'ea-suspect-option');
            applyEaStyle(label, { display: 'inline-flex', alignItems: 'center', gap: '6px', border: '1px solid var(--nx-color-borde)', borderRadius: '8px', padding: '6px 10px', background: 'var(--nx-color-superficie)' });
            var checkbox = createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = candidate.id;
            checkbox.checked = marked.indexOf(candidate.id) >= 0;
            checkbox.setAttribute('aria-label', 'Marcar sospechoso de este EA: ' + candidate.label);
            checkbox.addEventListener('change', function () {
                var wasOpenPair = eaCausalityEditingEpisodeId === event.episode_id && eaCausalityEditingSuspectRef === candidate.id;
                if (!setEaEpisodeSuspect(event.episode_id, candidate.id, checkbox.checked)) {
                    checkbox.checked = !checkbox.checked;
                } else {
                    // Marcar el sospechoso en su fila fija la pareja EA ×
                    // sospechoso que edita el único editor de causalidad.
                    // Desmarcar el sospechoso abierto lo cierra sin abrir otro.
                    if (checkbox.checked) {
                        eaCausalityEditingEpisodeId = event.episode_id;
                        eaCausalityEditingSuspectRef = candidate.id;
                        refreshEaCausalityEditor();
                    } else if (wasOpenPair) {
                        eaCausalityEditingEpisodeId = '';
                        eaCausalityEditingSuspectRef = '';
                        refreshEaCausalityEditor();
                    }
                    if (typeof window.setTimeout === 'function') {
                        // Refrescar al terminar el evento: la degradación pegajosa
                        // y la reconciliación explícita deben verse de inmediato,
                        // sin desmontar la casilla pulsada durante el propio
                        // tratamiento del cambio.
                        window.setTimeout(refreshEaEpisodeSuspects, 0);
                    }
                }
                applyEaSuspectChipState(label, checkbox);
            });
            applyEaSuspectChipState(label, checkbox);
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(labelText));
            container.appendChild(label);
            if (showOpenButtons && !candidate.missing && marked.indexOf(candidate.id) >= 0) {
                var openButton = createElement('button', 'btn btn-outline btn-sm', 'Evaluar causalidad');
                openButton.type = 'button';
                openButton.setAttribute('data-ea-causality-open', candidate.id);
                openButton.addEventListener('click', function () { fixEaCausalityPair(event.episode_id, candidate.id); });
                container.appendChild(openButton);
            }
        });
    }

    // Las casillas por episodio se regeneran cuando cambia cualquier fuente
    // autorizada (altas/bajas de «Otros fármacos», selección de catálogo,
    // cambios de línea/restauración de estado), no solo al editar el nombre.
    function refreshEaEpisodeSuspects() {
        var list = byId('fhSegEaList');
        if (!list) return;
        eaEventsCollection().forEach(function (event) {
            var card = Array.prototype.find.call(list.querySelectorAll('.ea-t01-card'), function (item) {
                return item.getAttribute('data-episode-id') === event.episode_id;
            });
            var container = card && card.querySelector('.ea-suspect-list');
            if (container) renderEaEpisodeSuspects(event, container);
        });
    }

    function getSelectedSuspectDrugLabel() {
        var select = byId('fhSeguimientoEaFarmacoSospechoso');
        if (!select) return '—';
        var option = select.options[select.selectedIndex];
        return option && (option.text || option.textContent) ? (option.text || option.textContent) : '—';
    }

    function blankCausalityState() {
        return { naranjo_answers: {}, naranjo_score: 0, naranjo_category: 'Dudosa', karch_answers: {}, karch_category: 'No clasificable', final_assessment: 'No evaluada' };
    }

    function causalityStateIsDirty(state) {
        if (!state) return false;
        return Object.keys(state.naranjo_answers || {}).some(function (key) { return state.naranjo_answers[key] !== 'desconocido'; }) ||
            Object.keys(state.karch_answers || {}).some(function (key) { return state.karch_answers[key] !== 'no_se_sabe'; }) ||
            !!state.final_assessment && state.final_assessment !== 'No evaluada';
    }

    function captureCausalityEditor() {
        if (!currentFollowupVisit) return;
        /* Con el módulo de estado G0 presente, los cuestionarios visibles son
           el editor de borradores en edición, no la máquina singular legacy.
           Sus respuestas nunca se capturan hacia causality_by_suspect ni se
           proyectan sobre las exportaciones: un borrador no es una causalidad
           evaluada. El mundo legacy sin módulo (T01, PR57D) conserva intacto
           su comportamiento de captura y exportación. */
        if (eaCausalityStateModule()) return;
        var id = currentFollowupVisit.adverse_event.causality_editing_id;
        if (!id) return;
        currentFollowupVisit.causality_by_suspect[id] = {
            naranjo_answers: readNaranjoAnswersFromDom(),
            naranjo_score: Number(byId('naranjoScore').textContent || 0),
            naranjo_category: byId('naranjoCategoria').textContent || 'Dudosa',
            karch_answers: readKarchLasagnaAnswersFromDom(),
            karch_category: byId('klCategoria').textContent || 'No clasificable',
            final_assessment: byId('fhCausalidadFinal').value || 'No evaluada'
        };
    }

    function setCausalityAnswers(prefix, answers, defaultValue) {
        document.querySelectorAll('.causality-chip-group[data-answer-id^="' + prefix + '"]').forEach(function (group) {
            var key = group.getAttribute('data-answer-id');
            var value = answers && answers[key.replace(prefix === 'naranjo' ? 'naranjoQ' : 'kl', prefix === 'naranjo' ? 'q' : '').replace(/^./, function (c) { return c.toLowerCase(); })];
            if (prefix === 'kl') {
                var klKeys = { klTemporal: 'temporal', klConocido: 'conocido', klAlternativa: 'alternativa', klSuspendido: 'suspendido', klMejoraRetirada: 'mejoraRetirada', klReadministracion: 'readministracion', klReaparece: 'reaparece' };
                value = answers && answers[klKeys[key]];
            }
            group.querySelectorAll('.causality-chip').forEach(function (chip) {
                chip.classList.toggle('causality-chip--active', chip.getAttribute('data-value') === (value || defaultValue));
                chip.disabled = !currentFollowupVisit.adverse_event.causality_editing_id;
            });
        });
    }

    function restoreCausalityEditor() {
        var id = currentFollowupVisit && currentFollowupVisit.adverse_event.causality_editing_id;
        var state = id && currentFollowupVisit.causality_by_suspect[id] || blankCausalityState();
        setCausalityAnswers('naranjo', state.naranjo_answers, 'desconocido');
        setCausalityAnswers('kl', state.karch_answers, 'no_se_sabe');
        F.setText('naranjoScore', String(state.naranjo_score));
        F.setText('naranjoCategoria', state.naranjo_category);
        F.setText('klCategoria', state.karch_category);
        var finalEl = byId('fhCausalidadFinal');
        if (finalEl) { finalEl.value = state.final_assessment; finalEl.disabled = !id; }
        updateFollowupCausalitySummary();
    }

    function setCausalityEditor(id) {
        if (!currentFollowupVisit) return false;
        captureCausalityEditor();
        var suspects = currentFollowupVisit.adverse_event.suspect_ids;
        currentFollowupVisit.adverse_event.causality_editing_id = suspects.indexOf(id) >= 0 ? id : '';
        updateSuspectDrugSelector();
        restoreCausalityEditor();
        return !!currentFollowupVisit.adverse_event.causality_editing_id;
    }

    function removeSuspectData(id) {
        if (!currentFollowupVisit) return;
        var adverse = currentFollowupVisit.adverse_event;
        adverse.suspect_ids = adverse.suspect_ids.filter(function (item) { return item !== id; });
        delete currentFollowupVisit.causality_by_suspect[id];
        adverse.causality_editing_id = adverse.suspect_ids.length === 1 ? adverse.suspect_ids[0] : '';
    }

    function toggleEaSuspect(id, selected) {
        if (!currentFollowupVisit || !getRelevantDrugCandidates().some(function (candidate) { return candidate.id === id; })) return false;
        captureCausalityEditor();
        var adverse = currentFollowupVisit.adverse_event;
        var index = adverse.suspect_ids.indexOf(id);
        if (selected && index < 0) {
            var priorCount = adverse.suspect_ids.length;
            adverse.suspect_ids.push(id);
            adverse.causality_editing_id = priorCount === 0 ? id : (priorCount === 1 ? '' : adverse.causality_editing_id);
        } else if (!selected && index >= 0) {
            if (causalityStateIsDirty(currentFollowupVisit.causality_by_suspect[id]) && !window.confirm(SUSPECT_DISCARD_MESSAGE)) { updateSuspectDrugSelector(); return false; }
            removeSuspectData(id);
        }
        updateSuspectDrugSelector();
        restoreCausalityEditor();
        return true;
    }

    // ── Editor G0 de causalidad: episodio real → sospechosos marcados ──────
    // El editor visible lee EXCLUSIVAMENTE currentFollowupVisit.adverse_events[]
    // (episodios incorporados con descripción y sus suspect_ids) y captura los
    // borradores en FarmaciaSeguimientoEaCausalityState. Nunca usa la máquina
    // singular legacy (adverse_event.suspect_ids / causality_by_suspect) ni
    // episodios DEMO del HTML.
    var EA_CAUSALITY_NARANJO = 'naranjo';
    var EA_CAUSALITY_KARCH = 'karch_lasagna';
    var EA_CAUSALITY_KL_KEYS = {
        klTemporal: 'temporal', klConocido: 'conocido', klAlternativa: 'alternativa',
        klSuspendido: 'suspendido', klMejoraRetirada: 'mejoraRetirada',
        klReadministracion: 'readministracion', klReaparece: 'reaparece'
    };
    var eaCausalityEditingEpisodeId = '';
    var eaCausalityEditingSuspectRef = '';
    var eaCausalityStateMarks = {};
    var eaCausalityStateVisitIdentity = null;

    function eaCausalityStateModule() {
        return window.FarmaciaSeguimientoEaCausalityState || null;
    }

    function eaCausalityMarkKey(episodeId, suspectRef) {
        return episodeId + '\u0000' + suspectRef;
    }

    function ensureEaCausalityStateContext() {
        var stateModule = eaCausalityStateModule();
        if (!stateModule || !currentFollowupVisit) return null;
        stateModule.setEditingPatient(currentFollowupVisit.cip);
        var visitIdentity = String(currentFollowupVisit.visit_id || '');
        if (eaCausalityStateVisitIdentity !== visitIdentity) {
            eaCausalityStateVisitIdentity = visitIdentity;
            eaCausalityStateMarks = {};
        }
        stateModule.setEditingVisit(visitIdentity);
        return stateModule;
    }

    // Mantiene las marcas del módulo alineadas con adverse_events[].suspect_ids:
    // marcar habilita el borrador del contexto; desmarcar lo retira a historial
    // en memoria sin destruirlo.
    function syncEaCausalityStateMarks() {
        var stateModule = ensureEaCausalityStateContext();
        if (!stateModule) return;
        var currentMarks = {};
        eaEventsCollection().forEach(function (event) {
            var marked = Array.isArray(event.suspect_ids) ? event.suspect_ids : [];
            marked.forEach(function (suspectRef) {
                currentMarks[eaCausalityMarkKey(event.episode_id, suspectRef)] = {
                    episodeId: event.episode_id,
                    suspectRef: suspectRef
                };
            });
        });
        Object.keys(currentMarks).forEach(function (key) {
            if (eaCausalityStateMarks[key]) return;
            var mark = currentMarks[key];
            stateModule.setSuspectMarked(mark.episodeId, mark.suspectRef, true);
        });
        Object.keys(eaCausalityStateMarks).forEach(function (key) {
            if (currentMarks[key]) return;
            var mark = eaCausalityStateMarks[key];
            stateModule.setSuspectMarked(mark.episodeId, mark.suspectRef, false);
        });
        eaCausalityStateMarks = currentMarks;
    }

    // Solo los medicamentos identificados con nombre real, marcados en ESTE
    // episodio y con identidad de fuente verificable. Un sospechoso pendiente
    // de reconciliación no se ofrece como opción evaluable (fail-closed).
    function eaCausalityEvaluableSuspects(event) {
        if (!event) return [];
        var candidatesById = {};
        getEaNamedDrugCandidates().forEach(function (candidate) {
            candidatesById[candidate.id] = candidate;
        });
        var marked = Array.isArray(event.suspect_ids) ? event.suspect_ids : [];
        return marked.filter(function (suspectRef) {
            return !!candidatesById[suspectRef] && !eaSuspectMarkIsPending(event.episode_id, suspectRef);
        }).map(function (suspectRef) {
            return candidatesById[suspectRef];
        });
    }

    function eaCausalityAnswerKey(method, answerId) {
        if (method === EA_CAUSALITY_NARANJO) return 'q' + String(answerId).replace('naranjoQ', '');
        return EA_CAUSALITY_KL_KEYS[answerId] || answerId;
    }

    var EA_CAUSALITY_METHOD_LABELS = {};
    EA_CAUSALITY_METHOD_LABELS[EA_CAUSALITY_NARANJO] = 'Naranjo';
    EA_CAUSALITY_METHOD_LABELS[EA_CAUSALITY_KARCH] = 'Karch-Lasagna';

    function eaCausalityMethodQuestionKeys(method) {
        var answerIds = method === EA_CAUSALITY_NARANJO
            ? ['naranjoQ1', 'naranjoQ2', 'naranjoQ3', 'naranjoQ4', 'naranjoQ5', 'naranjoQ6', 'naranjoQ7', 'naranjoQ8', 'naranjoQ9', 'naranjoQ10']
            : ['klTemporal', 'klConocido', 'klAlternativa', 'klSuspendido', 'klMejoraRetirada', 'klReadministracion', 'klReaparece'];
        return answerIds.map(function (answerId) { return eaCausalityAnswerKey(method, answerId); });
    }

    // Etiqueta del sospechoso para las salidas: la del candidato nombrado o,
    // si no hay candidato verificado, la referencia explícita; nunca se
    // reasocia por nombre ni se inventa identidad.
    function eaCausalitySuspectLabel(suspectRef) {
        var candidate = getEaNamedDrugCandidates().find(function (item) { return item.id === suspectRef; });
        return candidate ? candidate.label : suspectRef;
    }

    // Salidas manuales (#867 F2): de cada pareja EA × sospechoso × método solo
    // viaja una evaluación con TODAS sus preguntas contestadas de forma
    // explícita. Cero respuestas no es una evaluación; a medias bloquea las dos
    // salidas con motivo y nunca se copia una causalidad parcial.
    function eaCausalityOutputs(actId) {
        var output = { entries: [], finals: [], blockReason: '' };
        var stateModule = ensureEaCausalityStateContext();
        if (!stateModule || typeof stateModule.getState !== 'function') return output;
        var methodOrder = [EA_CAUSALITY_NARANJO, EA_CAUSALITY_KARCH];
        eaIncorporatedEvents().forEach(function (event) {
            var suspects = Array.isArray(event.suspect_ids) ? event.suspect_ids : [];
            suspects.forEach(function (suspectRef) {
                if (eaSuspectMarkIsPending(event.episode_id, suspectRef)) return;
                var finalValue = typeof stateModule.getFinal === 'function' ? stateModule.getFinal(event.episode_id, suspectRef) : '';
                finalValue = typeof finalValue === 'string' ? finalValue : '';
                var completeMethods = 0;
                if (finalValue) {
                    output.finals.push({ episode_id: event.episode_id, suspectRef: suspectRef, value: finalValue });
                }
                methodOrder.forEach(function (method) {
                    var state = stateModule.getState(event.episode_id, suspectRef, method);
                    var source = state && state.answers && typeof state.answers === 'object' ? state.answers : {};
                    var answers = {};
                    Object.keys(source).forEach(function (key) { answers[key] = source[key]; });
                    var keys = eaCausalityMethodQuestionKeys(method);
                    var answered = keys.filter(function (key) {
                        return Object.prototype.hasOwnProperty.call(answers, key);
                    }).length;
                    if (answered === 0) return;
                    if (answered < keys.length) {
                        if (!output.blockReason) {
                            output.blockReason = 'Exportación no realizada: causalidad a medias en ' + event.episode_id + ' × ' + suspectRef +
                                ' (' + EA_CAUSALITY_METHOD_LABELS[method] + '): faltan ' + (keys.length - answered) + ' de ' + keys.length +
                                ' preguntas. Complete todas o deje todas sin contestar; no se ha copiado ni entregado nada.';
                        }
                        return;
                    }
                    completeMethods += 1;
                    var entry = {
                        episode_id: event.episode_id,
                        suspectRef: suspectRef,
                        method: method,
                        answers: answers,
                        category: ''
                    };
                    if (method === EA_CAUSALITY_NARANJO) {
                        if (M) {
                            var score = M.calculateNaranjoScore(answers);
                            entry.score = score;
                            entry.category = M.categorizeNaranjo(score);
                        }
                    } else if (M) {
                        entry.category = M.categorizeKarchLasagna(answers);
                    }
                    if (finalValue) entry.final_assessment = finalValue;
                    output.entries.push(entry);
                });
                if (!completeMethods && finalValue && !output.blockReason) {
                    output.blockReason = 'Exportación no realizada: valoración final sin evaluación completa en ' + event.episode_id + ' × ' + suspectRef +
                        '. Complete Naranjo o Karch-Lasagna, o quite la valoración final; no se ha copiado ni entregado nada.';
                }
            });
        });
        return output;
    }

    function eaCausalityMethodState(method) {
        var stateModule = ensureEaCausalityStateContext();
        if (!stateModule || !eaCausalityEditingEpisodeId || !eaCausalityEditingSuspectRef) {
            return { status: 'no_evaluado', answers: {} };
        }
        return stateModule.getState(eaCausalityEditingEpisodeId, eaCausalityEditingSuspectRef, method);
    }

    function eaCausalityStateText(id, value) {
        var element = byId(id);
        if (element) element.textContent = value;
    }

    function renderEaCausalityChips(method, answers, enabled) {
        var scope = method === EA_CAUSALITY_NARANJO ? '#modNaranjo ' : '#modKarchLasagna ';
        var groups = document.querySelectorAll(scope + '.causality-chip-group');
        Array.prototype.forEach.call(groups, function (group) {
            var answerId = group.getAttribute('data-answer-id');
            var key = eaCausalityAnswerKey(method, answerId);
            var hasAnswer = Object.prototype.hasOwnProperty.call(answers || {}, key);
            var value = hasAnswer ? answers[key] : null;
            var chips = group.querySelectorAll('.causality-chip');
            Array.prototype.forEach.call(chips, function (chip) {
                var active = hasAnswer && chip.getAttribute('data-value') === value;
                chip.classList.toggle('causality-chip--active', active);
                chip.setAttribute('aria-pressed', active ? 'true' : 'false');
                chip.disabled = !enabled;
            });
        });
    }

    function eaCausalityEpisodeOptions() {
        var select = byId('fhCausalityEpisode');
        if (!select) return [];
        var options = eaIncorporatedEvents().map(function (event) {
            return {
                value: event.episode_id,
                label: String(event.description || '').trim() + ' · ' + event.episode_id
            };
        });
        F.clearChildren(select);
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleccionar episodio adverso…';
        select.appendChild(placeholder);
        options.forEach(function (item) {
            var option = document.createElement('option');
            option.value = item.value;
            option.textContent = item.label;
            select.appendChild(option);
        });
        if (!options.some(function (item) { return item.value === eaCausalityEditingEpisodeId; })) {
            // Con un único episodio documentado se ofrece ya seleccionado para
            // poder mostrar sus sospechosos; nunca se autoselecciona un
            // medicamento sospechoso.
            eaCausalityEditingEpisodeId = options.length === 1 ? options[0].value : '';
        }
        select.value = eaCausalityEditingEpisodeId;
        select.disabled = options.length === 0;
        return options;
    }

    function eaCausalitySuspectOptions(event) {
        var select = byId('fhCausalitySuspect');
        if (!select) return [];
        var suspects = eaCausalityEvaluableSuspects(event);
        F.clearChildren(select);
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleccionar sospechoso...';
        select.appendChild(placeholder);
        suspects.forEach(function (candidate) {
            var option = document.createElement('option');
            option.value = candidate.id;
            option.textContent = candidate.label;
            select.appendChild(option);
        });
        if (!suspects.some(function (candidate) { return candidate.id === eaCausalityEditingSuspectRef; })) {
            eaCausalityEditingSuspectRef = '';
        }
        select.value = eaCausalityEditingSuspectRef;
        select.disabled = suspects.length === 0;
        return suspects;
    }

    function setEaCausalityContextNotice(text) {
        var notice = byId('fhCausalityContextoVacio');
        if (!notice) return;
        var span = notice.querySelector ? notice.querySelector('span') : null;
        if (span) span.textContent = text;
        notice.classList.toggle('hidden', !text);
    }

    // El aviso de edición no guardada reutiliza la semántica T01 (la edición
    // no forma parte del acto preparado ni se ha guardado/exportado) y añade
    // la provisionalidad de las puntuaciones y categorías de Naranjo/Karch.
    // Se muestra desde que existe contexto de evaluación, aunque todavía no
    // haya resultados que pintar.
    var EA_CAUSALITY_PROVISIONAL_NOTICE = 'Las puntuaciones y categorías de Naranjo/Karch mostradas son provisionales y no constituyen una evaluación clínica formal registrada. Esta edición no forma parte del acto preparado y no se ha guardado ni exportado.';

    function setEaCausalityProvisionalVisible(visible) {
        var notice = byId('fhCausalityAvisoProvisional');
        if (!notice) return;
        var span = notice.querySelector ? notice.querySelector('span') : null;
        if (span && span.textContent !== EA_CAUSALITY_PROVISIONAL_NOTICE) span.textContent = EA_CAUSALITY_PROVISIONAL_NOTICE;
        notice.classList.toggle('hidden', !visible);
    }

    // La «Causalidad final farmacéutica» es opcional y pertenece a la pareja
    // EA × sospechoso en edición: con pareja se muestra y se guarda por pareja
    // (valoración final del profesional); sin pareja queda oculta, deshabilitada
    // y en el estado clínicamente neutro «No evaluada».
    function eaCausalityFinalControlContainer(finalAssessment) {
        if (!finalAssessment || typeof finalAssessment.closest !== 'function') return null;
        return finalAssessment.closest('.nx-formulario') || finalAssessment.closest('.nx-campo');
    }

    function eaCausalityHelpText() {
        var summary = byId('modResumenCausalidad');
        return summary && typeof summary.querySelector === 'function' ? summary.querySelector('.causality-help-text') : null;
    }

    function setEaCausalityFinalControlVisible(visible) {
        var container = eaCausalityFinalControlContainer(byId('fhCausalidadFinal'));
        if (container) {
            container.classList.toggle('hidden', !visible);
            if (typeof container.setAttribute === 'function') container.setAttribute('aria-hidden', visible ? 'false' : 'true');
        }
        var help = eaCausalityHelpText();
        if (help) {
            help.classList.toggle('hidden', !visible);
            if (typeof help.setAttribute === 'function') help.setAttribute('aria-hidden', visible ? 'false' : 'true');
        }
    }

    function hideEaCausalityLegacyFinalControl() {
        var finalAssessment = byId('fhCausalidadFinal');
        if (!finalAssessment) return;
        finalAssessment.value = 'No evaluada';
        finalAssessment.disabled = true;
        setEaCausalityFinalControlVisible(false);
    }

    function ensureEaCausalityFinalControlListener(finalAssessment) {
        if (!finalAssessment || typeof finalAssessment.addEventListener !== 'function') return;
        if (finalAssessment.__fhEaCausalityFinalListener) return;
        finalAssessment.__fhEaCausalityFinalListener = true;
        finalAssessment.addEventListener('change', handleEaCausalityFinalChange);
    }

    function handleEaCausalityFinalChange() {
        var finalAssessment = byId('fhCausalidadFinal');
        if (!finalAssessment) return;
        var stateModule = ensureEaCausalityStateContext();
        if (!stateModule || typeof stateModule.recordFinal !== 'function') return;
        if (!eaCausalityEditingEpisodeId || !eaCausalityEditingSuspectRef) return;
        stateModule.recordFinal(eaCausalityEditingEpisodeId, eaCausalityEditingSuspectRef, finalAssessment.value);
        refreshEaCausalityEditor();
    }

    function syncEaCausalityFinalControl(editing) {
        var finalAssessment = byId('fhCausalidadFinal');
        if (!finalAssessment) return;
        ensureEaCausalityFinalControlListener(finalAssessment);
        if (!editing) {
            hideEaCausalityLegacyFinalControl();
            return;
        }
        var stateModule = ensureEaCausalityStateContext();
        var value = stateModule && typeof stateModule.getFinal === 'function'
            ? stateModule.getFinal(eaCausalityEditingEpisodeId, eaCausalityEditingSuspectRef)
            : '';
        finalAssessment.value = typeof value === 'string' && value ? value : 'No evaluada';
        finalAssessment.disabled = false;
        setEaCausalityFinalControlVisible(true);
    }

    // B (#869): un único editor de causalidad que se mueve a la fila del EA
    // cuyo sospechoso está marcado. Se registra una sola vez su sitio original
    // («home»), nunca dentro de una tarjeta, y se devuelve ahí siempre que deba
    // ocultarse.
    var eaCausalitySectionHome = null;

    function eaCausalityNodeInsideCard(node) {
        var current = node;
        var depth = 0;
        while (current && depth < 8) {
            if (current.classList && typeof current.classList.contains === 'function' && current.classList.contains('ea-t01-card')) return true;
            current = current.parentNode;
            depth += 1;
        }
        return false;
    }

    function rememberEaCausalitySectionHome(section) {
        if (eaCausalitySectionHome || !section) return;
        var parent = section.parentNode;
        if (!parent) return;
        if (eaCausalityNodeInsideCard(parent)) return;
        eaCausalitySectionHome = { parent: parent, nextSibling: section.nextSibling || null };
    }

    function returnEaCausalitySectionHome(section) {
        if (!section) return;
        rememberEaCausalitySectionHome(section);
        var home = eaCausalitySectionHome;
        if (!home || !home.parent) return;
        if (section.parentNode === home.parent) return;
        var next = home.nextSibling && home.nextSibling.parentNode === home.parent ? home.nextSibling : null;
        if (typeof home.parent.insertBefore === 'function') home.parent.insertBefore(section, next);
        else if (typeof home.parent.appendChild === 'function') home.parent.appendChild(section);
    }

    function eaCausalityCardForEpisode(episodeId) {
        var list = byId('fhSegEaList');
        if (!list || !episodeId || typeof list.querySelectorAll !== 'function') return null;
        var cards = list.querySelectorAll('.ea-t01-card');
        var found = null;
        Array.prototype.forEach.call(cards, function (card) {
            if (found || !card || typeof card.getAttribute !== 'function') return;
            if (card.getAttribute('data-episode-id') === episodeId) found = card;
        });
        return found;
    }

    // El editor se coloca justo después de la lista de sospechosos de la fila.
    // Es el mismo nodo que se mueve: nunca se duplica ni se recrea.
    function placeEaCausalitySection(section, card) {
        if (!section || !card || typeof card.querySelector !== 'function') return false;
        var suspects = card.querySelector('.ea-suspect-list');
        if (!suspects || !suspects.parentNode) return false;
        var host = suspects.parentNode;
        if (typeof host.insertBefore !== 'function') return false;
        if (section.parentNode === host && section.previousSibling === suspects) return true;
        host.insertBefore(section, suspects.nextSibling || null);
        return true;
    }

    // Fila plegada (sin lista de sospechosos en el DOM) o sin pareja válida: el
    // editor queda oculto y en su sitio original. Nunca se deja visible «suelto»
    // fuera de la fila que lo justifica.
    function syncEaCausalitySectionPlacement(section, editing) {
        if (!section) return;
        if (editing) {
            var card = eaCausalityCardForEpisode(eaCausalityEditingEpisodeId);
            if (card && placeEaCausalitySection(section, card)) {
                section.classList.remove('hidden');
                return;
            }
        }
        section.classList.add('hidden');
        returnEaCausalitySectionHome(section);
    }

    // Una pareja fijada sobre un EA todavía en borrador (sin descripción) no se
    // pierde al refrescar: los selectores ocultos solo ofrecen episodios
    // incorporados. Se conserva la pareja y el editor queda oculto hasta que la
    // descripción incorpora el EA.
    function eaCausalityDraftPair() {
        if (!eaCausalityEditingEpisodeId || !eaCausalityEditingSuspectRef) return null;
        var event = findEaEvent(eaCausalityEditingEpisodeId);
        if (!event || event.status === 'incorporated') return null;
        var marked = Array.isArray(event.suspect_ids) ? event.suspect_ids : [];
        if (marked.indexOf(eaCausalityEditingSuspectRef) < 0) return null;
        return { episodeId: event.episode_id, suspectRef: eaCausalityEditingSuspectRef };
    }

    // Marcar un sospechoso en su fila (o pulsar «Evaluar causalidad» cuando la
    // fila tiene más de uno marcado) fija la pareja en edición.
    function fixEaCausalityPair(episodeId, suspectRef) {
        eaCausalityEditingEpisodeId = String(episodeId || '');
        eaCausalityEditingSuspectRef = String(suspectRef || '');
        refreshEaCausalityEditor();
    }

    function refreshEaCausalityEditor() {
        var section = byId('modSeguimientoCausalidad');
        var presentElement = byId('fhSeguimientoEaPresente');
        var present = presentElement && presentElement.value ? presentElement.value : 'no_consta';
        if (section) {
            /* El editor G0 y sus controles con id quedan fuera del envelope de
               borradores del runtime del paciente: interactuar con la
               causalidad en edición nunca redacta estado a almacenamiento
               del navegador. */
            section.setAttribute('data-fh-transient', 'true');
        }
        // Sin presencia declarada no hay evaluación posible: los cuestionarios
        // y el resumen quedan inactivos (ocultos) junto con la sección, no solo
        // deshabilitados. La explicación en español permanece visible.
        ['modNaranjo', 'modKarchLasagna', 'modResumenCausalidad'].forEach(function (id) {
            var module = byId(id);
            if (module) module.classList.toggle('hidden', present !== 'si');
        });
        var noCausality = byId('fhSeguimientoEaNoCausalidad');
        if (noCausality) noCausality.classList.toggle('hidden', present === 'si');
        var episodeSelect = byId('fhCausalityEpisode');
        var suspectSelect = byId('fhCausalitySuspect');
        var contextNotice = byId('fhCausalityContextoVacio');
        if (!episodeSelect || !suspectSelect) {
            syncEaCausalitySectionPlacement(section, false);
            return;
        }

        if (present !== 'si') {
            eaCausalityEditingEpisodeId = '';
            eaCausalityEditingSuspectRef = '';
            episodeSelect.disabled = true;
            suspectSelect.disabled = true;
            if (contextNotice) contextNotice.classList.add('hidden');
            setEaCausalityProvisionalVisible(false);
            renderEaCausalityChips(EA_CAUSALITY_NARANJO, {}, false);
            renderEaCausalityChips(EA_CAUSALITY_KARCH, {}, false);
            eaCausalityStateText('naranjoScore', '—');
            eaCausalityStateText('naranjoCategoria', 'No evaluado');
            eaCausalityStateText('klCategoria', 'No evaluado');
            eaCausalityStateText('fhSeguimientoEaContextoNaranjo', '—');
            eaCausalityStateText('fhSeguimientoEaContextoKl', '—');
            eaCausalityStateText('fhSeguimientoEaContextoResumen', '—');
            eaCausalityStateText('resumenNaranjo', 'No evaluado');
            eaCausalityStateText('resumenKl', 'No evaluado');
            hideEaCausalityLegacyFinalControl();
            syncEaCausalitySectionPlacement(section, false);
            return;
        }

        var draftPair = eaCausalityDraftPair();
        syncEaCausalityStateMarks();
        var episodes = eaCausalityEpisodeOptions();
        var currentEvent = episodes.length
            ? eaEventsCollection().find(function (event) { return event.episode_id === eaCausalityEditingEpisodeId; }) || null
            : null;
        var suspects = eaCausalitySuspectOptions(currentEvent);
        if (draftPair) {
            // La pareja del borrador sobrevive al refresco (ver eaCausalityDraftPair).
            eaCausalityEditingEpisodeId = draftPair.episodeId;
            eaCausalityEditingSuspectRef = draftPair.suspectRef;
        }
        var editing = !!(currentEvent && currentEvent.episode_id === eaCausalityEditingEpisodeId && eaCausalityEditingSuspectRef);

        if (!episodes.length) {
            setEaCausalityContextNotice('No hay ningún episodio adverso documentado en esta visita. Incorpore un episodio con descripción para poder analizar la causalidad de sus medicamentos sospechosos.');
        } else if (!currentEvent) {
            setEaCausalityContextNotice('Seleccione el episodio adverso que desea evaluar. Solo se ofrecerán los medicamentos marcados expresamente como sospechosos de ese episodio.');
        } else if (!suspects.length) {
            setEaCausalityContextNotice('Este episodio no tiene medicamentos marcados expresamente como sospechosos. Marque al menos un sospechoso en ese episodio para evaluar su causalidad.');
        } else if (!editing) {
            setEaCausalityContextNotice('Seleccione el medicamento sospechoso del episodio para registrar su evaluación. Nada se selecciona automáticamente.');
        } else {
            setEaCausalityContextNotice('');
        }

        var naranjoState = eaCausalityMethodState(EA_CAUSALITY_NARANJO);
        var karchState = eaCausalityMethodState(EA_CAUSALITY_KARCH);
        var naranjoAnswers = naranjoState.answers || {};
        var karchAnswers = karchState.answers || {};
        var naranjoEvaluated = naranjoState.status !== 'no_evaluado';
        var karchEvaluated = karchState.status !== 'no_evaluado';

        renderEaCausalityChips(EA_CAUSALITY_NARANJO, naranjoAnswers, editing);
        renderEaCausalityChips(EA_CAUSALITY_KARCH, karchAnswers, editing);

        var naranjoScore = '—';
        var naranjoCategory = 'No evaluado';
        if (naranjoEvaluated && M) {
            var score = M.calculateNaranjoScore(naranjoAnswers);
            naranjoScore = String(score);
            naranjoCategory = M.categorizeNaranjo(score);
        }
        var karchCategory = 'No evaluado';
        if (karchEvaluated && M) karchCategory = M.categorizeKarchLasagna(karchAnswers);

        eaCausalityStateText('naranjoScore', naranjoScore);
        eaCausalityStateText('naranjoCategoria', naranjoCategory);
        eaCausalityStateText('klCategoria', karchCategory);
        eaCausalityStateText('resumenNaranjo', naranjoEvaluated ? naranjoScore + ' · ' + naranjoCategory : 'No evaluado');
        eaCausalityStateText('resumenKl', karchEvaluated ? karchCategory : 'No evaluado');
        setEaCausalityProvisionalVisible(editing);

        var contextLabel = '—';
        if (editing) {
            var selected = suspects.find(function (candidate) { return candidate.id === eaCausalityEditingSuspectRef; });
            contextLabel = selected ? selected.label : '—';
        }
        eaCausalityStateText('fhSeguimientoEaContextoNaranjo', contextLabel);
        eaCausalityStateText('fhSeguimientoEaContextoKl', contextLabel);
        eaCausalityStateText('fhSeguimientoEaContextoResumen', contextLabel);
        syncEaCausalityFinalControl(editing);
        syncEaCausalitySectionPlacement(section, editing);
    }

    function selectEaCausalityEpisode(episodeId) {
        eaCausalityEditingEpisodeId = String(episodeId || '');
        eaCausalityEditingSuspectRef = '';
        refreshEaCausalityEditor();
    }

    function selectEaCausalitySuspect(suspectRef) {
        eaCausalityEditingSuspectRef = String(suspectRef || '');
        refreshEaCausalityEditor();
    }

    function recordEaCausalityAnswer(method, group, chip) {
        if (!eaCausalityEditingEpisodeId || !eaCausalityEditingSuspectRef) return false;
        if (!chip || chip.disabled) return false;
        var stateModule = ensureEaCausalityStateContext();
        if (!stateModule) return false;
        var answerId = group.getAttribute('data-answer-id');
        var key = eaCausalityAnswerKey(method, answerId);
        var value = chip.getAttribute('data-value');
        if (!stateModule.recordAnswer(eaCausalityEditingEpisodeId, eaCausalityEditingSuspectRef, method, key, value)) return false;
        refreshEaCausalityEditor();
        return true;
    }

    function captureCommonAdverseEvent() {
        if (!currentFollowupVisit) return;
        var adverse = currentFollowupVisit.adverse_event;
        adverse.present = fv('fhSeguimientoEaPresente') || 'no_consta';
        /* T01 (#795): el contenido EA vive en la colección 0..N del acto en
           edición. La representación singular se deriva aquí SOLO como
           proyección de compatibilidad para consumidores singulares y solo
           cuando la colección es fielmente representable (exactamente un EA
           incorporado). En cualquier otro caso no se rellena contenido: los
           exportadores singulares deben fallar cerrado mediante
           eaSingularExportBlockReason. */
        var incorporated = eaIncorporatedEvents();
        if (adverse.present === 'si' && incorporated.length === 1) {
            adverse.observations = incorporated[0].description;
            adverse.severity = incorporated[0].severity || '';
            adverse.resolved = incorporated[0].evolution || 'no_consta';
            adverse.corrected = 'no_consta';
        } else if (incorporated.length === 0) {
            /* Compatibilidad legacy: con la colección sin EA incorporados, la
               superficie singular previa (oculta en la composición T01)
               conserva su comportamiento original. La colección siempre tiene
               precedencia en cuanto tiene contenido incorporado. */
            adverse.severity = fv('fhSeguimientoEaGravedad'); adverse.resolved = fv('fhSeguimientoEaResuelto') || 'no_consta';
            adverse.corrected = fv('fhSeguimientoEaCorregido') || 'no_consta'; adverse.observations = fv('fhSeguimientoEaObservaciones');
        } else {
            /* Más de un EA incorporado: la proyección singular no tiene
               contenido representable; los exportadores singulares fallan
               cerrado mediante eaSingularExportBlockReason. */
            adverse.observations = '';
            adverse.severity = '';
            adverse.resolved = 'no_consta';
            adverse.corrected = 'no_consta';
        }
    }

    function readNaranjoAnswersFromDom() {
        function getVal(id) {
            var group = document.querySelector('.causality-chip-group[data-answer-id="' + id + '"]');
            if (!group) return 'desconocido';
            var active = group.querySelector('.causality-chip--active');
            return active ? active.getAttribute('data-value') : 'desconocido';
        }
        return {
            q1: getVal('naranjoQ1'), q2: getVal('naranjoQ2'), q3: getVal('naranjoQ3'),
            q4: getVal('naranjoQ4'), q5: getVal('naranjoQ5'), q6: getVal('naranjoQ6'),
            q7: getVal('naranjoQ7'), q8: getVal('naranjoQ8'), q9: getVal('naranjoQ9'),
            q10: getVal('naranjoQ10')
        };
    }

    function readKarchLasagnaAnswersFromDom() {
        function getVal(id) {
            var group = document.querySelector('.causality-chip-group[data-answer-id="' + id + '"]');
            if (!group) return 'no_se_sabe';
            var active = group.querySelector('.causality-chip--active');
            return active ? active.getAttribute('data-value') : 'no_se_sabe';
        }
        return {
            temporal: getVal('klTemporal'), conocido: getVal('klConocido'),
            alternativa: getVal('klAlternativa'), suspendido: getVal('klSuspendido'),
            mejoraRetirada: getVal('klMejoraRetirada'), readministracion: getVal('klReadministracion'),
            reaparece: getVal('klReaparece')
        };
    }

    function updateFollowupCausalitySummary() {
        var scoreElement = byId('naranjoScore');
        var categoryElement = byId('naranjoCategoria');
        var karchElement = byId('klCategoria');
        var score = scoreElement ? scoreElement.textContent : '';
        var category = categoryElement ? categoryElement.textContent : '';
        var karch = karchElement ? karchElement.textContent : '';
        eaCausalityStateText('resumenNaranjo', (score === '—' || category === 'No evaluado' || !category) ? 'No evaluado' : score + ' · ' + category);
        eaCausalityStateText('resumenKl', (!karch || karch === 'No evaluado') ? 'No evaluado' : karch);
    }

    function syncFollowupEaVisualState() {
        var active = byId('fhSeguimientoEaPresente').value === 'si';
        /* T01 (#795): los controles singulares legacy quedan fuera de la
           composición visible; la zona EA 0..N es la única representación en
           pantalla. La máquina legacy de sospechosos permanece intacta para
           sus consumidores, pero nunca se muestra en esta unidad. */
        ['fhSeguimientoEaGravedadRow', 'fhSeguimientoEaResueltoRow', 'fhSeguimientoEaCorregidoRow', 'fhSeguimientoEaObservacionesRow', 'fhSeguimientoEaFarmacoRow'].forEach(function (id) {
            var row = byId(id);
            if (row) row.classList.add('hidden');
        });
        var zone = byId('fhSegEaZone');
        if (zone) zone.classList.toggle('hidden', !active);
        byId('fhSeguimientoEaNoCausalidad').classList.toggle('hidden', active);
        byId('fhSeguimientoEaActivationNotice').classList.add('hidden');
        if (active) renderEaZone();
        refreshEaCausalityEditor();
    }

    function toggleFollowupEaFlow() {
        var value = byId('fhSeguimientoEaPresente').value;
        var adverse = currentFollowupVisit && currentFollowupVisit.adverse_event;
        if (adverse && adverse.present === 'si' && value !== 'si' && eaIncorporatedEvents().length) {
            /* T01-E/Q13: contradicción «Sí»→«No/No consta» bloqueada sin
               borrado; la colección y los datos de edición permanecen intactos. */
            byId('fhSeguimientoEaPresente').value = 'si';
            showEaContradictionNotice();
            return;
        }
        if (adverse && adverse.present === 'si' && value !== 'si' && eaEventsCollection().some(function (event) { return event.status === 'draft'; })) {
            /* D07: los borradores solo se descartan con confirmación explícita. */
            if (!window.confirm(EA_DRAFTS_ON_ABSENCE_MESSAGE)) { byId('fhSeguimientoEaPresente').value = 'si'; return; }
            currentFollowupVisit.adverse_events = [];
            renderEaZone();
        }
        hideEaContradictionNotice();
        if (adverse && adverse.present === 'si' && value !== 'si' && (adverse.suspect_ids.length || Object.keys(currentFollowupVisit.causality_by_suspect).length)) {
            if (!window.confirm(EA_DISABLE_MESSAGE)) { byId('fhSeguimientoEaPresente').value = 'si'; return; }
            adverse.suspect_ids = []; adverse.causality_editing_id = ''; currentFollowupVisit.causality_by_suspect = {};
        }
        captureCommonAdverseEvent();
        syncFollowupEaVisualState();
        updateSuspectDrugSelector();
        refreshEaCausalityEditor();
    }

    function showCausalityNavNotice() {
        var notice = byId('fhSeguimientoEaActivationNotice');
        if (notice) notice.classList.remove('hidden');
    }

    function handleCausalityNav(event) {
        if (byId('fhSeguimientoEaPresente').value === 'si') return;
        event.preventDefault();
        var block = byId('modSeguimientoEa');
        if (block && block.scrollIntoView) block.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showCausalityNavNotice();
    }

    function renderEaSospechosos(selectedIds) {
        updateSuspectDrugSelector();
    }

    function getEaCausalidadSummary() {
        return {
            algoritmo: 'Naranjo + Karch-Lasagna',
            puntuacion: byId('naranjoScore').textContent || '',
            categoria: byId('fhCausalidadFinal').value || 'No evaluada',
            resumen: 'Sospechoso: ' + getSelectedSuspectDrugLabel() + ' | Naranjo ' + byId('naranjoScore').textContent + ' (' + byId('naranjoCategoria').textContent + ') | Karch-Lasagna ' + byId('klCategoria').textContent
        };
    }

    function updateEaCausalidad() {
        toggleFollowupEaFlow();
    }

    // ── T01 (#795): captura estructurada EA 0..N del acto en edición ──
    // El contenido EA vive SOLO en memoria de edición (currentFollowupVisit.
    // adverse_events). Nunca se escribe en sessionStorage, localStorage,
    // IndexedDB ni en el ledger heredado. Los controles de tarjeta no llevan
    // id y el contenedor lleva data-fh-transient: quedan fuera del envelope
    // de borradores del runtime del paciente. La representación singular
    // adverse_event se conserva únicamente como proyección de compatibilidad
    // derivada (máquina legacy de sospechosos + exportadores singulares),
    // nunca como segunda fuente del contenido EA.
    var EA_EVOLUTION_OPTIONS = [
        { value: 'no_consta', label: 'No consta' },
        { value: 'en_seguimiento', label: 'En seguimiento' },
        { value: 'no', label: 'No resuelto' },
        { value: 'si', label: 'Resuelto' }
    ];
    var EA_SEVERITY_OPTIONS = ['Leve', 'Moderado', 'Grave', 'Requiere suspensión / derivación'];
    var EA_EVOLUTION_BADGE_CLASS = { no_consta: '', en_seguimiento: 'nx-etiqueta--info status-badge--followup', no: '', si: 'nx-etiqueta--ok status-badge--validated' };
    var EA_EPISODE_SEQ = 0;
    var EA_OBSERVATION_SEQ = 0;

    function eaEventsCollection() {
        return currentFollowupVisit && Array.isArray(currentFollowupVisit.adverse_events) ? currentFollowupVisit.adverse_events : [];
    }

    // EA incorporados al acto preparado: estado incorporado CON descripción
    // no vacía (invariante T01-B). Cualquier estado importado que incumpla la
    // invariante queda fuera de la representación preparada (fail-closed).
    function eaIncorporatedEvents() {
        return eaEventsCollection().filter(function (event) {
            return event.status === 'incorporated' && String(event.description || '').trim() !== '';
        });
    }

    function findEaEvent(episodeId) {
        return eaEventsCollection().find(function (event) { return event.episode_id === episodeId; }) || null;
    }

    // D4b-2 (#867): una visita con identidad de libro emite sus propios ids de
    // episodio y observación a partir del acto (`<actId>-EP-0001`,
    // `<actId>-OBS-0001`). Dos visitas pegadas en el libro nunca repiten
    // identidades y el lector vuelve a leer la historia entera. El registro
    // demo, sin identidad declarada, conserva exactamente el formato anterior.
    var EA_LONGITUDINAL_EVOLUTIONS = ['continuation', 'resolution', 'recurrence'];
    var EA_LONGITUDINAL_LABELS = {
        continuation: 'Continúa',
        resolution: 'Resuelto (cierra el episodio)',
        recurrence: 'Recurrencia'
    };
    var EA_PRIOR_ACTION_LABELS = { continuation: 'Continúa', resolution: 'Resuelto', recurrence: 'Recurrencia' };

    function followupWorkbookActId() {
        var bound = currentFollowupVisit ? currentFollowupVisit.bridge_raw_act_identity : null;
        if (!bound || bound.source !== 'workbook') return '';
        return typeof bound.actId === 'string' && bound.actId.trim() !== '' ? bound.actId : '';
    }

    function nextEaEpisodeId() {
        EA_EPISODE_SEQ += 1;
        var actId = followupWorkbookActId();
        return (actId ? actId + '-EP-' : 'FH-EA-EP-') + String(EA_EPISODE_SEQ).padStart(4, '0');
    }

    function nextEaObservationId() {
        EA_OBSERVATION_SEQ += 1;
        var actId = followupWorkbookActId();
        return (actId ? actId + '-OBS-' : 'FH-EA-OBS-') + String(EA_OBSERVATION_SEQ).padStart(4, '0');
    }

    function eaTrailingSequence(value, marker) {
        var match = String(value || '').match(new RegExp('-' + marker + '-(\\d+)$'));
        return match ? Number(match[1]) : NaN;
    }

    // Los contadores solo avanzan; tras restaurar estados con identidades
    // previas, se sitúan por encima del máximo restaurado para que los ids
    // nuevos no colisionen con identidades ya existentes en la sesión. El
    // número final tras `-EP-`/`-OBS-` sirve para ambos formatos.
    function eaSyncSeqCounters() {
        eaEventsCollection().forEach(function (event) {
            var episode = eaTrailingSequence(event.episode_id, 'EP');
            var observation = eaTrailingSequence(event.observation_id, 'OBS');
            if (isFinite(episode) && episode > EA_EPISODE_SEQ) EA_EPISODE_SEQ = episode;
            if (isFinite(observation) && observation > EA_OBSERVATION_SEQ) EA_OBSERVATION_SEQ = observation;
        });
    }

    function eaIsLongitudinalEvolution(value) {
        return EA_LONGITUDINAL_EVOLUTIONS.indexOf(value) !== -1;
    }

    function eaEvolutionLabel(value) {
        if (eaIsLongitudinalEvolution(value)) return EA_LONGITUDINAL_LABELS[value];
        var option = EA_EVOLUTION_OPTIONS.find(function (item) { return item.value === value; });
        return option ? option.label : 'No consta';
    }

    // D4b-2 (#867): la historia de episodios anteriores sale del paciente de
    // sesión (`patient.ea_episodes`) y solo se ofrece a las visitas con
    // identidad declarada por el libro. La lógica pura no se reimplementa.
    function followupPriorEpisodes() {
        var bound = currentFollowupVisit ? currentFollowupVisit.bridge_raw_act_identity : null;
        if (!bound || bound.source !== 'workbook') {
            return { status: 'unavailable', reason: 'no_workbook', history: [], episodes: [] };
        }
        var workbookContext = window.FarmaciaBridgeRawEaV21WorkbookContext;
        if (!workbookContext || typeof workbookContext.priorEpisodes !== 'function') {
            return { status: 'error', reason: 'provider_unavailable', history: [], episodes: [] };
        }
        var patient = null;
        try {
            var runtime = window.FarmaciaPatientFlowRuntime;
            patient = runtime && typeof runtime.getCurrentPatient === 'function' ? runtime.getCurrentPatient() : null;
        } catch (error) {
            patient = null;
        }
        if (!patient) return { status: 'error', reason: 'patient_unavailable', history: [], episodes: [] };
        try {
            return workbookContext.priorEpisodes(bound.identity, patient.ea_episodes);
        } catch (error) {
            return {
                status: 'error',
                reason: String(error && error.code ? error.code : 'unknown'),
                history: [],
                episodes: []
            };
        }
    }

    // F1 (#867): en una ficha longitudinal los sospechosos de la visita anterior
    // se ofrecen como REFERENCIA, nunca como selección. Se leen del modelo de
    // episodios del paciente de sesión y se copian verbatim; cualquier otra
    // situación (sin basis, sin runtime, sin episodio) devuelve [] y nunca
    // lanza, igual que el resto de lecturas de historia.
    function priorSuspectsForEvent(event) {
        var basis = event && event.basis && typeof event.basis === 'object' ? event.basis : null;
        if (!basis) return [];
        var targetEpisodeId = String(basis.episode_id || '');
        if (targetEpisodeId === '') return [];
        var patient = null;
        try {
            var runtime = window.FarmaciaPatientFlowRuntime;
            patient = runtime && typeof runtime.getCurrentPatient === 'function' ? runtime.getCurrentPatient() : null;
        } catch (error) {
            patient = null;
        }
        if (!patient) return [];
        var model = patient.ea_episodes && patient.ea_episodes.model ? patient.ea_episodes.model : null;
        var episodes = model && Array.isArray(model.episodes) ? model.episodes : [];
        for (var index = 0; index < episodes.length; index += 1) {
            var episode = episodes[index];
            if (!episode || typeof episode !== 'object') continue;
            if (String(episode.episode_id || '') !== targetEpisodeId) continue;
            return Array.isArray(episode.suspects) ? episode.suspects.slice() : [];
        }
        return [];
    }

    // Un episodio ya representado en este acto (borrador o incorporado, propio
    // o como basis de una recurrencia) no vuelve a ofrecerse.
    function eaActCoversEpisode(episodeId) {
        var id = String(episodeId || '');
        return eaEventsCollection().some(function (event) {
            if (!event) return false;
            if (String(event.episode_id || '') === id) return true;
            var basis = event.basis && typeof event.basis === 'object' ? event.basis : null;
            return !!basis && String(basis.episode_id || '') === id;
        });
    }

    function addFollowupLongitudinalEa(prior, action) {
        var workbookContext = window.FarmaciaBridgeRawEaV21WorkbookContext;
        if (!currentFollowupVisit || !workbookContext || typeof workbookContext.longitudinalDraft !== 'function') return false;
        var draft = null;
        try {
            draft = workbookContext.longitudinalDraft(prior, action, {
                observationId: nextEaObservationId(),
                episodeId: action === 'recurrence' ? nextEaEpisodeId() : undefined
            });
        } catch (error) {
            return false;
        }
        draft.suspect_ids = [];
        draft.severity = '';
        draft.expanded = true;
        currentFollowupVisit.adverse_events.push(draft);
        renderEaZone();
        return true;
    }

    function eaCardTitle(event) {
        var description = String(event.description || '').trim();
        return description !== '' ? description : 'Nuevo EA (borrador sin descripción)';
    }

    function eaCardBadgeText(event) {
        if (eaIsLongitudinalEvolution(event.evolution)) {
            var longitudinal = eaEvolutionLabel(event.evolution).toUpperCase();
            return event.status === 'incorporated' ? longitudinal : 'BORRADOR · ' + longitudinal;
        }
        return event.status === 'incorporated' ? eaEvolutionLabel(event.evolution).toUpperCase() : 'BORRADOR';
    }

    function eaCardSubtitle(event) {
        var observationSuffix = ' · Observación de esta visita (' + event.observation_id + ')';
        if (!eaIsLongitudinalEvolution(event.evolution)) {
            return 'Nuevo episodio · ' + event.episode_id + observationSuffix;
        }
        var basis = event.basis && typeof event.basis === 'object' ? event.basis : {};
        var subtitle = eaEvolutionLabel(event.evolution) + ' · episodio ' + event.episode_id +
            ' · sobre la observación ' + String(basis.observation_id || '');
        if (event.evolution === 'recurrence') subtitle += ' del episodio ' + String(basis.episode_id || '');
        return subtitle + observationSuffix;
    }

    // C-088 VIS-03: la insignia de estado de cada tarjeta EA lleva la marca
    // del tratamiento del máster G0 v0.4 (ámbar/naranja, casi cuadrada y
    // pequeña), aplicado por CSS acotado en la página. La marca solo alcanza
    // a estas insignias de tarjeta EA; el resto de insignias (recuento,
    // sección) conserva intacto el cierre VIS-01.
    function eaCardBadgeClass(event) {
        if (event.status === 'draft') return 'status-badge--ea-card status-badge--pending';
        return 'status-badge--ea-card ' + (EA_EVOLUTION_BADGE_CLASS[event.evolution] || '');
    }

    function applyEaStyle(element, styles) {
        if (!element || !element.style) return element; // entornos de prueba sin CSSOM
        Object.keys(styles).forEach(function (key) { element.style[key] = styles[key]; });
        return element;
    }

    function createEaDraft() {
        if (!currentFollowupVisit) return null;
        var draft = {
            episode_id: nextEaEpisodeId(),
            observation_id: nextEaObservationId(),
            suspect_ids: [],
            status: 'draft',
            description: '',
            evolution: 'no_consta',
            severity: '',
            expanded: true
        };
        currentFollowupVisit.adverse_events.push(draft);
        renderEaZone();
        return draft;
    }

    // T01-B: incorporar exige descripción no vacía; una descripción vacía
    // permanece solo como borrador y nunca entra en la representación preparada.
    function incorporateEaDraft(episodeId) {
        var event = findEaEvent(episodeId);
        if (!event || event.status !== 'draft') return false;
        if (String(event.description || '').trim() === '') return false;
        event.status = 'incorporated';
        renderEaZone();
        return true;
    }

    // D07: nada se descarta sin confirmación explícita, ni siquiera en memoria.
    function discardEaEvent(episodeId) {
        var event = findEaEvent(episodeId);
        if (!event) return false;
        var message = event.status === 'incorporated' ? EA_DISCARD_MESSAGE : EA_DRAFT_DISCARD_MESSAGE;
        if (!window.confirm(message)) return false;
        (Array.isArray(event.suspect_ids) ? event.suspect_ids : []).forEach(function (id) {
            forgetEaSuspectSource(episodeId, id);
        });
        currentFollowupVisit.adverse_events = eaEventsCollection().filter(function (item) { return item !== event; });
        if (!eaIncorporatedEvents().length) hideEaContradictionNotice();
        renderEaZone();
        return true;
    }

    function setEaEventExpanded(episodeId, expanded) {
        var event = findEaEvent(episodeId);
        if (!event) return false;
        event.expanded = expanded === true;
        renderEaZone();
        return true;
    }

    function setEaEventField(episodeId, field, value) {
        var event = findEaEvent(episodeId);
        if (!event) return false;
        if (field === 'description') {
            event.description = String(value === null || value === undefined ? '' : value);
            // Invariante T01-B: descripción vacía solo puede estar en borrador.
            if (event.status === 'incorporated' && String(event.description).trim() === '') event.status = 'draft';
        } else if (field === 'evolution') {
            // D4b-2 (#867): la evolución de una ficha longitudinal la declara
            // la acción elegida sobre el episodio anterior; no se edita aquí.
            if (eaIsLongitudinalEvolution(event.evolution)) return false;
            if (!EA_EVOLUTION_OPTIONS.some(function (option) { return option.value === value; })) return false;
            event.evolution = value;
        } else if (field === 'severity') {
            if (String(value || '').trim() === '') { event.severity = ''; } else {
                if (EA_SEVERITY_OPTIONS.indexOf(value) < 0) return false;
                event.severity = value;
            }
        } else {
            return false;
        }
        renderEaZone();
        return true;
    }

    function updateEaSummary() {
        var summary = byId('fhSegEaSummary');
        if (!summary) return;
        var incorporated = eaIncorporatedEvents();
        var text = incorporated.length + ' observación/es en esta visita · ' + incorporated.length + ' episodio/s relacionado/s';
        var presentEl = byId('fhSeguimientoEaPresente');
        if (presentEl && presentEl.value === 'si' && incorporated.length === 0) {
            text += ' · El acto declara «Sí» sin EA incorporados todavía; la representación preparada no lleva ningún EA.';
        }
        summary.textContent = text;
    }

    function renderEaZone() {
        var list = byId('fhSegEaList');
        if (!list) return;
        // B (#869): el editor de causalidad vive temporalmente dentro de una
        // fila. Volver a llevarlo a su sitio antes de vaciar la lista evita que
        // clearChildren lo destruya; el refresco posterior lo recoloca.
        returnEaCausalitySectionHome(byId('modSeguimientoCausalidad'));
        F.clearChildren(list);
        var events = eaEventsCollection();
        var empty = byId('fhSegEaEmpty');
        if (empty) empty.classList.toggle('hidden', events.length > 0);
        var countBadge = byId('fhSegEaCountBadge');
        if (countBadge) countBadge.textContent = String(events.length);
        events.forEach(function (event, index) { list.appendChild(buildEaCard(event, index)); });
        renderFollowupPriorEpisodes();
        updateEaSummary();
        refreshEaCausalityEditor();
    }

    // HANDOFF punto 3 (decisión de Sil 08-11): episodio del modelo de EA del
    // paciente de sesión con el episode_id dado (mismo patrón que
    // priorSuspectsForEvent). Devuelve null si no está disponible: el detalle
    // de causalidad es informativo y nunca lanza.
    function modelEpisodeForCausalityDetail(episodeId) {
        var targetEpisodeId = String(episodeId || '');
        if (targetEpisodeId === '') return null;
        var patient = null;
        try {
            var runtime = window.FarmaciaPatientFlowRuntime;
            patient = runtime && typeof runtime.getCurrentPatient === 'function' ? runtime.getCurrentPatient() : null;
        } catch (error) {
            patient = null;
        }
        if (!patient) return null;
        var model = patient.ea_episodes && patient.ea_episodes.model ? patient.ea_episodes.model : null;
        var episodes = model && Array.isArray(model.episodes) ? model.episodes : [];
        for (var index = 0; index < episodes.length; index += 1) {
            var modelEpisode = episodes[index];
            if (!modelEpisode || typeof modelEpisode !== 'object') continue;
            if (String(modelEpisode.episode_id || '') !== targetEpisodeId) continue;
            return modelEpisode;
        }
        return null;
    }

    // D4b-2 (#867): lista real de episodios anteriores del libro. Un episodio
    // sin acciones ofrecidas (ambiguo) se muestra sin botones: se revisa en
    // origen, nunca se elige por el clínico.
    function buildFollowupPriorEpisode(episode) {
        var item = createElement('div', 'ea-t01-prior-episode');
        item.setAttribute('data-episode-id', String(episode && episode.episode_id || ''));
        applyEaStyle(item, { border: '1px solid var(--nx-color-borde)', borderRadius: '10px', padding: '10px 12px', marginBottom: '8px', background: 'var(--nx-color-superficie)', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' });
        var textGroup = createElement('div');
        applyEaStyle(textGroup, { flex: '1 1 auto', minWidth: '0' });
        textGroup.appendChild(createElement('div', 'card-title card-title--tight', String(episode.description || '')));
        var meta = [];
        if (String(episode.statusText || '').trim() !== '') meta.push(String(episode.statusText).trim());
        if (meta.length) textGroup.appendChild(createElement('p', 'search-card__hint', meta.join(' · ')));
        if (episode.ambiguous === true) textGroup.appendChild(createElement('p', 'search-card__hint', 'Revisar en origen: estado ambiguo'));
        // Detalle de causalidad en solo lectura (HANDOFF punto 3): el episodio
        // del modelo con este episode_id, debajo de la descripción/estado y
        // antes de los botones. Sin módulo cargado o sin episodio no se añade
        // nada (sin error); los botones de continuidad no cambian.
        var causalityDetailModule = window.FarmaciaEaCausalityDetail;
        if (causalityDetailModule && typeof causalityDetailModule.render === 'function') {
            var causalityEpisode = modelEpisodeForCausalityDetail(episode && episode.episode_id);
            if (causalityEpisode) {
                try {
                    textGroup.appendChild(causalityDetailModule.render(causalityEpisode));
                } catch (causalityProblem) {
                    // Bloque informativo: sin detalle no hay error.
                }
            }
        }
        item.appendChild(textGroup);
        var actions = Array.isArray(episode.actions) ? episode.actions : [];
        var actionsRow = createElement('div', 'nx-acciones');
        var covered = eaActCoversEpisode(episode.episode_id);
        actions.forEach(function (action) {
            var label = EA_PRIOR_ACTION_LABELS[action] || String(action);
            var button = createElement('button', 'btn btn-outline btn-sm', label);
            button.type = 'button';
            button.setAttribute('data-ea-prior-action', String(action));
            button.disabled = covered;
            if (covered) {
                // El estilo btn-outline no atenúa el estado deshabilitado.
                button.title = 'Este episodio ya tiene una ficha en esta visita.';
                applyEaStyle(button, { opacity: '0.45', cursor: 'not-allowed' });
            }
            button.addEventListener('click', function () { addFollowupLongitudinalEa(episode, action); });
            actionsRow.appendChild(button);
        });
        if (actionsRow.children.length) item.appendChild(actionsRow);
        return item;
    }

    function renderFollowupPriorEpisodes() {
        var container = byId('fhSegEaPriorEpisodes');
        if (!container) return;
        F.clearChildren(container);
        var prior = followupPriorEpisodes();
        var episodes = Array.isArray(prior.episodes) ? prior.episodes : [];
        if (!episodes.length) {
            var message;
            if (prior.status === 'ok') {
                message = 'Sin EA anteriores en el libro para este paciente.';
            } else if (prior.status === 'unavailable') {
                message = 'Historia de EA del libro no disponible para este paciente.';
            } else {
                message = 'No se puede ofrecer la historia de EA: ' + String(prior.reason || prior.status) + '.';
            }
            container.appendChild(createElement('p', 'search-card__hint', message));
            return;
        }
        episodes.forEach(function (episode) { container.appendChild(buildFollowupPriorEpisode(episode)); });
    }

    function buildEaCard(event, index) {
        var card = createElement('div', 'ea-t01-card');
        applyEaStyle(card, { border: '1px solid var(--nx-color-borde)', borderRadius: '10px', padding: '12px 14px', marginBottom: '10px', background: 'var(--nx-color-superficie)' });
        card.setAttribute('data-episode-id', event.episode_id);
        card.setAttribute('data-ea-status', event.status);

        var header = createElement('div');
        applyEaStyle(header, { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' });
        header.appendChild(createElement('span', 'nx-etiqueta status-badge', String(index + 1)));
        var textGroup = createElement('div');
        applyEaStyle(textGroup, { flex: '1 1 auto', minWidth: '0' });
        var title = createElement('div', 'card-title card-title--tight', eaCardTitle(event));
        var subtitle = createElement('div', 'search-card__hint', eaCardSubtitle(event));
        textGroup.appendChild(title);
        textGroup.appendChild(subtitle);
        header.appendChild(textGroup);
        var badge = createElement('span', 'nx-etiqueta status-badge' + (eaCardBadgeClass(event) ? ' ' + eaCardBadgeClass(event) : ''), eaCardBadgeText(event));
        header.appendChild(badge);
        var toggleButton = createElement('button', 'btn btn-sm btn-outline', event.expanded ? 'Ocultar' : 'Revisar');
        toggleButton.type = 'button';
        toggleButton.addEventListener('click', function () { setEaEventExpanded(event.episode_id, !event.expanded); });
        header.appendChild(toggleButton);
        var discardButton = createElement('button', 'btn btn-sm btn-outline', event.status === 'incorporated' ? 'Descartar' : 'Descartar borrador');
        discardButton.type = 'button';
        discardButton.addEventListener('click', function () { discardEaEvent(event.episode_id); });
        header.appendChild(discardButton);
        card.appendChild(header);

        if (!event.expanded) return card;

        var body = createElement('div');
        applyEaStyle(body, { marginTop: '10px' });

        body.appendChild(createElement('span', 'nx-campo__etiqueta', 'Descripción original del EA (obligatoria al finalizar nuevo episodio)'));
        var descriptionInput = document.createElement('textarea');
        descriptionInput.className = 'nx-campo__control';
        descriptionInput.rows = 2;
        descriptionInput.setAttribute('aria-label', 'Descripción original del EA (obligatoria al finalizar nuevo episodio)');
        descriptionInput.setAttribute('data-ea-field', 'description');
        descriptionInput.value = String(event.description || '');
        // Actualización parcial: reescribir la lista en cada tecla perdería el foco.
        descriptionInput.addEventListener('input', function () {
            event.description = descriptionInput.value;
            // Invariante T01-B: descripción vacía solo puede estar en borrador.
            if (event.status === 'incorporated' && String(event.description).trim() === '') event.status = 'draft';
            // B (#869): escribir la descripción es el acto de incorporación; no
            // hay botón «Incorporar al acto» que lo decida por separado.
            else if (event.status === 'draft' && String(event.description).trim() !== '') event.status = 'incorporated';
            title.textContent = eaCardTitle(event);
            badge.textContent = eaCardBadgeText(event);
            badge.className = 'nx-etiqueta status-badge' + (eaCardBadgeClass(event) ? ' ' + eaCardBadgeClass(event) : '');
            discardButton.textContent = event.status === 'incorporated' ? 'Descartar' : 'Descartar borrador';
            card.setAttribute('data-ea-status', event.status);
            updateEaSummary();
            // La descripción forma parte de la identidad visible del episodio:
            // un EA que deja de estar incorporado no sigue ofreciéndose como
            // episodio evaluable (fail-closed).
            refreshEaCausalityEditor();
        });
        body.appendChild(descriptionInput);
        // B (#869): hueco de codificación de solo lectura. La codificación
        // normalizada (MedDRA/CTCAE) está aparcada: nunca se muestra un código
        // ni se deduce alguno a partir de la descripción.
        var codingSlot = createElement('p', 'search-card__hint', 'Término codificado: pendiente de codificar');
        codingSlot.setAttribute('data-ea-coding-slot', '');
        body.appendChild(codingSlot);

        // VIS-04: ambos controles clínicos comparten la fila del maestro G0.
        var clinicalGrid = createElement('div', 'ea-t01-clinical-grid');
        var evolutionField = createElement('div', 'ea-t01-clinical-field');
        evolutionField.appendChild(createElement('span', 'nx-campo__etiqueta', 'Evolución documentada en esta visita'));
        if (eaIsLongitudinalEvolution(event.evolution)) {
            // D4b-2 (#867): la evolución de una ficha longitudinal es la acción
            // elegida sobre el episodio anterior; se muestra fija, no se elige.
            evolutionField.appendChild(createElement('p', 'search-card__hint', eaEvolutionLabel(event.evolution)));
        } else {
            var evolutionSelect = buildSelectControl(EA_EVOLUTION_OPTIONS, event.evolution);
            evolutionSelect.setAttribute('aria-label', 'Evolución documentada en esta visita');
            evolutionSelect.setAttribute('data-ea-field', 'evolution');
            evolutionSelect.addEventListener('change', function () { setEaEventField(event.episode_id, 'evolution', evolutionSelect.value); });
            evolutionField.appendChild(evolutionSelect);
        }
        clinicalGrid.appendChild(evolutionField);

        var severityField = createElement('div', 'ea-t01-clinical-field');
        severityField.appendChild(createElement('span', 'nx-campo__etiqueta', 'Gravedad clínica si se ha registrado (opcional)'));
        var severitySelect = buildSelectControl(EA_SEVERITY_OPTIONS, event.severity, 'No consta');
        severitySelect.setAttribute('aria-label', 'Gravedad clínica si se ha registrado (opcional)');
        severitySelect.setAttribute('data-ea-field', 'severity');
        severitySelect.addEventListener('change', function () { setEaEventField(event.episode_id, 'severity', severitySelect.value); });
        severityField.appendChild(severitySelect);
        clinicalGrid.appendChild(severityField);
        body.appendChild(clinicalGrid);

        // B (#869): una fila = descripción, hueco de codificación, gravedad y
        // evolución. Sin controles de maqueta, sin botón de incorporación y sin
        // textos de ayuda redundantes. Los candidatos a sospechosos siguen
        // siendo seleccionables explícitamente y solo viven en memoria de
        // edición de la ficha.
        body.appendChild(createElement('div', 'nx-campo__etiqueta', 'Medicamentos señalados expresamente como sospechosos'));
        // F1 (#867): la sospecha de la visita anterior es REFERENCIA, nunca
        // selección. Se muestra antes de la lista, sin inputs ni controles:
        // el profesional debe preguntar y marcar en esta visita lo que persista.
        var priorSuspects = priorSuspectsForEvent(event);
        if (priorSuspects.length > 0) {
            var priorBlock = createElement('div', 'ea-prior-suspects');
            priorBlock.appendChild(document.createTextNode('Sospechosos de la visita anterior (referencia): ' + priorSuspects.join(' · ')));
            priorBlock.appendChild(createElement('p', 'search-card__hint ea-prior-suspects__warning', 'Referencia, no marcada. Pregunte activamente por ellos y marque en la lista siguiente los que sigan siendo sospechosos en esta visita; si no los marca, no se registran.'));
            body.appendChild(priorBlock);
        }
        var demoSuspects = createElement('div', 'ea-suspect-list');
        applyEaStyle(demoSuspects, { display: 'flex', flexWrap: 'wrap', gap: '8px' });
        // G0 FH-EA-02: solo medicamentos ya identificados por el profesional o
        // por una línea explícita, con nombre real; ninguna opción implica
        // exposición, tratamiento activo ni causa. Cada episodio conserva sus
        // propias selecciones, sin usar el modelo singular legacy de
        // causalidad.
        renderEaEpisodeSuspects(event, demoSuspects);
        body.appendChild(demoSuspects);
        card.appendChild(body);
        return card;
    }

    function showEaContradictionNotice() {
        var notice = byId('fhSegEaContradictionNotice');
        if (notice) notice.classList.remove('hidden');
    }

    function hideEaContradictionNotice() {
        var notice = byId('fhSegEaContradictionNotice');
        if (notice) notice.classList.add('hidden');
    }

    // Snapshot desacoplado del bloque EA del acto en edición. Devuelve objetos
    // nuevos (copia profunda de escalares): editar la UI o la colección después
    // nunca muta un snapshot ya construido. Sin actId, fechas, autoría ni
    // metadatos fabricados: la única fecha es la del acto, y solo si está
    // registrada. Solo entran EA incorporados; los borradores no forman parte
    // de la representación preparada.
    function buildEaActBlockSnapshot() {
        if (!currentFollowupVisit) return null;
        captureCommonAdverseEvent();
        var presentEl = byId('fhSeguimientoEaPresente');
        var present = presentEl && presentEl.value ? presentEl.value : 'no_consta';
        var events = eaIncorporatedEvents().map(function (event) {
            return {
                episode_id: String(event.episode_id || ''),
                observation_id: String(event.observation_id || ''),
                description: String(event.description || ''),
                evolution: event.evolution || 'no_consta',
                severity: String(event.severity || '')
            };
        });
        var snapshot = {
            present: present,
            event_count: events.length,
            observation_count: events.length,
            draft_count: eaEventsCollection().filter(function (event) { return event.status === 'draft'; }).length,
            events: events
        };
        // T01-B fail-closed (C-088 SPEC-01): la presencia «Sí» no puede producir
        // una representación preparada del acto sin al menos un EA documentado.
        // En ese estado no existe bloque preparado: se devuelve null, nunca un
        // bloque «Sí» vacío. El borrador solo vive en la colección en edición.
        if (present === 'si' && events.length === 0) return null;
        var fechaEl = byId('fhSegFecha');
        var fecha = fechaEl && fechaEl.value && String(fechaEl.value).trim() ? String(fechaEl.value).trim() : '';
        // C-088 SPEC-03: act_date solo cuando el profesional registró la fecha
        // en este acto (evento real sobre fhSegFecha). El autorrelleno de
        // inicialización no es registro: la ausencia permanece ausente y nunca
        // se infiere.
        if (fecha && currentFollowupVisit.act_date_recorded === true) snapshot.act_date = fecha;
        return snapshot;
    }

    // C-088 SPEC-03: el estado «registrada por el profesional» lo lleva el
    // acto en edición. Cualquier cambio real sobre fhSegFecha (evento change
    // o input del usuario) lo marca; el valor programático de inicialización
    // no dispara eventos y por tanto no marca nada.
    (function wireEaActDateRecording() {
        var fechaEl = typeof document !== 'undefined' && document.getElementById ? document.getElementById('fhSegFecha') : null;
        if (!fechaEl || typeof fechaEl.addEventListener !== 'function') return;
        function markActDateRecorded() {
            if (currentFollowupVisit) currentFollowupVisit.act_date_recorded = true;
            if (currentFollowupVisit) updateExportInterlock();
            updateFollowupBridgeRawExportAvailability();
        }
        fechaEl.addEventListener('change', markActDateRecorded);
        fechaEl.addEventListener('input', markActDateRecorded);
    })();

    // Frontera de salidas singulares (#795): TXT/JARA, CSV y Excel solo pueden
    // representar exactamente un EA incorporado. Ante 0..N fuera de ese caso,
    // la acción debe negarse de forma visible: nunca exportar solo el primero
    // ni proclamar entrega íntima de la colección.
    function eaSingularExportBlockReason() {
        var presentEl = byId('fhSeguimientoEaPresente');
        var present = presentEl && presentEl.value ? presentEl.value : 'no_consta';
        var incorporated = eaIncorporatedEvents();
        if (present === 'si') {
            if (incorporated.length === 1) return '';
            if (incorporated.length === 0) return 'Exportación no realizada: el acto declara «Sí» pero no tiene EA incorporados, y el formato singular de esta salida no puede representar esa situación. No se ha copiado ni entregado nada.';
            return 'Exportación no realizada: este acto tiene ' + incorporated.length + ' EA incorporados y el formato singular de esta salida solo representa uno. Se bloquea la entrega para no truncar la colección 0..N; no se exporta solo el primer EA.';
        }
        if (incorporated.length) return 'Exportación no realizada: el acto tiene EA incorporados sin presencia «Sí»; concilie el acto antes de exportar.';
        return '';
    }

    // FH-EA-MANUAL-01: proyección EA 0..N de las DOS salidas manuales de
    // Seguimiento (TXT JARA y Excel WO8 manual). La proyección es local: nunca
    // muta currentFollowupVisit.adverse_events ni el estado de sospechosos, y
    // no decide causalidad. La asociación explícita `line:<linea_id>` solo
    // distribuye el EA a la parte específica si la línea está realmente
    // dispensada y la marca de sospecha sigue siendo verificable.
    var EA_MANUAL_SCOPE_COMMON = 'COMÚN';
    var EA_MANUAL_FRAGMENT_SEPARATOR = ' | ';
    var EA_MANUAL_UNASSOCIATED_SUSPECT = 'Sin sospechoso seleccionado';
    var EA_MANUAL_NO_ACTION = 'No consta';
    var EA_MANUAL_CAUSALITY_NOT_EVALUATED = 'No evaluada';
    var EA_MANUAL_UNVERIFIED_SOURCE_LABEL = '(fuente no verificada)';

    // El separador de fragmentos es ' | '; cualquier '|' o '\' del contenido
    // se escapa para que la celda siga siendo un único campo TSV inequívoco.
    function eaManualEscapeCellText(value) {
        return String(value === null || value === undefined ? '' : value)
            .replace(/\\/g, '\\\\')
            .replace(/\|/g, '\\|');
    }

    function eaManualScopeLabel(lineId) {
        return lineId ? 'LÍNEA ' + lineId : EA_MANUAL_SCOPE_COMMON;
    }

    function eaManualEventIdentity(event) {
        return String(event.episode_id || '') + '/' + String(event.observation_id || '');
    }

    function eaManualEventSuspectIds(event) {
        var suspects = Array.isArray(event.suspect_ids) ? event.suspect_ids.slice() : [];
        return suspects.length ? suspects.join('; ') : EA_MANUAL_UNASSOCIATED_SUSPECT;
    }

    // La etiqueta de un sospechoso solo se usa si su fuente es verificable; si
    // no lo es se conserva la referencia explícita y se declara que no está
    // verificada, sin reasociar por nombre ni inventar identidad.
    function eaManualEventSuspectNames(event) {
        var suspects = Array.isArray(event.suspect_ids) ? event.suspect_ids.slice() : [];
        if (!suspects.length) return EA_MANUAL_UNASSOCIATED_SUSPECT;
        var candidatesById = {};
        getEaNamedDrugCandidates().forEach(function (candidate) { candidatesById[candidate.id] = candidate.label; });
        return suspects.map(function (suspectId) {
            if (eaSuspectMarkIsPending(event.episode_id, suspectId)) {
                return suspectId + ' ' + EA_MANUAL_UNVERIFIED_SOURCE_LABEL;
            }
            return candidatesById[suspectId] || suspectId;
        }).join('; ');
    }

    // REHACER 1 (P1-B): el informe de texto debe identificar de forma
    // inequívoca a cada sospechoso vigente con su referencia explícita
    // `line:<linea_id>` u `other:<uid>`, porque dos medicamentos distintos
    // pueden compartir nombre y el nombre legible por sí solo no los distingue.
    // No infiere causalidad ni cambia la asociación: solo rotula la referencia
    // ya marcada. La ausencia y el estado de fuente no verificada se conservan.
    function eaManualEventSuspectReferences(event) {
        var suspects = Array.isArray(event.suspect_ids) ? event.suspect_ids.slice() : [];
        if (!suspects.length) return EA_MANUAL_UNASSOCIATED_SUSPECT;
        var candidatesById = {};
        getEaNamedDrugCandidates().forEach(function (candidate) { candidatesById[candidate.id] = candidate.label; });
        return suspects.map(function (suspectId) {
            if (eaSuspectMarkIsPending(event.episode_id, suspectId)) {
                return suspectId + ' ' + EA_MANUAL_UNVERIFIED_SOURCE_LABEL;
            }
            var label = candidatesById[suspectId];
            return label ? label + ' (' + suspectId + ')' : suspectId;
        }).join('; ');
    }

    function eaManualEventSeverity(event) {
        var severity = String(event.severity || '').trim();
        return 'Gravedad: ' + (severity || 'No consta') + ' · Evolución: ' + eaEvolutionLabel(event.evolution);
    }

    function eaManualEventFieldText(event, field) {
        if (field === 'identity') return eaManualEventIdentity(event);
        if (field === 'description') return String(event.description || '');
        if (field === 'severity') return eaManualEventSeverity(event);
        if (field === 'suspect_ids') return eaManualEventSuspectIds(event);
        if (field === 'suspect_names') return eaManualEventSuspectNames(event);
        if (field === 'causality_naranjo' || field === 'causality_karch') return EA_MANUAL_CAUSALITY_NOT_EVALUATED;
        if (field === 'action') return EA_MANUAL_NO_ACTION;
        return '';
    }

    // Un fragmento por EA y ámbito, en el orden COMÚN → LÍNEA <id>: cada celda
    // G lleva exactamente un fragmento por EA, de modo que el fragmento i de
    // cada columna describe el mismo EA y su identidad, descripción,
    // gravedad/evolución y sospechosos quedan alineados sin agrupar ni
    // deduplicar. El separador ' | ' queda reservado al límite entre
    // fragmentos, y el contenido se escapa para que la celda siga siendo un
    // único campo TSV inequívoco.
    function eaManualCellText(entries) {
        return entries.map(function (entry) {
            return entry.scope + ': ' + eaManualEscapeCellText(entry.text);
        }).join(EA_MANUAL_FRAGMENT_SEPARATOR);
    }

    // Clasificación local EA → parte común / específica de cada fila. Reglas:
    //  · sospechoso `line:<id>` de una línea realmente dispensada y con marca
    //    verificable → parte específica de esa línea (puede ser más de una);
    //  · cualquier otro EA (sin sospechoso, `other:<uid>` explícito, línea
    //    histórica o no dispensada) → parte común de TODAS las filas;
    //  · una asociación explícita a una línea dispensada cuya fuente no puede
    //    verificarse no se reasocia: la proyección falla cerrada.
    function buildEaManualProjection() {
        var incorporated = eaIncorporatedEvents();
        var dispensed = currentFollowupVisit && Array.isArray(currentFollowupVisit.dispensed_line_ids)
            ? currentFollowupVisit.dispensed_line_ids.slice() : [];
        var projection = { common: [], byLine: {}, blockReason: '' };
        dispensed.forEach(function (lineId) { projection.byLine[lineId] = []; });
        incorporated.forEach(function (event) {
            var explicitLines = [];
            var unverifiable = [];
            (Array.isArray(event.suspect_ids) ? event.suspect_ids : []).forEach(function (suspectId) {
                if (String(suspectId).indexOf('line:') !== 0) return;
                var lineId = String(suspectId).slice('line:'.length);
                if (dispensed.indexOf(lineId) < 0) return;
                if (eaSuspectMarkIsPending(event.episode_id, suspectId)) { unverifiable.push(suspectId); return; }
                if (explicitLines.indexOf(lineId) < 0) explicitLines.push(lineId);
            });
            if (unverifiable.length && !projection.blockReason) {
                projection.blockReason = 'Exportación no realizada: la asociación explícita de un EA con una línea dispensada está pendiente de reconciliación (fuente ausente o identidad modificada) y el EA no puede clasificarse fielmente entre la parte común y la específica de cada fila. Reconcilie la sospecha desvinculando y volviendo a marcar; no se ha copiado nada.';
            }
            if (explicitLines.length) {
                explicitLines.forEach(function (lineId) { projection.byLine[lineId].push(String(event.episode_id)); });
            } else {
                projection.common.push(String(event.episode_id));
            }
        });
        return projection;
    }

    // Frontera de las DOS salidas manuales (#FH-EA-MANUAL-01): representan la
    // colección EA 0..N, así que dejan de bloquear por recuento. Siguen
    // fallando cerradas la presencia contradictoria, el «Sí» sin EA y la
    // asociación explícita no verificable. La guardia singular anterior
    // (eaSingularExportBlockReason) queda intacta para CSV y Export V2.
    function eaManualOutputsBlockReason() {
        var presentEl = byId('fhSeguimientoEaPresente');
        var present = presentEl && presentEl.value ? presentEl.value : 'no_consta';
        var incorporated = eaIncorporatedEvents();
        if (present === 'si' && incorporated.length === 0) {
            return 'Exportación no realizada: el acto declara «Sí» pero no tiene EA incorporados, así que la representación preparada no lleva ningún EA. No se ha copiado ni entregado nada.';
        }
        if (present !== 'si' && incorporated.length) {
            return 'Exportación no realizada: el acto tiene EA incorporados sin presencia «Sí»; concilie el acto antes de exportar.';
        }
        return buildEaManualProjection().blockReason || eaCausalityOutputs('').blockReason;
    }

    function guardEaManualOutputs() {
        var reason = eaManualOutputsBlockReason();
        syncEaExportGuardNotice(reason);
        return !reason;
    }

    // REHACER 1 (P1-A): una celda de Excel admite como máximo 32767 caracteres.
    // Es un guard propio del DESTINO libro, deliberadamente separado de la
    // validación clínica compartida para no bloquear el informe TXT, que no
    // tiene ese límite. Se aplica sobre las celdas finales ya saneadas y antes
    // de tocar el portapapeles: ante un exceso se niega de forma visible y
    // nunca se trunca ni se copia un TSV fuera de especificación.
    var EA_MANUAL_EXCEL_CELL_LIMIT = 32767;

    function eaManualExcelCellBlockReason(rows) {
        if (!Array.isArray(rows)) return '';
        for (var rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
            var row = Array.isArray(rows[rowIndex]) ? rows[rowIndex] : [];
            for (var cellIndex = 0; cellIndex < row.length; cellIndex += 1) {
                var value = row[cellIndex];
                var length = String(value === null || value === undefined ? '' : value).length;
                if (length > EA_MANUAL_EXCEL_CELL_LIMIT) {
                    return 'Copia no realizada: una celda de la fila ' + (rowIndex + 1) + ' tiene ' + length + ' caracteres y supera el límite de ' + EA_MANUAL_EXCEL_CELL_LIMIT + ' de Excel, así que la fila no se puede transferir sin truncar datos clínicos. Divida el acto o abrevie el texto de ese EA. No se ha copiado nada.';
                }
            }
        }
        return '';
    }

    function guardEaManualExcelRows(rows) {
        var reason = eaManualExcelCellBlockReason(rows);
        syncEaExportGuardNotice(reason);
        return !reason;
    }

    // Objeto EA de UNA fila WO8: parte común primero y después la parte
    // específica de esa línea dispensada. Respeta las claves que ya consume
    // FarmaciaExcelRowExport (ea_id, descripcion, gravedad, farmaco_sospechoso_*,
    // causalidad_*, accion) sin tocar el esquema de 62 columnas.
    function buildEaManualRowEaObject(projection, lineId) {
        var common = projection.common.map(findEaEvent).filter(Boolean);
        var specific = (projection.byLine[lineId] || []).map(findEaEvent).filter(Boolean);
        var entries = common.map(function (event) { return { scope: EA_MANUAL_SCOPE_COMMON, event: event }; })
            .concat(specific.map(function (event) { return { scope: eaManualScopeLabel(lineId), event: event }; }));
        function cell(field) {
            return eaManualCellText(entries.map(function (entry) {
                return { scope: entry.scope, text: eaManualEventFieldText(entry.event, field) };
            }));
        }
        return {
            ea_id: cell('identity'),
            descripcion: cell('description'),
            gravedad: cell('severity'),
            farmaco_sospechoso_id: cell('suspect_ids'),
            farmaco_sospechoso_nombre: cell('suspect_names'),
            causalidad_naranjo: cell('causality_naranjo'),
            causalidad_karch: cell('causality_karch'),
            accion: cell('action')
        };
    }

    function syncEaExportGuardNotice(reason) {
        var notice = byId('fhSegEaExportGuardNotice');
        if (!notice) return;
        var text = reason === undefined ? eaSingularExportBlockReason() : reason;
        var span = notice.querySelector ? notice.querySelector('span') : null;
        if (span) span.textContent = text;
        notice.classList.toggle('hidden', !text);
    }

    function guardEaSingularExport() {
        var reason = eaSingularExportBlockReason();
        syncEaExportGuardNotice(reason);
        return !reason;
    }

    // C-088 SPEC-02: frontera EA de la copia estructurada demo (v2). La
    // proyección v2 (FarmaciaExportV2FollowupActiveLinesAdapter) valida su
    // entrada con campos cerrados (technical/context/visit/activeLines) y no
    // contiene ningún campo EA: no puede representar la colección 0..N ni su
    // presencia en ningún caso. Mientras el acto tenga cobertura EA («Sí» o
    // EA incorporados), la acción debe negarse de forma visible sin copiar,
    // igual que las salidas singulares; sin cobertura EA conserva su
    // comportamiento previo. Sin cambios de formato ni de destino.
    function eaV2CopyBlockReason() {
        var presentEl = byId('fhSeguimientoEaPresente');
        var present = presentEl && presentEl.value ? presentEl.value : 'no_consta';
        var incorporated = eaIncorporatedEvents();
        if (present !== 'si' && incorporated.length === 0) return '';
        var coverage = (present === 'si' && incorporated.length === 0)
            ? 'el acto declara «Sí» pero no tiene EA incorporados'
            : 'este acto tiene ' + incorporated.length + ' EA incorporado' + (incorporated.length === 1 ? '' : 's');
        return 'Copia no realizada: ' + coverage + ', y la copia estructurada demo (v2) aún no representa la cobertura EA del acto (colección 0..N); copiar omitiría el bloque EA. No se ha copiado nada.';
    }

    function syncBiologicControls(patient) {
        var lineaPrincipal = document.getElementById('fhSegLineaPrincipal');
        var estadoLinea = document.getElementById('fhSegEstadoLinea');
        var cards = document.getElementById('fhSegLineCards');

        if (!patient) {
            currentBiologicLines = [];
            if (currentFollowupVisit) {
                currentFollowupVisit.selected_line_ids = [];
                currentFollowupVisit.dispensed_line_ids = [];
                currentFollowupVisit.editing_line_id = '';
                currentFollowupVisit.line_state = {};
            }
            syncEditorOptions();
            if (estadoLinea) estadoLinea.value = '';
            if (cards) F.clearChildren(cards);
            refreshLineSummary();
            F.clearChildren(document.getElementById('fhSegTratamientoGrid'));
            restoreEditingLineState();
            updateExportInterlock();
            return;
        }

        if (!currentFollowupVisit || currentFollowupVisit.cip !== patient.cip) createFollowupVisit(patient.cip);
        currentBiologicLines = getPatientBiologicLines(patient);
        var activeLines = currentBiologicLines.filter(function (line) { return line.estado_linea === 'active'; });

        if (!lineaPrincipal) return;
        currentFollowupVisit.selected_line_ids = activeLines.length === 1 ? [activeLines[0].linea_id] : [];
        currentFollowupVisit.dispensed_line_ids = [];
        currentFollowupVisit.editing_line_id = activeLines.length === 1 ? activeLines[0].linea_id : '';
        currentFollowupVisit.line_state = {};
        syncEditorOptions();
        renderBiologicLineCards();
        restoreEditingLineState();
        applySelectedBiologicLine();
        updateExportInterlock();
    }

    // Solo lectura. La línea abierta usa controles vivos, las demás su estado capturado.
    function refreshLineSummary() {
        const review = byId('segReview');
        if (!review) return;
        const visit = currentFollowupVisit;
        const editing = visit?.editing_line_id;
        const selected = visit?.selected_line_ids || [];
        const movement = byId('fhSegTipoRelacionTerapia');
        review.replaceChildren();
        byId('segName').textContent = 'Selecciona una línea';
        const cards = byId('fhSegLineCards');
        if (!cards?.querySelectorAll) return;
        const lines = new Map(currentBiologicLines.map(line => [line.linea_id, line]));
        cards.querySelectorAll('.fh30-card-row').forEach(row => {
            const button = row.querySelector('button');
            const id = button.dataset.lineId;
            const line = lines.get(id);
            if (!line) return;
            const here = editing === id;
            const on = selected.includes(id);
            const name = line.farmaco_nombre || line.nombre_comercial || line.nombre_linea || line.principio_activo || 'Línea sin nombre';
            if (here) byId('segName').textContent = name;
            row.querySelector('.seg-line-card__name').textContent = name;
            row.querySelector('.seg-status').textContent = here ? 'En edición' : on ? 'En esta visita' : 'Incluir en la visita';
            button.hidden = here;
            button.textContent = on ? 'Editar línea' : 'Incluir y editar';
            button.setAttribute('aria-current', String(here));
            const label = line.pauta_codigo === 'OTRO' ? line.pauta_otro_texto : currentTreatmentPautaLabel(line.pauta_codigo);
            row.querySelector('.seg-dose').textContent = [
                line.dosis || line.dosis_texto || 'Dosis sin registrar', line.via || 'Vía sin registrar',
                label || line.pauta || 'Pauta sin registrar'
            ].join(' · ');
            const box = row.querySelector('.seg-metrics');
            box.replaceChildren();
            box.hidden = !on;
            if (!on) return;
            const state = here ? readVisibleLineState() : visit.line_state[id];
            const value = state?.controls?.fhSegTipoRelacionTerapia;
            const disp = isLineDispensed(id) ? 'Sí' : visit.line_recorded?.[id]?.fhSegDispensado ? 'No' : 'No consta';
            const move = Array.from(movement.options).find(o => o.value === value)?.textContent || 'No consta';
            const answers = Object.keys(state?.morisky || {}).length + ' de 4';
            const summary = createElement('div', 'seg-summary');
            summary.append(createElement('strong', '', name), createElement('small', '', id));
            const metrics = [['Dispensado',disp],['Movimiento',move],['Adherencia',answers]];
            for (const [title, text] of metrics) {
                const field = createElement('div', 'seg-metric');
                field.append(createElement('span','',title),createElement('strong','',text));
                box.append(field);
                summary.append(createElement('span','',title+' · '+text));
            }
            review.append(summary);
        });
    }

    function renderBiologicLineCards() {
        var container = document.getElementById('fhSegLineCards');
        if (!container) return;
        F.clearChildren(container);
        var activeCount = currentBiologicLines.filter(function (line) { return line.estado_linea === 'active'; }).length;
        if (activeCount) container.appendChild(createElement('p', 'seg-line-cards__empty', (currentFollowupVisit ? currentFollowupVisit.selected_line_ids.length : 0) + ' de ' + activeCount + ' líneas activas seleccionadas'));
        var historical = createElement('details', 'fh30-historical');
        var historicalCount = currentBiologicLines.length - activeCount;
        historical.appendChild(createElement('summary', '', 'Históricas (' + historicalCount + ')'));
        currentBiologicLines.forEach(function (line) {
            var selectable = line.estado_linea === 'active';
            var card = createElement('label', 'seg-line-card' + (selectable ? '' : ' seg-line-card--disabled'));
            card.dataset.lineId = line.linea_id;
            var control = createElement('input', 'seg-line-card__control');
            control.type = 'checkbox';
            control.name = 'fhSegLineCardSelection';
            control.value = line.linea_id;
            control.disabled = !selectable;
            control.setAttribute('aria-label', 'Seleccionar línea ' + line.linea_id);
            control.checked = !!currentFollowupVisit && currentFollowupVisit.selected_line_ids.indexOf(line.linea_id) >= 0;
            control.addEventListener('change', function () { toggleBiologicLineSelection(line.linea_id, control.checked); });
            var body = createElement('span', 'seg-line-card__body');
            if (selectable) body.appendChild(createElement('span', 'seg-status'));
            body.appendChild(createElement('strong', 'seg-line-card__name', line.nombre_linea || line.nombre_comercial || line.principio_activo || 'Línea sin nombre'));
            body.appendChild(createElement('code', 'seg-line-card__id', line.linea_id));
            body.appendChild(createElement('span', 'seg-line-card__meta', biologicRelationLabel(line.tipo_relacion) + ' · ' + biologicStateLabel(line.estado_linea)));
            if (line.session_new === true) {
                body.appendChild(createElement('span', 'seg-line-card__meta', 'Registrada en esta visita · aún no está en el libro'));
            }
            if (line.optimizado === true) {
                var optimizedMeta = createElement('span', 'seg-line-card__meta', 'Optimizada en la visita anterior');
                optimizedMeta.dataset.lineOptimized = '';
                body.appendChild(optimizedMeta);
            }
            card.appendChild(control);
            card.appendChild(body);
            if (selectable) {
                var row = createElement('div', 'fh30-card-row');
                var open = createElement('button', 'nx-boton nx-boton--secundario fh30-card-open', control.checked ? 'Ver detalle' : 'Seleccionar y ver detalle');
                open.type = 'button';
                open.dataset.lineId = line.linea_id;
                open.setAttribute('aria-current', String(!!currentFollowupVisit && currentFollowupVisit.editing_line_id === line.linea_id));
                open.addEventListener('click', function () {
                    selectBiologicLineById(line.linea_id);
                    if (currentFollowupVisit?.editing_line_id !== line.linea_id) setEditingLine(line.linea_id);
                    byId('fhSegDispensado')?.focus({preventScroll:true});
                });
                body.appendChild(createElement('span','seg-dose'));
                const source = biologicSourceLabel(line.source_type, line.fuente, '');
                if (source) body.appendChild(createElement('span','seg-source',source === 'seguimiento_otro_farmaco' ? 'Otros fármacos' : source));
                row.appendChild(card);
                row.appendChild(createElement('div','seg-metrics'));
                row.appendChild(open);
                container.appendChild(row);
            } else historical.appendChild(card);
            // Fuera de la etiqueta de selección. Consultar no cambia la visita.
            (selectable ? row : historical).appendChild(fichaButton(() => ({
                name: selectable
                    ? line.farmaco_nombre || line.nombre_comercial || line.nombre_linea || line.principio_activo
                    : [...new Set([line.nombre_linea, line.nombre_comercial, line.farmaco_nombre].filter(Boolean))].join(' · ') || line.principio_activo,
                code: line.codigo_nacional, registration: line.nregistro
            })));
        });
        if (historicalCount) container.appendChild(historical);
        refreshLineSummary();
        if (!currentBiologicLines.length) container.appendChild(createElement('p', 'seg-line-cards__empty', 'No hay líneas activas o históricas disponibles.'));
    }

    function selectBiologicLineById(lineId) {
        var selected = null;
        for (var i = 0; i < currentBiologicLines.length; i++) {
            if (currentBiologicLines[i].linea_id === lineId && currentBiologicLines[i].estado_linea === 'active') selected = currentBiologicLines[i];
        }
        if (!selected) return setEditingLine('');
        if (currentFollowupVisit.selected_line_ids.indexOf(lineId) < 0) toggleBiologicLineSelection(lineId, true);
        else setEditingLine(lineId);
        return selected;
    }

    function formatLineTags(value) {
        if (Array.isArray(value)) return value.map(String).filter(Boolean).join(', ');
        if (!value || typeof value !== 'object') return value == null ? '' : String(value);
        return Object.keys(value).filter(function (key) { return !!value[key]; }).map(function (key) {
            return key === 'biosimilar' ? 'Biosimilar' : key === 'es_hospitalario' ? 'Hospitalario' : key;
        }).join(', ');
    }

    function biologicSourceLabel(sourceType, fuente, fallback) {
        var explicit = firstNonEmpty(sourceType);
        var normalized = explicit.toUpperCase();
        if (normalized === 'CIMA') return 'CIMA';
        if (normalized === 'LOCAL') return 'Local Especial';
        if (normalized === 'LOCAL_PENDIENTE_DEMO') return 'Demo/local pendiente';
        return explicit || firstNonEmpty(fuente) || fallback || '';
    }

    // #876 C1: solo una línea creada EN ESTA VISITA permite editar dosis, vía y
    // pauta en «Tratamiento actual». En una línea del libro esos datos se
    // cambian con la optimización; fármaco, principio activo y presentación
    // quedan siempre de solo lectura.
    function currentTreatmentLineEditable(line) {
        return !!line && line.session_new === true;
    }

    function syncCurrentTreatmentEditable(line) {
        var editable = currentTreatmentLineEditable(line);
        var dosis = byId('fhSegDosisActual');
        if (dosis) dosis.readOnly = !editable;
        var via = byId('fhSegVia');
        if (via) via.disabled = !editable;
        var pauta = byId('fhSegPautaActual');
        if (pauta) pauta.disabled = !editable;
        var otro = byId('fhSegPautaActualOtro');
        if (otro) otro.readOnly = !editable;
    }

    function currentTreatmentPautaLabel(codigo) {
        if (!codigo) return '';
        var label = '';
        if (P && typeof P.getPautaOptions === 'function') {
            P.getPautaOptions().forEach(function (option) {
                if (option.value === codigo) label = option.label || '';
            });
        }
        return label;
    }

    function setOtherDrugCardValue(uid, field, value) {
        var list = byId('segOtrosFarmacosList');
        if (!list || typeof list.querySelector !== 'function') return;
        var control = list.querySelector('[data-uid="' + uid + '"][data-field="' + field + '"]');
        if (control) control.value = value || '';
        if (field !== 'pauta') return;
        // El selector de pauta de la tarjeta no lleva data-field: se localiza
        // desde el campo «Especificar otra pauta» de la misma tarjeta. Asignar
        // .value no dispara change: no se toca el modelo ni se repinta.
        var otro = list.querySelector('[data-uid="' + uid + '"][data-field="pautaOtro"]');
        var wrapper = otro && typeof otro.closest === 'function' ? otro.closest('.other-drug-pauta-wrapper') : null;
        var select = wrapper && typeof wrapper.querySelector === 'function' ? wrapper.querySelector('select') : null;
        if (select) select.value = value || '';
        if (otro) otro.classList.toggle('hidden', value !== 'OTRO');
    }

    // Lo editado en el panel se guarda en la línea seleccionada. No se
    // infiere nada: un campo vacío queda vacío.
    function onCurrentTreatmentEdited() {
        var line = getCurrentSelectedLine();
        if (!currentTreatmentLineEditable(line)) return;
        var dosisEl = byId('fhSegDosisActual');
        var viaEl = byId('fhSegVia');
        var pautaEl = byId('fhSegPautaActual');
        var otroEl = byId('fhSegPautaActualOtro');
        var dosisTexto = dosisEl ? String(dosisEl.value || '').trim() : '';
        var via = viaEl ? String(viaEl.value || '') : '';
        var codigo = pautaEl ? String(pautaEl.value || '') : '';
        var otroTexto = codigo === 'OTRO' && otroEl ? String(otroEl.value || '').trim() : '';
        var etiqueta = currentTreatmentPautaLabel(codigo);
        var pautaTexto = codigo === 'OTRO' ? otroTexto : etiqueta;
        if (line.other_uid) {
            // La fuente de un «otro fármaco» activo es el propio fármaco: se
            // escribe en él y su línea proyectada se sincroniza desde ahí.
            var drug = followupOtherDrugs.find(function (item) { return item.uid === line.other_uid; }) || null;
            if (!drug) return;
            drug.dosis = dosisTexto;
            drug.via = via;
            drug.pauta = etiqueta;
            drug.pautaCodigo = codigo;
            drug.pautaOtro = otroTexto;
            drug.written_by_hand = true;
            setOtherDrugCardValue(drug.uid, 'dosis', dosisTexto);
            setOtherDrugCardValue(drug.uid, 'via', via);
            setOtherDrugCardValue(drug.uid, 'pautaOtro', otroTexto);
            setOtherDrugCardValue(drug.uid, 'pauta', codigo);
            syncOtherDrugLines();
            // syncOtherDrugLines no proyecta el espejo `pauta`: se refleja en la
            // línea seleccionada para que al volver a ella el desplegable
            // conserve el código (misma semántica que la rama de línea A1).
            line.pauta = pautaTexto;
            return;
        }
        line.dosis_texto = dosisTexto;
        line.dosis = dosisTexto;
        line.via = via;
        line.pauta_codigo = codigo;
        line.pauta_label = etiqueta;
        line.pauta_otro_texto = otroTexto;
        line.pauta = pautaTexto;
        line.written_by_hand = true;
    }

    function initCurrentTreatmentEditListeners() {
        var dosis = byId('fhSegDosisActual');
        if (dosis) dosis.addEventListener('input', onCurrentTreatmentEdited);
        var otro = byId('fhSegPautaActualOtro');
        if (otro) otro.addEventListener('input', onCurrentTreatmentEdited);
        var via = byId('fhSegVia');
        if (via) via.addEventListener('change', onCurrentTreatmentEdited);
        var pauta = byId('fhSegPautaActual');
        if (pauta) pauta.addEventListener('change', onCurrentTreatmentEdited);
    }

    function applySelectedBiologicLine() {
        var line = getCurrentSelectedLine();
        // #877: la insignia solo aparece cuando la dosis/pauta vigente vino de
        // una optimización de la visita anterior. Sin línea, nunca se muestra.
        // `.status-badge` fija su propio display, así que además de `hidden` se
        // alterna la utilidad `.hidden` del proyecto: es lo que realmente la oculta.
        var optimizedBadge = document.getElementById('fhSegOptimizadoBadge');
        if (optimizedBadge) {
            var optimizedHidden = !line || line.optimizado !== true;
            optimizedBadge.hidden = optimizedHidden;
            if (optimizedBadge.classList && typeof optimizedBadge.classList.toggle === 'function') {
                optimizedBadge.classList.toggle('hidden', optimizedHidden);
            }
        }
        var helper = getTreatmentHelper();
        var C = window.FarmaciaCatalog;
        var snap = line && C && C.getSnapshot ? C.getSnapshot(followupCatalogContext('seguimiento.tratamiento')) : null;
        if (line) {
            if (snap && snap.nombre_snapshot) setSegValue('fhSegFarmaco', snap.nombre_snapshot);
            else setSegValue('fhSegFarmaco', line.farmaco_nombre || line.nombre_comercial || line.nombre_linea || '');
            if (snap && snap.principio_activo_snapshot) setSegValue('fhSegPrincipioActivo', snap.principio_activo_snapshot);
            else setSegValue('fhSegPrincipioActivo', line.principio_activo || '');
            setSegValue('fhSegPresentacion', snap && snap.presentacion_snapshot || line.presentacion || '');
            setSegValue('fhSegDosisActual', line.dosis || line.dosis_texto || '');
            setSegValue('fhSegVia', mapRouteToSelect(line.via));
            setSegPautaActualNormalized(line.pauta || '', line);
            setSegValue('fhSegEstadoLinea', biologicStateLabel(line.estado_linea));
            // Renderizar resumen con contrato común
            if (helper && typeof helper.normalizeTreatmentInput === 'function') {
                var normalized = helper.normalizeTreatmentInput(line, { fuente: 'seguimiento' });
                renderSegTreatmentSummary(normalized);
            } else {
                renderSegTreatmentSummary(line);
            }
            syncCurrentTreatmentEditable(line);
        } else {
            // Compatibilidad para integraciones antiguas sin el bloque de tarjetas; la pantalla actual siempre lo incluye.
            syncCurrentTreatmentEditable(null);
            if (!document.getElementById('fhSegLineCards')) return;
            setSegValue('fhSegFarmaco', '');
            setSegValue('fhSegPrincipioActivo', '');
            setSegValue('fhSegPresentacion', '');
            setSegValue('fhSegDosisActual', '');
            setSegValue('fhSegVia', '');
            setSegValue('fhSegPautaActual', '');
            setSegValue('fhSegEstadoLinea', '');
            var grid = document.getElementById('fhSegTratamientoGrid');
            if (grid) F.clearChildren(grid);
        }
        // Sincronizar tarjeta CIMA con la línea seleccionada
        var cimaEl = document.getElementById('fhSegCimaContextPrincipioActivo');
        if (cimaEl && line) {
            if (!snap) F.setText('fhSegCimaContextPrincipioActivo', line.principio_activo || '\u2014');
            else F.setText('fhSegCimaContextPrincipioActivo', snap.principio_activo_snapshot || line.principio_activo || '\u2014');
        } else if (cimaEl && !line) {
            F.setText('fhSegCimaContextPrincipioActivo', '\u2014');
        }
        setSegValue('fhSegCodigoNacional', snap && snap.codigo_nacional_snapshot || line && line.codigo_nacional || '');
        setSegValue('fhSegNregistro', snap && snap.nregistro_snapshot || line && line.nregistro || '');
        var tags = snap && Object.prototype.hasOwnProperty.call(snap, 'etiquetas') ? snap.etiquetas : line && line.etiquetas;
        setSegValue('fhSegEtiquetas', formatLineTags(tags));
        setSegValue('fhSegOrigenCatalogo', biologicSourceLabel(snap && snap.source_type, snap && snap.fuente, snap ? '' : line ? biologicSourceLabel(line.source_type, line.fuente, 'Demo') : ''));
        refreshLineSummary();
        updateSuspectDrugSelector();
    }

    /* F4.3: contexto resuelto por la operación async publicada durante la
       carga; los consumidores sync de la página reutilizan esta lectura. */
    var resolvedPageCtx = {};

    async function applyContext() {
        /* F4.3: la lectura del paciente pasa por la operación de aplicación
           async publicada (facade/contrato V2 → sesión → coexistencia legacy
           dentro del seam). Mismos estados visibles; sin lookup directo. */
        const ctx = await F.readPatientContext();
        resolvedPageCtx = ctx;
        currentSegPatient = ctx.patient || (ctx.cip ? { cip: ctx.cip } : null);
        createFollowupVisit(currentSegPatient && currentSegPatient.cip || ctx.cip || '');

        if (ctx.cip && !ctx.patient) {
            var C = window.FarmaciaCatalog;
            if (C && C.clearSnapshot) C.clearSnapshot(followupCatalogContext('seguimiento.tratamiento'));
        }

        F.setValue('fhSegCip', ctx.cip);
        updateFollowupBridgeRawExportAvailability();
        F.restoreVisitChoice('fhSegServicio', ctx.servicio || ctx.patient?.servicio, 'Otro', ctx.patient?.servicioSoloCodigo);
        // Guardar valor de patología para restaurarlo tras initSegServicioPatologiaSync
        // (el select aún no tiene opciones pobladas)
        var patSelectPending = document.getElementById('fhSegPatologia');
        if (patSelectPending) {
            patSelectPending.dataset.pendingPatologia = ctx.patologia || ctx.patient?.patologia || '';
        }

        const snap = window.FarmaciaCatalog ? window.FarmaciaCatalog.getSnapshot(followupCatalogContext('seguimiento.tratamiento')) : null;

        if (ctx.patient) {
            F.setValue('fhSegFarmaco', snap?.nombre_snapshot || ctx.patient.farmaco);
            F.setValue('fhSegDosisActual', ctx.patient.dosis);
            var segCtxPautaObj = setSegPautaActualNormalized(ctx.patient.pauta, ctx.patient.lineaActiva);
            (function() {
                var segCtxSelect = document.getElementById('fhSegNuevaPauta');
                if (segCtxSelect && ctx.patient.pauta) {
                    if (segCtxPautaObj && segCtxPautaObj.pauta_codigo) {
                        segCtxSelect.value = segCtxPautaObj.pauta_codigo;
                        var segCtxOtro = document.getElementById('fhSegNuevaPautaOtro');
                        if (segCtxPautaObj.pauta_codigo === 'OTRO' && segCtxOtro) {
                            segCtxOtro.value = segCtxPautaObj.pauta_otro_texto || '';
                            segCtxOtro.classList.remove('hidden');
                        } else if (segCtxOtro) {
                            segCtxOtro.value = '';
                            segCtxOtro.classList.add('hidden');
                        }
                    }
                }
            })();
            F.setValue('fhSegVia', mapRouteToSelect(ctx.patient.via));
            setSegValue('fhSegFechaInicio', ctx.patient.primeraVisita);
            F.setValue('fhSegUltimaAdherencia', ctx.patient.adherencia);
            F.setValue('fhSegUltimosProms', Array.isArray(ctx.patient.proms) ? ctx.patient.proms.map(function (prom) {
                var value = prom.valor === undefined || prom.valor === null || prom.valor === '' ? 'No registrado' : String(prom.valor);
                return (prom.tipo_prom || 'PROM') + ': ' + value + (prom.fecha ? ' · ' + prom.fecha : '');
            }).join(' | ') : ctx.patient.proms);
            F.setValue('fhSegEaPrevios', ctx.patient.efectosAdversos);

            F.setValue('fhSegPrincipioActivo', snap?.principio_activo_snapshot || ctx.patient.principioActivo || '');
            F.setText('fhSegCimaContextPrincipioActivo', snap?.principio_activo_snapshot || ctx.patient.principioActivo || '\u2014');
            F.setValue('fhSegPresentacion', snap?.presentacion_snapshot || '');
        }
        if (snap) {
            F.setValue('fhSegCodigoNacional', snap.codigo_nacional_snapshot || '');
            F.setValue('fhSegNregistro', snap.nregistro_snapshot || '');
            var tags = [];
            if (snap.etiquetas && snap.etiquetas.biosimilar) tags.push('Biosimilar');
            if (snap.etiquetas && snap.etiquetas.es_hospitalario) tags.push('Hospitalario');
            F.setValue('fhSegEtiquetas', tags.length ? tags.join(', ') : '\u2014');
        } else {
            F.setValue('fhSegCodigoNacional', '');
            F.setValue('fhSegNregistro', '');
            F.setValue('fhSegEtiquetas', '');
        }

        (function setOrigenCatalogo() {
            var sourceType = snap ? (snap.source_type || '').toString().toUpperCase() : '';
            var label;
            if (!snap) {
                label = ctx.patient && ctx.patient.__farmaciaRawPatient ? '' : 'Demo';
            } else if (sourceType === 'CIMA') {
                label = 'CIMA';
            } else if (sourceType === 'LOCAL') {
                label = 'Local Especial';
            } else if (sourceType === 'LOCAL_PENDIENTE_DEMO') {
                label = 'Demo/local pendiente';
            } else {
                label = 'Demo';
            }
            F.setValue('fhSegOrigenCatalogo', label);
        })();
        syncBiologicControls(ctx.patient || null);
        paintRenovacionAviso(ctx.cip || (ctx.patient && ctx.patient.cip) || '');

        if (!ctx.patient) syncBiologicControls(null);
        if (!ctx.cip && !ctx.patient) F.insertNoCipBanner('fhSegNoCipBanner');
        updateSuspectDrugSelector();
    }

    var cipSearchFields = [
        'fhSegServicio', 'fhSegPatologia', 'fhSegFarmaco', 'fhSegPrincipioActivo',
        'fhSegPresentacion', 'fhSegDosisActual', 'fhSegVia', 'fhSegPautaActual',
        'fhSegCodigoNacional', 'fhSegNregistro', 'fhSegEtiquetas',
        'fhSegFechaInicio', 'fhSegUltimaAdherencia', 'fhSegUltimosProms',
        'fhSegOrigenCatalogo', 'fhSegEaPrevios'
    ];

    function clearCipFields() {
        for (var i = 0; i < cipSearchFields.length; i++) {
            var el = document.getElementById(cipSearchFields[i]);
            if (el) { el.value = ''; el.readOnly = false; }
        }
        var pautaSelect = document.getElementById('fhSegNuevaPauta');
        var pautaOtro = document.getElementById('fhSegNuevaPautaOtro');
        if (pautaSelect) pautaSelect.value = '';
        if (pautaOtro) { pautaOtro.value = ''; pautaOtro.classList.add('hidden'); }
        // Limpiar inputs "Otro" de servicio y patología
        var segServicioOtro = document.getElementById('fhSegServicioOtro');
        if (segServicioOtro) { segServicioOtro.value = ''; segServicioOtro.classList.add('hidden'); }
        var segPatologiaOtro = document.getElementById('fhSegPatologiaOtro');
        if (segPatologiaOtro) { segPatologiaOtro.value = ''; segPatologiaOtro.classList.add('hidden'); }
        // Limpiar input Otro de pauta actual
        var segPautaActualOtro = document.getElementById('fhSegPautaActualOtro');
        if (segPautaActualOtro) { segPautaActualOtro.value = ''; segPautaActualOtro.classList.add('hidden'); }
        var drugSearch = document.getElementById('fhSegDrugSearch');
        if (drugSearch) drugSearch.value = '';
        clearSegDrugAutocompleteDropdown();
    }

    function clearCipNotice() {
        var notice = document.getElementById('fhSegCipSearchNotice');
        if (notice) notice.parentNode.removeChild(notice);
    }

    function showCipNotice(msg, type) {
        var cipInput = document.getElementById('fhSegCip');
        if (!cipInput) return;
        var div = document.createElement('div');
        div.id = 'fhSegCipSearchNotice';
        div.className = 'notice-box notice-box--' + (type === 'warning' ? 'warning' : 'info');
        var icon = document.createElement('i');
        icon.className = type === 'warning' ? 'fas fa-exclamation-triangle' : 'fas fa-info-circle';
        icon.setAttribute('aria-hidden', 'true');
        div.appendChild(icon);
        div.appendChild(document.createTextNode(' ' + msg));
        var fg = cipInput.closest('.nx-campo');
        if (fg) fg.insertAdjacentElement('afterend', div);
    }

    /* Deuda 12-12 (Sil): un paciente del libro que solo tiene validación se
       abre en Seguimiento igualmente, pero se avisa de que lo siguiente es la
       primera visita. Solo se lee `estado`; no se deduce ningún dato clínico. */
    function showValidatedCipNotice(patient) {
        var cipInput = document.getElementById('fhSegCip');
        if (!cipInput) return;
        var div = document.createElement('div');
        div.id = 'fhSegCipSearchNotice';
        div.className = 'notice-box notice-box--info';
        var icon = document.createElement('i');
        icon.className = 'fas fa-info-circle';
        icon.setAttribute('aria-hidden', 'true');
        div.appendChild(icon);
        div.appendChild(document.createTextNode(' Este paciente aún no tiene primera visita. '));
        var link = document.createElement('a');
        link.textContent = 'Ir a Primera visita';
        F.setPatientLink(link, 'farmacia_primera_visita.html', {
            cip: patient.cip,
            servicio: patient.servicioSlug || patient.servicio,
            patologia: patient.patologia,
            entrada: 'primera_visita'
        });
        div.appendChild(link);
        var fg = cipInput.closest('.nx-campo');
        if (fg) fg.insertAdjacentElement('afterend', div);
    }

    /* Aviso «Pendiente de renovación» (#1044, tramo 3): sale del libro
       compartido, así que se pinta aunque Seguimiento no encuentre al
       paciente en su demo. */
    function paintRenovacionAviso(cip) {
        var caja = document.getElementById('fhSegRenovaciones');
        if (!caja || !window.FarmaciaAvisoRenovacion) return;
        if (desdeRespuestaRenovacion()) {
            const imports = window.FarmaciaDataImports;
            const libro = imports?.getState('enfermeria');
            const modelo = imports?.getBridgeReadModel();
            if (libro?.renovaciones && modelo) {
                const casos = window.FarmaciaAvisoRenovacion.resolverRespuestas(modelo, libro.renovaciones).pendientes
                    .filter(x => x.r.cip === cip && x.r.estado === 'No se renueva');
                if (casos.length) {
                    caja.textContent = 'Enfermería ha comunicado que no se renueva. Comprueba la línea y la indicación médica. Si procede, confirma la suspensión, la fecha y el motivo. ' +
                        casos.map(x => x.r.farmaco+' · '+x.item.validated_line_id).join(' / ');
                    return;
                }
            }
        }
        window.FarmaciaAvisoRenovacion.pintar(caja, cip || '');
    }

    function searchCIP() {
        try { searchSegCipConfirmed(); } finally { syncSegIdentity(); }
    }

    function searchSegCipConfirmed() {
        var cipInput = document.getElementById('fhSegCip');
        if (!cipInput) return;
        var cip = cipInput.value.trim();
        if (!cip) return;

        var currentCip = currentSegPatient && currentSegPatient.cip || '';
        var hasContext = !!currentCip || hasPatientBoundData();
        var decision = F.resolvePatientContextSwitch(currentCip, cip, hasContext);
        if (decision.action === 'same') {
            cipInput.value = currentCip || cip;
            return;
        }
        if (decision.action === 'confirm') {
            decision = F.resolvePatientContextSwitch(currentCip, cip, hasContext, (window.NexusConfirmarDescarte ? window.NexusConfirmarDescarte() : window.confirm(SWITCH_MESSAGE)));
        }
        if (decision.action === 'cancel') {
            cipInput.value = currentCip;
            return;
        }

        clearCipNotice();

        /* F4.3: la búsqueda por CIP explícito resuelve por la operación sync
           publicada en el seam; sin resultado, el contexto queda sin paciente
           (fail closed, aviso manual existente). */
        var searchResult = F && typeof F.readPatientByCipSync === 'function' ? F.readPatientByCipSync(cip) : null;
        var patient = searchResult && searchResult.status === 'loaded' ? searchResult.patient : null;
        /* Deuda 12-12 (Sil): si la población demo no lo tiene, el libro
           cargado sí puede. La página ya confirmó el cambio de paciente. */
        if (!patient && F && typeof F.openBridgeBookPatientSync === 'function') {
            var bridgeBookResult = F.openBridgeBookPatientSync(cip);
            if (bridgeBookResult && bridgeBookResult.status === 'loaded') patient = bridgeBookResult.patient;
        }
        resetPatientContext(cip);
        paintRenovacionAviso(cip);
        if (!patient) {
            currentSegPatient = { cip: cip };
            showSegDrugAutocomplete();
            showCipNotice('Paciente no encontrado en demo. Puede completar los datos manualmente.', 'warning');
            return;
        }

        F.setValue('fhSegCip', patient.cip);
        F.restoreVisitChoice('fhSegServicio', patient.servicio, 'Otro', patient.servicioSoloCodigo);
        // Disparar cambio para sincronizar patología y visibilidad "Otro"
        var servSelectEvt = document.getElementById('fhSegServicio');
        if (servSelectEvt) servSelectEvt.dispatchEvent(new Event('change'));
        F.restoreVisitChoice('fhSegPatologia', patient.patologia, 'Otra');
        var patSelectEvt = document.getElementById('fhSegPatologia');
        if (patSelectEvt) patSelectEvt.dispatchEvent(new Event('change'));
        F.setValue('fhSegFarmaco', patient.farmaco);
        F.setValue('fhSegDosisActual', patient.dosis);
        var segPautaObj = setSegPautaActualNormalized(patient.pauta, patient.lineaActiva);
        (function() {
            var segSelect = document.getElementById('fhSegNuevaPauta');
            if (segSelect && patient.pauta) {
                if (segPautaObj && segPautaObj.pauta_codigo) {
                    segSelect.value = segPautaObj.pauta_codigo;
                    var segOtro = document.getElementById('fhSegNuevaPautaOtro');
                    if (segPautaObj.pauta_codigo === 'OTRO' && segOtro) {
                        segOtro.value = segPautaObj.pauta_otro_texto || '';
                        segOtro.classList.remove('hidden');
                    } else if (segOtro) {
                        segOtro.value = '';
                        segOtro.classList.add('hidden');
                    }
                }
            }
        })();
        F.setValue('fhSegVia', mapRouteToSelect(patient.via));
        setSegValue('fhSegFechaInicio', patient.primeraVisita);
        F.setValue('fhSegUltimaAdherencia', patient.adherencia);
        F.setValue('fhSegUltimosProms', patient.proms);
        F.setValue('fhSegEaPrevios', patient.efectosAdversos);
        currentSegPatient = patient;

        var snap = window.FarmaciaCatalog ? window.FarmaciaCatalog.getSnapshot(followupCatalogContext('seguimiento.tratamiento')) : null;
        var segPrincipioActivoValue = snap ? snap.principio_activo_snapshot || patient.principioActivo || '' : patient.principioActivo || '';
        F.setValue('fhSegPrincipioActivo', segPrincipioActivoValue);
        F.setText('fhSegCimaContextPrincipioActivo', segPrincipioActivoValue || '\u2014');
        F.setValue('fhSegPresentacion', snap ? snap.presentacion_snapshot || '' : '');

        if (snap) {
            F.setValue('fhSegCodigoNacional', snap.codigo_nacional_snapshot || '');
            F.setValue('fhSegNregistro', snap.nregistro_snapshot || '');
            var tags = [];
            if (snap.etiquetas && snap.etiquetas.biosimilar) tags.push('Biosimilar');
            if (snap.etiquetas && snap.etiquetas.es_hospitalario) tags.push('Hospitalario');
            F.setValue('fhSegEtiquetas', tags.length ? tags.join(', ') : '\u2014');
        } else {
            F.setValue('fhSegCodigoNacional', '');
            F.setValue('fhSegNregistro', '');
            F.setValue('fhSegEtiquetas', '');
        }

        (function setOrigenCatalogo() {
            var sourceType = snap ? (snap.source_type || '').toString().toUpperCase() : '';
            var label;
            if (!snap) {
                label = 'Demo';
            } else if (sourceType === 'CIMA') {
                label = 'CIMA';
            } else if (sourceType === 'LOCAL') {
                label = 'Local Especial';
            } else if (sourceType === 'LOCAL_PENDIENTE_DEMO') {
                label = 'Demo/local pendiente';
            } else {
                label = 'Demo';
            }
            F.setValue('fhSegOrigenCatalogo', label);
        })();
        syncBiologicControls(patient);

        for (var i = 0; i < cipSearchFields.length; i++) {
            var el = document.getElementById(cipSearchFields[i]);
            if (el) el.readOnly = true;
        }

        syncSegDrugAutocompleteVisibility();

        var banner = document.getElementById('fhSegNoCipBanner');
        if (banner) banner.parentNode.removeChild(banner);

        paintDuplicateFollowupNotice(cip);
        paintDuplicateFollowupNotice(cip);
        if (patient.estado === 'validated') showValidatedCipNotice(patient);
    }

    function hasPatientBoundData() {
        var ids = cipSearchFields.concat(['fhSegNuevaDosis', 'fhSegNuevaPauta', 'fhSeguimientoEaObservaciones']);
        var proms = fv('fhSegProms');
        var visibleLineState = currentFollowupVisit && currentFollowupVisit.editing_line_id ? readVisibleLineState() : null;
        var hasVisitLineData = !!visibleLineState && lineStateIsDirty(visibleLineState) || !!currentFollowupVisit && Object.keys(currentFollowupVisit.line_state).some(function (lineId) {
            return lineStateIsDirty(currentFollowupVisit.line_state[lineId]);
        });
        var adverse = currentFollowupVisit && currentFollowupVisit.adverse_event;
        var hasAdverseData = !!adverse && (adverse.present === 'si' || adverse.severity || adverse.resolved !== 'no_consta' || adverse.corrected !== 'no_consta' || adverse.observations || adverse.suspect_ids.length || Object.keys(currentFollowupVisit.causality_by_suspect).length);
        return followupOtherDrugs.length > 0 || !!currentFollowupVisit && currentFollowupVisit.dispensed_line_ids.length > 0 || ids.some(function (id) {
            var value = fv(id);
            if (id === 'fhSegOrigenCatalogo' && value === 'Demo' && !currentSegPatient) return false;
            return !!value;
        }) || !!proms && proms !== 'No recogido' || hasVisitLineData || hasAdverseData;
    }

    function resetPatientContext(requestedCip) {
        paintDuplicateFollowupNotice('');
        var previousCip = currentSegPatient && currentSegPatient.cip || '';
        var previousLine = getCurrentSelectedLine();
        var previousMainContext = previousCip ? {
            slot: 'seguimiento.tratamiento',
            cip: previousCip,
            tratamiento_id: '',
            linea_id: previousLine && previousLine.linea_id || ''
        } : null;
        var resetCatalog = getCatalog();
        if (resetCatalog && resetCatalog.clearSnapshot && previousCip) {
            resetCatalog.clearSnapshot(previousMainContext);
            followupOtherDrugs.forEach(function (drug) {
                resetCatalog.clearSnapshot({ slot: 'seguimiento.relacionado:' + drug.uid, cip: previousCip });
            });
        }
        clearCipFields();
        var ids = ['fhSegFecha', 'fhSegLineaPrincipal', 'fhSegEstadoLinea', 'fhSegTipoRelacionTerapia', 'fhSegCambiaNivel', 'fhSegNuevoNivel', 'fhSegOptimiza', 'fhSegNuevaDosis', 'fhSegNuevaPauta', 'fhSegNuevaPautaOtro', 'fhSegMotivoOpt', 'fhSegSuspension', 'fhSegMotivoSusp', 'fhSegProms', 'fhSeguimientoEaPresente', 'fhSeguimientoEaGravedad', 'fhSeguimientoEaResuelto', 'fhSeguimientoEaCorregido', 'fhSeguimientoEaObservaciones', 'fhSeguimientoEaFarmacoSospechoso', 'fhCausalidadFinal'];
        ids.forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
        F.setValue('fhSegCip', requestedCip);
        currentBiologicLines = [];
        currentFollowupVisit = null;
        followupOtherDrugs = [];
        followupOtherDrugSeq = 0;
        renderFollowupOtherDrugs();
        syncBiologicControls(null);
        ['fhSegPromsExpanded', 'fhSeguimientoEaGravedadRow', 'fhSeguimientoEaResueltoRow', 'fhSeguimientoEaCorregidoRow', 'fhSeguimientoEaObservacionesRow', 'fhSeguimientoEaFarmacoRow'].forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.add('hidden'); });
        clearMoriskyControls(true);
        document.querySelectorAll('.causality-chip-group .causality-chip').forEach(function (el) { el.classList.remove('causality-chip--active'); });
        ['fhSegEvaDolorRange', 'fhSegEvaPruritoRange', 'fhSegEvaGlobalRange'].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = '0'; });
        F.setText('fhSegMoriskyResultado', 'Resultado Morisky-Green: pendiente de completar');
        F.setText('fhSegDlqiTotal', '—');
        F.setText('fhSegDlqiInterp', '');
        F.setText('fhSegEvaDolorValue', '0');
        F.setText('fhSegEvaPruritoValue', '0');
        F.setText('fhSegEvaGlobalValue', '0');
        F.setText('fhSegRapid3Total', '—');
        F.setText('fhSegRapid3Categoria', '');
        document.querySelectorAll('#fhSegMdhaqQuestions select').forEach(function (el) { el.value = ''; });
        F.setText('naranjoScore', '0');
        F.setText('naranjoCategoria', 'Dudosa');
        F.setText('klCategoria', 'No clasificable');
        F.setText('fhSegCimaContextPrincipioActivo', '—');
        createFollowupVisit(requestedCip);
        syncEditorOptions();
        updateExportInterlock();
    }

    function initCipSearch() {
        var cipInput = document.getElementById('fhSegCip');
        if (!cipInput) return;
        cipInput.addEventListener('keydown', function (event) {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            searchCIP();
        });
        var btn = document.getElementById('fhSegCipSearchBtn');
        if (btn) btn.addEventListener('click', searchCIP);
    }

    /* #1079/#1100: pinta CIE-10 y programa SES de la indicación elegida; vacío
       si la indicación no está en la tabla (nunca se infiere). */
    function paintSegCodigosPatologia() {
        var cie10 = document.getElementById('fhSegCie10');
        var ses = document.getElementById('fhSegSes');
        var ayuda = document.getElementById('fhSegCodigosPatologia');
        var codigos = window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.camposCodigos === 'function'
            ? window.FarmaciaCodigosPatologia.camposCodigos(fv('fhSegPatologia'))
            : { cie10: '', ses: '', ayuda: '' };
        if (cie10) cie10.value = codigos.cie10;
        if (ses) ses.value = codigos.ses;
        if (ayuda) ayuda.textContent = codigos.ayuda;
    }

    function workbookAct() {
        var bound = currentFollowupVisit && currentFollowupVisit.bridge_raw_act_identity;
        return bound && bound.source === 'workbook' ? bound : null;
    }

    function followupDestination() {
        return { service: fv('fhSegServicio'), pathology: fv('fhSegPatologia'),
            serviceOther: fv('fhSegServicioOtro'), pathologyOther: fv('fhSegPatologiaOtro') };
    }

    function followupBinding() {
        return JSON.stringify([followupDestination(), currentFollowupVisit.selected_line_ids.slice().sort()]);
    }

    function rememberDestination() {
        var act = workbookAct();
        if (!act) return;
        act.destination = followupDestination();
        updateFollowupBridgeRawExportAvailability();
    }

    function allowDestinationChange(control, field) {
        var act = workbookAct();
        var previous = act && act.destination;
        if (!previous || control.value === previous[field]) return true;
        if (act.copied || followupBridgeRawCopyInFlight) {
            control.value = previous[field];
            window.alert('Este seguimiento ya tiene una copia en curso o preparada. No cambies su destino. Para rectificar una copia no pegada o abrir otra visita, cierra este seguimiento desde Exportación.');
            return false;
        }
        if (!previous.service || !previous.pathology || !currentFollowupVisit.selected_line_ids.length) return true;
        if (!window.confirm('Cambiar el origen o la indicación quitará la selección de líneas y sus datos de esta visita. Tendrás que revisar el formulario y seleccionar de nuevo las líneas. ¿Continuar?')) {
            control.value = previous[field];
            return false;
        }
        currentFollowupVisit.selected_line_ids = [];
        currentFollowupVisit.editing_line_id = '';
        currentFollowupVisit.dispensed_line_ids = [];
        currentFollowupVisit.line_state = {};
        currentFollowupVisit.line_recorded = {};
        act.requiresReview = true;
        syncEditorOptions();
        renderBiologicLineCards();
        restoreEditingLineState();
        applySelectedBiologicLine();
        updateExportInterlock();
        return true;
    }

    function verifyLineDestination(act, book, context) {
        if (act.copied && act.copied !== followupBinding()) {
            failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_MISMATCH', 'El destino o las líneas difieren de la copia anterior. Recupera la selección original o cierra este seguimiento.');
        }
        if (act.requiresReview && !currentFollowupVisit.selected_line_ids.length) {
            failFollowupBridgeRaw('BRIDGE_RAW_LINE_REVIEW', 'Revisa la indicación y vuelve a seleccionar las líneas correspondientes.');
        }
        if (!book.metadata.continuity_demo) return;
        var sheet = window.FarmaciaBridgeV2Reader.openingSheet(context);
        if (!sheet || !context.pathology_label) {
            failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_MISMATCH', 'Indica el servicio y la patología del seguimiento.');
        }
        var selected = new Set(currentFollowupVisit.selected_line_ids);
        var conflict = book.events.some(function (event) {
            return event.patient_id === context.patientId && event.rows.some(function (item) {
                var row = item.canonical_row;
                return selected.has(row.line_id) && (sheet !== event.source_sheet ||
                    (row.pathology_label && row.pathology_label !== context.pathology_label));
            });
        });
        if (conflict) failFollowupBridgeRaw('BRIDGE_RAW_LINE_REVIEW',
            'La línea seleccionada figura en otra hoja o indicación del libro. Revisa las líneas de este paciente.');
    }

    function closeCopiedFollowup() {
        var act = workbookAct();
        if (!act || !act.copied || followupBridgeRawCopyInFlight) return;
        if (!window.confirm('Se cerrará la ficha y se descartarán los cambios de esta sesión. Si ya pegaste las filas, guarda y carga el libro actualizado. Si vas a rectificar sin haberlas pegado, no uses la copia anterior. ¿Volver a Inicio?')) return;
        var fc = window.FarmaciaContinuidad;
        if (fc && typeof fc.leerPendiente === 'function') {
            var pending = fc.leerPendiente();
            var id = act.identity || {};
            if (pending && pending.form === 'followup' && pending.cip === String(currentFollowupVisit.cip || '').trim() &&
                (!pending.source || pending.source === act.sourceEventId || pending.source === id.sourceEventId)) {
                fc.limpiarPendiente();
            }
        }
        window.FarmaciaPatientFlowRuntime.clear();
        window.location.assign('farmacia_index.html');
    }

    function initSegServicioPatologiaSync() {
        var servicioSelect = document.getElementById('fhSegServicio');
        var patologiaSelect = document.getElementById('fhSegPatologia');
        var patologiaOtro = document.getElementById('fhSegPatologiaOtro');
        var servicioOtro = document.getElementById('fhSegServicioOtro');
        if (!servicioSelect || !patologiaSelect) return;

        function populatePatologia(servicioValue) {
            F.populateSelect(patologiaSelect, F.indicacionesVisita[servicioValue] || []);
            if (patologiaOtro) {
                patologiaOtro.classList.add('hidden');
                patologiaOtro.value = '';
            }
            paintSegCodigosPatologia();
        }

        servicioSelect.addEventListener('change', function () {
            var val = this.value;
            var act = workbookAct();
            if (act && act.destination && act.destination.service === val) return;
            if (!allowDestinationChange(this, 'service')) return;
            if (servicioOtro) {
                servicioOtro.classList.toggle('hidden', val !== 'Otro');
                if (val !== 'Otro') servicioOtro.value = '';
            }
            populatePatologia(val);
            rememberDestination();
        });

        if (patologiaSelect) {
            patologiaSelect.addEventListener('change', function () {
                if (!allowDestinationChange(this, 'pathology')) return;
                if (patologiaOtro) {
                    patologiaOtro.classList.toggle('hidden', this.value !== 'Otra');
                    if (this.value !== 'Otra') patologiaOtro.value = '';
                }
                paintSegCodigosPatologia();
                rememberDestination();
            });
        }
        if (patologiaOtro) patologiaOtro.addEventListener('change', function () {
            if (allowDestinationChange(this, 'pathologyOther')) rememberDestination();
        });
        if (servicioOtro) servicioOtro.addEventListener('change', function () {
            if (allowDestinationChange(this, 'serviceOther')) rememberDestination();
        });

        // Si ya hay un valor precargado (desde applyContext), sincronizar patología
        if (servicioSelect.value) {
            populatePatologia(servicioSelect.value);
            var servicioVal = servicioSelect.value;
            if (servicioOtro) {
                servicioOtro.classList.toggle('hidden', servicioVal !== 'Otro');
            }
        }
        // Si ya hay patología precargada, mostrar input Otro si aplica
        if (patologiaSelect.value === 'Otra' && patologiaOtro) {
            patologiaOtro.classList.remove('hidden');
        }
        // Exponer para que searchCIP pueda sincronizar tras cargar paciente
        window.__segPopulatePatologia = populatePatologia;

        // Restaurar patología precargada por applyContext (dataset.pendingPatologia)
        if (patologiaSelect.dataset.pendingPatologia) {
            F.restoreVisitChoice('fhSegPatologia', patologiaSelect.dataset.pendingPatologia, 'Otra');
            delete patologiaSelect.dataset.pendingPatologia;
        }
        paintSegCodigosPatologia();
        rememberDestination();
    }

    function getCatalog() {
        try { return window.FarmaciaCatalog; } catch (e) { return null; }
    }

    function showSegDrugAutocomplete() {
        var block = document.getElementById('fhSegAutocompleteBlock');
        if (block) block.classList.remove('hidden');
    }

    function hideSegDrugAutocomplete() {
        var block = document.getElementById('fhSegAutocompleteBlock');
        if (block) block.classList.add('hidden');
        clearSegDrugAutocompleteDropdown();
    }

    // #871 A3: la línea proyectada de un «otro fármaco» no es el primer
    // tratamiento: no esconde el buscador de «Tratamiento actual» ni bloquea
    // su registro.
    // Tramo 2a: el buscador solo se oculta con una línea del libro (sin
    // other_uid y sin session_new); la línea creada en esta visita sigue
    // visible para poder corregir el fármaco con la política común.
    function followupHasSessionLineWithoutOtherDrug() {
        return currentBiologicLines.some(function (line) {
            return line && !line.other_uid && line.session_new !== true;
        });
    }

    function syncSegDrugAutocompleteVisibility() {
        if (followupHasSessionLineWithoutOtherDrug()) {
            hideSegDrugAutocomplete();
        } else {
            showSegDrugAutocomplete();
        }
    }

    function clearSegDrugAutocompleteDropdown() {
        if (segDrugAutocompleteClear) {
            segDrugAutocompleteClear();
            return;
        }
        var dropdown = document.getElementById('fhSegAutocompleteDropdown');
        if (dropdown) {
            F.clearChildren(dropdown);
            dropdown.classList.add('hidden');
        }
    }

    // #870 A2: la línea registrada en ESTA visita lleva la identidad del acto,
    // igual que los episodios y observaciones EA (`<actId>-LIN-0001`,
    // `<actId>-TRT-0001`). Sin identidad de acto se conserva el formato
    // anterior (la copia 166 ya queda bloqueada por otra razón).
    function followupActIdentityId() {
        var bound = currentFollowupVisit ? currentFollowupVisit.bridge_raw_act_identity : null;
        if (!bound || typeof bound.actId !== 'string') return '';
        return bound.actId.trim();
    }

    function followupSessionLineIdentity(existingLines) {
        var actId = followupActIdentityId();
        var lines = Array.isArray(existingLines) ? existingLines : [];
        var highest = 0;
        lines.forEach(function (line) {
            var lineId = String(line && line.linea_id || '');
            var match = lineId.match(/-LIN-(\d+)$/) || lineId.match(/^FH-SES-L(\d+)$/);
            if (match && Number(match[1]) > highest) highest = Number(match[1]);
        });
        if (!actId) return { lineId: 'FH-SES-L' + String(highest + 1).padStart(4, '0'), treatmentId: '' };
        var sequence = String(highest + 1).padStart(4, '0');
        return { lineId: actId + '-LIN-' + sequence, treatmentId: actId + '-TRT-' + sequence };
    }

    // Tramo 2a: la línea creada en ESTA visita (sin other_uid) es la única
    // que el buscador del primer fármaco puede reemplazar.
    function findOwnSessionLineIndex() {
        for (var i = 0; i < currentBiologicLines.length; i++) {
            var line = currentBiologicLines[i];
            if (line && line.session_new === true && !line.other_uid) return i;
        }
        return -1;
    }

    function selectDrugSeg(drug) {
        var C = getCatalog();
        if (!C || !drug || (C.isConcreteCatalogSelection && !C.isConcreteCatalogSelection(drug))) return;
        // Main follow-up catalog registration is only available for a manually registered treatment.
        if (followupHasSessionLineWithoutOtherDrug()) return;
        var helper = getTreatmentHelper();
        var context = followupCatalogContext('seguimiento.tratamiento');
        var contextValid = typeof C.snapshotContextKey !== 'function' || Boolean(C.snapshotContextKey(context));

        // Tramo 2a: elegir otro fármaco sobre la línea de esta visita aplica
        // la política común (EA → dispensado → datos escritos → reescribir).
        // Sin widget (checks de Node con DOM de mentira) no hay reemplazo:
        // sale como hoy.
        var replaceIndex = -1;
        if (currentFollowupVisit) {
            replaceIndex = findOwnSessionLineIndex();
            if (replaceIndex >= 0) {
                var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
                if (!DrugAutocomplete || typeof DrugAutocomplete.confirmReplacement !== 'function') return;
                var replaceLine = currentBiologicLines[replaceIndex];
                captureEditingLineState();
                var accepted = DrugAutocomplete.confirmReplacement({
                    eaSuspect: hasEaEpisodeSuspectForLine(replaceLine.linea_id),
                    dispensed: isLineDispensed(replaceLine.linea_id),
                    writtenData: replaceLine.written_by_hand === true || lineStateIsDirty(currentFollowupVisit.line_state[replaceLine.linea_id], replaceLine.linea_id)
                });
                if (!accepted) return;
            }
        }
        var previous = contextValid && typeof C.getSnapshot === 'function' ? C.getSnapshot(context) : null;
        var reconciled = helper && typeof helper.reconcileCatalogSelection === 'function'
            ? helper.reconcileCatalogSelection({
                farmaco_nombre: fv('fhSegFarmaco'),
                principio_activo: fv('fhSegPrincipioActivo'),
                presentacion: fv('fhSegPresentacion'),
                // Reemplazo: lo escrito se borra; solo queda la propuesta del
                // catálogo. La pauta queda vacía.
                dosis_texto: replaceIndex >= 0 ? '' : fv('fhSegDosisActual'),
                via: replaceIndex >= 0 ? '' : fv('fhSegVia'),
                codigo_nacional: fv('fhSegCodigoNacional'),
                nregistro: fv('fhSegNregistro')
            }, previous, drug, context.slot)
            : { values: {}, proposal_values: {} };
        setSegValue('fhSegFarmaco', reconciled.values.farmaco_nombre || '');
        setSegValue('fhSegPrincipioActivo', reconciled.values.principio_activo || '');
        F.setText('fhSegCimaContextPrincipioActivo', reconciled.values.principio_activo || '\u2014');
        setSegValue('fhSegPresentacion', reconciled.values.presentacion || '');
        setSegValue('fhSegDosisActual', reconciled.values.dosis_texto || '');
        setSegValue('fhSegVia', mapRouteToSelect(reconciled.values.via));
        setSegValue('fhSegCodigoNacional', reconciled.values.codigo_nacional || '');
        setSegValue('fhSegNregistro', reconciled.values.nregistro || '');

        var sourceType = (drug.source_type || '').toUpperCase();
        var origenLabel;
        if (sourceType === 'CIMA') {
            origenLabel = 'CIMA';
        } else if (sourceType === 'LOCAL') {
            origenLabel = 'Local Especial';
        } else {
            origenLabel = drug.source_type || 'Demo';
        }
        setSegValue('fhSegOrigenCatalogo', origenLabel);

        var tags = [];
        if (isTruthyRobust(drug.es_hospitalario)) tags.push('Hospitalario');
        if (isTruthyRobust(drug.biosimilar)) tags.push('Biosimilar');
        setSegValue('fhSegEtiquetas', tags.length ? tags.join(', ') : '\u2014');
        if (contextValid && typeof C.selectDrug === 'function') C.selectDrug(drug, context, reconciled);

        clearSegDrugAutocompleteDropdown();
        var searchInput = document.getElementById('fhSegDrugSearch');
        if (searchInput) {
            searchInput.value = drug.display_name || drug.nombre_comercial || '';
        }
        // Paciente sin líneas (primera vez en la plataforma, ya en tratamiento):
        // el fármaco elegido queda como línea «ya en tratamiento» de ESTA
        // visita. Nunca es un alta ni una validación, y no se infiere pauta,
        // dosis ni fecha de inicio.
        if (currentFollowupVisit) {
            if (replaceIndex >= 0) {
                replaceOwnSessionLine(replaceIndex, drug, reconciled);
                return;
            }
            var sessionLineIdentity = followupSessionLineIdentity(currentBiologicLines);
            var sessionLineSource = {
                linea_id: sessionLineIdentity.lineId,
                tratamiento_id_principal: sessionLineIdentity.treatmentId,
                farmaco_nombre: reconciled.values.farmaco_nombre || '',
                principio_activo: reconciled.values.principio_activo || '',
                presentacion: reconciled.values.presentacion || '',
                codigo_nacional: reconciled.values.codigo_nacional || '',
                nregistro: reconciled.values.nregistro || '',
                dosis_texto: reconciled.values.dosis_texto || '',
                via: reconciled.values.via || '',
                nombre_comercial: drug.nombre_comercial || '',
                source_type: drug.source_type || '',
                selected_drug_id: drug.drug_id || '',
                fuente: 'seguimiento_primera_visita',
                candidate_explicit: true
            };
            var sessionLine = normalizeBiologicLine(sessionLineSource, { cip: currentFollowupVisit.cip }, { estado_linea: 'active', tipo_relacion: 'primary' });
            sessionLine.session_new = true;
            currentBiologicLines.push(sessionLine);
            toggleBiologicLineSelection(sessionLineIdentity.lineId, true);
            syncSegDrugAutocompleteVisibility();
            updateFollowupBridgeRawExportAvailability();
        }
    }

    // Tramo 2a: reemplazo aceptado del primer fármaco. La línea se reconstruye
    // con la identidad nueva (mismo normalizeBiologicLine, misma fuente y
    // tipo_relacion que el alta A1), conserva linea_id y
    // tratamiento_id_principal, se sustituye en la MISMA posición y pierde los
    // datos de la visita: sin pauta y sin written_by_hand.
    function replaceOwnSessionLine(index, drug, reconciled) {
        var previousLine = currentBiologicLines[index];
        var lineaId = previousLine.linea_id;
        var sessionLineSource = {
            linea_id: lineaId,
            tratamiento_id_principal: previousLine.tratamiento_id_principal || '',
            farmaco_nombre: reconciled.values.farmaco_nombre || '',
            principio_activo: reconciled.values.principio_activo || '',
            presentacion: reconciled.values.presentacion || '',
            codigo_nacional: reconciled.values.codigo_nacional || '',
            nregistro: reconciled.values.nregistro || '',
            dosis_texto: reconciled.values.dosis_texto || '',
            via: reconciled.values.via || '',
            nombre_comercial: drug.nombre_comercial || '',
            source_type: drug.source_type || '',
            selected_drug_id: drug.drug_id || '',
            fuente: 'seguimiento_primera_visita',
            candidate_explicit: true
        };
        var sessionLine = normalizeBiologicLine(sessionLineSource, { cip: currentFollowupVisit.cip }, { estado_linea: 'active', tipo_relacion: 'primary' });
        sessionLine.session_new = true;
        currentBiologicLines[index] = sessionLine;
        delete currentFollowupVisit.line_state[lineaId];
        if (currentFollowupVisit.line_recorded) delete currentFollowupVisit.line_recorded[lineaId];
        renderBiologicLineCards();
        syncEditorOptions();
        restoreEditingLineState();
        applySelectedBiologicLine();
        updateSuspectDrugSelector();
        updateFollowupBridgeRawExportAvailability();
    }

    function initSegDrugAutocomplete() {
        var input = document.getElementById('fhSegDrugSearch');
        if (!input) return;
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (DrugAutocomplete && typeof DrugAutocomplete.attach === 'function') {
            var attached = DrugAutocomplete.attach({
                input: input,
                dropdown: document.getElementById('fhSegAutocompleteDropdown'),
                getCatalog: getCatalog,
                onSelect: selectDrugSeg,
                maxResults: 15
            });
            segDrugAutocompleteClear = attached && typeof attached.clear === 'function' ? attached.clear : null;
        }

        var catalog = getCatalog();
        if (catalog) {
            catalog.autoLoad();
        }
    }

    function toggleField(fieldId, show) {
        const el = document.getElementById(fieldId);
        if (el) el.closest('.nx-campo').classList.toggle('hidden', !show);
    }

    function updateMorisky() {
        let incorrectas = 0;
        Object.entries(correctAnswers).forEach(([name, correct]) => {
            var group = document.querySelector('.mg-chip-group[data-mg-name="' + name + '"]');
            var active = group ? group.querySelector('.mg-chip--active') : null;
            var selected = active ? active.getAttribute('data-mg-value') : null;
            if (selected && selected !== correct) incorrectas += 1;
        });
        let text = 'Resultado Morisky-Green: pendiente de completar';
        let resultClass = '';
        if (document.querySelectorAll('.mg-chip--active').length === 4) {
            if (incorrectas === 0) { text = 'Resultado Morisky-Green: alta adherencia'; resultClass = 'mg-result--high'; }
            else if (incorrectas <= 2) { text = 'Resultado Morisky-Green: adherencia media / parcial'; resultClass = 'mg-result--medium'; }
            else { text = 'Resultado Morisky-Green: baja adherencia'; resultClass = 'mg-result--low'; }
        }
        F.setText('fhSegMoriskyResultado', text);
        const el = document.getElementById('fhSegMoriskyResultado');
        if (el) {
            el.classList.remove('mg-result--high', 'mg-result--medium', 'mg-result--low');
            if (resultClass) el.classList.add(resultClass);
        }
    }

    function initMoriskyChips() {
        document.querySelectorAll('.mg-chip-group').forEach(function (group) {
            group.addEventListener('click', function (e) {
                var chip = e.target.closest('.mg-chip');
                if (!chip) return;
                group.querySelectorAll('.mg-chip').forEach(function (c) { c.classList.remove('mg-chip--active'); });
                chip.classList.add('mg-chip--active');
                updateMorisky();
            });
        });
    }

    function fv(id) { const el = document.getElementById(id); return el ? (el.value || '').trim() : ''; }

    // ---- T13: DLQI / EVA for Seguimiento ----

    var dlqi = window.FarmaciaPromsServicio.dlqi;
    var DLQI_QUESTIONS = dlqi.DLQI_QUESTIONS;
    var getDLQIAnswer = dlqi.getDLQIAnswer;

    function calculateDLQI() {
        return dlqi.actualizar('fhSeg');
    }

    function renderDLQI() {
        dlqi.pintar('fhSeg', calculateDLQI);
    }

    function setupEVASliders() {
        document.querySelectorAll('input.eva-range').forEach(function (el) {
            globalThis.NexusCuestionarios.eva.configurar(el);
        });
        var dolorRange = document.getElementById('fhSegEvaDolorRange');
        var dolorValue = document.getElementById('fhSegEvaDolorValue');
        var pruritoRange = document.getElementById('fhSegEvaPruritoRange');
        var pruritoValue = document.getElementById('fhSegEvaPruritoValue');
        var globalRange = document.getElementById('fhSegEvaGlobalRange');
        var globalValue = document.getElementById('fhSegEvaGlobalValue');
        if (dolorRange && dolorValue) {
            dolorRange.addEventListener('input', function () {
                dolorValue.textContent = this.value;
                recalcularRapid3EnPantallaSeg();
            });
        }
        if (pruritoRange && pruritoValue) {
            pruritoRange.addEventListener('input', function () {
                pruritoValue.textContent = this.value;
            });
        }
        if (globalRange && globalValue) {
            globalRange.addEventListener('input', function () {
                globalValue.textContent = this.value;
                recalcularRapid3EnPantallaSeg();
            });
            globalRange.addEventListener('change', recalcularRapid3EnPantallaSeg);
        }
        if (dolorRange) dolorRange.addEventListener('change', recalcularRapid3EnPantallaSeg);
    }

    function syncFollowupPromsVisualState() {
        var promsSelect = document.getElementById('fhSegProms');
        var expanded = document.getElementById('fhSegPromsExpanded');
        if (!promsSelect || !expanded) return;
        var area = areaPromsSeg();
        // Sin servicio: los PROMs de siempre (como Dermatología). #1108
        var sinProms = area === 'sin_definir';
        var promsCampo = promsSelect.closest ? promsSelect.closest('.nx-campo') : null;
        var aviso = document.getElementById('fhSegPromsAviso');
        if (sinProms) {
            if (promsSelect.value !== 'No recogido') promsSelect.value = 'No recogido';
            if (promsCampo) promsCampo.classList.add('hidden');
            expanded.classList.add('hidden');
            if (aviso) {
                aviso.textContent = 'PROMs pendientes de definir para este servicio.';
                aviso.hidden = false;
                aviso.classList.remove('hidden');
            }
        } else {
            if (promsCampo) promsCampo.classList.remove('hidden');
            expanded.classList.toggle('hidden', promsSelect.value !== 'Sí, recoger DLQI + EVA dolor/prurito');
            if (aviso) {
                aviso.textContent = '';
                aviso.hidden = true;
                aviso.classList.add('hidden');
            }
        }
        var layoutArea = area === 'sin_servicio' ? 'dermatologia' : area;
        var dlqiBlock = document.getElementById('fhSegDlqiBlock');
        var rapidBlock = document.getElementById('fhSegRapid3Block');
        var pruritoGroup = promsGroupSeg('fhSegEvaPruritoRange');
        var globalGroup = promsGroupSeg('fhSegEvaGlobalRange');
        var titulo = document.getElementById('fhSegPromsTitulo');
        if (layoutArea === 'reumatologia') {
            if (dlqiBlock) dlqiBlock.classList.add('hidden');
            if (rapidBlock) rapidBlock.classList.remove('hidden');
            if (pruritoGroup) pruritoGroup.classList.add('hidden');
            if (globalGroup) globalGroup.classList.remove('hidden');
            if (titulo) titulo.textContent = 'PROMs — RAPID3 y EVA';
        } else {
            if (dlqiBlock) dlqiBlock.classList.remove('hidden');
            if (rapidBlock) rapidBlock.classList.add('hidden');
            if (pruritoGroup) pruritoGroup.classList.remove('hidden');
            if (globalGroup) globalGroup.classList.add('hidden');
            if (titulo) titulo.textContent = 'PROMs — DLQI y EVA';
        }
        var q7Followup = expanded.querySelector('.dlqi-card__followup');
        var q7Trigger = expanded.querySelector('input[data-dlqi-q7-trigger]:checked');
        if (q7Followup) q7Followup.classList.toggle('hidden', !q7Trigger);
        var dolorRange = document.getElementById('fhSegEvaDolorRange');
        var dolorValue = document.getElementById('fhSegEvaDolorValue');
        var pruritoRange = document.getElementById('fhSegEvaPruritoRange');
        var pruritoValue = document.getElementById('fhSegEvaPruritoValue');
        var globalRange = document.getElementById('fhSegEvaGlobalRange');
        var globalValue = document.getElementById('fhSegEvaGlobalValue');
        if (dolorRange && dolorValue) dolorValue.textContent = dolorRange.value;
        if (pruritoRange && pruritoValue) pruritoValue.textContent = pruritoRange.value;
        if (globalRange && globalValue) globalValue.textContent = globalRange.value;
        if (!sinProms && promsSelect.value === 'Sí, recoger DLQI + EVA dolor/prurito') {
            calculateDLQI();
            recalcularRapid3EnPantallaSeg();
        }
    }

    function setupPromsToggle() {
        var promsSelect = document.getElementById('fhSegProms');
        if (!promsSelect) return;
        promsSelect.addEventListener('change', syncFollowupPromsVisualState);
        syncFollowupPromsVisualState();
    }

    function syncFollowupVisualState() {
        syncFollowupPromsVisualState();
        var cambiaNivel = byId('fhSegCambiaNivel');
        var optimiza = byId('fhSegOptimiza');
        var suspension = byId('fhSegSuspension');
        toggleField('fhSegNuevoNivel', !!cambiaNivel && cambiaNivel.value === 'Sí');
        var showOptimization = !!optimiza && optimiza.value === 'Sí';
        ['fhSegNuevaDosis', 'fhSegNuevaPauta', 'fhSegMotivoOpt'].forEach(function (id) { toggleField(id, showOptimization); });
        var newSchedule = byId('fhSegNuevaPauta');
        var newOther = byId('fhSegNuevaPautaOtro');
        if (newSchedule && newOther) newOther.classList.toggle('hidden', !showOptimization || newSchedule.value !== 'OTRO');
        toggleField('fhSegMotivoSusp', !!suspension && suspension.value === 'Sí');
        var currentSchedule = byId('fhSegPautaActual');
        var currentOther = byId('fhSegPautaActualOtro');
        if (currentSchedule && currentOther) currentOther.classList.toggle('hidden', currentSchedule.value !== 'OTRO');
        syncFollowupEaVisualState();
    }

    function getEVADolor() {
        var el = document.getElementById('fhSegEvaDolorValue');
        return el ? el.textContent : '—';
    }

    function getEVAPrurito() {
        var el = document.getElementById('fhSegEvaPruritoValue');
        return el ? el.textContent : '—';
    }
    function getEVAGlobal() {
        var el = document.getElementById('fhSegEvaGlobalValue');
        return el ? el.textContent : '—';
    }

    function areaPromsSeg() {
        var P = window.FarmaciaPromsServicio;
        return P && typeof P.areaDeServicio === 'function' ? P.areaDeServicio(fv('fhSegServicio')) : 'dermatologia';
    }

    function areaPromsSegExport() {
        var area = areaPromsSeg();
        return area === 'sin_servicio' ? 'dermatologia' : area;
    }

    function promsGroupSeg(rangeId) {
        var range = document.getElementById(rangeId);
        return range && range.closest ? range.closest('.nx-campo') : null;
    }

    function rapid3FromCurrentSeg() {
        var P = window.FarmaciaPromsServicio;
        if (!P || typeof P.leerMdhaq !== 'function' || typeof P.calcularRapid3 !== 'function') {
            return { completo: false, total: null, categoria: '' };
        }
        var recorded = currentFollowupVisit && currentFollowupVisit.recorded_controls;
        return P.calcularRapid3(
            P.leerMdhaq('fhSeg'),
            followupRecordedControlFlag(recorded, 'fhSegEvaDolorRange') ? Number(fv('fhSegEvaDolorRange')) : null,
            followupRecordedControlFlag(recorded, 'fhSegEvaGlobalRange') ? Number(fv('fhSegEvaGlobalRange')) : null
        );
    }

    function recalcularRapid3EnPantallaSeg() {
        var totalEl = document.getElementById('fhSegRapid3Total');
        var catEl = document.getElementById('fhSegRapid3Categoria');
        if (!totalEl) return;
        var rapid = rapid3FromCurrentSeg();
        totalEl.textContent = rapid.completo ? rapid.total.toFixed(1) : '—';
        if (catEl) catEl.textContent = rapid.completo ? rapid.categoria : '';
    }

    function setupPromsServicioSeg() {
        var P = window.FarmaciaPromsServicio;
        if (P && typeof P.pintarMdhaq === 'function') {
            P.pintarMdhaq(document.getElementById('fhSegMdhaqQuestions'), 'fhSeg');
        }
        var mdhaq = document.getElementById('fhSegMdhaqQuestions');
        if (mdhaq && mdhaq.addEventListener) mdhaq.addEventListener('change', recalcularRapid3EnPantallaSeg);
        var servicio = document.getElementById('fhSegServicio');
        if (servicio && servicio.addEventListener) {
            servicio.addEventListener('change', function () {
                syncFollowupPromsVisualState();
                recalcularRapid3EnPantallaSeg();
            });
        }
    }


    function getDLQITotal() {
        var el = document.getElementById('fhSegDlqiTotal');
        return el ? el.textContent : '—';
    }

    function isPromsExpandedVisible() {
        var el = document.getElementById('fhSegPromsExpanded');
        return el && !el.classList.contains('hidden');
    }

    function cleanExportToken(value) {
        if (value === null || value === undefined) return '';
        return String(value).replace(/[\r\n\t]+/g, ' ').trim();
    }

    function moriskyResultFromAnswers(answers) {
        answers = answers || {};
        if (Object.keys(correctAnswers).some(function (name) { return !answers[name]; })) return 'pendiente de completar';
        var incorrect = Object.keys(correctAnswers).filter(function (name) { return answers[name] !== correctAnswers[name]; }).length;
        if (incorrect === 0) return 'alta adherencia';
        if (incorrect <= 2) return 'adherencia media / parcial';
        return 'baja adherencia';
    }

    function buildFollowupVisitExportModel() {
        if (!currentFollowupVisit) return null;
        // Capture only the editors which are already visible; export must never traverse editors or mutate the DOM.
        captureEditingLineState();
        captureCommonAdverseEvent();
        captureCausalityEditor();
        var activeById = {};
        currentBiologicLines.forEach(function (line) { if (line.estado_linea === 'active') activeById[line.linea_id] = line; });
        var selectedLookup = {};
        currentFollowupVisit.selected_line_ids.forEach(function (id) { if (activeById[id]) selectedLookup[id] = true; });
        var selectedIds = currentBiologicLines.filter(function (line) { return selectedLookup[line.linea_id]; }).map(function (line) { return line.linea_id; });
        var dispensedLookup = {};
        currentFollowupVisit.dispensed_line_ids.forEach(function (id) { if (selectedLookup[id] && activeById[id]) dispensedLookup[id] = true; });
        var dispensedIds = currentBiologicLines.filter(function (line) { return dispensedLookup[line.linea_id]; }).map(function (line) { return line.linea_id; });
        currentFollowupVisit.selected_line_ids = selectedIds.slice();
        currentFollowupVisit.dispensed_line_ids = dispensedIds.slice();
        var evaluated = selectedIds.map(function (id) {
            var state = currentFollowupVisit.line_state[id] || { controls: {}, morisky: {} };
            return {
                line_id: id,
                dispensed: dispensedIds.indexOf(id) >= 0,
                line: Object.assign({}, activeById[id]),
                controls: Object.assign({}, state.controls || {}),
                morisky: Object.assign({}, state.morisky || {}),
                morisky_result: moriskyResultFromAnswers(state.morisky)
            };
        });
        var candidates = {};
        getRelevantDrugCandidates().forEach(function (candidate) { candidates[candidate.id] = candidate.label; });
        var adverse = JSON.parse(JSON.stringify(currentFollowupVisit.adverse_event));
        var causalities = adverse.suspect_ids.map(function (id) {
            var state = currentFollowupVisit.causality_by_suspect[id] || blankCausalityState();
            return Object.assign({
                suspect_id: id,
                suspect_label: candidates[id] || id,
                evaluated: causalityStateIsDirty(state)
            }, state);
        });
        var promsEnabled = fv('fhSegProms') === 'Sí, recoger DLQI + EVA dolor/prurito' && isPromsExpandedVisible();
        // Ausente ≠ 0 (#1104): DLQI solo con respuestas; EVA solo si se tocó el deslizador.
        var recordedProms = currentFollowupVisit && currentFollowupVisit.recorded_controls;
        var dlqiAnswered = promsEnabled && DLQI_QUESTIONS.filter(function (question) { return !!getDLQIAnswer(question); }).length;
        // #1108: cada servicio tiene sus PROMs; lo que no aplica viaja vacío.
        var promsArea = areaPromsSegExport();
        var reumaProms = promsEnabled && promsArea === 'reumatologia';
        var rapid3 = reumaProms ? rapid3FromCurrentSeg() : { completo: false, total: null, categoria: '' };
        return {
            common_visit: {
                visit_id: currentFollowupVisit.visit_id, cip: fv('fhSegCip'), servicio: F.visibleVisitChoice('fhSegServicio', 'Otro'),
                patologia: F.visibleVisitChoice('fhSegPatologia', 'Otra'), fecha: currentFollowupVisit.act_date_recorded ? fv('fhSegFecha') : '', profesional: ((byId('currentProfessional') || {}).textContent || '').replace(/^Sin identificar$/, ''),
                generated_at: currentFollowupVisit.created_at,
                proms_selection: fv('fhSegProms'),
                dlqi_answered: promsArea === 'dermatologia' ? dlqiAnswered : 0,
                dlqi: promsArea === 'dermatologia' && promsEnabled && dlqiAnswered === DLQI_QUESTIONS.length ? getDLQITotal() : '',
                eva_dolor: promsEnabled && followupRecordedControlFlag(recordedProms, 'fhSegEvaDolorRange') ? getEVADolor() : '',
                eva_prurito: promsArea === 'dermatologia' && promsEnabled && followupRecordedControlFlag(recordedProms, 'fhSegEvaPruritoRange') ? getEVAPrurito() : '',
                eva_global: reumaProms && followupRecordedControlFlag(recordedProms, 'fhSegEvaGlobalRange') ? getEVAGlobal() : '',
                rapid3_total: rapid3.completo ? rapid3.total.toFixed(1) : '',
                rapid3_categoria: rapid3.completo ? rapid3.categoria : ''
            },
            evaluated_lines: evaluated,
            dispensed_lines: evaluated.filter(function (item) { return item.dispensed; }),
            // #871 A3: un «otro fármaco» con línea seleccionada viaja como
            // followup_line; no se duplica en tratamientos relacionados. Los
            // no seleccionados o no activos siguen aquí (no se pierde lo
            // registrado).
            related_treatments: followupOtherDrugs.filter(function (drug) {
                return !(drug.line_id && currentFollowupVisit.selected_line_ids.indexOf(drug.line_id) >= 0);
            }).map(function (drug) { return Object.assign({ uid: drug.uid }, mapOtherDrugToContract(drug), JSON.parse(JSON.stringify(drug))); }),
            adverse_event: adverse,
            /* T01 (#795): bloque EA 0..N desacoplado del acto en edición. */
            ea_block: buildEaActBlockSnapshot(),
            ea_singular_export_block_reason: eaSingularExportBlockReason(),
            causalities: causalities
        };
    }

    function lineControl(item, id) {
        return Object.prototype.hasOwnProperty.call(item.controls, id) ? item.controls[id] : LINE_CONTROL_DEFAULTS[id];
    }

    function resolveLineTherapeuticOutput(item) {
        var line = item.line || {};
        var optimized = lineControl(item, 'fhSegOptimiza') === 'Sí';
        var suspended = lineControl(item, 'fhSegSuspension') === 'Sí';
        var newDose = optimized ? cleanExportToken(lineControl(item, 'fhSegNuevaDosis')) : '';
        var newPautaCode = optimized ? cleanExportToken(lineControl(item, 'fhSegNuevaPauta')) : '';
        var pautaCode = newPautaCode || line.pauta_codigo || '';
        var pautaLabel = line.pauta_label || line.pauta || '';
        var pautaOther = line.pauta_otro_texto || '';
        if (newPautaCode) {
            var pauta = P && typeof P.getPautaByCodigo === 'function' ? P.getPautaByCodigo(newPautaCode) : null;
            pautaLabel = pauta && pauta.pauta_label || newPautaCode;
            pautaOther = newPautaCode === 'OTRO' ? cleanExportToken(lineControl(item, 'fhSegNuevaPautaOtro')) : '';
        }
        return {
            optimized: optimized,
            suspended: suspended,
            dosis: newDose || line.dosis || line.dosis_texto || '',
            pauta_codigo: pautaCode,
            pauta_label: pautaLabel,
            pauta_otro_texto: pautaOther,
            motivo_optimizacion: optimized ? cleanExportToken(lineControl(item, 'fhSegMotivoOpt')) : '',
            motivo_suspension: suspended ? cleanExportToken(lineControl(item, 'fhSegMotivoSusp')) : ''
        };
    }

    function buildAggregatedAdverseEvent(model) {
        if (model.adverse_event.present !== 'si') return null;
        return {
            descripcion: model.adverse_event.observations,
            gravedad: model.adverse_event.severity,
            farmaco_sospechoso_id: model.causalities.map(function (item) { return item.suspect_id; }).join(' | '),
            farmaco_sospechoso_nombre: model.causalities.map(function (item) { return item.suspect_label; }).join(' | '),
            causalidad_naranjo: model.causalities.map(function (item) { return item.suspect_id + ': ' + (item.evaluated ? item.naranjo_score + ' · ' + item.naranjo_category : 'No evaluada'); }).join(' | '),
            causalidad_karch: model.causalities.map(function (item) { return item.suspect_id + ': ' + (item.evaluated ? item.karch_category : 'No evaluada'); }).join(' | '),
            accion: model.adverse_event.corrected
        };
    }

    function buildGeneralObservations(model) {
        var parts = model.causalities.filter(function (item) { return item.final_assessment && item.final_assessment !== 'No evaluada'; }).map(function (item) { return 'Valoración final ' + item.suspect_id + ': ' + item.final_assessment; });
        if (model.related_treatments.length) parts.push('Tratamientos relacionados: ' + model.related_treatments.map(function (item) { return 'other:' + item.uid + ' ' + (item.farmaco || item.principioActivo || 'sin nombre'); }).join(' | '));
        return parts.join(' | ');
    }

    function buildFollowupExcelRows(model, options) {
        var boundary = window.FarmaciaExportBoundary;
        if (!boundary || !model) return [];
        /* CSV conserva la proyección EA singular anterior (fuera de alcance de
           esta unidad): lo pide explícitamente con eaLegacyProjection. */
        var legacyEaProjection = !!(options && options.eaLegacyProjection === true);
        var incorporatedEa = eaIncorporatedEvents();
        var labelledEaProjection = !legacyEaProjection && incorporatedEa.length > 0;
        var eaProjection = labelledEaProjection ? buildEaManualProjection() : null;
        var patient = Object.assign({}, currentSegPatient || {}, { cip: model.common_visit.cip, servicio: model.common_visit.servicio, patologia: model.common_visit.patologia });
        var ea = labelledEaProjection ? null : buildAggregatedAdverseEvent(model);
        var hayEa = model.adverse_event.present === 'si' ? true : (model.adverse_event.present === 'no' ? false : null);
        return model.dispensed_lines.map(function (item) {
            var therapeutic = resolveLineTherapeuticOutput(item);
            var line = Object.assign({}, item.line, {
                tipo_movimiento: lineControl(item, 'fhSegTipoRelacionTerapia'),
                dosis: therapeutic.dosis,
                pauta_codigo: therapeutic.pauta_codigo,
                pauta_label: therapeutic.pauta_label,
                pauta_otro_texto: therapeutic.pauta_otro_texto
            });
            var efectoAdverso = labelledEaProjection ? buildEaManualRowEaObject(eaProjection, item.line_id) : ea;
            var exportResult = boundary.buildRow({
                journey: 'seguimiento',
                patient: patient,
                opts: {
                    tipoActo: 'seguimiento', visitaId: model.common_visit.visit_id, lineaActual: line,
                    fechaActo: model.common_visit.fecha, profesional: model.common_visit.profesional,
                    createdAt: model.common_visit.generated_at, updatedAt: model.common_visit.generated_at,
                    efectoAdverso: efectoAdverso, hayEa: hayEa,
                    proms: { morisky_green: item.morisky_result, dlqi: model.common_visit.dlqi, eva_dolor: model.common_visit.eva_dolor },
                    observaciones: lineControl(item, 'fhSegObservacionesLinea'),
                    observacionesGenerales: buildGeneralObservations(model), demoFlag: true
                },
                servicio: model.common_visit.servicio,
                prepareContext: function (context) {
                    context.motivo = [therapeutic.motivo_optimizacion, therapeutic.motivo_suspension].filter(Boolean).join(' | ');
                }
            });
            if (!exportResult.ok) {
                throw new Error('Farmacia export Seguimiento: ' + exportResult.error.code + '.');
            }
            return Array.from(exportResult.fields);
        });
    }

    function csvCell(value) { return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'; }

    function buildFollowupCsv(model) {
        var boundary = window.FarmaciaExportBoundary;
        if (!boundary) return '';
        /* El CSV no entra en el alcance manual: conserva su proyección EA
           singular anterior y su guardia (eaSingularExportBlockReason). */
        return [boundary.columns()].concat(buildFollowupExcelRows(model, { eaLegacyProjection: true })).map(function (row) { return row.map(csvCell).join(','); }).join('\n');
    }

    function buildSegLines() {
        if (pendingSegCip() || segLineConflict()) return [];
        var model = buildFollowupVisitExportModel();
        const lines = [];
        lines.push('=== INFORME DE SEGUIMIENTO FARMACIA ===');
        if (!model) return lines;
        lines.push('Visita: ' + model.common_visit.visit_id);
        lines.push('Fecha: ' + (model.common_visit.fecha || 'No consta'));
        lines.push('CIP: ' + textOrDash(model.common_visit.cip));
        lines.push('Profesional: ' + (model.common_visit.profesional || 'No consta'));
        lines.push('Origen: ' + textOrDash(model.common_visit.servicio));
        lines.push('Indicación: ' + textOrDash(model.common_visit.patologia));
        var review = followupTriStateFromRecord(currentFollowupVisit.recorded_controls, 'fhSegCambiaNivel', 'Sí');
        lines.push('Cambio de nivel de estratificación: ' + (review === 'yes' ? 'Sí' : review === 'no' ? 'No' : 'No consta'));
        if (review === 'yes') lines.push('Nuevo nivel: ' + (fv('fhSegNuevoNivel') || 'No consta'));
        if (window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.textoCodigos === 'function') {
            var segCodigosPatologia = window.FarmaciaCodigosPatologia.textoCodigos(model.common_visit.patologia);
            if (segCodigosPatologia) lines.push(segCodigosPatologia);
        }
        lines.push('');
        lines.push('LÍNEAS EVALUADAS EN LA VISITA');
        model.evaluated_lines.forEach(function (item, index) {
            var therapeutic = resolveLineTherapeuticOutput(item);
            lines.push('--- Línea evaluada ' + (index + 1) + ' ---');
            lines.push('ID línea: ' + item.line_id);
            var marks = currentFollowupVisit.line_recorded?.[item.line_id] || {};
            lines.push('Dispensado en esta visita: ' + (item.dispensed ? 'Sí' : marks.fhSegDispensado ? 'No' : 'No consta'));
            lines.push('Fármaco / Marca: ' + textOrDash(item.line.farmaco_nombre || item.line.nombre_comercial || item.line.nombre_linea));
            lines.push('Principio activo: ' + textOrDash(item.line.principio_activo));
            lines.push('Dosis: ' + textOrDash(therapeutic.dosis));
            lines.push('Vía: ' + textOrDash(item.line.via));
            lines.push('Pauta: ' + textOrDash(therapeutic.pauta_label + (therapeutic.pauta_otro_texto ? ' · ' + therapeutic.pauta_otro_texto : '')));
            lines.push('Movimiento terapéutico: ' + (lineControl(item, 'fhSegTipoRelacionTerapia') ? followupVisibleValue(lineControl(item, 'fhSegTipoRelacionTerapia')) : 'No consta'));
            lines.push('Optimización: ' + (lineControl(item, 'fhSegOptimiza') || 'No consta'));
            lines.push('Motivo optimización: ' + textOrDash(therapeutic.motivo_optimizacion));
            lines.push('Suspensión: ' + (lineControl(item, 'fhSegSuspension') || 'No consta'));
            lines.push('Motivo suspensión: ' + textOrDash(therapeutic.motivo_suspension));
            lines.push('Observaciones de esta línea: ' + textOrDash(lineControl(item, 'fhSegObservacionesLinea')));
            lines.push('Adherencia Morisky-Green: ' + item.morisky_result);
            lines.push('');
        });
        lines.push('--- Tratamientos relacionados ---');
        if (!model.related_treatments.length) lines.push('Sin tratamientos relacionados registrados.');
        model.related_treatments.forEach(function (item) { lines.push('other:' + item.uid + ': ' + textOrDash(item.farmaco || item.principioActivo) + ' · ' + item.relationType); });
        lines.push('');
        lines.push('VISITA DE SEGUIMIENTO — EFECTOS ADVERSOS');
        var incorporatedEa = eaIncorporatedEvents();
        if (incorporatedEa.length) {
            /* FH-EA-MANUAL-01: un informe por visita con los EA incorporados
               0..N, cada uno UNA sola vez y con su identidad explícita. La
               sospecha explícita no se redacta como causalidad y las
               evaluaciones G0 en edición no se exportan como resultado. */
            var projection = buildEaManualProjection();
            var causalityOutputs = eaCausalityOutputs('');
            lines.push('- Presencia declarada en el acto: ' + textOrDash(followupVisibleValue(model.adverse_event.present)));
            lines.push('- EA incorporados en esta visita: ' + incorporatedEa.length);
            incorporatedEa.forEach(function (event, index) {
                var scopeLabels = [];
                if (projection.common.indexOf(String(event.episode_id)) >= 0) scopeLabels.push(EA_MANUAL_SCOPE_COMMON);
                Object.keys(projection.byLine).forEach(function (lineId) {
                    if (projection.byLine[lineId].indexOf(String(event.episode_id)) >= 0) scopeLabels.push(eaManualScopeLabel(lineId));
                });
                lines.push('--- EA ' + (index + 1) + ' ---');
                lines.push('Identidad: episodio ' + textOrDash(event.episode_id) + ' · observación ' + textOrDash(event.observation_id));
                lines.push('Descripción: ' + textOrDash(event.description));
                lines.push('Gravedad: ' + textOrDash(String(event.severity || '').trim() || 'No consta'));
                lines.push('Evolución: ' + eaEvolutionLabel(event.evolution));
                lines.push('Medicamentos sospechosos explícitos: ' + eaManualEventSuspectReferences(event));
                var naranjoEntries = causalityOutputs.entries.filter(function (entry) {
                    return entry.method === EA_CAUSALITY_NARANJO && String(entry.episode_id) === String(event.episode_id);
                });
                var karchEntries = causalityOutputs.entries.filter(function (entry) {
                    return entry.method === EA_CAUSALITY_KARCH && String(entry.episode_id) === String(event.episode_id);
                });
                var finalEntries = causalityOutputs.finals.filter(function (entry) {
                    return String(entry.episode_id) === String(event.episode_id);
                });
                lines.push('Causalidad Naranjo: ' + (naranjoEntries.length
                    ? naranjoEntries.map(function (entry) {
                        return eaCausalitySuspectLabel(entry.suspectRef) + ': ' + entry.score + ' · ' + entry.category;
                    }).join(' | ')
                    : EA_MANUAL_CAUSALITY_NOT_EVALUATED));
                lines.push('Causalidad Karch-Lasagna: ' + (karchEntries.length
                    ? karchEntries.map(function (entry) {
                        return eaCausalitySuspectLabel(entry.suspectRef) + ': ' + entry.category;
                    }).join(' | ')
                    : EA_MANUAL_CAUSALITY_NOT_EVALUATED));
                if (finalEntries.length) {
                    lines.push('Valoración final: ' + finalEntries.map(function (entry) {
                        return eaCausalitySuspectLabel(entry.suspectRef) + ': ' + entry.value;
                    }).join(' | '));
                }
                lines.push('Acción registrada: ' + EA_MANUAL_NO_ACTION);
                lines.push('Ámbito en las salidas por fila: ' + (scopeLabels.length ? scopeLabels.join(', ') : 'Sin distribución por línea'));
                lines.push('');
            });
        } else {
            lines.push('- Efecto adverso desde última visita: ' + textOrDash(followupVisibleValue(model.adverse_event.present)));
            lines.push('- Gravedad: ' + textOrDash(model.adverse_event.severity));
            lines.push('- Resuelto: ' + textOrDash(followupVisibleValue(model.adverse_event.resolved)));
            lines.push('- Acción: ' + textOrDash(followupVisibleValue(model.adverse_event.corrected)));
            lines.push('- Observaciones: ' + textOrDash(model.adverse_event.observations));
            model.causalities.forEach(function (item) {
                lines.push('Causalidad ' + item.suspect_id + ' (' + item.suspect_label + '): ' + (item.evaluated ? 'Naranjo ' + item.naranjo_score + ' · ' + item.naranjo_category + ' | Karch ' + item.karch_category + ' | Final ' + item.final_assessment : 'No evaluada'));
            });
        }
        lines.push('');
        lines.push('--- PROMs de la visita ---');
        var promsSelectEl = document.getElementById('fhSegProms');
        var promsOption = promsSelectEl && promsSelectEl.options ? promsSelectEl.options[promsSelectEl.selectedIndex] : null;
        var promsVisibleLabel = promsOption ? String(promsOption.textContent || promsOption.text || '').trim() : '';
        lines.push('PROMs seguimiento: ' + textOrDash(promsVisibleLabel));
        var recordedControls = currentFollowupVisit && currentFollowupVisit.recorded_controls;
        var promsAreaTxt = areaPromsSegExport();
        if (promsAreaTxt === 'sin_definir') {
            // #1108: servicio sin PROMs definidos; no se listan instrumentos.
        } else if (promsAreaTxt === 'reumatologia') {
            var rapidSeg = rapid3FromCurrentSeg();
            if (rapidSeg.completo) {
                lines.push('RAPID3 total: ' + rapidSeg.total.toFixed(1) + '/30 (' + rapidSeg.categoria + ')');
            } else {
                lines.push('RAPID3: incompleto');
            }
            lines.push('EVA Dolor: ' + (followupRecordedControlFlag(recordedControls, 'fhSegEvaDolorRange') ? textOrDash(model.common_visit.eva_dolor) : 'sin registrar'));
            lines.push('EVA Global: ' + (followupRecordedControlFlag(recordedControls, 'fhSegEvaGlobalRange') ? textOrDash(model.common_visit.eva_global) : 'sin registrar'));
        } else {
            var count = model.common_visit.dlqi_answered;
            if (count && count < DLQI_QUESTIONS.length) lines.push('DLQI incompleto (' + count + '/10 preguntas respondidas) · ' + dlqi.version);
            else if (count) lines.push('DLQI total: ' + textOrDash(model.common_visit.dlqi) + ' · ' + dlqi.version);
            lines.push('EVA Dolor: ' + (followupRecordedControlFlag(recordedControls, 'fhSegEvaDolorRange') ? textOrDash(model.common_visit.eva_dolor) : 'sin registrar'));
            lines.push('EVA Prurito: ' + (followupRecordedControlFlag(recordedControls, 'fhSegEvaPruritoRange') ? textOrDash(model.common_visit.eva_prurito) : 'sin registrar'));
        }
        lines.push('');
        lines.push('=== FIN DEL INFORME ===');
        lines.push('Generado por: Hub Clínico Badajoz — Demo Farmacia v0.2');
        lines.push('ATENCIÓN: Datos sintéticos. No usar para decisiones clínicas reales.');
        return lines;
    }

    function cloneEvaluationState(value, fallback) {
        try { return JSON.parse(JSON.stringify(value)); }
        catch (error) { return JSON.parse(JSON.stringify(fallback)); }
    }

    function restoreEvaluationState(snapshot) {
        var state = snapshot && typeof snapshot === 'object' ? snapshot : {};
        var restoredVisit = cloneEvaluationState(state.current_visit, null);
        var cip = String((restoredVisit && restoredVisit.cip) || fv('fhSegCip') || '').trim();
        currentSegPatient = cip ? { cip: cip } : null;

        var adverseDefaults = {
            present: 'no_consta', severity: '', resolved: 'no_consta', corrected: 'no_consta',
            observations: '', suspect_ids: [], causality_editing_id: ''
        };
        var visitDefaults = {
            cip: cip,
            visit_id: '',
            created_at: '',
            selected_line_ids: [],
            dispensed_line_ids: [],
            editing_line_id: '',
            line_state: {},
            recorded_controls: {},
            line_recorded: {},
            adverse_event: Object.assign({}, adverseDefaults),
            adverse_events: [],
            /* C-088 SPEC-03: acto restaurado sin evidencia de registro de
               fecha por el profesional → ausencia, nunca inferencia. */
            act_date_recorded: false,
            causality_by_suspect: {}
        };
        currentFollowupVisit = Object.assign(visitDefaults, restoredVisit || {});
        currentFollowupVisit.cip = cip;
        currentFollowupVisit.selected_line_ids = Array.isArray(currentFollowupVisit.selected_line_ids) ? currentFollowupVisit.selected_line_ids.slice() : [];
        currentFollowupVisit.dispensed_line_ids = Array.isArray(currentFollowupVisit.dispensed_line_ids) ? currentFollowupVisit.dispensed_line_ids.slice() : [];
        currentFollowupVisit.line_state = currentFollowupVisit.line_state && typeof currentFollowupVisit.line_state === 'object' ? cloneEvaluationState(currentFollowupVisit.line_state, {}) : {};
        currentFollowupVisit.recorded_controls = currentFollowupVisit.recorded_controls && typeof currentFollowupVisit.recorded_controls === 'object' ? cloneEvaluationState(currentFollowupVisit.recorded_controls, {}) : {};
        currentFollowupVisit.line_recorded = currentFollowupVisit.line_recorded && typeof currentFollowupVisit.line_recorded === 'object' ? cloneEvaluationState(currentFollowupVisit.line_recorded, {}) : {};
        currentFollowupVisit.adverse_event = Object.assign({}, adverseDefaults, currentFollowupVisit.adverse_event || {}, state.adverse_event || {});
        currentFollowupVisit.adverse_event.suspect_ids = Array.isArray(currentFollowupVisit.adverse_event.suspect_ids) ? currentFollowupVisit.adverse_event.suspect_ids.slice() : [];
        /* T01 (#795): la colección EA 0..N se restaura en memoria de edición
           con sus identidades explícitas; nunca hacia almacenamiento alguno. */
        currentFollowupVisit.adverse_events = Array.isArray(currentFollowupVisit.adverse_events) ? cloneEvaluationState(currentFollowupVisit.adverse_events, []) : [];
        eaSyncSeqCounters();
        currentFollowupVisit.causality_by_suspect = currentFollowupVisit.causality_by_suspect && typeof currentFollowupVisit.causality_by_suspect === 'object'
            ? cloneEvaluationState(currentFollowupVisit.causality_by_suspect, {}) : {};

        /* La restitución reconstruye el contexto de edición nuevo: el borrador
           legacy de la visita NO se proyecta sobre el control final ni sobre
           los cuestionarios G0. La valoración final documentada del contexto
           restituido es «No evaluada». La referencia de edición visible se
           conserva para poder registrar de forma fail-closed: sin marca viva
           en el módulo, tocar un chip no acredita ninguna respuesta. */
        var restoredFinalControl = byId('fhCausalidadFinal');
        if (restoredFinalControl) restoredFinalControl.value = 'No evaluada';

        var restoredLines = Array.isArray(state.canonical_lines) ? cloneEvaluationState(state.canonical_lines, []) : [];
        var selectedLine = state.selected_line && typeof state.selected_line === 'object' ? cloneEvaluationState(state.selected_line, null) : null;
        if (selectedLine) {
            var selectedId = selectedLine.linea_id || selectedLine.line_id || selectedLine.id || '';
            if (selectedId && !restoredLines.some(function (line) { return (line.linea_id || line.line_id || line.id) === selectedId; })) restoredLines.push(selectedLine);
        }
        currentBiologicLines = restoredLines.map(function (line, index) {
            var restored = line && typeof line === 'object' ? line : {};
            restored.linea_id = restored.linea_id || restored.line_id || restored.id || ('SYN-RESTORED-LINE-' + (index + 1));
            restored.estado_linea = restored.estado_linea || 'active';
            return restored;
        });
        followupOtherDrugs = Array.isArray(state.related_treatments) ? cloneEvaluationState(state.related_treatments, []) : [];
        // #871 A3: el estado restituido mantiene sincronizada la proyección de
        // cada «otro fármaco» activo sobre las líneas de la visita.
        syncOtherDrugLines();

        renderFollowupOtherDrugs();
        renderBiologicLineCards();
        syncEditorOptions();
        restoreEditingLineState();
        applySelectedBiologicLine();

        var adverse = currentFollowupVisit.adverse_event;
        var adverseControls = {
            fhSeguimientoEaPresente: adverse.present || 'no_consta',
            fhSeguimientoEaGravedad: adverse.severity || '',
            fhSeguimientoEaResuelto: adverse.resolved || 'no_consta',
            fhSeguimientoEaCorregido: adverse.corrected || 'no_consta',
            fhSeguimientoEaObservaciones: adverse.observations || ''
        };
        Object.keys(adverseControls).forEach(function (id) {
            var control = byId(id);
            if (control) control.value = adverseControls[id];
        });
        toggleFollowupEaFlow();
        updateSuspectDrugSelector();
        refreshEaCausalityEditor();
        updateExportInterlock();
        return cloneEvaluationState({
            current_visit: currentFollowupVisit,
            canonical_lines: currentBiologicLines,
            related_treatments: followupOtherDrugs
        }, {});
    }

    var FOLLOWUP_V2_TECHNICAL_CONTEXT_FIELDS = [
        'eventId', 'sourceEventId', 'visitId', 'patientId', 'occurredAt', 'recordedAt', 'demoFlag', 'eventStatus',
        'hospitalCode', 'professionalRef', 'identifierSystem', 'serviceCode', 'serviceLabel', 'pathologyCode',
        'pathologyCie10Code', 'pathologyLabel', 'professionalDisplay', 'identifierValue', 'visitDate', 'activeLines', 'patientName'
    ];

    function FollowupV2BridgeError(code, message, details) {
        this.name = 'FarmaciaSeguimientoV2BridgeError';
        this.code = code;
        this.message = message;
        this.details = details || null;
    }
    FollowupV2BridgeError.prototype = Object.create(Error.prototype);
    FollowupV2BridgeError.prototype.constructor = FollowupV2BridgeError;

    function failFollowupV2Bridge(code, message, details) {
        throw new FollowupV2BridgeError(code, message, details);
    }

    function followupV2NullableString(value) {
        if (value === null || value === undefined) return null;
        if (typeof value === 'string' && value.trim() === '') return null;
        return value;
    }

    function visibleFollowupCip() {
        var cipEl = byId('fhSegCip');
        return cipEl ? String(cipEl.value || '').trim() : '';
    }

    function visibleFollowupLineCounts() {
        var counts = Object.create(null);
        currentBiologicLines.forEach(function (line) {
            var id = line.linea_id;
            counts[id] = (counts[id] || 0) + 1;
        });
        return counts;
    }

    function guardFollowupV2TechnicalContext(technicalContext) {
        if (!technicalContext || Object.prototype.toString.call(technicalContext) !== '[object Object]' || Array.isArray(technicalContext)) {
            failFollowupV2Bridge('BRIDGE_INVALID_TECHNICAL_CONTEXT', 'Seguimiento v2 requiere contexto técnico explícito.');
        }
        var unknown = Object.keys(technicalContext).filter(function (field) { return FOLLOWUP_V2_TECHNICAL_CONTEXT_FIELDS.indexOf(field) === -1; });
        if (unknown.length) {
            failFollowupV2Bridge('BRIDGE_INVALID_TECHNICAL_CONTEXT', 'El contexto técnico de Seguimiento v2 contiene campos no admitidos: ' + unknown.join(', ') + '.');
        }
        if (!Array.isArray(technicalContext.activeLines) || technicalContext.activeLines.length < 1) {
            failFollowupV2Bridge('BRIDGE_EMPTY_ACTIVE_LINES', 'Seguimiento v2 requiere al menos una línea activa explícita.');
        }
        if (String(technicalContext.identifierValue || '').trim() !== visibleFollowupCip()) {
            failFollowupV2Bridge('BRIDGE_CIP_MISMATCH', 'El CIP visible no coincide con el identifierValue técnico; no se mezclan pacientes.');
        }
        var counts = visibleFollowupLineCounts();
        technicalContext.activeLines.forEach(function (entry, index) {
            var lineId = entry && typeof entry === 'object' ? entry.lineId : null;
            if (typeof lineId !== 'string' || !lineId.trim()) {
                failFollowupV2Bridge('BRIDGE_INVALID_ACTIVE_LINE', 'La línea activa técnica ' + index + ' no tiene lineId explícito.');
            }
            var count = counts[lineId] || 0;
            if (count === 0) {
                failFollowupV2Bridge('BRIDGE_LINE_NOT_VISIBLE', 'La línea técnica ' + lineId + ' no tiene correspondencia visible para el paciente actual.', { lineId: lineId });
            }
            if (count > 1) {
                failFollowupV2Bridge('BRIDGE_AMBIGUOUS_LINE', 'La línea técnica ' + lineId + ' tiene más de una correspondencia visible.', { lineId: lineId });
            }
        });
    }

    /* #1119: paciente de la pantalla para el nombre real; primero el del
       runtime, que puede traerlo del libro, y si no el de la sesión. */
    function followupNamePatient() {
        var patient = currentSegPatient;
        var runtime = window.FarmaciaPatientFlowRuntime;
        try {
            if (runtime && typeof runtime.getCurrentPatient === 'function') {
                patient = runtime.getCurrentPatient() || patient;
            }
        } catch (error) {
            patient = currentSegPatient;
        }
        return patient || null;
    }

    function buildFollowupV2Input(technicalContext) {
        guardFollowupV2TechnicalContext(technicalContext);
        var technical = {};
        ['eventId', 'sourceEventId', 'visitId', 'patientId', 'occurredAt', 'recordedAt', 'demoFlag', 'eventStatus'].forEach(function (field) {
            if (Object.prototype.hasOwnProperty.call(technicalContext, field)) technical[field] = technicalContext[field];
        });
        ['hospitalCode', 'professionalRef', 'identifierSystem'].forEach(function (field) {
            if (Object.prototype.hasOwnProperty.call(technicalContext, field)) technical[field] = followupV2NullableString(technicalContext[field]);
        });
        /* #1033: SES en `pathologyCode` y CIE-10 en `pathologyCie10Code`; manda
           el valor técnico explícito y, si no, la tabla fija con la patología
           visible. Sin frontera cargada quedan null. */
        var pathologyCodes = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.pathologyCodes === 'function'
            ? window.FarmaciaExportBoundary.pathologyCodes(followupV2NullableString(technicalContext.pathologyLabel), technicalContext)
            : null;
        /* #1119: nombre real del paciente con el CIP técnico; sin frontera o
           sin nombre real queda null. */
        var patientNameValue = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.patientName === 'function'
            ? window.FarmaciaExportBoundary.patientName(followupNamePatient(), technicalContext.identifierValue)
            : null;
        return {
            technical: technical,
            context: {
                identifierValue: technicalContext.identifierValue,
                serviceCode: followupV2NullableString(technicalContext.serviceCode),
                serviceLabel: followupV2NullableString(technicalContext.serviceLabel),
                pathologyCode: pathologyCodes ? followupV2NullableString(pathologyCodes.pathologyCode) : null,
                pathologyCie10Code: pathologyCodes ? followupV2NullableString(pathologyCodes.pathologyCie10Code) : null,
                pathologyLabel: followupV2NullableString(technicalContext.pathologyLabel),
                patientName: followupV2NullableString(patientNameValue),
                professionalDisplay: followupV2NullableString(technicalContext.professionalDisplay)
            },
            visit: { visitDate: technicalContext.visitDate },
            activeLines: technicalContext.activeLines
        };
    }

    function buildFollowupV2Projection(technicalContext) {
        var adapter = window.FarmaciaExportV2FollowupActiveLinesAdapter;
        if (!adapter) {
            failFollowupV2Bridge('BRIDGE_ADAPTER_UNAVAILABLE', 'FarmaciaExportV2FollowupActiveLinesAdapter no está cargado.');
        }
        return adapter.buildFollowupProjection(buildFollowupV2Input(technicalContext));
    }

    function getFollowupV2TechnicalContext() {
        var provider = window.FarmaciaExportV2TechnicalContext;
        if (!provider || provider.PROVIDER_VERSION !== '1.0.0-draft.1' || typeof provider.getContext !== 'function') {
            failFollowupV2Bridge('V2_CONTEXT_PROVIDER_UNAVAILABLE', 'El proveedor de contexto técnico v2 no está disponible.');
        }
        var context = provider.getContext('followup', visibleFollowupCip());
        if (!context) failFollowupV2Bridge('V2_CONTEXT_UNAVAILABLE', 'No existe contexto técnico sintético de Seguimiento para el CIP visible.');
        var requiredStrings = ['eventId', 'sourceEventId', 'visitId', 'patientId', 'occurredAt', 'recordedAt', 'visitDate', 'eventStatus', 'identifierValue'];
        var lineRequiredStrings = ['rowKey', 'treatmentId', 'lineId', 'lineRole', 'lineStatusAtEvent'];
        var lineNullableStrings = ['drugName', 'activeIngredient', 'presentation', 'doseText', 'route', 'scheduleCode', 'scheduleLabel', 'scheduleOtherText', 'selectedDrugId', 'catalogSource', 'nationalCode', 'registrationNumber'];
        var missing = requiredStrings.filter(function (field) {
            return !Object.prototype.hasOwnProperty.call(context, field) || typeof context[field] !== 'string' || !context[field].trim();
        });
        if (!Object.prototype.hasOwnProperty.call(context, 'demoFlag') || context.demoFlag !== true) missing.push('demoFlag');
        if (!Array.isArray(context.activeLines) || !context.activeLines.length) {
            missing.push('activeLines');
        } else {
            context.activeLines.forEach(function (line, index) {
                var path = 'activeLines[' + index + ']';
                if (!line || Object.prototype.toString.call(line) !== '[object Object]' || Array.isArray(line)) {
                    missing.push(path);
                    return;
                }
                lineRequiredStrings.forEach(function (field) {
                    if (!Object.prototype.hasOwnProperty.call(line, field) || typeof line[field] !== 'string' || !line[field].trim()) missing.push(path + '.' + field);
                });
                ['isPrimaryLine', 'activeAtEvent'].forEach(function (field) {
                    if (!Object.prototype.hasOwnProperty.call(line, field) || typeof line[field] !== 'boolean') missing.push(path + '.' + field);
                });
                lineNullableStrings.forEach(function (field) {
                    if (!Object.prototype.hasOwnProperty.call(line, field) || (line[field] !== null && typeof line[field] !== 'string')) missing.push(path + '.' + field);
                });
            });
        }
        if (missing.length) failFollowupV2Bridge('V2_CONTEXT_INCOMPLETE', 'El contexto técnico de Seguimiento está incompleto.', { fields: missing });
        return context;
    }

    function buildFollowupV2ProjectionFromCurrentContext() {
        if (!window.FarmaciaExportV2FollowupActiveLinesAdapter) {
            failFollowupV2Bridge('V2_ADAPTER_UNAVAILABLE', 'FarmaciaExportV2FollowupActiveLinesAdapter no está cargado para el wrapper de contexto actual.');
        }
        return buildFollowupV2Projection(getFollowupV2TechnicalContext());
    }

    // ── C2b: copia manual Bridge raw EA 0..N (demo, transferencia manual) ──
    // La identidad de acto/paciente y la visita NO se derivan de la UI: se
    // leen de la fuente demo declarada y se contrastan con el acto abierto.
    function failFollowupBridgeRaw(code, message, details) {
        throw new FollowupV2BridgeError(code, message, details);
    }

    function applyFollowupDeclaredDisplayLabels(context) {
        if (!context || typeof context !== 'object') return context;
        // Etiquetas visibles del acto; los códigos de patología, solo de la tabla fija (#1033).
        var service = cleanExportToken(F.visibleVisitChoice('fhSegServicio', 'Otro'));
        if (service) context.service_label = service;
        var pathology = cleanExportToken(F.visibleVisitChoice('fhSegPatologia', 'Otra'));
        if (pathology) {
            context.pathology_label = pathology;
            // #1033: SES y CIE-10 de la tabla fija con la patología visible (null si no constan); nunca se infieren.
            var codes = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.pathologyCodes === 'function'
                ? window.FarmaciaExportBoundary.pathologyCodes(pathology, {})
                : null;
            context.pathology_code = codes ? codes.pathologyCode : null;
            context.pathology_cie10_code = codes ? codes.pathologyCie10Code : null;
        }
        var professionalEl = byId('currentProfessional');
        var professional = professionalEl ? cleanExportToken(professionalEl.textContent) : '';
        if (professional && professional !== 'Sin identificar') context.professional_display = professional;
        /* #1119: nombre real del paciente del acto (null si no consta); nunca
           el relleno visible ni un nombre de otro CIP. */
        context.patient_name = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.patientName === 'function'
            ? window.FarmaciaExportBoundary.patientName(followupNamePatient(), context.identifier_value || '')
            : null;
        return context;
    }

    // #870 A2: las líneas registradas en ESTA visita todavía no están
    // declaradas en el libro; viajan como una `followup_line` más del
    // seguimiento con la misma foto que emite `buildActContext`. Lo que la
    // línea no tiene viaja a null: nunca se infiere pauta, dosis, vía ni
    // fecha de inicio.
    function followupBridgeRawSessionLines() {
        if (!currentFollowupVisit || !Array.isArray(currentFollowupVisit.selected_line_ids)) return [];
        var selected = currentFollowupVisit.selected_line_ids;
        return currentBiologicLines.filter(function (line) {
            return line && line.session_new === true && selected.indexOf(line.linea_id) >= 0;
        });
    }

    function bridgeRawLineText(value) {
        var text = cleanExportToken(value);
        return text ? text : null;
    }

    function bridgeRawLineIsPrimary(line) {
        return !!line && (line.isPrimaryLine === true || line.lineRole === 'principal');
    }

    function bridgeRawSessionLineFields(line, context) {
        var drugName = bridgeRawLineText(line.farmaco_nombre);
        var activeIngredient = bridgeRawLineText(line.principio_activo);
        if (!drugName && !activeIngredient) {
            failFollowupBridgeRaw('BRIDGE_RAW_LINE_INCOMPLETE', 'la línea ' + line.linea_id + ' no tiene fármaco.');
        }
        var isPrimary = line.tipo_relacion === 'primary';
        return {
            rowKey: context.actId + ':' + line.linea_id,
            treatmentId: line.tratamiento_id_principal,
            lineId: line.linea_id,
            lineRole: isPrimary ? 'principal' : 'additional',
            isPrimaryLine: isPrimary,
            lineStatusAtEvent: 'active',
            activeAtEvent: true,
            drugName: drugName,
            activeIngredient: activeIngredient,
            presentation: bridgeRawLineText(line.presentacion),
            doseText: bridgeRawLineText(line.dosis_texto),
            route: bridgeRawLineText(line.via),
            scheduleCode: bridgeRawLineText(line.pauta_codigo),
            scheduleLabel: bridgeRawLineText(line.pauta_label),
            scheduleOtherText: bridgeRawLineText(line.pauta_otro_texto),
            selectedDrugId: bridgeRawLineText(line.selected_drug_id),
            catalogSource: bridgeRawLineText(line.source_type),
            nationalCode: bridgeRawLineText(line.codigo_nacional),
            registrationNumber: bridgeRawLineText(line.nregistro)
        };
    }

    function appendFollowupBridgeRawSessionLines(context, sessionLines) {
        if (!context || !Array.isArray(context.activeLines)) return context;
        var lines = context.activeLines;
        sessionLines.forEach(function (line) {
            if (line.tipo_relacion === 'primary' && lines.some(bridgeRawLineIsPrimary)) {
                failFollowupBridgeRaw('BRIDGE_RAW_MULTIPLE_PRIMARY', 'hay más de una línea principal en el acto; revisa las líneas de la visita.');
            }
            lines.push(bridgeRawSessionLineFields(line, context));
        });
        return context;
    }

    function adoptarPendienteSeguimiento(pending) {
        var fc = window.FarmaciaContinuidad;
        if (!pending || !currentFollowupVisit || !fc) return false;
        if (pending.identity) currentFollowupVisit.bridge_raw_act_identity = JSON.parse(JSON.stringify(pending.identity));
        if (pending.visit_id) currentFollowupVisit.visit_id = pending.visit_id;
        currentFollowupVisit.bridge_raw_recorded_at = pending.recorded_at || null;
        if (Array.isArray(pending.selected_line_ids)) {
            var available = currentBiologicLines.map(function (l) { return l.linea_id; });
            currentFollowupVisit.selected_line_ids = pending.selected_line_ids.filter(function (id) { return available.indexOf(id) >= 0; });
            currentFollowupVisit.editing_line_id = currentFollowupVisit.selected_line_ids.length === 1 ? currentFollowupVisit.selected_line_ids[0] : '';
            renderBiologicLineCards();
        }
        if (pending.visit_date) {
            var fecha = byId('fhSegFecha');
            if (fecha && (!fecha.value || fecha.value === pending.visit_date)) {
                fecha.value = pending.visit_date;
                currentFollowupVisit.act_date_recorded = true;
            }
        }
        var act = workbookAct();
        if (act) {
            act.destination = pending.destination || followupDestination();
            act.copied = pending.binding || followupBinding();
            var close = byId('fhSegCloseCopied');
            if (close) { close.hidden = false; close.classList.remove('hidden'); }
        }
        updateFollowupBridgeRawExportAvailability();
        return true;
    }
    function renovarIdentidadSeguimiento() {
        var act = workbookAct();
        if (!act || act.source !== 'workbook') return false;
        var visitId = 'FH-VISIT-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        currentFollowupVisit.visit_id = visitId;
        act.actId = 'FH-ACT-' + followupNewUnitId();
        act.eventId = 'FH-EVT-' + followupNewUnitId();
        act.sourceEventId = 'FH-SRC-' + followupNewUnitId();
        act.visitId = visitId;
        act.copied = null;
        act.requiresReview = false;
        currentFollowupVisit.bridge_raw_recorded_at = null;
        return true;
    }
    function maybeRecoverFollowupPending() {
        var fc = window.FarmaciaContinuidad;
        var imports = window.FarmaciaDataImports;
        var book = imports && imports.getBridgeReadModel && imports.getBridgeReadModel();
        if (!fc || !book || !book.metadata || !book.metadata.continuity_demo || !currentFollowupVisit) return;
        if (!imports.esCargaVigente(book.metadata.imported_at)) return;
        var cip = String(currentFollowupVisit.cip || '').trim();
        if (!cip) return;
        var pending = fc.leerPendiente();
        if (!pending || !pending.tsv || pending.form !== 'followup') return;
        if (pending.cip !== cip || pending.load !== book.metadata.imported_at) return;
        var state = fc.estadoPendienteEnLibro(pending, book);
        if (state === 'match') { fc.limpiarPendiente(); return; }
        if (state === 'different') return;
        if (currentFollowupVisit.bridge_raw_act_identity && currentFollowupVisit.bridge_raw_act_identity.copied) return;
        if (fc.confirmarRecuperarSeguimiento()) {
            adoptarPendienteSeguimiento(pending);
        } else {
            fc.limpiarPendiente();
            renovarIdentidadSeguimiento();
        }
    }
    function paintDuplicateFollowupNotice(cip) {
        var old = document.getElementById('fhSegDuplicateFollowupNotice');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var imports = window.FarmaciaDataImports;
        var book = imports && imports.getBridgeReadModel && imports.getBridgeReadModel();
        if (!book || !Array.isArray(book.warnings) || !cip) return;
        var found = book.warnings.some(function (w) {
            if (!w || w.code !== 'POSSIBLE_DUPLICATE_FOLLOWUP') return false;
            if (w.patient_id) {
                var p = book.patients && book.patients[w.patient_id];
                return !!(p && p.identifiers && p.identifiers.some(function (i) { return String(i.identifier_value || '').trim().toUpperCase() === String(cip).trim().toUpperCase(); }));
            }
            return false;
        });
        if (!found) return;
        var input = document.getElementById('fhSegCip');
        var fg = input && input.closest ? input.closest('.nx-campo') : null;
        if (!fg) return;
        var div = createElement('div', 'notice-box notice-box--warning');
        div.id = 'fhSegDuplicateFollowupNotice';
        div.setAttribute('role', 'status');
        div.textContent = 'Hay dos seguimientos con la misma fecha y línea que podrían ser el mismo acto repetido. Revísalos por separado; no se unen automáticamente.';
        fg.insertAdjacentElement('afterend', div);
    }

    function getFollowupBridgeRawActContext() {
        if (window.FarmaciaServicioPendiente?.(fv('fhSegServicio'))) {
            failFollowupBridgeRaw('SERVICE_PENDING', 'este servicio todavía no dispone de registro en Excel.');
        }
        var conflict = segLineConflict();
        if (conflict) failFollowupBridgeRaw('BRIDGE_RAW_CONFLICT', conflict);
        var sessionLines = followupBridgeRawSessionLines();
        var cip = visibleFollowupCip();
        var openIdentity = currentFollowupVisit ? currentFollowupVisit.bridge_raw_act_identity : null;
        if (openIdentity && openIdentity.source === 'workbook') {
            if (!currentFollowupVisit) {
                failFollowupBridgeRaw('BRIDGE_RAW_VISIT_UNAVAILABLE', 'No hay una visita de seguimiento abierta.');
            }
            if (String(currentFollowupVisit.cip || '').trim() !== cip) {
                failFollowupBridgeRaw('BRIDGE_RAW_CIP_MISMATCH', 'El paciente visible no coincide con el acto abierto.');
            }
            // La identidad sigue siendo la que declara el libro: se relee del
            // paciente de sesión y debe ser la misma que se vinculó al acto.
            var runtime = window.FarmaciaPatientFlowRuntime;
            var patient = null;
            try {
                patient = runtime && typeof runtime.getCurrentPatient === 'function' ? runtime.getCurrentPatient() : null;
            } catch (error) {
                patient = null;
            }
            var declared = patient && patient.bridge_raw_identity && typeof patient.bridge_raw_identity === 'object'
                ? patient.bridge_raw_identity
                : null;
            if (!patient || String(patient.cip || '').trim() !== cip || !declared || declared.status !== 'ok' ||
                declared.patientId !== openIdentity.identity.patientId ||
                declared.patientRef !== openIdentity.identity.patientRef ||
                declared.identifierValue !== openIdentity.identity.identifierValue ||
                declared.demoFlag !== openIdentity.identity.demoFlag) {
                failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_MISMATCH', 'La identidad del paciente cambió respecto a la vinculada al abrir el acto.');
            }
            var imports = window.FarmaciaDataImports;
            var book = imports && imports.getBridgeReadModel();
            var owner = book && book.patients[declared.patientId];
            if (!owner || !imports.esCargaVigente(openIdentity.bookLoad) ||
                !book.patient_refs || book.patient_refs[declared.patientId] !== declared.patientRef ||
                !owner.identifiers.some(function (item) { return item.identifier_value === cip &&
                    (!declared.identifierSystem || item.identifier_system === declared.identifierSystem); })) {
                failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_MISMATCH', 'El libro o la referencia del paciente ha cambiado. Vuelve a Inicio y abre la ficha desde el libro vigente.');
            }
            var fechaEl = byId('fhSegFecha');
            var visitDate = fechaEl && fechaEl.value ? String(fechaEl.value).trim() : '';
            if (currentFollowupVisit.act_date_recorded !== true || !visitDate) {
                failFollowupBridgeRaw('BRIDGE_RAW_ACT_DATE_MISSING', 'anota la fecha del acto.');
            }
            var workbookContext = window.FarmaciaBridgeRawEaV21WorkbookContext;
            if (!workbookContext || typeof workbookContext.buildActContext !== 'function') {
                failFollowupBridgeRaw('BRIDGE_RAW_PROVIDER_UNAVAILABLE', 'No está disponible la fuente de identidad declarada del acto.');
            }
            // Las líneas de la visita no están declaradas en el libro: se
            // añaden después, ya con la identidad del acto emitida.
            var sessionLineIds = sessionLines.map(function (line) { return line.linea_id; });
            var declaredSelection = (currentFollowupVisit.selected_line_ids || []).filter(function (lineId) {
                return sessionLineIds.indexOf(lineId) < 0;
            });
            var actContext = applyFollowupDeclaredDisplayLabels(workbookContext.buildActContext(openIdentity.identity, {
                actId: openIdentity.actId,
                eventId: openIdentity.eventId,
                sourceEventId: openIdentity.sourceEventId,
                visitId: openIdentity.visitId,
                visitDate: visitDate,
                recordedAt: currentFollowupVisit.bridge_raw_recorded_at || new Date().toISOString()
            }, declaredSelection));
            verifyLineDestination(openIdentity, book, actContext);
            return appendFollowupBridgeRawSessionLines(actContext, sessionLines);
        }
        if (currentFollowupVisit && currentFollowupVisit.bridge_raw_identity_block) {
            var block = currentFollowupVisit.bridge_raw_identity_block;
            if (block === 'PATIENT_REF_UNDECLARED') {
                failFollowupBridgeRaw('BRIDGE_RAW_PATIENT_REF_UNDECLARED', 'el libro no declara el patientRef de este paciente.');
            }
            failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_UNAVAILABLE', 'el libro no declara una identidad utilizable para este paciente (' + block + ').');
        }
        var provider = window.FarmaciaBridgeRawEaV21DemoContext;
        if (!provider || provider.PROVIDER_VERSION !== '1.0.0-draft.1' || typeof provider.getContext !== 'function') {
            failFollowupBridgeRaw('BRIDGE_RAW_PROVIDER_UNAVAILABLE', 'No está disponible la fuente de identidad declarada del acto.');
        }
        var context = provider.getContext('followupAct', cip);
        if (!context) {
            failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_UNAVAILABLE', 'No existe identidad declarada para este paciente.');
        }
        if (!currentFollowupVisit) {
            failFollowupBridgeRaw('BRIDGE_RAW_VISIT_UNAVAILABLE', 'No hay una visita de seguimiento abierta.');
        }
        if (String(currentFollowupVisit.cip || '').trim() !== cip) {
            failFollowupBridgeRaw('BRIDGE_RAW_CIP_MISMATCH', 'El paciente visible no coincide con el acto abierto.');
        }
        var bound = currentFollowupVisit.bridge_raw_act_identity;
        if (!bound) {
            failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_UNAVAILABLE', 'El acto abierto no está vinculado a una identidad declarada.');
        }
        if (bound.identifierValue !== context.identifierValue ||
            bound.actId !== context.actId ||
            bound.patientRef !== context.patientRef) {
            failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_MISMATCH', 'La identidad del acto cambió respecto a la vinculada al abrirlo.');
        }
        if (String(currentFollowupVisit.visit_id || '') !== String(context.visitId || '') ||
            bound.visitId !== context.visitId) {
            failFollowupBridgeRaw('BRIDGE_RAW_VISIT_MISMATCH', 'La visita declarada no coincide con la visita abierta.');
        }
        // El proveedor demo declara su propio contexto: se copia antes de
        // añadir las líneas de esta visita.
        var visitContext = Object.assign({}, context);
        visitContext.activeLines = Array.isArray(context.activeLines) ? context.activeLines.slice() : context.activeLines;
        return appendFollowupBridgeRawSessionLines(visitContext, sessionLines);
    }

    function bridgeRawErrorMessage(error) {
        if (error && error.message) return String(error.message);
        return 'no se pudo preparar la copia.';
    }

    function bridgeRawSuspectSourceBlockReason(event) {
        if (!event || event.status !== 'incorporated') return '';
        var refs = Array.isArray(event.suspect_ids) ? event.suspect_ids : [];
        if (!refs.length) return '';
        var candidates = getEaNamedDrugCandidates();
        var ids = candidates.map(function (candidate) { return candidate.id; });
        for (var index = 0; index < refs.length; index += 1) {
            var ref = refs[index];
            if (ids.indexOf(ref) < 0 || eaSuspectMarkIsPending(event.episode_id, ref)) {
                return 'el sospechoso ' + ref + ' no tiene una fuente verificable en este episodio.';
            }
        }
        return '';
    }

    /* Tramo E2: contenido de la visita y de cada línea revisada, derivado del
       modelo de exportación y de las marcas de «tocado» del clínico. Lo no
       tocado viaja como «no registrado» o vacío; nunca se infiere dosis,
       pauta, causalidad ni un valor por defecto del control. */
    function followupRecordedControlFlag(record, id) {
        return !!(record && record[id]);
    }

    function followupTriStateFromRecord(recorded, id, yesValue) {
        if (!followupRecordedControlFlag(recorded, id)) return 'not_recorded';
        return fv(id) === yesValue ? 'yes' : 'no';
    }

    function followupPromsFromVisit(recorded) {
        var proms = [];
        var area = areaPromsSegExport();
        if (area === 'sin_definir') return proms;
        if (area === 'reumatologia') {
            var P = window.FarmaciaPromsServicio;
            var mdhaqAnswers = P && typeof P.leerMdhaq === 'function' ? P.leerMdhaq('fhSeg') : [];
            var rapid = rapid3FromCurrentSeg();
            if (!rapid.completo && mdhaqAnswers.length) {
                proms.push({ instrument: 'RAPID3', value: null, complete: false,
                    answeredCount: mdhaqAnswers.length, answers: mdhaqAnswers });
            } else if (rapid.completo) {
                proms.push({
                    instrument: 'RAPID3', value: rapid.total, complete: true,
                    answeredCount: 10, answers: mdhaqAnswers
                });
            }
            if (followupRecordedControlFlag(recorded, 'fhSegEvaDolorRange')) {
                proms.push({ instrument: 'EVA_DOLOR', value: Number(fv('fhSegEvaDolorRange')), complete: true, answeredCount: 1, answers: null });
            }
            if (followupRecordedControlFlag(recorded, 'fhSegEvaGlobalRange')) {
                proms.push({ instrument: 'EVA_GLOBAL', value: Number(fv('fhSegEvaGlobalRange')), complete: true, answeredCount: 1, answers: null });
            }
            return proms;
        }
        var medida = dlqi.leer();
        if (medida.answeredCount) proms.push(medida);
        if (followupRecordedControlFlag(recorded, 'fhSegEvaDolorRange')) {
            proms.push({ instrument: 'EVA_DOLOR', value: Number(fv('fhSegEvaDolorRange')), complete: true, answeredCount: 1, answers: null });
        }
        if (followupRecordedControlFlag(recorded, 'fhSegEvaPruritoRange')) {
            proms.push({ instrument: 'EVA_PRURITO', value: Number(fv('fhSegEvaPruritoRange')), complete: true, answeredCount: 1, answers: null });
        }
        return proms;
    }

    function followupRecordedReason(value) {
        return String(value || '').trim() || null;
    }

    function buildFollowupBridgeRawLineContent(item, lineRecorded) {
        var lrec = lineRecorded || {};
        var therapeutic = resolveLineTherapeuticOutput(item);
        var newDose = therapeutic.optimized ? cleanExportToken(lineControl(item, 'fhSegNuevaDosis')) : '';
        var newSchedule = therapeutic.optimized && followupRecordedControlFlag(lrec, 'fhSegNuevaPauta')
            ? cleanExportToken(lineControl(item, 'fhSegNuevaPauta')) : '';
        var movement = 'not_recorded';
        if (lineControl(item, 'fhSegTipoRelacionTerapia')) {
            var relation = lineControl(item, 'fhSegTipoRelacionTerapia');
            if (relation === 'sin_cambios') movement = 'no_change_recorded';
            else if (relation === 'suspension') movement = 'suspension';
            else if (relation === 'optimizacion') {
                if (newDose && newSchedule) movement = 'dose_and_schedule_change';
                else if (newDose) movement = 'dose_change';
                else if (newSchedule) movement = 'schedule_change';
                else movement = 'other';
            } else movement = 'other';
        }
        var morisky = item.morisky && Object.keys(item.morisky).length ? Object.assign({}, item.morisky) : null;
        var moriskyComplete = !!morisky && Object.keys(correctAnswers).every(function (name) { return !!morisky[name]; });
        return {
            dispensation_status: item.dispensed ? 'dispensed' : (followupRecordedControlFlag(lrec, 'fhSegDispensado') ? 'not_dispensed' : 'not_recorded'),
            therapeutic_movement_type: movement,
            new_dose_text: newDose || null,
            new_schedule_code: newSchedule || null,
            new_schedule_label: newSchedule ? (therapeutic.pauta_label || null) : null,
            new_schedule_other_text: newSchedule === 'OTRO' ? (cleanExportToken(therapeutic.pauta_otro_texto) || null) : null,
            movement_reason: followupRecordedReason(therapeutic.motivo_optimizacion),
            suspension_status: !lineControl(item, 'fhSegSuspension') ? 'not_recorded' : (therapeutic.suspended ? 'yes' : 'no'),
            suspension_reason: followupRecordedReason(therapeutic.motivo_suspension),
            line_observations: cleanExportToken(lineControl(item, 'fhSegObservacionesLinea')) || null,
            adherence_collection_status: morisky ? 'yes' : 'not_recorded',
            adherence_instrument: morisky ? 'morisky_green' : null,
            adherence_answers_json: morisky,
            adherence_result: moriskyComplete ? moriskyResultFromAnswers(item.morisky) : null
        };
    }

    function buildFollowupBridgeRawVisitContent(model) {
        var recorded = currentFollowupVisit && currentFollowupVisit.recorded_controls || {};
        var lineRecorded = currentFollowupVisit && currentFollowupVisit.line_recorded || {};
        var stratified = followupTriStateFromRecord(recorded, 'fhSegCambiaNivel', 'Sí');
        var newLevel = stratified === 'yes' ? cleanExportToken(fv('fhSegNuevoNivel')) : '';
        var promsStatus = followupTriStateFromRecord(recorded, 'fhSegProms', 'Sí, recoger DLQI + EVA dolor/prurito');
        var related = (model && Array.isArray(model.related_treatments) ? model.related_treatments : []).filter(function (drug) {
            return drug && (cleanExportToken(drug.farmaco) || cleanExportToken(drug.principioActivo));
        }).map(function (drug) { return JSON.parse(JSON.stringify(drug)); });
        var visit = {
            stratification_review_status: stratified,
            new_stratification_level: stratified === 'yes' && newLevel ? newLevel : null,
            followup_proms_collection_status: promsStatus,
            proms_json: promsStatus === 'yes' ? followupPromsFromVisit(recorded) : null,
            related_treatments_json: related.length ? related : null
        };
        // FH168 no dispone de una columna específica de optimización.
        // Mantener intactas las notas libres y la codificación de movimientos.
        var decisions = [];
        var lineContent = {};
        (model && Array.isArray(model.evaluated_lines) ? model.evaluated_lines : []).forEach(function (item) {
            var optimization = lineControl(item, 'fhSegOptimiza');
            if (optimization) decisions.push('Optimización [' + item.line_id + ']: ' + optimization);
            lineContent[item.line_id] = buildFollowupBridgeRawLineContent(item, lineRecorded[item.line_id] || {});
        });
        if (decisions.length) visit.visit_general_observations = decisions.join(' | ');
        return { visit: visit, lineContent: lineContent };
    }

    function buildFollowupBridgeRawProjectionFromCurrentContext() {
        var adapter = window.FarmaciaBridgeRawEaV21FollowupAdapter;
        if (!adapter || adapter.ADAPTER_VERSION !== '1.0.0-draft.1' || typeof adapter.buildFollowupRawProjection !== 'function') {
            failFollowupBridgeRaw('BRIDGE_RAW_ADAPTER_UNAVAILABLE', 'El adaptador Bridge raw C2b no está cargado.');
        }
        var context = getFollowupBridgeRawActContext();
        var demo = window.FarmaciaDataImports?.getBridgeReadModel?.();
        if (demo?.metadata?.continuity_demo && (!window.FarmaciaBridgeV2Reader.openingSheet(context) ||
            !context.pathology_label || demo.patient_refs[context.patientId] !== context.patientRef)) {
            failFollowupBridgeRaw('BRIDGE_RAW_IDENTITY_MISMATCH', 'Confirma paciente del libro, servicio y patología del seguimiento.');
        }
        var model = buildFollowupVisitExportModel();
        if (!model) failFollowupBridgeRaw('BRIDGE_RAW_VISIT_UNAVAILABLE', 'No hay una visita de seguimiento abierta.');
        var content = buildFollowupBridgeRawVisitContent(model);
        // Solo las líneas activas del acto declaran contenido propio.
        var activeLineIds = (context.activeLines || []).map(function (line) { return line.lineId; });
        var lineContent = {};
        Object.keys(content.lineContent).forEach(function (lineId) {
            if (activeLineIds.indexOf(lineId) !== -1) lineContent[lineId] = content.lineContent[lineId];
        });
        var presentEl = byId('fhSeguimientoEaPresente');
        var present = presentEl && presentEl.value ? presentEl.value : 'no_consta';
        var events = cloneEvaluationState(eaEventsCollection(), []);
        for (var index = 0; index < events.length; index += 1) {
            var blockReason = bridgeRawSuspectSourceBlockReason(events[index]);
            if (blockReason) failFollowupBridgeRaw('BRIDGE_RAW_SUSPECT_UNVERIFIED', blockReason);
        }
        // #867 F2: la causalidad solo viaja completa. Una pareja a medias o una
        // valoración final sin evaluación completa bloquea la copia con motivo
        // visible; nunca se emite una evaluación parcial.
        var causality = eaCausalityOutputs(context.actId);
        if (causality.blockReason) {
            syncEaExportGuardNotice(causality.blockReason);
            failFollowupBridgeRaw('BRIDGE_RAW_CAUSALITY_INCOMPLETE', causality.blockReason);
        }
        if (causality.entries.length) {
            var evaluationSequence = 0;
            causality.entries.forEach(function (entry) {
                var target = null;
                for (var eventIndex = 0; eventIndex < events.length; eventIndex += 1) {
                    if (String(events[eventIndex].episode_id) === String(entry.episode_id)) { target = events[eventIndex]; break; }
                }
                if (!target) return;
                evaluationSequence += 1;
                var evaluation = {
                    evaluation_id: context.actId + '-EV-' + ('000' + evaluationSequence).slice(-4),
                    medicationRef: entry.suspectRef,
                    method: entry.method,
                    status: 'completado',
                    answers: entry.answers,
                    category: entry.category
                };
                if (entry.method === EA_CAUSALITY_NARANJO && typeof entry.score === 'number') evaluation.score = entry.score;
                if (entry.final_assessment) evaluation.final_assessment = entry.final_assessment;
                if (!Array.isArray(target.evaluations)) target.evaluations = [];
                target.evaluations.push(evaluation);
            });
        }
        // D4b-2 (#867): la historia de EA del libro viaja entera para que el
        // validador impida reutilizar episodios u observaciones anteriores. Un
        // registro demo sigue sin historia; una historia no utilizable de una
        // visita del libro bloquea la copia con motivo.
        var prior = followupPriorEpisodes();
        if ((prior.status === 'blocked' || prior.status === 'error') && followupWorkbookActId() !== '') {
            failFollowupBridgeRaw('BRIDGE_RAW_HISTORY_UNUSABLE', 'la historia de EA del libro no es utilizable (' + String(prior.reason || prior.status) + ').');
        }
        return adapter.buildFollowupRawProjection({
            context: context,
            present: present,
            adverseEvents: events,
            history: prior.history,
            selections: [],
            visit: content.visit,
            lineContent: lineContent
        });
    }

    function getFollowupBridgeRawCopyBlockReason() {
        try {
            buildFollowupBridgeRawProjectionFromCurrentContext();
            return '';
        } catch (error) {
            return 'No se pudo copiar: ' + bridgeRawErrorMessage(error);
        }
    }

    var followupBridgeRawCopyInFlight = false;

    function updateFollowupBridgeRawExportAvailability() {
        window.FarmaciaAvisoServicio?.(byId('fhSegServicio'));
        var button = byId('fhSegExportBridgeRawBtn');
        var status = byId('fhSegExportBridgeRawStatus');
        if (!button) return;
        try {
            getFollowupBridgeRawActContext();
            button.disabled = followupBridgeRawCopyInFlight;
            if (status && status.textContent.indexOf('Copia no disponible:') === 0) status.textContent = '';
        } catch (error) {
            button.disabled = true;
            if (status) status.textContent = 'Copia no disponible: ' + bridgeRawErrorMessage(error);
        }
    }

    function followupChronologyState() {
        var fechaEl = byId('fhSegFecha');
        var visitDate = fechaEl && fechaEl.value ? String(fechaEl.value).trim().slice(0, 10) : '';
        var first = currentSegPatient && currentSegPatient.firstVisitData;
        var firstDate = first && first.first_visit_date ? String(first.first_visit_date).trim().slice(0, 10) : '';
        var firstLineId = first && first.line_id ? String(first.line_id).trim() : '';
        if (!visitDate) return null;
        var selected = currentFollowupVisit && Array.isArray(currentFollowupVisit.selected_line_ids)
            ? currentFollowupVisit.selected_line_ids : [];
        // El campo de resumen admite la primera visita como referencia visual.
        // Para bloquear, usar solo el inicio explícito de cada línea seleccionada.
        var later = currentBiologicLines.find(function (line) {
            var date = String(line.fecha_inicio || '').trim().slice(0, 10);
            return selected.includes(line.linea_id) && /^\d{4}-\d{2}-\d{2}$/.test(date) && date > visitDate;
        });
        var explicitStart = later ? String(later.fecha_inicio).slice(0, 10) : '';
        if (explicitStart && explicitStart > visitDate) {
            return { block: true, message: 'No se puede copiar: la fecha de inicio del tratamiento (' + explicitStart
                + ') es posterior a la fecha del seguimiento (' + visitDate + '). Corrige la fecha o selecciona la línea adecuada.' };
        }
        if (firstDate && firstLineId && selected.includes(firstLineId) && visitDate < firstDate) {
            return { warning: true, message: 'Atención: el seguimiento (' + visitDate
                + ') es anterior a la primera visita registrada de esta línea (' + firstDate
                + '). La primera visita no prueba el inicio real del tratamiento. ¿Confirmas documentar un antecedente retrospectivo justificado y continuar?' };
        }
        return null;
    }

    function guardFollowupChronology() {
        var state = followupChronologyState();
        if (!state) return true;
        var status = byId('fhSegExportBridgeRawStatus');
        if (state.block) {
            if (status) status.textContent = state.message;
            var fechaEl = byId('fhSegFecha');
            if (fechaEl && typeof fechaEl.focus === 'function') fechaEl.focus();
            return false;
        }
        if (state.warning && window.confirm(state.message) !== true) {
            if (status) status.textContent = 'Copia cancelada: seguimiento anterior a la primera visita registrada de la línea.';
            return false;
        }
        return true;
    }

    async function handleFollowupBridgeRawExport() {
        if (followupBridgeRawCopyInFlight) return;
        var button = byId('fhSegExportBridgeRawBtn');
        var status = byId('fhSegExportBridgeRawStatus');
        if (!guardFollowupChronology()) return;
        var fc = window.FarmaciaContinuidad;
        var book = window.FarmaciaDataImports?.getBridgeReadModel?.();
        var loadId = book && book.metadata ? book.metadata.imported_at : '';
        var cip = currentFollowupVisit ? String(currentFollowupVisit.cip || '').trim() : '';
        var pending = fc && typeof fc.leerPendiente === 'function' ? fc.leerPendiente() : null;
        if (pending && pending.tsv && book && fc.estadoPendienteEnLibro(pending, book) === 'match') {
            fc.limpiarPendiente(); pending = null;
        }
        var compatible = !!(pending && fc && fc.esCompatible(pending, 'followup', cip, loadId));
        if (currentFollowupVisit && currentFollowupVisit.bridge_raw_act_identity &&
            currentFollowupVisit.bridge_raw_act_identity.source === 'workbook' && !currentFollowupVisit.bridge_raw_recorded_at) {
            currentFollowupVisit.bridge_raw_recorded_at = new Date().toISOString();
        }
        function buildCurrent() { return buildFollowupBridgeRawProjectionFromCurrentContext(); }
        function buildWithPending() {
            if (!pending || !pending.identity) return null;
            var savedIdentity = currentFollowupVisit.bridge_raw_act_identity;
            var savedRecorded = currentFollowupVisit.bridge_raw_recorded_at;
            var savedVisit = currentFollowupVisit.visit_id;
            currentFollowupVisit.bridge_raw_act_identity = JSON.parse(JSON.stringify(pending.identity));
            currentFollowupVisit.bridge_raw_recorded_at = pending.recorded_at || savedRecorded;
            if (pending.visit_id) currentFollowupVisit.visit_id = pending.visit_id;
            try { return buildCurrent(); } catch (e) { return null; }
            finally {
                currentFollowupVisit.bridge_raw_act_identity = savedIdentity;
                currentFollowupVisit.bridge_raw_recorded_at = savedRecorded;
                currentFollowupVisit.visit_id = savedVisit;
            }
        }
        var projection = null;
        try {
            projection = buildCurrent();
        } catch (error) {
            if (!pending || !pending.tsv) { if (status) status.textContent = 'No se pudo copiar: ' + bridgeRawErrorMessage(error); return; }
        }
        if (pending && fc && !compatible) {
            if (status) status.textContent = 'Copia anterior sin confirmar. Otro paciente, pantalla o libro.';
            if (!fc.confirmarDescartePendiente('otra pantalla, paciente o libro')) return;
            fc.limpiarPendiente(); pending = null;
            if (!projection) { try { projection = buildCurrent(); } catch (error) { if (status) status.textContent = 'No se pudo copiar: ' + bridgeRawErrorMessage(error); return; } }
        }
        if (pending && compatible) {
            var pendingProjection = buildWithPending();
            var unchanged = pendingProjection && pendingProjection.tsv === pending.tsv;
            if (unchanged) {
                adoptarPendienteSeguimiento(pending);
                if (pendingProjection) projection = pendingProjection;
                followupBridgeRawCopyInFlight = true;
                if (button) button.disabled = true;
                if (status) status.textContent = 'Preparando copia...';
                try {
                    await copyFollowupV2TsvExact(pending.tsv);
                    var retryAct = workbookAct();
                    if (retryAct) {
                        retryAct.copied = pending.binding || followupBinding();
                        var retryClose = byId('fhSegCloseCopied');
                        if (retryClose) { retryClose.hidden = false; retryClose.classList.remove('hidden'); }
                    }
                    if (status) status.textContent = 'Preparado para transferencia manual: ' + ((pendingProjection || projection)?.rows?.length || 1) + ' fila(s) copiadas al portapapeles.';
                    if (status && window.FarmaciaDataImports?.getBridgeReadModel?.()?.metadata.continuity_demo) {
                        status.textContent += ' Pega en ' + window.FarmaciaBridgeV2Reader.openingSheet(((pendingProjection || projection).rows || [])[0]) + ', guarda el libro y vuelve a cargarlo.';
                    }
                } catch (error) {
                    if (status) status.textContent = 'No se pudo copiar: el portapapeles no está disponible o la copia no se confirmó.';
                } finally { followupBridgeRawCopyInFlight = false; updateFollowupBridgeRawExportAvailability(); }
                return;
            }
            var choice = fc.resolverModificacion();
            if (choice === 'recover') {
                followupBridgeRawCopyInFlight = true;
                if (button) button.disabled = true;
                try {
                    await copyFollowupV2TsvExact(pending.tsv);
                    adoptarPendienteSeguimiento(pending);
                    if (status) status.textContent = 'Copia original recuperada: ' + ((pendingProjection || projection)?.rows?.length || 1) + ' fila(s) copiadas al portapapeles. No confirma el guardado.';
                } catch (error) { if (status) status.textContent = 'No se pudo copiar: el portapapeles no está disponible o la copia no se confirmó.'; }
                finally { followupBridgeRawCopyInFlight = false; updateFollowupBridgeRawExportAvailability(); }
                return;
            }
            if (choice !== 'discard') {
                if (status) status.textContent = 'Copia bloqueada. Hay cambios respecto a la copia original; recupera la original o descártala explícitamente.';
                return;
            }
            fc.limpiarPendiente(); pending = null;
            renovarIdentidadSeguimiento();
            if (currentFollowupVisit && currentFollowupVisit.bridge_raw_act_identity &&
                currentFollowupVisit.bridge_raw_act_identity.source === 'workbook') {
                currentFollowupVisit.bridge_raw_recorded_at = new Date().toISOString();
            }
            try { projection = buildCurrent(); } catch (error) { if (status) status.textContent = 'No se pudo copiar: ' + bridgeRawErrorMessage(error); return; }
        }
        if (!projection) {
            if (status) status.textContent = 'No se pudo copiar: no se pudo preparar la copia.';
            return;
        }
        var act = workbookAct();
        var binding = act && followupBinding();
        var demo168 = !!(book && book.metadata && book.metadata.continuity_demo);
        if (demo168 && (!fc || typeof fc.guardarPendiente !== 'function')) {
            if (status) status.textContent = 'No se pudo copiar. Recarga para recuperar el control de transferencias.';
            return;
        }
        var identity = currentFollowupVisit ? currentFollowupVisit.bridge_raw_act_identity : null;
        var sourceId = identity && (identity.sourceEventId || identity.source_event_id) || '';
        var previousPending = null;
        var pendingSaved = false;
        var copied = false;
        followupBridgeRawCopyInFlight = true;
        if (button) button.disabled = true;
        if (status) status.textContent = 'Preparando copia...';
        try {
            if (demo168) {
                previousPending = typeof fc.leerPendiente === 'function' ? fc.leerPendiente() : null;
                try {
                    fc.guardarPendiente({
                        form: 'followup', cip: cip, load: loadId, source: sourceId, tsv: projection.tsv,
                        transient: eaEventsCollection().length > 0,
                        identity: identity ? JSON.parse(JSON.stringify(identity)) : null,
                        visit_id: currentFollowupVisit ? currentFollowupVisit.visit_id : '',
                        recorded_at: currentFollowupVisit ? currentFollowupVisit.bridge_raw_recorded_at : '',
                        visit_date: fv('fhSegFecha'), binding: binding,
                        selected_line_ids: currentFollowupVisit ? currentFollowupVisit.selected_line_ids.slice() : [],
                        destination: followupDestination()
                    });
                    pendingSaved = true;
                } catch (saveError) {
                    if (status) status.textContent = 'No se pudo copiar: ' + bridgeRawErrorMessage(saveError);
                    return;
                }
            }
            await copyFollowupV2TsvExact(projection.tsv);
            copied = true;
            if (act && act === workbookAct()) {
                act.copied = binding;
                var close = byId('fhSegCloseCopied');
                if (close) { close.hidden = false; close.classList.remove('hidden'); }
            }
            if (status) status.textContent = 'Preparado para transferencia manual: ' + projection.rows.length + ' fila(s) copiadas al portapapeles.';
            if (status && window.FarmaciaDataImports?.getBridgeReadModel?.()?.metadata.continuity_demo) {
                status.textContent += ' Pega en ' + window.FarmaciaBridgeV2Reader.openingSheet(projection.rows[0]) + ', guarda el libro y vuelve a cargarlo.';
            }
            if (status && demo168 && eaEventsCollection().length) {
                status.textContent += ' Con eventos adversos, la copia original solo se puede recuperar en esta pantalla. Pega y guarda antes de salir.';
            }
        } catch (error) {
            if (pendingSaved && !copied) {
                try {
                    if (previousPending) {
                        fc.guardarPendiente(previousPending);
                    } else if (typeof fc.limpiarPendiente === 'function') {
                        fc.limpiarPendiente();
                    }
                } catch (revertError) {}
            }
            if (status) status.textContent = 'No se pudo copiar: el portapapeles no está disponible o la copia no se confirmó.';
        } finally {
            followupBridgeRawCopyInFlight = false;
            updateFollowupBridgeRawExportAvailability();
        }
    }

    /* E3 (#867): la copia manual de filas Excel FH del acto (WO8) conserva su
       rutina y sus guardias, pero ya no tiene botón propio en Seguimiento:
       esa pantalla ofrece «Copiar texto JARA» y la copia 166 «Copiar filas
       Excel FH». */
    var followupV2CopyInFlight = false;

    async function copyFollowupV2TsvExact(tsv) {
        if (typeof tsv !== 'string') throw new Error('La proyección v2 no contiene un TSV válido.');
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            try {
                await navigator.clipboard.writeText(tsv);
                return;
            } catch (error) {
                // Continue with the local fallback when Clipboard API access is denied.
            }
        }
        var textarea = document.createElement('textarea');
        textarea.value = tsv;
        textarea.setAttribute('readonly', '');
        textarea.setAttribute('aria-hidden', 'true');
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);
        var copied = false;
        try {
            copied = typeof document.execCommand === 'function' && document.execCommand('copy') === true;
        } catch (error) {
            copied = false;
        } finally {
            document.body.removeChild(textarea);
        }
        if (!copied) throw new Error('No se pudo confirmar la copia local al portapapeles.');
    }

    window.FarmaciaSeguimiento = {
        searchCIP: searchCIP,
        initCipSearch: initCipSearch,
        initSegDrugAutocomplete: initSegDrugAutocomplete,
        setActivePatientCip: function (cip) {
            var normalizedCip = String(cip || '').trim();
            currentSegPatient = normalizedCip ? { cip: normalizedCip } : null;
            if (!currentFollowupVisit || currentFollowupVisit.cip !== normalizedCip) createFollowupVisit(normalizedCip);
        },
        addFollowupOtherDrug: addFollowupOtherDrug,
        getFollowupOtherDrugs: function () { return JSON.parse(JSON.stringify(followupOtherDrugs)); },
        updateFollowupOtherDrug: updateFollowupOtherDrug,
        deleteFollowupOtherDrug: deleteFollowupOtherDrug,
        applyCatalogSelectionToOtherDrug: applyCatalogSelectionToOtherDrug,
        mergeRelatedTreatmentCatalogIdentity: mergeRelatedTreatmentCatalogIdentity,
        mapRelatedTreatmentToContract: mapOtherDrugToContract,
        getCanonicalLinesForPatient: function (patient) { return getPatientBiologicLines(patient).map(function (line) { return Object.assign({}, line); }); },
        getCurrentCanonicalLines: function () { return cloneEvaluationState(currentBiologicLines, []); },
        getSelectedLine: function () { var line = getCurrentSelectedLine(); return line ? Object.assign({}, line) : null; },
        getCurrentVisit: function () {
            captureEditingLineState();
            captureCommonAdverseEvent();
            captureCausalityEditor();
            return currentFollowupVisit ? cloneEvaluationState(currentFollowupVisit, null) : null;
        },
        restoreEvaluationState: restoreEvaluationState,
        selectLineById: selectBiologicLineById,
        toggleLineSelection: toggleBiologicLineSelection,
        setLineDispensed: setLineDispensed,
        captureEditingLineState: captureEditingLineState,
        toggleEaSuspect: toggleEaSuspect,
        setCausalityEditor: setCausalityEditor,
        captureCausalityEditor: captureCausalityEditor,
        captureCommonAdverseEvent: captureCommonAdverseEvent,
        /* T01 (#795): captura EA 0..N del acto en edición (solo memoria). */
        addEaDraft: createEaDraft,
        getEaEvents: function () { return cloneEvaluationState(eaEventsCollection(), []); },
        incorporateEaDraft: incorporateEaDraft,
        discardEaEvent: discardEaEvent,
        setEaEventField: setEaEventField,
        setEaEventExpanded: setEaEventExpanded,
        buildEaActBlockSnapshot: buildEaActBlockSnapshot,
        getEaSingularExportBlockReason: eaSingularExportBlockReason,
        getEaManualExportBlockReason: eaManualOutputsBlockReason,
        getEaManualExcelCellBlockReason: eaManualExcelCellBlockReason,
        setEaEpisodeSuspect: setEaEpisodeSuspect,
        getEaV2CopyBlockReason: eaV2CopyBlockReason,
        refreshEaCandidates: updateSuspectDrugSelector,
        setEaPresent: function (value) { var el = byId('fhSeguimientoEaPresente'); if (!el) return; el.value = value; toggleFollowupEaFlow(); },
        syncLinesForPatient: syncBiologicControls,
        canonicalRelationship: canonicalRelationship,
        canonicalLineStatus: canonicalLineStatus,
        buildFollowupVisitExportModel: buildFollowupVisitExportModel,
        buildFollowupExcelRows: buildFollowupExcelRows,
        buildFollowupCsv: buildFollowupCsv,
        buildSegLines: buildSegLines,
        buildFollowupPromsV2: function () {
            return followupPromsFromVisit(currentFollowupVisit && currentFollowupVisit.recorded_controls || {});
        },
        buildFollowupV2Input: buildFollowupV2Input,
        buildFollowupV2Projection: buildFollowupV2Projection,
        getFollowupV2TechnicalContext: getFollowupV2TechnicalContext,
        buildFollowupV2ProjectionFromCurrentContext: buildFollowupV2ProjectionFromCurrentContext,
        getFollowupBridgeRawActContext: getFollowupBridgeRawActContext,
        getFollowupBridgeRawCopyBlockReason: getFollowupBridgeRawCopyBlockReason,
        buildFollowupBridgeRawProjectionFromCurrentContext: buildFollowupBridgeRawProjectionFromCurrentContext
    };

    document.addEventListener('DOMContentLoaded', async () => {
        const panel = byId('segTrat');
        if (panel?.addEventListener) {
            panel.addEventListener('change', () => queueMicrotask(refreshLineSummary));
            panel.addEventListener('click', event => {
                if (event.target.closest('.mg-chip')) queueMicrotask(refreshLineSummary);
            });
        }
        populatePautaSelectSeg('fhSegNuevaPauta', 'fhSegNuevaPautaOtro');
        populatePautaSelectSeg('fhSegPautaActual', 'fhSegPautaActualOtro');
        initCurrentTreatmentEditListeners();
        /* F4.3: la lectura del paciente pasa por la operación async publicada. */
        await applyContext();
        var v2Cip = byId('fhSegCip');
        if (v2Cip) {
            v2Cip.addEventListener('input', syncSegIdentity);
            v2Cip.addEventListener('change', syncSegIdentity);
        }
        updateFollowupBridgeRawExportAvailability();
        var exportBridgeRaw = byId('fhSegExportBridgeRawBtn');
        if (exportBridgeRaw) exportBridgeRaw.addEventListener('click', handleFollowupBridgeRawExport);
        initCipSearch();
        initSegServicioPatologiaSync();
        byId('fhSegServicio')?.addEventListener('change', updateFollowupBridgeRawExportAvailability);
        var closeCopied = byId('fhSegCloseCopied');
        if (closeCopied) closeCopied.addEventListener('click', closeCopiedFollowup);
        window.addEventListener?.('pageshow', function (event) {
            if (event.persisted) updateFollowupBridgeRawExportAvailability();
        });
        initSegDrugAutocomplete();

        /* F4.3: el CIP visible de demo/navegación se lee del MISMO contexto
           ya resuelto por la operación async publicada; sin re-consulta de
           población en el coordinador. */
        const demoCtx = resolvedPageCtx;
        if (demoCtx.cip === "CIP-DEMO-FH-004") {
            // Demo FH-004: pre-activar PROMs si el paciente tiene datos registrados
            var promsSelect = document.getElementById('fhSegProms');
            if (promsSelect) {
                // El valor pre-activado por la demo no es un dato del clínico.
                suppressRecordedMarks = true;
                try {
                    promsSelect.value = 'Sí, recoger DLQI + EVA dolor/prurito';
                    promsSelect.dispatchEvent(new Event('change'));
                } finally {
                    suppressRecordedMarks = false;
                }
            }
        }

        // Actualizar enlaces de navegación con CIP actual
        const ctxNav = demoCtx;
        if (ctxNav.cip) {
            var navDash = document.getElementById("navToDashboardPaciente");
            if (navDash) F.setPatientLink(navDash, 'farmacia_dashboard_paciente.html', { cip: ctxNav.cip, entrada: 'dashboard' });

            // La barra <nx-shell> se monta al cargar su módulo (async): esperar a que exista.
            customElements.whenDefined('nx-shell').then(function () {
                var sidebarDash = document.querySelector('a.nx-shell__enlace[href*="farmacia_dashboard_paciente.html"]');
                if (sidebarDash) F.setPatientLink(sidebarDash, 'farmacia_dashboard_paciente.html', { cip: ctxNav.cip, entrada: 'dashboard' });
            });
        }

        syncSegDrugAutocompleteVisibility();

        initMoriskyChips();
        var lineaPrincipal = document.getElementById('fhSegLineaPrincipal');
        if (lineaPrincipal) lineaPrincipal.addEventListener('change', function () { setEditingLine(lineaPrincipal.value); });
        var dispensedControl = document.getElementById('fhSegDispensado');
        if (dispensedControl) dispensedControl.addEventListener('change', function () {
            var editingId = currentFollowupVisit && currentFollowupVisit.editing_line_id;
            recordControlMark({ target: dispensedControl });
            setLineDispensed(editingId, dispensedControl.value === 'si');
        });
        var eaSelector = document.getElementById('fhSeguimientoEaPresente');
        if (eaSelector) eaSelector.addEventListener('change', updateEaCausalidad);
        var addEaButton = document.getElementById('fhSegAddEaBtn');
        if (addEaButton) addEaButton.addEventListener('click', function () { createEaDraft(); });
        ['fhSeguimientoEaGravedad', 'fhSeguimientoEaResuelto', 'fhSeguimientoEaCorregido', 'fhSeguimientoEaObservaciones'].forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            el.addEventListener(el.tagName === 'TEXTAREA' ? 'input' : 'change', function () { captureCommonAdverseEvent(); updateFollowupCausalitySummary(); });
        });
        var suspectEditor = byId('fhSeguimientoEaFarmacoSospechoso');
        if (suspectEditor) suspectEditor.addEventListener('change', function () { setCausalityEditor(suspectEditor.value); });
        var causalityEpisode = byId('fhCausalityEpisode');
        if (causalityEpisode) causalityEpisode.addEventListener('change', function () { selectEaCausalityEpisode(causalityEpisode.value); });
        var causalitySuspect = byId('fhCausalitySuspect');
        if (causalitySuspect) causalitySuspect.addEventListener('change', function () { selectEaCausalitySuspect(causalitySuspect.value); });
        document.querySelectorAll('#modNaranjo .causality-chip-group').forEach(function (group) {
            group.addEventListener('click', function (e) {
                var btn = e.target.closest('.causality-chip');
                if (!btn) return;
                recordEaCausalityAnswer(EA_CAUSALITY_NARANJO, group, btn);
            });
        });
        document.querySelectorAll('#modKarchLasagna .causality-chip-group').forEach(function (group) {
            group.addEventListener('click', function (e) {
                var btn = e.target.closest('.causality-chip');
                if (!btn) return;
                recordEaCausalityAnswer(EA_CAUSALITY_KARCH, group, btn);
            });
        });
        renderDLQI();
        setupPromsServicioSeg();
        setupEVASliders();
        setupPromsToggle();
        renderFollowupOtherDrugs();
        var addOtherDrugBtn = document.getElementById('btnSegAddOtherDrug');
        if (addOtherDrugBtn) addOtherDrugBtn.addEventListener('click', addFollowupOtherDrug);
        document.querySelectorAll('.js-causality-nav').forEach(function (link) {
            link.addEventListener('click', handleCausalityNav);
        });

        updateEaCausalidad();
        refreshEaCausalityEditor();
        const cambiaNivel = document.getElementById('fhSegCambiaNivel');
        if (cambiaNivel) {
            const applyNivel = () => toggleField('fhSegNuevoNivel', cambiaNivel.value === 'Sí');
            cambiaNivel.addEventListener('change', applyNivel);
            applyNivel();
        }

        const optimiza = document.getElementById('fhSegOptimiza');
        if (optimiza) {
            const applyOptimiza = () => {
                const show = optimiza.value === 'Sí';
                ['fhSegNuevaDosis', 'fhSegNuevaPauta', 'fhSegNuevaPautaOtro', 'fhSegMotivoOpt'].forEach(id => toggleField(id, show));
                var otro = byId('fhSegNuevaPautaOtro');
                var pauta = byId('fhSegNuevaPauta');
                if (show && otro && pauta && pauta.value !== 'OTRO') otro.classList.add('hidden');
            };
            optimiza.addEventListener('change', applyOptimiza);
            applyOptimiza();
        }

        const suspension = document.getElementById('fhSegSuspension');
        if (suspension) {
            const applySusp = () => toggleField('fhSegMotivoSusp', suspension.value === 'Sí');
            suspension.addEventListener('change', applySusp);
            applySusp();
        }

        const exportTxt = document.getElementById('fhSegExportTxt');
        if (exportTxt) exportTxt.addEventListener('click', () => {
            /* FH-EA-MANUAL-01: el TXT JARA representa la colección EA 0..N
               (un informe por visita); conserva el fallo cerrado visible. */
            if (pendingSegCip() || segLineConflict() || !guardEaManualOutputs()) return;
            if (!guardFollowupChronology()) return;
            F.copyTextToClipboard(buildSegLines().join('\n'), 'Texto JARA copiado al portapapeles.');
        });

        var runtime = window.FarmaciaPatientFlowRuntime;
        var draftScope = document.querySelector('main.nx-marco__contenido');
        if (runtime && draftScope) {
            var followupDraftHooks = {
                save: function (draft) {
                    if (!currentFollowupVisit || !draft || !draft.controls) return;
                    captureEditingLineState();
                    var recorded = currentFollowupVisit.act_date_recorded === true;
                    draft.act_date_recorded = recorded;
                    if (recorded && draft.controls.fhSegFecha && String(draft.controls.fhSegFecha.value || '').trim()) {
                        draft.visit_date = draft.controls.fhSegFecha.value;
                    } else {
                        delete draft.visit_date;
                        delete draft.controls.fhSegFecha;
                    }
                    draft.selected_line_ids = currentFollowupVisit.selected_line_ids.slice();
                    draft.editing_line_id = currentFollowupVisit.editing_line_id || '';
                    draft.dispensed_line_ids = currentFollowupVisit.dispensed_line_ids.slice();
                    draft.line_state = JSON.parse(JSON.stringify(currentFollowupVisit.line_state || {}));
                    draft.line_recorded = JSON.parse(JSON.stringify(currentFollowupVisit.line_recorded || {}));
                    draft.recorded_controls = JSON.parse(JSON.stringify(currentFollowupVisit.recorded_controls || {}));
                },
                beforeRestore: function (draft) {
                    var controls = draft && draft.controls || {};
                    var savedService = controls.fhSegServicio && controls.fhSegServicio.value || '';
                    var savedPathology = controls.fhSegPatologia && controls.fhSegPatologia.value || '';
                    var serviceSelect = byId('fhSegServicio');
                    var pathologySelect = byId('fhSegPatologia');
                    if (savedService && serviceSelect) {
                        serviceSelect.value = savedService;
                        if (typeof window.__segPopulatePatologia === 'function') window.__segPopulatePatologia(savedService);
                        if (pathologySelect && savedPathology) pathologySelect.value = savedPathology;
                    }
                    if (!currentFollowupVisit) return;
                    var available = currentBiologicLines.map(function (line) { return line.linea_id; });
                    if (Array.isArray(draft.selected_line_ids)) {
                        currentFollowupVisit.selected_line_ids = draft.selected_line_ids.filter(function (id) {
                            return available.indexOf(id) >= 0;
                        });
                    }
                    if (draft.editing_line_id && currentFollowupVisit.selected_line_ids.indexOf(draft.editing_line_id) >= 0) {
                        currentFollowupVisit.editing_line_id = draft.editing_line_id;
                    } else if (currentFollowupVisit.selected_line_ids.length === 1) {
                        currentFollowupVisit.editing_line_id = currentFollowupVisit.selected_line_ids[0];
                    } else {
                        currentFollowupVisit.editing_line_id = '';
                    }
                    if (Array.isArray(draft.dispensed_line_ids)) {
                        currentFollowupVisit.dispensed_line_ids = draft.dispensed_line_ids.filter(function (id) {
                            return currentFollowupVisit.selected_line_ids.indexOf(id) >= 0;
                        });
                    }
                    if (draft.line_state && typeof draft.line_state === 'object') {
                        currentFollowupVisit.line_state = JSON.parse(JSON.stringify(draft.line_state));
                    }
                    if (draft.line_recorded && typeof draft.line_recorded === 'object') {
                        currentFollowupVisit.line_recorded = JSON.parse(JSON.stringify(draft.line_recorded));
                    }
                    if (draft.recorded_controls && typeof draft.recorded_controls === 'object') {
                        currentFollowupVisit.recorded_controls = JSON.parse(JSON.stringify(draft.recorded_controls));
                    }
                    syncEditorOptions();
                    renderBiologicLineCards();
                    applySelectedBiologicLine();
                },
                afterRestore: function (draft) {
                    if (!currentFollowupVisit) return;
                    var recorded = draft && draft.act_date_recorded === true && !!(draft.visit_date || (draft.controls && draft.controls.fhSegFecha));
                    currentFollowupVisit.act_date_recorded = recorded;
                    if (recorded && draft.visit_date) {
                        var fecha = byId('fhSegFecha');
                        if (fecha) fecha.value = draft.visit_date;
                    }
                    var editing = currentFollowupVisit.editing_line_id;
                    LINE_CONTROL_IDS.forEach(function (id) {
                        var control = byId(id);
                        if (control) control.disabled = !editing;
                    });
                    if (editing) {
                        var state = currentFollowupVisit.line_state && currentFollowupVisit.line_state[editing] || { controls: {}, morisky: {} };
                        document.querySelectorAll('.mg-chip').forEach(function (chip) {
                            chip.disabled = false;
                            var key = chip.getAttribute('data-mg-name');
                            chip.classList.toggle('mg-chip--active', !!(state.morisky && state.morisky[key] === chip.getAttribute('data-mg-value')));
                        });
                        updateMorisky();
                    } else {
                        clearMoriskyControls(true);
                    }
                    var help = byId('fhSegLineEditorHelp');
                    if (help) help.classList.toggle('hidden', !!editing);
                    restoreDispensedControl();
                    var serviceOther = byId('fhSegServicioOtro');
                    if (serviceOther) serviceOther.classList.toggle('hidden', fv('fhSegServicio') !== 'Otro');
                    var pathologyOther = byId('fhSegPatologiaOtro');
                    if (pathologyOther) pathologyOther.classList.toggle('hidden', fv('fhSegPatologia') !== 'Otra');
                    paintSegCodigosPatologia();
                    updateExportInterlock();
                    updateFollowupBridgeRawExportAvailability();
                }
            };
            runtime.restorePageDraft('seguimiento', draftScope, followupDraftHooks);
            rememberDestination();
            syncFollowupVisualState();
            maybeRecoverFollowupPending();
            paintDuplicateFollowupNotice(fv('fhSegCip'));
            runtime.bindPageDraft('seguimiento', draftScope, followupDraftHooks);
            // Las tarjetas se reconstruyen al cambiar la selección y no tienen id.
            draftScope.addEventListener('change', function (event) {
                if (event.target.name === 'fhSegLineCardSelection') {
                    runtime.savePageDraft('seguimiento', draftScope, followupDraftHooks);
                }
            });
        }
        function reviewLine(event) {
            if (!suppressRecordedMarks && LINE_CONTROL_IDS.includes(event.target.id)) syncSegDecisions();
        }
        document.addEventListener('change', reviewLine);
        document.addEventListener('input', reviewLine);
        syncSegIdentity();
        syncSegDecisions();
    });
})();
