'use strict';

(function () {
    const F = window.FarmaciaDemo;
    var P = window.FarmaciaPautasCatalog;
    // Tramo 2b: el buscador es el widget común; aquí solo se guarda su clear y
    // la última propuesta del catálogo (lo propuesto no es dato escrito).
    var pvDrugAutocompleteClear = null;
    var pvTransientProposal = null;
    const consultationByProposal = new WeakMap();
    var activePatientCip = '';
    var evaDolorInteractedV2 = false;
    var evaPruritoInteractedV2 = false;
    var evaGlobalInteractedV2 = false;
    var SWITCH_MESSAGE = 'Vas a cambiar de paciente. Se limpiarán los datos no guardados de esta pantalla. ¿Quieres continuar?';
    var originalValidatedFields = null;
    var activeViewPatient = null;
    var rawValidationFlowActive = false;
    var availableValidations = [];
    var selectedValidationKey = '';
    var selectedValidationRecord = null;
    var validationSelectionMode = '';
    var validationRequestId = '';
    var validationAppliedFields = null;
    var pendingTreatmentReview = null;
    var treatmentBaselineIdentity = '';
    var treatmentBaselineName = '';
    var treatmentBaselineTreatment = null;
    var treatmentBaselineCip = '';
    var proposedTreatmentFields = {};

    function firstNonEmpty() {
        for (var i = 0; i < arguments.length; i++) {
            if (arguments[i] == null) continue;
            var value = String(arguments[i]).trim();
            if (value) return value;
        }
        return '';
    }

    function assignObjects(target) {
        target = target || {};
        for (var i = 1; i < arguments.length; i++) {
            var source = arguments[i] || {};
            Object.keys(source).forEach(function (key) {
                target[key] = source[key];
            });
        }
        return target;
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

    function normalizeProductName(value) {
        var helper = getTreatmentHelper();
        if (helper && typeof helper.normalizeProductName === 'function') return helper.normalizeProductName(value);
        return String(value == null ? '' : value).trim().toLocaleLowerCase('es')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
    }

    function normalizePathologyName(value) {
        var text = normalizeProductName(value);
        if (text === 'ar') return 'artritis reumatoide';
        if (text === 'aps') return 'artritis psoriasica';
        return text.replace(/\s*\((?:ar|aps)\)\s*$/, '');
    }

    function validationKey(record) {
        if (!record) return '';
        return String(record.source_event_id || record.validation_id || '') + '|'
            + String(record.validation_id || '') + '|' + String(record.occurred_at || '');
    }

    function validationResultLabel(result) {
        if (result === 'validated') return 'Validado';
        if (result === 'denied') return 'Denegado';
        if (result === 'pending') return 'Pendiente';
        return result || 'Sin resultado';
    }

    function formatValidationRecord(record) {
        if (!record) return '';
        var parts = [validationResultLabel(record.validation_result)];
        var date = record.occurred_at || record.recorded_at || record.request_date || '';
        if (date) parts.push(String(date).slice(0, 10));
        var service = firstNonEmpty(record.service_label, record.service_code);
        if (service) parts.push(service);
        var pathology = firstNonEmpty(record.pathology_label, record.pathology_code);
        if (pathology) parts.push(pathology);
        if (record.request_id) parts.push('Solicitud ' + record.request_id);
        else if (record.request_date) parts.push('Solicitud ' + String(record.request_date).slice(0, 10));
        if (record.validated_drug_name) parts.push('Tratamiento: ' + record.validated_drug_name);
        return parts.join(' · ');
    }

    function currentValidationService() {
        return F.visibleVisitChoice('fhPvServicio', 'Otro');
    }

    function currentValidationPathology() {
        return F.visibleVisitChoice('fhPvPatologia', 'Otra');
    }

    function validationContext() {
        return { service: currentValidationService(), pathology: currentValidationPathology(), requestId: validationRequestId };
    }

    function validationMatchesContext(record, context) {
        if (!record) return false;
        var service = firstNonEmpty(record.service_label, record.service_code);
        var pathology = firstNonEmpty(record.pathology_label, record.pathology_code);
        if (!service || !pathology || !context.service || !context.pathology) return false;
        if (normalizeProductName(service) !== normalizeProductName(context.service)) return false;
        if (normalizePathologyName(pathology) !== normalizePathologyName(context.pathology)) return false;
        var contextRequest = normalizeProductName(context.requestId);
        var recordRequest = normalizeProductName(record.request_id);
        if (contextRequest && (!recordRequest || contextRequest !== recordRequest)) return false;
        return true;
    }

    function matchingValidationsForCurrentContext(records) {
        var context = validationContext();
        return (records || availableValidations).filter(function (record) {
            return validationMatchesContext(record, context);
        });
    }

    function treatmentFromValidationRecord(record) {
        var runtime = window.FarmaciaPatientFlowRuntime;
        var converted = runtime && typeof runtime.validatedTreatment === 'function'
            ? runtime.validatedTreatment(record) : null;
        if (!converted) return null;
        var treatment = normalizePrimaryTreatment(converted, {
            paciente_cip: firstNonEmpty(fv('fhPvCip'), activeViewPatient && activeViewPatient.cip),
            fuente: 'primera_visita'
        });
        treatment.induccion = converted.induccion || '';
        treatment.pauta_codigo = converted.pauta_codigo || treatment.pauta_codigo;
        treatment.pauta_label = converted.pauta_label || treatment.pauta_label;
        treatment.pauta_otro_texto = converted.pauta_otro_texto || treatment.pauta_otro_texto;
        treatment.tipo_relacion = 'validado';
        treatment.es_principal = true;
        treatment.es_validado_farmacia = true;
        return hasMeaningfulTreatment(treatment) ? treatment : null;
    }

    function emptyTreatment(relation) {
        var cip = firstNonEmpty(fv('fhPvCip'), activeViewPatient && activeViewPatient.cip);
        return normalizePrimaryTreatment({
            paciente_cip: cip,
            tipo_relacion: relation || 'principal',
            es_principal: true,
            es_validado_farmacia: relation === 'validado',
            fuente: 'primera_visita'
        }, { paciente_cip: cip, fuente: 'primera_visita' });
    }

    function visibleTreatmentFields() {
        return ['fhPvCip', 'fhPvFarmaco', 'fhPvDosis', 'fhPvVia', 'fhPvPauta', 'fhPvPautaOtro'].map(fv);
    }

    function validationAppliedFieldsCurrent() {
        if (!validationAppliedFields) return false;
        return visibleTreatmentFields().every(function (value, index) {
            var expected = validationAppliedFields[index];
            if (index === 0 || index === 1) return normalizeProductName(value) === normalizeProductName(expected);
            return value === expected;
        });
    }

    function validationAttributionActive() {
        if (!rawValidationFlowActive || !selectedValidationRecord || pendingTreatmentReview) return false;
        if (selectedValidationRecord.validation_result !== 'validated') return false;
        if (selectedValidationRecord.validated_treatment_relation === 'no_treatment_validated') return false;
        if (!validationMatchesContext(selectedValidationRecord, validationContext())) return false;
        if (normalizeProductName(fv('fhPvFarmaco')) !== normalizeProductName(selectedValidationRecord.validated_drug_name)) return false;
        if (visibleProductIdentity() !== productIdentityKey(selectedValidationRecord.validated_drug_name, selectedValidationRecord)) return false;
        if (!validationAppliedFieldsCurrent()) return false;
        return true;
    }

    function exactVisibleSnapshotForCurrentName() {
        return exactVisibleCatalogSnapshotV2();
    }

    function productIdentityKey(name, metadata) {
        return window.FarmaciaTratamiento.productIdentityKey(name, metadata);
    }

    function visibleProductIdentity() {
        var name = fv('fhPvFarmaco');
        var snapshot = exactVisibleSnapshotForCurrentName();
        if (snapshot) {
            return productIdentityKey(name, {
                selected_drug_id: snapshot.selected_drug_id || snapshot.drug_id,
                codigo_nacional: snapshot.codigo_nacional_snapshot,
                nregistro: snapshot.nregistro_snapshot
            });
        }
        const saved = storedVisitAuthor !== null && activeViewPatient?.primeraLineaRegistrada;
        if (saved && saved.farmaco_nombre === name) return productIdentityKey(name, saved);
        if (selectedValidationRecord && normalizeProductName(selectedValidationRecord.validated_drug_name) === normalizeProductName(name)) {
            return productIdentityKey(name, selectedValidationRecord);
        }
        if (treatmentBaselineTreatment && normalizeProductName(treatmentBaselineTreatment.farmaco_nombre) === normalizeProductName(name)) {
            return productIdentityKey(name, treatmentBaselineTreatment);
        }
        return productIdentityKey(name, null);
    }

    function pautaDetailsFromVisible(treatment) {
        var select = document.getElementById('fhPvPauta');
        var otro = document.getElementById('fhPvPautaOtro');
        var code = select ? select.value : '';
        if (!code) {
            treatment.pauta = '';
            treatment.pauta_codigo = '';
            treatment.pauta_label = '';
            treatment.pauta_otro_texto = '';
            return treatment;
        }
        var label = getPautaLabelForExport();
        var normalized = getTreatmentHelper().resolveDeclaredPauta(P, label, code, code === 'OTRO' ? label : '');
        treatment.pauta = label;
        treatment.pauta_codigo = code;
        if (code === 'OTRO') {
            treatment.pauta_label = '';
            treatment.pauta_otro_texto = otro ? otro.value.trim() : '';
        } else {
            treatment.pauta_label = P && typeof P.getLegacyPautaLabel === 'function'
                ? P.getLegacyPautaLabel(P.getPautaByCodigo ? P.getPautaByCodigo(code) : normalized)
                : (normalized && normalized.pauta_label) || code;
            treatment.pauta_otro_texto = '';
        }
        return treatment;
    }

    function getCurrentPrimaryTreatment(ctx) {
        var sourceCtx = ctx || getCurrentContext() || {};
        var rawFlow = rawValidationFlowActive;
        var sameBaselineCip = !treatmentBaselineCip || normalizeCipForComparison(treatmentBaselineCip) === normalizeCipForComparison(fv('fhPvCip'));
        var identityChanged = !!treatmentBaselineIdentity && sameBaselineCip && visibleProductIdentity() !== treatmentBaselineIdentity;
        var useContextFallback = !rawFlow && !pendingTreatmentReview && !identityChanged;
        var relation;
        var treatment;
        if (rawFlow) {
            relation = validationAttributionActive() ? 'validado' : 'principal';
            treatment = relation === 'validado' && selectedValidationRecord
                ? (treatmentFromValidationRecord(selectedValidationRecord) || emptyTreatment('principal'))
                : emptyTreatment('principal');
        } else if (!useContextFallback) {
            relation = 'principal';
            treatment = emptyTreatment('principal');
        } else {
            relation = resolvePrimaryRelation(sourceCtx);
            treatment = buildPrimaryTreatmentFromContext(sourceCtx);
            if (relation === 'validado' && (!originalValidatedFields
                || !visibleTreatmentFields().every(function (value, i) { return value === originalValidatedFields[i]; }))) {
                relation = 'principal';
                treatment = buildPrimaryTreatmentFromContext({ cip: fv('fhPvCip'), patient: null });
            }
        }
        if (!hasMeaningfulTreatment(treatment)) treatment = emptyTreatment(relation);
        // El contexto precarga el formulario una sola vez. Un vacío editado
        // también es una decisión y no debe recuperarse del catálogo en JARA.
        var visibleFarmaco = fv('fhPvFarmaco');
        var matchesContext = visibleFarmaco && visibleFarmaco === treatment.farmaco_nombre;
        treatment.farmaco_nombre = visibleFarmaco;
        treatment.nombre_comercial = visibleFarmaco;
        treatment.dosis_texto = fv('fhPvDosis');
        treatment.presentacion = treatment.dosis_texto;
        treatment.via = fv('fhPvVia');
        pautaDetailsFromVisible(treatment);
        var snapshotForName = exactVisibleSnapshotForCurrentName();
        var metadataFromValidation = rawFlow && relation === 'validado' && selectedValidationRecord;
        var cip = firstNonEmpty(fv('fhPvCip'), treatment.paciente_cip, sourceCtx.cip, sourceCtx.patient && sourceCtx.patient.cip);
        treatment = normalizePrimaryTreatment(assignObjects({}, treatment, {
            paciente_cip: cip,
            tipo_relacion: relation,
            es_principal: true,
            es_validado_farmacia: relation === 'validado',
            fuente: 'primera_visita'
        }), { paciente_cip: cip, fuente: 'primera_visita' });
        const saved = storedVisitAuthor !== null && sourceCtx.patient?.primeraLineaRegistrada;
        if (saved && sameBaselineCip && !identityChanged && !snapshotForName && saved.farmaco_nombre === visibleFarmaco) {
            // Solo la línea de este acto puede aportar identificadores al informe guardado.
            ['principio_activo', 'codigo_nacional', 'nregistro', 'selected_drug_id', 'source_type'].forEach(function (key) {
                treatment[key] = saved[key] || '';
            });
        } else if (metadataFromValidation) {
            treatment.principio_activo = selectedValidationRecord.validated_active_ingredient || '';
            treatment.codigo_nacional = selectedValidationRecord.validated_national_code || '';
            treatment.nregistro = selectedValidationRecord.validated_registration_number || '';
            treatment.selected_drug_id = selectedValidationRecord.validated_selected_drug_id || '';
            treatment.source_type = selectedValidationRecord.validated_catalog_source || '';
            treatment.induccion = selectedValidationRecord.validated_induction_status || '';
        } else if (snapshotForName) {
            treatment.principio_activo = firstNonEmpty(snapshotForName.principio_activo_snapshot, snapshotForName.principio_activo, treatment.principio_activo);
            treatment.selected_drug_id = firstNonEmpty(snapshotForName.selected_drug_id, snapshotForName.drug_id, treatment.selected_drug_id);
            treatment.source_type = firstNonEmpty(snapshotForName.source_type, treatment.source_type);
            treatment.codigo_nacional = firstNonEmpty(snapshotForName.codigo_nacional_snapshot, treatment.codigo_nacional);
            treatment.nregistro = firstNonEmpty(snapshotForName.nregistro_snapshot, treatment.nregistro);
            treatment.induccion = '';
        } else if (!useContextFallback || !matchesContext) {
            treatment.principio_activo = '';
            treatment.codigo_nacional = '';
            treatment.nregistro = '';
            treatment.selected_drug_id = '';
            treatment.source_type = '';
            treatment.induccion = '';
        }
        pautaDetailsFromVisible(treatment);
        treatment.paciente_cip = cip;
        return treatment;
    }

    function cloneTreatment(treatment) {
        return treatment ? JSON.parse(JSON.stringify(treatment)) : null;
    }

    function visibleTreatmentSnapshotForReview() {
        var snapshot = cloneTreatment(treatmentBaselineTreatment) || emptyTreatment('principal');
        var farmaco = firstNonEmpty(treatmentBaselineName, fv('fhPvFarmaco'));
        snapshot.farmaco_nombre = farmaco;
        snapshot.nombre_comercial = farmaco;
        snapshot.dosis_texto = fv('fhPvDosis');
        snapshot.presentacion = fv('fhPvDosis');
        snapshot.via = fv('fhPvVia');
        snapshot.pauta = getPautaLabelForExport();
        pautaDetailsFromVisible(snapshot);
        return snapshot;
    }

    function setTreatmentBaseline() {
        treatmentBaselineIdentity = visibleProductIdentity();
        treatmentBaselineName = fv('fhPvFarmaco');
        treatmentBaselineCip = fv('fhPvCip');
        treatmentBaselineTreatment = cloneTreatment(getCurrentPrimaryTreatment());
    }

    function reviewFieldLabels() {
        return {
            fhPvFarmaco: 'Fármaco',
            fhPvDosis: 'Presentación / dosis',
            fhPvVia: 'Vía',
            fhPvPauta: 'Pauta',
            fhPvPautaOtro: 'Pauta libre'
        };
    }

    function beginTreatmentReview(reason) {
        // Cada cambio parte de la medicación inmediatamente anterior.
        // La inducción realizada pertenece al acto y nunca se transfiere.
        pendingTreatmentReview = null;
        var induction = document.getElementById('fhPvInduccionRealizada');
        if (induction) induction.value = '';
        var ids = reason === 'contexto'
            ? ['fhPvFarmaco', 'fhPvDosis', 'fhPvVia', 'fhPvPauta', 'fhPvPautaOtro']
            : ['fhPvDosis', 'fhPvVia', 'fhPvPauta', 'fhPvPautaOtro'];
        var fields = {};
        ids.forEach(function (id) {
            var element = document.getElementById(id);
            var value = element ? String(element.value || '') : '';
            if (value) fields[id] = value;
        });
        if (!Object.keys(fields).length) return;
        pendingTreatmentReview = {
            reason: reason,
            fields: fields,
            resolved: {},
            fromName: treatmentBaselineName || fv('fhPvFarmaco'),
            fromIdentity: treatmentBaselineIdentity || visibleProductIdentity(),
            previousTreatment: visibleTreatmentSnapshotForReview(),
            previousValidationKey: selectedValidationKey,
            previousSelectionMode: validationSelectionMode,
            previousAppliedFields: validationAppliedFields ? validationAppliedFields.slice() : null,
            previousOriginalValidatedFields: originalValidatedFields ? originalValidatedFields.slice() : null,
            previousProposedFields: {}
        };
        Object.keys(proposedTreatmentFields).forEach(function (id) {
            if (proposedTreatmentFields[id]) pendingTreatmentReview.previousProposedFields[id] = true;
        });
        proposedTreatmentFields = {};
        ids.forEach(function (id) {
            if (id === 'fhPvFarmaco' && reason !== 'contexto') return;
            var element = document.getElementById(id);
            if (element) element.value = '';
        });
        var otro = document.getElementById('fhPvPautaOtro');
        if (otro) otro.classList.add('hidden');
        renderPendingReviewUi();
    }

    function clearPendingTreatmentReview() {
        pendingTreatmentReview = null;
        renderPendingReviewUi();
    }

    var saveFirstVisitSelection = function () {};

    function applyPendingReviewConfirm() {
        if (!pendingTreatmentReview) return;
        Object.keys(pendingTreatmentReview.fields).forEach(function (id) {
            if (pendingTreatmentReview.resolved[id] === true || proposedTreatmentFields[id]) return;
            var element = document.getElementById(id);
            if (!element) return;
            element.value = pendingTreatmentReview.fields[id];
            if (id === 'fhPvPauta') {
                var otro = document.getElementById('fhPvPautaOtro');
                if (otro) otro.classList.toggle('hidden', element.value !== 'OTRO');
            }
        });
        pendingTreatmentReview = null;
        validationAppliedFields = null;
        originalValidatedFields = null;
        renderPendingReviewUi();
        setTreatmentBaseline();
        renderValidationAndTreatmentUi();
        saveFirstVisitSelection();
    }

    function applyPendingReviewDiscard() {
        pendingTreatmentReview = null;
        validationAppliedFields = null;
        originalValidatedFields = null;
        renderPendingReviewUi();
        setTreatmentBaseline();
        renderValidationAndTreatmentUi();
        saveFirstVisitSelection();
    }

    function undoPendingReviewIfReturned(identity) {
        if (!pendingTreatmentReview) return false;
        if (!identity || identity !== pendingTreatmentReview.fromIdentity) return false;
        if (['fhPvDosis', 'fhPvVia', 'fhPvPauta', 'fhPvPautaOtro', 'fhPvInduccionRealizada'].some(function (id) { return !!fv(id); })) return false;
        var saved = pendingTreatmentReview;
        Object.keys(saved.fields).forEach(function (id) {
            var element = document.getElementById(id);
            if (element) element.value = saved.fields[id];
        });
        var otro = document.getElementById('fhPvPautaOtro');
        if (otro) otro.classList.toggle('hidden', fv('fhPvPauta') !== 'OTRO');
        var farmaco = document.getElementById('fhPvFarmaco');
        if (farmaco && !farmaco.value) farmaco.value = saved.fromName;
        selectedValidationKey = saved.previousValidationKey || '';
        selectedValidationRecord = null;
        if (selectedValidationKey) {
            availableValidations.some(function (record) {
                if (validationKey(record) === selectedValidationKey) { selectedValidationRecord = record; return true; }
                return false;
            });
        }
        validationSelectionMode = saved.previousSelectionMode || '';
        validationAppliedFields = saved.previousAppliedFields ? saved.previousAppliedFields.slice() : null;
        originalValidatedFields = saved.previousOriginalValidatedFields ? saved.previousOriginalValidatedFields.slice() : null;
        proposedTreatmentFields = {};
        Object.keys(saved.previousProposedFields || {}).forEach(function (id) {
            if (saved.previousProposedFields[id]) proposedTreatmentFields[id] = true;
        });
        pendingTreatmentReview = null;
        treatmentBaselineIdentity = saved.fromIdentity;
        treatmentBaselineName = saved.fromName;
        treatmentBaselineTreatment = cloneTreatment(saved.previousTreatment);
        renderPendingReviewUi();
        renderValidationAndTreatmentUi();
        return true;
    }

    function markPendingFieldEdited(id) {
        if (!pendingTreatmentReview) return;
        if (!Object.prototype.hasOwnProperty.call(pendingTreatmentReview.fields, id)) return;
        pendingTreatmentReview.resolved[id] = true;
    }

    function validationRecordForKey(key) {
        var found = null;
        availableValidations.some(function (record) {
            if (validationKey(record) === key) { found = record; return true; }
            return false;
        });
        return found;
    }

    function resolveValidationForCurrentContext() {
        if (!rawValidationFlowActive) return;
        if (validationSelectionMode === 'manual') {
            selectedValidationKey = '';
            selectedValidationRecord = null;
            return;
        }
        if (validationSelectionMode === 'user' && selectedValidationRecord
            && validationMatchesContext(selectedValidationRecord, validationContext())) return;
        var matches = matchingValidationsForCurrentContext();
        if (matches.length === 1) {
            selectedValidationRecord = matches[0];
            selectedValidationKey = validationKey(matches[0]);
            validationSelectionMode = 'auto';
        } else {
            selectedValidationRecord = null;
            selectedValidationKey = '';
            validationSelectionMode = '';
        }
    }

    function applySelectedValidationTreatment(clearFields) {
        var record = selectedValidationRecord;
        var treatment = record && record.validation_result === 'validated' ? treatmentFromValidationRecord(record) : null;
        if (clearFields) clearTreatmentForm();
        if (treatment) {
            setTreatmentForm(treatment);
            validationAppliedFields = visibleTreatmentFields();
            originalValidatedFields = validationAppliedFields.slice();
        } else {
            clearTreatmentForm();
            validationAppliedFields = null;
            originalValidatedFields = null;
        }
        setTreatmentBaseline();
        renderValidationAndTreatmentUi();
    }

    function setAsideInheritedValidationTreatment() {
        var hasValues = firstNonEmpty(fv('fhPvFarmaco'), fv('fhPvDosis'), fv('fhPvVia'), fv('fhPvPauta'), fv('fhPvPautaOtro'));
        if (!hasValues) return;
        beginTreatmentReview('contexto');
        validationAppliedFields = null;
        originalValidatedFields = null;
        setTreatmentBaseline();
    }

    function handleValidationContextChange() {
        if (!rawValidationFlowActive) {
            applyTratamientoValidado(getCurrentContext());
            return;
        }
        if (pendingTreatmentReview && pendingTreatmentReview.reason === 'producto') {
            renderValidationUi();
            applyTratamientoValidado(getCurrentContext());
            return;
        }
        var previousSelected = selectedValidationRecord;
        var previousInherited = previousSelected && validationAppliedFields && validationAppliedFieldsCurrent();
        var manualEdited = previousSelected && validationAppliedFields && !validationAppliedFieldsCurrent();
        if (manualEdited && !pendingTreatmentReview) {
            selectedValidationRecord = null;
            selectedValidationKey = '';
            validationSelectionMode = '';
            validationAppliedFields = null;
            originalValidatedFields = null;
            renderValidationAndTreatmentUi();
            return;
        }
        var matches = matchingValidationsForCurrentContext();
        var keepUser = validationSelectionMode === 'user' && selectedValidationRecord
            && validationMatchesContext(selectedValidationRecord, validationContext());
        if (!keepUser) {
            if (matches.length === 1) {
                selectedValidationRecord = matches[0];
                selectedValidationKey = validationKey(matches[0]);
                validationSelectionMode = 'auto';
            } else {
                selectedValidationRecord = null;
                selectedValidationKey = '';
                validationSelectionMode = '';
            }
        }
        if (previousInherited && selectedValidationRecord !== previousSelected) {
            if (selectedValidationRecord) {
                clearPendingTreatmentReview();
                applySelectedValidationTreatment(true);
                return;
            }
            setAsideInheritedValidationTreatment();
            renderValidationAndTreatmentUi();
            return;
        }
        if (selectedValidationRecord && selectedValidationRecord !== previousSelected) {
            clearPendingTreatmentReview();
            applySelectedValidationTreatment(true);
            return;
        }
        renderValidationAndTreatmentUi();
    }

    function handleValidationSelectorChange(value) {
        if (!rawValidationFlowActive) return;
        if (value === 'manual') {
            var wasInherited = selectedValidationRecord && validationAppliedFields && validationAppliedFieldsCurrent();
            validationSelectionMode = 'manual';
            validationAppliedFields = null;
            originalValidatedFields = null;
            if (wasInherited && !pendingTreatmentReview) {
                setAsideInheritedValidationTreatment();
                selectedValidationRecord = null;
                selectedValidationKey = '';
            } else {
                selectedValidationRecord = null;
                selectedValidationKey = '';
            }
            renderValidationAndTreatmentUi();
            return;
        }
        var record = validationRecordForKey(value);
        if (!record) {
            selectedValidationKey = '';
            selectedValidationRecord = null;
            validationSelectionMode = '';
            renderValidationAndTreatmentUi();
            return;
        }
        validationSelectionMode = 'user';
        selectedValidationKey = validationKey(record);
        selectedValidationRecord = record;
        if (!validationMatchesContext(record, validationContext()) || pendingTreatmentReview) {
            validationAppliedFields = null;
            originalValidatedFields = null;
            renderValidationAndTreatmentUi();
            return;
        }
        clearPendingTreatmentReview();
        applySelectedValidationTreatment(true);
    }

    function onPrimaryProductChange() {
        var identity = visibleProductIdentity();
        if (!fv('fhPvFarmaco')) return;
        if (undoPendingReviewIfReturned(identity)) return;
        if (!treatmentBaselineIdentity) {
            setTreatmentBaseline();
        } else if (identity !== treatmentBaselineIdentity) {
            beginTreatmentReview('producto');
            validationAppliedFields = null;
            originalValidatedFields = null;
            proposedTreatmentFields = {};
            pvTransientProposal = null;
            var catalog = getCatalog();
            if (catalog && typeof catalog.clearSnapshot === 'function' && fv('fhPvCip')) {
                catalog.clearSnapshot(firstVisitCatalogContext());
            }
            setTreatmentBaseline();
        }
        renderValidationAndTreatmentUi();
    }

    function markProductProposalFromReconcile(reconciled) {
        proposedTreatmentFields = {};
        var proposal = reconciled && reconciled.proposal_values ? reconciled.proposal_values : {};
        if (Object.prototype.hasOwnProperty.call(proposal, 'dosis_texto')
            && String(proposal.dosis_texto == null ? '' : proposal.dosis_texto).trim() && fv('fhPvDosis')) {
            proposedTreatmentFields.fhPvDosis = true;
        }
        if (Object.prototype.hasOwnProperty.call(proposal, 'via')
            && String(proposal.via == null ? '' : proposal.via).trim() && fv('fhPvVia')) {
            proposedTreatmentFields.fhPvVia = true;
        }
    }

    function firstVisitCopyError(id, message) {
        window.alert(message);
        document.getElementById(id)?.focus();
        return false;
    }

    function actDay(value) {
        if (!value) return '';
        const text = String(value);
        if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('sv-SE');
    }

    function beforeFirstVisitCopy() {
        const day = fv('fhPvFecha');
        if (!fv('fhPvCip').trim()) return firstVisitCopyError('fhPvCip', 'Indica el CIP.');
        if (!currentValidationService()) return firstVisitCopyError(fv('fhPvServicio') ? 'fhPvServicioOtro' : 'fhPvServicio', 'Indica el servicio.');
        if (!currentValidationPathology()) return firstVisitCopyError(fv('fhPvPatologia') ? 'fhPvPatologiaOtro' : 'fhPvPatologia', 'Indica la patología o indicación.');
        if (!fv('fhPvFarmaco').trim()) return firstVisitCopyError('fhPvFarmaco', 'Indica el medicamento.');
        if (!day || day > actDay(new Date())) return firstVisitCopyError('fhPvFecha', 'Indica la fecha del acto farmacéutico, hoy o un día anterior.');
        if (!confirmFirstVisitPromsBeforeCopy()) return false;
        if (getPromsBasal() === 'Sí' && !buildFirstVisitPromsV2()?.length) {
            return firstVisitCopyError('fhPvProms', 'Has indicado que se recogieron PROM basales. Registra una respuesta o revisa la selección.');
        }
        if (!confirmPresentationProposalBeforeCopy()) return false;
        if (storedVisitText !== null) return true; // Una copia histórica literal conserva su autor y su procedencia.
        if (validationAttributionActive() && [selectedValidationRecord.occurred_at, selectedValidationRecord.request_date]
                .some(value => actDay(value) > day)) {
            const reason = window.prompt('La visita es anterior a la solicitud o validación. Cancela para corregir la fecha o indica el motivo del registro retrospectivo independiente. Se conservará el tratamiento visible sin asociarlo a la validación.');
            if (!reason?.trim()) return false;
            const notes = document.getElementById('fhPvNotas');
            notes.value = [notes.value.trim(), 'Registro retrospectivo independiente. ' + reason.trim()].filter(Boolean).join(' ');
            validationSelectionMode = 'manual';
            selectedValidationRecord = null;
            selectedValidationKey = '';
            validationAppliedFields = null;
            originalValidatedFields = null;
            renderValidationAndTreatmentUi();
            saveFirstVisitSelection();
        }
        return true;
    }

    function confirmPresentationProposalBeforeCopy() {
        if (treatmentBaselineIdentity && visibleProductIdentity() !== treatmentBaselineIdentity) {
            onPrimaryProductChange();
            saveFirstVisitSelection();
        }
        var history = F.readFirstVisitHistorySync?.(fv('fhPvCip'));
        if (history && history.status !== 'loaded') {
            window.alert(history.status === 'ambiguous'
                ? 'El CIP corresponde a varios pacientes. Revisa el identificador antes de copiar.'
                : 'No se ha podido comprobar la primera visita en el libro. Revisa el libro antes de copiar.');
            return false;
        }
        if ((history?.hasFirstVisit && storedVisitText === null)
            || (storedVisitText !== null && storedVisitText !== buildPVLines(true).join('\n'))) {
            window.alert('Este paciente ya tiene una primera visita registrada. Solo se puede copiar el informe original. Abre la visita desde el libro para consultarla.');
            return false;
        }
        var ids = Object.keys(proposedTreatmentFields).filter(function (id) {
            return proposedTreatmentFields[id] && fv(id);
        });
        if (ids.length) {
            var values = {};
            ids.forEach(function (id) { values[id] = fv(id); });
            var helper = window.FarmaciaTratamiento;
            var accepted = helper && typeof helper.confirmPresentationProposal === 'function'
                ? helper.confirmPresentationProposal({
                    pendingIds: ids,
                    labels: { fhPvDosis: 'Presentación / dosis', fhPvVia: 'Vía' },
                    values: values,
                    confirm: function (message) { return window.confirm(message); },
                    prefix: 'Revisa los valores propuestos por la presentación seleccionada antes de copiar'
                })
                : false;
            if (!accepted) return false;
            proposedTreatmentFields = {};
        }
        if (!validationAttributionActive()) {
            var decisions = matchingValidationsForCurrentContext(history?.validations).filter(function (record) {
                return record && (record.validation_result === 'denied' || record.validation_result === 'pending');
            });
            if (decisions.length) {
                var detail = decisions.map(function (record) { return formatValidationRecord(record); }).join(' | ');
                var warning = 'Decisión de Farmacia para este contexto: ' + detail
                    + '. Esta entrada manual es independiente y no queda validada por estas decisiones. '
                    + '¿Registrar la visita de forma independiente?';
                if (window.confirm(warning) !== true) return false;
            }
        }
        return true;
    }

    function ensureValidationUi() {
        var grid = document.getElementById('fhPvTratamientoGrid');
        if (!grid || !grid.parentNode) return;
        if (!document.getElementById('fhPvValidacionBloque')) {
            var block = document.createElement('div');
            block.id = 'fhPvValidacionBloque';
            block.className = 'notice-box notice-box--info hidden';
            var estado = document.createElement('p');
            estado.id = 'fhPvValidacionEstado';
            block.appendChild(estado);
            var wrap = document.createElement('div');
            wrap.className = 'nx-campo';
            var label = document.createElement('label');
            label.className = 'nx-campo__etiqueta';
            label.setAttribute('for', 'fhPvValidacionOrigen');
            label.textContent = 'Validación de Farmacia de origen';
            var select = document.createElement('select');
            select.id = 'fhPvValidacionOrigen';
            select.className = 'nx-campo__control';
            select.addEventListener('change', function () { handleValidationSelectorChange(select.value); });
            wrap.appendChild(label);
            wrap.appendChild(select);
            block.appendChild(wrap);
            grid.parentNode.insertBefore(block, grid);
        }
        if (!document.getElementById('fhPvRevisionPendiente')) {
            var review = document.createElement('div');
            review.id = 'fhPvRevisionPendiente';
            review.className = 'notice-box notice-box--warning hidden';
            var text = document.createElement('p');
            text.id = 'fhPvRevisionTexto';
            review.appendChild(text);
            var actions = document.createElement('div');
            actions.className = 'nx-acciones';
            var confirm = document.createElement('button');
            confirm.type = 'button';
            confirm.id = 'fhPvConfirmarValoresAnteriores';
            confirm.className = 'nx-boton nx-boton--secundario';
            confirm.textContent = 'Confirmar valores para el tratamiento actual';
            confirm.addEventListener('click', applyPendingReviewConfirm);
            var discard = document.createElement('button');
            discard.type = 'button';
            discard.id = 'fhPvDescartarValoresAnteriores';
            discard.className = 'nx-boton nx-boton--secundario';
            discard.textContent = 'Dejar vacíos los valores heredados';
            discard.addEventListener('click', applyPendingReviewDiscard);
            actions.appendChild(confirm);
            actions.appendChild(discard);
            review.appendChild(actions);
            grid.parentNode.insertBefore(review, grid);
        }
    }

    function renderValidationUi() {
        ensureValidationUi();
        var block = document.getElementById('fhPvValidacionBloque');
        var select = document.getElementById('fhPvValidacionOrigen');
        var estado = document.getElementById('fhPvValidacionEstado');
        if (!block || !select || !estado) return;
        if (!rawValidationFlowActive || !availableValidations.length) {
            block.classList.add('hidden');
            return;
        }
        block.classList.remove('hidden');
        while (select.firstChild) select.removeChild(select.firstChild);
        var placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleccionar validación…';
        select.appendChild(placeholder);
        availableValidations.forEach(function (record) {
            var option = document.createElement('option');
            option.value = validationKey(record);
            option.disabled = !validationMatchesContext(record, validationContext());
            option.textContent = formatValidationRecord(record);
            select.appendChild(option);
        });
        var manual = document.createElement('option');
        manual.value = 'manual';
        manual.textContent = 'Vía manual independiente (sin validación)';
        select.appendChild(manual);
        select.value = validationSelectionMode === 'manual' ? 'manual' : (selectedValidationRecord ? validationKey(selectedValidationRecord) : '');
        if (selectedValidationRecord && validationMatchesContext(selectedValidationRecord, validationContext())) {
            var selectedResult = selectedValidationRecord.validation_result;
            estado.textContent = 'Procedencia: ' + formatValidationRecord(selectedValidationRecord)
                + (validationAttributionActive() ? ' · Tratamiento validado aplicado.'
                    : ((selectedResult === 'denied' || selectedResult === 'pending')
                        ? ' · Decisión ' + validationResultLabel(selectedResult).toLowerCase() + ': no autoriza el tratamiento actual (entrada manual independiente y sin aval).'
                        : ' · No atribuida al tratamiento actual.'));
        } else if (selectedValidationRecord) {
            estado.textContent = 'La validación seleccionada no corresponde al servicio o indicación actuales (no se atribuye).';
        } else if (matchingValidationsForCurrentContext().length > 1) {
            estado.textContent = 'Hay varias validaciones compatibles. Elige cuál corresponde a esta visita.';
        } else if (matchingValidationsForCurrentContext().some(function (record) {
            return record && (record.validation_result === 'denied' || record.validation_result === 'pending');
        })) {
            var contextDecisions = matchingValidationsForCurrentContext().filter(function (record) {
                return record && (record.validation_result === 'denied' || record.validation_result === 'pending');
            });
            estado.textContent = 'Decisiones de Farmacia para este contexto: '
                + contextDecisions.map(function (record) { return formatValidationRecord(record); }).join(' | ')
                + '. No autorizan el tratamiento actual; la entrada manual es independiente y sin aval.';
        } else if (availableValidations.length > 1) {
            estado.textContent = 'Hay varias validaciones del paciente. Elige cuál corresponde a esta visita.';
        } else {
            estado.textContent = 'Sin validación compatible con el servicio e indicación actuales. Puedes continuar por la vía manual.';
        }
    }

    function renderPendingReviewUi() {
        ensureValidationUi();
        var review = document.getElementById('fhPvRevisionPendiente');
        var text = document.getElementById('fhPvRevisionTexto');
        if (!review || !text) return;
        if (!pendingTreatmentReview) {
            review.classList.add('hidden');
            return;
        }
        review.classList.remove('hidden');
        var labels = reviewFieldLabels();
        var parts = [];
        Object.keys(pendingTreatmentReview.fields).forEach(function (id) {
            if (pendingTreatmentReview.resolved[id] === true) return;
            if (pendingTreatmentReview.fields[id]) parts.push((labels[id] || id) + ': ' + pendingTreatmentReview.fields[id]);
        });
        var reason = pendingTreatmentReview.reason === 'contexto'
            ? 'El servicio o indicación ya no corresponde a la validación anterior.'
            : 'El fármaco cambió respecto al tratamiento anterior.';
        text.textContent = reason + ' Datos de «' + pendingTreatmentReview.fromName + '» pendientes de revisión: '
            + (parts.length ? parts.join(' · ') : 'sin valores visibles') + '. Confirma que corresponden al tratamiento actual, sustitúyelos o déjalos vacíos.';
    }

    function renderValidationAndTreatmentUi() {
        renderValidationUi();
        renderPendingReviewUi();
        applyTratamientoValidado(getCurrentContext());
    }

    /* F4.3: los consumidores sync de la página (búsqueda de CIP y verdad de
       export, contratos publicados síncronos) leen por la operación sync
       publicada en el seam; la lectura async V2 (readPatientContext) resuelve
       el contexto de la página durante la carga. Sin lookup directo de
       población en el coordinador. */
    function getCurrentContext() {
        if (searchedContext && normalizeCipForComparison(searchedContext.cip) === normalizeCipForComparison(fv('fhPvCip'))) return searchedContext;
        try {
            var context = F && typeof F.readQueryContextSync === 'function' ? F.readQueryContextSync() : {};
            var sourceCip = context && context.patient && context.patient.cip;
            if (sourceCip && normalizeCipForComparison(sourceCip) !== normalizeCipForComparison(fv('fhPvCip'))) return {};
            return context;
        } catch (e) {
            return {};
        }
    }

    function getCurrentSnapshot() {
        return exactVisibleSnapshotForCurrentName();
    }

    function firstVisitCatalogContext(cip) {
        var ctx = getCurrentContext();
        return {
            slot: 'primera_visita.tratamiento',
            cip: firstNonEmpty(cip, fv('fhPvCip'), activePatientCip, ctx && ctx.cip, ctx && ctx.patient && ctx.patient.cip)
        };
    }

    /* PV-001 (#482, correction cycle): la relación 'validado' y
       es_validado_farmacia=true sólo proceden de evidencia explícita ya
       soportada por el contrato publicado. En el camino legacy coexistence
       esa evidencia es únicamente el estado FH explícito 'validated'
       (resultado de un acto de validación publicado). 'followup' es estado
       de seguimiento, NO evidencia del resultado de validación: por sí solo
       falla cerrado. La mera existencia de ctx.patient NO implica validado;
       sin evidencia explícita se falla cerrado a 'principal' y el
       tratamiento solicitado o previo no se promociona ni prehidrata la
       captura. Sin inferencia desde nombre de fármaco, catálogo, historial
       o ausencia de datos. */
    function hasLegacyValidatedEvidence(patient) {
        var estado = String((patient && patient.estado) || '').trim().toLowerCase();
        return estado === 'validated';
    }

    function resolvePrimaryRelation(ctx) {
        if (ctx && ctx.patient && ctx.patient.__farmaciaRawPatient) {
            return ctx.patient.tratamientoValidado ? 'validado' : 'principal';
        }
        if (ctx && ctx.patient && hasLegacyValidatedEvidence(ctx.patient)) return 'validado';
        return 'principal';
    }

    function buildFallbackTreatment(input) {
        return {
            tratamiento_id: input && input.tratamiento_id || '',
            paciente_cip: input && input.paciente_cip || '',
            farmaco_nombre: input && input.farmaco_nombre || '',
            nombre_comercial: input && input.nombre_comercial || '',
            principio_activo: input && input.principio_activo || '',
            dosis_valor: '',
            dosis_unidad: '',
            dosis_texto: input && input.dosis_texto || '',
            presentacion: input && input.presentacion || '',
            via: input && input.via || '',
            pauta: input && input.pauta || '',
            pauta_codigo: input && input.pauta_codigo || '',
            pauta_label: input && input.pauta_label || '',
            pauta_intervalo_dias: input && input.pauta_intervalo_dias != null ? input.pauta_intervalo_dias : null,
            pauta_unidad: input && input.pauta_unidad || '',
            pauta_otro_texto: input && input.pauta_otro_texto || '',
            tipo_relacion: input && input.tipo_relacion || '',
            estado_linea: input && input.estado_linea || '',
            tipo_movimiento: input && input.tipo_movimiento || '',
            fase_tratamiento: input && input.fase_tratamiento || '',
            fecha_inicio: input && input.fecha_inicio || '',
            fecha_fin: input && input.fecha_fin || '',
            motivo: input && input.motivo || '',
            observaciones: input && input.observaciones || '',
            fuente: input && input.fuente || '',
            source_type: input && input.source_type || '',
            selected_drug_id: input && input.selected_drug_id || '',
            codigo_nacional: input && input.codigo_nacional || '',
            nregistro: input && input.nregistro || '',
            es_principal: !!(input && input.es_principal),
            es_validado_farmacia: !!(input && input.es_validado_farmacia),
            snapshot_origen: input && input.snapshot_origen != null ? input.snapshot_origen : null
        };
    }

    function normalizePrimaryTreatment(input, options) {
        var treatmentHelper = getTreatmentHelper();
        if (treatmentHelper && typeof treatmentHelper.normalizeTreatmentInput === 'function') {
            return treatmentHelper.normalizeTreatmentInput(input || {}, options || {});
        }
        return buildFallbackTreatment(input || {});
    }

    function setTreatmentForm(treatment) {
        var farmaco = document.getElementById('fhPvFarmaco');
        var dosis = document.getElementById('fhPvDosis');
        var via = document.getElementById('fhPvVia');
        if (farmaco) farmaco.value = treatment.farmaco_nombre || treatment.nombre_comercial || '';
        if (dosis) dosis.value = treatment.dosis_texto || treatment.presentacion || '';
        if (via) via.value = mapRouteToSelect(treatment.via);
        setPautaFromContext(treatment.pauta || treatment.pauta_label || treatment.pauta_otro_texto || '', treatment);
    }

    function clearTreatmentForm() {
        ['fhPvFarmaco', 'fhPvDosis', 'fhPvVia', 'fhPvInduccionRealizada'].forEach(function (id) {
            var element = document.getElementById(id);
            if (element) element.value = '';
        });
        setPautaFromContext('');
        pvTransientProposal = null;
    }

    function hasMeaningfulTreatment(treatment) {
        if (!treatment) return false;
        return !!firstNonEmpty(
            treatment.farmaco_nombre,
            treatment.nombre_comercial,
            treatment.principio_activo,
            treatment.dosis_texto,
            treatment.presentacion,
            treatment.pauta,
            treatment.selected_drug_id
        );
    }

    function buildPrimaryTreatmentFromContext(ctx) {
        var sourceCtx = ctx || getCurrentContext() || {};
        var patient = sourceCtx.patient || null;
        var relation = resolvePrimaryRelation(sourceCtx);
        var patientTreatment = patient && patient.__farmaciaRawPatient
            ? (patient.tratamientoValidado || patient.lineaActiva)
            : (patient && relation === 'validado' ? patient : null);
        var snapshot = getCurrentSnapshot();
        var treatmentHelper = getTreatmentHelper();
        var treatment = normalizePrimaryTreatment({
            paciente_cip: firstNonEmpty(sourceCtx.cip, patient && patient.cip, fv('fhPvCip')),
            farmaco_nombre: patientTreatment && (patientTreatment.farmaco_nombre || patientTreatment.farmaco) || '',
            nombre_comercial: patientTreatment && (patientTreatment.nombre_comercial || patientTreatment.farmaco) || '',
            principio_activo: patientTreatment && (patientTreatment.principio_activo || patientTreatment.principioActivo || patientTreatment.farmaco) || '',
            dosis_texto: patientTreatment && (patientTreatment.dosis_texto || patientTreatment.dosis) || '',
            presentacion: patientTreatment && (patientTreatment.presentacion || patientTreatment.dosis) || '',
            via: patientTreatment && patientTreatment.via || '',
            pauta: patientTreatment && patientTreatment.pauta || '',
            pauta_codigo: patientTreatment && patientTreatment.pauta_codigo || '',
            pauta_otro_texto: patientTreatment && patientTreatment.pauta_otro_texto || '',
            fecha_inicio: '',
            tipo_relacion: relation,
            es_principal: true,
            es_validado_farmacia: relation === 'validado',
            fuente: 'primera_visita',
            snapshot_origen: patient
        }, {
            paciente_cip: firstNonEmpty(sourceCtx.cip, patient && patient.cip, fv('fhPvCip')),
            fuente: 'primera_visita'
        });

        if (snapshot && treatmentHelper && typeof treatmentHelper.buildTreatmentSnapshot === 'function') {
            var snapshotTreatment = treatmentHelper.buildTreatmentSnapshot(snapshot, {
                paciente_cip: treatment.paciente_cip,
                fuente: 'primera_visita'
            });
            treatment = normalizePrimaryTreatment(assignObjects({}, snapshotTreatment, treatment, {
                paciente_cip: treatment.paciente_cip,
                tipo_relacion: relation,
                es_principal: true,
                es_validado_farmacia: relation === 'validado',
                fuente: 'primera_visita',
                nombre_comercial: snapshotTreatment.nombre_comercial,
                selected_drug_id: snapshotTreatment.selected_drug_id,
                codigo_nacional: snapshotTreatment.codigo_nacional,
                nregistro: snapshotTreatment.nregistro,
                source_type: snapshotTreatment.source_type,
                principio_activo: firstNonEmpty(treatment.principio_activo, snapshotTreatment.principio_activo),
                dosis_texto: firstNonEmpty(treatment.dosis_texto, snapshotTreatment.dosis_texto),
                presentacion: firstNonEmpty(treatment.presentacion, snapshotTreatment.presentacion),
                via: firstNonEmpty(treatment.via, snapshotTreatment.via),
                pauta: firstNonEmpty(treatment.pauta, snapshotTreatment.pauta)
            }), {
                paciente_cip: treatment.paciente_cip,
                fuente: 'primera_visita'
            });
        }

        return treatment;
    }

    function buildPrimaryTreatmentFromSelection(drug, ctx) {
        var sourceCtx = ctx || getCurrentContext() || {};
        var treatmentHelper = getTreatmentHelper();
        var relation = resolvePrimaryRelation(sourceCtx);
        var cip = firstNonEmpty(sourceCtx.cip, sourceCtx.patient && sourceCtx.patient.cip, fv('fhPvCip'));
        var base = {
            paciente_cip: cip,
            pauta: getPautaLabelForExport(),
            fecha_inicio: '',
            tipo_relacion: relation,
            es_principal: true,
            es_validado_farmacia: relation === 'validado',
            fuente: 'primera_visita'
        };
        if (treatmentHelper && typeof treatmentHelper.buildTreatmentFromCatalogSelection === 'function') {
            return normalizePrimaryTreatment(assignObjects({}, treatmentHelper.buildTreatmentFromCatalogSelection(drug, base), {
                paciente_cip: cip,
                pauta: firstNonEmpty(base.pauta, sourceCtx.patient && sourceCtx.patient.pauta),
                tipo_relacion: relation,
                es_principal: true,
                es_validado_farmacia: relation === 'validado',
                fuente: 'primera_visita'
            }), {
                paciente_cip: cip,
                fuente: 'primera_visita'
            });
        }
        return normalizePrimaryTreatment(assignObjects({}, base, {
            farmaco_nombre: drug && (drug.display_name || drug.nombre_comercial) || '',
            nombre_comercial: drug && drug.nombre_comercial || '',
            principio_activo: drug && drug.principio_activo || '',
            dosis_texto: drug && (drug.dosis || drug.nombre_presentacion) || '',
            presentacion: drug && drug.nombre_presentacion || '',
            via: drug && drug.via || '',
            source_type: drug && drug.source_type || '',
            selected_drug_id: drug && (drug.drug_id || drug.selected_drug_id) || '',
            codigo_nacional: drug && drug.codigo_nacional || '',
            nregistro: drug && drug.nregistro || '',
            snapshot_origen: drug || null
        }), {
            paciente_cip: cip,
            fuente: 'primera_visita'
        });
    }

    /* #1079/#1100: pinta CIE-10 y programa SES de la patología elegida; vacío
       si la patología no está en la tabla (nunca se infiere). */
    function paintPvCodigosPatologia() {
        var cie10 = document.getElementById('fhPvCie10');
        var ses = document.getElementById('fhPvSes');
        var ayuda = document.getElementById('fhPvCodigosPatologia');
        var codigos = window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.camposCodigos === 'function'
            ? window.FarmaciaCodigosPatologia.camposCodigos(fv('fhPvPatologia'))
            : { cie10: '', ses: '', ayuda: '' };
        if (cie10) cie10.value = codigos.cie10;
        if (ses) ses.value = codigos.ses;
        if (ayuda) ayuda.textContent = codigos.ayuda;
    }

    var storedVisitAuthor = null;
    var storedVisitText = null;

    // Conservar la proyección del acto antes de restaurar cualquier borrador.
    // El identificador y la fecha de exportación se generan en cada copia.
    function rememberStoredVisit() {
        storedVisitText = storedVisitAuthor === null ? null : buildPVLines(true).join('\n');
        if (storedVisitText !== null) {
            showCipNotice('Primera visita ya registrada. Solo se puede copiar el informe original.', 'warning');
        }
    }

    function firstVisitAuthor() {
        if (storedVisitAuthor !== null) return storedVisitAuthor;
        var name = (document.getElementById('currentProfessional')?.textContent || '').trim();
        return name === 'Sin identificar' ? '' : name;
    }

    function resetValidationReviewState(patient, requestId) {
        activeViewPatient = patient || null;
        var rawValidations = patient && patient.__farmaciaRawPatient && Array.isArray(patient.validaciones)
            ? patient.validaciones : [];
        rawValidationFlowActive = rawValidations.length > 0;
        availableValidations = rawValidationFlowActive ? JSON.parse(JSON.stringify(rawValidations)) : [];
        selectedValidationKey = '';
        selectedValidationRecord = null;
        validationSelectionMode = '';
        validationRequestId = firstNonEmpty(requestId);
        validationAppliedFields = null;
        originalValidatedFields = null;
        pendingTreatmentReview = null;
        treatmentBaselineIdentity = '';
        treatmentBaselineName = '';
        treatmentBaselineTreatment = null;
        treatmentBaselineCip = '';
        proposedTreatmentFields = {};
        renderValidationUi();
        renderPendingReviewUi();
    }

    function firstVisitDraftState(draft) {
        var proposed = {};
        Object.keys(proposedTreatmentFields || {}).forEach(function (id) {
            if (proposedTreatmentFields[id]) proposed[id] = true;
        });
        return {
            cip: normalizeCipForComparison(draft && draft.cip != null ? draft.cip : fv('fhPvCip')),
            pendingTreatmentReview: pendingTreatmentReview ? JSON.parse(JSON.stringify(pendingTreatmentReview)) : null,
            proposedTreatmentFields: proposed,
            pvTransientProposal: pvTransientProposal ? JSON.parse(JSON.stringify(pvTransientProposal)) : null,
            selectedValidationKey: selectedValidationKey || '',
            validationSelectionMode: validationSelectionMode || '',
            validationAppliedFields: validationAppliedFields ? validationAppliedFields.slice() : null,
            originalValidatedFields: originalValidatedFields ? originalValidatedFields.slice() : null,
            treatmentBaselineIdentity: treatmentBaselineIdentity || '',
            treatmentBaselineName: treatmentBaselineName || '',
            treatmentBaselineTreatment: treatmentBaselineTreatment ? JSON.parse(JSON.stringify(treatmentBaselineTreatment)) : null,
            treatmentBaselineCip: treatmentBaselineCip || ''
        };
    }

    function restoreFirstVisitDraftState(draft) {
        var saved = draft && draft.firstVisitDraftState;
        if (!saved || typeof saved !== 'object') return false;
        var currentCip = normalizeCipForComparison(fv('fhPvCip'));
        if (normalizeCipForComparison(saved.cip) !== currentCip) return false;
        if (typeof saved.validationSelectionMode === 'string') {
            var mode = saved.validationSelectionMode;
            var key = String(saved.selectedValidationKey || '');
            if (mode === 'manual') {
                validationSelectionMode = 'manual';
                selectedValidationKey = '';
                selectedValidationRecord = null;
            } else if (mode === 'user' || mode === 'auto') {
                var record = validationRecordForKey(key);
                if (record) {
                    validationSelectionMode = mode;
                    selectedValidationKey = key;
                    selectedValidationRecord = record;
                } else {
                    validationSelectionMode = '';
                    selectedValidationKey = '';
                    selectedValidationRecord = null;
                }
            } else {
                validationSelectionMode = '';
                selectedValidationKey = '';
                selectedValidationRecord = null;
            }
        }
        validationAppliedFields = Array.isArray(saved.validationAppliedFields) ? saved.validationAppliedFields.slice() : null;
        originalValidatedFields = Array.isArray(saved.originalValidatedFields) ? saved.originalValidatedFields.slice() : null;
        if (saved.pvTransientProposal && typeof saved.pvTransientProposal === 'object'
            && saved.pvTransientProposal.selected_name
            && normalizeProductName(saved.pvTransientProposal.selected_name) === normalizeProductName(fv('fhPvFarmaco'))) {
            pvTransientProposal = {
                proposal_values: assignObjects({}, saved.pvTransientProposal.proposal_values || {}),
                selected_name: saved.pvTransientProposal.selected_name
            };
        }
        var baselineMatches = normalizeProductName(saved.treatmentBaselineName || '') === normalizeProductName(fv('fhPvFarmaco'));
        treatmentBaselineIdentity = saved.treatmentBaselineIdentity || '';
        treatmentBaselineName = saved.treatmentBaselineName || '';
        treatmentBaselineTreatment = saved.treatmentBaselineTreatment && typeof saved.treatmentBaselineTreatment === 'object'
            ? JSON.parse(JSON.stringify(saved.treatmentBaselineTreatment)) : null;
        treatmentBaselineCip = saved.treatmentBaselineCip || currentCip;
        proposedTreatmentFields = {};
        if (saved.proposedTreatmentFields && typeof saved.proposedTreatmentFields === 'object') {
            Object.keys(saved.proposedTreatmentFields).forEach(function (id) {
                if (saved.proposedTreatmentFields[id] && (id === 'fhPvDosis' || id === 'fhPvVia') && fv(id)) {
                    proposedTreatmentFields[id] = true;
                }
            });
        }
        if (saved.pendingTreatmentReview && typeof saved.pendingTreatmentReview === 'object'
            && saved.pendingTreatmentReview.fields && typeof saved.pendingTreatmentReview.fields === 'object') {
            pendingTreatmentReview = JSON.parse(JSON.stringify(saved.pendingTreatmentReview));
            if (!pendingTreatmentReview.resolved || typeof pendingTreatmentReview.resolved !== 'object') pendingTreatmentReview.resolved = {};
        } else {
            pendingTreatmentReview = null;
        }
        // F5 puede interrumpir una búsqueda antes de que el campo emita change.
        // Revisar contra el producto original, sin asumir la consulta como origen.
        if (!baselineMatches) onPrimaryProductChange();
        return true;
    }

    function applyContext(ctx) {
        F.setValue('fhPvCip', ctx.cip);
        resetValidationReviewState(ctx.patient, firstNonEmpty(ctx.solicitud_id, ctx.request_id));
        // Al reabrir el acto manda su propio destino. La cabecera del paciente
        // puede ser ambigua (p. ej. AR en Validación y la etiqueta larga en la visita).
        var storedVisit = ctx.patient?.__farmaciaRawPatient && ctx.patient.firstVisitData;
        storedVisitAuthor = storedVisit?.first_visit_id ? (storedVisit.professional_display || '') : null;
        var servicioVal = storedVisit?.service_label || ctx.servicio || ctx.patient?.servicio || '';
        servicioVal = F.restoreVisitChoice('fhPvServicio', servicioVal, 'Otro', storedVisit?.service_label ? '' : ctx.patient?.servicioSoloCodigo);
        if (servicioVal && window.__pvPopulatePatologia) {
            window.__pvPopulatePatologia(servicioVal);
        }
        const pathology = storedVisit?.pathology_label || ctx.patologia || ctx.patient?.patologia;
        F.restoreVisitChoice('fhPvPatologia', pathology, 'Otra');
        if (pathology && !currentValidationPathology()) document.getElementById('fhPvPatologiaOtro')?.focus();
        paintPvCodigosPatologia();
        syncPatientActions();
        if (ctx.patient) {
            var rawPatient = ctx.patient.__farmaciaRawPatient;
            if (storedVisit?.first_visit_id && ctx.patient.primeraLineaRegistrada) {
                // Mostrar lo registrado en la visita aunque haya otra validación posterior.
                var origin = storedVisit.clinical_observations_json?.find(o => o.code === 'validacion_origen_fh')?.value;
                selectedValidationRecord = origin && matchingValidationsForCurrentContext().find(v => v.source_event_id === origin) || null;
                validationSelectionMode = selectedValidationRecord ? 'user' : 'manual';
                selectedValidationKey = validationKey(selectedValidationRecord);
                setTreatmentForm(ctx.patient.primeraLineaRegistrada);
                if (selectedValidationRecord) validationAppliedFields = visibleTreatmentFields();
                setTreatmentBaseline();
            } else if (rawValidationFlowActive) {
                ensureValidationUi();
                resolveValidationForCurrentContext();
                var selectedTreatment = selectedValidationRecord && selectedValidationRecord.validation_result === 'validated'
                    ? treatmentFromValidationRecord(selectedValidationRecord) : null;
                if (selectedTreatment) {
                    setTreatmentForm(selectedTreatment);
                    validationAppliedFields = visibleTreatmentFields();
                    originalValidatedFields = validationAppliedFields.slice();
                } else {
                    clearTreatmentForm();
                    validationAppliedFields = null;
                    originalValidatedFields = null;
                }
                setTreatmentBaseline();
            } else {
                var sourceTreatment = buildPrimaryTreatmentFromContext(ctx);
                setTreatmentForm(sourceTreatment);
                if (sourceTreatment.es_validado_farmacia && fv('fhPvFarmaco') && !getCurrentSnapshot()) {
                    originalValidatedFields = visibleTreatmentFields();
                }
                setTreatmentBaseline();
            }
            if (rawPatient && ctx.patient.firstVisitData) {
                var visit = ctx.patient.firstVisitData;
                F.setValue('fhPvFecha', visit.first_visit_date);
                F.setValue('fhPvInduccionRealizada', visit.induction_performed_status === 'yes' ? 'Sí' : (visit.induction_performed_status === 'no' ? 'No' : ''));
                F.setValue('fhPvEstratificacion', visit.stratification_level);
                F.setValue('fhPvProms', visit.baseline_proms_collection_status === 'yes' ? 'Sí' : (visit.baseline_proms_collection_status === 'no' ? 'No' : ''));
                F.setValue('fhPvNotas', visit.pharmacy_visit_notes);
            }
        } else {
            clearTreatmentForm();
        }
        if (rawValidationFlowActive) renderValidationAndTreatmentUi();
        if (!ctx.cip && !ctx.patient) F.insertNoCipBanner('fhPvNoCipBanner');
    }

    function inductionLabel(value) {
        return value === 'yes' ? 'Sí' : (value === 'no' ? 'No' : '');
    }

    function applyTratamientoValidado(ctx) {
        const container = document.getElementById('fhPvTratamientoGrid');
        if (!container) return;
        const treatmentHelper = getTreatmentHelper();
        const treatment = getCurrentPrimaryTreatment(ctx);
        F.clearChildren(container);
        if (!hasMeaningfulTreatment(treatment)) return;

        const summary = treatmentHelper && typeof treatmentHelper.buildTreatmentSummary === 'function'
            ? treatmentHelper.buildTreatmentSummary(treatment)
            : {
                titulo: treatment.farmaco_nombre || treatment.nombre_comercial || treatment.principio_activo || 'Tratamiento',
                subtitulo: [treatment.principio_activo, treatment.dosis_texto || treatment.presentacion, treatment.via, treatment.pauta].filter(Boolean).join(' · '),
                meta: []
            };

        const origen = treatment.source_type === 'CIMA' ? 'CIMA'
            : treatment.source_type === 'LOCAL' ? 'Local Especial'
            : treatment.source_type === 'LOCAL_PENDIENTE_DEMO' ? 'Demo/local pendiente'
            : (treatment.fuente || '—');
        const codigo = firstNonEmpty(treatment.codigo_nacional, treatment.nregistro, '—');
        const metaFlags = [];
        if (treatment.es_validado_farmacia) metaFlags.push('Validado');
        if (treatment.es_principal) metaFlags.push('Principal');
        if (treatment.selected_drug_id) metaFlags.push('Catálogo');
        if (pendingTreatmentReview) metaFlags.push('Revisión pendiente');
        const rawFlowPatient = activeViewPatient && activeViewPatient.__farmaciaRawPatient;
        const requestedInductionSource = rawValidationFlowActive
            ? (selectedValidationRecord ? selectedValidationRecord.requested_induction_status : '')
            : (ctx.patient && ctx.patient.__farmaciaRawPatient
                ? (ctx.patient.solicitud && ctx.patient.solicitud.requested_induction_status) || ctx.patient.induccion_solicitada
                : '');
        const validatedInductionSource = rawValidationFlowActive
            ? treatment.induccion
            : (ctx.patient && ctx.patient.__farmaciaRawPatient ? treatment.induccion : '');

        const fields = [
            { label: 'Tratamiento principal', value: summary.titulo || '—' },
            { label: 'Principio activo', value: treatment.principio_activo || '—' },
            { label: 'Presentación / dosis', value: treatment.dosis_texto || treatment.presentacion || '—' },
            { label: 'Vía', value: treatment.via || '—' },
            { label: 'Pauta / intervalo', value: treatment.pauta || '—' },
            { label: 'Inducción solicitada', value: rawValidationFlowActive
                ? (inductionLabel(requestedInductionSource) || 'No registrado')
                : (ctx.patient && ctx.patient.__farmaciaRawPatient
                    ? (inductionLabel(requestedInductionSource) || 'No registrado')
                    : '—') },
            { label: 'Inducción validada', value: rawValidationFlowActive
                ? (inductionLabel(validatedInductionSource) || (rawFlowPatient ? 'No registrado' : '—'))
                : (ctx.patient && ctx.patient.__farmaciaRawPatient
                    ? (inductionLabel(validatedInductionSource) || 'No registrado')
                    : '—') },
            { label: 'Relación terapéutica', value: treatment.tipo_relacion || '—' },
            { label: 'Origen catálogo', value: origen },
            { label: 'Código nacional / n.º registro', value: codigo },
            { label: 'Validación de origen', value: rawValidationFlowActive
                ? (selectedValidationRecord ? formatValidationRecord(selectedValidationRecord) : 'Sin validación vinculada')
                : '—' },
            { label: 'Resumen', value: summary.subtitulo || '—' },
            { label: 'Estado', value: metaFlags.length ? metaFlags.join(' · ') : '—' }
        ];
        // El formulario conserva los valores editables. El resumen completo queda
        // accesible sin duplicar la fila de edición y sin mezclar las inducciones.
        if (!container.closest?.('.fh-pv-r01')) {
            F.renderFields(container, fields);
            return;
        }
        const visibles = new Set(['Inducción solicitada', 'Inducción validada', 'Relación terapéutica',
            'Validación de origen', 'Estado']);
        const abierto = container.dataset.detalle === 'abierto';
        F.renderFields(container, fields.filter(item => visibles.has(item.label)));
        const detalle = document.createElement('details');
        const titulo = document.createElement('summary');
        titulo.textContent = 'Identificación del medicamento y resumen';
        const datos = document.createElement('div');
        datos.className = 'pv-identificacion';
        F.renderFields(datos, fields.filter(item => !visibles.has(item.label)));
        detalle.append(titulo, datos);
        detalle.open = abierto;
        detalle.addEventListener('toggle', () => {
            if (detalle.isConnected) container.dataset.detalle = detalle.open ? 'abierto' : 'cerrado';
        });
        container.append(detalle);
    }

    function fv(id) { const el = document.getElementById(id); return el ? (el.value || '').trim() : ''; }

    function populatePautaSelectPv(id, otroId) {
        var select = document.getElementById(id);
        var otro = document.getElementById(otroId);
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
            console.warn('[farmacia_primera_visita] FarmaciaPautasCatalog no disponible para poblar pautas.');
        }
        select.addEventListener('change', function () {
            if (otro) {
                otro.classList.toggle('hidden', select.value !== 'OTRO');
                if (select.value !== 'OTRO') otro.value = '';
            }
        });
    }

    function setPautaFromContext(value, treatment) {
        var select = document.getElementById('fhPvPauta');
        var otro = document.getElementById('fhPvPautaOtro');
        if (!select) return;
        var pautaObj = getTreatmentHelper().resolveDeclaredPauta(P, value, treatment && treatment.pauta_codigo, treatment && treatment.pauta_otro_texto);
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
            if (otro) {
                otro.value = '';
                otro.classList.add('hidden');
            }
        }
    }

    function getPautaLabelForExport() {
        var select = document.getElementById('fhPvPauta');
        var otro = document.getElementById('fhPvPautaOtro');
        if (!select || !select.value) return '';
        if (select.value === 'OTRO') return otro ? otro.value.trim() : '';
        var pauta = P && typeof P.getPautaByCodigo === 'function' ? P.getPautaByCodigo(select.value) : null;
        return P && typeof P.getLegacyPautaLabel === 'function' ? P.getLegacyPautaLabel(pauta) : select.value;
    }

    // ---- T12: DLQI data and functions ----

    var dlqi = window.FarmaciaPromsServicio.dlqi;
    var DLQI_QUESTIONS = dlqi.DLQI_QUESTIONS;
    var getDLQIAnswer = dlqi.getDLQIAnswer;

    function calculateDLQI() {
        var warning = document.getElementById('fhPvDlqiQ7Aviso');
        if (warning) warning.hidden = !pendingDlqiDetail();
        return dlqi.actualizar('fhPv');
    }

    function renderDLQI() {
        dlqi.pintar('fhPv', calculateDLQI);
        var followUp = document.querySelector('#fhPvDlqiQuestions .dlqi-card__followup');
        if (!followUp) return;
        var warning = document.createElement('p');
        warning.id = 'fhPvDlqiQ7Aviso';
        warning.className = 'nx-campo__ayuda';
        warning.setAttribute('role', 'status');
        warning.hidden = true;
        warning.textContent = 'Falta el detalle de la pregunta 7. Elige una opción para registrar la respuesta.';
        followUp.appendChild(warning);
    }

    // El «No» de la pregunta 7 aún no puntúa, pero ya es una respuesta en curso.
    function pendingDlqiDetail() {
        var trigger = document.querySelector('#fhPvDlqiQuestions input[data-dlqi-q7-trigger]:checked');
        return trigger && !document.querySelector('#fhPvDlqiQuestions input[name="dlqi_q7_b"]:checked') ? trigger : null;
    }

    function confirmFirstVisitPromsBeforeCopy() {
        var pending = pendingDlqiDetail();
        if (!pending) return true;
        if (!window.confirm('Falta el detalle de la pregunta 7 del DLQI. Aceptar descarta solo esta respuesta incompleta. Cancelar permite completarla.')) {
            document.querySelector('#fhPvDlqiQuestions input[name="dlqi_q7_b"]')?.focus();
            return false;
        }
        pending.checked = false;
        syncFirstVisitVisualState();
        saveFirstVisitSelection();
        return true;
    }

    function evaTouchedMarker(rangeId) {
        var id = rangeId + 'Registrado';
        var marker = document.getElementById(id);
        var range = document.getElementById(rangeId);
        if (!marker && range && range.parentNode && typeof range.parentNode.insertBefore === 'function' && typeof document.createElement === 'function') {
            marker = document.createElement('input');
            marker.type = 'hidden';
            marker.id = id;
            marker.value = '';
            range.parentNode.insertBefore(marker, range.nextSibling);
        }
        return marker || { value: '' };
    }

    function syncEvaTouchedFromMarkers() {
        evaDolorInteractedV2 = evaTouchedMarker('fhPvEvaDolorRange').value === '1';
        evaPruritoInteractedV2 = evaTouchedMarker('fhPvEvaPruritoRange').value === '1';
        evaGlobalInteractedV2 = evaTouchedMarker('fhPvEvaGlobalRange').value === '1';
    }

    function hasAnyDlqiAnswer() {
        return DLQI_QUESTIONS.some(function (q) { return !!getDLQIAnswer(q); });
    }

    function setupEVASliders() {
        document.querySelectorAll('input.eva-range').forEach(function (el) {
            globalThis.NexusCuestionarios.eva.configurar(el);
        });
        var dolorRange = document.getElementById('fhPvEvaDolorRange');
        var dolorValue = document.getElementById('fhPvEvaDolorValue');
        var pruritoRange = document.getElementById('fhPvEvaPruritoRange');
        var pruritoValue = document.getElementById('fhPvEvaPruritoValue');
        var globalRange = document.getElementById('fhPvEvaGlobalRange');
        var globalValue = document.getElementById('fhPvEvaGlobalValue');
        // Marcas ocultas «EVA tocada»: viajan en el borrador y sobreviven a F5 (#1104).
        evaTouchedMarker('fhPvEvaDolorRange');
        evaTouchedMarker('fhPvEvaPruritoRange');
        evaTouchedMarker('fhPvEvaGlobalRange');
        if (dolorRange && dolorValue) {
            dolorRange.addEventListener('input', function () {
                evaDolorInteractedV2 = true;
                evaTouchedMarker('fhPvEvaDolorRange').value = '1';
                dolorValue.textContent = this.value;
                recalcularRapid3EnPantalla();
            });
        }
        if (pruritoRange && pruritoValue) {
            pruritoRange.addEventListener('input', function () {
                evaPruritoInteractedV2 = true;
                evaTouchedMarker('fhPvEvaPruritoRange').value = '1';
                pruritoValue.textContent = this.value;
            });
        }
        if (globalRange && globalValue) {
            globalRange.addEventListener('input', function () {
                evaGlobalInteractedV2 = true;
                evaTouchedMarker('fhPvEvaGlobalRange').value = '1';
                globalValue.textContent = this.value;
                recalcularRapid3EnPantalla();
            });
        }
    }

    function syncFirstVisitVisualState() {
        paintPvCodigosPatologia();
        var promsSelect = document.getElementById('fhPvProms');
        var expanded = document.getElementById('fhPvPromsExpanded');
        var area = areaPromsPv();
        previousPromsContext = promsContext();
        var sinProms = !['reumatologia', 'dermatologia'].includes(area);
        if (promsSelect && expanded) {
            var promsCampo = promsSelect.closest ? promsSelect.closest('.nx-campo') : null;
            var aviso = document.getElementById('fhPvPromsAviso');
            if (sinProms) {
                if (promsSelect.value !== '') promsSelect.value = '';
                if (promsCampo) promsCampo.classList.add('hidden');
                expanded.classList.add('hidden');
                if (aviso) {
                    aviso.textContent = area === 'sin_servicio' ? 'Selecciona servicio e indicación para ver los cuestionarios.' :
                        'PROMs pendientes de definir para este servicio.';
                    aviso.hidden = false;
                    aviso.classList.remove('hidden');
                }
            } else {
                if (promsCampo) promsCampo.classList.remove('hidden');
                expanded.classList.toggle('hidden', promsSelect.value !== 'Sí');
                if (aviso) {
                    aviso.textContent = '';
                    aviso.hidden = true;
                    aviso.classList.add('hidden');
                }
            }
            var layoutArea = area;
            var dlqiBlock = document.getElementById('fhPvDlqiBlock');
            var rapidBlock = document.getElementById('fhPvRapid3Block');
            var pruritoGroup = promsGroup('fhPvEvaPruritoRange');
            var globalGroup = promsGroup('fhPvEvaGlobalRange');
            var titulo = document.getElementById('fhPvPromsTitulo');
            if (layoutArea === 'reumatologia') {
                if (dlqiBlock) dlqiBlock.classList.add('hidden');
                if (rapidBlock) rapidBlock.classList.remove('hidden');
                if (pruritoGroup) pruritoGroup.classList.add('hidden');
                if (globalGroup) globalGroup.classList.remove('hidden');
                if (titulo) titulo.textContent = 'PROMs — RAPID3 y EVA basal';
            } else {
                if (dlqiBlock) dlqiBlock.classList.remove('hidden');
                if (rapidBlock) rapidBlock.classList.add('hidden');
                if (pruritoGroup) pruritoGroup.classList.remove('hidden');
                if (globalGroup) globalGroup.classList.add('hidden');
                if (titulo) titulo.textContent = 'PROMs — DLQI y EVA basal';
            }
            var q7Followup = expanded.querySelector('.dlqi-card__followup');
            var q7Trigger = expanded.querySelector('input[data-dlqi-q7-trigger]:checked');
            if (q7Followup) q7Followup.classList.toggle('hidden', !q7Trigger);
            var dolorRange = document.getElementById('fhPvEvaDolorRange');
            var dolorValue = document.getElementById('fhPvEvaDolorValue');
            var pruritoRange = document.getElementById('fhPvEvaPruritoRange');
            var pruritoValue = document.getElementById('fhPvEvaPruritoValue');
            var globalRange = document.getElementById('fhPvEvaGlobalRange');
            var globalValue = document.getElementById('fhPvEvaGlobalValue');
            if (dolorRange && dolorValue) dolorValue.textContent = dolorRange.value;
            if (pruritoRange && pruritoValue) pruritoValue.textContent = pruritoRange.value;
            if (globalRange && globalValue) globalValue.textContent = globalRange.value;
            if (!sinProms && promsSelect.value === 'Sí') {
                calculateDLQI();
                recalcularRapid3EnPantalla();
            }
        }
        [['fhPvPauta', 'fhPvPautaOtro', 'OTRO'], ['fhPvServicio', 'fhPvServicioOtro', 'Otro'],
            ['fhPvPatologia', 'fhPvPatologiaOtro', 'Otra']].forEach(function (ids) {
                var select = document.getElementById(ids[0]);
                var other = document.getElementById(ids[1]);
                if (select && other) other.classList.toggle('hidden', select.value !== ids[2]);
            });
        applyTratamientoValidado(getCurrentContext());
    }

    function restoreBookProms(patient) {
        var visit = patient && patient.__farmaciaRawPatient && patient.firstVisitData;
        if (!visit || visit.baseline_proms_collection_status !== 'yes') return;
        var entries = visit.proms_json;
        if (typeof entries === 'string') {
            try { entries = JSON.parse(entries); } catch (error) { entries = []; }
        }
        var area = areaPromsPv();
        var reuma = area === 'reumatologia';
        if (!Array.isArray(entries) || (!reuma && area !== 'dermatologia')) return;
        var ranges = new Map([['EVA_DOLOR','Dolor'], reuma ? ['EVA_GLOBAL','Global'] : ['EVA_PRURITO','Prurito']]);
        entries.forEach(function (item) {
            if (!item || entries.filter(p => p && p.instrument === item.instrument).length !== 1) return;
            if (ranges.has(item.instrument) && item.complete === true && Number.isFinite(item.value)) {
                var id = 'fhPvEva' + ranges.get(item.instrument) + 'Range';
                var range = document.getElementById(id);
                if (!range || item.value < Number(range.min) || item.value > Number(range.max)) return;
                range.value = String(item.value);
                if (Number(range.value) === item.value) evaTouchedMarker(id).value = '1';
            }
            if (!Array.isArray(item.answers)) return;
            if (reuma && item.instrument === 'RAPID3' && ((item.complete === true && item.answers.length === 10) ||
                (item.complete === false && item.value === null && item.answeredCount === item.answers.length && item.answers.length > 0)) &&
                item.answers.every(a => a && typeof a.item === 'string' && /^[a-j]$/.test(a.item) && Number.isInteger(a.score) && a.score >= 0 && a.score <= 3) &&
                new Set(item.answers.map(a => a.item)).size === item.answers.length) {
                item.answers.forEach(a => F.setValue('fhPvMdhaq' + a.item.toUpperCase(), String(a.score)));
            }
            if (!reuma && item.instrument === 'DLQI') {
                if (item.instrumentVersion !== dlqi.version) {
                    var note = document.querySelector('#fhPvDlqiQuestions .dlqi-period');
                    if (note) note.textContent = 'DLQI previo de otra versión o sin identificar. Se conserva en el libro. Para la prueba R26 recoge las respuestas de nuevo.';
                    return;
                }
                DLQI_QUESTIONS.forEach(function (q) {
                    var answers = item.answers.filter(a => a && a.item === q.id);
                    if (answers.length !== 1) return;
                    var answer = answers[0];
                    var sub = q.special && String(answer.response).startsWith('No — ');
                    var name = 'dlqi_q' + q.id + (q.special ? (sub ? '_b' : '_a') : '');
                    var selected = Array.from(document.getElementsByName(name)).find(function (node) {
                        return node.getAttribute('data-dlqi-val') === String(answer.score) &&
                            (sub ? 'No — ' : '') + node.parentElement.textContent.trim() === answer.response;
                    });
                    if (!selected) return;
                    if (sub) document.querySelector('input[data-dlqi-q7-trigger]').checked = true;
                    selected.checked = true;
                });
            }
        });
        syncEvaTouchedFromMarkers();
        syncFirstVisitVisualState();
    }

    function setupPromsToggle() {
        var promsSelect = document.getElementById('fhPvProms');
        if (!promsSelect) return;
        promsSelect.addEventListener('change', function () {
            if (promsSelect.value !== 'Sí' && hasFirstVisitPromsData()) {
                if (window.confirm('Hay respuestas de los cuestionarios basales. Aceptar las descarta. Cancelar mantiene las respuestas y la recogida marcada como Sí.')) {
                    resetPromsAnswers();
                } else {
                    promsSelect.value = 'Sí';
                }
            }
            syncFirstVisitVisualState();
        });
        syncFirstVisitVisualState();
    }

    function getEVADolor() {
        var el = document.getElementById('fhPvEvaDolorValue');
        return el ? el.textContent : '—';
    }

    function getEVAPrurito() {
        var el = document.getElementById('fhPvEvaPruritoValue');
        return el ? el.textContent : '—';
    }
    function getEVAGlobal() {
        var el = document.getElementById('fhPvEvaGlobalValue');
        return el ? el.textContent : '—';
    }

    var previousPromsContext;
    function promsContext() {
        return [fv('fhPvServicio'), fv('fhPvPatologia'), fv('fhPvPatologiaOtro')];
    }

    function areaPromsPv() {
        var P = window.FarmaciaPromsServicio;
        var [service, indication, other] = promsContext();
        var area = P?.areaDeServicio?.(service) || 'sin_definir';
        if (area === 'sin_definir') return area;
        if (!service || !indication || (indication === 'Otra' && !other.trim())) return 'sin_servicio';
        return area;
    }

    function hasFirstVisitPromsData() {
        return hasAnyDlqiAnswer() || !!pendingDlqiDetail() || evaDolorInteractedV2 || evaPruritoInteractedV2 ||
            evaGlobalInteractedV2 || !!window.FarmaciaPromsServicio?.leerMdhaq?.('fhPv').length;
    }

    function changePromsContext(control, index) {
        if (!previousPromsContext || previousPromsContext[index] === control.value) return true;
        if (hasFirstVisitPromsData() && !window.confirm('El cambio de servicio o indicación borrará las respuestas de los cuestionarios. Cancela para revisarlas antes de cambiar. ¿Continuar?')) {
            control.value = previousPromsContext[index];
            return false;
        }
        resetPromsAnswers();
        var proms = document.getElementById('fhPvProms');
        if (proms) proms.value = '';
        return true;
    }

    function mdhaqWarning(legacy) {
        var answers = window.FarmaciaPromsServicio?.leerMdhaq?.('fhPv') || [];
        if (!answers.length) return '';
        if (legacy) return 'El formato antiguo no admite MDHAQ. Conserva las respuestas en JARA o usa la copia de continuidad.';
        if (getPromsBasal() !== 'Sí' || areaPromsPv() !== 'reumatologia') {
            return 'No se ha copiado la fila. Hay respuestas MDHAQ. Revisa el servicio y la recogida de PROM basales para conservarlas o descartarlas expresamente.';
        }
        return '';
    }

    function rapid3FromCurrentPv() {
        var P = window.FarmaciaPromsServicio;
        if (!P || typeof P.leerMdhaq !== 'function' || typeof P.calcularRapid3 !== 'function') {
            return { completo: false, total: null, categoria: '' };
        }
        return P.calcularRapid3(
            P.leerMdhaq('fhPv'),
            evaDolorInteractedV2 ? Number(fv('fhPvEvaDolorRange')) : null,
            evaGlobalInteractedV2 ? Number(fv('fhPvEvaGlobalRange')) : null
        );
    }

    function promsGroup(rangeId) {
        var range = document.getElementById(rangeId);
        return range && range.closest ? range.closest('.nx-campo') : null;
    }

    function recalcularRapid3EnPantalla() {
        var totalEl = document.getElementById('fhPvRapid3Total');
        var catEl = document.getElementById('fhPvRapid3Categoria');
        if (!totalEl) return;
        var rapid = rapid3FromCurrentPv();
        totalEl.textContent = rapid.completo ? rapid.total.toFixed(1) : '—';
        if (catEl) catEl.textContent = rapid.completo ? rapid.categoria : '';
    }

    function setupPromsServicioPv() {
        var P = window.FarmaciaPromsServicio;
        if (P && typeof P.pintarMdhaq === 'function') {
            P.pintarMdhaq(document.getElementById('fhPvMdhaqQuestions'), 'fhPv');
        }
        var mdhaq = document.getElementById('fhPvMdhaqQuestions');
        if (mdhaq && mdhaq.addEventListener) mdhaq.addEventListener('change', recalcularRapid3EnPantalla);
        var servicio = document.getElementById('fhPvServicio');
        if (servicio && servicio.addEventListener) {
            servicio.addEventListener('change', function () {
                syncFirstVisitVisualState();
            });
        }
    }


    function getDLQITotal() {
        var el = document.getElementById('fhPvDlqiTotal');
        return el && el.textContent !== '—' ? el.textContent : '';
    }

    function isPromsExpandedVisible() {
        var el = document.getElementById('fhPvPromsExpanded');
        return el && !el.classList.contains('hidden');
    }

    function getPromsBasal() {
        return fv('fhPvProms');
    }

    function getPrincipioActivo() {
        return getCurrentPrimaryTreatment().principio_activo || '';
    }

    function buildPVLines(clinicalOnly) {
        var treatment = getCurrentPrimaryTreatment();
        var pa = treatment.principio_activo || '';

        var lines = [];
        if (!clinicalOnly) {
            lines.push('=== INFORME DE PRIMERA VISITA FARMACIA ===');
            lines.push('Identificador demo: FH-PV-' + Date.now().toString(36).toUpperCase());
            lines.push('Fecha exportación: ' + new Date().toLocaleDateString('es-ES'));
            lines.push('');
        }
        lines.push('CIP: ' + (fv('fhPvCip') || '—'));
        lines.push('Servicio: ' + (currentValidationService() || '—'));
        lines.push('Patología: ' + (currentValidationPathology() || '—'));
        if (window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.textoCodigos === 'function') {
            var pvCodigosPatologia = window.FarmaciaCodigosPatologia.textoCodigos(fv('fhPvPatologia'));
            if (pvCodigosPatologia) lines.push(pvCodigosPatologia);
        }
        lines.push('Tratamiento de la primera visita: ' + (treatment.farmaco_nombre || treatment.nombre_comercial || '—'));
        lines.push('Principio activo: ' + (pa || '—'));
        lines.push('Presentación/dosis: ' + (treatment.dosis_texto || treatment.presentacion || '—'));
        lines.push('Vía: ' + (treatment.via || '—'));
        lines.push('Pauta: ' + (treatment.pauta || '—'));
        var meta = getSnapshotMetaForExport();
        if (meta) {
            lines.push('Código nacional: ' + (meta.codigo_nacional || '—'));
            lines.push('N.º registro: ' + (meta.nregistro || '—'));
            lines.push('Origen catálogo: ' + (meta.source_type || '—'));
            lines.push('ID fármaco seleccionado: ' + (meta.selected_drug_id || '—'));
        }
        lines.push('Inducción realizada: ' + (fv('fhPvInduccionRealizada') || '—'));
        lines.push('Estratificación: ' + (fv('fhPvEstratificacion') || '—'));
        lines.push('Profesional: ' + (firstVisitAuthor() || 'No consta'));
        lines.push('Fecha primera visita: ' + (fv('fhPvFecha') || 'No consta'));
        lines.push('PROM basal: ' + (fv('fhPvProms') || '—'));
        if (getPromsBasal() === 'Sí' && isPromsExpandedVisible()) {
            lines.push('');
            var promsArea = areaPromsPv();
            if (promsArea === 'reumatologia') {
                lines.push('--- PROMs RAPID3 detallado ---');
                var P = window.FarmaciaPromsServicio;
                var mdhaqAnswers = P && typeof P.leerMdhaq === 'function' ? P.leerMdhaq('fhPv') : [];
                mdhaqAnswers.forEach(function (answer) {
                    lines.push('MDHAQ ' + answer.item + ': ' + answer.score);
                });
                var rapid = rapid3FromCurrentPv();
                if (rapid.completo) {
                    lines.push('RAPID3 total: ' + rapid.total.toFixed(1) + '/30 (' + rapid.categoria + ')');
                } else {
                    lines.push('RAPID3: incompleto');
                }
                lines.push('');
                lines.push('--- PROMs EVA ---');
                lines.push('EVA Dolor: ' + (evaDolorInteractedV2 ? getEVADolor() + '/10' : 'sin registrar'));
                lines.push('EVA Global: ' + (evaGlobalInteractedV2 ? getEVAGlobal() + '/10' : 'sin registrar'));
            } else {
                lines.push('--- PROMs DLQI detallado · ' + dlqi.version + ' ---');
                var anyDlqi = 0;
                DLQI_QUESTIONS.forEach(function (q) {
                    var ans = getDLQIAnswer(q);
                    if (ans) {
                        anyDlqi += 1;
                        lines.push('DLQI Q' + q.id + ': ' + ans.score + ' (' + ans.text + ')');
                    }
                });
                if (!anyDlqi) {
                    lines.push('DLQI: sin respuestas registradas');
                } else if (anyDlqi < DLQI_QUESTIONS.length) {
                    lines.push('DLQI incompleto (' + anyDlqi + '/10 preguntas respondidas)');
                } else {
                    lines.push('DLQI total: ' + getDLQITotal() + '/30');
                    var interp = (document.getElementById('fhPvDlqiInterp') && document.getElementById('fhPvDlqiInterp').textContent || '').replace(/^ — /, '').trim();
                    if (interp) lines.push('DLQI versión de prueba: ' + interp);
                }
                lines.push('');
                lines.push('--- PROMs EVA ---');
                lines.push('EVA Dolor: ' + (evaDolorInteractedV2 ? getEVADolor() + '/10' : 'sin registrar'));
                lines.push('EVA Prurito: ' + (evaPruritoInteractedV2 ? getEVAPrurito() + '/10' : 'sin registrar'));
            }
        }
        lines.push('Observaciones: ' + (fv('fhPvNotas') || '—'));
        lines.push('');
        lines.push('=== FIN DEL INFORME ===');
        lines.push('Generado por: Hub Clínico Badajoz — Demo Farmacia v0.2');
        lines.push('ATENCIÓN: Datos sintéticos. No usar para decisiones clínicas reales.');
        return lines;
    }

    // La caja de búsqueda permite escribir otro CIP sin cargarlo aún.
    // Hasta resolver el cambio no se puede entregar la captura anterior.
    var manualCaptureCip = '';
    var searchedContext = null;
    var switchWarning = false;

    function pendingPatientSwitch() {
        var bound = activePatientCip || manualCaptureCip;
        return !!bound && normalizeCipForComparison(bound) !== normalizeCipForComparison(fv('fhPvCip'));
    }

    function syncPatientActions() {
        var pending = pendingPatientSwitch();
        var unsupported = window.FarmaciaAvisoServicio?.(document.getElementById('fhPvServicio'));
        document.querySelectorAll('[data-pv-captura]').forEach(function (section) {
            section.classList.toggle('hidden', pending);
        });
        ['fhPvExportTxt', 'fhPvExportCsv', 'fhPvExcelExportBtn'].forEach(function (id) {
            var control = document.getElementById(id);
            if (control) control.disabled = pending || (id === 'fhPvExcelExportBtn' && !!unsupported) || control.dataset?.bookReady === 'no' || control.dataset?.copying === 'yes';
        });
        if (switchWarning !== pending) {
            clearCipNotice();
            if (pending) showCipNotice('Pulsa Buscar para cambiar de paciente o recupera el CIP anterior antes de copiar la visita.', 'warning');
            switchWarning = pending;
        }
    }

    function editVisitCip(event) {
        if (event.type === 'change' && !activePatientCip && !manualCaptureCip) manualCaptureCip = fv('fhPvCip');
        if (pendingPatientSwitch()) event.stopPropagation();
        syncPatientActions();
    }

    function searchCIP() {
        var cipInput = document.getElementById('fhPvCip');
        if (!cipInput) return;
        var cip = cipInput.value.trim();
        if (!cip) return;

        var hasContext = !!activePatientCip || pendingPatientSwitch() || hasPatientBoundData();
        var decision = F.resolvePatientContextSwitch(activePatientCip, cip, hasContext);
        if (decision.action === 'same') {
            cipInput.value = activePatientCip || cip;
            return;
        }
        if (decision.action === 'confirm') {
            decision = F.resolvePatientContextSwitch(activePatientCip, cip, hasContext, (window.NexusConfirmarDescarte ? window.NexusConfirmarDescarte() : window.confirm(SWITCH_MESSAGE)));
        }
        if (decision.action === 'cancel') {
            cipInput.value = activePatientCip || manualCaptureCip;
            syncPatientActions();
            return;
        }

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
        clearCipNotice();
        switchWarning = false;
        originalValidatedFields = null;
        pvTransientProposal = null;
        searchedContext = { cip: cip, patient: patient };
        resetPatientContext(cip);
        manualCaptureCip = '';

        if (!patient) {
            activePatientCip = cip;
            if (hasContext) {
                // Solo después de aceptar el descarte. Sin soltar la sesión A
                // se rechaza el borrador manual B y F5 vuelve a abrir A.
                var runtime = window.FarmaciaPatientFlowRuntime;
                if (runtime?.getCurrentEnvelope?.()) runtime.clear();
                else {
                    runtime?.clearManualDraft?.('primera_visita');
                    window.FarmaciaPatientPointer?.clear?.();
                }
                saveFirstVisitSelection();
            }
            showDrugAutocomplete();
            showCipNotice('Paciente no encontrado en demo. Puede completar los datos manualmente.', 'warning');
            syncPatientActions();
            return;
        }

        applyContext({ cip: patient.cip, patient: patient });
        restoreBookProms(patient);
        syncFirstVisitVisualState();

        var C = getCatalog();
        if (C && C.clearSnapshot) C.clearSnapshot(firstVisitCatalogContext(patient.cip));
        applyTratamientoValidado({ patient: patient, cip: patient.cip });
        activePatientCip = patient.cip;

        showDrugAutocomplete();
        clearCipNotice();
        rememberStoredVisit();

        var banner = document.getElementById('fhPvNoCipBanner');
        if (banner) banner.parentNode.removeChild(banner);
        syncPatientActions();
    }

    function hasPatientBoundData() {
        var ids = ['fhPvServicio', 'fhPvPatologia', 'fhPvFarmaco', 'fhPvDosis', 'fhPvVia', 'fhPvNotas'];
        var proms = fv('fhPvProms');
        return ids.some(function (id) { return !!fv(id); }) || !!proms && proms !== 'No';
    }

    function resetPromsAnswers() {
        ['fhPvEvaDolorRange', 'fhPvEvaPruritoRange', 'fhPvEvaGlobalRange'].forEach(function (id) { var el = document.getElementById(id); if (el) el.value = '0'; });
        evaDolorInteractedV2 = false;
        evaPruritoInteractedV2 = false;
        evaGlobalInteractedV2 = false;
        evaTouchedMarker('fhPvEvaDolorRange').value = '';
        evaTouchedMarker('fhPvEvaPruritoRange').value = '';
        evaTouchedMarker('fhPvEvaGlobalRange').value = '';
        F.setText && F.setText('fhPvEvaDolorValue', '0');
        F.setText && F.setText('fhPvEvaPruritoValue', '0');
        F.setText && F.setText('fhPvEvaGlobalValue', '0');
        F.setText && F.setText('fhPvDlqiTotal', '—');
        F.setText && F.setText('fhPvDlqiInterp', '');
        F.setText && F.setText('fhPvRapid3Total', '—');
        F.setText && F.setText('fhPvRapid3Categoria', '');
        document.querySelectorAll('#fhPvMdhaqQuestions select').forEach(function (el) { el.value = ''; });
        document.querySelectorAll('#fhPvDlqiQuestions input').forEach(function (el) { el.checked = false; });
    }

    function resetPatientContext(requestedCip) {
        storedVisitAuthor = null;
        storedVisitText = null;
        resetValidationReviewState(null, '');
        pendingTreatmentReview = null;
        var ids = ['fhPvServicio', 'fhPvServicioOtro', 'fhPvPatologia', 'fhPvPatologiaOtro', 'fhPvFarmaco', 'fhPvDosis', 'fhPvPauta', 'fhPvPautaOtro', 'fhPvVia', 'fhPvFecha', 'fhPvInduccionRealizada', 'fhPvEstratificacion', 'fhPvProms', 'fhPvNotas'];
        ids.forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
        F.setValue('fhPvCip', requestedCip);
        window.__pvPopulatePatologia?.('');
        ['fhPvServicioOtro', 'fhPvPatologiaOtro', 'fhPvPautaOtro', 'fhPvPromsExpanded'].forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.add('hidden'); });
        resetPromsAnswers();
        syncFirstVisitVisualState();
        clearTreatmentForm();
        F.clearChildren(document.getElementById('fhPvTratamientoGrid'));
        clearDrugAutocompleteDropdown();
        var catalog = getCatalog();
        if (catalog && catalog.clearSnapshot && activePatientCip) catalog.clearSnapshot(firstVisitCatalogContext(activePatientCip));
    }

    function clearCipNotice() {
        var notice = document.getElementById('fhPvCipSearchNotice');
        if (notice) notice.parentNode.removeChild(notice);
    }

    function showCipNotice(msg, type) {
        var cipInput = document.getElementById('fhPvCip');
        if (!cipInput) return;
        var div = document.createElement('div');
        div.id = 'fhPvCipSearchNotice';
        div.className = 'notice-box notice-box--' + (type === 'warning' ? 'warning' : 'info');
        var icon = document.createElement('i');
        icon.className = type === 'warning' ? 'fas fa-exclamation-triangle' : 'fas fa-info-circle';
        icon.setAttribute('aria-hidden', 'true');
        div.appendChild(icon);
        div.appendChild(document.createTextNode(' ' + msg));
        var fg = cipInput.closest('.nx-campo');
        if (fg) fg.insertAdjacentElement('afterend', div);
    }

    function showDrugAutocomplete() {
        // Autocomplete integrado en campo fhPvFarmaco — siempre visible
    }

    function hideDrugAutocomplete() {
        // No aplica: autocomplete es el propio campo fhPvFarmaco
        clearDrugAutocompleteDropdown();
    }

    function getCatalog() {
        try { return window.FarmaciaCatalog; } catch (e) { return null; }
    }

    function clearDrugAutocompleteDropdown() {
        if (pvDrugAutocompleteClear) pvDrugAutocompleteClear();
    }

    /* Tramo 2b: elegir OTRO fármaco solo avisa cuando el profesional escribió
       dosis, vía o pauta; la propuesta del catálogo no es dato escrito. */
    function writtenTreatmentData(previous) {
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (!DrugAutocomplete || typeof DrugAutocomplete.hasWrittenData !== 'function') return false;
        return Boolean(DrugAutocomplete.hasWrittenData({
            dosis_texto: fv('fhPvDosis'),
            via: fv('fhPvVia'),
            pauta: fv('fhPvPauta')
        }, previous));
    }

    function confirmDrugReplacement(writtenData) {
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (!DrugAutocomplete || typeof DrugAutocomplete.confirmReplacement !== 'function') return true;
        return Boolean(DrugAutocomplete.confirmReplacement({ writtenData: writtenData }));
    }

    function selectDrugPV(drug) {
        var C = getCatalog();
        if (!C || !drug || (C.isConcreteCatalogSelection && !C.isConcreteCatalogSelection(drug))) return;
        var helper = getTreatmentHelper();
        var context = firstVisitCatalogContext();
        var contextValid = typeof C.snapshotContextKey !== 'function' || Boolean(C.snapshotContextKey(context));
        var contextualPrevious = contextValid && typeof C.getSnapshot === 'function' ? C.getSnapshot(context) : null;
        var previous = pvTransientProposal || contextualPrevious;
        var newName = firstNonEmpty(drug.display_name, drug.nombre_comercial, drug.principio_activo);
        var newIdentity = productIdentityKey(newName, drug);
        var farmacoInput = document.getElementById('fhPvFarmaco');
        var current = normalizePrimaryTreatment({
            paciente_cip: fv('fhPvCip'),
            farmaco_nombre: fv('fhPvFarmaco'),
            nombre_comercial: fv('fhPvFarmaco'),
            dosis_texto: fv('fhPvDosis'),
            presentacion: fv('fhPvDosis'),
            via: fv('fhPvVia'),
            pauta: getPautaLabelForExport(),
            pauta_codigo: fv('fhPvPauta'),
            pauta_otro_texto: fv('fhPvPauta') === 'OTRO' ? fv('fhPvPautaOtro') : '',
            tipo_relacion: resolvePrimaryRelation(getCurrentContext()),
            es_principal: true,
            fuente: 'primera_visita'
        }, { paciente_cip: fv('fhPvCip'), fuente: 'primera_visita' });

        var writtenData = writtenTreatmentData(previous);
        if (!confirmDrugReplacement(writtenData)) {
            if (farmacoInput) {
                farmacoInput.value = pvTransientProposal && pvTransientProposal.selected_name
                    ? pvTransientProposal.selected_name
                    : treatmentBaselineName || (contextualPrevious && (contextualPrevious.nombre_comercial || contextualPrevious.nombre_snapshot)) || '';
            }
            renderValidationAndTreatmentUi();
            saveFirstVisitSelection();
            return;
        }
        var identityChanged = !!treatmentBaselineIdentity && newIdentity !== treatmentBaselineIdentity;
        if (identityChanged) beginTreatmentReview('producto');
        if (identityChanged || writtenData) {
            current.dosis_texto = '';
            current.presentacion = '';
            current.via = '';
            current.pauta = '';
            current.pauta_label = '';
            current.pauta_codigo = '';
            current.pauta_otro_texto = '';
            current.pauta_intervalo_dias = null;
            current.pauta_unidad = '';
            if (document.getElementById('fhPvDosis')) document.getElementById('fhPvDosis').value = '';
            if (document.getElementById('fhPvVia')) document.getElementById('fhPvVia').value = '';
            setPautaFromContext('');
        }

        var reconciled = helper && typeof helper.reconcileCatalogSelection === 'function'
            ? helper.reconcileCatalogSelection(current, previous, drug, context.slot)
            : { values: buildPrimaryTreatmentFromSelection(drug), proposal_values: {} };
        var treatment = normalizePrimaryTreatment(assignObjects({}, current, reconciled.values, {
            paciente_cip: context.cip,
            pauta: getPautaLabelForExport(),
            fecha_inicio: current.fecha_inicio || '',
            tipo_relacion: identityChanged ? 'principal' : current.tipo_relacion,
            estado_linea: current.estado_linea,
            tipo_movimiento: current.tipo_movimiento,
            es_principal: current.es_principal,
            es_validado_farmacia: identityChanged ? false : current.es_validado_farmacia,
            fuente: 'primera_visita'
        }), { paciente_cip: context.cip, fuente: 'primera_visita' });
        if (identityChanged) {
            validationAppliedFields = null;
            originalValidatedFields = null;
        }
        setTreatmentForm(treatment);
        if (contextValid && typeof C.selectDrug === 'function') {
            C.selectDrug(assignObjects({}, drug, { nombre_comercial: fv('fhPvFarmaco') }), context, reconciled);
        }
        markProductProposalFromReconcile(reconciled);
        pvTransientProposal = {
            proposal_values: assignObjects({}, reconciled.proposal_values),
            selected_name: reconciled.values.farmaco_nombre || ''
        };
        // Una selección sin CIP no crea un snapshot clínico ni se incorpora al borrador.
        if (!contextValid) consultationByProposal.set(pvTransientProposal, {
            code: drug.codigo_nacional, registration: drug.nregistro
        });
        if (pendingTreatmentReview && !Object.keys(pendingTreatmentReview.fields).length) {
            pendingTreatmentReview = null;
        }
        if (identityChanged) {
            treatmentBaselineIdentity = newIdentity;
            treatmentBaselineName = fv('fhPvFarmaco');
            treatmentBaselineTreatment = cloneTreatment(getCurrentPrimaryTreatment());
        } else {
            setTreatmentBaseline();
        }
        renderValidationAndTreatmentUi();
        saveFirstVisitSelection();
    }

    function pvCatalogSurface() {
        var C = getCatalog();
        return {
            loaded: Boolean(C && C.loaded),
            search: function (query) { return C.search(query); },
            nivel: C ? C.nivel : 'nada',
            // Carga perezosa (#956): el widget puede pedir el respaldo
            // completo cuando la AEMPS no responde.
            // Solo si el catálogo sabe cargarlo; si no, el buscador pinta como antes.
            cargarRespaldo: C && typeof C.cargarRespaldo === 'function'
                ? function () { return C.cargarRespaldo(); }
                : undefined
        };
    }

    function initDrugAutocomplete() {
        document.getElementById('fhPvVerFicha')?.addEventListener('click', function () {
            const snap = exactVisibleSnapshotForCurrentName();
            const transient = !fv('fhPvCip') && pvTransientProposal?.selected_name === fv('fhPvFarmaco')
                ? consultationByProposal.get(pvTransientProposal) : null;
            const treatment = snap || transient ? null : getCurrentPrimaryTreatment();
            document.dispatchEvent(new CustomEvent('farmacia:consultar-ficha', {detail: {
                name: fv('fhPvFarmaco'),
                registration: snap ? snap.nregistro_snapshot : transient ? transient.registration : treatment.nregistro,
                code: snap ? snap.codigo_nacional_snapshot : transient ? transient.code : treatment.codigo_nacional
            }}));
        });
        var input = document.getElementById('fhPvFarmaco');
        if (!input) return;
        // Sin widget no se engancha nada (nada de una segunda copia de reserva).
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (DrugAutocomplete && typeof DrugAutocomplete.attach === 'function') {
            var attached = DrugAutocomplete.attach({
                input: input,
                dropdown: document.getElementById('fhPvAutocompleteDropdown'),
                getCatalog: pvCatalogSurface,
                onSelect: selectDrugPV
            });
            pvDrugAutocompleteClear = attached && typeof attached.clear === 'function' ? attached.clear : null;
        }

        var catalog = getCatalog();
        if (catalog) {
            catalog.autoLoad();
        }
    }

    function getSnapshotMetaForExport() {
        var treatment = getCurrentPrimaryTreatment();
        if (!treatment || !treatment.selected_drug_id) return null;
        return {
            codigo_nacional: treatment.codigo_nacional || '',
            nregistro: treatment.nregistro || '',
            source_type: treatment.source_type || '',
            selected_drug_id: treatment.selected_drug_id || ''
        };
    }

    function initCipSearch() {
        var cipInput = document.getElementById('fhPvCip');
        if (!cipInput) return;

        cipInput.addEventListener('keydown', function (event) {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            searchCIP();
        });

        var btn = document.getElementById('fhPvCipSearchBtn');
        if (btn) btn.addEventListener('click', searchCIP);
    }

    function initTreatmentFormEvents() {
        var farmaco = document.getElementById('fhPvFarmaco');
        if (farmaco) {
            // Actualizar antes de que el foco pase a Copiar. Si la tarjeta crece entre
            // pulsar y soltar el ratón, el botón deja de estar bajo el puntero.
            farmaco.addEventListener('input', function () {
                // La búsqueda todavía se puede cancelar. El cambio se confirma
                // al elegir una presentación o terminar la edición manual.
                if (treatmentBaselineIdentity && visibleProductIdentity() !== treatmentBaselineIdentity) {
                    // Retirar la atribución en cuanto empieza la búsqueda, sin
                    // adoptar la consulta como producto ni perder lo anterior.
                    renderValidationUi();
                    var grid = document.getElementById('fhPvTratamientoGrid');
                    if (grid) grid.textContent = 'Medicamento en edición. Revisa los datos al terminar la selección.';
                } else {
                    renderValidationAndTreatmentUi();
                }
            });
            farmaco.addEventListener('change', onPrimaryProductChange);
            // Al salir del campo aparece la revisión y desplaza los botones.
            // Mantener el foco hasta el clic. La copia finaliza la edición antes
            // de construir la salida, también si se activa con el teclado.
            ['fhPvExportTxt', 'fhPvExportCsv', 'fhPvExcelExportBtn'].forEach(function (id) {
                document.getElementById(id)?.addEventListener('mousedown', function (event) {
                    if (document.activeElement === farmaco && event.button === 0) event.preventDefault();
                });
            });
        }
        ['fhPvDosis', 'fhPvVia', 'fhPvPautaOtro'].forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            ['input', 'change'].forEach(function (type) {
                el.addEventListener(type, function () {
                    if (proposedTreatmentFields[id]) delete proposedTreatmentFields[id];
                    markPendingFieldEdited(id);
                    renderValidationAndTreatmentUi();
                });
            });
        });
        var pautaSelect = document.getElementById('fhPvPauta');
        if (pautaSelect) {
            pautaSelect.addEventListener('change', function () {
                markPendingFieldEdited('fhPvPauta');
                renderValidationAndTreatmentUi();
            });
        }
    }

    function initServicioPatologiaSync() {
        var servicioSelect = document.getElementById('fhPvServicio');
        var patologiaSelect = document.getElementById('fhPvPatologia');
        var patologiaOtro = document.getElementById('fhPvPatologiaOtro');
        var servicioOtro = document.getElementById('fhPvServicioOtro');
        if (!servicioSelect || !patologiaSelect) return;

        function populatePatologia(servicioValue) {
            F.populateSelect(patologiaSelect, F.indicacionesVisita[servicioValue] || []);
            if (patologiaOtro) {
                patologiaOtro.classList.add('hidden');
                patologiaOtro.value = '';
            }
            paintPvCodigosPatologia();
        }
        window.__pvPopulatePatologia = populatePatologia;

        servicioSelect.addEventListener('change', function () {
            if (!changePromsContext(this, 0)) return;
            var val = this.value;
            if (servicioOtro) {
                servicioOtro.classList.toggle('hidden', val !== 'Otro');
                if (val !== 'Otro') servicioOtro.value = '';
            }
            populatePatologia(val);
            handleValidationContextChange();
        });

        if (patologiaSelect) {
            patologiaSelect.addEventListener('change', function () {
                if (!changePromsContext(this, 1)) return;
                if (patologiaOtro) {
                    patologiaOtro.classList.toggle('hidden', this.value !== 'Otra');
                    if (this.value !== 'Otra') patologiaOtro.value = '';
                }
                paintPvCodigosPatologia();
                handleValidationContextChange();
                syncFirstVisitVisualState();
            });
        }

        if (patologiaOtro) patologiaOtro.addEventListener('change', function () {
            if (changePromsContext(this, 2)) {
                handleValidationContextChange();
                syncFirstVisitVisualState();
            }
        });
        return { populatePatologia: populatePatologia };
    }

    function normalizeCipForComparison(value) {
        return String(value == null ? '' : value).trim().toUpperCase();
    }

    function safeString(value) {
        return value === null || value === undefined ? '' : String(value);
    }

    function buildFirstVisitExcelExport() {
        var warning = mdhaqWarning(true);
        if (warning) return { canCopy: false, reason: warning };
        var cipVisible = fv('fhPvCip');
        if (!cipVisible) {
            return {
                canCopy: false,
                reason: 'Introduce un CIP antes de copiar la fila Excel FH.',
                rowObject: null,
                rowArray: null,
                sheetName: ''
            };
        }

        var canonicalVisibleCip = normalizeCipForComparison(cipVisible);
        var matchingPatient = null;
        /* F4.3: la verdad de export resuelve el CIP visible por la operación
           sync de coexistencia publicada en el seam (mismo outcome
           loaded/no-loaded que la consulta legacy; la clasificación V2 queda
           en la lectura async). Solicitado ≠ validado; sin inferencia. */
        var foundRead = F && typeof F.readPatientByCipSync === 'function' ? F.readPatientByCipSync(cipVisible) : null;
        var foundPatient = foundRead && foundRead.status === 'loaded' ? foundRead.patient : null;
        if (foundPatient && normalizeCipForComparison(foundPatient.cip) === canonicalVisibleCip) {
            matchingPatient = foundPatient;
        } else {
            var currentCtx = getCurrentContext();
            var contextPatient = currentCtx && currentCtx.patient;
            if (contextPatient && normalizeCipForComparison(contextPatient.cip) === canonicalVisibleCip) {
                matchingPatient = contextPatient;
            }
        }

        var serviceVisible = currentValidationService();
        var pathologyVisible = currentValidationPathology();
        var patient = {
            cip: cipVisible,
            servicio: serviceVisible,
            patologia: pathologyVisible,
            edad: matchingPatient && matchingPatient.edad != null ? matchingPatient.edad : '',
            sexo: matchingPatient && matchingPatient.sexo != null ? matchingPatient.sexo : ''
        };
        var treatment = getCurrentPrimaryTreatment({ cip: cipVisible, patient: patient });
        var promsActive = getPromsBasal() === 'Sí' && isPromsExpandedVisible();
        // Ausente ≠ 0 (#1104): DLQI solo con respuestas; EVA solo si se tocó.
        // DLQI solo existe como PROM de Dermatología (#1108).
        var dlqi = areaPromsPv() === 'dermatologia' && promsActive && hasAnyDlqiAnswer() ? safeString(getDLQITotal()) : '';
        var evaDolor = promsActive && evaDolorInteractedV2 ? safeString(getEVADolor()) : '';
        var visibleDate = fv('fhPvFecha');
        var notes = fv('fhPvNotas');
        var boundary = window.FarmaciaExportBoundary;
        var rowObject = null;
        var exportResult = boundary.buildRow({
            journey: 'primera_visita',
            patient: patient,
            opts: {
                visitaId: 'PV-' + Date.now().toString(36).toUpperCase(),
                lineaActual: treatment,
                fechaActo: visibleDate,
                proms: { morisky_green: '', haq: '', dlqi: dlqi, eva_dolor: evaDolor },
                demoFlag: true
            },
            servicio: serviceVisible,
            prepareContext: function (context) {
                context.obsSeguimiento = notes;
            },
            adjustRow: function (row) {
                row.patient_id = cipVisible;
                row.cip_demo_o_hash = cipVisible;
                row.fecha_nacimiento_o_edad = safeString(patient.edad);
                row.sexo = safeString(patient.sexo);
                row.servicio_origen = serviceVisible;
                row.patologia_indicacion = pathologyVisible;
                var codigosPatologia = window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.buscar === 'function'
                    ? window.FarmaciaCodigosPatologia.buscar(pathologyVisible)
                    : null;
                row.codigo_programa_ses = codigosPatologia ? codigosPatologia.ses : '';
                row.codigo_cie10 = codigosPatologia ? codigosPatologia.cie10 : '';
                row.fecha_acto = visibleDate;
                row.dlqi = dlqi;
                row.eva_dolor = evaDolor;
                row.observaciones_seguimiento = notes;
                rowObject = row;
            }
        });
        if (!exportResult.ok) {
            return {
                canCopy: false,
                reason: 'No se pudo construir la fila Excel FH: ' + exportResult.error.code + '.',
                rowObject: null,
                rowArray: null,
                sheetName: '',
                exportResult: exportResult
            };
        }
        return {
            canCopy: true,
            reason: '',
            rowObject: rowObject,
            rowArray: Array.from(exportResult.fields),
            sheetName: exportResult.meta.sheetName || 'hoja correspondiente',
            exportResult: exportResult
        };
    }

    function visibleSelectLabel(id) {
        var select = document.getElementById(id);
        if (!select || !select.value) return null;
        var option = select.options && select.options[select.selectedIndex];
        return option ? String(option.textContent || option.text || '').trim() || null : null;
    }

    function explicitV2Value(value) {
        if (value === null || value === undefined) return null;
        var text = String(value).trim();
        return text && text !== '—' && text !== 'No informado' ? text : null;
    }

    function exactVisibleCatalogSnapshotV2() {
        var catalog = getCatalog();
        var cip = fv('fhPvCip');
        var visibleName = fv('fhPvFarmaco');
        if (!catalog || !cip || !visibleName || typeof catalog.getSnapshot !== 'function') return null;
        var expectedContext = { slot: 'primera_visita.tratamiento', cip: cip };
        var snapshot = catalog.getSnapshot(expectedContext);
        if (!snapshot || !snapshot.context) return null;
        if (snapshot.context.slot !== expectedContext.slot || normalizeCipForComparison(snapshot.context.cip) !== normalizeCipForComparison(cip)) return null;
        var snapshotName = explicitV2Value(snapshot.nombre_snapshot || snapshot.nombre_comercial);
        return snapshotName === visibleName ? snapshot : null;
    }

    function buildFirstVisitPromsV2() {
        var adapter = window.FarmaciaExportV2FirstVisitAdapter;
        var status = adapter.normalizeTriState(fv('fhPvProms'));
        if (status !== 'yes') return null;
        var area = areaPromsPv();
        if (!['dermatologia', 'reumatologia'].includes(area)) return null;
        var proms = [];
        if (area === 'reumatologia') {
            var P = window.FarmaciaPromsServicio;
            var mdhaqAnswers = P && typeof P.leerMdhaq === 'function' ? P.leerMdhaq('fhPv') : [];
            var rapid = rapid3FromCurrentPv();
            if (!rapid.completo && mdhaqAnswers.length) {
                proms.push({ instrument: 'RAPID3', value: null, complete: false,
                    answeredCount: mdhaqAnswers.length, answers: mdhaqAnswers });
            } else if (rapid.completo) {
                proms.push({ instrument: 'RAPID3', value: rapid.total, complete: true, answeredCount: 10, answers: mdhaqAnswers });
            }
            if (evaDolorInteractedV2) {
                proms.push({ instrument: 'EVA_DOLOR', value: Number(fv('fhPvEvaDolorRange')), complete: true, answeredCount: 1, answers: null });
            }
            if (evaGlobalInteractedV2) {
                proms.push({ instrument: 'EVA_GLOBAL', value: Number(fv('fhPvEvaGlobalRange')), complete: true, answeredCount: 1, answers: null });
            }
            return proms;
        }
        var medida = dlqi.leer();
        if (medida.answeredCount) proms.push(medida);
        if (evaDolorInteractedV2) {
            proms.push({ instrument: 'EVA_DOLOR', value: Number(fv('fhPvEvaDolorRange')), complete: true, answeredCount: 1, answers: null });
        }
        if (evaPruritoInteractedV2) {
            proms.push({ instrument: 'EVA_PRURITO', value: Number(fv('fhPvEvaPruritoRange')), complete: true, answeredCount: 1, answers: null });
        }
        return proms;
    }

    function buildFirstVisitVisibleLineV2(lineContext) {
        if (!lineContext || Object.prototype.toString.call(lineContext) !== '[object Object]' || Array.isArray(lineContext)) {
            throw new Error('Primera Visita v2 requiere exactamente un lineContext para la línea visible.');
        }
        var allowedLineContext = ['rowKey', 'treatmentId', 'lineId', 'lineRole', 'isPrimaryLine', 'lineStatusAtEvent', 'activeAtEvent'];
        var unknownLineContext = Object.keys(lineContext).filter(function (field) { return allowedLineContext.indexOf(field) === -1; });
        if (unknownLineContext.length) throw new Error('lineContext contiene campos no admitidos: ' + unknownLineContext.join(', ') + '.');
        var visiblePresentationDose = explicitV2Value(fv('fhPvDosis'));
        var snapshot = exactVisibleCatalogSnapshotV2();
        var activeValidation = validationAttributionActive() ? selectedValidationRecord : null;
        var snapshotPresentation = snapshot ? explicitV2Value(snapshot.presentacion_snapshot) : null;
        var isExactPresentation = Boolean(snapshotPresentation && visiblePresentationDose === snapshotPresentation);
        var scheduleCode = explicitV2Value(fv('fhPvPauta'));
        if (scheduleCode === 'OTRO' && !fv('fhPvPautaOtro')) scheduleCode = null;
        return {
            rowKey: lineContext.rowKey,
            treatmentId: lineContext.treatmentId,
            lineId: lineContext.lineId,
            lineRole: lineContext.lineRole,
            isPrimaryLine: lineContext.isPrimaryLine,
            lineStatusAtEvent: lineContext.lineStatusAtEvent,
            activeAtEvent: lineContext.activeAtEvent,
            drugName: explicitV2Value(fv('fhPvFarmaco')),
            activeIngredient: snapshot
                ? explicitV2Value(snapshot.principio_activo_snapshot)
                : (activeValidation ? explicitV2Value(activeValidation.validated_active_ingredient) : null),
            presentation: isExactPresentation ? snapshotPresentation : null,
            doseText: visiblePresentationDose && !isExactPresentation ? visiblePresentationDose : null,
            route: explicitV2Value(fv('fhPvVia')),
            scheduleCode: scheduleCode,
            scheduleLabel: scheduleCode ? explicitV2Value(visibleSelectLabel('fhPvPauta')) : null,
            scheduleOtherText: scheduleCode === 'OTRO' ? explicitV2Value(fv('fhPvPautaOtro')) : null,
            selectedDrugId: snapshot
                ? explicitV2Value(snapshot.selected_drug_id || snapshot.drug_id)
                : (activeValidation ? explicitV2Value(activeValidation.validated_selected_drug_id) : null),
            catalogSource: snapshot
                ? explicitV2Value(snapshot.source_type)
                : (activeValidation ? explicitV2Value(activeValidation.validated_catalog_source) : null),
            nationalCode: snapshot
                ? explicitV2Value(snapshot.codigo_nacional_snapshot)
                : (activeValidation ? explicitV2Value(activeValidation.validated_national_code) : null),
            registrationNumber: snapshot
                ? explicitV2Value(snapshot.nregistro_snapshot)
                : (activeValidation ? explicitV2Value(activeValidation.validated_registration_number) : null)
        };
    }

    function buildFirstVisitV2Input(technicalContext) {
        if (!technicalContext || Object.prototype.toString.call(technicalContext) !== '[object Object]' || Array.isArray(technicalContext)) {
            throw new Error('Primera Visita v2 requiere contexto técnico explícito.');
        }
        if (!Object.prototype.hasOwnProperty.call(technicalContext, 'lineContext') || !technicalContext.lineContext || Array.isArray(technicalContext.lineContext)) {
            throw new Error('Primera Visita v2 requiere exactamente un lineContext; no se admiten cero ni múltiples líneas DOM.');
        }
        var allowedTechnicalContext = ['eventId', 'sourceEventId', 'firstVisitId', 'patientId', 'occurredAt', 'recordedAt', 'demoFlag', 'eventStatus', 'hospitalCode', 'professionalRef', 'identifierSystem', 'lineContext'];
        var unknownTechnicalContext = Object.keys(technicalContext).filter(function (field) { return allowedTechnicalContext.indexOf(field) === -1; });
        if (unknownTechnicalContext.length) throw new Error('El contexto técnico de Primera Visita v2 contiene campos no admitidos: ' + unknownTechnicalContext.join(', ') + '.');
        var technical = {};
        ['eventId', 'sourceEventId', 'firstVisitId', 'patientId', 'occurredAt', 'recordedAt', 'demoFlag', 'eventStatus', 'hospitalCode', 'professionalRef', 'identifierSystem'].forEach(function (field) {
            if (Object.prototype.hasOwnProperty.call(technicalContext, field)) technical[field] = technicalContext[field];
        });
        var adapter = window.FarmaciaExportV2FirstVisitAdapter;
        var visiblePathologyLabel = explicitV2Value(currentValidationPathology());
        /* #1033: los códigos salen de la tabla fija con la patología visible;
           sin frontera cargada o fuera de la tabla quedan null. */
        var pathologyCodes = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.pathologyCodes === 'function'
            ? window.FarmaciaExportBoundary.pathologyCodes(visiblePathologyLabel, {})
            : null;
        /* #1119: el nombre real sale del paciente leído por el CIP que se
           exporta; sin frontera o sin nombre real queda null. */
        var exportedCip = explicitV2Value(fv('fhPvCip'));
        var exportedRead = F && typeof F.readPatientByCipSync === 'function' ? F.readPatientByCipSync(exportedCip) : null;
        var exportedPatient = exportedRead && exportedRead.status === 'loaded' ? exportedRead.patient : null;
        if (!exportedPatient) {
            var exportedContext = getCurrentContext();
            exportedPatient = exportedContext && exportedContext.patient ? exportedContext.patient : null;
        }
        var patientNameValue = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.patientName === 'function'
            ? window.FarmaciaExportBoundary.patientName(exportedPatient, exportedCip)
            : null;
        return {
            technical: technical,
            context: {
                identifierValue: explicitV2Value(fv('fhPvCip')),
                serviceCode: null,
                serviceLabel: explicitV2Value(currentValidationService()),
                pathologyCode: pathologyCodes ? pathologyCodes.pathologyCode : null,
                pathologyCie10Code: pathologyCodes ? pathologyCodes.pathologyCie10Code : null,
                pathologyLabel: visiblePathologyLabel,
                patientName: patientNameValue,
                professionalDisplay: explicitV2Value(firstVisitAuthor())
            },
            visit: {
                firstVisitDate: explicitV2Value(fv('fhPvFecha')),
                inductionPerformedStatus: adapter.normalizeTriState(fv('fhPvInduccionRealizada')),
                stratificationLevel: explicitV2Value(fv('fhPvEstratificacion')),
                baselinePromsCollectionStatus: adapter.normalizeTriState(fv('fhPvProms')),
                pharmacyVisitNotes: explicitV2Value(fv('fhPvNotas'))
            },
            proms: buildFirstVisitPromsV2(),
            lines: [buildFirstVisitVisibleLineV2(technicalContext.lineContext)]
        };
    }

    function buildFirstVisitV2Projection(technicalContext) {
        var warning = mdhaqWarning(false);
        if (warning) throw new FirstVisitV2ContextError('MDHAQ_INCOMPLETE', warning);
        var adapter = window.FarmaciaExportV2FirstVisitAdapter;
        if (!adapter) throw new FirstVisitV2ContextError('V2_ADAPTER_UNAVAILABLE', 'FarmaciaExportV2FirstVisitAdapter no está disponible.');
        return adapter.buildFirstVisitProjection(buildFirstVisitV2Input(technicalContext));
    }

    function FirstVisitV2ContextError(code, message, details) {
        this.name = 'FarmaciaPrimeraVisitaV2ContextError';
        this.code = code;
        this.message = message;
        this.details = details || null;
    }
    FirstVisitV2ContextError.prototype = Object.create(Error.prototype);
    FirstVisitV2ContextError.prototype.constructor = FirstVisitV2ContextError;

    function getFirstVisitV2TechnicalContext() {
        var visibleCip = explicitV2Value(fv('fhPvCip')) || '';
        if (pendingPatientSwitch()) {
            throw new FirstVisitV2ContextError('V2_CONTEXT_STALE', 'El CIP visible no coincide con el paciente activo en Primera Visita.');
        }
        var provider = window.FarmaciaExportV2TechnicalContext;
        if (!provider || provider.PROVIDER_VERSION !== '1.0.0-draft.1' || typeof provider.getContext !== 'function') {
            throw new FirstVisitV2ContextError('V2_CONTEXT_PROVIDER_UNAVAILABLE', 'El proveedor de contexto técnico v2 no está disponible.');
        }
        var context = provider.getContext('firstVisit', visibleCip);
        if (!context) throw new FirstVisitV2ContextError('V2_CONTEXT_UNAVAILABLE', 'No existe contexto técnico sintético de Primera Visita para el CIP visible.');
        var required = ['eventId', 'sourceEventId', 'firstVisitId', 'patientId', 'occurredAt', 'recordedAt', 'demoFlag', 'eventStatus'];
        var lineRequired = ['rowKey', 'treatmentId', 'lineId', 'lineRole', 'isPrimaryLine', 'lineStatusAtEvent', 'activeAtEvent'];
        var missing = required.filter(function (field) {
            return !Object.prototype.hasOwnProperty.call(context, field) || (field === 'demoFlag' ? context[field] !== true : typeof context[field] !== 'string' || !context[field]);
        });
        if (!context.lineContext || Object.prototype.toString.call(context.lineContext) !== '[object Object]' || Array.isArray(context.lineContext)) {
            missing.push('lineContext');
        } else {
            lineRequired.forEach(function (field) {
                if (!Object.prototype.hasOwnProperty.call(context.lineContext, field) || (field === 'isPrimaryLine' || field === 'activeAtEvent' ? typeof context.lineContext[field] !== 'boolean' : typeof context.lineContext[field] !== 'string' || !context.lineContext[field])) missing.push('lineContext.' + field);
            });
        }
        if (missing.length) throw new FirstVisitV2ContextError('V2_CONTEXT_INCOMPLETE', 'El contexto técnico de Primera Visita está incompleto.', { fields: missing });
        return context;
    }

    function buildFirstVisitV2ProjectionFromCurrentContext() {
        return buildFirstVisitV2Projection(getFirstVisitV2TechnicalContext());
    }


    async function copyFirstVisitV2TsvExact(tsv) {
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

    window.FarmaciaPrimeraVisita = {
        buildPrimaryTreatmentFromContext: buildPrimaryTreatmentFromContext,
        buildPrimaryTreatmentFromSelection: buildPrimaryTreatmentFromSelection,
        buildFirstVisitExcelExport: buildFirstVisitExcelExport,
        buildFirstVisitV2Input: buildFirstVisitV2Input,
        buildFirstVisitV2Projection: buildFirstVisitV2Projection,
        getFirstVisitV2TechnicalContext: getFirstVisitV2TechnicalContext,
        buildFirstVisitV2ProjectionFromCurrentContext: buildFirstVisitV2ProjectionFromCurrentContext,
        buildFirstVisitPromsV2: buildFirstVisitPromsV2,
        buildFirstVisitVisibleLineV2: buildFirstVisitVisibleLineV2,
        getCurrentPrimaryTreatment: getCurrentPrimaryTreatment,
        searchCIP: searchCIP,
        initDrugAutocomplete: initDrugAutocomplete,
        setActivePatientCip: function (cip) { activePatientCip = cip || ''; }
    };

    // FH-UX-02. Mantener los controles, sus eventos y las reglas de visibilidad de R29.
    function montarPrimeraVisita() {
        const main = document.querySelector?.('main.farmacia-paciente--primera');
        if (!main?.querySelector?.('#fhPvCip') || main.classList.contains('fh-pv-r01')) return;
        const sheet = document.createElement('link');
        sheet.rel = 'stylesheet';
        sheet.href = 'css/farmacia_primera_visita.css?v=624ed8d77fcb';
        document.head.append(sheet);
        main.classList.add('fh-pv-r01');
        const find = selector => main.querySelector(selector);
        const title = document.createElement('span');
        title.textContent = 'de Farmacia';
        find('h1').replaceChildren('Primera visita ', title);
        find('.nx-cabecera__ruta').textContent = 'Farmacia Hospitalaria';
        find('.nx-cabecera__texto').textContent = 'Busca el CIP para recuperar una validación o registrar una primera visita.';
        const demo = find('[data-solo-demo]');
        if (demo) main.append(demo);

        const paciente = find('#fhPvCip').closest('.nx-formulario');
        paciente.classList.add('pv-paciente');
        find('#fhPvCip').placeholder = 'Buscar CIP';
        paciente.after(find('#fhPvCodigosPatologia'));
        const tratamiento = find('#fhPvFarmaco').closest('.nx-tarjeta');
        tratamiento.classList.add('pv-tratamiento');
        find('#fhPvFarmaco').placeholder = 'Buscar en el catálogo';

        const fila = find('#fhPvFecha').closest('.nx-formulario');
        fila.classList.add('pv-acto');
        const registro = fila.closest('.nx-tarjeta');
        registro.querySelector('h2').textContent = 'Registro de la visita';
        const acceso = registro.querySelector('a[href*="hub-estratificacionCMO"]');
        if (acceso) {
            const acciones = acceso.closest('.nx-acciones');
            registro.querySelector('header').append(acceso);
            if (acciones && !acciones.childElementCount) acciones.remove();
        }
        const proms = find('#fhPvProms').closest('.nx-campo');
        const grupo = proms.parentElement;
        fila.append(proms);
        if (!grupo.childElementCount) grupo.remove();
        const excel = find('#fhPvExcelExportBtn');
        excel.classList.replace('nx-boton--secundario', 'nx-boton--principal');
        excel.closest('.nx-acciones').classList.add('pv-salidas');
    }

    document.addEventListener('DOMContentLoaded', async () => {
        montarPrimeraVisita();
        /* F4.3: lectura del paciente vía la operación async publicada
           (facade/contrato V2 → sesión → coexistencia legacy dentro del
           seam). */
        const ctx = F && typeof F.readPatientContext === 'function' ? await F.readPatientContext() : {};

        if (!ctx.patient) {
            var draftAtLoad = window.FarmaciaPatientFlowRuntime && typeof window.FarmaciaPatientFlowRuntime.getPageDraft === 'function'
                ? window.FarmaciaPatientFlowRuntime.getPageDraft('primera_visita') : null;
            var keepReviewSnapshot = draftAtLoad && normalizeCipForComparison(draftAtLoad.cip) === normalizeCipForComparison(ctx.cip);
            var C = window.FarmaciaCatalog;
            if (!keepReviewSnapshot && C && C.clearSnapshot && ctx.cip) C.clearSnapshot(firstVisitCatalogContext(ctx.cip));
        }

        populatePautaSelectPv('fhPvPauta', 'fhPvPautaOtro');
        var servicioSync = initServicioPatologiaSync();
        document.getElementById('fhPvServicio')?.addEventListener('change', syncPatientActions);
        applyContext(ctx);
        activePatientCip = ctx.patient ? (ctx.patient.cip || ctx.cip || '') : (ctx.cip || '');
        var v2Cip = document.getElementById('fhPvCip');
        if (v2Cip) {
            v2Cip.addEventListener('input', editVisitCip);
            v2Cip.addEventListener('change', editVisitCip);
        }
        applyTratamientoValidado(ctx);
        renderDLQI();
        setupPromsServicioPv();
        setupEVASliders();
        setupPromsToggle();
        restoreBookProms(ctx.patient);
        rememberStoredVisit();
        syncPatientActions();
        initCipSearch();
        window.FarmaciaContinuidad?.bind({ first:true, cip:() => fv('fhPvCip'), date:() => fv('fhPvFecha'),
            ready:() => !pendingPatientSwitch() && fv('fhPvFecha') && fv('fhPvFarmaco').trim(),
            observations:cip => {
                const read = F.readPatientByCipSync?.(cip);
                const patient = read?.status === 'loaded' ? read.patient : getCurrentContext()?.patient;
                const extra = {estado_registro:'completado'};
                if (patient && normalizeCipForComparison(patient.cip) === normalizeCipForComparison(cip)) {
                    extra.fecha_nacimiento_o_edad = patient.edad;
                    extra.sexo = patient.sexo;
                    if (validationAttributionActive()) extra.validacion_origen_fh = selectedValidationRecord.source_event_id;
                }
                return extra;
            },
            beforeCopy:beforeFirstVisitCopy,
            build:buildFirstVisitV2Projection, copy:copyFirstVisitV2TsvExact });
        initDrugAutocomplete();
        initTreatmentFormEvents();

        showDrugAutocomplete();

        const exportTxt = document.getElementById('fhPvExportTxt');
        if (exportTxt) exportTxt.addEventListener('click', () => {
            if (pendingPatientSwitch()) return;
            if (!beforeFirstVisitCopy()) return;
            F.copyTextToClipboard(buildPVLines().join('\n'), 'Texto JARA copiado al portapapeles.');
        });

        const exportCsv = document.getElementById('fhPvExportCsv');
        if (exportCsv) exportCsv.addEventListener('click', () => {
            if (!beforeFirstVisitCopy()) return;
            var treatment = getCurrentPrimaryTreatment();
            var dlqiTotalExport = (getPromsBasal() === 'Sí' && isPromsExpandedVisible() && hasAnyDlqiAnswer()) ? getDLQITotal() : '';
            var dlqiInterpExport = dlqiTotalExport && (getPromsBasal() === 'Sí' && isPromsExpandedVisible()) ? (document.getElementById('fhPvDlqiInterp') && document.getElementById('fhPvDlqiInterp').textContent || '').replace(/^ — /, '').trim() : '';
            var evaDolorExport = (getPromsBasal() === 'Sí' && isPromsExpandedVisible() && evaDolorInteractedV2) ? getEVADolor() : '';
            var evaPruritoExport = (getPromsBasal() === 'Sí' && isPromsExpandedVisible() && evaPruritoInteractedV2) ? getEVAPrurito() : '';
            var meta = getSnapshotMetaForExport();
            var rows = [
                ['ID', 'FechaExportacion', 'CIP', 'Servicio', 'Patologia', 'TratamientoPrimeraVisita', 'PrincipioActivo', 'PresentacionDosis', 'Pauta', 'PautaCodigo', 'PautaLabel', 'PautaIntervaloDias', 'PautaUnidad', 'PautaOtroTexto', 'Via', 'CodigoNacional', 'NRegistro', 'OrigenCatalogo', 'SelectedDrugId', 'FechaPrimeraVisita', 'InduccionRealizada', 'PROMBasal', 'DLQITotal', 'DLQIInterpretacion', 'EVADolor', 'EVAPrurito', 'Observaciones'],
                ['FH-PV-' + Date.now().toString(36).toUpperCase(), new Date().toLocaleDateString('es-ES'), fv('fhPvCip') || '—', currentValidationService() || '—', currentValidationPathology() || '—', treatment.farmaco_nombre || treatment.nombre_comercial || '—', treatment.principio_activo || '—', treatment.dosis_texto || treatment.presentacion || '—', treatment.pauta || '—', treatment.pauta_codigo || '—', treatment.pauta_label || '—', treatment.pauta_intervalo_dias != null ? treatment.pauta_intervalo_dias : '—', treatment.pauta_unidad || '—', treatment.pauta_otro_texto || '—', treatment.via || '—', (meta && meta.codigo_nacional) || '—', (meta && meta.nregistro) || '—', (meta && meta.source_type) || '—', (meta && meta.selected_drug_id) || '—', fv('fhPvFecha') || '—', fv('fhPvInduccionRealizada') || '—', fv('fhPvProms') || '—', dlqiTotalExport || '—', dlqiInterpExport || '—', evaDolorExport || '—', evaPruritoExport || '—', fv('fhPvNotas') || '—']
            ];
            const csv = rows.map(function (row) {
                return row.map(function (cell) {
                    return '"' + String(cell).replace(/"/g, '""') + '"';
                }).join(',');
            }).join('\n');
            F.downloadFile('primeras_visitas_FH_' + new Date().toISOString().slice(0, 10) + '.csv', csv, 'text/csv;charset=utf-8');
        });
        var runtime = window.FarmaciaPatientFlowRuntime;
        var draftScope = document.querySelector('main.nx-marco__contenido');
        if (runtime && draftScope) {
            var draft = runtime.getPageDraft && runtime.getPageDraft('primera_visita');
            var draftCip = draft && draft.controls && draft.controls.fhPvCip;
            var manualDraft = draft && draft.manual === true;
            var compatible = !draft || (manualDraft
                ? ((!draftCip || normalizeCipForComparison(draftCip.value) === normalizeCipForComparison(draft.cip)) &&
                    (!activePatientCip || normalizeCipForComparison(activePatientCip) === normalizeCipForComparison(draft.cip)))
                : (normalizeCipForComparison(draft.cip) === normalizeCipForComparison(activePatientCip) &&
                    (!draftCip || normalizeCipForComparison(draftCip.value) === normalizeCipForComparison(activePatientCip))));
            var firstVisitDraftHooks = {
                save: function (currentDraft) {
                    currentDraft.firstVisitDraftState = firstVisitDraftState(currentDraft);
                },
                beforeRestore: function (restoringDraft) {
                    // La lista de indicaciones depende del servicio. Reconstruirla antes de
                    // restaurar la selección evita perder el contexto de los cuestionarios.
                    if (restoringDraft && servicioSync && restoringDraft.controls?.fhPvServicio) {
                        servicioSync.populatePatologia(restoringDraft.controls.fhPvServicio.value);
                    }
                },
                afterRestore: function (restoredDraft) {
                    if (restoredDraft && restoredDraft.manual === true && !activePatientCip) {
                        activePatientCip = restoredDraft.cip || fv('fhPvCip') || '';
                    }
                    var baselineRestored = restoreFirstVisitDraftState(restoredDraft);
                    syncEvaTouchedFromMarkers();
                    if (!baselineRestored) setTreatmentBaseline();
                    renderValidationAndTreatmentUi();
                    syncFirstVisitVisualState();
                }
            };
            var restored = false;
            if (compatible) restored = runtime.restorePageDraft('primera_visita', draftScope, firstVisitDraftHooks);
            else showCipNotice('Se ha omitido un borrador de otro CIP.', 'warning');
            if (!restored) {
                syncEvaTouchedFromMarkers();
                setTreatmentBaseline();
                renderValidationAndTreatmentUi();
                syncFirstVisitVisualState();
            }
            runtime.bindPageDraft('primera_visita', draftScope, firstVisitDraftHooks);
            // Elegir una presentación o resolver una revisión cambia varios campos
            // sin emitir input. Guardar la decisión completa, no el texto de búsqueda.
            saveFirstVisitSelection = function () {
                runtime.savePageDraft('primera_visita', draftScope, firstVisitDraftHooks);
            };
            syncPatientActions();
        }
    });
})();
