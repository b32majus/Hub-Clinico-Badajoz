"use strict";

(function () {
    var F = window.FarmaciaDemo;
    var C = window.FarmaciaCatalog;
    var M = window.FarmaciaValidationModel;
    var P = window.FarmaciaPautasCatalog;
    var modoActual = null;
    var manualRequestedTransientProposal = null;
    // Visible transient proposals per catalogue surface: what the catalogue
    // itself wrote is a proposal, not free professional text, so a later
    // selection may replace it even when there is no CIP+slot snapshot.
    var requestedTransientProposal = null;
    var validatedTransientProposal = null;
    // True only while catalogue values are being written into the form; the
    // synthetic input/change events must not re-open the suggestion list.
    var applyingCatalogSelection = false;
    // WO #334 — transient e-Orden PRESENTATION context (issue #334). Set only
    // by the Unified Intake review for a NEW REQUEST without a selected
    // Farmacia patient, from explicit recognized e-Orden material. It drives
    // block VISIBILITY ONLY: it never writes clinical controls, never
    // associates a patient and never touches treatment validation.
    var eOrdenPresentation = null;
    var currentPatient = null;
    var otherDrugs = [];
    var otherDrugRowSeq = 0;
    // Envase (código nacional) del tratamiento validado y enlace a BIFIMED
    // (decisión de Sil 25-11, #954): el CN solo llega de CIMA, nunca se inventa.
    var BIFIMED_BUSCADOR_URL = "https://www.sanidad.gob.es/farmacia/medicamentos.do";
    var envaseRequestSeq = 0;
    var ENVASE_AYUDA = {
        sinFarmaco: "Elige un fármaco de CIMA para ver sus envases y su ficha en BIFIMED.",
        cargando: "Consultando envases en CIMA…",
        elige: "Elige el envase para ir a su ficha.",
        ninguno: "Ningún envase comercializado en CIMA: usa el buscador general de BIFIMED.",
        cimaFalla: "CIMA no responde: usa el buscador general de BIFIMED."
    };

    var RELATION_OPTIONS = [
        'Biológico activo adicional',
        'Biológico previo/histórico',
        'Concomitante',
        'Exposición'
    ];
    var EA_SUSPECT_OPTIONS = ["No consta", "No", "Sí"];
    var VIA_OPTIONS = ["", "SC", "IV", "Oral", "IM", "Otra"];
    var NARANJO_IDS = [
        "naranjoQ1", "naranjoQ2", "naranjoQ3", "naranjoQ4", "naranjoQ5",
        "naranjoQ6", "naranjoQ7", "naranjoQ8", "naranjoQ9", "naranjoQ10"
    ];
    var KL_IDS = [
        "klTemporal", "klConocido", "klAlternativa", "klSuspendido",
        "klMejoraRetirada", "klReadministracion", "klReaparece"
    ];
    var KL_TO_FINAL = {
        "Definida": "Definida",
        "Probable": "Probable",
        "Posible": "Posible",
        "Condicional": "No clasificable",
        "Sin relación": "Dudosa / sin relación",
        "No clasificable": "No clasificable"
    };
    var NARANJO_TO_FINAL = {
        "Definitiva": "Definida",
        "Probable": "Probable",
        "Posible": "Posible",
        "Dudosa": "Dudosa / sin relación"
    };
    var SERVICIO_PATOLOGIAS = {
        derma: ['Hidradenitis supurativa', 'Psoriasis', 'Dermatitis atópica', 'Vitíligo', 'Alopecia areata', 'Eczema crónico de manos'],
        reuma: ['AR', 'APs', 'EspA radiográfica', 'EspA no radiográfica', 'LES', 'Síndrome de Sjögren', 'Osteoporosis'],
        digestivo: ['Crohn', 'Colitis ulcerosa']
    };
    var REUMA_DEFAULT = {
        cip: "",
        patologia: "",
        farmaco: "",
        principioActivo: "",
        dosis: "",
        via: "",
        pauta: "",
        induccion: "",
        justificacion: ""
    };

    var treatmentReviewStates = {};

    function treatmentGroups() {
        return [
            { key: 'validado', rootId: 'modTratamientoValidado', farmaco: 'fhValidadoFarmaco', relation: 'fhValidatedTreatmentRelation',
              fields: ['fhValidadoPrincipioActivo', 'fhValidadoPresentacion', 'fhValidadoDosis', 'fhValidadoVia', 'fhValidadoPauta', 'fhValidadoPautaOtro', 'fhValidadoInduccion'] },
            { key: 'manual', rootId: 'formManualSolicitud', farmaco: 'fhManualFarmaco',
              fields: ['fhManualPrincipioActivo', 'fhManualDosis', 'fhManualVia', 'fhManualPauta', 'fhManualPautaOtro', 'fhManualInduccion'] },
            { key: 'derma', rootId: 'formDerma', farmaco: 'fhDermaFarmaco',
              fields: ['fhDermaPrincipioActivo', 'fhDermaDosis', 'fhDermaVia', 'fhDermaPauta', 'fhDermaPautaOtro', 'fhDermaInduccion'] },
            { key: 'digestivo', rootId: 'formDigestivo', farmaco: 'fhDigFarmaco',
              fields: ['fhDigDosis', 'fhDigVia', 'fhDigPauta', 'fhDigPautaOtro', 'fhDigInduccion'] },
            { key: 'reuma', rootId: 'formReuma', farmaco: 'fhReumaFarmaco',
              fields: ['fhReumaDosis', 'fhReumaVia', 'fhReumaPauta', 'fhReumaInduccion'] }
        ];
    }

    function treatmentGroup(key) {
        var groups = treatmentGroups();
        for (var i = 0; i < groups.length; i += 1) if (groups[i].key === key) return groups[i];
        return null;
    }

    function groupState(key) {
        if (!treatmentReviewStates[key]) treatmentReviewStates[key] = { identity: '', name: '', pending: null, proposed: {} };
        if (!treatmentReviewStates[key].proposed) treatmentReviewStates[key].proposed = {};
        return treatmentReviewStates[key];
    }

    function normalizeProductName(value) {
        var helper = window.FarmaciaTratamiento;
        if (helper && typeof helper.normalizeProductName === 'function') return helper.normalizeProductName(value);
        return String(value == null ? '' : value).trim().toLocaleLowerCase('es')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
    }

    function productIdentityKey(name, metadata) {
        return window.FarmaciaTratamiento.productIdentityKey(name, metadata);
    }

    function groupCip(group) {
        if (group.key === 'manual') return visibleElementValue('fhManualCip');
        if (group.key === 'derma') return visibleElementValue('fhDermaCip');
        if (group.key === 'digestivo') return visibleElementValue('fhDigCip');
        if (group.key === 'reuma') return visibleElementValue('fhReumaCip');
        return visibleCipForExport();
    }

    function groupVisibleIdentity(group) {
        var name = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
        var slot = group.key === 'validado' ? 'validacion.validado' : 'validacion.solicitado';
        var snapshot = exactCatalogSnapshot(slot, groupCip(group), name);
        if (snapshot) return productIdentityKey(name, snapshot);
        var state = groupState(group.key);
        if (state.identity && normalizeProductName(state.name) === normalizeProductName(name)) return state.identity;
        return productIdentityKey(name, null);
    }

    function groupPreviewLabel(id) {
        return byId(id) ? String(byId(id).value || '').trim() : '';
    }

    var saveValidationSelection = function () {};
    var lastValidationCopyCancelMessage = '';

    function ensureGroupReviewUi(group) {
        var root = byId(group.rootId);
        if (!root) return null;
        var prefix = 'fh' + group.key.charAt(0).toUpperCase() + group.key.slice(1);
        var blockId = prefix + 'RevisionPendiente';
        var block = byId(blockId);
        if (!block) {
            block = createEl('div', 'notice-box notice-box--warning hidden');
            block.id = blockId;
            var text = createEl('p');
            text.id = prefix + 'RevisionTexto';
            block.appendChild(text);
            var actions = createEl('div', 'nx-acciones');
            var confirm = createEl('button', 'nx-boton nx-boton--secundario', 'Confirmar valores para el tratamiento actual');
            confirm.type = 'button';
            confirm.id = prefix + 'ConfirmarValoresAnteriores';
            confirm.addEventListener('click', function () { confirmGroupReview(group.key); saveValidationSelection(); });
            var discard = createEl('button', 'nx-boton nx-boton--secundario', 'Dejar vacíos los valores heredados');
            discard.type = 'button';
            discard.id = prefix + 'DescartarValoresAnteriores';
            discard.addEventListener('click', function () { discardGroupReview(group.key); saveValidationSelection(); });
            actions.appendChild(confirm);
            actions.appendChild(discard);
            block.appendChild(actions);
            root.appendChild(block);
        }
        return block;
    }

    function renderGroupReviewUi(group) {
        var prefix = 'fh' + group.key.charAt(0).toUpperCase() + group.key.slice(1);
        var block = ensureGroupReviewUi(group);
        if (!block) return;
        var state = groupState(group.key);
        if (!state.pending) {
            block.classList.add('hidden');
            return;
        }
        block.classList.remove('hidden');
        var parts = [];
        Object.keys(state.pending.fields).forEach(function (id) {
            if (state.pending.resolved[id] === true) return;
            if (state.pending.fields[id]) parts.push(state.pending.fields[id]);
        });
        var text = byId(prefix + 'RevisionTexto');
        if (text) {
            text.textContent = 'El medicamento cambió respecto a «' + (state.pending.fromName || 'el tratamiento anterior')
                + '». Valores del anterior pendientes de revisión: ' + (parts.length ? parts.join(' · ') : 'sin valores')
                + '. Confirma que corresponden al tratamiento actual, sustitúyelos escribiendo otros valores o déjalos vacíos.';
        }
    }

    function beginGroupReview(group) {
        // Una nueva identidad invalida la procedencia aunque coincida el literal de la vía.
        if (group.key === 'derma') {
            delete reviewedSources[group.farmaco];
            group.fields.forEach(function (id) { delete reviewedSources[id]; });
        }
        var state = groupState(group.key);
        if (state.pending && state.pending.fromIdentity === state.identity) return;
        if (state.pending && !group.fields.some(groupPreviewLabel)) return;
        state.pending = null;
        var fields = {};
        group.fields.forEach(function (id) {
            var value = groupPreviewLabel(id);
            if (value) fields[id] = value;
        });
        var relation = group.relation ? byId(group.relation) : null;
        var previousProposed = {};
        Object.keys(state.proposed || {}).forEach(function (id) {
            if (state.proposed[id]) previousProposed[id] = true;
        });
        state.proposed = {};
        state.pending = {
            fields: fields,
            resolved: {},
            fromIdentity: state.identity,
            fromName: state.name,
            previousRelation: relation ? relation.value : '',
            previousProposed: previousProposed
        };
        group.fields.forEach(function (id) {
            var element = byId(id);
            if (element) element.value = '';
        });
        if (group.key === 'validado') {
            var pautaOtro = byId('fhValidadoPautaOtro');
            if (pautaOtro) pautaOtro.classList.add('hidden');
        }
        if (relation && (relation.value === 'same_as_requested' || relation.value === 'no_treatment_validated')) {
            relation.value = '';
        }
        if (group.key === 'validado' && typeof resetValidatedEnvase === 'function') resetValidatedEnvase();
        renderGroupReviewUi(group);
        if (!Object.keys(fields).length) {
            state.pending = null;
            renderGroupReviewUi(group);
        }
    }

    function markGroupFieldEdited(id) {
        if (applyingCatalogSelection) return;
        var groups = treatmentGroups();
        for (var i = 0; i < groups.length; i += 1) {
            var group = groups[i];
            if (group.fields.indexOf(id) === -1) continue;
            var state = groupState(group.key);
            if (state.proposed && state.proposed[id]) delete state.proposed[id];
            if (state.pending && Object.prototype.hasOwnProperty.call(state.pending.fields, id)) {
                state.pending.resolved[id] = true;
                renderGroupReviewUi(group);
            }
            return;
        }
    }

    function confirmGroupReview(key) {
        var group = treatmentGroup(key);
        if (!group) return;
        var state = groupState(key);
        if (!state.pending) return;
        Object.keys(state.pending.fields).forEach(function (id) {
            if (state.pending.resolved[id] === true || state.proposed[id]) return;
            var element = byId(id);
            if (element) element.value = state.pending.fields[id];
        });
        if (group.key === 'validado') {
            var pauta = byId('fhValidadoPauta');
            var pautaOtro = byId('fhValidadoPautaOtro');
            if (pauta && pautaOtro) pautaOtro.classList.toggle('hidden', pauta.value !== 'OTRO');
        }
        state.pending = null;
        state.identity = groupVisibleIdentity(group);
        state.name = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
        renderGroupReviewUi(group);
        if (typeof updateValidationModuleSummaries === 'function') updateValidationModuleSummaries();
    }

    function discardGroupReview(key) {
        var group = treatmentGroup(key);
        if (!group) return;
        var state = groupState(key);
        state.pending = null;
        state.identity = groupVisibleIdentity(group);
        state.name = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
        renderGroupReviewUi(group);
        if (typeof updateValidationModuleSummaries === 'function') updateValidationModuleSummaries();
    }

    function undoGroupReviewIfReturned(group, identity) {
        var state = groupState(group.key);
        if (!state.pending || !identity || identity !== state.pending.fromIdentity) return false;
        var saved = state.pending;
        group.fields.forEach(function (id) {
            var element = byId(id);
            if (element) element.value = '';
        });
        Object.keys(saved.fields).forEach(function (id) {
            var element = byId(id);
            if (element) element.value = saved.fields[id];
        });
        if (group.key === 'validado') {
            var pauta = byId('fhValidadoPauta');
            var pautaOtro = byId('fhValidadoPautaOtro');
            if (pauta && pautaOtro) pautaOtro.classList.toggle('hidden', pauta.value !== 'OTRO');
        }
        var farmaco = byId(group.farmaco);
        if (farmaco) farmaco.value = saved.fromName || '';
        if (saved.previousRelation && group.relation) {
            var relation = byId(group.relation);
            if (relation) relation.value = saved.previousRelation;
        }
        state.pending = null;
        state.proposed = {};
        Object.keys(saved.previousProposed || {}).forEach(function (id) {
            if (saved.previousProposed[id]) state.proposed[id] = true;
        });
        state.identity = saved.fromIdentity;
        state.name = saved.fromName || '';
        renderGroupReviewUi(group);
        if (typeof updateValidationModuleSummaries === 'function') updateValidationModuleSummaries();
        return true;
    }

    function resetAllGroupBaselines() {
        treatmentGroups().forEach(function (group) { resetOneGroupBaseline(group.key); });
    }

    var reviewedSources = {};
    function recordRequestedSource(id, sources) {
        var patient = patientForVisibleCip();
        if (!patient || currentRequestedGroupKey() !== 'derma') return;
        var group = treatmentGroup('derma');
        if (group.farmaco === id) onGroupProductInputEvent(group, true);
        else markGroupFieldEdited(id);
        var value = visibleElementValue(id);
        if (value && sources.length) reviewedSources[id] = { value:value, sources:sources };
        updateValidationModuleSummaries();
        saveValidationSelection();
    }

    function originalNursingRequest() {
        var sid = visibleSolicitudIdForExport();
        var p = patientForVisibleCip();
        if (!sid || !p) return null;
        return { id:sid, cip:p.cip, servicio:p.servicio_origen || p.servicio,
            patologia:p.patologia_indicacion || p.patologia, farmaco:explicitRequestedDrug(p) };
    }

    function serializeValidationDraftState(draft) {
        var groups = {};
        treatmentGroups().forEach(function (group) {
            var state = groupState(group.key);
            groups[group.key] = {
                cip: String(groupCip(group) || '').trim().toUpperCase(),
                identity: state.identity || '',
                name: state.name || '',
                pending: state.pending ? JSON.parse(JSON.stringify(state.pending)) : null,
                proposed: Object.keys(state.proposed || {}).filter(function (id) {
                    return state.proposed[id] === true;
                })
            };
        });
        function copyProposal(proposal, group) {
            if (!proposal || typeof proposal !== 'object' || !group) return null;
            return {
                groupKey: group.key,
                cip: String(groupCip(group) || '').trim().toUpperCase(),
                selected_name: proposal.selected_name || '',
                proposal_values: Object.assign({}, proposal.proposal_values || {})
            };
        }
        var requestedKey = currentRequestedGroupKey();
        var requestedGroup = requestedKey ? treatmentGroup(requestedKey) : null;
        return {
            cip: String((draft && draft.cip) || visibleCipForExport() || '').trim().toUpperCase(),
            original: originalNursingRequest(),
            reviewedSources: reviewedSources,
            origin: currentOrigenEntradaValue(),
            service: visibleServiceForExport(),
            pendingEvent: currentPatient?.reconciliacion_fh?.pendienteFH?.acto || '',
            otherDrugs: otherDrugs.map(function (row) { return Object.assign({}, row); }),
            otherDrugRowSeq: otherDrugRowSeq,
            groups: groups,
            proposals: {
                requested: copyProposal(requestedTransientProposal, requestedGroup),
                validated: copyProposal(validatedTransientProposal, treatmentGroup('validado')),
                manualRequested: copyProposal(manualRequestedTransientProposal, treatmentGroup('manual'))
            }
        };
    }

    function belongsToValidation(draft) {
        var saved = draft.validationDraftState;
        var original = originalNursingRequest();
        if (!!saved?.original !== !!original || (original && Object.keys(original).some(function (key) {
            return !original[key] || original[key] !== saved.original[key];
        }))) return false;
        if ((saved?.pendingEvent || '') !== (currentPatient?.reconciliacion_fh?.pendienteFH?.acto || '')) return false;
        if (!saved) return true;
        if (String(saved.cip || '').trim().toUpperCase() !== String(draft.cip || '').trim().toUpperCase()) return false;
        var controls = draft.controls || {};
        if (saved.origin && controls.fhOrigenEntrada && saved.origin !== controls.fhOrigenEntrada.value) return false;
        if (saved.origin === 'manual_farmacia' && isManualOrigin()) {
            var service = controls.fhServicioManual?.value || '';
            if (service && !Object.prototype.hasOwnProperty.call(SERVICIO_PATOLOGIAS, service)) return false;
            if (saved.service !== (service ? serviceLabelFromMode(service) : '')) return false;
            if (!currentManualService()) return true;
        }
        return (saved.origin === undefined || saved.origin === currentOrigenEntradaValue()) &&
            (saved.service === undefined || saved.service === visibleServiceForExport());
    }

    function restoreOtherDrugs(saved) {
        var rows = saved.otherDrugs;
        var incomplete = !Array.isArray(rows);
        var ids = new Set();
        var maxId = Number.isSafeInteger(saved.otherDrugRowSeq) && saved.otherDrugRowSeq >= 0 &&
            saved.otherDrugRowSeq < Number.MAX_SAFE_INTEGER - 1 ? saved.otherDrugRowSeq : 0;
        var fields = ['uid', 'relationType', 'farmaco', 'principioActivo', 'dosis', 'via', 'pauta',
            'fechaInicio', 'fechaFin', 'motivo', 'sospechosoEa'];
        function dateOk(value) {
            if (!value) return true;
            var date = new Date(value);
            return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime()) &&
                date.toISOString().slice(0, 10) === value;
        }
        otherDrugs = [];
        if (Array.isArray(rows)) rows.forEach(function (row) {
            if (!row || !fields.every(function (k) { return typeof row[k] === 'string'; }) ||
                !/^other-drug-[1-9]\d*$/.test(row.uid) || ids.has(row.uid) ||
                (row.relationType && RELATION_OPTIONS.indexOf(row.relationType) < 0) ||
                (row.via && VIA_OPTIONS.indexOf(row.via) < 0) ||
                EA_SUSPECT_OPTIONS.indexOf(row.sospechosoEa) < 0 ||
                !dateOk(row.fechaInicio) || !dateOk(row.fechaFin)) {
                incomplete = true;
                return;
            }
            var seq = Number(row.uid.slice('other-drug-'.length));
            if (!Number.isSafeInteger(seq) || seq >= Number.MAX_SAFE_INTEGER - 1) {
                incomplete = true;
                return;
            }
            ids.add(row.uid);
            maxId = Math.max(maxId, seq);
            var copy = {};
            fields.forEach(function (key) { copy[key] = row[key]; });
            otherDrugs.push(copy);
        });
        otherDrugRowSeq = Math.max(otherDrugRowSeq, maxId);
        renderOtherDrugs();
        if (incomplete) alert('No se pudieron recuperar todos los fármacos relacionados. Revísalos antes de copiar.');
    }

    function restoreValidationDraftState(draft, saved) {
        if (!saved || typeof saved !== 'object') return;
        var draftCip = String((draft && draft.cip) || visibleCipForExport() || '').trim().toUpperCase();
        if ((saved.cip || draftCip) && String(saved.cip || '').trim().toUpperCase() !== draftCip) return;
        if (belongsToValidation(draft)) {
            reviewedSources = saved.reviewedSources || {};
            restoreOtherDrugs(saved);
        }
        else alert('El borrador no corresponde a esta solicitud o servicio. Revisa los fármacos relacionados.');
        var savedGroups = saved.groups && typeof saved.groups === 'object' ? saved.groups : {};
        treatmentGroups().forEach(function (group) {
            var entry = savedGroups[group.key];
            if (!entry || typeof entry !== 'object') return;
            var state = groupState(group.key);
            var currentCip = String(groupCip(group) || '').trim().toUpperCase();
            var savedCip = String(entry.cip || '').trim().toUpperCase();
            if ((savedCip || currentCip) && savedCip !== currentCip) return;
            var currentName = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
            var savedName = String(entry.name || '').trim();
            var unfinishedEdit = entry.identity && normalizeProductName(savedName) !== normalizeProductName(currentName);
            if (entry.identity) state.identity = String(entry.identity);
            if (savedName) state.name = savedName;
            state.proposed = {};
            (Array.isArray(entry.proposed) ? entry.proposed : []).forEach(function (id) {
                if (byId(id) && String(byId(id).value || '').trim()) state.proposed[id] = true;
            });
            if (entry.pending && typeof entry.pending === 'object'
                && entry.pending.fields && typeof entry.pending.fields === 'object') {
                state.pending = JSON.parse(JSON.stringify(entry.pending));
                if (!state.pending.resolved || typeof state.pending.resolved !== 'object') state.pending.resolved = {};
            }
            // Al recargar a mitad de una búsqueda aún no se ha emitido change.
            // La referencia sigue siendo el producto previo a la edición.
            if (unfinishedEdit) onGroupProductInputEvent(group, true);
            renderGroupReviewUi(group);
        });
        function restoreProposal(savedProposal, group, apply) {
            if (!savedProposal || typeof savedProposal !== 'object' || !group) return;
            if (!savedProposal.selected_name) return;
            var currentCip = String(groupCip(group) || '').trim().toUpperCase();
            var savedCip = String(savedProposal.cip || '').trim().toUpperCase();
            if ((savedCip || currentCip) && savedCip !== currentCip) return;
            var currentName = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
            if (normalizeProductName(savedProposal.selected_name) !== normalizeProductName(currentName)) return;
            apply({
                proposal_values: Object.assign({}, savedProposal.proposal_values || {}),
                selected_name: savedProposal.selected_name
            });
        }
        var proposals = saved.proposals && typeof saved.proposals === 'object' ? saved.proposals : {};
        var requestedKey = currentRequestedGroupKey();
        var requestedGroup = requestedKey ? treatmentGroup(requestedKey) : null;
        if (proposals.requested && requestedGroup && proposals.requested.groupKey === requestedGroup.key) {
            restoreProposal(proposals.requested, requestedGroup, function (proposal) {
                requestedTransientProposal = proposal;
            });
        }
        restoreProposal(proposals.validated, treatmentGroup('validado'), function (proposal) {
            validatedTransientProposal = proposal;
        });
        restoreProposal(proposals.manualRequested, treatmentGroup('manual'), function (proposal) {
            manualRequestedTransientProposal = proposal;
        });
    }

    function resetOneGroupBaseline(key) {
        var group = treatmentGroup(key);
        if (!group) return;
        var state = groupState(key);
        state.pending = null;
        state.proposed = {};
        state.identity = '';
        state.name = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
        state.identity = groupVisibleIdentity(group);
        renderGroupReviewUi(group);
    }

    function markGroupPresentationProposals(group, reconciled, ids) {
        var state = groupState(group.key);
        state.proposed = {};
        var proposal = reconciled && reconciled.proposal_values ? reconciled.proposal_values : {};
        [['dosis_texto', ids.dosis], ['via', ids.via]].forEach(function (pair) {
            var key = pair[0];
            var id = pair[1];
            if (!id || !Object.prototype.hasOwnProperty.call(proposal, key)) return;
            if (!explicitExportValue(proposal[key])) return;
            var element = byId(id);
            if (element && String(element.value || '').trim()) state.proposed[id] = true;
        });
    }

    function currentRequestedGroupKey() {
        if (isManualOrigin()) return 'manual';
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        if (mode === 'digestivo') return 'digestivo';
        if (mode === 'derma' || mode === 'reuma') return mode;
        return '';
    }

    function fieldLabelForCopy(id) {
        if (/Dosis$/.test(id)) return 'Dosis prescrita';
        if (/Via$/.test(id)) return 'Vía';
        return id;
    }

    function commitPendingTypingForCopy() {
        treatmentGroups().forEach(function (group) {
            onGroupProductInputEvent(group, true);
        });
    }

    function validationDecision() {
        var result = visibleElementValue("fhValEstado") || null;
        return {
            result: result,
            pendingReason: result === "pending" ? (visibleElementValue("fhValPendingReason") || null) : null,
            denialReason: result === "denied" ? (visibleElementValue("fhValMotivo") || null) : null,
            pharmacyObservations: result === "validated" ? (visibleElementValue("fhValidadoJustificacion") || null) : null,
            otherObservations: visibleElementValue("fhValObservaciones") || null,
            validatedTreatmentRelation: getValidatedTreatmentRelation()
        };
    }

    function pharmacyNotesLabel() {
        return getValidatedTreatmentRelation() === "modified_from_requested"
            ? "Motivo del ajuste y observaciones de Farmacia Hospitalaria"
            : "Observaciones de Farmacia Hospitalaria";
    }

    // El borrador permanece en sus controles, sin perder las propuestas pendientes
    // de revisión. Solo una decisión validada lo incluye en las salidas.
    var previousValidationResult = "";
    function syncDecisionPresentation() {
        previousValidationResult = visibleElementValue("fhValEstado");
        var label = document.querySelector('label[for="fhValidadoJustificacion"]');
        if (label) label.textContent = pharmacyNotesLabel();
        var title = document.querySelector("#modTratamientoValidado h3");
        var inactive = previousValidationResult === "pending" || previousValidationResult === "denied";
        if (title) title.textContent = inactive
            ? "Borrador de tratamiento apartado · no se exporta"
            : "Tratamiento validado por Farmacia";
    }

    function confirmDecisionChange(control) {
        var next = control.value;
        var relation = byId("fhValidatedTreatmentRelation");
        var inactive = next === "pending" || next === "denied";
        var wasInactive = previousValidationResult === "pending" || previousValidationResult === "denied";
        var hasDraft = hasV2TreatmentData(validatedTreatmentV2()) || visibleElementValue("fhValidadoJustificacion");
        if (next === previousValidationResult) return;
        if (inactive && (!wasInactive || relation.value === "same_as_requested" || relation.value === "modified_from_requested")) {
            if (hasDraft && !window.confirm("¿Apartar el tratamiento y las observaciones de Farmacia como borrador? No se incluirán en JARA ni en Excel. Cancelar conserva la decisión anterior.")) {
                control.value = previousValidationResult;
                return;
            }
            if (next === "pending" || relation.value !== "no_treatment_validated") relation.value = "";
        } else if (wasInactive && !inactive) {
            if (hasDraft && !window.confirm("Revisa el borrador de tratamiento y las observaciones de Farmacia antes de validar. ¿Quieres recuperarlos para su revisión?")) {
                control.value = previousValidationResult;
                return;
            }
            if (relation.value === "no_treatment_validated") relation.value = "";
        } else if (next === "pending") {
            relation.value = "";
        }
        syncDecisionPresentation();
    }

    function relationDiscrepancy() {
        var adapter = window.FarmaciaExportV2ValidationAdapter;
        if (!adapter || getValidatedTreatmentRelation() !== 'same_as_requested') return '';
        var changes = adapter.treatmentDifferences(requestedTreatmentV2(), validatedTreatmentV2());
        if (!changes || !changes.length) return '';
        var labels = { drugName:'fármaco', activeIngredient:'principio activo', presentation:'presentación',
            doseText:'dosis', route:'vía', scheduleCode:'pauta', scheduleLabel:'pauta',
            scheduleOtherText:'pauta', inductionStatus:'inducción' };
        var fields = Array.from(new Set(changes.map(function (k) { return labels[k] || 'identificación de catálogo'; })));
        return 'Revisar relación. El tratamiento validado difiere del solicitado en ' + fields.join(', ') +
            '. Confirma el ajuste al copiar o vuelve a copiar el tratamiento solicitado sin cambios.';
    }

    function validationRelationBlockMessage() {
        var result = visibleElementValue("fhValEstado");
        var relation = getValidatedTreatmentRelation();
        if (result === "denied") {
            if (relation === "no_treatment_validated") return "";
            return relation
                ? "«Denegado» no es compatible con la relación seleccionada. Elige «No se valida tratamiento» antes de copiar."
                : "Para registrar la denegación, elige «No se valida tratamiento» en «Relación con el tratamiento solicitado».";
        }
        if (result === "validated") {
            if (relation === "same_as_requested" || relation === "modified_from_requested") {
                var adapter = window.FarmaciaExportV2ValidationAdapter;
                if (!adapter || !adapter.treatmentsEqual || !adapter.treatmentIdentifiable) return "No se puede comprobar el tratamiento. Recarga la aplicación.";
                var requested = requestedTreatmentV2();
                var validated = validatedTreatmentV2();
                if (!adapter.treatmentIdentifiable(requested)) return "Indica el fármaco o principio activo solicitado antes de copiar.";
                if (!adapter.treatmentIdentifiable(validated)) return "Indica el fármaco o principio activo validado antes de copiar.";
                var equal = adapter.treatmentsEqual(requested, validated);
                if (relation === "same_as_requested" && !equal) {
                    var explanation = relationDiscrepancy();
                    if (!window.confirm(explanation + " ¿Confirmas «Modificado respecto al solicitado»? Cancela para revisar o volver a copiar la solicitud sin cambios.")) {
                        return explanation + " Revisa la relación o usa «Validar tratamiento solicitado sin cambios».";
                    }
                    var select = byId("fhValidatedTreatmentRelation");
                    select.value = "modified_from_requested";
                    select.dispatchEvent(new Event("change", { bubbles: true }));
                }
                if (relation === "modified_from_requested" && equal) return "Los dos tratamientos coinciden. Revisa el ajuste o selecciona «Igual al solicitado».";
                return "";
            }
            return "Elige la relación con el tratamiento solicitado («Igual al solicitado» o «Modificado respecto al solicitado») antes de copiar.";
        }
        if (result === "pending" && relation) {
            return "«Pendiente» no admite relación de tratamiento validado. Déjala en «No informado» antes de copiar.";
        }
        return "";
    }

    function validationRelationErrorElement(create) {
        var select = byId("fhValidatedTreatmentRelation");
        var el = byId("fhValidatedTreatmentRelationError");
        if (!el && create) {
            el = createEl("p", "nx-campo__error", "");
            el.id = "fhValidatedTreatmentRelationError";
            el.setAttribute("role", "alert");
            el.classList.add("hidden");
            var campo = select && select.closest ? select.closest(".nx-campo") : null;
            if (campo) campo.appendChild(el);
            else if (select && select.parentNode) select.parentNode.insertBefore(el, select.nextSibling);
        }
        return el;
    }

    function setValidationRelationError(message) {
        var el = validationRelationErrorElement(!!message);
        if (el) {
            el.textContent = message || "";
            el.classList.toggle("hidden", !message);
        }
        var select = byId("fhValidatedTreatmentRelation");
        if (select) {
            if (message) select.setAttribute("aria-invalid", "true");
            else select.removeAttribute("aria-invalid");
        }
    }

    function confirmPresentationProposalBeforeCopy(structured) {
        lastValidationCopyCancelMessage = "";
        var decision = validationDecision();
        var missing = !decision.result ? "fhValEstado"
            : decision.result === "pending" && !decision.pendingReason ? "fhValPendingReason"
            : decision.result === "denied" && !decision.denialReason ? "fhValMotivo" : "";
        if (missing) {
            lastValidationCopyCancelMessage = missing === "fhValEstado" ? "Selecciona el estado de validación antes de copiar."
                : missing === "fhValPendingReason" ? "Indica el motivo de la validación pendiente antes de copiar."
                : "Indica el motivo de la denegación antes de copiar.";
            alert(lastValidationCopyCancelMessage);
            byId(missing).focus();
            return false;
        }
        if (!reviewPresentationForDecision(decision.result)) return false;
        var relationMessage = validationRelationBlockMessage();
        if (relationMessage) {
            setValidationRelationError(relationMessage);
            var relationControl = byId("fhValidatedTreatmentRelation");
            if (relationControl && typeof relationControl.focus === "function") relationControl.focus();
            lastValidationCopyCancelMessage = relationMessage;
            return false;
        }
        setValidationRelationError("");
        if (!checkRequestForCopy()) return false;
        return true;
    }

    function reviewPresentationForDecision(result) {
        commitPendingTypingForCopy();
        var keys = result === "validated" ? ['validado'] : [];
        var requestedKey = currentRequestedGroupKey();
        if (requestedKey) keys.push(requestedKey);
        var pendingIds = [];
        var labels = {};
        var values = {};
        var groupsToClear = [];
        keys.forEach(function (key) {
            var group = treatmentGroup(key);
            if (!group) return;
            var state = groupState(key);
            var ids = Object.keys(state.proposed || {}).filter(function (id) {
                return state.proposed[id] && byId(id) && String(byId(id).value || '').trim() !== '';
            });
            if (!ids.length) return;
            groupsToClear.push({ key: key, ids: ids });
            ids.forEach(function (id) {
                pendingIds.push(id);
                labels[id] = fieldLabelForCopy(id);
                values[id] = String(byId(id).value || '').trim();
            });
        });
        if (!pendingIds.length) return true;
        var helper = window.FarmaciaTratamiento;
        var accepted = helper && typeof helper.confirmPresentationProposal === 'function'
            ? helper.confirmPresentationProposal({
                pendingIds: pendingIds,
                labels: labels,
                values: values,
                confirm: function (message) { return window.confirm(message); },
                prefix: 'Revisa los valores propuestos por la presentación seleccionada antes de copiar'
            })
            : false;
        if (accepted) {
            groupsToClear.forEach(function (entry) {
                var state = groupState(entry.key);
                entry.ids.forEach(function (id) { delete state.proposed[id]; });
            });
        }
        return accepted;
    }

    function prepareCatalogProductChange(group, drug, newName) {
        var state = groupState(group.key);
        var newIdentity = productIdentityKey(newName, drug);
        var identityChanged = !!state.identity && newIdentity !== state.identity;
        if (identityChanged) beginGroupReview(group);
        return { identityChanged: identityChanged, identity: newIdentity, name: newName };
    }

    function finishCatalogProductChange(group, result) {
        var state = groupState(group.key);
        if (result.identityChanged || !state.identity) {
            state.identity = result.identity;
            state.name = result.name;
        } else {
            state.identity = groupVisibleIdentity(group);
            state.name = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
        }
        if (state.pending && !Object.keys(state.pending.fields).length) state.pending = null;
        renderGroupReviewUi(group);
    }

    function onGroupProductInputEvent(group, isChange) {
        if (applyingCatalogSelection) return;
        var state = groupState(group.key);
        var identity = groupVisibleIdentity(group);
        if (!identity && !state.identity) return;
        if (state.pending && identity === state.pending.fromIdentity) {
            undoGroupReviewIfReturned(group, identity);
            return;
        }
        if (state.identity && identity !== state.identity) {
            beginGroupReview(group);
            // Los valores que FH escriba desde ahora corresponden al nombre visible.
            // La identidad previa está en pending y solo se usa para la revisión.
            state.identity = identity;
            state.name = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
            if (typeof updateValidationModuleSummaries === 'function') updateValidationModuleSummaries();
            return;
        }
        if (!state.identity && isChange) {
            state.identity = identity;
            state.name = byId(group.farmaco) ? String(byId(group.farmaco).value || '').trim() : '';
        }
    }

    function bindTreatmentReviewEvents() {
        treatmentGroups().forEach(function (group) {
            var farmaco = byId(group.farmaco);
            if (farmaco) {
                farmaco.addEventListener('change', function () { onGroupProductInputEvent(group, true); });
            }
            group.fields.forEach(function (id) {
                var element = byId(id);
                if (!element) return;
                element.addEventListener('input', function () { markGroupFieldEdited(id); });
                element.addEventListener('change', function () { markGroupFieldEdited(id); });
            });
        });
        resetAllGroupBaselines();
    }

    function byId(id) {
        return document.getElementById(id);
    }

    function setText(id, value) {
        var el = byId(id);
        if (el) el.textContent = value;
    }

    function valueOrDash(value) {
        return value === null || value === undefined || String(value).trim() === "" ? "—" : String(value).trim();
    }

    function formatMissingForPharmacy(value) {
        if (value === null || value === undefined || String(value).trim() === "") return "Pendiente de completar por Farmacia";
        return String(value).trim();
    }

    function currentOrigenEntradaValue() {
        var el = byId("fhOrigenEntrada");
        return el ? (el.value || "") : "";
    }

    function isManualOrigin() {
        return currentOrigenEntradaValue() === "manual_farmacia";
    }

    function currentManualService() {
        var el = byId("fhServicioManual");
        return el ? (el.value || "") : "";
    }

    function currentManualPatologia() {
        var el = byId("fhPatologiaManual");
        return el ? (el.value || "") : "";
    }

    function manualSelectionReady() {
        return !!(currentManualService() && currentManualPatologia());
    }

    function mapServiceToken(value) {
        var raw = String(value || "").trim().toLowerCase();
        if (raw === "derma" || raw === "dermatologia" || raw === "dermatología") return "derma";
        if (raw === "reuma" || raw === "reumatologia" || raw === "reumatología") return "reuma";
        if (raw === "digestivo") return "digestivo";
        return "";
    }

    function serviceSlugFromMode(mode) {
        if (mode === "reuma") return "reumatologia";
        if (mode === "digestivo") return "digestivo";
        return "dermatologia";
    }

    function serviceLabelFromMode(mode) {
        if (mode === "reuma") return "Reumatología";
        if (mode === "digestivo") return "Digestivo";
        return "Dermatología";
    }

    function requestedFieldIds() {
        if (isManualOrigin()) {
            return {
                cip: "fhManualCip",
                fecha: "fhManualFecha",
                farmaco: "fhManualFarmaco",
                principioActivo: "fhManualPrincipioActivo",
                dosis: "fhManualDosis",
                via: "fhManualVia",
                pauta: "fhManualPauta",
                pautaOtro: "fhManualPautaOtro",
                induccion: "fhManualInduccion",
                peso: "fhManualPeso",
                justificacion: "fhManualJustificacion",
                observaciones: "fhManualObservaciones"
            };
        }
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        if (mode === "reuma") {
            return {
                cip: "fhReumaCip", fecha: "fhReumaFechaMedica", farmaco: "fhReumaFarmaco",
                principioActivo: "", dosis: "fhReumaDosis", via: "fhReumaVia", pauta: "fhReumaPauta",
                pautaOtro: "", induccion: "fhReumaInduccion", peso: "", justificacion: "", observaciones: ""
            };
        }
        if (mode === "digestivo") {
            return {
                cip: "fhDigCip",
                fecha: "fhDigFecha",
                farmaco: "fhDigFarmaco",
                principioActivo: "",
                dosis: "fhDigDosis",
                via: "fhDigVia",
                pauta: "fhDigPauta",
                pautaOtro: "fhDigPautaOtro",
                induccion: "fhDigInduccion",
                peso: "",
                justificacion: "",
                observaciones: "fhDigObservaciones"
            };
        }
        return {
            cip: "fhDermaCip",
            fecha: "fhDermaFecha",
            farmaco: "fhDermaFarmaco",
            principioActivo: "fhDermaPrincipioActivo",
            dosis: "fhDermaDosis",
            via: "fhDermaVia",
            pauta: "fhDermaPauta",
            pautaOtro: "fhDermaPautaOtro",
            induccion: "fhDermaInduccion",
            peso: "fhDermaPeso",
            justificacion: "fhDermaJustificacion",
            observaciones: "fhDermaObservaciones"
        };
    }

    function setManualContextDisplay() {
        var serviceDisplay = byId("fhManualServicioDisplay");
        var patDisplay = byId("fhManualPatologiaDisplay");
        if (serviceDisplay) serviceDisplay.value = currentManualService() ? serviceLabelFromMode(currentManualService()) : "Seleccione servicio arriba";
        if (patDisplay) patDisplay.value = currentManualPatologia() || "Seleccione patología arriba";
    }

    function createEl(tag, className, text) {
        var el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    function buildSelect(id, className, options, value) {
        var select = createEl("select", className || "nx-campo__control");
        if (id) select.id = id;
        options.forEach(function (option) {
            var opt = document.createElement("option");
            if (typeof option === "string") {
                opt.value = option;
                opt.textContent = option;
            } else {
                opt.value = option.value;
                opt.textContent = option.label;
            }
            if (opt.value === value) opt.selected = true;
            select.appendChild(opt);
        });
        return select;
    }

    function populatePautaSelect(id, otroId) {
        var select = byId(id);
        var otro = byId(otroId);
        if (!select) return;
        F.clearChildren(select);
        var placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Seleccionar...";
        select.appendChild(placeholder);
        if (P && typeof P.getPautaOptions === "function") {
            P.getPautaOptions().forEach(function (opt) {
                var option = document.createElement("option");
                option.value = opt.value;
                option.textContent = opt.label;
                select.appendChild(option);
            });
        } else {
            console.warn("[farmacia_validacion] FarmaciaPautasCatalog no disponible para poblar pautas.");
        }
        select.addEventListener("change", function () {
            if (otro) {
                otro.classList.toggle("hidden", select.value !== "OTRO");
                if (select.value !== "OTRO") otro.value = "";
            }
        });
    }

    function activeEOrdenPresentation() {
        return eOrdenPresentation && eOrdenPresentation.service === "derma"
            && eOrdenPresentation.pathology && !currentPatient ? eOrdenPresentation : null;
    }

    function setEOrdenPresentation(context) {
        eOrdenPresentation = context && context.service === "derma"
            && typeof context.pathology === "string" && context.pathology.trim() !== ""
            ? { service: "derma", pathology: context.pathology }
            : null;
        mostrarFormulario();
    }

    function activeDermaPathology() {
        if (isManualOrigin()) return currentManualService() === "derma" ? currentManualPatologia() : "";
        if ((modoActual || resolveModoFromOrigen(currentOrigenEntradaValue())) !== "derma") return "";
        var control = byId("fhDermaPatologia");
        return control ? (control.value || "") : "";
    }

    function isHSPathology() {
        return activeDermaPathology() === "Hidradenitis supurativa";
    }

    function setChecked(id, value) {
        var el = byId(id);
        if (el) el.checked = !!value;
    }

    function selectedCip() {
        return visibleCipForExport();
    }

    function selectedPatologia() {
        if (isManualOrigin()) return currentManualPatologia() || "—";
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        if (mode === "reuma") {
            return currentPatient && currentPatient.patologia ? currentPatient.patologia : "";
        }
        return valueOrDash(visiblePatologiaForExport());
    }

    function estadoLabel() {
        var estado = byId("fhValEstado").value;
        if (estado === "validated") return "Validado";
        if (estado === "denied") return "Denegado";
        return estado === "pending" ? "Pendiente" : "—";
    }

    function toggleHSBlock() {
        // WO #334: transient presentation context reveals the matching
        // pathology block without pre-writing the fhDermaPatologia control;
        // an explicitly selected pathology always takes precedence.
        var presentation = activeEOrdenPresentation();
        var pathology;
        if (presentation) {
            var explicit = byId("fhDermaPatologia");
            pathology = (explicit && explicit.value) ? explicit.value : presentation.pathology;
        } else {
            pathology = activeDermaPathology();
        }
        var blocks = {
            "Hidradenitis supurativa": "formHS",
            "Psoriasis": "formPsoriasis",
            "Dermatitis atópica": "formDermatitisAtopica",
            "Vitíligo": "formVitiligo",
            "Alopecia areata": "formAlopecia"
        };
        Object.keys(blocks).forEach(function (name) {
            var block = byId(blocks[name]);
            if (block) block.classList.toggle("hidden", pathology !== name);
        });
        var common = byId("formDermaComorbilidades");
        if (common) common.classList.toggle("hidden", !blocks[pathology]);
        toggleDermaConditionalDetails();
        toggleBioAdaDetalle();
        toggleBioOtrosDetalle();
    }

    function toggleDermaConditionalDetails() {
        [["fhPsSistemicoPrevio", "fhPsSistemicoSiDetalle", "fhPsSistemicoNoDetalle"],
            ["fhDaCiclosporinaPrevia", "fhDaCiclosporinaSiDetalle", "fhDaCiclosporinaNoDetalle"]]
            .forEach(function (ids) {
                var decision = byId(ids[0]);
                var yesRow = byId(ids[1]);
                var noRow = byId(ids[2]);
                if (yesRow) yesRow.classList.toggle("hidden", !decision || decision.value !== "si");
                if (noRow) noRow.classList.toggle("hidden", !decision || decision.value !== "no");
            });
    }

    function dermaValue(id) {
        var el = byId(id);
        var value = el && el.value !== undefined ? String(el.value).trim() : "";
        return value || "No informado";
    }

    function dermaDecision(id) {
        var el = byId(id);
        return el && el.value === "si" ? "Sí" : (el && el.value === "no" ? "No" : "No informado");
    }

    function legacyDecision(id) {
        var el = byId(id);
        return el && el.checked ? "Sí" : "No informado";
    }

    function buildDermaClinicalSummary() {
        var pathology = activeDermaPathology();
        if (!pathology) return { active: false, pathology: "", specific: [], common: [], lines: [], summary: "" };
        var specific = [];
        var add = function (label, value) { specific.push({ label: label, value: value }); };
        if (pathology === "Hidradenitis supurativa") {
            add("IHS4", dermaValue("fhHSIhs4")); add("Hurley", dermaValue("fhHSHurley")); add("DLQI", dermaValue("fhHSDlqi"));
            add("Localización principal", dermaValue("fhHSLocalizacion")); add("Tiempo de evolución", dermaValue("fhHSTiempoEvolucion"));
            var antibiotics = ["Doxiciclina / Clindamicina: " + legacyDecision("fhHSTtoDoxiClinda"), "Rifampicina + Clindamicina: " + legacyDecision("fhHSTtoRifClinda"), "Otros ATB: " + legacyDecision("fhHSTtoOtrosAb")];
            if (legacyDecision("fhHSTtoOtrosAb") === "Sí") antibiotics.push("Detalle otros ATB: " + dermaValue("fhHSTtoOtrosAbTxt"));
            if (dermaValue("fhHSTratamientosPrevios") !== "No informado") antibiotics.push("Detalle previo: " + dermaValue("fhHSTratamientosPrevios"));
            add("Tratamientos antibióticos previos", antibiotics.join("; "));
            var biologics = ["Adalimumab: " + legacyDecision("fhHSBioAda"), "Otros biológicos: " + legacyDecision("fhHSBioOtros")];
            if (legacyDecision("fhHSBioAda") === "Sí") biologics.push("Duración adalimumab: " + dermaValue("fhHSBioAdaDuracion"), "Motivo fin adalimumab: " + dermaValue("fhHSBioAdaMotivo"));
            if (legacyDecision("fhHSBioOtros") === "Sí") biologics.push("Fármaco: " + dermaValue("fhHSBioOtrosFarmaco"), "Motivo suspensión: " + dermaValue("fhHSBioOtrosMotivo"));
            add("Biológicos previos", biologics.join("; ")); add("Motivo clínico / línea terapéutica", dermaValue("fhHSMotivoClinico"));
        } else if (pathology === "Psoriasis") {
            add("PASI", dermaValue("fhPsPasi")); add("BSA", dermaValue("fhPsBsa")); add("DLQI", dermaValue("fhPsDlqi")); add("PGA", dermaValue("fhPsPga"));
            var psDecision = dermaDecision("fhPsSistemicoPrevio"); add("Tratamiento sistémico previo", psDecision);
            if (psDecision === "Sí") { add("Fármaco previo", dermaValue("fhPsSistemicoFarmaco")); add("Duración", dermaValue("fhPsSistemicoDuracion")); add("Motivo de cambio/suspensión", dermaValue("fhPsSistemicoMotivo")); }
            if (psDecision === "No") add("Motivo de no utilización o contraindicación", dermaValue("fhPsSistemicoNoMotivo"));
        } else if (pathology === "Dermatitis atópica") {
            add("EASI", dermaValue("fhDaEasi")); add("SCORAD", dermaValue("fhDaScorad")); add("DLQI o POEM", dermaValue("fhDaDlqiPoem"));
            var daDecision = dermaDecision("fhDaCiclosporinaPrevia"); add("Ciclosporina previa", daDecision);
            if (daDecision === "Sí") { add("Dosis", dermaValue("fhDaCiclosporinaDosis")); add("Duración", dermaValue("fhDaCiclosporinaDuracion")); add("Motivo de suspensión", dermaValue("fhDaCiclosporinaMotivo")); }
            if (daDecision === "No") add("Motivo de no utilización o contraindicación", dermaValue("fhDaCiclosporinaNoMotivo"));
        } else if (pathology === "Vitíligo") {
            add("Extensión afectada", dermaValue("fhVitExtension")); add("Afectación facial", dermaDecision("fhVitFacial")); add("Inhibidor tópico de calcineurina previo", dermaDecision("fhVitCalcineurinaPrevia")); add("Corticoides tópicos previos", dermaDecision("fhVitCorticoidesPrevios")); add("Observaciones clínicas", dermaValue("fhVitObservaciones"));
        } else if (pathology === "Alopecia areata") {
            add("Extensión superior al 50 % del cuero cabelludo", dermaDecision("fhAaExtension50")); add("Episodio actual superior a 6 meses", dermaDecision("fhAaEpisodio6Meses")); add("Corticoesteroides orales sistémicos en monoterapia o con inmunosupresores", dermaDecision("fhAaCorticoidesSistemicos")); add("Observaciones clínicas", dermaValue("fhAaObservaciones"));
        } else return { active: false, pathology: "", specific: [], common: [], lines: [], summary: "" };
        var common = [
            { label: "IMC", value: dermaValue("fhHSComorbImc") }, { label: "Tabaquismo", value: dermaValue("fhHSComorbTabaquismo") },
            { label: "Paquetes/año", value: dermaValue("fhHSComorbPaquetes") }, { label: "Diabetes", value: dermaDecision("fhHSComorbDiabetes") },
            { label: "HbA1c", value: dermaValue("fhHSComorbHba1c") }, { label: "Síndrome metabólico", value: dermaDecision("fhHSComorbSdMetabolico") },
            { label: "Infecciones recurrentes", value: dermaDecision("fhDermaComorbInfeccionesRecurrentes") },
            { label: "Riesgo o antecedentes cardiovasculares", value: dermaDecision("fhDermaComorbRiesgoCardiovascular") },
            { label: "Alteraciones neurológicas", value: dermaDecision("fhDermaComorbAlteracionesNeurologicas") },
            { label: "Antecedentes o riesgo de neoplasia", value: dermaDecision("fhDermaComorbRiesgoNeoplasia") },
            { label: "Otras comorbilidades", value: dermaValue("fhHSComorbOtras") }
        ];
        var lines = ["DATOS CLÍNICOS DE ORIGEN — " + pathology];
        specific.forEach(function (field) { lines.push(field.label + ": " + field.value); });
        lines.push("", "COMORBILIDADES DERMATOLOGÍA");
        common.forEach(function (field) { lines.push(field.label + ": " + field.value); });
        return { active: true, pathology: pathology, specific: specific, common: common, lines: lines, summary: lines.join("\n") };
    }

    function buildExcelGeneralObservations(context, dermaSummary) {
        context = context || {};
        var mode = isManualOrigin() ? currentManualService() : (modoActual || resolveModoFromOrigen(currentOrigenEntradaValue()));
        var sourceId = isManualOrigin() ? "fhManualObservaciones" : (mode === "derma" ? "fhDermaObservaciones" : (mode === "digestivo" ? "fhDigObservaciones" : ""));
        var existing = context.observaciones || (!isManualOrigin() && mode === "reuma" && context.patient && context.patient.observaciones) || "";
        var requestedJustification = requestedJustificationForExport();
        var otrasObservacionesActo = visibleElementValue("fhValObservaciones");
        var values = [
            existing,
            sourceId ? visibleElementValue(sourceId) : "",
            requestedJustification ? "Justificación clínica solicitada: " + requestedJustification : "",
            requestedWeightForExport() ? "Peso: " + requestedWeightForExport() : "",
            dermaSummary || "",
            otrasObservacionesActo ? "Otras observaciones del acto de validación: " + otrasObservacionesActo : ""
        ];
        var unique = [];
        values.forEach(function (value) {
            var text = explicitExportValue(value);
            if (text && unique.indexOf(text) === -1) unique.push(text);
        });
        return unique.join("\n\n");
    }

    function toggleBioAdaDetalle() {
        var cb = byId("fhHSBioAda");
        var detalle = byId("fhHSBioAdaDetalle");
        if (cb && detalle) detalle.classList.toggle("hidden", !cb.checked);
    }

    function toggleBioOtrosDetalle() {
        var cb = byId("fhHSBioOtros");
        var detalle = byId("fhHSBioOtrosDetalle");
        if (cb && detalle) detalle.classList.toggle("hidden", !cb.checked);
    }

    function toggleOtrosAtbDetalle() {
        var cb = byId("fhHSTtoOtrosAb");
        var row = byId("fhHSTtoOtrosAbTxtRow");
        if (cb && row) {
            row.classList.toggle("hidden", !cb.checked);
            if (!cb.checked) byId("fhHSTtoOtrosAbTxt").value = "";
        }
    }

    function resolveModoFromOrigen(origen) {
        if (origen === "derma" || origen === "reuma" || origen === "digestivo") return origen;
        if (origen === "excel_enfermeria") {
            return currentPatient && F.isEnfermeriaPatient(currentPatient)
                ? mapServiceToken(currentPatient.servicioSlug || currentPatient.servicio) : "";
        }
        if (origen === "manual_farmacia") return byId("fhServicioManual") ? byId("fhServicioManual").value || "" : "";
        if (origen === "demo_formacion") {
            // El paciente demo trae su servicio: FH-004 abre Reuma, no Dermatología.
            // Sin paciente resoluble se conserva el comportamiento previo ("derma").
            return mapServiceToken(currentPatient && (currentPatient.servicioSlug || currentPatient.servicio)) || "derma";
        }
        return "derma";
    }

    function formatImportedDate(rawValue) {
        var raw = String(rawValue || "").trim();
        if (!raw) return "";
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) return raw;
        if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
            var parts = raw.split("-");
            return parts[2] + "/" + parts[1] + "/" + parts[0];
        }
        if (/^\d+(?:\.\d+)?$/.test(raw)) {
            var serial = Number(raw);
            if (!isNaN(serial) && serial > 0) {
                var utcDays = Math.floor(serial - 25569);
                var utcValue = utcDays * 86400;
                var date = new Date(utcValue * 1000);
                if (!isNaN(date.getTime())) {
                    var day = String(date.getUTCDate()).padStart(2, "0");
                    var month = String(date.getUTCMonth() + 1).padStart(2, "0");
                    return day + "/" + month + "/" + date.getUTCFullYear();
                }
            }
        }
        return raw;
    }

    function setDermaFormReadonly(readonly) {
        var fields = ["fhDermaCip", "fhDermaPatologia", "fhDermaFecha", "fhDermaFarmaco",
            "fhDermaDosis", "fhDermaPrincipioActivo", "fhDermaVia", "fhDermaPauta",
            "fhDermaPautaOtro", "fhDermaInduccion", "fhDermaPeso", "fhDermaJustificacion",
            "fhDermaObservaciones", "fhDermaAnalitica"];
        fields.forEach(function (id) {
            var el = byId(id);
            if (!el) return;
            if (readonly) el.setAttribute("readonly", "readonly");
            else el.removeAttribute("readonly");
        });
        var pat = byId("fhDermaPatologia");
        if (pat) pat.disabled = readonly;
    }

    function mostrarFormulario(modo) {
        var origen = modo || (byId("fhOrigenEntrada") ? byId("fhOrigenEntrada").value : "");
        modoActual = resolveModoFromOrigen(origen);
        var isManual = origen === "manual_farmacia";
        var manualReady = isManual && manualSelectionReady();
        // WO #334: while the transient e-Orden presentation context is active
        // the redundant manual service/pathology gate is hidden and the
        // Dermatology request form is shown directly; visibility only.
        var presentation = activeEOrdenPresentation();
        if (presentation) modoActual = "derma";
        var manualGate = isManual && !presentation;
        byId("formServicioManual").classList.toggle("hidden", !manualGate);
        byId("formManualSolicitud").classList.toggle("hidden", !manualReady);
        // C2 (issue #340): ONE shared analítica/vacunación surface. Visible
        // for the manual-ready Farmacia entry AND for a recognized D17_EXT_V1
        // Dermatology e-Orden presentation context; otherwise hidden. Showing
        // it never writes anything: visibility only, no hidden/preemptive
        // clinical write. PreSalud-only, malformed/partial e-Orden, unrelated
        // service or conflicting context never reveal it (fail closed).
        byId("formAnaliticaVacunacion").classList.toggle("hidden", !manualReady && !presentation);
        byId("validationBlock").classList.toggle("hidden", manualGate ? !manualReady : false);
        byId("formDerma").classList.toggle("hidden", (manualGate || modoActual !== "derma") && !presentation);
        byId("formReuma").classList.toggle("hidden", manualGate || modoActual !== "reuma");
        byId("formDigestivo").classList.toggle("hidden", manualGate || modoActual !== "digestivo");
        setDermaFormReadonly(manualGate);
        setManualContextDisplay();
        toggleHSBlock();
        updateValidationModuleSummaries();
        updateSeguimientoHandoffLink();
        toggleCausalityModules();
    }

    function explicitRequestedDrug(patient) {
        if (!patient) return "";
        return patient.farmaco_solicitado
            || (patient.solicitud && patient.solicitud.requested_drug_name)
            || (patient.rawImport && patient.rawImport.farmaco_solicitado) || "";
    }

    function hydrateReumaForm(patient) {
        setText("fhReumaCip", patient && patient.cip ? patient.cip : "—");
        setText("fhReumaPatologia", patient && patient.patologia ? patient.patologia : "—");
        setText("fhReumaIndicacion", patient && patient.patologia_indicacion ? patient.patologia_indicacion : "—");
        setText("fhReumaOrigen", patient && patient.origen_solicitud ? "Excel Enfermería" : (patient && patient.tipo_origen ? "Enfermería / Inicio biológico" : "—"));
        setText("fhReumaFecha", patient && patient.fecha_solicitud ? patient.fecha_solicitud : "No informado");
        F.setValue("fhReumaFarmaco", explicitRequestedDrug(patient) || "");
        F.setValue("fhReumaDosis", patient?.dosis || "");
        // Conservar la vía literal importada aunque no pertenezca a la lista local.
        var route = patient?.via || '';
        if (route) ['fhReumaVia', 'fhValidadoVia'].forEach(function (id) {
            var select = byId(id);
            if (!select?.options || Array.from(select.options).some(function (o) { return o.value === route; })) return;
            var option = document.createElement('option');
            option.value = route;
            option.textContent = route;
            select.appendChild(option);
        });
        F.setValue("fhReumaVia", route);
        F.setValue("fhReumaPauta", patient?.pauta || "");
        paintCodigosPatologia();
    }

    function inferOrigenEntrada(context) {
        if (context.patient && F && typeof F.isEnfermeriaPatient === 'function' && F.isEnfermeriaPatient(context.patient)) {
            return 'excel_enfermeria';
        }
        if (context.patient && context.patient.cip && String(context.patient.cip).indexOf('CIP-DEMO-FH') !== -1) {
            return 'demo_formacion';
        }
        if (context.patient && context.patient.__farmaciaRawPatient) {
            return mapServiceToken(context.servicioSlug || context.servicio) || 'manual_farmacia';
        }
        if (context.cip || context.servicio || context.patologia) {
            return 'manual_farmacia';
        }
        return 'manual_farmacia';
    }

    function setOrigenEntrada(value) {
        var sel = byId('fhOrigenEntrada');
        if (!sel) return;
        sel.value = value;
    }

    function setTipoValidacion(value) {
        var sel = byId('fhTipoValidacion');
        if (!sel) return;
        sel.value = value || '';
        syncTypeNotice();
    }

    var lastService = '', lastPathology = '';
    function recordManualContext() {
        lastService = byId('fhServicioManual').value;
        lastPathology = byId('fhPatologiaManual').value;
    }
    function allowContextChange(control, previous) {
        if (previous === control.value || !isManualOrigin() || !lastPathology) return true;
        var clinical = ['fhManualFecha', 'fhManualPeso', 'fhManualJustificacion', 'fhManualObservaciones',
            'fhValEstado', 'fhValCita', 'fhValMotivo', 'fhValPendingReason', 'fhValObservaciones',
            'fhValidadoJustificacion', 'fhValidatedTreatmentRelation'].some(visibleElementValue);
        var prebiologic = Array.from(document.querySelectorAll('[id^="fhAnalitica"]')).some(function (el) {
            if (el.type === 'checkbox') return el.checked;
            if (el.tagName === 'SELECT') return el.selectedIndex > 0;
            return !!el.value;
        });
        if (!clinical && !prebiologic && !hasV2TreatmentData(validatedTreatmentV2()) &&
            !hasV2TreatmentData(requestedTreatmentV2()) && !otherDrugs.length) return true;
        if (!window.confirm('Se va a cambiar el servicio o la indicación. Aceptar permite revisar los datos o iniciar una solicitud nueva. Cancelar mantiene la ficha actual.')) {
            control.value = previous;
            saveValidationSelection();
            return false;
        }
        if (!window.confirm('¿Es una corrección de la misma solicitud? Aceptar conserva los datos para revisión y retira la decisión de FH. Cancelar permite elegir si quieres iniciar una solicitud nueva.')) {
            if (!window.confirm('¿Iniciar una solicitud nueva y descartar los datos de esta ficha? Cancelar conserva la ficha actual.')) {
                control.value = previous;
                saveValidationSelection();
                return false;
            }
            window.FarmaciaPatientFlowRuntime?.clearManualDraft?.('validacion');
            switchingPatient = true;
            window.location.replace('farmacia_validacion.html');
            return false;
        }
        ['fhValEstado','fhValMotivo','fhValPendingReason','fhValidatedTreatmentRelation','fhValCita'].forEach(function (id) { byId(id).value = ''; });
        syncValidationVisualState();
        return true;
    }

    function onServicioManualChange() {
        var serv = byId('fhServicioManual');
        var pat = byId('fhPatologiaManual');
        if (!serv || !pat) return;
        var val = serv.value;
        F.clearChildren(pat);
        var opts = val ? SERVICIO_PATOLOGIAS[val] : null;
        if (!opts) {
            var ph = document.createElement('option');
            ph.value = ''; ph.textContent = 'Seleccionar servicio primero...';
            pat.appendChild(ph);
            setManualContextDisplay();
            paintCodigosPatologia();
            mostrarFormulario('manual_farmacia');
            return;
        }
        var def = document.createElement('option');
        def.value = ''; def.textContent = 'Seleccionar patología...';
        pat.appendChild(def);
        opts.forEach(function (p) {
            var o = document.createElement('option');
            o.textContent = p;
            pat.appendChild(o);
        });
        modoActual = val;
        setManualContextDisplay();
        mostrarFormulario('manual_farmacia');
    }

    /* #1079/#1100: los campos CIE-10 y programa SES de la patología. Solo
       pinta; la tabla decide y no se infiere nada fuera de ella. */
    function paintCodigosPatologia() {
        var derma = byId("fhDermaPatologia");
        var digestivo = byId("fhDigPatologia");
        var reuma = byId("fhReumaPatologia");
        function pintaCodigos(idCie10, idSes, idAyuda, patologia) {
            var texto = patologia === null || patologia === undefined ? "" : String(patologia).trim();
            if (texto === "—") texto = "";
            var codigos = window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.camposCodigos === "function"
                ? window.FarmaciaCodigosPatologia.camposCodigos(texto)
                : { cie10: "", ses: "", ayuda: "" };
            var cie10 = byId(idCie10);
            var ses = byId(idSes);
            var ayuda = byId(idAyuda);
            if (cie10) cie10.value = codigos.cie10;
            if (ses) ses.value = codigos.ses;
            if (ayuda) ayuda.textContent = codigos.ayuda;
        }
        pintaCodigos("fhCie10Manual", "fhSesManual", "fhCodigosPatologia", selectedPatologia());
        pintaCodigos("fhDermaCie10", "fhDermaSes", "fhDermaCodigosAyuda", derma ? derma.value : "");
        pintaCodigos("fhDigCie10", "fhDigSes", "fhDigCodigosAyuda", digestivo ? digestivo.value : "");
        pintaCodigos("fhReumaCie10", "fhReumaSes", "fhReumaCodigosAyuda", currentPatient && currentPatient.patologia ? currentPatient.patologia : (reuma ? reuma.textContent : ""));
    }

    function onPatologiaManualChange() {
        setManualContextDisplay();
        paintCodigosPatologia();
        mostrarFormulario('manual_farmacia');
        toggleHSBlock();
        updateValidationModuleSummaries();
    }

    async function applyContext() {
        /* F4.3: la lectura del paciente pasa por la operación de aplicación
           async publicada (facade/contrato V2 → sesión → coexistencia legacy
           dentro del seam). Mismos estados visibles; sin lookup directo. */
        var context = await F.readPatientContext();
        currentPatient = context.patient || null;
        validationCip = (currentPatient && currentPatient.cip) || context.cip || "";
        var origen = inferOrigenEntrada(context);
        setOrigenEntrada(origen);
        setTipoValidacion(context.patient?.tipo_validacion || context.patient?.solicitud?.validation_type || '');
        if (origen === 'manual_farmacia') {
            var mappedService = mapServiceToken(context.servicioSlug || context.servicio);
            if (mappedService && byId('fhServicioManual')) {
                byId('fhServicioManual').value = mappedService;
                onServicioManualChange();
            }
            if (context.patologia && byId('fhPatologiaManual')) {
                var patManual = byId('fhPatologiaManual');
                var foundManual = false;
                for (var mi = 0; mi < patManual.options.length; mi++) {
                    if (patManual.options[mi].value === context.patologia || patManual.options[mi].textContent === context.patologia) {
                        patManual.value = patManual.options[mi].value || context.patologia;
                        foundManual = true;
                        break;
                    }
                }
                if (!foundManual && mappedService) {
                    var extraOpt = document.createElement('option');
                    extraOpt.value = context.patologia;
                    extraOpt.textContent = context.patologia;
                    extraOpt.selected = true;
                    patManual.appendChild(extraOpt);
                }
            }
            if (context.cip) F.setValue('fhManualCip', context.cip);
            setManualContextDisplay();
            paintCodigosPatologia();
        }

        if (context.cip) F.setValue('fhDermaCip', context.cip);
        if (context.patologia) F.setValue('fhDermaPatologia', context.patologia);
        paintCodigosPatologia();

        var isEnfPatient = currentPatient && F && typeof F.isEnfermeriaPatient === 'function'
            && F.isEnfermeriaPatient(currentPatient);
        if (context.patient) {
            var p = context.patient;
            var rawRequest = p.__farmaciaRawPatient ? (p.solicitud || {}) : null;
            var requestedDrug = rawRequest ? rawRequest.requested_drug_name : p.farmaco;
            var requestedDose = rawRequest ? rawRequest.requested_dose_text : p.dosis;
            var requestedSchedule = rawRequest ? (rawRequest.requested_schedule_label || rawRequest.requested_schedule_other_text) : p.pauta;
            var requestedRoute = rawRequest ? rawRequest.requested_route : p.via;
            if (!isEnfPatient) F.setValue('fhDermaFarmaco', requestedDrug);
            if (!isEnfPatient) F.setValue('fhDermaDosis', requestedDose);
            if (!isEnfPatient && requestedSchedule) {
                var pautaObj = P && typeof P.normalizePautaLabel === 'function' ? P.normalizePautaLabel(requestedSchedule) : null;
                F.setValue('fhDermaPauta', pautaObj ? pautaObj.pauta_codigo : '');
                if (pautaObj && pautaObj.pauta_codigo === 'OTRO' && pautaObj.pauta_otro_texto) {
                    F.setValue('fhDermaPautaOtro', pautaObj.pauta_otro_texto);
                    byId('fhDermaPautaOtro').classList.remove('hidden');
                } else {
                    F.setValue('fhDermaPautaOtro', '');
                    byId('fhDermaPautaOtro').classList.add('hidden');
                }
            }
            if (!isEnfPatient) F.setValue('fhDermaVia', mapViaToSelect(requestedRoute, byId('fhDermaVia')));
            if (rawRequest) {
                F.setValue('fhDermaFecha', rawRequest.request_date);
                F.setValue('fhDermaPrincipioActivo', rawRequest.requested_active_ingredient);
                F.setValue('fhDermaPeso', rawRequest.requested_weight_text);
                F.setValue('fhDermaJustificacion', rawRequest.requested_justification);
                F.setValue('fhDermaObservaciones', rawRequest.request_source_observations);
                F.setValue('fhDermaInduccion', rawRequest.requested_induction_status === 'yes' ? 'si' : (rawRequest.requested_induction_status === 'no' ? 'no' : ''));
            }
            F.setValue('fhDermaAnalitica', p.analitica);
            if (p.estado === 'pending') F.setValue('fhValEstado', 'pending');
            if (p.estado === 'validated') F.setValue('fhValEstado', 'validated');
            if (p.ihs4 !== undefined) F.setValue('fhHSIhs4', p.ihs4);
            if (p.hurley) F.setValue('fhHSHurley', p.hurley);
            if (p.dlqi !== undefined) F.setValue('fhHSDlqi', p.dlqi);
            if (p.localizacion) F.setValue('fhHSLocalizacion', p.localizacion);
            if (p.tiempoEvolucion) F.setValue('fhHSTiempoEvolucion', p.tiempoEvolucion);
            if (p.tratamientosPrevios) F.setValue('fhHSTratamientosPrevios', p.tratamientosPrevios);
            if (p.motivoClinico) F.setValue('fhHSMotivoClinico', p.motivoClinico);
            if (!isEnfPatient && p.principioActivo) F.setValue('fhDermaPrincipioActivo', p.principioActivo);

            if (p.__farmaciaRawPatient && p.validacion) {
                var rawValidation = p.validacion;
                F.setValue('fhValEstado', rawValidation.validation_result === 'validated' ? 'validated' : (rawValidation.validation_result === 'denied' ? 'denied' : (rawValidation.validation_result === 'pending' ? 'pending' : '')));
                F.setValue('fhValPendingReason', rawValidation.validation_pending_reason);
                F.setValue('fhValMotivo', rawValidation.validation_denial_reason);
                F.setValue('fhValidadoFarmaco', rawValidation.validated_drug_name);
                F.setValue('fhValidadoPrincipioActivo', rawValidation.validated_active_ingredient);
                F.setValue('fhValidadoPresentacion', rawValidation.validated_presentation);
                F.setValue('fhValidadoDosis', rawValidation.validated_dose_text);
                F.setValue('fhValidadoVia', mapViaToSelect(rawValidation.validated_route, byId('fhValidadoVia')));
                F.setValue('fhValidadoPauta', rawValidation.validated_schedule_code);
                F.setValue('fhValidadoPautaOtro', rawValidation.validated_schedule_other_text);
                F.setValue('fhValidadoInduccion', rawValidation.validated_induction_status === 'yes' ? 'si' : (rawValidation.validated_induction_status === 'no' ? 'no' : ''));
                F.setValue('fhValidatedTreatmentRelation', rawValidation.validated_treatment_relation);
            }

            if (p.tratamientosPreviosHS) {
                var hsTto = p.tratamientosPreviosHS;
                setChecked('fhHSTtoDoxiClinda', hsTto.doxiciclinaClindamicina);
                setChecked('fhHSTtoRifClinda', hsTto.rifampicinaClindamicina);
                setChecked('fhHSTtoOtrosAb', hsTto.otrosAtb);
                if (hsTto.otrosAtbTexto) F.setValue('fhHSTtoOtrosAbTxt', hsTto.otrosAtbTexto);
                toggleOtrosAtbDetalle();
            }

            if (p.biologicosPrevios) {
                var hsBio = p.biologicosPrevios;
                setChecked('fhHSBioAda', hsBio.adalimumab);
                if (hsBio.adalimumabDuracion) F.setValue('fhHSBioAdaDuracion', hsBio.adalimumabDuracion);
                if (hsBio.adalimumabMotivo) F.setValue('fhHSBioAdaMotivo', hsBio.adalimumabMotivo);
                setChecked('fhHSBioOtros', hsBio.otrosBiologicos);
                if (hsBio.otrosBiologicosFarmaco) F.setValue('fhHSBioOtrosFarmaco', hsBio.otrosBiologicosFarmaco);
                if (hsBio.otrosBiologicosMotivo) F.setValue('fhHSBioOtrosMotivo', hsBio.otrosBiologicosMotivo);
            }

            if (p.analiticaEstruct) {
                var an = p.analiticaEstruct;
                if (an.fecha) F.setValue('fhAnaliticaFecha', an.fecha);
                if (an.reciente) F.setValue('fhAnaliticaReciente', an.reciente);
                setChecked('fhAnaliticaHemograma', an.hemograma);
                setChecked('fhAnaliticaBioquimica', an.bioquimica);
                if (an.mantoux) F.setValue('fhAnaliticaMantoux', an.mantoux);
                if (an.serologiasVhb) F.setValue('fhAnaliticaSerologiasVhb', an.serologiasVhb);
                if (an.serologiasVhc) F.setValue('fhAnaliticaSerologiasVhc', an.serologiasVhc);
                if (an.serologiasVih) F.setValue('fhAnaliticaSerologiasVih', an.serologiasVih);
                if (!an.serologiasVhb && !an.serologiasVhc && !an.serologiasVih && an.serologias) {
                    F.setValue('fhAnaliticaSerologiasVhb', an.serologias);
                    F.setValue('fhAnaliticaSerologiasVhc', an.serologias);
                    F.setValue('fhAnaliticaSerologiasVih', an.serologias);
                }
                if (an.vacunacion) F.setValue('fhAnaliticaVacunacion', an.vacunacion);
                if (an.observaciones) F.setValue('fhAnaliticaObservaciones', an.observaciones);
                var triStateControls = {
                    infeccionesRecurrentes: 'fhDermaComorbInfeccionesRecurrentes',
                    riesgoCardiovascular: 'fhDermaComorbRiesgoCardiovascular',
                    alteracionesNeurologicas: 'fhDermaComorbAlteracionesNeurologicas',
                    riesgoNeoplasia: 'fhDermaComorbRiesgoNeoplasia'
                };
                Object.keys(triStateControls).forEach(function (key) {
                    if (!Object.prototype.hasOwnProperty.call(an, key)) return;
                    var value = an[key] === 'yes' ? 'si' : (an[key] === 'no' ? 'no' : '');
                    F.setValue(triStateControls[key], value);
                });
            }

            if (p.comorbilidades) {
                var com = p.comorbilidades;
                if (com.imc) F.setValue('fhHSComorbImc', com.imc);
                if (com.tabaquismo) F.setValue('fhHSComorbTabaquismo', com.tabaquismo);
                if (com.paquetesAno) F.setValue('fhHSComorbPaquetes', com.paquetesAno);
                if (com.diabetes) F.setValue('fhHSComorbDiabetes', com.diabetes);
                if (com.hba1c) F.setValue('fhHSComorbHba1c', com.hba1c);
                if (com.sindromeMetabolico) F.setValue('fhHSComorbSdMetabolico', com.sindromeMetabolico);
                if (com.otras) F.setValue('fhHSComorbOtras', com.otras);
            }
        }

        mostrarFormulario();
        toggleHSBlock();
        resetAllGroupBaselines();
        updateValidationModuleSummaries();

        if (isEnfPatient) {
            var enf = currentPatient;
            var enfServicio = enf.servicio || '';
            // Mantener el servicio tanto al abrir la solicitud como al restaurar la vista.
            var dig = modoActual === 'digestivo';
            var dermaTitle = document.querySelector('#formDerma h2.nx-tarjeta__titulo') || document.querySelector('.r02-datos.formDerma h2.nx-tarjeta__titulo');
            if (dermaTitle) {
                var sd = enfServicio || 'Enfermería / Inicio biológico';
                dermaTitle.textContent = '';
                dermaTitle.appendChild(document.createTextNode('Datos de solicitud — ' + sd));
            }
            var srvInput = byId('fhDermaServicioOrigen');
            if (srvInput) srvInput.value = enfServicio || 'Enfermería / Inicio biológico';
            F.setValue(dig ? 'fhDigCip' : 'fhDermaCip', enf.cip || '');
            var enfPat = enf.patologia || enf.patologia_indicacion || '';
            if (enfPat) {
                var patSelect = byId(dig ? 'fhDigPatologia' : 'fhDermaPatologia');
                if (patSelect) {
                    var found = false;
                    for (var pi = 0; pi < patSelect.options.length; pi++) {
                        if (patSelect.options[pi].value === enfPat || patSelect.options[pi].textContent === enfPat) {
                            patSelect.value = enfPat;
                            found = true; break;
                        }
                    }
                    if (!found) {
                        var newOpt = document.createElement('option');
                        newOpt.value = enfPat; newOpt.textContent = enfPat; newOpt.selected = true;
                        patSelect.appendChild(newOpt);
                    }
                }
            }
            var enfFarmaco = explicitRequestedDrug(enf);
            if (enfFarmaco && modoActual !== 'reuma') F.setValue(dig ? 'fhDigFarmaco' : 'fhDermaFarmaco', enfFarmaco);
            if (dig || modoActual === 'derma') {
                var fecha = formatImportedDate(enf.fecha_solicitud);
                if (/^\d{2}\/\d{2}\/\d{4}$/.test(fecha)) fecha = fecha.split('/').reverse().join('-');
                F.setValue(dig ? 'fhDigFecha' : 'fhDermaFecha', fecha || '');
                paintCodigosPatologia();
            }
            // Recuperar únicamente la fecha médica explícita, sin decidir el nuevo resultado.
            var pendiente = enf.reconciliacion_fh?.pendienteFH;
            if (pendiente?.fechaMedica && !visibleRequestedDateForExport()) {
                F.setValue(dig ? 'fhDigFecha' : modoActual === 'reuma' ? 'fhReumaFechaMedica' : 'fhDermaFecha',
                    pendiente.fechaMedica);
            }
            F.setValue('fhDermaDosis', '');
            F.setValue('fhDermaPeso', '');
            var indSel = byId('fhDermaInduccion');
            if (indSel) indSel.value = '';
            if (typeof applyEnfermeriaPrebioChips === 'function') applyEnfermeriaPrebioChips(enf);
            if (typeof hydrateUpperFormFromEnfermeria === 'function') hydrateUpperFormFromEnfermeria(enf);
            if (modoActual === 'reuma') {
                hydrateReumaForm(enf);
            }
            resetAllGroupBaselines();
            updateValidationModuleSummaries();
        }
    }

    function normalizePbValue(rawValue, key) {
        var v = rawValue === null || rawValue === undefined ? '' : String(rawValue).trim();
        var upper = v.toUpperCase();
        if (!v || v === '—') return { text: 'No informado', estado: 'no_informado' };

        var isBooleanPositive = function (val) {
            if (val === true || val === 1 || val === '1') return true;
            var s = String(val).trim().toUpperCase();
            return /^(SI|SÍ|OK|COMPLETO|COMPLETADA|COMPLETADO|NEGATIVO|NEGATIVA|NEGATIVOS)$/.test(s);
        };

        if (key === 'analiticaReciente') {
            if (/^(SI|SÍ|YES|OK)$/.test(upper)) return { text: 'OK', estado: 'ok' };
            if (upper === 'NO') return { text: 'No', estado: 'no' };
            if (upper === 'PENDIENTE') return { text: 'Pendiente', estado: 'pendiente' };
            return { text: 'No informado', estado: 'no_informado' };
        }
        if (key === 'hemograma' || key === 'bioquimica') {
            if (isBooleanPositive(rawValue)) return { text: 'OK', estado: 'ok' };
            if (upper === 'PENDIENTE') return { text: 'Pendiente', estado: 'pendiente' };
            if (rawValue === false || upper === 'NO') return { text: 'Sin verificar', estado: 'no_informado' };
            return { text: 'No informado', estado: 'no_informado' };
        }
        if (key === 'mantoux' || key === 'vhb' || key === 'vhc' || key === 'vih') {
            if (key === 'mantoux' && (upper === 'POSITIVE_TREATED' || /^POSITIV[OA]\s*[-_·]?\s*TRATAD[OA]$/.test(upper))) return { text: 'Positivo - tratado', estado: 'positivo_tratado' };
            if (upper.indexOf('NEGATIVO') !== -1 || upper === 'NEGATIVE') return { text: 'Negativo', estado: 'ok' };
            if (/^(POSITIVO|POSITIVA|ALTERADO|ALTERADA|REACTIVO|REACTIVA)$/.test(upper) || upper.indexOf('POSITIV') !== -1) return { text: 'Positivo/alterado', estado: 'alerta' };
            if (upper.indexOf('PENDIENTE') !== -1 || upper === 'PENDING') return { text: 'Pendiente', estado: 'pendiente' };
            if (/^(NO PRECISA|NO_PRECISA|NO APLICA|N\/A|NA)$/.test(upper)) return { text: 'No precisa', estado: 'no_precisa' };
            return { text: 'No informado', estado: 'no_informado' };
        }
        if (key === 'vacunacion') {
            if (/^(SI|SÍ|YES|OK|COMPLETO|COMPLETADA|COMPLETADO)$/.test(upper)) return { text: 'OK', estado: 'ok' };
            if (/^(NO PRECISA|NO_PRECISA|NO APLICA|N\/A|NA)$/.test(upper)) return { text: 'No precisa', estado: 'no_precisa' };
            if (/^NO$/.test(upper)) return { text: 'No', estado: 'no' };
            if (upper.indexOf('PENDIENTE') !== -1 || upper === 'PENDING') return { text: 'Pendiente', estado: 'pendiente' };
            return { text: 'No informado', estado: 'no_informado' };
        }
        return { text: v, estado: 'no_informado' };
    }

    function setPbChip(chipId, valueObj) {
        var chip = byId(chipId);
        if (!chip) return;
        var statusEl = chip.querySelector('.pb-chip__status') || byId(chipId.replace('pbChip', 'pbStatus').replace('Chip', 'Status'));
        if (!statusEl) statusEl = chip;
        statusEl.textContent = valueObj.text;
        statusEl.setAttribute('data-estado', valueObj.text);
        chip.setAttribute('data-estado', valueObj.text);
    }

    function setUpperPbChip(chipId, valueObj) {
        var chip = byId(chipId);
        if (!chip) return;
        var statusEl = chip.querySelector('.pb-chip__status') || byId(chipId.replace('upperPbChip', 'upperPbStatus'));
        if (!statusEl) statusEl = chip;
        statusEl.textContent = valueObj.text;
        statusEl.setAttribute('data-estado', valueObj.text);
        chip.setAttribute('data-estado', valueObj.text);
    }

    /* Paciente cargado solo si es el del CIP visible; sin CIP escrito aún, el
       cargado sigue siendo el de la pantalla. */
    function patientForVisibleCip() {
        var cip = visibleCipForExport();
        if (!currentPatient || !cip) return currentPatient;
        return String(currentPatient.cip || "").trim().toUpperCase() === cip.toUpperCase() ? currentPatient : null;
    }

    /* Medicina Preventiva «No» no dice que falte la vacunación. */
    function vaccinationFromPreventive(value) {
        return /^NO$/i.test(String(value || "").trim()) ? "" : value;
    }

    // La captura pertenece al primer CIP confirmado, incluso si se borra
    // temporalmente el campo. Cambiar de formulario no cambia de paciente.
    var validationCip = "";
    var switchingPatient = false;

    function sameValidationPatient(cip) {
        var rec = currentPatient?.reconciliacion_fh;
        if (rec?.reconciliable && ['READY_TO_CITE','DENIED_DO_NOT_CITE','RECONCILIATION_CONFLICT'].includes(rec.estado)) return false;
        if (currentPatient?.tipo_origen === 'enfermeria_v11_1' &&
            F.classifyEnfermeriaState(currentPatient) !== 'ok_farmacia') return false;
        return !switchingPatient && (!validationCip ||
            normalizeValidationV2Cip(cip) === normalizeValidationV2Cip(validationCip));
    }

    function refreshIdentityActions() {
        updateValidationExcelExportAvailability();
        updateSeguimientoHandoffLink();
    }

    function onValidationCipEdit(event) {
        var control = event.target;
        var next = control.value.trim();
        // El runtime guarda el formulario completo al recibir input/change.
        // No escribir un identificador en edición en el borrador anterior.
        if (!sameValidationPatient(next)) event.stopPropagation();
        if (event.type === "change" && next && !switchingPatient) {
            if (!validationCip) validationCip = next;
            if (!sameValidationPatient(next)) {
                var confirmed = (window.NexusConfirmarDescarte ? window.NexusConfirmarDescarte() : window.confirm("¿Cambiar de paciente? Se descartarán los datos sin guardar del paciente actual y se abrirá una validación nueva. Cancelar conserva el formulario."));
                control.value = validationCip;
                if (confirmed) {
                    // La navegación limpia también las filas dinámicas, el catálogo
                    // y la e-Orden. El runtime separa las sesiones por el puntero.
                    var pointer = window.FarmaciaPatientPointer;
                    if (pointer) pointer.write({ cip: next, patologia: "" });
                    var saved = pointer && pointer.read();
                    if (saved && saved.cip === next) {
                        switchingPatient = true;
                        window.FarmaciaPatientFlowRuntime?.clearManualDraft?.('validacion');
                        refreshIdentityActions();
                        window.location.replace("farmacia_validacion.html");
                        return;
                    }
                    alert("No se pudo abrir el nuevo paciente. Se conserva la validación anterior.");
                }
            }
        }
        refreshIdentityActions();
    }

    function mostrarOrigenEnfermeria(p) {
        const panel = byId('fhOrigenEnf11');
        if (!panel) return;
        const actual = p?.tipo_origen === 'enfermeria_v11_1';
        panel.classList.toggle('hidden', !actual);
        const box = byId('fhOrigenEnfDatos');
        box.replaceChildren();
        byId('pbChipMantoux').classList.toggle('hidden', actual);
        byId('upperPbChipMantoux').classList.toggle('hidden', actual);
        const editar = actual && modoActual === 'reuma';
        byId('fhReumaFechaMedica').classList.toggle('hidden', !editar);
        byId('fhReumaFecha').classList.toggle('hidden', editar);
        if (!actual) { setText('fhOrigenEnfResumen', ''); return; }
        setText('fhOrigenEnfResumen', [p.solicitud_id, 'Solicitado en origen: ' + valueOrDash(explicitRequestedDrug(p)), p.estado_prebiologico_enfermeria,
            p.reconciliacion_fh?.pendienteFH?.resumen,
            p.motivo_vigilancia, p.apto_iniciar_desde && 'Apto desde ' + p.apto_iniciar_desde].filter(Boolean).join(' · '));
        for (const f of F.detalleEnfermeria11(p)) {
            const item = document.createElement('div');
            item.className = 'dato-resumen';
            const label = document.createElement('span');
            label.className = 'dato-resumen__etiqueta';
            label.textContent = f.label;
            const value = document.createElement('span');
            value.className = 'dato-resumen__valor';
            value.textContent = f.display;
            item.append(label, value);
            box.appendChild(item);
        }
    }

    function manualVerification(id) {
        return { text: byId(id).checked ? 'Verificado por FH' : 'Sin verificar por FH' };
    }

    function updatePrebiologicoChips() {
        var p = patientForVisibleCip();
        var an = p && p.analiticaEstruct ? p.analiticaEstruct : null;
        var isEnf = p && F && typeof F.isEnfermeriaPatient === 'function' && F.isEnfermeriaPatient(p);
        var enf = isEnf ? p : null;
        mostrarOrigenEnfermeria(enf);
        if (enf?.tipo_origen === 'enfermeria_v11_1') {
            applyEnfermeriaPrebioChips(enf);
            return;
        }
        setPbChip('pbChipAnaliticaReciente', normalizePbValue(an ? an.reciente : (enf ? enf.analitica_estado : byId('fhAnaliticaReciente').value), 'analiticaReciente'));
        setPbChip('pbChipHemograma', an || enf
            ? normalizePbValue(an?.hemograma, 'hemograma')
            : manualVerification('fhAnaliticaHemograma'));
        setPbChip('pbChipBioquimica', an || enf
            ? normalizePbValue(an?.bioquimica, 'bioquimica')
            : manualVerification('fhAnaliticaBioquimica'));
        setPbChip('pbChipMantoux', normalizePbValue(an ? (an.mantoux || '') : (enf ? enf.mantoux_estado : byId('fhAnaliticaMantoux').value), 'mantoux'));
        setPbChip('pbChipIgra', normalizePbValue(enf ? enf.igra_estado : '', 'mantoux'));
        setPbChip('pbChipVhb', normalizePbValue(an ? (an.serologiasVhb || '') : (enf ? enf.vhb_estado : byId('fhAnaliticaSerologiasVhb').value), 'vhb'));
        setPbChip('pbChipVhc', normalizePbValue(an ? (an.serologiasVhc || '') : (enf ? enf.vhc_estado : byId('fhAnaliticaSerologiasVhc').value), 'vhc'));
        setPbChip('pbChipVih', normalizePbValue(an ? (an.serologiasVih || '') : (enf ? enf.vih_estado : byId('fhAnaliticaSerologiasVih').value), 'vih'));
        setPbChip('pbChipVacunacion', normalizePbValue(an ? an.vacunacion : (enf ? vaccinationFromPreventive(enf.medicina_preventiva_estado) : byId('fhAnaliticaVacunacion').value), 'vacunacion'));
        setPbChip('pbChipMedPreventiva', normalizePbValue(enf ? enf.medicina_preventiva_estado : (an ? an.medicinaPreventiva : ''), 'vacunacion'));
        /* Mirror upper section chips */
        var upperChipIds = [
            'upperPbChipAnaliticaReciente', 'upperPbChipMantoux', 'upperPbChipIgra',
            'upperPbChipVhb', 'upperPbChipVhc', 'upperPbChipVih',
            'upperPbChipVacunacion', 'upperPbChipMedPreventiva'
        ];
        var lowerChipIds = [
            'pbChipAnaliticaReciente', 'pbChipMantoux', 'pbChipIgra',
            'pbChipVhb', 'pbChipVhc', 'pbChipVih',
            'pbChipVacunacion', 'pbChipMedPreventiva'
        ];
        for (var ui = 0; ui < upperChipIds.length; ui++) {
            var lowerEl = byId(lowerChipIds[ui]);
            if (!lowerEl) continue;
            var lowerStatus = lowerEl.getAttribute('data-estado') || '';
            var lowerText = (lowerEl.querySelector('.pb-chip__status') || lowerEl).textContent || '';
            setUpperPbChip(upperChipIds[ui], { text: lowerText, estado: lowerStatus });
        }
        var obs = byId('fhPrebiologicoObservaciones');
        if (obs) obs.textContent = valueOrDash(an && an.observaciones ? an.observaciones : (enf ? (enf.observaciones_prebiologico || '') : byId('fhAnaliticaObservaciones').value));
        var gs = byId('fhPrebioGlobalStatus');
        if (gs && enf) {
            var parts = [];
            if (enf.estado_prebiologico_enfermeria) parts.push(enf.estado_prebiologico_enfermeria);
            if (enf.fecha_ok_farmacia) parts.push('Fecha: ' + formatImportedDate(enf.fecha_ok_farmacia));
            gs.textContent = parts.length ? parts.join(' · ') : '-';
        }
        var upperGs = byId('upperPrebioGlobalStatus');
        if (upperGs) {
            var gsParts = [];
            if (enf && enf.estado_prebiologico_enfermeria) gsParts.push(enf.estado_prebiologico_enfermeria);
            if (enf && enf.fecha_ok_farmacia) gsParts.push('Fecha: ' + formatImportedDate(enf.fecha_ok_farmacia));
            upperGs.textContent = gsParts.length ? gsParts.join(' · ') : '-';
        }
    }

    function applyEnfermeriaPrebioChips(enfP) {
        if (enfP?.tipo_origen === 'enfermeria_v11_1') {
            const campos = { AnaliticaReciente: null, Hemograma:null, Bioquimica:null, Mantoux:null,
                Igra:'igra_estado', Vhb:'vhb_estado', Vhc:'vhc_estado', Vih:'vih_estado',
                Vacunacion:'estado_vacunal', MedPreventiva:null };
            Object.entries(campos).forEach(([name,key]) => {
                const value = {text:key && enfP[key] || 'No informado'};
                setPbChip('pbChip'+name,value);
                setUpperPbChip('upperPbChip'+name,value);
            });
            setText('fhPrebiologicoObservaciones', [enfP.analitica_estado && 'Analítica de Enfermería: ' + enfP.analitica_estado,
                enfP.observaciones_prebiologico].filter(Boolean).join(' · ') || '—');
            const resumen = [enfP.estado_prebiologico_enfermeria,enfP.motivo_vigilancia].filter(Boolean).join(' · ');
            setText('fhPrebioGlobalStatus', resumen);
            setText('upperPrebioGlobalStatus', resumen);
            mostrarOrigenEnfermeria(enfP);
            return;
        }
        if (!enfP) return;
        var chipMap = [
            { id: 'pbChipAnaliticaReciente', value: enfP.analitica_estado, key: 'analiticaReciente' },
            { id: 'pbChipMantoux', value: enfP.mantoux_estado, key: 'mantoux' },
            { id: 'pbChipIgra', value: enfP.igra_estado, key: 'mantoux' },
            { id: 'pbChipVhb', value: enfP.vhb_estado, key: 'vhb' },
            { id: 'pbChipVhc', value: enfP.vhc_estado, key: 'vhc' },
            { id: 'pbChipVih', value: enfP.vih_estado, key: 'vih' },
            { id: 'pbChipVacunacion', value: vaccinationFromPreventive(enfP.medicina_preventiva_estado), key: 'vacunacion' },
            { id: 'pbChipMedPreventiva', value: enfP.medicina_preventiva_estado, key: 'vacunacion' }
        ];
        chipMap.forEach(function (m) {
            if (!m.value || String(m.value).trim() === '') return;
            setPbChip(m.id, normalizePbValue(m.value, m.key));
        });
        var obs = byId('fhPrebiologicoObservaciones');
        if (obs) obs.textContent = (enfP.observaciones_prebiologico && String(enfP.observaciones_prebiologico).trim()) ? enfP.observaciones_prebiologico : '-';
        var gs = byId('fhPrebioGlobalStatus');
        if (gs) {
            var parts = [];
            if (enfP.estado_prebiologico_enfermeria) parts.push(enfP.estado_prebiologico_enfermeria);
            if (enfP.fecha_ok_farmacia) parts.push('Fecha: ' + formatImportedDate(enfP.fecha_ok_farmacia));
            gs.textContent = parts.length ? parts.join(' · ') : '-';
        }
        /* Mirror upper chips for Enfermería patient */
        chipMap.forEach(function (m) {
            if (!m.value || String(m.value).trim() === '') return;
            var upperId = m.id.replace('pbChip', 'upperPbChip');
            setUpperPbChip(upperId, normalizePbValue(m.value, m.key));
        });
        var upperGs = byId('upperPrebioGlobalStatus');
        if (upperGs) {
            var uparts = [];
            if (enfP.estado_prebiologico_enfermeria) uparts.push(enfP.estado_prebiologico_enfermeria);
            if (enfP.fecha_ok_farmacia) uparts.push('Fecha: ' + formatImportedDate(enfP.fecha_ok_farmacia));
            upperGs.textContent = uparts.length ? uparts.join(' · ') : '-';
        }
    }

    function hydrateUpperFormFromEnfermeria(enfP) {
        // La confirmación del estudio propio de Farmacia requiere entrada explícita.
        if (enfP?.tipo_origen === 'enfermeria_v11_1') return;
        if (!enfP) return;
        function setChipVal(targetId, val) {
            if (!val || String(val).trim() === '') return;
            F.setValue(targetId, val);
            var g = document.querySelector('[data-chip-target="' + targetId + '"]');
            if (g) syncRadioGroup(g, val);
        }
        if (enfP.analitica_estado) {
            var au = String(enfP.analitica_estado).toUpperCase();
            if (/^(OK|COMPLETO|COMPLETADA|COMPLETADO|SI|SÍ)$/.test(au)) F.setValue('fhAnaliticaReciente', 'si');
            else if (/^NO$/.test(au)) F.setValue('fhAnaliticaReciente', 'no');
        }
        if (enfP.mantoux_estado) {
            var mu = String(enfP.mantoux_estado).toUpperCase();
            if (mu.indexOf('NEGATIVO') !== -1) setChipVal('fhAnaliticaMantoux', 'Negativo');
            else if (mu.indexOf('POSITIV') !== -1 && mu.indexOf('NO TRATAD') === -1 && mu.indexOf('TRATAD') !== -1) setChipVal('fhAnaliticaMantoux', 'Positivo - tratado');
            else if (mu.indexOf('PENDIENTE') !== -1) setChipVal('fhAnaliticaMantoux', 'Pendiente');
        }
        function setSerologia(hiddenId, raw) {
            if (!raw) return;
            var ru = String(raw).toUpperCase();
            if (ru.indexOf('NEGATIVO') !== -1) setChipVal(hiddenId, 'Negativo');
            else if (ru.indexOf('POSITIV') !== -1 || ru.indexOf('REACTIV') !== -1) setChipVal(hiddenId, 'Positivo');
            else if (ru.indexOf('PENDIENTE') !== -1) setChipVal(hiddenId, 'Pendiente');
        }
        setSerologia('fhAnaliticaSerologiasVhb', enfP.vhb_estado);
        setSerologia('fhAnaliticaSerologiasVhc', enfP.vhc_estado);
        setSerologia('fhAnaliticaSerologiasVih', enfP.vih_estado);
        if (enfP.medicina_preventiva_estado) {
            var mp = String(enfP.medicina_preventiva_estado).toUpperCase();
            if (/^(OK|COMPLETO|COMPLETADA|COMPLETADO)$/.test(mp)) setChipVal('fhAnaliticaVacunacion', 'si');
            else if (mp.indexOf('PENDIENTE') !== -1) setChipVal('fhAnaliticaVacunacion', 'pendiente');
        }
        if (enfP.observaciones_prebiologico && String(enfP.observaciones_prebiologico).trim()) {
            F.setValue('fhAnaliticaObservaciones', enfP.observaciones_prebiologico);
        }
    }

    function syncRadioGroup(group, value) {
        var radios = group.querySelectorAll('input[type="radio"]');
        radios.forEach(function (radio) {
            radio.checked = radio.value === value;
        });
    }

    function initAnaliticaChips() {
        var groups = document.querySelectorAll("[data-chip-target]");
        groups.forEach(function (group) {
            var targetId = group.getAttribute("data-chip-target");
            var radios = group.querySelectorAll('input[type="radio"]');
            radios.forEach(function (radio) {
                radio.addEventListener("change", function () {
                    var hidden = byId(targetId);
                    if (hidden) hidden.value = this.value;
                    updateValidationModuleSummaries();
                    saveValidationSelection();
                });
            });
            var hidden = byId(targetId);
            if (hidden && hidden.value) syncRadioGroup(group, hidden.value);
        });
    }

    function treatmentSummary(treatment) {
        return {
            farmaco: valueOrDash(treatment.drugName),
            principioActivo: valueOrDash(treatment.activeIngredient),
            dosis: valueOrDash(treatment.doseText),
            via: valueOrDash(treatment.route),
            pauta: valueOrDash(treatment.scheduleOtherText || treatment.scheduleLabel || treatment.scheduleCode),
            induccion: treatment.inductionStatus === "si" ? "Sí" : (treatment.inductionStatus === "no" ? "No" : "—"),
            presentacion: valueOrDash(treatment.presentation)
        };
    }

    function currentTreatmentSummary() {
        var decision = validationDecision();
        var summary = treatmentSummary(decision.result === "validated" ? validatedTreatmentV2() : {});
        summary.observacionesFh = valueOrDash(decision.pharmacyObservations);
        return summary;
    }

    function requestedTreatmentSummary() {
        var summary = treatmentSummary(requestedTreatmentV2());
        summary.justificacion = valueOrDash(requestedJustificationForExport());
        return summary;
    }

    /* Peso y observaciones de la solicitud: solo lo escrito en el formulario
       de origen visible (#1160). */
    function requestedWeightForExport() {
        var mode = isManualOrigin() ? "" : (modoActual || resolveModoFromOrigen(currentOrigenEntradaValue()));
        // Reuma no tiene campo de peso: nunca se lee el del formulario oculto de Dermatología.
        if (mode === "reuma") return explicitExportValue(((patientForVisibleCip() || {}).solicitud || {}).requested_weight_text);
        return visibleElementValue(requestedFieldIds().peso);
    }

    function requestedObservationsForExport() {
        var mode = isManualOrigin() ? "" : (modoActual || resolveModoFromOrigen(currentOrigenEntradaValue()));
        if (mode === "reuma") return explicitExportValue((patientForVisibleCip() || {}).observaciones);
        return visibleElementValue(requestedFieldIds().observaciones);
    }

    /* Estudio prebiológico para la fila Excel: los mismos estados que se ven
       en pantalla y van al texto. «Pendiente» es un dato; sin informar, vacío. */
    function prebiologicoForExport() {
        function estado(id) {
            var el = byId(id);
            var text = el ? String(el.textContent || "").trim() : "";
            return /^(|-|—|No informado)$/.test(text) ? "" : text;
        }
        var serologias = [["VHB", "pbStatusVhb"], ["VHC", "pbStatusVhc"], ["VIH", "pbStatusVih"]]
            .map(function (item) { var value = estado(item[1]); return value ? item[0] + ": " + value : ""; })
            .filter(Boolean).join("; ");
        var datos = { tb: estado("pbStatusMantoux") || estado("pbStatusIgra"), serologias: serologias, vacunas: estado("pbStatusVacunacion") };
        return datos.tb || datos.serologias || datos.vacunas ? datos : null;
    }

    function requestedJustificationForExport() {
        var ids = requestedFieldIds();
        var explicit = visibleElementValue(ids.justificacion);
        if (explicit) return explicit;
        if (!isManualOrigin() && isHSPathology()) return visibleElementValue("fhHSMotivoClinico");
        return "";
    }

    function updateSolicitadoSummary() {
        setValidationRelationError(relationDiscrepancy());
        var summary = requestedTreatmentSummary();
        setText("fhSolicitadoFarmaco", summary.farmaco);
        setText("fhSolicitadoDosis", summary.dosis);
        setText("fhSolicitadoVia", summary.via);
        setText("fhSolicitadoPauta", summary.pauta);
        setText("fhSolicitadoInduccion", summary.induccion);
        setText("fhSolicitadoPrincipioActivo", summary.principioActivo);
        setText("fhSolicitadoJustificacion", summary.justificacion);
        var indRow = byId("fhSolicitadoInduccionRow");
        if (indRow) indRow.classList.toggle("hidden", !summary.induccion || summary.induccion === "—");
    }

    function updateValidationModuleSummaries() {
        updateSolicitadoSummary();
        updatePrebiologicoChips();
    }

    function updateSeguimientoHandoffLink() {
        var link = byId('fhGoSeguimientoLink');
        if (!link) return;
        if (!sameValidationPatient(selectedCip()) || (isManualOrigin() && !manualSelectionReady())) {
            link.removeAttribute('data-fh-cip');
            link.removeAttribute('data-fh-patologia');
            link.removeAttribute('href');
            return;
        }
        if (!isManualOrigin() && !currentPatient) {
            link.removeAttribute('href');
            return;
        }
        /* #714 tramo 1: ni cip ni patologia en la URL; el paciente va en el
           puntero de sessionStorage y se fija con data-fh-cip en el enlace. */
        var params = [];
        var cip = selectedCip();
        var patologia = selectedPatologia();
        params.push('servicio=' + encodeURIComponent(serviceSlugFromMode(isManualOrigin() ? currentManualService() : modoActual)));
        params.push('entrada=' + encodeURIComponent('seguimiento'));
        if (cip && cip !== 'CIP-DEMO-FH-XXX') {
            link.setAttribute('data-fh-cip', cip);
            link.setAttribute('data-fh-patologia', patologia && patologia !== '—' ? patologia : '');
        } else {
            link.removeAttribute('data-fh-cip');
            link.removeAttribute('data-fh-patologia');
        }
        link.href = 'farmacia_seguimiento.html' + (params.length ? ('?' + params.join('&')) : '');
    }

    function mapViaToSelect(catalogVia, control) {
        var mapped = "";
        if (C && typeof C.mapCatalogViaToSelect === "function") mapped = C.mapCatalogViaToSelect(catalogVia);
        var v = String(catalogVia || "").trim().toLowerCase();
        if (!mapped && v) {
            if (v.indexOf("subcut") !== -1 || v === "sc" || v === "s.c." || v === "subcutanea" || v === "subcutáneo") mapped = "SC";
            else if (v.indexOf("intraven") !== -1 || v === "iv" || v === "i.v." || v === "intravenosa" || v === "intravenoso") mapped = "IV";
            else if (v.indexOf("oral") !== -1 || v === "vo" || v === "v.o.") mapped = "Oral";
            else if (v.indexOf("intramus") !== -1 || v === "im" || v === "i.m.") mapped = "IM";
            else mapped = "Otra";
        }
        if (!control || !control.options || !control.options.length) return mapped;
        var supported = Array.from(control.options).map(function (option) { return option.value || option.text || option.textContent || ""; });
        if (supported.indexOf(mapped) !== -1) return mapped;
        return mapped && supported.indexOf("Otra") !== -1 ? "Otra" : "";
    }

    function catalogContext(slot) {
        return { slot: slot, cip: selectedCip() };
    }

    function explicitExportValue(value) {
        var text = value === null || value === undefined ? "" : String(value).trim();
        if (text === "—" || text === "-" || text === "Pendiente" || text === "No informado" || text === "Pendiente de completar por Farmacia") return "";
        return text;
    }

    function visibleElementValue(id) {
        var el = byId(id);
        if (!el) return "";
        return explicitExportValue(el.value !== undefined ? el.value : el.textContent);
    }

    function visiblePauta(pautaId, pautaOtroId) {
        var select = byId(pautaId);
        var code = select ? explicitExportValue(select.value) : "";
        var label = "";
        if (select && code && select.options && select.selectedIndex >= 0 && select.options[select.selectedIndex]) {
            label = explicitExportValue(select.options[select.selectedIndex].textContent || select.options[select.selectedIndex].text);
        }
        var other = code === "OTRO" ? visibleElementValue(pautaOtroId) : "";
        return { codigo: code, label: code === "OTRO" ? other : label, otro: other };
    }

    function treatmentValuesFromIds(ids) {
        var pauta = visiblePauta(ids.pauta, ids.pautaOtro);
        return {
            farmaco: visibleElementValue(ids.farmaco),
            principioActivo: visibleElementValue(ids.principioActivo),
            dosis: visibleElementValue(ids.dosis),
            via: visibleElementValue(ids.via),
            pautaCodigo: pauta.codigo,
            pautaLabel: pauta.label,
            pautaOtro: pauta.otro,
            presentacion: visibleElementValue(ids.presentacion)
        };
    }

    function requestedTreatmentValuesForExport() {
        if (isManualOrigin()) return treatmentValuesFromIds(requestedFieldIds());
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        if (mode === "reuma") {
            var reumaValues = treatmentValuesFromIds({
                farmaco: "fhReumaFarmaco", principioActivo: "", dosis: "fhReumaDosis", via: "fhReumaVia",
                pauta: "", pautaOtro: "", presentacion: ""
            });
            var explicitReumaSchedule = visibleElementValue("fhReumaPauta");
            if (explicitReumaSchedule) {
                var normalizedReumaSchedule = P && typeof P.getPautaByLabel === "function"
                    ? P.getPautaByLabel(explicitReumaSchedule) : null;
                var reumaScheduleCode = normalizedReumaSchedule && normalizedReumaSchedule.pauta_codigo
                    ? normalizedReumaSchedule.pauta_codigo : "OTRO";
                reumaValues.pautaCodigo = reumaScheduleCode;
                reumaValues.pautaOtro = reumaScheduleCode === "OTRO"
                    ? explicitExportValue((normalizedReumaSchedule && normalizedReumaSchedule.pauta_otro_texto) || explicitReumaSchedule) : "";
                reumaValues.pautaLabel = reumaScheduleCode === "OTRO"
                    ? reumaValues.pautaOtro
                    : explicitExportValue(normalizedReumaSchedule.pauta_label);
            }
            return reumaValues;
        }
        if (mode === "digestivo") {
            return treatmentValuesFromIds({
                farmaco: "fhDigFarmaco", principioActivo: "", dosis: "fhDigDosis", via: "fhDigVia",
                pauta: "fhDigPauta", pautaOtro: "fhDigPautaOtro", presentacion: ""
            });
        }
        return treatmentValuesFromIds(requestedFieldIds());
    }

    function exactCatalogSnapshot(slot, cip, visibleName) {
        if (!cip || !visibleName || !C || typeof C.getSnapshot !== "function") return null;
        var snapshot = C.getSnapshot({ slot: slot, cip: cip });
        return sameVisibleDrugName(snapshot, visibleName) ? snapshot : null;
    }

    function treatmentV2FromValues(values, inductionValue, snapshot) {
        return {
            drugName: explicitExportValue(values.farmaco) || null,
            activeIngredient: explicitExportValue(values.principioActivo) || null,
            presentation: explicitExportValue(values.presentacion) || null,
            doseText: explicitExportValue(values.dosis) || null,
            route: explicitExportValue(values.via) || null,
            scheduleCode: explicitExportValue(values.pautaCodigo) || null,
            scheduleLabel: explicitExportValue(values.pautaLabel) || null,
            scheduleOtherText: explicitExportValue(values.pautaOtro) || null,
            inductionStatus: explicitExportValue(inductionValue) || null,
            selectedDrugId: snapshot ? explicitExportValue(snapshot.selected_drug_id || snapshot.drug_id) || null : null,
            catalogSource: snapshot ? explicitExportValue(snapshot.source_type) || null : null,
            nationalCode: snapshot ? explicitExportValue(snapshot.codigo_nacional_snapshot) || null : null,
            registrationNumber: snapshot ? explicitExportValue(snapshot.nregistro_snapshot) || null : null
        };
    }

    function requestedTreatmentV2() {
        var values = requestedTreatmentValuesForExport();
        var cip = visibleCipForExport();
        var snapshot = exactCatalogSnapshot("validacion.solicitado", cip, values.farmaco);
        if (snapshot && !values.presentacion) values.presentacion = explicitExportValue(snapshot.presentacion_snapshot);
        var inductionValue = visibleElementValue(requestedFieldIds().induccion);
        return treatmentV2FromValues(values, inductionValue, snapshot);
    }

    function validatedTreatmentV2() {
        var values = treatmentValuesFromIds({
            farmaco: "fhValidadoFarmaco", principioActivo: "fhValidadoPrincipioActivo", presentacion: "fhValidadoPresentacion",
            dosis: "fhValidadoDosis", via: "fhValidadoVia", pauta: "fhValidadoPauta", pautaOtro: "fhValidadoPautaOtro"
        });
        var snapshot = exactCatalogSnapshot("validacion.validado", visibleCipForExport(), values.farmaco);
        return treatmentV2FromValues(values, visibleElementValue("fhValidadoInduccion"), snapshot);
    }

    function hasV2TreatmentData(treatment) {
        return Object.keys(treatment).some(function (key) { return treatment[key] !== null; });
    }

    function getValidatedTreatmentRelation() {
        return visibleElementValue("fhValidatedTreatmentRelation") || null;
    }

    function applyRequestedAsValidatedExplicitly() {
        commitPendingTypingForCopy();
        var requested = requestedTreatmentV2();
        if (!hasV2TreatmentData(requested)) return false;
        var existing = validatedTreatmentV2();
        var differentExisting = hasV2TreatmentData(existing) && JSON.stringify(existing) !== JSON.stringify(requested);
        if (differentExisting && typeof window.confirm === "function" && !window.confirm("El tratamiento validado contiene datos distintos. ¿Desea sustituirlos por el tratamiento solicitado?")) return false;
        var assignments = {
            fhValidadoFarmaco: requested.drugName,
            fhValidadoPrincipioActivo: requested.activeIngredient,
            fhValidadoPresentacion: requested.presentation,
            fhValidadoDosis: requested.doseText,
            fhValidadoVia: requested.route,
            fhValidadoPauta: requested.scheduleCode,
            fhValidadoPautaOtro: requested.scheduleOtherText,
            fhValidadoInduccion: requested.inductionStatus
        };
        Object.keys(assignments).forEach(function (id) { if (byId(id)) byId(id).value = assignments[id] || ""; });
        if (byId("fhValidadoPautaOtro")) byId("fhValidadoPautaOtro").classList.toggle("hidden", requested.scheduleCode !== "OTRO");
        if (byId("fhValidatedTreatmentRelation")) byId("fhValidatedTreatmentRelation").value = "same_as_requested";
        syncDecisionPresentation();
        var requestedSnapshot = exactCatalogSnapshot("validacion.solicitado", visibleCipForExport(), requested.drugName);
        if (requestedSnapshot && C && typeof C.selectDrug === "function") {
            C.selectDrug({
                drug_id: requestedSnapshot.selected_drug_id || requestedSnapshot.drug_id || "",
                source_type: requestedSnapshot.source_type || "",
                nombre_comercial: requestedSnapshot.nombre_snapshot || requestedSnapshot.nombre_comercial || "",
                display_name: requestedSnapshot.nombre_snapshot || requestedSnapshot.nombre_comercial || "",
                principio_activo: requestedSnapshot.principio_activo_snapshot || "",
                nombre_presentacion: requestedSnapshot.presentacion_snapshot || "",
                dosis: requestedSnapshot.dosis_presentacion || "",
                via: requestedSnapshot.via_snapshot || "",
                codigo_nacional: requestedSnapshot.codigo_nacional_snapshot || "",
                nregistro: requestedSnapshot.nregistro_snapshot || ""
            }, { slot: "validacion.validado", cip: visibleCipForExport() }, { proposal_values: Object.assign({}, requestedSnapshot.proposal_values || {}) });
        }
        if (requestedSnapshot) {
            loadValidatedEnvases(requestedSnapshot.source_type === "CIMA" ? (requestedSnapshot.nregistro_snapshot || "") : "");
        } else {
            resetValidatedEnvase();
        }
        resetOneGroupBaseline("validado");
        var sourceKey = currentRequestedGroupKey();
        var sourceGroup = sourceKey ? treatmentGroup(sourceKey) : null;
        if (sourceGroup) {
            var sourceState = groupState(sourceKey);
            var sourceDose = sourceGroup.fields.filter(function (id) { return /Dosis$/.test(id); })[0];
            var sourceVia = sourceGroup.fields.filter(function (id) { return /Via$/.test(id); })[0];
            var targetState = groupState("validado");
            if (sourceDose && sourceState.proposed[sourceDose]) targetState.proposed.fhValidadoDosis = true;
            if (sourceVia && sourceState.proposed[sourceVia]) targetState.proposed.fhValidadoVia = true;
        }
        updateValidationModuleSummaries();
        return true;
    }

    function hasExplicitTherapeuticData(values) {
        return !!(values && [
            values.farmaco, values.principioActivo, values.dosis, values.via,
            values.pautaCodigo, values.pautaLabel, values.pautaOtro, values.presentacion
        ].some(function (value) { return explicitExportValue(value) !== ""; }));
    }

    function sameVisibleDrugName(snapshot, visibleName) {
        var normalize = function (value) { return explicitExportValue(value).toLocaleLowerCase("es"); };
        var name = normalize(visibleName);
        if (!snapshot || !name) return false;
        return [snapshot.nombre_snapshot, snapshot.nombre_comercial]
            .some(function (candidate) { return normalize(candidate) === name; });
    }

    function treatmentLineForExport(values, slot, cip) {
        if (!hasExplicitTherapeuticData(values)) return null;
        var line = {
            farmaco_nombre: values.farmaco,
            principio_activo: values.principioActivo,
            dosis_texto: values.dosis && values.presentacion && values.dosis !== values.presentacion
                ? values.dosis + " · " + values.presentacion
                : (values.dosis || values.presentacion),
            presentacion: values.presentacion,
            via: values.via,
            pauta_codigo: values.pautaCodigo,
            pauta_label: values.pautaLabel,
            pauta_otro_texto: values.pautaOtro
        };
        var snapshot = C && typeof C.getSnapshot === "function" ? C.getSnapshot({ slot: slot, cip: cip }) : null;
        if (sameVisibleDrugName(snapshot, values.farmaco)) {
            line.selected_drug_id = snapshot.selected_drug_id || snapshot.drug_id || "";
            line.source_type = snapshot.source_type || "";
            line.codigo_nacional = snapshot.codigo_nacional_snapshot || "";
            line.nregistro = snapshot.nregistro_snapshot || "";
        }
        return line;
    }

    function visibleCipForExport() {
        if (isManualOrigin()) return visibleElementValue("fhManualCip");
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        if (!mode) return "";
        if (mode === "reuma") return visibleElementValue("fhReumaCip");
        if (mode === "digestivo") return visibleElementValue("fhDigCip");
        return visibleElementValue("fhDermaCip");
    }

    function visibleServiceForExport() {
        if (isManualOrigin()) return currentManualService() ? serviceLabelFromMode(currentManualService()) : "";
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        return mode ? serviceLabelFromMode(mode) : "";
    }

    function visiblePatologiaForExport() {
        if (isManualOrigin()) return explicitExportValue(currentManualPatologia());
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        if (mode === "reuma") return visibleElementValue("fhReumaPatologia");
        if (mode === "digestivo") return visibleElementValue("fhDigPatologia");
        return visibleElementValue("fhDermaPatologia");
    }

        /* Issue #366: identidad de la solicitud Enfermeria v6 que origina el
           acto de Validacion. Se transporta SOLO si llega explicita con el
           contexto soportado (paciente importado con solicitud_id). Nunca se
           deriva de CIP, farmaco o fecha, y el origen manual de Farmacia
           siempre exporta vacio (la ausencia no se sustituye por heuristica). */
        function visibleSolicitudIdForExport() {
            if (isManualOrigin()) return "";
            var patient = currentPatient;
            var explicit = patient
                ? (patient.solicitud_id
                    || (patient.rawImport && patient.rawImport.solicitud_id)
                    || "")
                : "";
            return explicitExportValue(explicit);
        }

    function checkRequestForCopy() {
        function stop(id, message) {
            lastValidationCopyCancelMessage = message;
            window.alert(message);
            byId(id)?.focus();
            return false;
        }
        if (!visibleElementValue('fhTipoValidacion')) return stop('fhTipoValidacion', 'Selecciona el tipo de validación.');
        const id = requestedFieldIds().fecha;
        const raw = visibleRequestedDateForExport();
        const date = /^\d{2}\/\d{2}\/\d{4}$/.test(raw) ? raw.split('/').reverse().join('-') : raw;
        const today = new Date();
        const act = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        if (byId(id)?.validity?.badInput || (date && !/^\d{4}-\d\d-\d\d$/.test(date))) {
            return stop(id, 'Revisa la fecha de solicitud médica.');
        }
        if (date && date > act) return stop(id, 'La solicitud médica no puede ser posterior al acto de validación.');
        const notes = byId('fhValObservaciones');
        const prefix = 'Fecha de solicitud médica desconocida · ';
        const exception = notes.value.split('\n').find(line => line.startsWith(prefix));
        if (date && exception) return stop(notes.id, 'La fecha ya está informada. Revisa y retira la excepción de las observaciones.');
        if (date || byId('fhValEstado').value === 'pending') return true;
        if (exception && exception.slice(prefix.length).trim()) return true;
        const reason = window.prompt('Falta la fecha de solicitud médica. Para cerrar por excepción, indica el motivo. Se añadirá a las observaciones del acto sin asignar una fecha.');
        if (!reason?.trim()) {
            lastValidationCopyCancelMessage = 'Falta la fecha de solicitud médica o el motivo de la excepción.';
            byId(id)?.focus();
            return false;
        }
        notes.value = [notes.value.trim(), prefix + reason.trim()].filter(Boolean).join('\n');
        notes.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
    }

    function visibleRequestedDateForExport() {
        if (isManualOrigin()) return visibleElementValue("fhManualFecha");
        var mode = modoActual || resolveModoFromOrigen(currentOrigenEntradaValue());
        if (mode === "digestivo") return visibleElementValue("fhDigFecha");
        if (mode === "derma") return visibleElementValue("fhDermaFecha");
        if (mode === 'reuma' && currentPatient?.tipo_origen === 'enfermeria_v11_1') return visibleElementValue("fhReumaFechaMedica");
        return currentPatient ? explicitExportValue(currentPatient.fecha_solicitud) : "";
    }

    function normalizeValidationExportStatus(value) {
        var normalized = explicitExportValue(value).toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (normalized === "pending" || normalized === "pendiente") {
            return { resultadoValidacion: "pendiente", estadoRegistro: "pendiente", canCopy: true };
        }
        if (normalized === "validated" || normalized === "validado") {
            return { resultadoValidacion: "validado", estadoRegistro: "completado", canCopy: true };
        }
        if (normalized === "denied" || normalized === "denegado") {
            return { resultadoValidacion: "denegado", estadoRegistro: "completado", canCopy: true };
        }
        return { resultadoValidacion: "", estadoRegistro: "", canCopy: false };
    }

    function buildValidationExcelExportData() {
        var status = normalizeValidationExportStatus(visibleElementValue("fhValEstado"));
        var cip = visibleCipForExport();
        var validated = treatmentValuesFromIds({
            farmaco: "fhValidadoFarmaco", principioActivo: "fhValidadoPrincipioActivo", dosis: "fhValidadoDosis",
            via: "fhValidadoVia", pauta: "fhValidadoPauta", pautaOtro: "fhValidadoPautaOtro",
            presentacion: "fhValidadoPresentacion"
        });
        var decision = validationDecision();
        var useValidated = decision.result === "validated" && hasExplicitTherapeuticData(validated);
        var values = useValidated ? validated : requestedTreatmentValuesForExport();
        var slot = useValidated ? "validacion.validado" : "validacion.solicitado";
        return {
            canCopy: status.canCopy && Boolean(cip) && sameValidationPatient(cip),
            resultadoValidacion: status.resultadoValidacion,
            estadoRegistro: status.estadoRegistro,
            cip: cip,
            servicio: visibleServiceForExport(),
            patologia: visiblePatologiaForExport(),
            fechaSolicitud: visibleRequestedDateForExport(),
            tipoValidacion: visibleElementValue("fhTipoValidacion"),
            profesional: visibleElementValue("fhValFarmaceutico"),
            motivo: decision.denialReason || decision.pendingReason || "",
            obsValidacion: decision.pharmacyObservations || "",
            otrasObservacionesActo: visibleElementValue("fhValObservaciones"),
            dermaClinicalSummary: buildDermaClinicalSummary().summary,
            prebiologico: prebiologicoForExport(),
            slot: slot,
            lineaActual: treatmentLineForExport(values, slot, cip),
            /* Issue #366: exact request identity ("" when absent). */
            solicitudId: visibleSolicitudIdForExport()
        };
    }

    function updateValidationExcelExportAvailability() {
        var cipReady = Boolean(visibleCipForExport()) && sameValidationPatient(visibleCipForExport());
        var statusReady = normalizeValidationExportStatus(visibleElementValue("fhValEstado")).canCopy;
        var txtBtn = byId("fhValExportTxt");
        var csvBtn = byId("fhValExportCsv");
        var excelBtn = byId("fhValExcelExportBtn");
        if (txtBtn) txtBtn.disabled = !(cipReady && statusReady);
        if (csvBtn) csvBtn.disabled = !(cipReady && statusReady);
        if (excelBtn) excelBtn.disabled = !(cipReady && statusReady) || excelBtn.dataset?.bookReady === 'no' || excelBtn.dataset?.copying === 'yes';
    }

    function ensureCipForExport() {
        if (visibleCipForExport() && sameValidationPatient(visibleCipForExport())) return true;
        alert("Introduce un CIP sintético no vacío antes de exportar.");
        updateValidationExcelExportAvailability();
        return false;
    }

    // A concrete catalogue entry is the only kind a pharmacist can select.
    // Listing an entry without presentation or dose offered a visible option
    // whose click silently did nothing at all.
    function selectableCatalogResults(results) {
        if (!results || !results.length) return [];
        if (!C || typeof C.isConcreteCatalogSelection !== "function") return results;
        return results.filter(function (drug) { return C.isConcreteCatalogSelection(drug); });
    }

    function reconcileSelection(current, previous, drug, slot) {
        if (C && typeof C.reconcileCatalogSelection === "function") {
            return C.reconcileCatalogSelection(current, previous, drug, slot);
        }
        var helper = window.FarmaciaTratamiento;
        if (helper && typeof helper.reconcileCatalogSelection === "function") {
            return helper.reconcileCatalogSelection(current, previous, drug, slot);
        }
        return { values: current, proposal_values: {} };
    }

    // Tramo 2b: el buscador común pinta y navega; la página solo aporta el
    // catálogo (nunca mientras la propia selección escribe) y la selección.
    function validationCatalogSurface() {
        return {
            loaded: Boolean(C && C.loaded) && !applyingCatalogSelection,
            search: function (query) {
                return selectableCatalogResults(C.search(query));
            },
            // Carga perezosa (#956): el widget puede pedir el respaldo
            // completo cuando la AEMPS no responde.
            // Solo si el catálogo sabe cargarlo; si no, el buscador pinta como antes.
            nivel: C ? C.nivel : "nada",
            cargarRespaldo: C && typeof C.cargarRespaldo === "function"
                ? function () { return C.cargarRespaldo(); }
                : undefined
        };
    }

    // Valores visibles que la política de reemplazo considera «escritos».
    function visibleReplacementValues(ids) {
        var dosisEl = ids.dosis ? byId(ids.dosis) : null;
        var viaEl = ids.via ? byId(ids.via) : null;
        var pautaEl = ids.pauta ? byId(ids.pauta) : null;
        return {
            dosis_texto: dosisEl && dosisEl.value != null ? dosisEl.value : "",
            via: viaEl && viaEl.value != null ? viaEl.value : "",
            pauta: pautaEl && pautaEl.value != null ? pautaEl.value : ""
        };
    }

    /* Tramo 2b: elegir OTRO fármaco solo avisa cuando el profesional escribió
       dosis, vía o pauta; lo que propuso el catálogo no es dato escrito. */
    function hasWrittenTreatmentData(ids, previous) {
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (!DrugAutocomplete || typeof DrugAutocomplete.hasWrittenData !== "function") return false;
        return Boolean(DrugAutocomplete.hasWrittenData(visibleReplacementValues(ids), previous));
    }

    function confirmDrugReplacement(writtenData) {
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (!DrugAutocomplete || typeof DrugAutocomplete.confirmReplacement !== "function") return true;
        return Boolean(DrugAutocomplete.confirmReplacement({ writtenData: writtenData }));
    }

    // Rechazo: nada cambia, tampoco la identidad visible que la búsqueda
    // había sobrescrito con lo tecleado.
    function restoreSelectedDrugName(input, transient, contextualPrevious) {
        var name = transient && transient.selected_name
            ? transient.selected_name
            : (contextualPrevious && (contextualPrevious.nombre_comercial || contextualPrevious.nombre_snapshot)) || "";
        if (input) {
            var group = treatmentGroups().find(function (g) { return g.farmaco === input.id; });
            input.value = group ? groupState(group.key).name || name : name;
            saveValidationSelection();
        }
    }

    // Reemplazo aceptado: lo escrito se borra antes de reconciliar, de modo
    // que solo queda la propuesta del catálogo.
    function clearReplacementFields(ids) {
        ["dosis", "via", "pauta", "pautaOtro"].forEach(function (key) {
            var el = ids[key] ? byId(ids[key]) : null;
            if (el) el.value = "";
        });
        var pautaOtro = ids.pautaOtro ? byId(ids.pautaOtro) : null;
        if (pautaOtro && pautaOtro.classList) pautaOtro.classList.add("hidden");
    }

    function selectDrug(drug, ids) {
        if (!drug || (C.isConcreteCatalogSelection && !C.isConcreteCatalogSelection(drug))) return;
        ids = ids || requestedFieldIds();
        var group = treatmentGroup(ids.farmaco === "fhManualFarmaco" ? "manual" : "derma");
        if (!group) return;
        var newName = drug.display_name || drug.nombre_comercial || drug.principio_activo || "";
        var context = { slot: "validacion.solicitado", cip: byId(ids.cip) ? byId(ids.cip).value : selectedCip() };
        var contextValid = typeof C.snapshotContextKey !== "function" || Boolean(C.snapshotContextKey(context));
        var contextualPrevious = contextValid && typeof C.getSnapshot === "function" ? C.getSnapshot(context) : null;
        var previous = requestedTransientProposal || contextualPrevious;
        var writtenData = hasWrittenTreatmentData(ids, previous);
        if (!confirmDrugReplacement(writtenData)) {
            restoreSelectedDrugName(byId(ids.farmaco), requestedTransientProposal, contextualPrevious);
            return;
        }
        var change = prepareCatalogProductChange(group, drug, newName);
        // También se puede elegir de nuevo la misma presentación tras editar la solicitud.
        [ids.farmaco, ids.dosis, ids.via].forEach(function (id) { delete reviewedSources[id]; });
        if (writtenData) delete reviewedSources[ids.pauta];
        var current = {
            farmaco_nombre: byId(ids.farmaco).value,
            principio_activo: ids.principioActivo && byId(ids.principioActivo) ? byId(ids.principioActivo).value : "",
            dosis_texto: byId(ids.dosis).value,
            via: byId(ids.via).value
        };
        if (writtenData) {
            clearReplacementFields(ids);
            current.dosis_texto = "";
            current.via = "";
        }
        var reconciled = reconcileSelection(current, previous, drug, context.slot);
        var requestedViaValue = reconciled.values.via ? mapViaToSelect(reconciled.values.via, byId(ids.via)) : "";
        reconciled.values.via = requestedViaValue;
        if (Object.prototype.hasOwnProperty.call(reconciled.proposal_values, "via")) reconciled.proposal_values.via = requestedViaValue;
        byId(ids.farmaco).value = reconciled.values.farmaco_nombre || "";
        if (ids.principioActivo && byId(ids.principioActivo)) byId(ids.principioActivo).value = reconciled.values.principio_activo || "";
        byId(ids.dosis).value = reconciled.values.dosis_texto || "";
        byId(ids.via).value = requestedViaValue;

        if (contextValid && typeof C.selectDrug === "function") C.selectDrug(drug, context, reconciled);
        markGroupPresentationProposals(group, reconciled, ids);
        requestedTransientProposal = {
            proposal_values: Object.assign({}, reconciled.proposal_values),
            selected_name: reconciled.values.farmaco_nombre || ""
        };
        finishCatalogProductChange(group, change);
        saveValidationSelection();
        updateSolicitadoSummary();
    }

    function bifimedFichaUrl(cn) {
        return BIFIMED_BUSCADOR_URL + "?cn=" + encodeURIComponent(cn) + "&metodo=verDetalle";
    }

    function renderBifimedLink(cn, ayuda) {
        var link = byId("fhValidadoBifimed");
        var aviso = byId("fhValidadoBifimedAviso");
        if (!link || !aviso) return;
        link.setAttribute("href", cn ? bifimedFichaUrl(cn) : BIFIMED_BUSCADOR_URL);
        while (link.firstChild) link.removeChild(link.firstChild);
        link.appendChild(document.createTextNode(cn ? "Consultar financiación en BIFIMED" : "Buscar en BIFIMED"));
        var lector = document.createElement("span");
        lector.className = "nx-solo-lector";
        lector.textContent = " (se abre en otra pestaña)";
        link.appendChild(lector);
        aviso.textContent = cn ? "Ficha oficial del envase con CN " + cn + "." : (ayuda || "");
    }

    // CIMA nombra cada envase «<nombre del medicamento>, <envase>»: se enseña
    // solo el envase (lo que distingue una opción de otra) cuando el prefijo
    // coincide; si no, el nombre completo.
    function envaseLabel(nombre, nombreMedicamento) {
        var full = String(nombre || "");
        var prefix = String(nombreMedicamento || "").trim();
        if (prefix && full.toUpperCase().indexOf(prefix.toUpperCase() + ", ") === 0) {
            var rest = full.slice(prefix.length + 2).trim();
            if (rest) return rest;
        }
        return full;
    }

    function setEnvaseOptions(select, placeholder, rows, nombreMedicamento) {
        if (!select) return;
        while (select.firstChild) select.removeChild(select.firstChild);
        var placeholderOption = document.createElement("option");
        placeholderOption.value = "";
        placeholderOption.textContent = placeholder;
        select.appendChild(placeholderOption);
        var filas = Array.isArray(rows) ? rows : [];
        var comercializadas = [];
        var noComercializadas = [];
        filas.forEach(function (row) {
            if (!row || !row.cn) return;
            (row.comercializado ? comercializadas : noComercializadas).push(row);
        });
        comercializadas.concat(noComercializadas).forEach(function (row) {
            var option = document.createElement("option");
            option.value = row.cn;
            option.textContent = envaseLabel(row.nombre, nombreMedicamento) + " · CN " + row.cn
                + (row.problemaSuministro ? " (problema de suministro)" : "")
                + (!row.comercializado ? " (no comercializado)" : "");
            option.title = row.nombre;
            if (!row.comercializado) option.disabled = true;
            select.appendChild(option);
        });
    }

    function resetValidatedEnvase(ayuda) {
        var select = byId("fhValidadoEnvase");
        if (!select) return;
        select.removeAttribute("data-registro-cima");
        envaseRequestSeq += 1;
        setEnvaseOptions(select, "Elige primero un fármaco de CIMA", []);
        select.disabled = true;
        select.removeAttribute("aria-busy");
        renderBifimedLink("", ayuda || ENVASE_AYUDA.sinFarmaco);
    }

    function drugFromSnapshot(snapshot, cn) {
        if (!snapshot) return null;
        var etiquetas = snapshot.etiquetas && typeof snapshot.etiquetas === "object" ? snapshot.etiquetas : {};
        return {
            drug_id: snapshot.selected_drug_id || snapshot.drug_id || "",
            source_type: snapshot.source_type || "",
            nombre_comercial: snapshot.nombre_snapshot || snapshot.nombre_comercial || "",
            display_name: snapshot.nombre_snapshot || snapshot.nombre_comercial || "",
            principio_activo: snapshot.principio_activo_snapshot || "",
            nombre_presentacion: snapshot.presentacion_snapshot || "",
            dosis: snapshot.dosis_presentacion || "",
            via: snapshot.via_snapshot || "",
            codigo_nacional: cn || "",
            nregistro: snapshot.nregistro_snapshot || "",
            es_hospitalario: etiquetas.es_hospitalario === true,
            biosimilar: etiquetas.biosimilar === true
        };
    }

    function applyValidatedEnvase(cn, ayuda) {
        var context = catalogContext("validacion.validado");
        var snap = C && typeof C.getSnapshot === "function" ? C.getSnapshot(context) : null;
        if (snap && C && typeof C.selectDrug === "function") {
            C.selectDrug(drugFromSnapshot(snap, cn), context, { proposal_values: Object.assign({}, snap.proposal_values || {}) });
            // El envase completa la selección del mismo registro. Al salir del buscador,
            // el change nativo pendiente no debe deshacer la elección ni la revisión.
            var group = treatmentGroup('validado');
            var state = groupState(group.key);
            if (normalizeProductName(state.name) === normalizeProductName(byId(group.farmaco).value)) {
                state.identity = groupVisibleIdentity(group);
            }
        }
        renderBifimedLink(cn, ayuda || ENVASE_AYUDA.elige);
    }

    function loadValidatedEnvases(nregistro) {
        var select = byId("fhValidadoEnvase");
        if (!select) return;
        var registro = String(nregistro === undefined || nregistro === null ? "" : nregistro).trim();
        var presentations = typeof HubTools !== "undefined" && HubTools.cimaSearch
            && typeof HubTools.cimaSearch.presentations === "function" ? HubTools.cimaSearch.presentations : null;
        if (!registro || !presentations) {
            resetValidatedEnvase();
            return;
        }
        select.setAttribute("data-registro-cima", registro);
        var seq = ++envaseRequestSeq;
        setEnvaseOptions(select, ENVASE_AYUDA.cargando, []);
        select.disabled = true;
        select.setAttribute("aria-busy", "true");
        renderBifimedLink("", ENVASE_AYUDA.cargando);
        presentations(registro).then(function (res) {
            if (seq !== envaseRequestSeq) return;
            select.removeAttribute("aria-busy");
            var result = res && typeof res === "object" ? res : { source: "none", results: [] };
            if (result.source !== "aemps") {
                setEnvaseOptions(select, "Envases no disponibles", []);
                select.disabled = true;
                applyValidatedEnvase("", ENVASE_AYUDA.cimaFalla);
                return;
            }
            var rows = Array.isArray(result.results) ? result.results : [];
            var elegibles = rows.filter(function (row) { return row && row.cn && row.comercializado; });
            var validatedSnap = C && typeof C.getSnapshot === "function" ? C.getSnapshot(catalogContext("validacion.validado")) : null;
            setEnvaseOptions(select, "Elige el envase", rows, validatedSnap ? (validatedSnap.nombre_snapshot || "") : "");
            select.disabled = false;
            if (elegibles.length === 1) {
                select.value = elegibles[0].cn;
                applyValidatedEnvase(elegibles[0].cn);
            } else if (elegibles.length === 0) {
                select.value = "";
                applyValidatedEnvase("", ENVASE_AYUDA.ninguno);
            } else {
                select.value = "";
                applyValidatedEnvase("", ENVASE_AYUDA.elige);
            }
        });
    }

    function bindValidatedEnvase() {
        var select = byId("fhValidadoEnvase");
        if (!select) return;
        resetValidatedEnvase();
        select.addEventListener("change", function () {
            applyValidatedEnvase(select.value, select.value ? "" : ENVASE_AYUDA.elige);
        });
        var farmaco = byId("fhValidadoFarmaco");
        if (farmaco) farmaco.addEventListener("input", function () {
            if (applyingCatalogSelection) return;
            resetValidatedEnvase();
        });
    }

    function selectValidadoDrug(drug) {
        var farmacoEl = byId("fhValidadoFarmaco");
        var princEl = byId("fhValidadoPrincipioActivo");
        var presEl = byId("fhValidadoPresentacion");
        var dosisEl = byId("fhValidadoDosis");
        var viaEl = byId("fhValidadoVia");
        if (!drug || !farmacoEl || (C.isConcreteCatalogSelection && !C.isConcreteCatalogSelection(drug))) return;
        var group = treatmentGroup("validado");
        var newName = drug.display_name || drug.nombre_comercial || drug.principio_activo || "";
        var context = catalogContext("validacion.validado");
        var contextValid = typeof C.snapshotContextKey !== "function" || Boolean(C.snapshotContextKey(context));
        var contextualPrevious = contextValid && typeof C.getSnapshot === "function" ? C.getSnapshot(context) : null;
        var previous = validatedTransientProposal || contextualPrevious;
        var ids = { dosis: "fhValidadoDosis", via: "fhValidadoVia", pauta: "fhValidadoPauta", pautaOtro: "fhValidadoPautaOtro" };
        var writtenData = hasWrittenTreatmentData(ids, previous);
        if (!confirmDrugReplacement(writtenData)) {
            restoreSelectedDrugName(farmacoEl, validatedTransientProposal, contextualPrevious);
            return;
        }
        var change = prepareCatalogProductChange(group, drug, newName);
        var current = {
            farmaco_nombre: farmacoEl.value,
            principio_activo: princEl ? princEl.value : "",
            presentacion: presEl ? presEl.value : "",
            dosis_texto: dosisEl ? dosisEl.value : "",
            via: viaEl ? viaEl.value : ""
        };
        if (writtenData) {
            clearReplacementFields(ids);
            current.dosis_texto = "";
            current.via = "";
        }
        var reconciled = reconcileSelection(current, previous, drug, context.slot);
        var validatedViaValue = reconciled.values.via ? mapViaToSelect(reconciled.values.via, viaEl) : "";
        reconciled.values.via = validatedViaValue;
        if (Object.prototype.hasOwnProperty.call(reconciled.proposal_values, "via")) reconciled.proposal_values.via = validatedViaValue;
        farmacoEl.value = reconciled.values.farmaco_nombre || "";
        if (princEl) princEl.value = reconciled.values.principio_activo || "";
        if (presEl) presEl.value = reconciled.values.presentacion || "";
        if (dosisEl) dosisEl.value = reconciled.values.dosis_texto || "";
        if (viaEl) viaEl.value = validatedViaValue;
        if (contextValid && typeof C.selectDrug === "function") C.selectDrug(drug, context, reconciled);
        markGroupPresentationProposals(group, reconciled, ids);
        validatedTransientProposal = {
            proposal_values: Object.assign({}, reconciled.proposal_values),
            selected_name: reconciled.values.farmaco_nombre || ""
        };
        finishCatalogProductChange(group, change);

        applyingCatalogSelection = true;
        try {
            [farmacoEl, princEl, presEl, dosisEl, viaEl].forEach(function (el) {
                if (!el) return;
                el.dispatchEvent(new Event("input", { bubbles: true }));
                el.dispatchEvent(new Event("change", { bubbles: true }));
            });
        } finally {
            applyingCatalogSelection = false;
        }
        loadValidatedEnvases(drug.source_type === "CIMA" ? (drug.nregistro || "") : "");
        updateValidationModuleSummaries();
    }

    function enableAutocompleteValidado() {
        var input = byId("fhValidadoFarmaco");
        if (!input || !markRequestedAutocompleteBound(input)) return;
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (!DrugAutocomplete || typeof DrugAutocomplete.attach !== "function") return;
        input.placeholder = "Buscar en catálogo...";
        DrugAutocomplete.attach({
            input: input,
            dropdown: byId("autocompleteValidadoDropdown"),
            getCatalog: validationCatalogSurface,
            onSelect: selectValidadoDrug
        });
    }

    function selectManualRequestedDrug(drug) {
        var farmacoEl = byId("fhManualFarmaco");
        var princEl = byId("fhManualPrincipioActivo");
        var dosisEl = byId("fhManualDosis");
        var viaEl = byId("fhManualVia");
        var cipEl = byId("fhManualCip");
        if (!drug || !farmacoEl || (C.isConcreteCatalogSelection && !C.isConcreteCatalogSelection(drug))) return;
        var group = treatmentGroup("manual");
        var newName = drug.display_name || drug.nombre_comercial || drug.principio_activo || "";
        var context = { slot: "validacion.solicitado", cip: cipEl ? cipEl.value.trim() : "" };
        var contextValid = Boolean(context.cip) && (typeof C.snapshotContextKey !== "function" || Boolean(C.snapshotContextKey(context)));
        var contextualPrevious = contextValid && typeof C.getSnapshot === "function" ? C.getSnapshot(context) : null;
        var previous = manualRequestedTransientProposal || contextualPrevious;
        var ids = { dosis: "fhManualDosis", via: "fhManualVia", pauta: "fhManualPauta", pautaOtro: "fhManualPautaOtro" };
        var writtenData = hasWrittenTreatmentData(ids, previous);
        if (!confirmDrugReplacement(writtenData)) {
            restoreSelectedDrugName(farmacoEl, manualRequestedTransientProposal, contextualPrevious);
            return;
        }
        var change = prepareCatalogProductChange(group, drug, newName);
        var current = {
            farmaco_nombre: farmacoEl.value,
            principio_activo: princEl ? princEl.value : "",
            dosis_texto: dosisEl ? dosisEl.value : "",
            via: viaEl ? viaEl.value : ""
        };
        if (writtenData) {
            clearReplacementFields(ids);
            current.dosis_texto = "";
            current.via = "";
        }
        var reconciled = reconcileSelection(current, previous, drug, context.slot);
        var requestedViaValue = reconciled.values.via ? mapViaToSelect(reconciled.values.via, viaEl) : "";
        reconciled.values.via = requestedViaValue;
        if (Object.prototype.hasOwnProperty.call(reconciled.proposal_values, "via")) reconciled.proposal_values.via = requestedViaValue;
        farmacoEl.value = reconciled.values.farmaco_nombre || "";
        if (princEl) princEl.value = reconciled.values.principio_activo || "";
        if (dosisEl) dosisEl.value = reconciled.values.dosis_texto || "";
        if (viaEl) viaEl.value = requestedViaValue;
        if (contextValid && typeof C.selectDrug === "function") C.selectDrug(drug, context, reconciled);
        markGroupPresentationProposals(group, reconciled, ids);
        manualRequestedTransientProposal = {
            proposal_values: Object.assign({}, reconciled.proposal_values),
            selected_name: reconciled.values.farmaco_nombre || ""
        };
        finishCatalogProductChange(group, change);

        applyingCatalogSelection = true;
        try {
            [farmacoEl, princEl, dosisEl, viaEl].forEach(function (el) {
                if (!el) return;
                el.dispatchEvent(new Event("input", { bubbles: true }));
                el.dispatchEvent(new Event("change", { bubbles: true }));
            });
        } finally {
            applyingCatalogSelection = false;
        }
        updateSolicitadoSummary();
    }

    function enableAutocompleteManualRequested() {
        var input = byId("fhManualFarmaco");
        if (!input || input.__farmaciaManualRequestedAutocompleteBound === true) return;
        input.__farmaciaManualRequestedAutocompleteBound = true;
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (!DrugAutocomplete || typeof DrugAutocomplete.attach !== "function") return;
        input.placeholder = "Buscar por marca, principio activo, presentación o código...";
        DrugAutocomplete.attach({
            input: input,
            dropdown: byId("fhManualAutocompleteDropdown"),
            getCatalog: validationCatalogSurface,
            onSelect: selectManualRequestedDrug
        });
    }

    function requestedAutocompleteConfig(inputId) {
        return {
            inputId: inputId,
            dropdownId: "autocompleteDropdown",
            ids: {
                cip: "fhDermaCip", farmaco: "fhDermaFarmaco", principioActivo: "fhDermaPrincipioActivo",
                dosis: "fhDermaDosis", via: "fhDermaVia", pauta: "fhDermaPauta", pautaOtro: "fhDermaPautaOtro"
            }
        };
    }

    function markRequestedAutocompleteBound(input) {
        if (input.dataset && input.dataset.catalogAutocompleteBound === "true") return false;
        if (typeof input.getAttribute === "function" && input.getAttribute("data-catalog-autocomplete-bound") === "true") return false;
        if (input.__farmaciaCatalogAutocompleteBound === true) return false;
        if (input.dataset) input.dataset.catalogAutocompleteBound = "true";
        else if (typeof input.setAttribute === "function") input.setAttribute("data-catalog-autocomplete-bound", "true");
        input.__farmaciaCatalogAutocompleteBound = true;
        return true;
    }

    function enableRequestedAutocomplete(inputId) {
        var config = requestedAutocompleteConfig(inputId);
        var input = byId(config.inputId);
        if (!input || !markRequestedAutocompleteBound(input)) return;
        var DrugAutocomplete = window.FarmaciaDrugAutocomplete;
        if (!DrugAutocomplete || typeof DrugAutocomplete.attach !== "function") return;
        input.disabled = false;
        input.placeholder = "Ej. Cosentyx®, Humira®, Skyrizi®...";
        DrugAutocomplete.attach({
            input: input,
            dropdown: byId(config.dropdownId),
            getCatalog: validationCatalogSurface,
            onSelect: function (drug) { selectDrug(drug, config.ids); }
        });
    }

    function enableAutocomplete() {
        enableRequestedAutocomplete("fhDermaFarmaco");
        enableAutocompleteManualRequested();
    }

    function createLocalDrugModal() {
        if (byId("localDrugModalOverlay")) return;
        var overlay = createEl("div", "local-drug-modal-overlay hidden");
        overlay.id = "localDrugModalOverlay";
        var modal = createEl("div", "local-drug-modal");
        var header = createEl("div", "local-drug-modal-header");
        var title = createEl("h3", "local-drug-modal-title", "Solicitud de fármaco local");
        var closeBtn = createEl("button", "local-drug-modal-close", "×");
        closeBtn.id = "btnCloseLocalDrugModal";
        closeBtn.type = "button";
        closeBtn.setAttribute("aria-label", "Cerrar");
        closeBtn.addEventListener("click", closeLocalDrugModal);
        header.appendChild(title);
        header.appendChild(closeBtn);
        var body = createEl("div", "local-drug-modal-body");
        var warning = createEl("div", "warning-box");
        var p1 = createEl("p");
        var strong = createEl("strong", "", "⚠ Solicitud local especial pendiente de revisión por Farmacia.");
        p1.appendChild(strong);
        warning.appendChild(p1);
        warning.appendChild(createEl("p", "local-drug-modal-explainer", "Esta opción crea una solicitud local especial pendiente de revisión por Farmacia. No modifica CIMA ni el catálogo oficial. En esta demo solo genera un registro temporal para continuar la validación."));
        body.appendChild(warning);
        var formGrid = createEl("div", "nx-formulario");
        [
            { id: "localDrugDisplayName", label: "Nombre / display name" },
            { id: "localDrugPrincipio", label: "Principio activo" },
            { id: "localDrugPresentacion", label: "Presentación" },
            { id: "localDrugVia", label: "Vía" },
            { id: "localDrugTipoSituacion", label: "Tipo situación" }
        ].forEach(function (field) {
            var fg = createEl("div", "nx-campo");
            var label = createEl("label", "", field.label);
            label.setAttribute("for", field.id);
            var input = createEl("input", "nx-campo__control");
            input.type = "text";
            input.id = field.id;
            fg.appendChild(label);
            fg.appendChild(input);
            formGrid.appendChild(fg);
        });
        body.appendChild(formGrid);
        var obsGroup = createEl("div", "nx-campo");
        var obsLabel = createEl("label", "", "Observaciones");
        obsLabel.setAttribute("for", "localDrugObservaciones");
        var obsTextarea = createEl("textarea", "nx-campo__control");
        obsTextarea.id = "localDrugObservaciones";
        obsTextarea.rows = 2;
        obsGroup.appendChild(obsLabel);
        obsGroup.appendChild(obsTextarea);
        body.appendChild(obsGroup);
        var footer = createEl("div", "local-drug-modal-footer");
        var cancelBtn = createEl("button", "btn btn-secondary", "Cancelar");
        cancelBtn.type = "button";
        cancelBtn.addEventListener("click", closeLocalDrugModal);
        var useBtn = createEl("button", "btn btn-primary", "Usar en formulario");
        useBtn.type = "button";
        useBtn.addEventListener("click", useLocalDrugInForm);
        footer.appendChild(cancelBtn);
        footer.appendChild(useBtn);
        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        overlay.appendChild(modal);
        overlay.addEventListener("click", function (event) {
            if (event.target === overlay) closeLocalDrugModal();
        });
        document.body.appendChild(overlay);
    }

    function showLocalDrugModal() {
        createLocalDrugModal();
        byId("localDrugModalOverlay").classList.remove("hidden");
        byId("localDrugDisplayName").focus();
    }

    function closeLocalDrugModal() {
        var overlay = byId("localDrugModalOverlay");
        if (overlay) overlay.classList.add("hidden");
    }

    function useLocalDrugInForm() {
        var displayName = byId("localDrugDisplayName").value.trim();
        var principio = byId("localDrugPrincipio").value.trim();
        var presentacion = byId("localDrugPresentacion").value.trim();
        var via = byId("localDrugVia").value.trim();
        if (!displayName) {
            window.alert("El nombre / display name es obligatorio.");
            return;
        }
        var ids = requestedFieldIds();
        byId(ids.farmaco).value = displayName;
        var group = treatmentGroup(currentRequestedGroupKey());
        if (group) onGroupProductInputEvent(group, true);
        if (principio && ids.principioActivo) {
            byId(ids.principioActivo).value = principio;
            markGroupFieldEdited(ids.principioActivo);
        }
        if (presentacion) byId(ids.dosis).value = presentacion;
        if (via) {
            var viaValue = mapViaToSelect(via);
            var viaSelect = byId(ids.via);
            var viaOptions = Array.from(viaSelect.options).map(function (opt) { return opt.value; });
            if (viaOptions.indexOf(viaValue) !== -1) viaSelect.value = viaValue;
            else if (viaOptions.indexOf("Otra") !== -1) viaSelect.value = "Otra";
        }
        if (presentacion) markGroupFieldEdited(ids.dosis);
        if (via) markGroupFieldEdited(ids.via);
        saveValidationSelection();
        // This is free professional entry, not selection of a concrete catalog presentation.
        closeLocalDrugModal();
        updateSolicitadoSummary();
    }

    function createOtherDrug() {
        otherDrugRowSeq += 1;
        return {
            uid: "other-drug-" + otherDrugRowSeq,
            relationType: "",
            farmaco: "",
            principioActivo: "",
            dosis: "",
            via: "",
            pauta: "",
            fechaInicio: "",
            fechaFin: "",
            motivo: "",
            sospechosoEa: "No consta"
        };
    }

    function updateOtherDrugsEmptyState() {
        byId("otrosFarmacosEmpty").classList.toggle("hidden", otherDrugs.length > 0);
    }

    function updateOtherDrugField(uid, key, value) {
        otherDrugs = otherDrugs.map(function (drug) {
            if (drug.uid === uid) drug[key] = value;
            return drug;
        });
        saveValidationSelection();
    }

    function buildOtherDrugField(labelText, control) {
        var wrap = createEl("div", "nx-campo");
        var label = createEl("label", "", labelText);
        wrap.appendChild(label);
        wrap.appendChild(control);
        return wrap;
    }

    function renderOtherDrugRow(drug) {
        var card = createEl("section", "other-drug-card");
        card.setAttribute("data-other-drug-id", drug.uid);
        var header = createEl("div", "other-drug-card__header");
        header.appendChild(createEl("h4", "other-drug-card__title", "Fármaco relacionado"));
        var removeButton = createEl("button", "btn btn-outline btn-remove-drug", "Eliminar");
        removeButton.type = "button";
        removeButton.addEventListener("click", function () {
            otherDrugs = otherDrugs.filter(function (item) { return item.uid !== drug.uid; });
            renderOtherDrugs();
            saveValidationSelection();
        });
        header.appendChild(removeButton);
        card.appendChild(header);

        var grid = createEl("div", "nx-formulario nx-formulario--estirar other-drug-card__grid");
        var relationSelect = buildSelect("", "nx-campo__control", [{ value: "", label: "Seleccionar…" }].concat(RELATION_OPTIONS.map(function (value) { return { value: value, label: value }; })), drug.relationType);
        relationSelect.addEventListener("change", function () { updateOtherDrugField(drug.uid, "relationType", this.value); });
        grid.appendChild(buildOtherDrugField("Tipo de relación", relationSelect));

        [
            { key: "farmaco", label: "Fármaco", type: "text" },
            { key: "principioActivo", label: "Principio activo", type: "text" },
            { key: "dosis", label: "Dosis", type: "text" },
            { key: "pauta", label: "Pauta", type: "text" },
            { key: "fechaInicio", label: "Fecha inicio", type: "date" },
            { key: "fechaFin", label: "Fecha fin", type: "date" },
            { key: "motivo", label: "Motivo/contexto", type: "text" }
        ].forEach(function (field) {
            var input = createEl("input", "nx-campo__control");
            input.type = field.type;
            input.value = drug[field.key] || "";
            input.addEventListener("input", function () { updateOtherDrugField(drug.uid, field.key, this.value); });
            grid.appendChild(buildOtherDrugField(field.label, input));
        });

        var viaSelect = buildSelect("", "nx-campo__control", VIA_OPTIONS.map(function (v) {
            return { value: v, label: v || "Seleccionar…" };
        }), mapViaToSelect(drug.via, null));
        viaSelect.addEventListener("change", function () { updateOtherDrugField(drug.uid, "via", this.value); });
        grid.appendChild(buildOtherDrugField("Vía", viaSelect));

        var eaSelect = buildSelect("", "nx-campo__control", EA_SUSPECT_OPTIONS, drug.sospechosoEa);
        eaSelect.addEventListener("change", function () { updateOtherDrugField(drug.uid, "sospechosoEa", this.value); });
        grid.appendChild(buildOtherDrugField("Sospechoso de EA", eaSelect));

        card.appendChild(grid);
        return card;
    }

    function renderOtherDrugs() {
        var list = byId("otrosFarmacosList");
        F.clearChildren(list);
        otherDrugs.forEach(function (drug) {
            list.appendChild(renderOtherDrugRow(drug));
        });
        updateOtherDrugsEmptyState();
    }

    function addOtherDrug() {
        otherDrugs.push(createOtherDrug());
        renderOtherDrugs();
        saveValidationSelection();
    }

    function readNaranjoAnswersFromDom() {
        return {
            q1: byId("naranjoQ1").value,
            q2: byId("naranjoQ2").value,
            q3: byId("naranjoQ3").value,
            q4: byId("naranjoQ4").value,
            q5: byId("naranjoQ5").value,
            q6: byId("naranjoQ6").value,
            q7: byId("naranjoQ7").value,
            q8: byId("naranjoQ8").value,
            q9: byId("naranjoQ9").value,
            q10: byId("naranjoQ10").value
        };
    }

    function updateNaranjoScore() {
        var answers = readNaranjoAnswersFromDom();
        var score = M.calculateNaranjoScore(answers);
        var category = M.categorizeNaranjo(score);
        setText("naranjoScore", String(score));
        setText("naranjoCategoria", category);
        updateResumenCausalidad();
    }

    function readKarchLasagnaAnswersFromDom() {
        return {
            temporal: byId("klTemporal").value,
            conocido: byId("klConocido").value,
            alternativa: byId("klAlternativa").value,
            suspendido: byId("klSuspendido").value,
            mejoraRetirada: byId("klMejoraRetirada").value,
            readministracion: byId("klReadministracion").value,
            reaparece: byId("klReaparece").value
        };
    }

    function updateKarchLasagna() {
        var category = M.categorizeKarchLasagna(readKarchLasagnaAnswersFromDom());
        setText("klCategoria", category);
        updateResumenCausalidad();
    }

    function toggleCausalityModules() {
        ["modEfectoAdverso", "modNaranjo", "modKarchLasagna", "modResumenCausalidad"].forEach(function (id) {
            byId(id).classList.add("hidden");
        });
        if (byId("fhEaActivationNotice")) byId("fhEaActivationNotice").classList.remove("hidden");
        updateResumenCausalidad();
    }

    function updateResumenCausalidad() {
        var naranjoScore = byId("naranjoScore").textContent || "0";
        var naranjoCategoria = byId("naranjoCategoria").textContent || "Dudosa";
        var klCategoria = byId("klCategoria").textContent || "No clasificable";
        setText("resumenNaranjo", naranjoScore + " · " + naranjoCategoria);
        setText("resumenKl", klCategoria);
        if (byId("fhEaNotificado").value !== "si") {
            if (byId("fhCausalidadFinal").value !== "No evaluada") byId("fhCausalidadFinal").value = "No evaluada";
        }
    }

    function applyNaranjoToFinal() {
        var category = byId("naranjoCategoria").textContent;
        if (NARANJO_TO_FINAL[category]) byId("fhCausalidadFinal").value = NARANJO_TO_FINAL[category];
        updateResumenCausalidad();
    }

    function applyKarchLasagnaToFinal() {
        var category = byId("klCategoria").textContent;
        if (KL_TO_FINAL[category]) byId("fhCausalidadFinal").value = KL_TO_FINAL[category];
        updateResumenCausalidad();
    }

    function otherDrugsLines() {
        if (otherDrugs.length === 0) return ["Sin otros fármacos añadidos todavía."];
        return otherDrugs.map(function (drug, index) {
            return [
                (index + 1) + ".",
                "Tipo de relación: " + valueOrDash(drug.relationType),
                "Fármaco: " + valueOrDash(drug.farmaco),
                "Principio activo: " + valueOrDash(drug.principioActivo),
                "Dosis: " + valueOrDash(drug.dosis),
                "Vía: " + valueOrDash(drug.via),
                "Pauta: " + valueOrDash(drug.pauta),
                "Fecha inicio: " + valueOrDash(drug.fechaInicio),
                "Fecha fin: " + valueOrDash(drug.fechaFin),
                "Motivo/contexto: " + valueOrDash(drug.motivo),
                "Sospechoso de EA: " + valueOrDash(drug.sospechosoEa)
            ].join(" | ");
        });
    }

    function buildValidationClinicalObservationsV2() {
        var pathology = activeDermaPathology();
        var observations = [];
        var original = originalNursingRequest();
        if (original) {
            observations.push({code:'solicitud_original_enfermeria', source:'validation_origin_form',
                pathology_label:original.patologia, value:JSON.stringify(original)});
        }
        if (!pathology) return observations.length ? observations : null;
        if (original && currentRequestedGroupKey() === 'derma') {
            var trace = {};
            var ids = requestedFieldIds();
            ['farmaco','dosis','via','pauta','induccion','justificacion'].forEach(function (key) {
                var id = ids[key], entry = reviewedSources[id];
                if (!entry || !Array.isArray(entry.sources) || entry.value !== visibleElementValue(id)) return;
                var sources = entry.sources.filter(function (name) { return name === 'presalud' || name === 'e-orden'; });
                if (sources.length) trace[key] = sources;
            });
            if (Object.keys(trace).length) observations.push({code:'procedencia_solicitud_revisada',
                source:'validation_origin_form', pathology_label:original.patologia, value:JSON.stringify(trace)});
        }
        function add(code, id, kind) {
            var el = byId(id);
            if (!el) return;
            var value = kind === "checkbox" ? (el.checked ? "yes" : "") : explicitExportValue(el.value);
            if (value === "") return;
            observations.push({ code: code, value: value, source: "validation_origin_form", pathology_label: pathology });
        }
        if (pathology === "Hidradenitis supurativa") {
            add("hs_ihs4", "fhHSIhs4"); add("hs_hurley", "fhHSHurley"); add("hs_dlqi", "fhHSDlqi");
            add("hs_main_location", "fhHSLocalizacion"); add("hs_evolution_time", "fhHSTiempoEvolucion"); add("hs_clinical_reason", "fhHSMotivoClinico");
            add("hs_previous_doxycycline_clindamycin", "fhHSTtoDoxiClinda", "checkbox");
            add("hs_previous_rifampicin_clindamycin", "fhHSTtoRifClinda", "checkbox");
            add("hs_previous_other_antibiotic", "fhHSTtoOtrosAb", "checkbox");
            if (byId("fhHSTtoOtrosAb") && byId("fhHSTtoOtrosAb").checked) add("hs_previous_other_antibiotic_detail", "fhHSTtoOtrosAbTxt");
            add("hs_previous_adalimumab", "fhHSBioAda", "checkbox");
            if (byId("fhHSBioAda") && byId("fhHSBioAda").checked) { add("hs_previous_adalimumab_duration", "fhHSBioAdaDuracion"); add("hs_previous_adalimumab_end_reason", "fhHSBioAdaMotivo"); }
            add("hs_previous_other_biologic", "fhHSBioOtros", "checkbox");
            if (byId("fhHSBioOtros") && byId("fhHSBioOtros").checked) { add("hs_previous_other_biologic_name", "fhHSBioOtrosFarmaco"); add("hs_previous_other_biologic_end_reason", "fhHSBioOtrosMotivo"); }
            add("hs_previous_treatments_note", "fhHSTratamientosPrevios");
        } else if (pathology === "Psoriasis") {
            add("psoriasis_pasi", "fhPsPasi"); add("psoriasis_bsa", "fhPsBsa"); add("psoriasis_dlqi", "fhPsDlqi"); add("psoriasis_pga", "fhPsPga");
            add("psoriasis_previous_systemic_decision", "fhPsSistemicoPrevio");
            if (visibleElementValue("fhPsSistemicoPrevio") === "si") { add("psoriasis_previous_systemic_name", "fhPsSistemicoFarmaco"); add("psoriasis_previous_systemic_duration", "fhPsSistemicoDuracion"); add("psoriasis_previous_systemic_end_reason", "fhPsSistemicoMotivo"); }
            if (visibleElementValue("fhPsSistemicoPrevio") === "no") add("psoriasis_no_previous_systemic_reason", "fhPsSistemicoNoMotivo");
        } else if (pathology === "Dermatitis atópica") {
            add("atopic_dermatitis_easi", "fhDaEasi"); add("atopic_dermatitis_scorad", "fhDaScorad"); add("atopic_dermatitis_dlqi_poem", "fhDaDlqiPoem");
            add("atopic_dermatitis_previous_ciclosporin_decision", "fhDaCiclosporinaPrevia");
            if (visibleElementValue("fhDaCiclosporinaPrevia") === "si") { add("atopic_dermatitis_ciclosporin_dose", "fhDaCiclosporinaDosis"); add("atopic_dermatitis_ciclosporin_duration", "fhDaCiclosporinaDuracion"); add("atopic_dermatitis_ciclosporin_end_reason", "fhDaCiclosporinaMotivo"); }
            if (visibleElementValue("fhDaCiclosporinaPrevia") === "no") add("atopic_dermatitis_no_ciclosporin_reason", "fhDaCiclosporinaNoMotivo");
        } else if (pathology === "Vitíligo") {
            add("vitiligo_extent", "fhVitExtension"); add("vitiligo_facial_involvement", "fhVitFacial");
            add("vitiligo_previous_calcineurin_inhibitor", "fhVitCalcineurinaPrevia"); add("vitiligo_previous_topical_corticosteroids", "fhVitCorticoidesPrevios");
            add("vitiligo_clinical_observations", "fhVitObservaciones");
        } else if (pathology === "Alopecia areata") {
            add("alopecia_extent_over_50_percent", "fhAaExtension50"); add("alopecia_episode_over_6_months", "fhAaEpisodio6Meses");
            add("alopecia_previous_systemic_corticosteroids", "fhAaCorticoidesSistemicos"); add("alopecia_clinical_observations", "fhAaObservaciones");
        }
        return observations.length ? observations : null;
    }

    function buildValidationRelatedTreatmentsV2() {
        var rows = [];
        otherDrugs.forEach(function (drug) {
            var hasClinicalData = [drug.farmaco, drug.principioActivo, drug.dosis, drug.via, drug.pauta, drug.fechaInicio, drug.fechaFin, drug.motivo]
                .some(function (value) { return explicitExportValue(value) !== ""; }) || (drug.sospechosoEa && drug.sospechosoEa !== "No consta");
            if (!hasClinicalData) return;
            var row = { source_row_uid: drug.uid };
            function put(key, value) { value = explicitExportValue(value); if (value) row[key] = value; }
            put("relation_type", drug.relationType); put("drug_name", drug.farmaco); put("active_ingredient", drug.principioActivo);
            put("dose_text", drug.dosis); put("route", drug.via); put("schedule_text", drug.pauta);
            put("start_date", drug.fechaInicio); put("end_date", drug.fechaFin); put("reason", drug.motivo);
            if (drug.sospechosoEa && drug.sospechosoEa !== "No consta") put("adverse_event_suspect", drug.sospechosoEa);
            rows.push(row);
        });
        return rows.length ? rows : null;
    }

    function buildValidationV2Input(technicalContext) {
        technicalContext = technicalContext || {};
        var activeDermaForV2 = activeDermaPathology();
        var technical = {};
        ["eventId", "sourceEventId", "rowKey", "validationId", "patientId", "occurredAt", "recordedAt", "demoFlag", "eventStatus",
            "requestId", "hospitalCode", "professionalRef", "identifierSystem", "validatedTreatmentId", "validatedLineId", "lineCreationStatus",
            "prebiologicRequired", "prebiologicOverallStatus", "preventiveMedicineStatus", "validationBlockers"].forEach(function (key) {
            if (Object.prototype.hasOwnProperty.call(technicalContext, key)) technical[key] = technicalContext[key];
        });
        /* Issue #366: solicitud_id (external legacy name) maps explicitly onto
           the canonical v2 request_id when crossing that frontier. No new
           parallel identity concept is introduced; absence stays null (never
           derived from CIP/drug/fecha). */
        if (!Object.prototype.hasOwnProperty.call(technical, "requestId")) {
            technical.requestId = visibleSolicitudIdForExport() || null;
        }
        /* #1033: SES en `pathologyCode` y CIE-10 en `pathologyCie10Code`;
           manda el valor técnico explícito; si no, la tabla fija con la
           patología visible. Sin frontera cargada quedan null. */
        var pathologyCodes = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.pathologyCodes === "function"
            ? window.FarmaciaExportBoundary.pathologyCodes(visiblePatologiaForExport() || null, technicalContext)
            : null;
        /* #1119: el nombre real sale del paciente actual con el CIP exportado;
           sin frontera o sin nombre real queda null. */
        var patientNameValue = window.FarmaciaExportBoundary && typeof window.FarmaciaExportBoundary.patientName === "function"
            ? window.FarmaciaExportBoundary.patientName(currentPatient, visibleCipForExport() || "")
            : null;
        var decision = validationDecision();
        return {
            technical: technical,
            context: {
                identifierValue: visibleCipForExport() || null,
                serviceCode: Object.prototype.hasOwnProperty.call(technicalContext, "serviceCode") ? technicalContext.serviceCode : null,
                serviceLabel: visibleServiceForExport() || null,
                pathologyCode: pathologyCodes ? pathologyCodes.pathologyCode : null,
                pathologyCie10Code: pathologyCodes ? pathologyCodes.pathologyCie10Code : null,
                pathologyLabel: visiblePatologiaForExport() || null,
                patientName: patientNameValue,
                professionalDisplay: visibleElementValue("fhValFarmaceutico") || null
            },
            request: {
                origin: currentOrigenEntradaValue() || null,
                date: visibleRequestedDateForExport() || null,
                validationType: visibleElementValue("fhTipoValidacion") || null,
                appointmentDate: visibleElementValue("fhValCita") || null,
                weightText: visibleElementValue(requestedFieldIds().peso) || null,
                justification: requestedJustificationForExport() || null,
                sourceObservations: visibleElementValue(requestedFieldIds().observaciones) || null
            },
            requestedTreatment: requestedTreatmentV2(),
            decision: decision,
            validatedTreatment: decision.result === "validated" ? validatedTreatmentV2() : {},
            prebiologic: {
                analysisDate: visibleElementValue("fhAnaliticaFecha") || null,
                analysisRecentStatus: visibleElementValue("fhAnaliticaReciente") || null,
                hemogramVerified: byId("fhAnaliticaHemograma") && byId("fhAnaliticaHemograma").checked ? true : null,
                biochemistryVerified: byId("fhAnaliticaBioquimica") && byId("fhAnaliticaBioquimica").checked ? true : null,
                tbStatus: visibleElementValue("fhAnaliticaMantoux") || null,
                hbvStatus: visibleElementValue("fhAnaliticaSerologiasVhb") || null,
                hcvStatus: visibleElementValue("fhAnaliticaSerologiasVhc") || null,
                hivStatus: visibleElementValue("fhAnaliticaSerologiasVih") || null,
                vaccinationStatus: visibleElementValue("fhAnaliticaVacunacion") || null,
                vaccinationObservations: visibleElementValue("fhAnaliticaObservaciones") || null
            },
            comorbidities: {
                recurrentInfectionsStatus: activeDermaForV2 ? (visibleElementValue("fhDermaComorbInfeccionesRecurrentes") || null) : null,
                cardiovascularRiskStatus: activeDermaForV2 ? (visibleElementValue("fhDermaComorbRiesgoCardiovascular") || null) : null,
                neurologicDisorderStatus: activeDermaForV2 ? (visibleElementValue("fhDermaComorbAlteracionesNeurologicas") || null) : null,
                neoplasiaHistoryOrRiskStatus: activeDermaForV2 ? (visibleElementValue("fhDermaComorbRiesgoNeoplasia") || null) : null
            },
            clinicalObservations: buildValidationClinicalObservationsV2(),
            relatedTreatments: buildValidationRelatedTreatmentsV2()
        };
    }

    function buildValidationV2Projection(technicalContext) {
        var adapter = window.FarmaciaExportV2ValidationAdapter;
        if (!adapter) throw new ValidationV2ContextError("V2_ADAPTER_UNAVAILABLE", "FarmaciaExportV2ValidationAdapter no disponible.");
        return adapter.buildValidationProjection(buildValidationV2Input(technicalContext));
    }

    function ValidationV2ContextError(code, message, details) {
        this.name = "FarmaciaValidacionV2ContextError";
        this.code = code;
        this.message = message;
        this.details = details || null;
    }
    ValidationV2ContextError.prototype = Object.create(Error.prototype);
    ValidationV2ContextError.prototype.constructor = ValidationV2ContextError;

    function normalizeValidationV2Cip(value) {
        return String(value == null ? "" : value).trim().toUpperCase();
    }

    function getValidationV2TechnicalContext() {
        var visibleCip = selectedCip();
        if (!sameValidationPatient(visibleCip)) {
            throw new ValidationV2ContextError("V2_CONTEXT_STALE", "El CIP visible no coincide con el paciente enlazado en Validación.");
        }
        var provider = window.FarmaciaExportV2TechnicalContext;
        if (!provider || provider.PROVIDER_VERSION !== "1.0.0-draft.1" || typeof provider.getContext !== "function") {
            throw new ValidationV2ContextError("V2_CONTEXT_PROVIDER_UNAVAILABLE", "El proveedor de contexto técnico v2 no está disponible.");
        }
        var context = provider.getContext("validation", visibleCip);
        if (!context) throw new ValidationV2ContextError("V2_CONTEXT_UNAVAILABLE", "No existe contexto técnico sintético de Validación para el CIP visible.");
        var required = ["eventId", "sourceEventId", "rowKey", "validationId", "patientId", "occurredAt", "recordedAt", "demoFlag", "eventStatus"];
        var missing = required.filter(function (field) {
            return !Object.prototype.hasOwnProperty.call(context, field) || (field === "demoFlag" ? context[field] !== true : typeof context[field] !== "string" || !context[field]);
        });
        if (missing.length) throw new ValidationV2ContextError("V2_CONTEXT_INCOMPLETE", "El contexto técnico de Validación está incompleto.", { fields: missing });
        return context;
    }

    function buildValidationV2ProjectionFromCurrentContext() {
        return buildValidationV2Projection(getValidationV2TechnicalContext());
    }


    async function copyValidationV2TsvExact(tsv) {
        if (typeof tsv !== "string") throw new Error("La proyección v2 no contiene un TSV válido.");
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            try {
                await navigator.clipboard.writeText(tsv);
                return;
            } catch (error) {
                // Continue with the local fallback when Clipboard API access is denied.
            }
        }
        var textarea = document.createElement("textarea");
        textarea.value = tsv;
        textarea.setAttribute("readonly", "");
        textarea.setAttribute("aria-hidden", "true");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);
        var copied = false;
        try {
            copied = typeof document.execCommand === "function" && document.execCommand("copy") === true;
        } catch (error) {
            copied = false;
        } finally {
            document.body.removeChild(textarea);
        }
        if (!copied) throw new Error("No se pudo confirmar la copia local al portapapeles.");
    }

    function buildValidationLines() {
        var lines = [];
        var decision = validationDecision();
        var validado = currentTreatmentSummary();
        var solicitado = requestedTreatmentSummary();
        var naranjoAnswers = readNaranjoAnswersFromDom();
        var klAnswers = readKarchLasagnaAnswersFromDom();
        var origenLabel = byId("fhOrigenEntrada");
        var tipoValLabel = byId("fhTipoValidacion");
        lines.push("=== INFORME DE VALIDACIÓN FARMACOTERAPÉUTICA ===");
        lines.push("Identificador demo: FH-VAL-" + Date.now().toString(36).toUpperCase());
        lines.push("Fecha: " + new Date().toLocaleDateString("es-ES"));
        lines.push("");
        lines.push("Origen de entrada: " + (origenLabel && origenLabel.options[origenLabel.selectedIndex] ? origenLabel.options[origenLabel.selectedIndex].text : "—"));
        lines.push("Tipo de validación: " + (tipoValLabel && tipoValLabel.options[tipoValLabel.selectedIndex] ? tipoValLabel.options[tipoValLabel.selectedIndex].text : "—"));
        lines.push("Servicio origen: " + valueOrDash(visibleServiceForExport()));
        lines.push("CIP: " + selectedCip());
        lines.push("Patología: " + selectedPatologia());
        if (window.FarmaciaCodigosPatologia && typeof window.FarmaciaCodigosPatologia.textoCodigos === "function") {
            var codigosPatologia = window.FarmaciaCodigosPatologia.textoCodigos(selectedPatologia());
            if (codigosPatologia) lines.push(codigosPatologia);
        }
        lines.push("Fecha solicitud: " + valueOrDash(visibleRequestedDateForExport()));
        var dermaClinical = buildDermaClinicalSummary();
        if (dermaClinical.active) {
            lines.push("");
            dermaClinical.lines.forEach(function (line) { lines.push(line); });
        }

        lines.push("");
        lines.push("TRATAMIENTO SOLICITADO");
        lines.push("Fármaco solicitado: " + solicitado.farmaco);
        lines.push("Principio activo: " + solicitado.principioActivo);
        lines.push("Presentación solicitada: " + solicitado.presentacion);
        lines.push("Dosis solicitada: " + solicitado.dosis);
        lines.push("Vía: " + solicitado.via);
        lines.push("Pauta: " + solicitado.pauta);
        lines.push("Inducción: " + solicitado.induccion);
        lines.push("Peso: " + valueOrDash(requestedWeightForExport()));
        lines.push("Justificación clínica: " + solicitado.justificacion);
        lines.push("Observaciones del servicio origen: " + valueOrDash(requestedObservationsForExport()));

        lines.push("");
        if (decision.result === "validated") {
            if (decision.validatedTreatmentRelation === "modified_from_requested") lines.push("Relación con el tratamiento solicitado: Modificado respecto al solicitado");
            if (decision.validatedTreatmentRelation === "same_as_requested") lines.push("Relación con el tratamiento solicitado: Igual al solicitado");
            lines.push("TRATAMIENTO VALIDADO POR FARMACIA");
            lines.push("Fármaco validado: " + validado.farmaco);
            lines.push("Principio activo: " + validado.principioActivo);
            lines.push("Dosis prescrita: " + validado.dosis);
            lines.push("Vía: " + validado.via);
            lines.push("Pauta: " + validado.pauta);
            lines.push("Inducción: " + validado.induccion);
            lines.push("Presentación: " + validado.presentacion);
            lines.push(pharmacyNotesLabel() + ": " + validado.observacionesFh);
        }
        lines.push("");
        lines.push("OTROS FÁRMACOS / BIOLÓGICOS");
        otherDrugsLines().forEach(function (line) { lines.push(line); });

        lines.push("");
        lines.push("ESTUDIO PREBIOLÓGICO");
        lines.push("Fecha analítica: " + valueOrDash(byId("fhAnaliticaFecha").value));
        lines.push("Analítica <3 meses: " + (byId("pbStatusAnaliticaReciente") ? byId("pbStatusAnaliticaReciente").textContent : valueOrDash(byId("fhAnaliticaReciente").value)));
        lines.push("Hemograma: " + (byId("pbStatusHemograma") ? byId("pbStatusHemograma").textContent : (byId("fhAnaliticaHemograma").checked ? "Verificado" : "No verificado")));
        lines.push("Bioquímica: " + (byId("pbStatusBioquimica") ? byId("pbStatusBioquimica").textContent : (byId("fhAnaliticaBioquimica").checked ? "Verificado" : "No verificado")));
        if (patientForVisibleCip()?.tipo_origen === 'enfermeria_v11_1') {
            lines.push("IGRA de Enfermería: " + valueOrDash(patientForVisibleCip().igra_estado));
        } else lines.push("Mantoux/IGRA: " + (byId("pbStatusMantoux") ? byId("pbStatusMantoux").textContent : valueOrDash(byId("fhAnaliticaMantoux").value)));
        lines.push("VHB: " + (byId("pbStatusVhb") ? byId("pbStatusVhb").textContent : valueOrDash(byId("fhAnaliticaSerologiasVhb").value)));
        lines.push("VHC: " + (byId("pbStatusVhc") ? byId("pbStatusVhc").textContent : valueOrDash(byId("fhAnaliticaSerologiasVhc").value)));
        lines.push("VIH: " + (byId("pbStatusVih") ? byId("pbStatusVih").textContent : valueOrDash(byId("fhAnaliticaSerologiasVih").value)));
        lines.push("Vacunación: " + (byId("pbStatusVacunacion") ? byId("pbStatusVacunacion").textContent : valueOrDash(byId("fhAnaliticaVacunacion").value)));
        lines.push("Observaciones prebiológico: " + valueOrDash(byId("fhPrebiologicoObservaciones") ? byId("fhPrebiologicoObservaciones").textContent : byId("fhAnaliticaObservaciones").value));

        if (!byId("modEfectoAdverso").classList.contains("hidden")) {
            lines.push("");
            lines.push("EFECTO ADVERSO / RAM");
            lines.push("¿Existe sospecha de RAM?: " + byId("fhEaNotificado").options[byId("fhEaNotificado").selectedIndex].text);
        }

        if (!byId("modNaranjo").classList.contains("hidden")) {
            lines.push("");
            lines.push("ALGORITMO DE NARANJO");
            Object.keys(naranjoAnswers).forEach(function (key) {
                lines.push(key.toUpperCase() + ": " + valueOrDash(naranjoAnswers[key]));
            });
            lines.push("Puntuación total: " + byId("naranjoScore").textContent);
            lines.push("Categoría: " + byId("naranjoCategoria").textContent);
        }

        if (!byId("modKarchLasagna").classList.contains("hidden")) {
            lines.push("");
            lines.push("KARCH-LASAGNA");
            lines.push("Temporalidad: " + valueOrDash(klAnswers.temporal));
            lines.push("Evento conocido: " + valueOrDash(klAnswers.conocido));
            lines.push("Alternativa: " + valueOrDash(klAnswers.alternativa));
            lines.push("Retirada: " + valueOrDash(klAnswers.suspendido));
            lines.push("Mejora: " + valueOrDash(klAnswers.mejoraRetirada));
            lines.push("Readministración: " + valueOrDash(klAnswers.readministracion));
            lines.push("Reaparición: " + valueOrDash(klAnswers.reaparece));
            lines.push("Categoría: " + byId("klCategoria").textContent);
        }

        if (!byId("modResumenCausalidad").classList.contains("hidden")) {
            lines.push("");
            lines.push("RESUMEN DE CAUSALIDAD");
            lines.push("Naranjo: " + byId("resumenNaranjo").textContent);
            lines.push("Karch-Lasagna: " + byId("resumenKl").textContent);
            lines.push("Causalidad final farmacéutica: " + byId("fhCausalidadFinal").value);
        }

        lines.push("");
        lines.push("Estado validación: " + estadoLabel());
        if (decision.pendingReason) lines.push("Motivo pendiente: " + decision.pendingReason);
        if (decision.denialReason) lines.push("Motivo denegación: " + decision.denialReason);
        lines.push("Fecha cita Farmacia: " + valueOrDash(byId("fhValCita").value));
        lines.push("Farmacéutico responsable: " + (byId("fhValFarmaceutico").textContent.trim() || "No consta"));
        lines.push("Otras observaciones del acto de validación: " + valueOrDash(byId("fhValObservaciones").value));
        lines.push("");
        lines.push("=== FIN DEL INFORME ===");
        lines.push("Generado por: Hub Clínico Badajoz — Demo Farmacia v0.2");
        lines.push("ATENCIÓN: Datos sintéticos. No usar para decisiones clínicas reales.");
        return lines;
    }

    function buildCsvRows() {
        var naranjoAnswers = readNaranjoAnswersFromDom();
        var klAnswers = readKarchLasagnaAnswersFromDom();
        var summary = requestedTreatmentSummary();
        var validatedSummary = currentTreatmentSummary();
        var validatedPauta = validationDecision().result === "validated" ? visiblePauta("fhValidadoPauta", "fhValidadoPautaOtro") : {};
        var dermaClinical = buildDermaClinicalSummary();
        var commonByLabel = {};
        dermaClinical.common.forEach(function (field) { commonByLabel[field.label] = field.value; });
        var pautaNormalized = (P && typeof P.normalizePautaLabel === "function") ? P.normalizePautaLabel(summary.pauta) : null;
        var snap = C.getSnapshot(catalogContext("validacion.solicitado"));
        var rows = [
            [
                "ID", "Fecha", "Servicio", "CIP", "Patologia", "Estado", "FarmacoSolicitado", "PrincipioActivo", "DosisPresentacion", "Via", "Pauta", "PautaCodigo", "PautaLabel", "PautaIntervaloDias", "PautaUnidad", "PautaOtroTexto", "InduccionSolicitada", "Profesional", "VHB", "VHC", "VIH", "MotivoDenegacion", "SnapshotDrugID", "SnapshotSourceType", "CodigoNacional", "NRegistro",
                "NaranjoScore", "NaranjoCategoria", "KLCategoria", "CausalidadFinalFarmaceutica",
                "NaranjoQ1", "NaranjoQ2", "NaranjoQ3", "NaranjoQ4", "NaranjoQ5", "NaranjoQ6", "NaranjoQ7", "NaranjoQ8", "NaranjoQ9", "NaranjoQ10",
                "KLTemporal", "KLConocido", "KLAlternativa", "KLSuspendido", "KLMejora", "KLReadministracion", "KLReaparece",
                "OtrosFarmacosRelacionados", "FarmacoValidado", "PrincipioActivoValidado", "DosisPresentacionValidada", "ViaValidada",
                "PautaValidada", "PautaValidadaCodigo", "PautaValidadaLabel", "PautaValidadaOtroTexto", "JustificacionClinica",
                "ObservacionesFarmaciaHospitalaria", "OtrasObservacionesActoValidacion", "InfeccionesRecurrentes",
                "RiesgoOAntecedentesCardiovasculares", "AlteracionesNeurologicas", "AntecedentesORiesgoNeoplasia", "ResumenClinicoDermatologia"
            ],
            [
                "FH-" + Date.now().toString(36).toUpperCase(),
                valueOrDash(visibleRequestedDateForExport()),
                valueOrDash(visibleServiceForExport()),
                selectedCip(),
                selectedPatologia(),
                estadoLabel(),
                summary.farmaco,
                summary.principioActivo,
                summary.dosis,
                summary.via,
                summary.pauta,
                pautaNormalized ? pautaNormalized.pauta_codigo : "—",
                pautaNormalized ? pautaNormalized.pauta_label : "—",
                pautaNormalized ? pautaNormalized.pauta_intervalo_dias : "—",
                pautaNormalized ? pautaNormalized.pauta_unidad : "—",
                pautaNormalized ? (pautaNormalized.pauta_otro_texto || "—") : "—",
                summary.induccion,
                byId("fhValFarmaceutico").textContent.trim(),
                valueOrDash(byId("fhAnaliticaSerologiasVhb").value),
                valueOrDash(byId("fhAnaliticaSerologiasVhc").value),
                valueOrDash(byId("fhAnaliticaSerologiasVih").value),
                valueOrDash(validationDecision().denialReason),
                snap && snap.drug_id ? snap.drug_id : "—",
                snap && snap.source_type ? snap.source_type : "—",
                snap && snap.codigo_nacional_snapshot ? snap.codigo_nacional_snapshot : "—",
                snap && snap.nregistro_snapshot ? snap.nregistro_snapshot : "—",
                byId("naranjoScore").textContent,
                byId("naranjoCategoria").textContent,
                byId("klCategoria").textContent,
                byId("fhCausalidadFinal").value,
                naranjoAnswers.q1,
                naranjoAnswers.q2,
                naranjoAnswers.q3,
                naranjoAnswers.q4,
                naranjoAnswers.q5,
                naranjoAnswers.q6,
                naranjoAnswers.q7,
                naranjoAnswers.q8,
                naranjoAnswers.q9,
                naranjoAnswers.q10,
                klAnswers.temporal,
                klAnswers.conocido,
                klAnswers.alternativa,
                klAnswers.suspendido,
                klAnswers.mejoraRetirada,
                klAnswers.readministracion,
                klAnswers.reaparece,
                otherDrugsLines().join(" || "),
                validatedSummary.farmaco,
                validatedSummary.principioActivo,
                validatedSummary.dosis,
                validatedSummary.via,
                validatedSummary.pauta,
                validatedPauta.codigo || "—",
                validatedPauta.label || "—",
                validatedPauta.otro || "—",
                summary.justificacion,
                validatedSummary.observacionesFh,
                valueOrDash(byId("fhValObservaciones").value),
                commonByLabel["Infecciones recurrentes"] || "",
                commonByLabel["Riesgo o antecedentes cardiovasculares"] || "",
                commonByLabel["Alteraciones neurológicas"] || "",
                commonByLabel["Antecedentes o riesgo de neoplasia"] || "",
                dermaClinical.summary
            ]
        ];
        return rows;
    }

    function bindSummaryInputs() {
        [
            "fhManualCip", "fhManualFecha", "fhManualFarmaco", "fhManualPrincipioActivo", "fhManualDosis", "fhManualVia", "fhManualPauta", "fhManualPautaOtro",
            "fhManualInduccion", "fhManualPeso", "fhManualJustificacion", "fhManualObservaciones",
            "fhDermaFarmaco", "fhDermaPrincipioActivo", "fhDermaDosis", "fhDermaVia", "fhDermaPauta", "fhDermaPautaOtro",
            "fhDermaInduccion", "fhDermaJustificacion", "fhHSMotivoClinico", "fhAnaliticaFecha",
            "fhDigCip", "fhDigFecha", "fhDigFarmaco", "fhDigDosis", "fhDigVia", "fhDigPauta", "fhDigPautaOtro", "fhDigObservaciones", "fhDigInduccion",
            "fhReumaFechaMedica", "fhReumaFarmaco", "fhReumaDosis", "fhReumaVia", "fhReumaPauta", "fhReumaInduccion",
            "fhAnaliticaReciente", "fhAnaliticaMantoux", "fhAnaliticaSerologiasVhb", "fhAnaliticaSerologiasVhc",
            "fhAnaliticaSerologiasVih", "fhAnaliticaVacunacion", "fhAnaliticaObservaciones",
            "fhValidadoFarmaco", "fhValidadoPrincipioActivo", "fhValidadoDosis", "fhValidadoVia",
            "fhValidadoPauta", "fhValidadoPautaOtro", "fhValidadoInduccion", "fhValidadoPresentacion", "fhValidadoJustificacion"
        ].forEach(function (id) {
            var el = byId(id);
            if (!el) return;
            el.addEventListener("input", function () {
                delete reviewedSources[id === 'fhDermaPautaOtro' ? 'fhDermaPauta' : id];
                updateValidationModuleSummaries();
            });
            el.addEventListener("change", updateValidationModuleSummaries);
        });
        ["fhAnaliticaHemograma", "fhAnaliticaBioquimica"].forEach(function (id) {
            var el = byId(id);
            if (el) el.addEventListener("change", updateValidationModuleSummaries);
        });
    }

    function bindCausalityEvents() {
        byId("fhEaNotificado").addEventListener("change", toggleCausalityModules);
        NARANJO_IDS.forEach(function (id) {
            byId(id).addEventListener("change", updateNaranjoScore);
        });
        KL_IDS.forEach(function (id) {
            byId(id).addEventListener("change", updateKarchLasagna);
        });
        byId("btnApplyNaranjo").addEventListener("click", applyNaranjoToFinal);
        byId("btnApplyKl").addEventListener("click", applyKarchLasagnaToFinal);
    }

    function syncTypeNotice() {
        var type = byId('fhTipoValidacion').value;
        byId('fhTipoValidacionNotice').classList.toggle('hidden', !type || type === 'inicio_nuevo');
    }

    function syncValidationVisualState() {
        syncTypeNotice();
        syncDecisionPresentation();
        var origin = currentOrigenEntradaValue();
        if (origin === 'manual_farmacia') {
            var restoredPathology = byId('fhPatologiaManual') ? byId('fhPatologiaManual').value : '';
            onServicioManualChange();
            if (restoredPathology && byId('fhPatologiaManual')) byId('fhPatologiaManual').value = restoredPathology;
            onPatologiaManualChange();
        } else {
            mostrarFormulario(origin);
        }
        toggleHSBlock();
        toggleDermaConditionalDetails();
        toggleBioAdaDetalle();
        toggleBioOtrosDetalle();
        toggleOtrosAtbDetalle();
        byId('fhValPendingReasonRow').classList.toggle('hidden', byId('fhValEstado').value !== 'pending');
        byId('fhValMotivoRow').classList.toggle('hidden', byId('fhValEstado').value !== 'denied');
        [['fhManualPauta', 'fhManualPautaOtro'], ['fhDermaPauta', 'fhDermaPautaOtro'],
            ['fhDigPauta', 'fhDigPautaOtro'], ['fhValidadoPauta', 'fhValidadoPautaOtro']]
            .forEach(function (ids) {
                var select = byId(ids[0]);
                var other = byId(ids[1]);
                if (select && other) other.classList.toggle('hidden', select.value !== 'OTRO');
            });
        document.querySelectorAll('[data-chip-target]').forEach(function (group) {
            var hidden = byId(group.getAttribute('data-chip-target'));
            if (hidden) syncRadioGroup(group, hidden.value);
        });
        updateValidationModuleSummaries();
        toggleCausalityModules();
        updateValidationExcelExportAvailability();
    }

    function bindCoreEvents() {
        syncDecisionPresentation();
        var origenSel = byId("fhOrigenEntrada");
        if (origenSel) origenSel.addEventListener("change", function () {
            mostrarFormulario(this.value);
            updateValidationModuleSummaries();
            updateValidationExcelExportAvailability();
        });
        var tipoValSel = byId("fhTipoValidacion");
        if (tipoValSel) tipoValSel.addEventListener("change", function () {
            syncTypeNotice();
            updateValidationModuleSummaries();
        });
        byId("fhValEstado").addEventListener("change", function (event) {
            confirmDecisionChange(event.target);
            byId("fhValPendingReasonRow").classList.toggle("hidden", event.target.value !== "pending");
            byId("fhValMotivoRow").classList.toggle("hidden", event.target.value !== "denied");
            setValidationRelationError(relationDiscrepancy());
            updateValidationExcelExportAvailability();
        });
        var relationSelect = byId("fhValidatedTreatmentRelation");
        if (relationSelect) relationSelect.addEventListener("change", function () {
            syncDecisionPresentation();
            setValidationRelationError(relationDiscrepancy());
        });
        var validateRequestedSame = byId("btnValidateRequestedSame");
        if (validateRequestedSame) validateRequestedSame.addEventListener("click", applyRequestedAsValidatedExplicitly);
        byId("fhDermaPatologia").addEventListener("change", function () {
            paintCodigosPatologia();
            toggleHSBlock();
            updateValidationModuleSummaries();
        });
        var digPatologia = byId("fhDigPatologia");
        if (digPatologia) digPatologia.addEventListener("change", function () {
            paintCodigosPatologia();
        });
        ["fhPsSistemicoPrevio", "fhDaCiclosporinaPrevia"].forEach(function (id) {
            var decision = byId(id);
            if (decision) decision.addEventListener("change", toggleDermaConditionalDetails);
        });
        var servMan = byId("fhServicioManual");
        if (servMan) servMan.addEventListener("change", function (event) {
            if (!allowContextChange(this, lastService)) { event.stopPropagation(); return; }
            onServicioManualChange();
            recordManualContext();
            updateSeguimientoHandoffLink();
        });
        var patMan = byId("fhPatologiaManual");
        if (patMan) patMan.addEventListener("change", function (event) {
            if (!allowContextChange(this, lastPathology)) { event.stopPropagation(); return; }
            onPatologiaManualChange();
            recordManualContext();
            updateSeguimientoHandoffLink();
        });
        byId("fhHSBioAda").addEventListener("change", toggleBioAdaDetalle);
        byId("fhHSBioOtros").addEventListener("change", toggleBioOtrosDetalle);
        byId("fhHSTtoOtrosAb").addEventListener("change", toggleOtrosAtbDetalle);
        byId("btnAddOtherDrug").addEventListener("click", addOtherDrug);
        ["fhManualCip", "fhDermaCip", "fhDigCip"].forEach(function (id) {
            var cipControl = byId(id);
            if (!cipControl) return;
            cipControl.addEventListener("input", onValidationCipEdit);
            cipControl.addEventListener("change", onValidationCipEdit);
        });
        byId("fhValExportTxt").addEventListener("click", function () {
            if (!ensureCipForExport()) return;
            if (!confirmPresentationProposalBeforeCopy()) return;
            F.copyTextToClipboard(buildValidationLines().join("\n"), "Texto JARA copiado al portapapeles.");
        });
        byId("fhValExportCsv").addEventListener("click", function () {
            if (!ensureCipForExport()) return;
            if (!confirmPresentationProposalBeforeCopy()) return;
            var csv = buildCsvRows().map(function (row) {
                return row.map(function (cell) {
                    return '"' + String(cell).replace(/"/g, '""') + '"';
                }).join(",");
            }).join("\n");
            F.downloadFile("validaciones_FH_" + new Date().toISOString().slice(0, 10) + ".csv", csv, "text/csv;charset=utf-8");
        });
        var btnNoFind = byId("btnNoFindDrug");
        if (btnNoFind) btnNoFind.addEventListener("click", showLocalDrugModal);
    }

    window.FarmaciaValidacion = {
        enableRequestedAutocomplete: enableAutocomplete,
        normalizeValidationExportStatus: normalizeValidationExportStatus,
        buildValidationExcelExportData: buildValidationExcelExportData,
        buildDermaClinicalSummary: buildDermaClinicalSummary,
        buildValidationLines: buildValidationLines,
        buildCsvRows: buildCsvRows,
        buildExcelGeneralObservations: buildExcelGeneralObservations,
        updateValidationExportAvailability: updateValidationExcelExportAvailability,
        updateDermaPathologyVisibility: toggleHSBlock,
        setEOrdenPresentation: setEOrdenPresentation,
        recordRequestedSource: recordRequestedSource,
        buildValidationV2Input: buildValidationV2Input,
        buildValidationV2Projection: buildValidationV2Projection,
        getValidationV2TechnicalContext: getValidationV2TechnicalContext,
        buildValidationV2ProjectionFromCurrentContext: buildValidationV2ProjectionFromCurrentContext,
        applyRequestedAsValidatedExplicitly: applyRequestedAsValidatedExplicitly,
        buildValidationClinicalObservationsV2: buildValidationClinicalObservationsV2,
        buildValidationRelatedTreatmentsV2: buildValidationRelatedTreatmentsV2,
        getValidatedTreatmentRelation: getValidatedTreatmentRelation,
        getValidationCopyCancelMessage: function () { return lastValidationCopyCancelMessage; }
    };

    document.addEventListener("DOMContentLoaded", async function () {
        montarValidacionR02();
        populatePautaSelect("fhManualPauta", "fhManualPautaOtro");
        populatePautaSelect("fhDermaPauta", "fhDermaPautaOtro");
        populatePautaSelect("fhDigPauta", "fhDigPautaOtro");
        populatePautaSelect("fhValidadoPauta", "fhValidadoPautaOtro");
        bindCoreEvents();
        syncDecisionPresentation();
        byId("fhValPendingReasonRow").classList.toggle("hidden", byId("fhValEstado").value !== "pending");
        byId("fhValMotivoRow").classList.toggle("hidden", byId("fhValEstado").value !== "denied");
        bindSummaryInputs();
        bindValidatedEnvase();
        bindTreatmentReviewEvents();
        bindCausalityEvents();
        renderOtherDrugs();
        if (C.loaded) {
            enableAutocomplete();
            enableAutocompleteValidado();
            byId("noFindDrugRow").classList.remove("hidden");
        }
        document.addEventListener("farmacia:catalog-loaded", function () {
            if (!C.loaded) return;
            enableAutocomplete();
            enableAutocompleteValidado();
            byId("noFindDrugRow").classList.remove("hidden");
        });
        // F4.3: applyContext resuelve el paciente vía la operación async publicada.
        await applyContext();
        syncDecisionPresentation();
        byId("fhValPendingReasonRow").classList.toggle("hidden", previousValidationResult !== "pending");
        byId("fhValMotivoRow").classList.toggle("hidden", previousValidationResult !== "denied");
        window.FarmaciaContinuidad?.bind({ first:false, cip:visibleCipForExport,
            ready:() => sameValidationPatient(visibleCipForExport()) && Boolean(visibleElementValue("fhValEstado")),
            observations:() => {
                const patient = patientForVisibleCip();
                const data = buildValidationExcelExportData();
                return { fecha_nacimiento_o_edad:patient?.edad, sexo:patient?.sexo,
                    estado_registro:data.estadoRegistro, tb_estado:data.prebiologico?.tb,
                    serologias_estado:data.prebiologico?.serologias, vacunas_estado:data.prebiologico?.vacunas,
                    observaciones_generales:buildExcelGeneralObservations({patient}, data.dermaClinicalSummary) };
            },
            beforeCopy:() => confirmPresentationProposalBeforeCopy(true),
            copyCancelMessage:() => window.FarmaciaValidacion?.getValidationCopyCancelMessage?.(),
            build:buildValidationV2Projection, copy:copyValidationV2TsvExact });
        initAnaliticaChips();
        updateValidationModuleSummaries();
        updateNaranjoScore();
        updateKarchLasagna();
        toggleCausalityModules();
        var runtime = window.FarmaciaPatientFlowRuntime;
        var draftScope = document.querySelector('main.nx-marco__contenido');
        if (runtime && draftScope) {
            var draft = runtime.getPageDraft && runtime.getPageDraft('validacion');
            var compatible = !draft || (belongsToValidation(draft) && sameValidationPatient(draft.cip) &&
                ["fhManualCip", "fhDermaCip", "fhDigCip"].every(function (id) {
                    var field = draft.controls && draft.controls[id];
                    return !field || !field.value || sameValidationPatient(field.value);
                }));
            var validationDraftHooks = {
                save: function (currentDraft) {
                    currentDraft.validationDraftState = serializeValidationDraftState(currentDraft);
                },
                beforeRestore: function (restoringDraft) {
                    var controls = restoringDraft && restoringDraft.controls || {};
                    var savedOrigin = controls.fhOrigenEntrada && controls.fhOrigenEntrada.value;
                    var savedService = controls.fhServicioManual && controls.fhServicioManual.value;
                    // En una solicitud ya cargada se respeta el origen de la ficha.
                    // Activar el modo manual aquí bloquearía los campos de Derma
                    // antes de que el runtime pudiera recuperar la edición de FH.
                    if (restoringDraft.manual && savedOrigin === 'manual_farmacia') {
                        byId('fhServicioManual').value = savedService || '';
                        onServicioManualChange();
                    }
                },
                afterRestore: function (restoredDraft) {
                    var restoredCip = visibleCipForExport();
                    if (!validationCip && restoredCip) validationCip = restoredCip;
                    resetAllGroupBaselines();
                    restoreValidationDraftState(restoredDraft, restoredDraft && restoredDraft.validationDraftState);
                    syncValidationVisualState();
                }
            };
            var restored = false;
            if (compatible) restored = runtime.restorePageDraft('validacion', draftScope, validationDraftHooks);
            else alert("El borrador contiene otro CIP, solicitud, acto o servicio. Se ha omitido para evitar mezclar información.");
            if (!restored) {
                resetAllGroupBaselines();
                syncValidationVisualState();
            }
            runtime.bindPageDraft('validacion', draftScope, validationDraftHooks);
            saveValidationSelection = function () {
                runtime.savePageDraft('validacion', draftScope, validationDraftHooks);
            };
            byId('btnValidateRequestedSame')?.addEventListener('click', saveValidationSelection);
        }
        recordManualContext();
    });

    // FH-UX-02. Reordenar los controles originales conserva sus eventos y el borrador.
    function montarValidacionR02() {
        const main = document.querySelector?.('main.farmacia-paciente--validacion');
        if (main?.classList?.contains?.('fh-r02') || !main?.querySelector?.('#validationBlock') || !document.head?.append) return;
        const id = key => document.getElementById(key);
        function make(tag, cls, text) {
            const node = document.createElement(tag);
            if (cls) node.className = cls;
            if (text) node.textContent = text;
            return node;
        }
        const sheet = make('link');
        sheet.rel = 'stylesheet';
        sheet.href = 'css/farmacia_validacion.css?v=0cfbfbf39bd8';
        document.head.append(sheet);
        main.classList.add('fh-r02');
        const header = main.querySelector('.nx-cabecera');
        header.querySelector('h1').replaceChildren('Validación ', make('span','r02-acento','farmacoterapéutica'));
        header.querySelector('.nx-cabecera__ruta').textContent = 'Farmacia Hospitalaria';
        header.querySelector('.nx-cabecera__texto').textContent = 'Revisa la solicitud y registra la decisión de Farmacia.';
        const demo = main.querySelector('[data-solo-demo]');
        if (demo) main.append(demo);

        const solicitud = make('section','nx-tarjeta r02-solicitud');
        header.after(solicitud);
        const lector = main.querySelector('.fh-intake-review');
        const panel = make('details','r02-lector');
        panel.open = true;
        panel.append(make('summary','','Texto de origen · PreSalud o e-Orden'), lector);
        lector.querySelector('#fhUnifiedIntake').rows = 3;
        const modo = make('div','r02-par');
        modo.append(id('origenEntradaCard'), id('tipoValidacionCard'));
        solicitud.append(make('h2','nx-tarjeta__titulo','Solicitud'),panel,modo,id('formServicioManual'));

        const bloque = id('validationBlock');
        const validado = id('modTratamientoValidado');
        const comparacion = make('div','r02-par r02-tratamientos');
        comparacion.id = 'fhComparacion';
        const nav = make('nav','r02-nav');
        nav.setAttribute('aria-label','Secciones de validación');
        validado.before(nav,comparacion);
        const solicitado = make('div','r02-origen');
        comparacion.append(solicitado,validado);
        for (const key of ['formManualSolicitud','formDerma','formReuma','formDigestivo']) {
            const form = id(key);
            const title = Array.from(form.querySelectorAll('h3')).find(h => h.textContent.trim() === 'Tratamiento solicitado');
            if (!title) continue;
            const identity = make('div','r02-datos ' + key);
            while (form.firstElementChild !== title) identity.append(form.firstElementChild);
            const sync = () => { identity.hidden = form.classList.contains('hidden'); };
            new MutationObserver(sync).observe(form,{attributes:true,attributeFilter:['class']});
            sync();
            solicitud.append(identity);
            solicitado.append(form);
        }
        const campo = key => id('fhManual'+key).closest('.nx-campo');
        const row = campo('Farmaco').parentElement;
        const dose = campo('Dosis');
        const molecule = campo('PrincipioActivo');
        const second = molecule.parentElement;
        second.classList.add('nx-formulario','nx-formulario--estirar');
        row.append(molecule);
        second.append(dose,campo('Via'));
        campo('Pauta').parentElement.append(campo('Induccion'));
        id('btnValidateRequestedSame').textContent = 'Validar sin cambios';
        const relation = id('fhValidatedTreatmentRelation').closest('.nx-formulario');
        id('fhValidadoInduccion').closest('.nx-formulario').after(relation);
        lector.querySelector('[data-fh-intake-apply]').textContent = 'Aplicar campos confirmados';
        id('formServicioManual').append(id('fhCodigosPatologia'));
        validado.append(validado.querySelector('.catalog-note-badge'));
        for (const [key,label] of Object.entries({
            fhManualPrincipioActivo:'Principio activo (opcional)',fhValidadoFarmaco:'Fármaco · CIMA',
            fhValidadoVia:'Vía de administración',fhValidadoPauta:'Intervalo / pauta',
            fhValidadoPresentacion:'Presentación (opcional)',fhValidatedTreatmentRelation:'Relación con lo solicitado'
        })) main.querySelector('label[for="'+key+'"]').textContent = label;
        // Reuma conserva el texto libre precargado y admite elegir una pauta del catálogo.
        const options = make('datalist');
        options.id = 'fhOpcionesPautaReuma';
        for (const item of window.FarmaciaPautasCatalog?.getPautaOptions() || []) {
            if (item.value !== 'OTRO') options.append(new Option(item.label,item.label));
        }
        id('fhReumaPauta').after(options);
        id('fhReumaPauta').setAttribute('list',options.id);
        id('fhReumaPauta').placeholder = 'Elegir o escribir otra pauta';

        const pre = id('modPrebiologico');
        const titulo = pre.querySelector('h3');
        titulo.textContent = 'Estudio prebiológico';
        titulo.after(id('prebioGlobalStatusBlock'));
        pre.querySelector('.pb-chip__label').textContent = 'Analítica < 3 meses';
        id('fhPrebiologicoObservaciones').previousElementSibling.textContent = 'Observaciones del estudio';
        const enf = id('fhOrigenEnf11');
        enf.querySelector('summary').textContent = 'Ver registro original de Enfermería';
        id('fhOrigenEnfTitulo').textContent = 'Origen · Enfermería';
        pre.append(enf,id('formAnaliticaVacunacion'));
        id('formAnaliticaVacunacion').querySelector('h3').textContent = 'Completar o revisar en Farmacia';
        const resolucion = make('section','validation-module r02-resolucion');
        resolucion.id = 'fhResolucion';
        const inicio = id('fhValEstado').closest('.nx-formulario');
        inicio.before(resolucion);
        resolucion.append(make('h3','nx-tarjeta__titulo','Resolución de Farmacia'));
        while (resolucion.nextElementSibling) resolucion.append(resolucion.nextElementSibling);
        for (const [target,text] of [[comparacion,'Tratamiento'],[id('modOtrosFarmacos'),'Otros fármacos'],[pre,'Estudio prebiológico'],[resolucion,'Resolución']]) {
            const link = make('a','',text);
            link.href = '#' + target.id;
            nav.append(link);
        }
    }
})();
