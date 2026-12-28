/* Current-patient runtime shared by the normal Farmacia pages. */
(function (root) {
    'use strict';

    var NAV_MARKER = 'fh_session';
    var PATIENT_PAGES = [
        'farmacia_index.html',
        'farmacia_dashboard_paciente.html',
        'farmacia_dashboard_longitudinal.html',
        'farmacia_validacion.html',
        'farmacia_primera_visita.html',
        'farmacia_seguimiento.html'
    ];
    var VALIDATION_CONTEXT_FIELDS = [
        'prebiologic_required', 'prebiologic_overall_status', 'analysis_date',
        'analysis_recent_status', 'hemogram_verified', 'biochemistry_verified',
        'tb_status', 'hbv_status', 'hcv_status', 'hiv_status', 'vaccination_status',
        'vaccination_observations', 'preventive_medicine_status', 'validation_blockers_json',
        'recurrent_infections_status', 'cardiovascular_risk_status',
        'neurologic_disorder_status', 'neoplasia_history_or_risk_status'
    ];

    /* #714 tramo 1: claves técnicas del paciente que ya NO viajan en la
       dirección de Farmacia. El paciente actual va en sessionStorage. */
    var PATIENT_KEYS = ['cip', 'id', 'patient_id', 'identifier_system', 'generation', NAV_MARKER, 'patologia'];

    function pointer() {
        return root.FarmaciaPatientPointer || null;
    }

    function own(object, key) {
        return Object.prototype.hasOwnProperty.call(object || {}, key);
    }

    function clone(value) {
        return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    }

    function present(value) {
        return value !== null && value !== undefined && (typeof value !== 'string' || value.trim() !== '');
    }

    function scheduleText(code, label, other) {
        return code === 'OTRO' ? firstPresent(other, label) : firstPresent(label, other);
    }

    function firstPresent() {
        for (var index = 0; index < arguments.length; index += 1) {
            if (present(arguments[index])) return arguments[index];
        }
        return '';
    }

    function contextValue(values) {
        if (!Array.isArray(values) || values.length !== 1) return '';
        return firstPresent(values[0].label, values[0].code);
    }

    function uniquePathology(projection) {
        var list = projection.pathologies;
        if (!contextValue(projection.services) || !Array.isArray(list) || !list.length) return '';
        var table = root.FarmaciaCodigosPatologia?.TABLA || [];
        var matches = list.map(function (item) {
            var label = firstPresent(item.label, item.code);
            return table.find(function (row) { return row.etiquetas.includes(label); });
        });
        var row = matches[0];
        if (!row || !row.ses || !matches.every(function (match) { return match === row; })) return contextValue(list);
        return contextValue(list) || firstPresent(list[0].label, list[0].code);
    }

    function rowFromEvent(event) {
        return event && Array.isArray(event.rows) && event.rows[0] ? event.rows[0].canonical_row || {} : {};
    }

    function latestRecord(records) {
        return Array.isArray(records) && records.length ? records[records.length - 1].values || {} : {};
    }

    function jsonText(value) {
        if (!present(value)) return '';
        return typeof value === 'string' ? value : JSON.stringify(value);
    }

    function prebiologicContext(context) {
        var source = context || {};
        var fieldMap = {
            analysis_date: 'fecha',
            analysis_recent_status: 'reciente',
            hemogram_verified: 'hemograma',
            biochemistry_verified: 'bioquimica',
            tb_status: 'mantoux',
            hbv_status: 'serologiasVhb',
            hcv_status: 'serologiasVhc',
            hiv_status: 'serologiasVih',
            vaccination_status: 'vacunacion',
            vaccination_observations: 'observaciones',
            recurrent_infections_status: 'infeccionesRecurrentes',
            cardiovascular_risk_status: 'riesgoCardiovascular',
            neurologic_disorder_status: 'alteracionesNeurologicas',
            neoplasia_history_or_risk_status: 'riesgoNeoplasia',
            prebiologic_overall_status: 'estadoGlobalPrebiologico',
            preventive_medicine_status: 'medicinaPreventiva',
            validation_blockers_json: 'bloqueosPrebiologicos'
        };
        var mapped = {};
        Object.keys(fieldMap).forEach(function (key) {
            if (own(source, key)) mapped[fieldMap[key]] = clone(source[key]);
        });
        return mapped;
    }

    function jsonItems(value) {
        if (Array.isArray(value)) return value;
        if (value && Array.isArray(value.measurements)) return value.measurements;
        return value && typeof value === 'object' ? [value] : [];
    }

    function canonicalJson(value) {
        if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
        if (value && typeof value === 'object') {
            return '{' + Object.keys(value).sort().map(function (key) {
                return JSON.stringify(key) + ':' + canonicalJson(value[key]);
            }).join(',') + '}';
        }
        return JSON.stringify(value);
    }

    // El acto contextualiza la medición. Nunca sustituye a su fecha ni completa una escala.
    function presentacionProm(item, fechaActo) {
        const partes = [];
        if (present(item.date)) partes.push('Medición: ' + item.date);
        if (present(fechaActo)) partes.push('Visita: ' + fechaActo);
        if (item.instrument === 'DLQI' && !item.instrumentVersion) partes.push('Versión no identificada · no comparar');
        const parcial = item.complete === false;
        return {
            fecha_acto: fechaActo || '',
            contexto: partes.join(' · ') || 'Fecha no registrada',
            parcial: parcial,
            texto: parcial ? 'Incompleto, ' + item.answeredCount + ' de 10' +
                (item.instrument === 'RAPID3' && item.answeredCount === 10 ? ' · faltan componentes' : '') : ''
        };
    }

    function structuredProms(records, metadata) {
        var result = [];
        var seen = {};
        (records || []).forEach(function (record) {
            jsonItems(record && record.values && record.values.proms_json).forEach(function (item) {
                if (!metadata && item && item.complete === false) return;
                if (!item || typeof item !== 'object') return;
                var instrument = firstPresent(item.instrument, item.type);
                if (!present(instrument)) return;
                var key = String(record.source_event_id || '') + '\u0000' + canonicalJson(item);
                if (seen[key]) return;
                seen[key] = true;
                var prom = { tipo_prom: instrument };
                // Conservar el identificador original para exportar. Separar las series en consulta.
                if (instrument === 'DLQI' && item.instrumentVersion) {
                    prom.tipo_prom += ' · ' + item.instrumentVersion;
                }
                if (metadata) Object.assign(prom, presentacionProm(item, metadata[record.source_event_id]?.visit_date));
                if (own(item, 'value')) prom.valor = clone(item.value);
                if (present(item.date)) prom.fecha = item.date;
                result.push(prom);
            });
        });
        return result;
    }

    function causalityAssessments(records) {
        var result = [];
        var seen = {};
        (records || []).forEach(function (record) {
            jsonItems(record && record.values && record.values.causality_assessments_json).forEach(function (item) {
                if (!item || typeof item !== 'object') return;
                var assessment = clone(item);
                assessment.source_event_id = record.source_event_id;
                var key = record.source_event_id + '\u0000' + JSON.stringify(item);
                if (seen[key]) return;
                seen[key] = true;
                result.push(assessment);
            });
        });
        return result;
    }

    function adverseEvents(records, assessments, metadata) {
        var byId = {};
        var order = [];
        (records || []).forEach(function (record) {
            var values = record && record.values || {};
            if (values.adverse_event_status !== 'present') return;
            var key = firstPresent(values.adverse_event_id, record.source_event_id);
            if (!own(byId, key)) order.push(key);
            var suspects = Array.isArray(values.adverse_event_suspects_json) ? values.adverse_event_suspects_json : [];
            var suspectRefs = suspects.map(function (suspect) { return suspect && suspect.suspect_ref; }).filter(present);
            var linkedAssessments = (assessments || []).filter(function (assessment) {
                return assessment.source_event_id === record.source_event_id
                    && (!present(assessment.suspect_ref) || suspectRefs.indexOf(assessment.suspect_ref) !== -1);
            });
            var eventMetadata = metadata && metadata[record.source_event_id] || {};
            byId[key] = {
                ea_id: values.adverse_event_id || '',
                tipo: values.adverse_event_description || '',
                gravedad: values.adverse_event_severity || '',
                resultado: values.adverse_event_resolution_status || '',
                accion_tomada: values.adverse_event_action || '',
                fecha: firstPresent(eventMetadata.visit_date, eventMetadata.occurred_at),
                sospechosos: suspectRefs.map(function (reference) { return { linea_id: reference }; }),
                evaluaciones_causalidad: clone(linkedAssessments)
            };
        });
        return order.map(function (key) { return byId[key]; });
    }

    function lineFromSnapshot(entry) {
        var snapshot = entry && entry.snapshot || {};
        // #877: la línea vigente viene calculada en un único punto (selectors).
        // Sin ese estado se lee la foto cruda, como antes.
        var current = entry && entry.current_line !== null && typeof entry.current_line === 'object'
            && !Array.isArray(entry.current_line) ? entry.current_line : null;
        var explicitlyActive = snapshot.active_at_event === true;
        var explicitlyInactive = snapshot.active_at_event === false;
        var suppliedStatus = present(snapshot.line_status_at_event) ? String(snapshot.line_status_at_event) : '';
        var status = explicitlyActive ? 'active' : (explicitlyInactive ? (suppliedStatus || 'historical') : (suppliedStatus === 'active' ? 'unknown' : suppliedStatus || 'unknown'));
        return {
            linea_id: entry.line_id,
            tratamiento_id_principal: entry.treatment_id || '',
            farmaco_nombre: snapshot.line_drug_name || '',
            nombre_linea: snapshot.line_drug_name || snapshot.line_active_ingredient || '',
            nombre_comercial: snapshot.line_drug_name || '',
            principio_activo: snapshot.line_active_ingredient || '',
            presentacion: firstPresent(snapshot.line_presentation),
            dosis: firstPresent(current ? current.dose_text : snapshot.line_dose_text),
            dosis_texto: firstPresent(current ? current.dose_text : snapshot.line_dose_text),
            via: snapshot.line_route || '',
            pauta: current
                ? scheduleText(current.schedule_code, current.schedule_label, current.schedule_other_text)
                : scheduleText(snapshot.line_schedule_code, snapshot.line_schedule_label, snapshot.line_schedule_other_text),
            pauta_codigo: (current ? current.schedule_code : snapshot.line_schedule_code) || '',
            pauta_label: (current ? current.schedule_label : snapshot.line_schedule_label) || '',
            pauta_otro_texto: (current ? current.schedule_other_text : snapshot.line_schedule_other_text) || '',
            tipo_relacion: snapshot.line_role || 'unknown',
            es_principal: snapshot.is_primary_line === true,
            estado_linea: status,
            active_at_event: snapshot.active_at_event,
            selected_drug_id: snapshot.line_selected_drug_id || '',
            source_type: snapshot.line_catalog_source || '',
            codigo_nacional: snapshot.line_national_code || '',
            nregistro: snapshot.line_registration_number || '',
            candidate_explicit: true,
            optimizado: !!(entry.current_line && entry.current_line.optimized === true)
        };
    }

    function validationContext(events) {
        var result = {};
        (events || []).forEach(function (event) {
            if (event.event_type !== 'pharmacy_validation') return;
            var row = rowFromEvent(event);
            VALIDATION_CONTEXT_FIELDS.forEach(function (field) {
                if (own(row, field) && present(row[field])) result[field] = clone(row[field]);
            });
        });
        return result;
    }

    function eventMetadata(events) {
        var result = {};
        (events || []).forEach(function (event) {
            if (!event || !present(event.source_event_id)) return;
            var row = rowFromEvent(event);
            result[event.source_event_id] = {
                visit_date: firstPresent(row.first_visit_date, row.visit_date),
                occurred_at: firstPresent(event.occurred_at, row.occurred_at),
                recorded_at: firstPresent(event.recorded_at, row.recorded_at)
            };
        });
        return result;
    }

    function validatedTreatment(validation) {
        if (!validation || validation.validation_result !== 'validated'
            || validation.validated_treatment_relation === 'no_treatment_validated') return null;
        var treatment = {
            tratamiento_id: validation.validated_treatment_id || '',
            linea_id: validation.validated_line_id || '',
            farmaco_nombre: validation.validated_drug_name || '',
            nombre_comercial: validation.validated_drug_name || '',
            principio_activo: validation.validated_active_ingredient || '',
            presentacion: validation.validated_presentation || '',
            dosis_texto: validation.validated_dose_text || '',
            via: validation.validated_route || '',
            pauta: scheduleText(validation.validated_schedule_code, validation.validated_schedule_label, validation.validated_schedule_other_text),
            pauta_codigo: validation.validated_schedule_code || '',
            pauta_label: validation.validated_schedule_label || '',
            pauta_otro_texto: validation.validated_schedule_other_text || '',
            induccion: validation.validated_induction_status || '',
            selected_drug_id: validation.validated_selected_drug_id || '',
            source_type: validation.validated_catalog_source || '',
            codigo_nacional: validation.validated_national_code || '',
            nregistro: validation.validated_registration_number || '',
            tipo_relacion: validation.validated_treatment_relation || '',
            es_validado_farmacia: true
        };
        return Object.keys(treatment).some(function (key) {
            return key !== 'es_validado_farmacia' && present(treatment[key]);
        }) ? treatment : null;
    }

    // Estado de EA 0..N que Quick View puede pintar. El envelope V2 se guarda tal
    // cual en `explicit_data`; aquí sólo se traduce a `{ status, model? }`, sin
    // inventar episodios: un fallo del lector o un modelo que no se puede
    // construir es `error`, nunca un dato parcial.
    function eaEpisodesStatus(envelope) {
        var screenModel = root.HubTools && root.HubTools.farmaciaEaScreenModel;
        if (!screenModel || typeof screenModel.fromEnvelope !== 'function') return { status: 'unavailable' };
        return screenModel.fromEnvelope(envelope);
    }

    function mapPatient(identifier, projection, explicit) {
        var request = explicit.latest_request || {};
        var validation = explicit.latest_validation || {};
        var visits = explicit.visits_and_lines || {};
        var firstVisitRow = rowFromEvent(visits.latest_first_visit);
        var followupRow = rowFromEvent(visits.latest_followup);
        var lines = (visits.lines || []).filter(function (line) { return present(line.line_id); }).map(lineFromSnapshot);
        var activeLines = lines.filter(function (line) { return line.active_at_event === true; });
        var currentLine = activeLines.length === 1 ? activeLines[0] : null;
        var treatment = validatedTreatment(validation);
        var validations = Array.isArray(explicit.validations) ? explicit.validations : [];
        var adherence = latestRecord(explicit.adherence);
        var adverse = latestRecord(explicit.safety && explicit.safety.adverse_events);
        var proms = structuredProms(explicit.proms);
        var causality = causalityAssessments(explicit.safety && explicit.safety.causality_assessments);
        var status = visits.latest_followup ? 'followup'
            : (validation.validation_result === 'validated' ? 'validated'
                : (validation.validation_result === 'denied' ? 'denied'
                    : (validation.validation_result === 'pending' ? 'pending' : 'not_recorded')));
        var firstVisitDate = firstVisitRow.first_visit_date || '';
        var followupDate = followupRow.visit_date || '';
        var requestedSchedule = scheduleText(request.requested_schedule_code, request.requested_schedule_label, request.requested_schedule_other_text);
        // Identidad declarada por el libro: se lee, no se deduce. Sin módulo →
        // `unavailable`; una lectura que falla → `error`, nunca un dato parcial.
        var workbookContext = root.FarmaciaBridgeRawEaV21WorkbookContext;
        var bridgeRawIdentity = { status: 'unavailable' };
        if (workbookContext && typeof workbookContext.declaredPatientIdentity === 'function') {
            try {
                bridgeRawIdentity = workbookContext.declaredPatientIdentity({
                    patientId: projection.patient_id,
                    identifierValue: identifier.identifier_value,
                    events: explicit.events || [],
                    eaEnvelope: explicit.ea_episodes,
                    declaredPatientRef: projection.declared_patient_ref,
                    lines: (explicit.visits_and_lines || {}).lines || []
                });
            } catch (problem) {
                bridgeRawIdentity = { status: 'error' };
            }
        }

        // #1119: el nombre guardado en el libro vuelve al paciente; manda el
        // último `patient_name` no vacío de los eventos, en su orden.
        var declaredName = '';
        var ages = new Set(), sexes = new Set();
        function uniqueValue(values) { return values.size === 1 ? values.values().next().value : ''; }
        (explicit.events || []).forEach(function (event) {
            var eventRows = event && Array.isArray(event.rows) ? event.rows : [];
            eventRows.forEach(function (row) {
                var data = row && row.canonical_row;
                if (data && data.patient_id === projection.patient_id && Array.isArray(data.clinical_observations_json)) {
                    data.clinical_observations_json.forEach(function (item) {
                        if (item?.source !== 'fh_context' || item.value == null) return;
                        var text = String(item.value).trim();
                        if (item.code === 'fecha_nacimiento_o_edad' && /^\d{1,3}$/.test(text)) ages.add(text);
                        if (item.code === 'sexo' && typeof item.value === 'string' && text) sexes.add(text);
                    });
                }
                var value = data ? data.patient_name : null;
                if (typeof value !== 'string') return;
                var name = value.trim();
                if (name) declaredName = name;
            });
        });

        return {
            __farmaciaRawPatient: true,
            patient_id: projection.patient_id,
            nombre: declaredName,
            nombreReal: declaredName,
            cip: identifier.identifier_value,
            edad: uniqueValue(ages),
            sexo: uniqueValue(sexes),
            servicio: contextValue(projection.services),
            // En libros antiguos el valor de contexto puede ser solo un código técnico.
            servicioSoloCodigo: projection.services?.length === 1 && !firstPresent(projection.services[0].label)
                ? firstPresent(projection.services[0].code) : '',
            servicioSlug: contextValue(projection.services),
            patologia: uniquePathology(projection),
            importSource: 'Excel Farmacia raw',
            estado: status,
            estadoLabel: status === 'followup' ? 'En seguimiento'
                : (status === 'validated' ? 'Validado'
                    : (status === 'denied' ? 'Denegado'
                        : (status === 'pending' ? 'Pendiente' : 'No registrado'))),
            fechaSolicitud: request.request_date || '',
            fecha_solicitud: request.request_date || '',
            ultimaSolicitud: request.request_date || '',
            solicitud: clone(request),
            validacion: clone(validation),
            validaciones: clone(validations),
            farmaco_solicitado: request.requested_drug_name || '',
            principio_activo_solicitado: request.requested_active_ingredient || '',
            dosis_solicitada: request.requested_dose_text || '',
            via_solicitada: request.requested_route || '',
            pauta_solicitada: requestedSchedule,
            induccion_solicitada: request.requested_induction_status || '',
            peso_solicitado: request.requested_weight_text || '',
            justificacion_solicitada: request.requested_justification || '',
            observaciones_solicitud: request.request_source_observations || '',
            tratamientoValidado: treatment,
            firstVisitData: clone(firstVisitRow),
            primeraLineaRegistrada: firstVisitRow.line_id ? lineFromSnapshot({
                line_id: firstVisitRow.line_id, treatment_id: firstVisitRow.treatment_id, snapshot: firstVisitRow
            }) : null,
            followupData: clone(followupRow),
            biologicos: lines,
            lineasActivas: activeLines,
            lineaActiva: currentLine,
            farmaco: currentLine ? currentLine.farmaco_nombre : '',
            principioActivo: currentLine ? currentLine.principio_activo : '',
            dosis: currentLine ? currentLine.dosis_texto : '',
            via: currentLine ? currentLine.via : '',
            pauta: currentLine ? currentLine.pauta : '',
            primeraVisita: firstVisitDate,
            ultimaVisita: followupDate || firstVisitDate,
            seguimiento: visits.latest_followup ? 'Seguimiento registrado' : '',
            adherencia: own(adherence, 'adherence_result') ? clone(adherence.adherence_result) : '',
            efectosAdversos: adverse.adverse_event_status === 'present'
                ? firstPresent(adverse.adverse_event_description, 'Presente')
                : (adverse.adverse_event_status === 'absent' ? 'Ausencia registrada' : 'No registrado'),
            adverse_event_status: adverse.adverse_event_status || '',
            proms: proms,
            proms_consulta: structuredProms(explicit.proms, explicit.event_metadata || {}),
            analiticaEstruct: prebiologicContext(explicit.validation_context),
            analitica: '',
            visitas_fh: [visits.latest_first_visit, visits.latest_followup].filter(Boolean).map(function (event) {
                var row = rowFromEvent(event);
                return { fecha: row.first_visit_date || row.visit_date || '', tipo: event.event_type, line_id: row.line_id || '' };
            }),
            eventos_adversos: adverseEvents(explicit.safety && explicit.safety.adverse_events, causality, explicit.event_metadata),
            structured_proms: clone(explicit.proms),
            adherence_records: clone(explicit.adherence),
            adverse_event_records: clone(explicit.safety && explicit.safety.adverse_events || []),
            causality_records: causality,
            ea_episodes: eaEpisodesStatus(explicit.ea_episodes),
            bridge_raw_identity: bridgeRawIdentity
        };
    }

    function generation(randomSource) {
        var cryptoObject = randomSource || root.crypto;
        if (cryptoObject && typeof cryptoObject.randomUUID === 'function') return cryptoObject.randomUUID();
        if (cryptoObject && typeof cryptoObject.getRandomValues === 'function') {
            var values = new Uint32Array(4);
            cryptoObject.getRandomValues(values);
            return Array.prototype.map.call(values, function (value) { return value.toString(16); }).join('-');
        }
        throw new Error('PATIENT_FLOW_GENERATION_UNAVAILABLE');
    }

    function create(options) {
        var settings = options || {};
        var sessionModule = settings.sessionModule || root.FarmaciaCurrentPatientSession;
        if (!sessionModule || typeof sessionModule.create !== 'function') throw new Error('PATIENT_FLOW_SESSION_UNAVAILABLE');
        var storage = settings.sessionStorage || root.sessionStorage;
        var session = sessionModule.create({ sessionStorage: storage });
        var dataPort = settings.dataPort || null;
        var activeEnvelope = null;
        var bootstrapped = false;
        var resolutionStatus = 'unresolved';
        var locationObject = settings.location || root.location;
        var historyObject = settings.history || root.history;
        var confirmResume = settings.confirm || function (message) { return root.confirm(message); };

        function paramsFromLocation() {
            return new URLSearchParams(locationObject && locationObject.search || '');
        }

        function replaceParams(params) {
            if (!historyObject || typeof historyObject.replaceState !== 'function' || !locationObject) return;
            var query = params.toString();
            historyObject.replaceState(null, '', (locationObject.pathname || '') + (query ? '?' + query : '') + (locationObject.hash || ''));
        }

        /* #714 tramo 1: solo se retiran las claves del paciente (y nada
           más). servicio, entrada, destino, solicitud_id y ledger_event_id
           se quedan en la dirección. */
        function removeTechnicalContext() {
            var params = paramsFromLocation();
            PATIENT_KEYS.forEach(function (key) { params.delete(key); });
            replaceParams(params);
        }

        function handoffFromParams(params) {
            var system = params.get('identifier_system') || '';
            var value = params.get('cip') || '';
            return {
                identifier: { identifier_system: system, identifier_value: value },
                patient_id: params.get('patient_id') || '',
                generation: params.get('generation') || ''
            };
        }

        /* #714 tramo 1: tipo de navegación real. Solo una recarga (o un
           tipo desconocido) pregunta «continuar o empezar de cero». */
        function navigationType() {
            try {
                if (settings.navigationType && typeof settings.navigationType === 'function') {
                    return settings.navigationType();
                }
                if (typeof performance !== 'undefined' && performance && typeof performance.getEntriesByType === 'function') {
                    var entries = performance.getEntriesByType('navigation');
                    if (entries && entries[0]) return entries[0].type || '';
                }
                return '';
            } catch (problem) {
                return '';
            }
        }

        function bootstrap() {
            if (bootstrapped) return activeEnvelope ? { status: 'active', envelope: clone(activeEnvelope) } : { status: 'empty' };
            bootstrapped = true;
            var params = paramsFromLocation();
            var legacyCip = (params.get('cip') || params.get('id') || '').trim();
            var legacyPatologia = params.get('patologia') || '';
            var pointerModule = pointer();
            var resumeResult = typeof session.resume === 'function' ? session.resume() : null;
            var stored = resumeResult && resumeResult.status === 'pending_resume_decision' ? resumeResult : null;
            var currentPointer = pointerModule ? pointerModule.read() : null;

            /* Dirección antigua con el paciente en la URL: se acepta una vez,
               se fija el puntero y se limpia la dirección sin preguntar nada. */
            if (legacyCip) {
                if (stored && String(stored.identifier.identifier_value || '').trim().toUpperCase() !== legacyCip.toUpperCase()) {
                    session.resolveResume('restart');
                    stored = null;
                }
                if (pointerModule) pointerModule.write({ cip: legacyCip, patologia: legacyPatologia });
                if (stored) {
                    var continued = session.resolveResume('continue');
                    activeEnvelope = continued.envelope;
                    resolutionStatus = 'continued';
                    removeTechnicalContext();
                    return continued;
                }
                activeEnvelope = null;
                resolutionStatus = 'empty';
                removeTechnicalContext();
                return { status: 'empty' };
            }

            /* Puntero y envelope en desacuerdo: el puntero manda (se pulsó un
               enlace a otro paciente) y el envelope anterior se descarta. */
            if (stored && currentPointer && String(currentPointer.cip || '').trim().toUpperCase()
                !== String(stored.identifier.identifier_value || '').trim().toUpperCase()) {
                session.resolveResume('restart');
                stored = null;
            }

            if (!stored && !currentPointer) {
                activeEnvelope = null;
                resolutionStatus = 'empty';
                removeTechnicalContext();
                return { status: 'empty' };
            }

            var navigation = navigationType();
            var continueSession = navigation !== 'reload' && navigation !== '';
            if (!continueSession) {
                continueSession = confirmResume('Hay un paciente actual en esta sesión. Aceptar para continuar o Cancelar para empezar de cero.');
            }

            if (continueSession) {
                if (stored) {
                    var active = session.resolveResume('continue');
                    activeEnvelope = active.envelope;
                    if (!currentPointer && pointerModule) {
                        pointerModule.write({ cip: activeEnvelope.identifier.identifier_value, patologia: '' });
                    }
                    stored = active;
                }
                resolutionStatus = 'continued';
            } else {
                if (stored) session.resolveResume('restart');
                if (pointerModule) pointerModule.clear();
                activeEnvelope = null;
                resolutionStatus = 'restarted';
                stored = null;
            }
            removeTechnicalContext();
            return stored || { status: 'empty' };
        }

        function currentEnvelope() {
            bootstrap();
            if (activeEnvelope) return activeEnvelope;
            var state = session.getState();
            if (state.status === 'active') activeEnvelope = state.envelope;
            return activeEnvelope;
        }

        function currentPatient() {
            var envelope = currentEnvelope();
            return envelope && envelope.patient_projection ? clone(envelope.patient_projection.patient) : null;
        }

        function purgeResidue(identifierValue) {
            if (!storage || !identifierValue) return;
            var sessionKey = sessionModule.STORAGE_KEY;
            for (var index = storage.length - 1; index >= 0; index -= 1) {
                var key = storage.key(index);
                // El libro compartido (#1139) lleva todos los CIP y no es residuo de un paciente: se queda.
                if (!key || key === sessionKey || key === 'HubClinico_LibroFarmacia' || key === 'fh-continuidad-demo-pendiente') continue;
                var value = storage.getItem(key);
                if ((value && value.indexOf(identifierValue) !== -1)
                    || key === 'farmaciaDemo.farmaciaImport' || key === 'farmaciaDemo.enfermeriaImport') {
                    storage.removeItem(key);
                }
            }
        }

        // Lectura de episodios de EA a través del contrato de lectura V2. Sin
        // contrato o sin capa de lectura → `unavailable`; cualquier excepción →
        // `error`. La ausencia de filas la declara el envelope, no este runtime.
        function adverseEventEpisodesFor(patientId) {
            var contractModule = root.FarmaciaPatientReadContractV2;
            if (!contractModule || typeof contractModule.create !== 'function') return { outcome: 'unavailable' };
            try {
                var contract = contractModule.create({ source: dataPort });
                if (!contract || typeof contract.readAdverseEventEpisodes !== 'function') return { outcome: 'unavailable' };
                return contract.readAdverseEventEpisodes(patientId);
            } catch (problem) {
                return { outcome: 'error' };
            }
        }

        function explicitFor(patientId) {
            var visits = dataPort.getVisitsAndLines(patientId) || {};
            var latest = dataPort.getLatestRequestValidation(patientId) || {};
            var events = dataPort.getPatientEvents(patientId) || [];
            return {
                latest_request: latest.latest_request || null,
                latest_validation: latest.latest_validation || null,
                validations: latest.validations || [],
                visits_and_lines: visits,
                proms: dataPort.getProms(patientId) || [],
                adherence: dataPort.getAdherence(patientId) || [],
                safety: dataPort.getAdverseEventsAndCausality(patientId) || { adverse_events: [], causality_assessments: [] },
                validation_context: validationContext(events),
                event_metadata: eventMetadata(events),
                ea_episodes: adverseEventEpisodesFor(patientId),
                events: events
            };
        }

        // Single commit core shared by the legacy population path and the explicit-identifier
        // capability (#428 WU-B): both must produce the same envelope and the same write
        // effects, so the session envelope keeps exactly one construction site.
        function applySelection(patientId, identifier, discardPendingChanges) {
            var previous = currentEnvelope();
            var previousCip = previous && previous.identifier.identifier_value || '';
            clearManualDrafts();
            if (previous) {
                purgeResidue(previous.identifier.identifier_value);
                session.clear();
                activeEnvelope = null;
            }
            var projection = dataPort.getPatientProjection(patientId);
            var explicit = explicitFor(patientId);
            var patient = mapPatient(identifier, projection, explicit);
            var input = {
                identifier: clone(identifier),
                patient_id: patientId,
                generation: generation(settings.crypto),
                patient_projection: { patient_id: patientId, patient: patient },
                explicit_data: explicit,
                provenance: typeof dataPort.getInternalProvenance === 'function' ? dataPort.getInternalProvenance(patientId) : [],
                drafts: {},
                dirty: false
            };
            var result = session.replacePatient(input, discardPendingChanges);
            activeEnvelope = result.envelope;
            bootstrapped = true;
            resolutionStatus = 'selected';
            /* #714 tramo 1: el paciente seleccionado va al puntero de
               sessionStorage, nunca a la dirección. */
            var pointerModule = pointer();
            if (pointerModule) {
                var previousPointer = pointerModule.read();
                var samePointerCip = previousPointer && previousPointer.cip
                    && String(previousPointer.cip).trim().toUpperCase()
                        === String(identifier.identifier_value || '').trim().toUpperCase();
                pointerModule.write({
                    cip: identifier.identifier_value,
                    patologia: samePointerCip ? (previousPointer.patologia || '') : ''
                });
            }
            removeTechnicalContext();
            return { patient: clone(patient), envelope: clone(activeEnvelope), previousCip: previousCip };
        }

        function persistSelection(summary, identifier) {
            var applied = applySelection(summary.patient_id, identifier, true);
            return { status: 'selected', patient: applied.patient, envelope: applied.envelope, previousCip: applied.previousCip };
        }

        function selectByCip(cip, options) {
            if (!dataPort || typeof dataPort.listPatients !== 'function') return { status: 'unavailable' };
            var target = String(cip || '').trim().toUpperCase();
            if (!target) return { status: 'empty_query' };
            var current = currentEnvelope();
            if (current && String(current.identifier.identifier_value).trim().toUpperCase() === target) {
                return {
                    status: 'selected',
                    patient: clone(current.patient_projection.patient),
                    envelope: clone(current),
                    previousCip: current.identifier.identifier_value
                };
            }
            var matches = [];
            dataPort.listPatients().forEach(function (summary) {
                (summary.identifiers || []).forEach(function (identifier) {
                    if (String(identifier.identifier_value || '').trim().toUpperCase() === target) {
                        matches.push({ summary: summary, identifier: identifier });
                    }
                });
            });
            if (!matches.length) return { status: 'not_found' };
            if (matches.length !== 1) return { status: 'ambiguous', matches: clone(matches.map(function (match) { return match.identifier; })) };
            if (current && current.dirty && !(options && options.discardPendingChanges === true)) {
                return { status: 'pending_changes', patient_id: current.patient_id, cip: current.identifier.identifier_value };
            }
            return persistSelection(matches[0].summary, matches[0].identifier);
        }

        // Explicit-identifier commit consumed by the patient-read facade (#428 WU-B). It reuses
        // the legacy write effects without reading the population, so coexistence is preserved.
        // Fail-closed choices where the frozen text is silent: a missing data port or session
        // answers {status:'unavailable'} and performs no write; the dirty guard answers the
        // minimal {status:'pending_changes'} before any purge.
        function commitExplicitSelection(identifier, patientId, options) {
            if (!dataPort || !session) return { status: 'unavailable' };
            var discardPendingChanges = !!(options && options.discardPendingChanges === true);
            var previous = currentEnvelope();
            if (previous && previous.dirty && !discardPendingChanges) return { status: 'pending_changes' };
            var applied = applySelection(patientId, identifier, discardPendingChanges);
            return { status: 'active', patient: applied.patient, envelope: applied.envelope, previousCip: applied.previousCip };
        }

        // Facade wiring: the local adapter's adjacent identifier lookup supplies the explicit
        // pair that the F4.1 contract resolves, and the commit capability above owns the write.
        // Fail closed with null when any collaborator is unavailable, never a partial instance.
        function createPatientReadFacade() {
            if (!dataPort || typeof dataPort.findIdentifierCandidatesByValue !== 'function') return null;
            var contractModule = root.FarmaciaPatientReadContractV2;
            var facadeModule = root.FarmaciaPatientReadFacadeV2;
            if (!contractModule || typeof contractModule.create !== 'function') return null;
            if (!facadeModule || typeof facadeModule.create !== 'function') return null;
            var contract;
            try {
                contract = contractModule.create({ source: dataPort });
            } catch (error) {
                return null;
            }
            return facadeModule.create({
                contract: contract,
                identifierCandidates: function (value) { return dataPort.findIdentifierCandidatesByValue(value); },
                commitSelection: commitExplicitSelection
            });
        }

        function draftScope(scope) {
            if (typeof scope === 'string') return root.document && root.document.querySelector(scope);
            return scope;
        }

        function isDraftEligibleControl(control) {
            return !(control.tagName === 'INPUT' && String(control.type || '').toLowerCase() === 'file')
                && !(control.closest && control.closest('.autocomplete-dropdown'))
                && !(control.closest && control.closest('[data-fh-transient]'));
        }

        function draftControls(scope) {
            var container = draftScope(scope);
            if (!container || typeof container.querySelectorAll !== 'function') return [];
            return Array.prototype.filter.call(container.querySelectorAll('input[id], select[id], textarea[id]'), isDraftEligibleControl);
        }

        var MANUAL_DRAFT_PREFIX = 'HubClinico_Prebiologic_fhManualDraft.';
        var manualDraftWarned = {};

        function bookModel() {
            try {
                var imports = root.FarmaciaDataImports;
                return imports && typeof imports.getBridgeReadModel === 'function' ? imports.getBridgeReadModel() : null;
            } catch (error) { return null; }
        }

        function currentBookId() {
            var model = bookModel();
            var load = model && model.metadata && model.metadata.imported_at ? String(model.metadata.imported_at) : '';
            if (!load) return '';
            try {
                var imports = root.FarmaciaDataImports;
                if (imports && typeof imports.esCargaVigente === 'function' && !imports.esCargaVigente(load)) return '';
            } catch (error) { return ''; }
            return load;
        }

        function currentTurnId() {
            if (!storage) return '';
            var name = '';
            try { name = storage.getItem('promueve.fh.profesional.sesion') || ''; } catch (error) { name = ''; }
            return String(name || '').trim();
        }

        function bookContainsCip(cip) {
            var target = String(cip || '').trim().toUpperCase();
            var model = bookModel();
            if (!target || !model || !model.patients || typeof model.patients !== 'object') return false;
            return Object.keys(model.patients).some(function (key) {
                var patient = model.patients[key];
                var ids = patient && Array.isArray(patient.identifiers) ? patient.identifiers : [];
                return ids.some(function (identifier) {
                    return String(identifier && identifier.identifier_value || '').trim().toUpperCase() === target;
                });
            });
        }

        function manualDraftKey(pageKey) { return MANUAL_DRAFT_PREFIX + encodeURIComponent(pageKey); }
        function clearManualDraft(pageKey) { if (!storage) return; try { storage.removeItem(manualDraftKey(pageKey)); } catch (error) {} }
        function clearManualDrafts() { ['validacion', 'primera_visita', 'seguimiento'].forEach(clearManualDraft); }
        function warnManualDraft(pageKey) {
            if (manualDraftWarned[pageKey]) return;
            manualDraftWarned[pageKey] = true;
            try {
                if (typeof root.alert === 'function') root.alert('No se pudo guardar el borrador provisional en esta pestaña. Exporta antes de salir o recargar.');
            } catch (error) {}
        }
        function readManualDraft(pageKey) {
            if (!storage) return null;
            try {
                var raw = storage.getItem(manualDraftKey(pageKey));
                if (!raw) return null;
                var parsed = JSON.parse(raw);
                return parsed && typeof parsed === 'object' ? parsed : null;
            } catch (error) { return null; }
        }
        function manualControls(scope, editableOnly) {
            var controls = {};
            draftControls(scope).forEach(function (control) {
                if (editableOnly && (control.readOnly || control.disabled)) return;
                var type = String(control.type || control.tagName || '').toLowerCase();
                var value = { type: type, value: control.value };
                if (type === 'checkbox' || type === 'radio') value.checked = control.checked === true;
                controls[control.id] = value;
            });
            return controls;
        }
        function manualDraftCip(pageKey, controls) {
            var ids = pageKey === 'primera_visita' ? ['fhPvCip']
                : pageKey === 'validacion' ? ['fhManualCip', 'fhDermaCip', 'fhDigCip'] : [];
            for (var i = 0; i < ids.length; i++) {
                var field = controls && controls[ids[i]];
                if (field && present(field.value)) return String(field.value).trim();
            }
            return '';
        }
        function manualBookAvailable(pageKey) {
            if (pageKey !== 'validacion' && pageKey !== 'primera_visita') return false;
            var model = bookModel();
            return !!(model && model.metadata && model.metadata.continuity_demo === true);
        }
        function saveManualPageDraft(pageKey, scope, hooks) {
            if (!manualBookAvailable(pageKey)) return null;
            var bookId = currentBookId();
            var turnId = currentTurnId();
            if (!bookId || !turnId) return null;
            var controls = manualControls(scope, true);
            var cip = manualDraftCip(pageKey, controls);
            var previous = readManualDraft(pageKey);
            if (previous && (previous.book !== bookId || previous.turn !== turnId)) {
                clearManualDraft(pageKey);
                previous = null;
            }
            if (previous && previous.cip && cip !== previous.cip) {
                clearManualDraft(pageKey);
                return null;
            }
            var draft = {
                version: 1,
                manual: true,
                pageKey: pageKey,
                cip: cip,
                book: bookId,
                turn: turnId,
                controls: controls
            };
            if (hooks && typeof hooks.save === 'function') hooks.save(draft);
            var serialized = JSON.stringify(draft);
            try {
                storage.setItem(manualDraftKey(pageKey), serialized);
                if (storage.getItem(manualDraftKey(pageKey)) !== serialized) throw new Error('DRAFT_WRITE_FAILED');
            } catch (error) {
                warnManualDraft(pageKey);
                return null;
            }
            return clone(draft);
        }
        function getManualPageDraft(pageKey) {
            if (currentEnvelope() || !manualBookAvailable(pageKey)) return null;
            var bookId = currentBookId();
            var turnId = currentTurnId();
            if (!bookId || !turnId) { clearManualDraft(pageKey); return null; }
            var draft = readManualDraft(pageKey);
            if (!draft || draft.pageKey !== pageKey || draft.book !== bookId || draft.turn !== turnId) {
                if (draft) clearManualDraft(pageKey);
                return null;
            }
            if (draft.cip && bookContainsCip(draft.cip)) { clearManualDraft(pageKey); return null; }
            return clone(draft);
        }

        function savePageDraft(pageKey, scope, hooks) {
            var envelope = currentEnvelope();
            if (!envelope) return saveManualPageDraft(pageKey, scope, hooks);
            clearManualDraft(pageKey);
            var controls = manualControls(scope, false);
            var draft = {
                pageKey: pageKey,
                cip: envelope.identifier.identifier_value,
                patient_id: envelope.patient_id,
                generation: envelope.generation,
                book: currentBookId(),
                turn: currentTurnId(),
                controls: controls
            };
            // No sobrescribir el borrador de la sesión durante una búsqueda
            // ni al editar una visita manual de otro paciente.
            var identityFields = pageKey === 'primera_visita' ? ['fhPvCip']
                : pageKey === 'validacion' ? ['fhManualCip', 'fhDermaCip', 'fhDigCip'] : [];
            if (identityFields.some(function (id) {
                if (!controls[id]) return false;
                var value = String(controls[id].value || '').trim().toUpperCase();
                if (pageKey === 'validacion' && !value) return false;
                return value !== String(draft.cip).trim().toUpperCase();
            })) return null;
            if (hooks && typeof hooks.save === 'function') hooks.save(draft);
            activeEnvelope = session.saveDraft(pageKey, draft, true);
            return clone(draft);
        }

        function getPageDraft(pageKey) {
            var envelope = currentEnvelope();
            if (!envelope) return getManualPageDraft(pageKey);
            var draft = session.getDraft(pageKey);
            if (!draft || draft.pageKey !== pageKey
                || draft.cip !== envelope.identifier.identifier_value
                || draft.patient_id !== envelope.patient_id
                || draft.generation !== envelope.generation) return null;
            if (draft.book !== undefined && draft.book !== currentBookId()) return null;
            if (draft.turn !== undefined && draft.turn !== currentTurnId()) return null;
            return clone(draft);
        }

        function applyDraftControls(scope, draft, hooks) {
            draftControls(scope).forEach(function (control) {
                var saved = draft.controls[control.id];
                if (!saved || control.readOnly) return;
                if (hooks && typeof hooks.skipControl === 'function' && hooks.skipControl(control, saved, draft)) return;
                if (saved.type === 'checkbox' || saved.type === 'radio') control.checked = saved.checked === true;
                else control.value = saved.value;
            });
        }

        function restorePageDraft(pageKey, scope, hooks) {
            var envelope = currentEnvelope();
            var draft;
            if (!envelope) {
                draft = getManualPageDraft(pageKey);
                if (!draft) return false;
                var currentControls = manualControls(scope, true);
                var currentCip = manualDraftCip(pageKey, currentControls);
                if (draft.cip && currentCip && draft.cip.toUpperCase() !== currentCip.toUpperCase()) {
                    clearManualDraft(pageKey);
                    return false;
                }
                var recover = true;
                if (typeof root.confirm === 'function') {
                    recover = root.confirm('Hay un borrador provisional de esta ficha guardado en esta pestaña. Acepta para recuperarlo o Cancela para descartarlo.') === true;
                }
                if (!recover) { clearManualDraft(pageKey); return false; }
                if (hooks && typeof hooks.beforeRestore === 'function') hooks.beforeRestore(draft, scope);
                applyDraftControls(scope, draft, hooks);
                if (hooks && typeof hooks.afterRestore === 'function') hooks.afterRestore(draft, scope);
                return true;
            }
            draft = getPageDraft(pageKey);
            if (!draft) return false;
            if (hooks && typeof hooks.beforeRestore === 'function') hooks.beforeRestore(draft, scope);
            applyDraftControls(scope, draft, hooks);
            if (hooks && typeof hooks.afterRestore === 'function') hooks.afterRestore(draft, scope);
            return true;
        }

        function bindPageDraft(pageKey, scope, hooks) {
            var container = draftScope(scope);
            if (!container || typeof container.addEventListener !== 'function') return false;
            var save = function (event) {
                var control = event && event.target;
                if (!control || !control.id || draftControls(container).indexOf(control) === -1) return;
                savePageDraft(pageKey, container, hooks);
            };
            container.addEventListener('input', save);
            container.addEventListener('change', save);
            return true;
        }

        function markCurrentClean() {
            if (!currentEnvelope()) return null;
            activeEnvelope = session.updateCurrent({ dirty: false });
            return clone(activeEnvelope);
        }

        function enrichCurrentPatient(patient) {
            var envelope = currentEnvelope();
            if (!envelope || !patient || String(patient.cip || '').toUpperCase() !== String(envelope.identifier.identifier_value).toUpperCase()) return null;
            var updated = clone(envelope.patient_projection.patient);
            Object.keys(patient).forEach(function (key) {
                if (key === '__farmaciaRawPatient' || key === 'patient_id' || key === 'cip') return;
                if (!present(updated[key]) && present(patient[key])) updated[key] = clone(patient[key]);
            });
            updated.__farmaciaRawPatient = true;
            updated.patient_id = envelope.patient_id;
            updated.cip = envelope.identifier.identifier_value;
            var projection = clone(envelope.patient_projection);
            projection.patient = updated;
            activeEnvelope = session.updateCurrent({ patient_projection: projection });
            return clone(updated);
        }

        /* #714 tramo 1: la URL de contexto ya no transporta datos del
           paciente; solo servicio y entrada (solicitud_id lo re-añade
           farmacia_common.js en su frontera N4). */
        function contextUrl(base, context) {
            var params = new URLSearchParams();
            var values = context || {};
            ['servicio', 'entrada'].forEach(function (key) {
                if (present(values[key])) params.set(key, values[key]);
            });
            var query = params.toString();
            return query ? base + '?' + query : base;
        }

        /* #714 tramo 1: reescribe los enlaces entre pantallas de paciente
           quitando SOLO las claves del paciente y conservando los demás
           parámetros (solicitud_id, destino, servicio, entrada...). */
        function decorateLinks(scope) {
            if (!scope || typeof scope.querySelectorAll !== 'function') return;
            Array.prototype.forEach.call(scope.querySelectorAll('a[href]'), function (link) {
                var rawHref = link.getAttribute('href') || '';
                var page = rawHref.split(/[?#]/)[0].split('/').pop();
                if (PATIENT_PAGES.indexOf(page) === -1) return;
                var parsed;
                try {
                    parsed = new URL(rawHref, locationObject.href);
                } catch (problem) {
                    return;
                }
                var params = new URLSearchParams(parsed.search);
                // Un enlace antiguo a OTRO paciente conserva su CIP en data-fh-cip
                // (el clic lo pasa al puntero) en vez de perderlo.
                var linkCip = (params.get('cip') || params.get('id') || '').trim();
                if (linkCip && !link.hasAttribute('data-fh-cip')) {
                    link.setAttribute('data-fh-cip', linkCip);
                    link.setAttribute('data-fh-patologia', params.get('patologia') || '');
                }
                PATIENT_KEYS.forEach(function (key) { params.delete(key); });
                var query = params.toString();
                link.setAttribute('href', page + (query ? '?' + query : '') + (parsed.hash || ''));
            });
        }

        if (root.document && typeof root.document.addEventListener === 'function') {
            root.document.addEventListener('farmacia:data-imported', function (event) {
                // Al recargar se vuelve a anunciar el mismo libro de la sesión.
                if (event.detail?.kind === 'farmacia' && !event.detail.restored) clearManualDrafts();
            });
        }

        return Object.freeze({
            setDataPort: function (port) { dataPort = port; return dataPort; },
            getDataPort: function () { return dataPort; },
            bootstrap: bootstrap,
            selectByCip: selectByCip,
            commitExplicitSelection: commitExplicitSelection,
            createPatientReadFacade: createPatientReadFacade,
            getCurrentPatient: currentPatient,
            getCurrentEnvelope: function () { return clone(currentEnvelope()); },
            getResolutionStatus: function () { bootstrap(); return resolutionStatus; },
            enrichCurrentPatient: enrichCurrentPatient,
            savePageDraft: savePageDraft,
            getPageDraft: getPageDraft,
            restorePageDraft: restorePageDraft,
            bindPageDraft: bindPageDraft,
            clearManualDraft: clearManualDraft,
            markCurrentClean: markCurrentClean,
            makeContextUrl: contextUrl,
            decorateLinks: decorateLinks,
            clear: function () { clearManualDrafts(); session.clear(); if (pointer()) pointer().clear(); activeEnvelope = null; bootstrapped = true; resolutionStatus = 'restarted'; removeTechnicalContext(true); return { status: 'empty' }; }
        });
    }

    var singleton = null;
    function current() {
        if (!singleton) singleton = create();
        return singleton;
    }

    root.FarmaciaPatientFlowRuntime = Object.freeze({
        NAV_MARKER: NAV_MARKER,
        presentacionProm: presentacionProm,
        validatedTreatment: validatedTreatment,
        create: create,
        setDataPort: function (port) { return current().setDataPort(port); },
        getDataPort: function () { return current().getDataPort(); },
        bootstrap: function () { return current().bootstrap(); },
        selectByCip: function (cip, options) { return current().selectByCip(cip, options); },
        commitExplicitSelection: function (identifier, patientId, options) { return current().commitExplicitSelection(identifier, patientId, options); },
        createPatientReadFacade: function () { return current().createPatientReadFacade(); },
        getCurrentPatient: function () { return current().getCurrentPatient(); },
        getCurrentEnvelope: function () { return current().getCurrentEnvelope(); },
        getResolutionStatus: function () { return current().getResolutionStatus(); },
        enrichCurrentPatient: function (patient) { return current().enrichCurrentPatient(patient); },
        savePageDraft: function (pageKey, scope, hooks) { return current().savePageDraft(pageKey, scope, hooks); },
        getPageDraft: function (pageKey) { return current().getPageDraft(pageKey); },
        restorePageDraft: function (pageKey, scope, hooks) { return current().restorePageDraft(pageKey, scope, hooks); },
        bindPageDraft: function (pageKey, scope, hooks) { return current().bindPageDraft(pageKey, scope, hooks); },
        clearManualDraft: function (pageKey) { return current().clearManualDraft(pageKey); },
        markCurrentClean: function () { return current().markCurrentClean(); },
        makeContextUrl: function (base, context) { return current().makeContextUrl(base, context); },
        decorateLinks: function (scope) { return current().decorateLinks(scope); },
        clear: function () { return current().clear(); }
    });
})(typeof window !== 'undefined' ? window : globalThis);
