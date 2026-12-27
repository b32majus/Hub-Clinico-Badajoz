/* Deterministic patient selectors for the Farmacia Excel Bridge v2 read model. */
(function (root) {
    'use strict';

    var SUPPORTED_READ_MODEL_VERSION = '1.0.0';
    var REQUEST_FIELDS = [
        'request_id', 'request_origin', 'request_date', 'requested_drug_name',
        'requested_active_ingredient', 'requested_presentation', 'requested_dose_text',
        'requested_route', 'requested_schedule_code', 'requested_schedule_label',
        'requested_schedule_other_text', 'requested_induction_status', 'requested_weight_text',
        'requested_justification', 'request_source_observations', 'requested_selected_drug_id',
        'requested_catalog_source', 'requested_national_code', 'requested_registration_number'
    ];
    var VALIDATION_FIELDS = [
        'validation_id', 'validation_type', 'validation_result', 'validation_pending_reason',
        'validation_denial_reason', 'validated_treatment_relation', 'validated_drug_name',
        'validated_active_ingredient', 'validated_presentation', 'validated_dose_text',
        'validated_route', 'validated_schedule_code', 'validated_schedule_label',
        'validated_schedule_other_text', 'validated_induction_status', 'validated_selected_drug_id',
        'validated_catalog_source', 'validated_national_code', 'validated_registration_number',
        'validated_treatment_id', 'validated_line_id', 'line_creation_status'
    ];
    var ADHERENCE_FIELDS = [
        'adherence_collection_status', 'adherence_instrument', 'adherence_result',
        'adherence_answers_json'
    ];
    var ADVERSE_EVENT_FIELDS = [
        'adverse_event_id', 'adverse_event_status', 'adverse_event_description',
        'adverse_event_severity', 'adverse_event_resolution_status', 'adverse_event_action',
        'adverse_event_suspects_json'
    ];
    var CAUSALITY_FIELDS = ['causality_assessments_json'];

    function own(object, key) {
        return Object.prototype.hasOwnProperty.call(object, key);
    }

    function isObject(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    function clone(value) {
        return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    }

    function hasText(value) {
        return value !== null && value !== undefined && String(value).trim() !== '';
    }

    function cloneOrNull(value) {
        return value === undefined ? null : clone(value);
    }

    // #877: la fila 166 no cambia. El estado vigente de la línea se calcula
    // aquí, en un único punto: una optimización (new_*) pasa a ser el
    // tratamiento actual de la visita siguiente; sin optimización se lee la
    // foto de la línea (line_*). Dosis y pauta se resuelven por separado, pero
    // la pauta viaja siempre en bloque (código, etiqueta y texto libre).
    function currentLineState(row) {
        var source = isObject(row) ? row : {};
        var doseFromNew = hasText(source.new_dose_text);
        var scheduleFromNew = hasText(source.new_schedule_code) || hasText(source.new_schedule_other_text);
        return {
            dose_text: cloneOrNull(doseFromNew ? source.new_dose_text : source.line_dose_text),
            schedule_code: cloneOrNull(scheduleFromNew ? source.new_schedule_code : source.line_schedule_code),
            schedule_label: cloneOrNull(scheduleFromNew ? source.new_schedule_label : source.line_schedule_label),
            schedule_other_text: cloneOrNull(scheduleFromNew ? source.new_schedule_other_text : source.line_schedule_other_text),
            optimized: doseFromNew || scheduleFromNew
        };
    }

    function normalizeStoredIdentifierComponent(value, field, context) {
        if (typeof value !== 'string') {
            throw new TypeError('IDENTIFIER_COMPONENT_TYPE: ' + field + ' debe ser string (' + context + ').');
        }
        var normalized = value.trim();
        if (!normalized) {
            throw new TypeError('IDENTIFIER_COMPONENT_EMPTY: componente vacío tras trim: ' + field + ' (' + context + ').');
        }
        return normalized;
    }

    function normalizedIdentifierKey(system, value) {
        return JSON.stringify([system, value]);
    }

    function registerNormalizedOwner(owners, key, patientId) {
        if (own(owners, key) && owners[key] !== patientId) {
            throw new TypeError('NORMALIZED_IDENTIFIER_COLLISION: normalized identifier maps to ' + owners[key] + ' and ' + patientId + '.');
        }
        owners[key] = patientId;
    }

    function compareText(left, right) {
        var a = String(left);
        var b = String(right);
        if (a < b) return -1;
        if (a > b) return 1;
        return 0;
    }

    function compareOptional(left, right) {
        var leftMissing = left === null || left === undefined || left === '';
        var rightMissing = right === null || right === undefined || right === '';
        if (leftMissing && rightMissing) return 0;
        if (leftMissing) return -1;
        if (rightMissing) return 1;
        return compareText(left, right);
    }

    function canonicalRows(event) {
        return event.rows.map(function (row) { return row.canonical_row; });
    }

    function firstCanonicalRow(event) {
        return event && event.rows.length ? event.rows[0].canonical_row : null;
    }

    function eventDate(event, field) {
        var row = firstCanonicalRow(event);
        return row && own(row, field) ? row[field] : null;
    }

    function compareEvents(leftEntry, rightEntry) {
        var result = compareOptional(eventDate(leftEntry.event, 'occurred_at'), eventDate(rightEntry.event, 'occurred_at'));
        if (result) return result;
        result = compareOptional(eventDate(leftEntry.event, 'recorded_at'), eventDate(rightEntry.event, 'recorded_at'));
        if (result) return result;
        result = compareOptional(leftEntry.event.source_event_id, rightEntry.event.source_event_id);
        if (result) return result;
        // The original read-model position is the final stable tie-breaker.
        return leftEntry.position - rightEntry.position;
    }

    function projectFields(row, fields) {
        if (!row) return null;
        var result = {};
        fields.forEach(function (field) {
            result[field] = own(row, field) ? clone(row[field]) : null;
        });
        return result;
    }

    function validateReadModel(readModel) {
        if (!isObject(readModel)) throw new TypeError('Bridge v2 read model no disponible.');
        if (readModel.read_model_version !== SUPPORTED_READ_MODEL_VERSION) throw new TypeError('Versión de read model Bridge v2 no compatible.');
        if (!isObject(readModel.metadata) || readModel.metadata.format !== 'farmacia_bridge_v2_raw') throw new TypeError('Metadata mínima Bridge v2 no compatible.');
        if (!isObject(readModel.patients)) throw new TypeError('patients debe ser un objeto.');
        if (!Array.isArray(readModel.events)) throw new TypeError('events debe ser un array.');
        if (!isObject(readModel.indexes) || !isObject(readModel.indexes.by_patient_id) || !isObject(readModel.indexes.by_identifier)) {
            throw new TypeError('Índices mínimos Bridge v2 no disponibles.');
        }
        Object.keys(readModel.patients).forEach(function (patientId) {
            var patient = readModel.patients[patientId];
            if (!isObject(patient) || patient.patient_id !== patientId || !Array.isArray(patient.identifiers)
                || !own(readModel.indexes.by_patient_id, patientId) || !Array.isArray(readModel.indexes.by_patient_id[patientId])) {
                throw new TypeError('Estructura mínima de paciente Bridge v2 no compatible.');
            }
            patient.identifiers.forEach(function (identifier) {
                if (!isObject(identifier)) {
                    throw new TypeError('Identificador Bridge v2 no compatible.');
                }
            });
        });
        readModel.events.forEach(function (event) {
            if (!isObject(event) || typeof event.patient_id !== 'string' || typeof event.source_event_id !== 'string'
                || !own(readModel.patients, event.patient_id) || !Array.isArray(event.rows) || event.rows.length < 1
                || readModel.indexes.by_patient_id[event.patient_id].indexOf(event.source_event_id) === -1) {
                throw new TypeError('Estructura mínima de evento Bridge v2 no compatible.');
            }
            event.rows.forEach(function (row) {
                if (!isObject(row) || !isObject(row.canonical_row)
                    || row.canonical_row.patient_id !== event.patient_id
                    || row.canonical_row.source_event_id !== event.source_event_id) {
                    throw new TypeError('Fila canónica Bridge v2 no disponible.');
                }
            });
        });
        Object.keys(readModel.indexes.by_identifier).forEach(function (system) {
            var values = readModel.indexes.by_identifier[system];
            if (!isObject(values)) throw new TypeError('Índice de identificador Bridge v2 no compatible.');
            Object.keys(values).forEach(function (value) {
                var mapping = values[value];
                if (!isObject(mapping) || typeof mapping.patient_id !== 'string' || !own(readModel.patients, mapping.patient_id)) {
                    throw new TypeError('Mapeo de identificador Bridge v2 no compatible.');
                }
            });
        });
    }

    function buildNormalizedIdentifierOwners(readModel) {
        var patientOwners = Object.create(null);
        var indexOwners = Object.create(null);
        var patientDeclarations = Object.create(null);
        var indexEntries = [];

        Object.keys(readModel.patients).sort(compareText).forEach(function (patientId) {
            var declarations = Object.create(null);
            patientDeclarations[patientId] = declarations;
            readModel.patients[patientId].identifiers.forEach(function (identifier, identifierIndex) {
                var context = 'patients[' + patientId + '].identifiers[' + identifierIndex + ']';
                var system = normalizeStoredIdentifierComponent(identifier.identifier_system, 'identifier_system', context);
                var value = normalizeStoredIdentifierComponent(identifier.identifier_value, 'identifier_value', context);
                var key = normalizedIdentifierKey(system, value);
                registerNormalizedOwner(patientOwners, key, patientId);
                declarations[key] = true;
            });
        });

        Object.keys(readModel.indexes.by_identifier).sort(compareText).forEach(function (storedSystem) {
            var system = normalizeStoredIdentifierComponent(storedSystem, 'identifier_system', 'indexes.by_identifier');
            var values = readModel.indexes.by_identifier[storedSystem];
            Object.keys(values).sort(compareText).forEach(function (storedValue) {
                var value = normalizeStoredIdentifierComponent(storedValue, 'identifier_value', 'indexes.by_identifier[' + storedSystem + ']');
                var patientId = values[storedValue].patient_id;
                var key = normalizedIdentifierKey(system, value);
                registerNormalizedOwner(indexOwners, key, patientId);
                indexEntries.push({ key: key, patient_id: patientId });
            });
        });

        indexEntries.forEach(function (entry) {
            if (!own(patientDeclarations[entry.patient_id], entry.key)) {
                throw new TypeError('IDENTIFIER_INDEX_PATIENT_MISMATCH: indexed normalized identifier for ' + entry.patient_id + ' is not declared by that patient.');
            }
        });

        Object.keys(patientOwners).sort(compareText).forEach(function (key) {
            if (!own(indexOwners, key)) {
                throw new TypeError('IDENTIFIER_NOT_INDEXED: normalized identifier declared by ' + patientOwners[key] + ' is absent from indexes.by_identifier.');
            }
            if (indexOwners[key] !== patientOwners[key]) {
                throw new TypeError('IDENTIFIER_INDEX_PATIENT_MISMATCH: normalized identifier maps to ' + patientOwners[key] + ' in patients and ' + indexOwners[key] + ' in the index.');
            }
        });

        return patientOwners;
    }

    function buildIdentifierCandidateIndex(readModel) {
        // Fail-closed: index keys empty after trim are impossible here because buildNormalizedIdentifierOwners
        // already rejected them at create() time. One candidate per stored index entry; no dedupe by patient.
        var byNormalizedValue = Object.create(null);
        Object.keys(readModel.indexes.by_identifier).forEach(function (storedSystem) {
            var values = readModel.indexes.by_identifier[storedSystem];
            Object.keys(values).forEach(function (storedValue) {
                var candidate = {
                    identifier_system: storedSystem.trim(),
                    identifier_value: storedValue.trim(),
                    patient_id: values[storedValue].patient_id
                };
                var normalizedValue = candidate.identifier_value.toUpperCase();
                if (!own(byNormalizedValue, normalizedValue)) byNormalizedValue[normalizedValue] = [];
                byNormalizedValue[normalizedValue].push(candidate);
            });
        });
        Object.keys(byNormalizedValue).forEach(function (normalizedValue) {
            byNormalizedValue[normalizedValue].sort(function (left, right) {
                return compareText(left.identifier_system, right.identifier_system)
                    || compareText(left.identifier_value, right.identifier_value)
                    || compareText(left.patient_id, right.patient_id);
            });
        });
        return byNormalizedValue;
    }

    function create(readModel) {
        validateReadModel(readModel);
        var normalizedIdentifierOwners = buildNormalizedIdentifierOwners(readModel);
        var identifierCandidatesByNormalizedValue = buildIdentifierCandidateIndex(readModel);

        var sortedEntries = readModel.events.map(function (event, position) {
            return { event: event, position: position };
        }).sort(compareEvents);

        function eventsFor(patientId) {
            return sortedEntries.filter(function (entry) {
                return entry.event.patient_id === patientId;
            });
        }

        function summaryFor(patientId) {
            if (typeof patientId !== 'string' || !own(readModel.patients, patientId)) return null;
            var patient = readModel.patients[patientId];
            var identifiers = Array.isArray(patient.identifiers) ? clone(patient.identifiers) : [];
            identifiers.sort(function (left, right) {
                return compareText(left.identifier_system, right.identifier_system) || compareText(left.identifier_value, right.identifier_value);
            });
            return {
                patient_id: patientId,
                identifiers: identifiers,
                event_count: eventsFor(patientId).length
            };
        }

        function listPatientSummaries() {
            return Object.keys(readModel.patients).map(summaryFor).sort(function (left, right) {
                var leftIdentifier = left.identifiers[0];
                var rightIdentifier = right.identifiers[0];
                if (leftIdentifier && rightIdentifier) {
                    return compareText(leftIdentifier.identifier_system, rightIdentifier.identifier_system)
                        || compareText(leftIdentifier.identifier_value, rightIdentifier.identifier_value)
                        || compareText(left.patient_id, right.patient_id);
                }
                if (leftIdentifier) return -1;
                if (rightIdentifier) return 1;
                return compareText(left.patient_id, right.patient_id);
            });
        }

        function findIdentifierCandidatesByValue(value) {
            if (typeof value !== 'string') return [];
            var normalizedValue = value.trim().toUpperCase();
            if (!normalizedValue) return [];
            if (!own(identifierCandidatesByNormalizedValue, normalizedValue)) return [];
            return identifierCandidatesByNormalizedValue[normalizedValue].map(function (candidate) {
                return {
                    identifier_system: candidate.identifier_system,
                    identifier_value: candidate.identifier_value,
                    patient_id: candidate.patient_id
                };
            });
        }

        function findByIdentifier(identifierSystem, identifierValue) {
            if (typeof identifierSystem !== 'string' || typeof identifierValue !== 'string') return null;
            var system = identifierSystem.trim();
            var value = identifierValue.trim();
            if (!system || !value) return null;
            var key = normalizedIdentifierKey(system, value);
            if (!own(normalizedIdentifierOwners, key)) return null;
            return summaryFor(normalizedIdentifierOwners[key]);
        }

        function findByPatientId(patientId) {
            if (typeof patientId !== 'string') return null;
            return summaryFor(patientId.trim());
        }

        function getPatientEvents(patientId) {
            return eventsFor(patientId).map(function (entry) { return clone(entry.event); });
        }

        function getLatestEventOfType(patientId, eventType) {
            var matches = eventsFor(patientId).filter(function (entry) {
                return entry.event.event_type === eventType;
            });
            return matches.length ? clone(matches[matches.length - 1].event) : null;
        }

        function getLatestLineSnapshots(patientId) {
            var latest = Object.create(null);
            eventsFor(patientId).forEach(function (entry, eventPosition) {
                entry.event.rows.forEach(function (physicalRow, physicalPosition) {
                    var row = physicalRow.canonical_row;
                    if (typeof row.line_id !== 'string' || row.line_id.trim() === '') return;
                    var rowIndex = Number.isInteger(row.row_index) ? row.row_index : -1;
                    var candidate = {
                        event_position: eventPosition,
                        row_index: rowIndex,
                        physical_position: physicalPosition,
                        value: {
                            source_event_id: entry.event.source_event_id,
                            event_id: entry.event.event_id,
                            event_type: entry.event.event_type,
                            source_sheet: physicalRow.source_sheet,
                            source_table: physicalRow.source_table,
                            physical_row_number: physicalRow.physical_row_number,
                            treatment_id: clone(row.treatment_id),
                            line_id: clone(row.line_id),
                            snapshot: clone(row),
                            current_line: currentLineState(row)
                        }
                    };
                    var previous = latest[row.line_id];
                    if (!previous || candidate.event_position > previous.event_position
                        || (candidate.event_position === previous.event_position && candidate.row_index > previous.row_index)
                        || (candidate.event_position === previous.event_position && candidate.row_index === previous.row_index && candidate.physical_position > previous.physical_position)) {
                        latest[row.line_id] = candidate;
                    }
                });
            });
            return Object.keys(latest).sort(compareText).map(function (lineId) { return latest[lineId].value; });
        }

        function uniqueContexts(patientEvents, codeField, labelField) {
            var seen = Object.create(null);
            var values = [];
            patientEvents.forEach(function (event) {
                canonicalRows(event).forEach(function (row) {
                    var code = own(row, codeField) ? row[codeField] : null;
                    var label = own(row, labelField) ? row[labelField] : null;
                    if (code === null && label === null) return;
                    var key = JSON.stringify([code, label]);
                    if (seen[key]) return;
                    seen[key] = true;
                    values.push({ code: clone(code), label: clone(label) });
                });
            });
            return values.sort(function (left, right) {
                return compareOptional(left.label, right.label) || compareOptional(left.code, right.code);
            });
        }

        function rowRecords(patientEvents, eventTypes, fields) {
            var records = [];
            patientEvents.forEach(function (event) {
                if (eventTypes.indexOf(event.event_type) === -1) return;
                event.rows.forEach(function (physicalRow) {
                    records.push({
                        source_event_id: event.source_event_id,
                        event_id: event.event_id,
                        row_index: physicalRow.canonical_row.row_index,
                        values: projectFields(physicalRow.canonical_row, fields)
                    });
                });
            });
            return records;
        }

        function validationRecords(patientEvents) {
            var contextFields = ['service_code', 'service_label', 'pathology_code', 'pathology_label', 'occurred_at', 'recorded_at'];
            var records = [];
            patientEvents.forEach(function (event) {
                if (event.event_type !== 'pharmacy_validation') return;
                var row = firstCanonicalRow(event);
                if (!row) return;
                var record = projectFields(row, REQUEST_FIELDS.concat(VALIDATION_FIELDS).concat(contextFields));
                record.source_event_id = event.source_event_id;
                record.event_id = event.event_id;
                record.occurred_at = row.occurred_at || event.occurred_at || null;
                record.recorded_at = row.recorded_at || event.recorded_at || null;
                records.push(record);
            });
            return records;
        }

        function getPatientQuickView(patientId) {
            var patient = summaryFor(patientId);
            if (!patient) return null;
            var timeline = getPatientEvents(patientId);
            var sourceEventIds = Object.create(null);
            timeline.forEach(function (event) { sourceEventIds[event.source_event_id] = true; });
            var excluded = (Array.isArray(readModel.excluded_events) ? readModel.excluded_events : []).filter(function (event) {
                var attributed = event.patient_id === patientId || sourceEventIds[event.source_event_id];
                if (attributed) sourceEventIds[event.source_event_id] = true;
                return attributed;
            });
            var warnings = (Array.isArray(readModel.warnings) ? readModel.warnings : []).filter(function (warning) {
                return warning.patient_id === patientId || sourceEventIds[warning.source_event_id];
            });
            var sourceErrors = (Array.isArray(readModel.source_errors) ? readModel.source_errors : []).filter(function (error) {
                return error.patient_id === patientId || sourceEventIds[error.source_event_id];
            });
            var latestValidation = getLatestEventOfType(patientId, 'pharmacy_validation');
            var validationRow = firstCanonicalRow(latestValidation);
            var metadata = readModel.metadata;
            return {
                patient_id: patientId,
                identifiers: patient.identifiers,
                services: uniqueContexts(timeline, 'service_code', 'service_label'),
                pathologies: uniqueContexts(timeline, 'pathology_code', 'pathology_label'),
                valid_event_count: timeline.length,
                excluded_event_count: excluded.length,
                source_error_count: sourceErrors.length,
                warnings: clone(warnings),
                timeline: timeline,
                latest_request: projectFields(validationRow, REQUEST_FIELDS),
                latest_validation: projectFields(validationRow, VALIDATION_FIELDS),
                validations: validationRecords(timeline),
                latest_first_visit: getLatestEventOfType(patientId, 'pharmacy_first_visit'),
                latest_followup: getLatestEventOfType(patientId, 'pharmacy_followup'),
                lines: getLatestLineSnapshots(patientId),
                structured_proms: rowRecords(timeline, ['pharmacy_first_visit', 'pharmacy_followup'], ['proms_json']),
                adherence: rowRecords(timeline, ['pharmacy_followup'], ADHERENCE_FIELDS),
                adverse_events: rowRecords(timeline, ['pharmacy_followup'], ADVERSE_EVENT_FIELDS),
                causality_assessments: rowRecords(timeline, ['pharmacy_followup'], CAUSALITY_FIELDS),
                workbook: {
                    file_name: clone(metadata.file_name),
                    imported_at: clone(metadata.imported_at),
                    row_count: clone(metadata.row_count),
                    event_count: clone(metadata.event_count),
                    patient_count: clone(metadata.patient_count),
                    read_model_version: readModel.read_model_version,
                    storage: 'runtime_memory'
                }
            };
        }

        return Object.freeze({
            listPatientSummaries: listPatientSummaries,
            findIdentifierCandidatesByValue: findIdentifierCandidatesByValue,
            findByIdentifier: findByIdentifier,
            findByPatientId: findByPatientId,
            getPatientEvents: getPatientEvents,
            getLatestEventOfType: getLatestEventOfType,
            getLatestLineSnapshots: getLatestLineSnapshots,
            getPatientQuickView: getPatientQuickView
        });
    }

    root.FarmaciaBridgeV2PatientSelectors = Object.freeze({ create: create });
})(typeof window !== 'undefined' ? window : globalThis);
