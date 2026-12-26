'use strict';

(function () {
    const F = window.FarmaciaDemo;
    var P = window.FarmaciaPautasCatalog;
    // Tramo 2b: el buscador es el widget común; aquí solo se guarda su clear y
    // la última propuesta del catálogo (lo propuesto no es dato escrito).
    var pvDrugAutocompleteClear = null;
    var pvTransientProposal = null;
    var activePatientCip = '';
    var evaDolorInteractedV2 = false;
    var evaPruritoInteractedV2 = false;
    var evaGlobalInteractedV2 = false;
    var SWITCH_MESSAGE = 'Vas a cambiar de paciente. Se limpiarán los datos no guardados de esta pantalla. ¿Quieres continuar?';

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

    /* F4.3: los consumidores sync de la página (búsqueda de CIP y verdad de
       export, contratos publicados síncronos) leen por la operación sync
       publicada en el seam; la lectura async V2 (readPatientContext) resuelve
       el contexto de la página durante la carga. Sin lookup directo de
       población en el coordinador. */
    function getCurrentContext() {
        try {
            return F && typeof F.readQueryContextSync === 'function' ? F.readQueryContextSync() : {};
        } catch (e) {
            return {};
        }
    }

    function getCurrentSnapshot() {
        var catalog = getCatalog();
        if (!catalog) return null;
        return catalog.getSnapshot ? catalog.getSnapshot(firstVisitCatalogContext()) : null;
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
        setPautaFromContext(treatment.pauta || treatment.pauta_label || treatment.pauta_otro_texto || '');
    }

    function clearTreatmentForm() {
        ['fhPvFarmaco', 'fhPvDosis', 'fhPvVia'].forEach(function (id) {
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
        /* PV-001 (#482): el registro propio del paciente sólo alimenta la
           construcción del tratamiento primario cuando existe evidencia
           explícita de validación (o el camino V2/raw con su propio
           tratamientoValidado). Requested-only (p.ej. paciente pending) deja
           los datos terapéuticos vacíos: no hay promoción ni prehidratación. */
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
            fecha_inicio: fv('fhPvFecha') || '',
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
            fecha_inicio: fv('fhPvFecha') || '',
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

    function getCurrentPrimaryTreatment(ctx) {
        var sourceCtx = ctx || getCurrentContext() || {};
        var snapshot = getCurrentSnapshot();
        var relation = resolvePrimaryRelation(sourceCtx);
        var treatment = buildPrimaryTreatmentFromContext(sourceCtx);
        if (!hasMeaningfulTreatment(treatment)) {
            treatment = normalizePrimaryTreatment({
                paciente_cip: firstNonEmpty(fv('fhPvCip'), sourceCtx.cip, sourceCtx.patient && sourceCtx.patient.cip),
                tipo_relacion: relation,
                es_principal: true,
                es_validado_farmacia: relation === 'validado',
                fuente: 'primera_visita'
            }, {
                paciente_cip: firstNonEmpty(fv('fhPvCip'), sourceCtx.cip, sourceCtx.patient && sourceCtx.patient.cip),
                fuente: 'primera_visita'
            });
        }
        treatment = normalizePrimaryTreatment(assignObjects({}, treatment, {
            paciente_cip: firstNonEmpty(fv('fhPvCip'), treatment.paciente_cip, sourceCtx.cip, sourceCtx.patient && sourceCtx.patient.cip),
            farmaco_nombre: firstNonEmpty(fv('fhPvFarmaco'), treatment.farmaco_nombre, treatment.nombre_comercial),
            nombre_comercial: firstNonEmpty(fv('fhPvFarmaco'), treatment.nombre_comercial),
            principio_activo: firstNonEmpty(treatment.principio_activo),
            dosis_texto: firstNonEmpty(fv('fhPvDosis'), treatment.dosis_texto, treatment.presentacion),
            presentacion: firstNonEmpty(fv('fhPvDosis'), treatment.presentacion, treatment.dosis_texto),
            via: firstNonEmpty(fv('fhPvVia'), treatment.via),
            pauta: firstNonEmpty(getPautaLabelForExport(), treatment.pauta, treatment.pauta_label),
            tipo_relacion: relation,
            es_principal: true,
            es_validado_farmacia: relation === 'validado',
            fuente: 'primera_visita'
        }), {
            paciente_cip: firstNonEmpty(fv('fhPvCip'), treatment.paciente_cip, sourceCtx.cip, sourceCtx.patient && sourceCtx.patient.cip),
            fuente: 'primera_visita'
        });
        return treatment;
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

    function applyContext(ctx) {
        F.setValue('fhPvCip', ctx.cip);
        var servicioVal = ctx.servicio || ctx.patient?.servicio || '';
        F.setValue('fhPvServicio', servicioVal);
        if (servicioVal && window.__pvPopulatePatologia) {
            window.__pvPopulatePatologia(servicioVal);
        }
        F.setValue('fhPvPatologia', ctx.patologia || ctx.patient?.patologia);
        paintPvCodigosPatologia();
        if (ctx.patient) {
            var rawPatient = ctx.patient.__farmaciaRawPatient;
            F.setValue('fhPvFechaValidacion', ctx.patient.fechaSolicitud);
            var requestedInduction = ctx.patient.solicitud && ctx.patient.solicitud.requested_induction_status;
            if (requestedInduction === undefined || requestedInduction === null || requestedInduction === '') {
                requestedInduction = ctx.patient.induccion_solicitada;
            }
            F.setValue('fhPvInduccionSolicitada', rawPatient
                ? (requestedInduction === 'yes' ? 'Sí' : (requestedInduction === 'no' ? 'No' : ''))
                : (ctx.patient.estado === 'pending' ? 'Pendiente de confirmar' : 'No'));
            F.setValue('fhPvAnalitica', ctx.patient.analitica);
            setTreatmentForm(buildPrimaryTreatmentFromContext(ctx));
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

        const fields = [
            { label: 'Tratamiento principal', value: summary.titulo || '—' },
            { label: 'Principio activo', value: treatment.principio_activo || '—' },
            { label: 'Presentación / dosis', value: treatment.dosis_texto || treatment.presentacion || '—' },
            { label: 'Vía', value: treatment.via || '—' },
            { label: 'Pauta / intervalo', value: treatment.pauta || '—' },
            { label: 'Inducción solicitada', value: ctx.patient && ctx.patient.__farmaciaRawPatient
                ? (inductionLabel(ctx.patient.solicitud && ctx.patient.solicitud.requested_induction_status)
                    || inductionLabel(ctx.patient.induccion_solicitada) || 'No registrado')
                : '—' },
            { label: 'Inducción validada', value: ctx.patient && ctx.patient.__farmaciaRawPatient
                ? (inductionLabel(treatment.induccion) || 'No registrado')
                : '—' },
            { label: 'Relación terapéutica', value: treatment.tipo_relacion || '—' },
            { label: 'Origen catálogo', value: origen },
            { label: 'Código nacional / n.º registro', value: codigo },
            { label: 'Resumen', value: summary.subtitulo || '—' },
            { label: 'Estado', value: metaFlags.length ? metaFlags.join(' · ') : '—' }
        ];
        F.renderFields(container, fields);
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

    function setPautaFromContext(value) {
        var select = document.getElementById('fhPvPauta');
        var otro = document.getElementById('fhPvPautaOtro');
        if (!select) return;
        var pautaObj = P && typeof P.normalizePautaLabel === 'function' ? P.normalizePautaLabel(value) : null;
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

    function getPautaObjectForExport() {
        var select = document.getElementById('fhPvPauta');
        var otro = document.getElementById('fhPvPautaOtro');
        if (!select || !select.value) return null;
        if (select.value === 'OTRO') {
            if (!(P && typeof P.getPautaByCodigo === 'function')) return null;
            var otroObj = P.getPautaByCodigo('OTRO');
            if (!otroObj) return null;
            var cloned = JSON.parse(JSON.stringify(otroObj));
            cloned.pauta_otro_texto = otro ? otro.value.trim() : '';
            return cloned;
        }
        return P && typeof P.getPautaByCodigo === 'function' ? P.getPautaByCodigo(select.value) : null;
    }

    // ---- T12: DLQI data and functions ----

    var DLQI_QUESTIONS = [
        { id: 1, text: 'Durante los últimos 7 días, ¿ha tenido la piel irritada, con picor, dolor o escozor?' },
        { id: 2, text: 'Durante los últimos 7 días, ¿se ha sentido incómodo/a o avergonzado/a por tener problemas en la piel?' },
        { id: 3, text: 'Durante los últimos 7 días, ¿han interferido sus problemas de piel en las actividades de compras o de cuidado de su casa o jardín?', sinRelacion: true },
        { id: 4, text: 'Durante los últimos 7 días, ¿han influido sus problemas de piel en la elección de la ropa que lleva?', sinRelacion: true },
        { id: 5, text: 'Durante los últimos 7 días, ¿han afectado sus problemas de piel a sus actividades sociales o de ocio?', sinRelacion: true },
        { id: 6, text: 'Durante los últimos 7 días, ¿le ha sido difícil practicar algún deporte a causa de sus problemas de piel?', sinRelacion: true },
        { id: 7, text: 'Durante los últimos 7 días, ¿sus problemas de piel le han impedido totalmente trabajar o estudiar?', special: true },
        { id: 8, text: 'Durante los últimos 7 días, ¿han interferido sus problemas de piel en su relación con su pareja, amigos o familiares?', sinRelacion: true },
        { id: 9, text: 'Durante los últimos 7 días, ¿le ha resultado difícil ir a la cama o dormir a causa de sus problemas de piel?', sinRelacion: true },
        { id: 10, text: 'Durante los últimos 7 días, ¿el tratamiento para su problemas de piel le ha causado problemas en su casa o le ha resultado molesto?', sinRelacion: true }
    ];

    var DLQI_STANDARD_OPTIONS = [
        { label: 'Mucho', value: 3 },
        { label: 'Bastante', value: 2 },
        { label: 'Un poco', value: 1 },
        { label: 'Nada', value: 0 }
    ];

    var DLQI_OPTIONS_WITH_NR = [
        { label: 'Mucho', value: 3 },
        { label: 'Bastante', value: 2 },
        { label: 'Un poco', value: 1 },
        { label: 'Nada', value: 0 },
        { label: 'Sin relación', value: 0, idToken: 'NR' }
    ];

    var DLQI_Q7_FOLLOWUP = [
        { label: 'Bastante', value: 2 },
        { label: 'Un poco', value: 1 },
        { label: 'Nada', value: 0 },
        { label: 'Sin relación', value: 0, idToken: 'NR' }
    ];

    function getDLQIInterpretation(total) {
        if (total <= 1) return 'Sin efecto sobre la calidad de vida';
        if (total <= 5) return 'Efecto leve sobre la calidad de vida';
        if (total <= 10) return 'Efecto moderado sobre la calidad de vida';
        if (total <= 20) return 'Efecto muy importante sobre la calidad de vida';
        return 'Efecto extremadamente importante sobre la calidad de vida';
    }

    function getDLQIAnswer(q) {
        if (q.special) {
            var aRadio = document.querySelector('input[name="dlqi_q7_a"]:checked');
            if (aRadio) {
                if (aRadio.getAttribute('data-dlqi-val') !== null) {
                    return { score: aRadio.getAttribute('data-dlqi-val'), text: 'Sí' };
                }
                var bRadio = document.querySelector('input[name="dlqi_q7_b"]:checked');
                if (bRadio) {
                    var bLabel = (bRadio.parentElement.textContent || '').trim();
                    return { score: bRadio.getAttribute('data-dlqi-val'), text: 'No — ' + bLabel };
                }
            }
        } else {
            var radio = document.querySelector('input[name="dlqi_q' + q.id + '"]:checked');
            if (radio) {
                var label = (radio.parentElement.textContent || '').trim();
                return { score: radio.getAttribute('data-dlqi-val'), text: label };
            }
        }
        return null;
    }

    function calculateDLQI() {
        var total = 0;
        var answered = 0;
        DLQI_QUESTIONS.forEach(function (q) {
            if (q.special) {
                var aRadio = document.querySelector('input[name="dlqi_q7_a"]:checked');
                if (aRadio) {
                    var val = aRadio.getAttribute('data-dlqi-val');
                    if (val !== null) {
                        total += parseInt(val, 10);
                        answered++;
                    } else {
                        var bRadio = document.querySelector('input[name="dlqi_q7_b"]:checked');
                        if (bRadio && bRadio.getAttribute('data-dlqi-val') !== null) {
                            total += parseInt(bRadio.getAttribute('data-dlqi-val'), 10);
                            answered++;
                        }
                    }
                }
            } else {
                var radio = document.querySelector('input[name="dlqi_q' + q.id + '"]:checked');
                if (radio) {
                    total += parseInt(radio.getAttribute('data-dlqi-val'), 10);
                    answered++;
                }
            }
        });
        var totalEl = document.getElementById('fhPvDlqiTotal');
        var interpEl = document.getElementById('fhPvDlqiInterp');
        if (totalEl) totalEl.textContent = String(total);
        if (interpEl) {
            interpEl.textContent = answered === DLQI_QUESTIONS.length
                ? ' — ' + getDLQIInterpretation(total)
                : ' — (responda todas las preguntas para ver la interpretación)';
        }
        return total;
    }

    function handleDLQIChange(e) {
        if (e.target.hasAttribute('data-dlqi-q7-trigger')) {
            var card = e.target.closest('.dlqi-card');
            if (card) {
                var followUp = card.querySelector('.dlqi-card__followup');
                if (followUp) {
                    followUp.classList.toggle('hidden');
                    if (followUp.classList.contains('hidden')) {
                        var radios = followUp.querySelectorAll('input[type="radio"]');
                        for (var i = 0; i < radios.length; i++) radios[i].checked = false;
                    }
                }
            }
        }
        calculateDLQI();
    }

    function createDLQIOption(qId, suffix, label, value, isQ7Trigger, idToken) {
        var wrapper = document.createElement('label');
        wrapper.className = 'dlqi-option';
        var input = document.createElement('input');
        input.type = 'radio';
        input.name = 'dlqi_q' + qId + (suffix ? '_' + suffix : '');
        input.id = 'fhPvDlqiQ' + qId + (suffix ? suffix.toUpperCase() : '') + 'V' + (value === null ? 'trigger' : String(value) + (idToken || ''));
        input.setAttribute('data-dlqi-q', String(qId));
        if (typeof value === 'number') input.setAttribute('data-dlqi-val', String(value));
        if (isQ7Trigger) input.setAttribute('data-dlqi-q7-trigger', '');
        input.addEventListener('change', handleDLQIChange);
        wrapper.appendChild(input);
        wrapper.appendChild(document.createTextNode(' ' + label));
        return wrapper;
    }

    function renderDLQI() {
        var container = document.getElementById('fhPvDlqiQuestions');
        if (!container) return;
        F.clearChildren(container);

        var periodHeader = document.createElement('div');
        periodHeader.className = 'dlqi-period';
        periodHeader.textContent = 'DURANTE LOS ÚLTIMOS 7 DÍAS';
        container.appendChild(periodHeader);

        DLQI_QUESTIONS.forEach(function (q) {
            var card = document.createElement('div');
            card.className = 'dlqi-card';
            var qText = document.createElement('div');
            qText.className = 'dlqi-card__question';
            qText.textContent = q.id + '. ' + q.text;
            card.appendChild(qText);
            var optionsRow = document.createElement('div');
            optionsRow.className = 'dlqi-card__options';
            if (q.special) {
                optionsRow.appendChild(createDLQIOption(7, 'a', 'Sí', 3, false));
                optionsRow.appendChild(createDLQIOption(7, 'a', 'No', null, true));
                card.appendChild(optionsRow);
                var followUp = document.createElement('div');
                followUp.className = 'dlqi-card__followup hidden';
                var fuLabel = document.createElement('span');
                fuLabel.className = 'dlqi-card__followup-label';
                fuLabel.textContent = 'Durante los últimos 7 días, ¿le han molestado sus problemas de piel en su trabajo o en sus estudios?';
                followUp.appendChild(fuLabel);
                var fuOptions = document.createElement('div');
                fuOptions.className = 'dlqi-card__options dlqi-card__options--followup';
                DLQI_Q7_FOLLOWUP.forEach(function (opt) {
                    fuOptions.appendChild(createDLQIOption(7, 'b', opt.label, opt.value, false, opt.idToken));
                });
                followUp.appendChild(fuOptions);
                card.appendChild(followUp);
            } else {
                var opts = q.sinRelacion ? DLQI_OPTIONS_WITH_NR : DLQI_STANDARD_OPTIONS;
                opts.forEach(function (opt) {
                    optionsRow.appendChild(createDLQIOption(q.id, null, opt.label, opt.value, false, opt.idToken));
                });
                card.appendChild(optionsRow);
            }
            container.appendChild(card);
        });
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
        var promsSelect = document.getElementById('fhPvProms');
        var expanded = document.getElementById('fhPvPromsExpanded');
        var area = areaPromsPv();
        // Sin servicio: los PROMs de siempre (como Dermatología). #1108
        var sinProms = area === 'sin_definir';
        if (promsSelect && expanded) {
            var promsCampo = promsSelect.closest ? promsSelect.closest('.nx-campo') : null;
            var aviso = document.getElementById('fhPvPromsAviso');
            if (sinProms) {
                if (promsSelect.value !== '') promsSelect.value = '';
                if (promsCampo) promsCampo.classList.add('hidden');
                expanded.classList.add('hidden');
                if (aviso) {
                    aviso.textContent = 'PROMs pendientes de definir para este servicio.';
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
            var layoutArea = area === 'sin_servicio' ? 'dermatologia' : area;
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

    function setupPromsToggle() {
        var promsSelect = document.getElementById('fhPvProms');
        if (!promsSelect) return;
        promsSelect.addEventListener('change', syncFirstVisitVisualState);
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

    function areaPromsPv() {
        var P = window.FarmaciaPromsServicio;
        return P && typeof P.areaDeServicio === 'function' ? P.areaDeServicio(fv('fhPvServicio')) : 'dermatologia';
    }

    function areaPromsPvExport() {
        var area = areaPromsPv();
        return area === 'sin_servicio' ? 'dermatologia' : area;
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
        return el ? el.textContent : '—';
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

    function buildPVLines() {
        var treatment = getCurrentPrimaryTreatment();
        var pa = treatment.principio_activo || '';

        var lines = [];
        lines.push('=== INFORME DE PRIMERA VISITA FARMACIA ===');
        lines.push('Identificador demo: FH-PV-' + Date.now().toString(36).toUpperCase());
        lines.push('Fecha exportación: ' + new Date().toLocaleDateString('es-ES'));
        lines.push('');
        lines.push('CIP: ' + (fv('fhPvCip') || '—'));
        lines.push('Servicio: ' + (fv('fhPvServicio') || '—'));
        lines.push('Patología: ' + (fv('fhPvPatologia') || '—'));
        if (window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.textoCodigos === 'function') {
            var pvCodigosPatologia = window.FarmaciaCodigosPatologia.textoCodigos(fv('fhPvPatologia'));
            if (pvCodigosPatologia) lines.push(pvCodigosPatologia);
        }
        lines.push('Tratamiento validado: ' + (treatment.farmaco_nombre || treatment.nombre_comercial || '—'));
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
        lines.push('Fecha primera visita: ' + (fv('fhPvFecha') || '—'));
        lines.push('PROM basal: ' + (fv('fhPvProms') || '—'));
        if (getPromsBasal() === 'Sí' && isPromsExpandedVisible()) {
            lines.push('');
            var promsArea = areaPromsPvExport();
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
                lines.push('--- PROMs DLQI detallado ---');
                var anyDlqi = false;
                DLQI_QUESTIONS.forEach(function (q) {
                    var ans = getDLQIAnswer(q);
                    if (ans) {
                        anyDlqi = true;
                        lines.push('DLQI Q' + q.id + ': ' + ans.score + ' (' + ans.text + ')');
                    }
                });
                if (!anyDlqi) {
                    lines.push('DLQI: sin respuestas registradas');
                } else {
                    lines.push('DLQI total: ' + getDLQITotal() + '/30');
                    var interp = (document.getElementById('fhPvDlqiInterp') && document.getElementById('fhPvDlqiInterp').textContent || '').replace(/^ — /, '').trim();
                    if (interp) lines.push('DLQI interpretación: ' + interp);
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

    function searchCIP() {
        var cipInput = document.getElementById('fhPvCip');
        if (!cipInput) return;
        var cip = cipInput.value.trim();
        if (!cip) return;

        var hasContext = !!activePatientCip || hasPatientBoundData();
        var decision = F.resolvePatientContextSwitch(activePatientCip, cip, hasContext);
        if (decision.action === 'same') {
            cipInput.value = activePatientCip || cip;
            updateFirstVisitV2ExportAvailability();
            return;
        }
        if (decision.action === 'confirm') {
            decision = F.resolvePatientContextSwitch(activePatientCip, cip, hasContext, window.confirm(SWITCH_MESSAGE));
        }
        if (decision.action === 'cancel') {
            cipInput.value = activePatientCip;
            updateFirstVisitV2ExportAvailability();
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
        resetPatientContext(cip);

        if (!patient) {
            activePatientCip = cip;
            showDrugAutocomplete();
            showCipNotice('Paciente no encontrado en demo. Puede completar los datos manualmente.', 'warning');
            updateFirstVisitV2ExportAvailability();
            return;
        }

        applyContext({ cip: patient.cip, patient: patient });

        var C = getCatalog();
        if (C && C.clearSnapshot) C.clearSnapshot(firstVisitCatalogContext(patient.cip));
        applyTratamientoValidado({ patient: patient, cip: patient.cip });
        activePatientCip = patient.cip;

        showDrugAutocomplete();
        clearCipNotice();

        var banner = document.getElementById('fhPvNoCipBanner');
        if (banner) banner.parentNode.removeChild(banner);
        updateFirstVisitV2ExportAvailability();
    }

    function hasPatientBoundData() {
        var ids = ['fhPvServicio', 'fhPvPatologia', 'fhPvFarmaco', 'fhPvDosis', 'fhPvVia', 'fhPvNotas'];
        var proms = fv('fhPvProms');
        return ids.some(function (id) { return !!fv(id); }) || !!proms && proms !== 'No';
    }

    function resetPatientContext(requestedCip) {
        var ids = ['fhPvServicio', 'fhPvServicioOtro', 'fhPvPatologia', 'fhPvPatologiaOtro', 'fhPvFechaValidacion', 'fhPvInduccionSolicitada', 'fhPvAnalitica', 'fhPvFarmaco', 'fhPvDosis', 'fhPvPauta', 'fhPvPautaOtro', 'fhPvVia', 'fhPvFecha', 'fhPvInduccionRealizada', 'fhPvEstratificacion', 'fhPvProms', 'fhPvNotas'];
        ids.forEach(function (id) { var el = document.getElementById(id); if (el) el.value = ''; });
        F.setValue('fhPvCip', requestedCip);
        ['fhPvServicioOtro', 'fhPvPatologiaOtro', 'fhPvPautaOtro', 'fhPvPromsExpanded'].forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.add('hidden'); });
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
        var current = normalizePrimaryTreatment({
            paciente_cip: fv('fhPvCip'),
            farmaco_nombre: fv('fhPvFarmaco'),
            nombre_comercial: fv('fhPvFarmaco'),
            dosis_texto: fv('fhPvDosis'),
            presentacion: fv('fhPvDosis'),
            via: fv('fhPvVia'),
            pauta: getPautaLabelForExport(),
            tipo_relacion: resolvePrimaryRelation(getCurrentContext()),
            es_principal: true,
            fuente: 'primera_visita'
        }, { paciente_cip: fv('fhPvCip'), fuente: 'primera_visita' });

        var writtenData = writtenTreatmentData(previous);
        if (!confirmDrugReplacement(writtenData)) {
            // Rechazo: nada cambia, tampoco la identidad visible que la
            // búsqueda había sobrescrito con lo tecleado.
            var farmacoInput = document.getElementById('fhPvFarmaco');
            if (farmacoInput) {
                farmacoInput.value = pvTransientProposal && pvTransientProposal.selected_name
                    ? pvTransientProposal.selected_name
                    : (contextualPrevious && (contextualPrevious.nombre_comercial || contextualPrevious.nombre_snapshot)) || '';
            }
            return;
        }
        if (writtenData) {
            // Reemplazo aceptado: lo escrito se borra antes de reconciliar, de
            // modo que solo queda la propuesta del catálogo y la pauta vacía.
            current.dosis_texto = '';
            current.presentacion = '';
            current.via = '';
            current.pauta = '';
            current.pauta_label = '';
            current.pauta_codigo = '';
            current.pauta_otro_texto = '';
            current.pauta_intervalo_dias = null;
            current.pauta_unidad = '';
            setPautaFromContext('');
        }

        var reconciled = helper && typeof helper.reconcileCatalogSelection === 'function'
            ? helper.reconcileCatalogSelection(current, previous, drug, context.slot)
            : { values: buildPrimaryTreatmentFromSelection(drug), proposal_values: {} };
        var treatment = normalizePrimaryTreatment(assignObjects({}, current, reconciled.values, {
            paciente_cip: context.cip,
            pauta: getPautaLabelForExport(),
            fecha_inicio: fv('fhPvFecha') || current.fecha_inicio || '',
            tipo_relacion: current.tipo_relacion,
            estado_linea: current.estado_linea,
            tipo_movimiento: current.tipo_movimiento,
            es_principal: current.es_principal,
            es_validado_farmacia: current.es_validado_farmacia,
            fuente: 'primera_visita'
        }), { paciente_cip: context.cip, fuente: 'primera_visita' });
        setTreatmentForm(treatment);
        applyTratamientoValidado(getCurrentContext());
        if (contextValid && typeof C.selectDrug === 'function') {
            C.selectDrug(assignObjects({}, drug, { nombre_comercial: fv('fhPvFarmaco') }), context, reconciled);
        }
        pvTransientProposal = {
            proposal_values: assignObjects({}, reconciled.proposal_values),
            selected_name: reconciled.values.farmaco_nombre || ''
        };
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
        ['fhPvFarmaco', 'fhPvDosis', 'fhPvVia', 'fhPvPautaOtro'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', function () {
                    applyTratamientoValidado(getCurrentContext());
                });
            }
        });
        var pautaSelect = document.getElementById('fhPvPauta');
        if (pautaSelect) {
            pautaSelect.addEventListener('change', function () {
                applyTratamientoValidado(getCurrentContext());
            });
        }
    }

    function initServicioPatologiaSync() {
        var servicioMap = {
            'Dermatología': ['Hidradenitis supurativa', 'Psoriasis', 'Dermatitis atópica', 'Vitíligo', 'Alopecia areata', 'Eczema crónico de manos', 'Otra'],
            'Reumatología': ['Artritis Reumatoide (AR)', 'EspA radiográfica', 'EspA no radiográfica', 'Artritis Psoriásica (APs)', 'LES', 'Síndrome de Sjögren', 'Osteoporosis', 'Otra'],
            'Digestivo': ['Enfermedad de Crohn', 'Colitis ulcerosa', 'Otra'],
            'Alergología': ['Urticaria crónica espontánea', 'Otra'],
            'Oncología': ['Indicación oncológica', 'Otra'],
            'Otro': ['Otra']
        };
        // También consultar FarmaciaDemo.patologiaPorServicio si existe para datos adicionales
        var extMap = F && F.patologiaPorServicio;
        if (extMap) {
            Object.keys(extMap).forEach(function (key) {
                var mapped = key.charAt(0).toUpperCase() + key.slice(1);
                if (!servicioMap[mapped] && mapped !== 'Otro') {
                    servicioMap[mapped] = extMap[key].slice();
                    if (servicioMap[mapped].indexOf('Otra') === -1 && servicioMap[mapped].indexOf('Otro') === -1) {
                        servicioMap[mapped].push('Otra');
                    }
                }
            });
        }
        var servicioSelect = document.getElementById('fhPvServicio');
        var patologiaSelect = document.getElementById('fhPvPatologia');
        var patologiaOtro = document.getElementById('fhPvPatologiaOtro');
        var servicioOtro = document.getElementById('fhPvServicioOtro');
        if (!servicioSelect || !patologiaSelect) return;

        function populatePatologia(servicioValue) {
            F.clearChildren(patologiaSelect);
            var placeholder = document.createElement('option');
            placeholder.value = '';
            placeholder.textContent = 'Seleccionar...';
            patologiaSelect.appendChild(placeholder);
            var pats = servicioMap[servicioValue] || [];
            pats.forEach(function (p) {
                var opt = document.createElement('option');
                opt.value = p;
                opt.textContent = p;
                patologiaSelect.appendChild(opt);
            });
            if (patologiaOtro) {
                patologiaOtro.classList.add('hidden');
                patologiaOtro.value = '';
            }
            paintPvCodigosPatologia();
        }
        window.__pvPopulatePatologia = populatePatologia;

        servicioSelect.addEventListener('change', function () {
            var val = this.value;
            if (servicioOtro) {
                servicioOtro.classList.toggle('hidden', val !== 'Otro');
                if (val !== 'Otro') servicioOtro.value = '';
            }
            populatePatologia(val);
            applyTratamientoValidado(getCurrentContext());
        });

        if (patologiaSelect) {
            patologiaSelect.addEventListener('change', function () {
                if (patologiaOtro) {
                    patologiaOtro.classList.toggle('hidden', this.value !== 'Otra');
                    if (this.value !== 'Otra') patologiaOtro.value = '';
                }
                paintPvCodigosPatologia();
                applyTratamientoValidado(getCurrentContext());
            });
        }

        return { servicioMap: servicioMap, populatePatologia: populatePatologia };
    }

    function normalizeCipForComparison(value) {
        return String(value == null ? '' : value).trim().toUpperCase();
    }

    function safeString(value) {
        return value === null || value === undefined ? '' : String(value);
    }

    function resolveVisibleOtherValue(selectId, otherId, otherLiteral) {
        var selected = fv(selectId);
        if (selected !== otherLiteral) return selected;
        return fv(otherId) || selected;
    }

    function buildFirstVisitExcelExport() {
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

        var serviceVisible = resolveVisibleOtherValue('fhPvServicio', 'fhPvServicioOtro', 'Otro');
        var pathologyVisible = resolveVisibleOtherValue('fhPvPatologia', 'fhPvPatologiaOtro', 'Otra');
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
        var dlqi = areaPromsPvExport() === 'dermatologia' && promsActive && hasAnyDlqiAnswer() ? safeString(getDLQITotal()) : '';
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
        var area = areaPromsPvExport();
        if (area === 'sin_definir') return null;
        var proms = [];
        if (area === 'reumatologia') {
            var P = window.FarmaciaPromsServicio;
            var mdhaqAnswers = P && typeof P.leerMdhaq === 'function' ? P.leerMdhaq('fhPv') : [];
            var rapid = rapid3FromCurrentPv();
            if (rapid.completo) {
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
        var answers = [];
        var dlqiTotal = 0;
        DLQI_QUESTIONS.forEach(function (question) {
            var answer = getDLQIAnswer(question);
            if (!answer) return;
            var score = Number(answer.score);
            answers.push({ item: question.id, score: score, response: answer.text });
            dlqiTotal += score;
        });
        if (answers.length) {
            proms.push({ instrument: 'DLQI', value: dlqiTotal, complete: answers.length === DLQI_QUESTIONS.length, answeredCount: answers.length, answers: answers });
        }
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
        var snapshotPresentation = snapshot ? explicitV2Value(snapshot.presentacion_snapshot) : null;
        var isExactPresentation = Boolean(snapshotPresentation && visiblePresentationDose === snapshotPresentation);
        var scheduleCode = explicitV2Value(fv('fhPvPauta'));
        return {
            rowKey: lineContext.rowKey,
            treatmentId: lineContext.treatmentId,
            lineId: lineContext.lineId,
            lineRole: lineContext.lineRole,
            isPrimaryLine: lineContext.isPrimaryLine,
            lineStatusAtEvent: lineContext.lineStatusAtEvent,
            activeAtEvent: lineContext.activeAtEvent,
            drugName: explicitV2Value(fv('fhPvFarmaco')),
            activeIngredient: snapshot ? explicitV2Value(snapshot.principio_activo_snapshot) : null,
            presentation: isExactPresentation ? snapshotPresentation : null,
            doseText: visiblePresentationDose && !isExactPresentation ? visiblePresentationDose : null,
            route: explicitV2Value(fv('fhPvVia')),
            scheduleCode: scheduleCode,
            scheduleLabel: scheduleCode ? explicitV2Value(visibleSelectLabel('fhPvPauta')) : null,
            scheduleOtherText: scheduleCode === 'OTRO' ? explicitV2Value(fv('fhPvPautaOtro')) : null,
            selectedDrugId: snapshot ? explicitV2Value(snapshot.selected_drug_id || snapshot.drug_id) : null,
            catalogSource: snapshot ? explicitV2Value(snapshot.source_type) : null,
            nationalCode: snapshot ? explicitV2Value(snapshot.codigo_nacional_snapshot) : null,
            registrationNumber: snapshot ? explicitV2Value(snapshot.nregistro_snapshot) : null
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
        var visiblePathologyLabel = explicitV2Value(resolveVisibleOtherValue('fhPvPatologia', 'fhPvPatologiaOtro', 'Otra'));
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
                serviceLabel: explicitV2Value(resolveVisibleOtherValue('fhPvServicio', 'fhPvServicioOtro', 'Otro')),
                pathologyCode: pathologyCodes ? pathologyCodes.pathologyCode : null,
                pathologyCie10Code: pathologyCodes ? pathologyCodes.pathologyCie10Code : null,
                pathologyLabel: visiblePathologyLabel,
                patientName: patientNameValue,
                professionalDisplay: explicitV2Value(document.getElementById('currentProfessional') && document.getElementById('currentProfessional').textContent === 'Sin identificar' ? '' : document.getElementById('currentProfessional') && document.getElementById('currentProfessional').textContent)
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
        if (normalizeCipForComparison(activePatientCip) && normalizeCipForComparison(activePatientCip) !== normalizeCipForComparison(visibleCip)) {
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

    var firstVisitV2CopyInFlight = false;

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

    function updateFirstVisitV2ExportAvailability() {
        var button = document.getElementById('fhPvExportV2Btn');
        var status = document.getElementById('fhPvExportV2Status');
        if (!button) return;
        try {
            getFirstVisitV2TechnicalContext();
            button.disabled = firstVisitV2CopyInFlight;
            if (status && status.textContent.indexOf('Copia no disponible:') === 0) status.textContent = '';
        } catch (error) {
            button.disabled = true;
            if (status) status.textContent = 'Copia no disponible: revise que el paciente y los datos de la visita estén completos.';
        }
    }

    async function handleFirstVisitV2Export() {
        if (firstVisitV2CopyInFlight) return;
        var button = document.getElementById('fhPvExportV2Btn');
        var status = document.getElementById('fhPvExportV2Status');
        firstVisitV2CopyInFlight = true;
        if (button) button.disabled = true;
        if (status) status.textContent = 'Copiando...';
        try {
            var projection = window.FarmaciaPrimeraVisita.buildFirstVisitV2ProjectionFromCurrentContext();
            await copyFirstVisitV2TsvExact(projection.tsv);
            var rowCount = projection.rows.length;
            var success = 'Copiado al portapapeles: ' + rowCount + ' fila(s).';
            if (status) {
                status.textContent = success;
                window.setTimeout(function () {
                    if (status.textContent === success) status.textContent = '';
                }, 3000);
            }
        } catch (error) {
            if (status) status.textContent = 'No se pudo copiar: revise los datos de la visita.';
        } finally {
            firstVisitV2CopyInFlight = false;
            updateFirstVisitV2ExportAvailability();
        }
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

    document.addEventListener('DOMContentLoaded', async () => {
        /* F4.3: lectura del paciente vía la operación async publicada
           (facade/contrato V2 → sesión → coexistencia legacy dentro del
           seam). */
        const ctx = F && typeof F.readPatientContext === 'function' ? await F.readPatientContext() : {};

        if (!ctx.patient) {
            var C = window.FarmaciaCatalog;
            if (C && C.clearSnapshot && ctx.cip) C.clearSnapshot(firstVisitCatalogContext(ctx.cip));
        }

        populatePautaSelectPv('fhPvPauta', 'fhPvPautaOtro');
        var servicioSync = initServicioPatologiaSync();
        applyContext(ctx);
        activePatientCip = ctx.patient ? (ctx.patient.cip || ctx.cip || '') : (ctx.cip || '');
        var v2Cip = document.getElementById('fhPvCip');
        if (v2Cip) {
            v2Cip.addEventListener('input', updateFirstVisitV2ExportAvailability);
            v2Cip.addEventListener('change', updateFirstVisitV2ExportAvailability);
        }
        updateFirstVisitV2ExportAvailability();
        var exportV2 = document.getElementById('fhPvExportV2Btn');
        if (exportV2) exportV2.addEventListener('click', handleFirstVisitV2Export);
        applyTratamientoValidado(ctx);
        renderDLQI();
        setupPromsServicioPv();
        setupEVASliders();
        setupPromsToggle();
        initCipSearch();
        initDrugAutocomplete();
        initTreatmentFormEvents();

        showDrugAutocomplete();

        const exportTxt = document.getElementById('fhPvExportTxt');
        if (exportTxt) exportTxt.addEventListener('click', () => {
            F.copyTextToClipboard(buildPVLines().join('\n'), 'Texto JARA copiado al portapapeles.');
        });

        const exportCsv = document.getElementById('fhPvExportCsv');
        if (exportCsv) exportCsv.addEventListener('click', () => {
            var treatment = getCurrentPrimaryTreatment();
            var dlqiTotalExport = (getPromsBasal() === 'Sí' && isPromsExpandedVisible() && hasAnyDlqiAnswer()) ? getDLQITotal() : '';
            var dlqiInterpExport = (getPromsBasal() === 'Sí' && isPromsExpandedVisible()) ? (document.getElementById('fhPvDlqiInterp') && document.getElementById('fhPvDlqiInterp').textContent || '').replace(/^ — /, '').trim() : '';
            var evaDolorExport = (getPromsBasal() === 'Sí' && isPromsExpandedVisible() && evaDolorInteractedV2) ? getEVADolor() : '';
            var evaPruritoExport = (getPromsBasal() === 'Sí' && isPromsExpandedVisible() && evaPruritoInteractedV2) ? getEVAPrurito() : '';
            var meta = getSnapshotMetaForExport();
            var rows = [
                ['ID', 'FechaExportacion', 'CIP', 'Servicio', 'Patologia', 'TratamientoValidado', 'PrincipioActivo', 'PresentacionDosis', 'Pauta', 'PautaCodigo', 'PautaLabel', 'PautaIntervaloDias', 'PautaUnidad', 'PautaOtroTexto', 'Via', 'CodigoNacional', 'NRegistro', 'OrigenCatalogo', 'SelectedDrugId', 'FechaPrimeraVisita', 'InduccionRealizada', 'PROMBasal', 'DLQITotal', 'DLQIInterpretacion', 'EVADolor', 'EVAPrurito', 'Observaciones'],
                ['FH-PV-' + Date.now().toString(36).toUpperCase(), new Date().toLocaleDateString('es-ES'), fv('fhPvCip') || '—', fv('fhPvServicio') || '—', fv('fhPvPatologia') || '—', treatment.farmaco_nombre || treatment.nombre_comercial || '—', treatment.principio_activo || '—', treatment.dosis_texto || treatment.presentacion || '—', treatment.pauta || '—', treatment.pauta_codigo || '—', treatment.pauta_label || '—', treatment.pauta_intervalo_dias != null ? treatment.pauta_intervalo_dias : '—', treatment.pauta_unidad || '—', treatment.pauta_otro_texto || '—', treatment.via || '—', (meta && meta.codigo_nacional) || '—', (meta && meta.nregistro) || '—', (meta && meta.source_type) || '—', (meta && meta.selected_drug_id) || '—', fv('fhPvFecha') || '—', fv('fhPvInduccionRealizada') || '—', fv('fhPvProms') || '—', dlqiTotalExport || '—', dlqiInterpExport || '—', evaDolorExport || '—', evaPruritoExport || '—', fv('fhPvNotas') || '—']
            ];
            const csv = rows.map(function (row) {
                return row.map(function (cell) {
                    return '"' + String(cell).replace(/"/g, '""') + '"';
                }).join(',');
            }).join('\n');
            F.downloadFile('primeras_visitas_FH_' + new Date().toISOString().slice(0, 10) + '.csv', csv, 'text/csv;charset=utf-8');
        });
        // WO8.1b — Botón Excel FH
        (function initPvExcelBtn() {
            var btn = document.getElementById('fhPvExcelExportBtn');
            if (!btn) return;
            btn.addEventListener('click', function () {
                var boundary = window.FarmaciaExportBoundary;
                if (!boundary) return;
                var result = window.FarmaciaPrimeraVisita.buildFirstVisitExcelExport();
                if (!result.canCopy) { alert(result.reason); return; }
                boundary.deliverManualCopy(result.exportResult);
            });
        })();
        var runtime = window.FarmaciaPatientFlowRuntime;
        var draftScope = document.querySelector('main.nx-marco__contenido');
        if (runtime && draftScope) {
            runtime.restorePageDraft('primera_visita', draftScope);
            syncEvaTouchedFromMarkers();
            syncFirstVisitVisualState();
            runtime.bindPageDraft('primera_visita', draftScope);
        }
    });
})();
