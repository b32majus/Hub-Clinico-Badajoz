'use strict';

(function () {
    let F = window.FarmaciaDemo;
    function hasExplicit(value) {
        return value !== undefined && value !== null && value !== '';
    }
    function explicitText(value, fallback) {
        if (!hasExplicit(value) || value === 'not_recorded') return fallback || 'No registrado';
        return String(value);
    }
    // Contrato de forma de `proms` (WO-FH-DASHBOARD-PROMS-SHAPE-P1-01 / F-01-F-04):
    //   ARRAY  -> PROMs estructurados (flujo raw actual). Renderer estructurado intacto.
    //   STRING -> texto legacy literal de la demo; contexto demo únicamente.
    //             No se convierte en objetos PROM ni se extraen DLQI/EVA/HAQ.
    //   null/ausente/desconocido -> fail safe a 'No registrado'.
    function getStructuredProms(patient) {
        if (patient && Array.isArray(patient.proms)) return patient.proms;
        return [];
    }
    function getLegacyPromsText(patient) {
        var proms = patient && patient.proms;
        return (typeof proms === 'string' && String(proms).trim() !== '') ? String(proms) : '';
    }
    function getDashboardSummaryPromsText(patient) {
        var items = patient?.proms_consulta || getStructuredProms(patient);
        if (items.length > 0) {
            return items.map(function (prom) {
                return prom.tipo_prom + ': ' + (prom.texto || explicitText(prom.valor)) + (prom.contexto ? ' · ' + prom.contexto : (prom.fecha ? ' · ' + prom.fecha : ''));
            }).join(' | ');
        }
        var legacy = getLegacyPromsText(patient);
        if (legacy) return 'PROMs demo (contexto): ' + legacy;
        return 'No registrado';
    }
    function renderLegacyPromsText(container, text) {
        F.clearChildren(container);
        if (!text) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'empty-state';
            emptyEl.textContent = 'No registrado';
            container.appendChild(emptyEl);
            return;
        }
        var note = document.createElement('div');
        note.className = 'empty-state';
        var noteText = document.createTextNode('Contexto demo: ' + text);
        note.appendChild(noteText);
        container.appendChild(note);
    }
    function timelineItem(date, title, description) {
        const item = document.createElement('div');
        item.className = 'timeline-item';
        const marker = document.createElement('span');
        marker.className = 'timeline-marker';
        const dateEl = document.createElement('div');
        dateEl.className = 'timeline-date';
        dateEl.textContent = date || '—';
        const titleEl = document.createElement('div');
        titleEl.className = 'timeline-title';
        titleEl.textContent = title;
        const descEl = document.createElement('div');
        descEl.className = 'timeline-description';
        descEl.textContent = description;
        item.append(marker, dateEl, titleEl, descEl);
        return item;
    }
    function renderClinicalActivity(patient) {
        var container = document.getElementById('clinicalActivityContainer');
        if (!container) return;
        F.clearChildren(container);
        var actividad = patient.actividad_clinica || [];
        if (actividad.length === 0) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'empty-state';
            var emptyIcon = document.createElement('i');
            emptyIcon.className = 'fas fa-info-circle';
            emptyIcon.setAttribute('aria-hidden', 'true');
            emptyEl.appendChild(emptyIcon);
            emptyEl.appendChild(document.createTextNode(patient.__farmaciaRawPatient ? 'No registrado' : 'Sin datos de actividad cl\u00EDnica'));
            container.appendChild(emptyEl);
            return;
        }
        var grouped = {};
        for (var gi = 0; gi < actividad.length; gi++) {
            var a = actividad[gi];
            var ti = a.tipo_indice;
            if (!grouped[ti]) grouped[ti] = [];
            grouped[ti].push(a);
        }
        var grid = document.createElement('div');
        grid.className = 'clinical-activity-grid';
        var tipos = Object.keys(grouped).sort();
        for (var ct = 0; ct < tipos.length; ct++) {
            var tipo = tipos[ct];
            var items = grouped[tipo];
            items.sort(function(a, b) { return a.fecha.localeCompare(b.fecha); });
            var earliest = items[0];
            var latest = items[items.length - 1];
            var tile = document.createElement('div');
            tile.className = 'clinical-activity-tile';
            var caNameEl = document.createElement('div');
            caNameEl.className = 'clinical-activity-tile__name';
            caNameEl.textContent = tipo;
            tile.appendChild(caNameEl);
            var caValueEl = document.createElement('div');
            caValueEl.className = 'clinical-activity-tile__value';
            caValueEl.textContent = latest.valor || '\u2014';
            tile.appendChild(caValueEl);
            if (tipo === 'Hurley') {
                var caNoteEl = document.createElement('div');
                caNoteEl.className = 'clinical-activity-tile__note';
                caNoteEl.textContent = 'Estadio ' + latest.valor + (latest.interpretacion ? ' \u2014 ' + latest.interpretacion : '');
                tile.appendChild(caNoteEl);
            } else {
                var trendEl = document.createElement('div');
                trendEl.className = 'clinical-activity-tile__trend';
                var earliestVal = parseFloat(earliest.valor);
                var latestVal = parseFloat(latest.valor);
                if (!isNaN(earliestVal) && !isNaN(latestVal) && earliest !== latest) {
                    var arrow = latestVal < earliestVal ? '\u2193' : (latestVal > earliestVal ? '\u2191' : '\u2192');
                    trendEl.textContent = earliest.valor + ' ' + arrow + ' ' + latest.valor;
                } else {
                    trendEl.textContent = latest.valor;
                }
                tile.appendChild(trendEl);
                if (latest.interpretacion) {
                    var caInterpEl = document.createElement('div');
                    caInterpEl.className = 'clinical-activity-tile__note';
                    caInterpEl.textContent = latest.interpretacion;
                    tile.appendChild(caInterpEl);
                }
            }
            grid.appendChild(tile);
        }
        container.appendChild(grid);
    }

    function getPatientBiologicLines(patient) {
        if (!patient) return [];
        if (patient.__farmaciaRawPatient && Array.isArray(patient.biologicos)) return patient.biologicos;
        var helper = window.FarmaciaTratamiento;
        if (helper && typeof helper.buildTreatmentFromPatient === 'function') {
            var result = helper.buildTreatmentFromPatient(patient, { returnArray: true, fuente: 'dashboard_adapter' });
            if (Array.isArray(result) && result.length) return result;
        }
        // Fallback legacy (sin helper)
        if (Array.isArray(patient.biologicos) && patient.biologicos.length) return patient.biologicos;
        var treatments = patient.tratamientos || [];
        if (!treatments.length && patient.farmaco) {
            return [{
                linea_id: patient.cip + '-L1',
                orden: 1,
                nombre_linea: patient.principioActivo || patient.farmaco,
                nombre_comercial: patient.farmaco,
                principio_activo: patient.principioActivo || patient.farmaco,
                pauta: patient.pauta || '',
                via: patient.via || '',
                fecha_inicio: patient.fecha_inicio || '',
                fecha_fin: '',
                estado_linea: 'activo',
                tipo_relacion: 'sin_cambios',
                es_principal: true
            }];
        }
        return treatments.map(function (t, index) {
            return {
                linea_id: t.linea_id || t.id || (patient.cip + '-L' + (index + 1)),
                orden: index + 1,
                nombre_linea: t.principio_activo || t.nombre_comercial || 'Tratamiento',
                nombre_comercial: t.nombre_comercial || '',
                principio_activo: t.principio_activo || '',
                pauta: t.pauta || '',
                via: t.via || '',
                fecha_inicio: t.fecha_inicio || '',
                fecha_fin: t.fecha_fin || '',
                estado_linea: t.activo ? 'activo' : 'historico',
                tipo_relacion: t.activo ? 'base' : 'historico',
                es_principal: !!t.activo
            };
        });
    }

    function biologicStateLabel(state, raw) {
        var value = String(state || '').toLowerCase().trim();
        if (value === 'active' || value === 'activo') return 'Activo';
        if (value === 'completed' || value === 'finalizado') return 'Finalizado';
        if (value === 'historical' || value === 'historico') return 'Histórico';
        if (value === 'suspended' || value === 'suspendido') return 'Suspendido';
        if (value === 'validated_not_started') return 'Validado, pendiente de inicio';
        if (value === 'unknown' || !value) return 'No registrado';
        if (value === 'anadido' || value === 'añadido') return 'Añadido';
        return raw ? 'No registrado' : 'Sin clasificar';
    }

    function biologicRelationLabel(type, raw) {
        var value = String(type || '').toLowerCase().trim();
        if (value === 'primary' || value === 'principal' || value === 'base') return 'Principal';
        if (value === 'additional' || value === 'adicional') return 'Adicional';
        if (value === 'unknown' || !value) return 'Relación no registrada';
        if (value === 'cambio_terapeutico' || value === 'cambio_farmaco') return 'Cambio terapéutico';
        if (value === 'tratamiento_anadido' || value === 'tratamiento_añadido') return 'Tratamiento añadido';
        return raw ? 'Relación no registrada' : 'Seguimiento';
    }

    function renderBiologicLines(patient) {
        var container = document.getElementById('biologicLinesContainer');
        if (!container) return;
        F.clearChildren(container);
        var lines = getPatientBiologicLines(patient);
        if (!lines.length) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'empty-state';
            emptyEl.textContent = 'Sin lineas biologicas registradas';
            container.appendChild(emptyEl);
            return;
        }
        var grid = document.createElement('div');
        grid.className = 'info-grid';
        lines.sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
        lines.forEach(function (line, lineIndex) {
            var field = document.createElement('div');
            field.className = 'info-field';
            var label = document.createElement('span');
            label.className = 'info-field__label';
            var labelParts = ['L' + (line.orden || (lineIndex + 1))];
            if (line.estado_linea || patient.__farmaciaRawPatient) {
                labelParts.push(patient.__farmaciaRawPatient ? biologicStateLabel(line.estado_linea, true) : biologicStateLabel(line.estado_linea));
            }
            if (line.tipo_relacion || patient.__farmaciaRawPatient) {
                labelParts.push(patient.__farmaciaRawPatient ? biologicRelationLabel(line.tipo_relacion, true) : biologicRelationLabel(line.tipo_relacion));
            }
            label.textContent = labelParts.join(' · ');
            var value = document.createElement('span');
            value.className = 'info-field__value';
            value.textContent = line.nombre_linea || line.farmaco_nombre || line.principio_activo || line.nombre_comercial || 'Biológico';
            var note = document.createElement('div');
            note.className = 'timeline-description';
            var noteParts = [];
            if (line.principio_activo) noteParts.push(line.principio_activo);
            if (line.dosis || line.dosis_texto) noteParts.push(line.dosis || line.dosis_texto);
            if (line.via) noteParts.push(line.via);
            if (line.pauta) noteParts.push(line.pauta);
            if (line.fecha_inicio) noteParts.push('Inicio: ' + line.fecha_inicio);
            if (line.fecha_fin) noteParts.push('Fin: ' + line.fecha_fin);
            note.textContent = noteParts.length ? noteParts.join(' · ') : '—';
            field.appendChild(label);
            field.appendChild(value);
            field.appendChild(note);
            grid.appendChild(field);
        });
        container.appendChild(grid);
    }

    function renderProms(patient) {
        var container = document.getElementById('promsDashboardContainer');
        if (!container) return;
        F.clearChildren(container);
        // Forma legacy (STRING de la demo): contexto demo literal, sin interpretación
        // estructurada ni iteración de caracteres como PROMs.
        if (!patient || !Array.isArray(patient.proms)) {
            renderLegacyPromsText(container, getLegacyPromsText(patient));
            return;
        }
        var proms = patient.proms_consulta || patient.proms;
        var grouped = {};
        for (var pi = 0; pi < proms.length; pi++) {
            var pItem = proms[pi];
            var pt = pItem.tipo_prom;
            if (!grouped[pt]) grouped[pt] = [];
            grouped[pt].push(pItem);
        }
        var grid = document.createElement('div');
        grid.className = 'proms-card-grid';
        var expectedTypes = patient.__farmaciaRawPatient ? Object.keys(grouped).sort() : ['DLQI', 'EVA dolor', 'EVA prurito'];
        if (expectedTypes.length === 0) {
            var emptyProms = document.createElement('div');
            emptyProms.className = 'empty-state';
            emptyProms.textContent = 'No registrado';
            container.appendChild(emptyProms);
            return;
        }
        for (var et = 0; et < expectedTypes.length; et++) {
            var tipo = expectedTypes[et];
            var items = grouped[tipo] || [];
            var tile = document.createElement('div');
            tile.className = 'prom-card';
            var pNameEl = document.createElement('div');
            pNameEl.className = 'prom-card__name';
            pNameEl.textContent = tipo;
            tile.appendChild(pNameEl);
            if (items.length > 0) {
                items.sort(function(a, b) { return (a.fecha_acto || a.fecha || '').localeCompare(b.fecha_acto || b.fecha || ''); });
                var latest = items[items.length - 1];
                var pValueEl = document.createElement('div');
                pValueEl.className = 'prom-card__value';
                var unit = patient.__farmaciaRawPatient ? '' : ((tipo === 'DLQI') ? '/30' : '/10');
                var latestValue = latest.parcial ? latest.texto : latest.valor !== undefined && latest.valor !== null && latest.valor !== '' ? latest.valor : '—';
                pValueEl.textContent = String(latestValue) + (unit ? ' ' + unit : '');
                tile.appendChild(pValueEl);
                var sourceEl = document.createElement('div');
                sourceEl.className = 'prom-card__source';
                var sourceLabel = patient.__farmaciaRawPatient
                    ? latest.contexto || (latest.fecha ? 'Fecha: ' + latest.fecha : 'Fecha no registrada')
                    : ((latest.fuente || '').toLowerCase().indexOf('remoto') !== -1 ? 'Paciente remoto' : 'Farmacia');
                sourceEl.textContent = sourceLabel;
                tile.appendChild(sourceEl);
                var statusEl = document.createElement('span');
                statusEl.className = 'prom-card__status prom-card__status--registered';
                statusEl.textContent = latest.parcial ? 'Último registro parcial' : 'Último valor';
                tile.appendChild(statusEl);
            } else {
                var noDataEl = document.createElement('div');
                noDataEl.className = 'prom-card__value';
                noDataEl.textContent = '\u2014';
                tile.appendChild(noDataEl);
                var missingEl = document.createElement('span');
                missingEl.className = 'prom-card__status prom-card__status--missing';
                missingEl.textContent = 'No registrado';
                tile.appendChild(missingEl);
            }
            grid.appendChild(tile);
        }
        var displayed = {};
        for (var dx = 0; dx < expectedTypes.length; dx++) { displayed[expectedTypes[dx]] = true; }
        var otherTypes = Object.keys(grouped).filter(function(k) { return !displayed[k]; }).sort();
        for (var oi = 0; oi < otherTypes.length; oi++) {
            var oTipo = otherTypes[oi];
            var oItems = grouped[oTipo];
            oItems.sort(function(a, b) { return (a.fecha || '').localeCompare(b.fecha || ''); });
            var oLatest = oItems[oItems.length - 1];
            var oTile = document.createElement('div');
            oTile.className = 'prom-card';
            var oNameEl = document.createElement('div');
            oNameEl.className = 'prom-card__name';
            oNameEl.textContent = oTipo;
            oTile.appendChild(oNameEl);
            var oValueEl = document.createElement('div');
            oValueEl.className = 'prom-card__value';
            oValueEl.textContent = oLatest.valor !== undefined && oLatest.valor !== null && oLatest.valor !== '' ? oLatest.valor : '\u2014';
            oTile.appendChild(oValueEl);
            var oSourceEl = document.createElement('div');
            oSourceEl.className = 'prom-card__source';
            var oSourceLabel = (oLatest.fuente || '').toLowerCase().indexOf('remoto') !== -1 ? 'Paciente remoto' : 'Farmacia';
            oSourceEl.textContent = oSourceLabel;
            oTile.appendChild(oSourceEl);
            var oStatusEl = document.createElement('span');
            oStatusEl.className = 'prom-card__status prom-card__status--registered';
            oStatusEl.textContent = '\u00daltimo valor';
            oTile.appendChild(oStatusEl);
            grid.appendChild(oTile);
        }
        container.appendChild(grid);
    }

    function renderTimelines(patient) {
        renderTimelineEpisodios(patient);
        renderTimelineTratamiento(patient);
    }

    function renderTimelineEpisodios(patient) {
        var container = document.getElementById('timelineEpisodiosContainer');
        if (!container) return;
        F.clearChildren(container);
        var episodios = patient.episodios_asistenciales || [];
        var fhVisits = patient.visitas_fh || [];
        var lastVisitEl = document.getElementById('patientLastVisit');
        if (lastVisitEl && !patient.__farmaciaRawPatient && /^[\u2014-]?$/.test((lastVisitEl.textContent || '').trim())) {
            var visitDates = episodios.filter(function (ep) { return ep && ep.fecha && /^(primera visita|seguimiento)/i.test(ep.tipo || ''); })
                .map(function (ep) { return ep.fecha; }).sort();
            if (visitDates.length) lastVisitEl.textContent = visitDates[visitDates.length - 1];
        }
        if (episodios.length === 0 && fhVisits.length === 0) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'empty-state';
            var emptyIcon = document.createElement('i');
            emptyIcon.className = 'fas fa-info-circle';
            emptyIcon.setAttribute('aria-hidden', 'true');
            emptyEl.appendChild(emptyIcon);
            emptyEl.appendChild(document.createTextNode('Sin episodios asistenciales registrados'));
            container.appendChild(emptyEl);
            return;
        }
        episodios.sort(function(a, b) { return a.fecha.localeCompare(b.fecha); });
        var timeline = document.createElement('div');
        timeline.className = 'timeline';
        for (var ei = 0; ei < episodios.length; ei++) {
            var ep = episodios[ei];
            var desc = (ep.servicio || '') + (ep.nota ? ' \u2014 ' + ep.nota : '');
            var item = timelineItem(ep.fecha, ep.tipo, desc);
            timeline.appendChild(item);
        }
        fhVisits.forEach(function (visit) {
            var lines = (visit.lineas || []).map(function (line) {
                var parts = [line.line_id || 'Línea sin ID'];
                if (line.tratamiento !== undefined && line.tratamiento !== null && line.tratamiento !== '') parts.push('Tratamiento: ' + String(line.tratamiento));
                var lineState = line.estado_linea !== undefined && line.estado_linea !== null && line.estado_linea !== '' ? line.estado_linea : line.estado;
                if (lineState !== undefined && lineState !== null && lineState !== '') parts.push('Estado: ' + String(lineState));
                if (line.evaluated === true) parts.push('Evaluada');
                else if (line.evaluated === false) parts.push('No evaluada');
                if (line.dispensed === true) parts.push('Dispensada');
                else if (line.dispensed === false) parts.push('No dispensada');
                return parts.join(' · ');
            });
            timeline.appendChild(timelineItem(visit.fecha, 'Visita FH' + (visit.visit_id ? ' · ' + visit.visit_id : ''), lines.join(' | ')));
        });
        container.appendChild(timeline);
    }

    function renderTimelineTratamiento(patient) {
        var container = document.getElementById('timelineTratamientoContainer');
        if (!container) return;
        F.clearChildren(container);
        var treatments = patient.tratamientos || [];
        var changes = patient.cambios_pauta || [];
        var milestones = [];
        for (var ti = 0; ti < treatments.length; ti++) {
            var t = treatments[ti];
            var tName = t.nombre_comercial || t.principio_activo || t.nombre_linea || t.farmaco_nombre || 'Tratamiento';
            var isActive = (t.activo === true) || (!t.fecha_fin && t.activo !== false);
            if (t.fecha_inicio) {
                milestones.push({
                    date: t.fecha_inicio,
                    title: tName,
                    description: (t.pauta || '') + (isActive ? ' — Activo' : ''),
                    markerClass: 'timeline-marker--treatment',
                    badgeType: isActive ? 'activo' : 'inicio'
                });
            }
            if (t.fecha_fin) {
                milestones.push({
                    date: t.fecha_fin,
                    title: tName,
                    description: (t.motivo_suspension ? 'Motivo: ' + t.motivo_suspension : 'Suspensión') + ' — Histórico',
                    markerClass: 'timeline-marker--treatment',
                    badgeType: 'fin'
                });
            }
        }
        for (var cj = 0; cj < changes.length; cj++) {
            var c = changes[cj];
            var markerClass = 'timeline-marker--change';
            var badgeType = 'cambio';
            if (c.tipo === 'cambio_farmaco') {
                markerClass = 'timeline-marker--switch';
                badgeType = 'switch';
            } else if (c.tipo === 'tratamiento_anadido' || c.tipo === 'tratamiento_añadido') {
                markerClass = 'timeline-marker--change';
                badgeType = 'anadido';
            }
            milestones.push({
                date: c.fecha,
                title: (c.tipo || 'Cambio'),
                description: (c.motivo || '') + (c.descripcion ? ' \u2014 ' + c.descripcion : ''),
                markerClass: markerClass,
                badgeType: badgeType
            });
        }
        milestones.sort(function(a, b) { return a.date.localeCompare(b.date); });
        var timeline = document.createElement('div');
        timeline.className = 'timeline';
        for (var mi = 0; mi < milestones.length; mi++) {
            var ms = milestones[mi];
            var item = document.createElement('div');
            item.className = 'timeline-item';
            var marker = document.createElement('span');
            marker.className = 'timeline-marker ' + ms.markerClass;
            var dateEl = document.createElement('div');
            dateEl.className = 'timeline-date';
            dateEl.textContent = ms.date || '\u2014';
            var titleEl = document.createElement('div');
            titleEl.className = 'timeline-title';
            var titleText = document.createTextNode(ms.title);
            titleEl.appendChild(titleText);
            if (ms.badgeType) {
                var badge = document.createElement('span');
                badge.className = 'timeline-badge timeline-badge--' + ms.badgeType;
                var badgeLabels = { inicio: 'Inicio', activo: 'Activo', fin: 'Fin', cambio: 'Cambio', switch: 'Cambio', anadido: 'Añadido' };
                badge.textContent = badgeLabels[ms.badgeType] || ms.badgeType;
                titleEl.appendChild(badge);
            }
            var descEl = document.createElement('div');
            descEl.className = 'timeline-description';
            descEl.textContent = ms.description;
            item.append(marker, dateEl, titleEl, descEl);
            timeline.appendChild(item);
        }
        container.appendChild(timeline);
    }

    function renderAdverseEvents(patient) {
        var container = document.getElementById('adverseEventsContainer');
        if (!container) return;
        F.clearChildren(container);
        // Modelo de EA del paciente de la sesión: un fallo de lectura se declara y
        // cualquier otro estado sigue por el camino antiguo mientras dure la
        // transición. Nunca se dice «activo».
        var ea = patient.ea_episodes;
        var eaEmptyState = function (text) {
            var stateEl = document.createElement('div');
            stateEl.className = 'empty-state';
            var stateIcon = document.createElement('i');
            stateIcon.className = 'fas fa-info-circle';
            stateIcon.setAttribute('aria-hidden', 'true');
            stateEl.appendChild(stateIcon);
            stateEl.appendChild(document.createTextNode(text));
            return stateEl;
        };
        if (ea && ea.status === 'error') {
            container.appendChild(eaEmptyState('No se pudieron leer los registros de EA'));
            return;
        }
        if (ea && ea.status === 'ok') {
            var farmaciaEaScreenModel = window.HubTools && window.HubTools.farmaciaEaScreenModel;
            var eaView = null;
            if (farmaciaEaScreenModel && typeof farmaciaEaScreenModel.dashboardView === 'function') {
                try {
                    eaView = farmaciaEaScreenModel.dashboardView(ea.model);
                } catch (eaProblem) {
                    eaView = null;
                }
            }
            if (!eaView || eaView.ok !== true) {
                container.appendChild(eaEmptyState('No se pudieron leer los registros de EA'));
                return;
            }
            if (eaView.empty) {
                container.appendChild(eaEmptyState(eaView.empty));
                return;
            }
            var eaCards = Array.isArray(eaView.cards) ? eaView.cards : [];
            for (var ci = 0; ci < eaCards.length; ci++) {
                var eaCard = eaCards[ci];
                var eaCardEl = document.createElement('div');
                eaCardEl.className = 'adverse-event-card';
                var eaHeaderEl = document.createElement('div');
                eaHeaderEl.className = 'adverse-event-card__header';
                var eaIconEl = document.createElement('span');
                eaIconEl.className = 'adverse-event-card__icon';
                var eaIconI = document.createElement('i');
                eaIconI.className = 'fas fa-exclamation-triangle';
                eaIconI.setAttribute('aria-hidden', 'true');
                eaIconEl.appendChild(eaIconI);
                eaHeaderEl.appendChild(eaIconEl);
                var eaNameEl = document.createElement('span');
                eaNameEl.className = 'adverse-event-card__name';
                eaNameEl.textContent = eaCard.title;
                eaHeaderEl.appendChild(eaNameEl);
                eaCardEl.appendChild(eaHeaderEl);
                var eaDetailEl = document.createElement('div');
                eaDetailEl.className = 'adverse-event-card__detail';
                var eaFieldRows = [{ label: 'Estado', value: eaCard.statusText }];
                var eaRows = Array.isArray(eaCard.rows) ? eaCard.rows : [];
                for (var ri = 0; ri < eaRows.length; ri++) {
                    eaFieldRows.push({ label: eaRows[ri].label, value: eaRows[ri].value });
                }
                var eaObservations = Array.isArray(eaCard.observations) ? eaCard.observations : [];
                for (var oi = 0; oi < eaObservations.length; oi++) {
                    eaFieldRows.push({ label: 'Registro', value: eaObservations[oi] });
                }
                for (var fi2 = 0; fi2 < eaFieldRows.length; fi2++) {
                    var eaFieldRow = document.createElement('div');
                    eaFieldRow.className = 'adverse-event-card__detail-row';
                    var eaFieldLabel = document.createElement('span');
                    eaFieldLabel.className = 'adverse-event-card__detail-label';
                    eaFieldLabel.textContent = eaFieldRows[fi2].label + ':';
                    var eaFieldValue = document.createElement('span');
                    eaFieldValue.className = 'adverse-event-card__detail-value';
                    eaFieldValue.textContent = eaFieldRows[fi2].value;
                    eaFieldRow.appendChild(eaFieldLabel);
                    eaFieldRow.appendChild(eaFieldValue);
                    eaDetailEl.appendChild(eaFieldRow);
                }
                eaCardEl.appendChild(eaDetailEl);
                // Detalle de causalidad en solo lectura (HANDOFF punto 3):
                // el episodio del modelo con el mismo episode_id, debajo de
                // las filas de la tarjeta. Sin módulo cargado o sin episodio
                // no se añade nada (sin error).
                var causalityDetailModule = window.FarmaciaEaCausalityDetail;
                if (causalityDetailModule && typeof causalityDetailModule.render === 'function') {
                    var causalityEpisode = null;
                    var modelEpisodes = ea.model && Array.isArray(ea.model.episodes) ? ea.model.episodes : [];
                    for (var cei = 0; cei < modelEpisodes.length; cei++) {
                        var causalityCandidate = modelEpisodes[cei];
                        if (causalityCandidate && typeof causalityCandidate === 'object' &&
                            String(causalityCandidate.episode_id || '') === String(eaCard.episode_id || '')) {
                            causalityEpisode = causalityCandidate;
                            break;
                        }
                    }
                    if (causalityEpisode) {
                        try {
                            eaCardEl.appendChild(causalityDetailModule.render(causalityEpisode));
                        } catch (causalityProblem) {
                            // Bloque informativo: sin detalle no hay error.
                        }
                    }
                }
                container.appendChild(eaCardEl);
            }
            return;
        }
        var events = patient.eventos_adversos || [];
        if (events.length === 0) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'empty-state';
            var emptyIcon = document.createElement('i');
            emptyIcon.className = 'fas fa-info-circle';
            emptyIcon.setAttribute('aria-hidden', 'true');
            emptyEl.appendChild(emptyIcon);
            emptyEl.appendChild(document.createTextNode(patient.__farmaciaRawPatient && patient.adverse_event_status === 'absent'
                ? 'Ausencia registrada' : (patient.__farmaciaRawPatient ? 'No registrado' : 'Sin eventos adversos registrados')));
            container.appendChild(emptyEl);
            return;
        }
        for (var ai = 0; ai < events.length; ai++) {
            var ev = events[ai];
            var card = document.createElement('div');
            card.className = 'adverse-event-card';
            var header = document.createElement('div');
            header.className = 'adverse-event-card__header';
            var icon = document.createElement('span');
            icon.className = 'adverse-event-card__icon';
            var iconI = document.createElement('i');
            iconI.className = 'fas fa-exclamation-triangle';
            iconI.setAttribute('aria-hidden', 'true');
            icon.appendChild(iconI);
            header.appendChild(icon);
            var nameEl = document.createElement('span');
            nameEl.className = 'adverse-event-card__name';
            nameEl.textContent = (ev.tipo || 'Evento adverso') + (ev.fecha ? ' \u2014 ' + ev.fecha : '');
            header.appendChild(nameEl);
            var grav = ev.gravedad || '';
            if (grav) {
                var gravNormalized = grav === 'moderada' ? 'moderado' : grav;
                var gravClass = 'badge-gravedad badge-gravedad-' + gravNormalized;
                var badge = document.createElement('span');
                badge.className = gravClass;
                badge.textContent = grav;
                header.appendChild(badge);
            }
            card.appendChild(header);
            var detail = document.createElement('div');
            detail.className = 'adverse-event-card__detail';
            var sospechosos = (ev.sospechosos || []).map(function (item) {
                return item.nombre_linea || item.linea_id || item.tratamiento_id || 'Biologico';
            }).join(' | ');
            var causality = (ev.evaluaciones_causalidad || []).map(function (assessment) {
                return Object.keys(assessment).filter(function (key) { return key !== 'source_event_id'; }).map(function (key) {
                    return key + ': ' + explicitText(assessment[key]);
                }).join(' · ');
            }).join(' | ');
            var fields = [
                { label: 'Relación con tratamiento', value: explicitText(ev.relacion_tratamiento) },
                { label: 'Biológicos sospechosos', value: sospechosos || 'No registrado' },
                { label: 'Acción tomada', value: explicitText(ev.accion_tomada) },
                { label: 'Resultado', value: explicitText(ev.resultado) },
                { label: 'Causalidad', value: causality || 'No registrado' }
            ];
            for (var fi = 0; fi < fields.length; fi++) {
                var fieldRow = document.createElement('div');
                fieldRow.className = 'adverse-event-card__detail-row';
                var fieldLabel = document.createElement('span');
                fieldLabel.className = 'adverse-event-card__detail-label';
                fieldLabel.textContent = fields[fi].label + ':';
                var fieldValue = document.createElement('span');
                fieldValue.className = 'adverse-event-card__detail-value';
                fieldValue.textContent = fields[fi].value;
                fieldRow.appendChild(fieldLabel);
                fieldRow.appendChild(fieldValue);
                detail.appendChild(fieldRow);
            }
            if (ev.descripcion_corta) {
                var commentRow = document.createElement('div');
                commentRow.className = 'adverse-event-card__comment';
                commentRow.textContent = ev.descripcion_corta;
                detail.appendChild(commentRow);
            }
            card.appendChild(detail);
            container.appendChild(card);
        }
    }

    function renderComorbidities(patient) {
        var container = document.getElementById('comorbiditiesContainer');
        if (!container) return;
        F.clearChildren(container);
        var comorbidities = patient.comorbilidades_relevantes || [];
        if (comorbidities.length === 0) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'empty-state';
            var emptyIcon = document.createElement('i');
            emptyIcon.className = 'fas fa-info-circle';
            emptyIcon.setAttribute('aria-hidden', 'true');
            emptyEl.appendChild(emptyIcon);
            emptyEl.appendChild(document.createTextNode('No consta'));
            container.appendChild(emptyEl);
            return;
        }
        var grid = document.createElement('div');
        grid.className = 'comorbidity-grid';
        var imcItem = null;
        var tabaquismoItem = null;
        var diabetesItem = null;
        var metabolicoItem = null;
        var otherItems = [];
        for (var cmi = 0; cmi < comorbidities.length; cmi++) {
            var item = comorbidities[cmi];
            var nombreLower = (item.nombre || '').toLowerCase();
            var notaLower = (item.nota || '').toLowerCase();
            var tipoLower = (item.tipo || '').toLowerCase();
            if ((tipoLower === 'metabolica' && notaLower.indexOf('imc') !== -1) || nombreLower.indexOf('imc') !== -1 || notaLower.indexOf('imc') !== -1) {
                imcItem = item;
            } else if (tipoLower === 'habito toxico' || nombreLower.indexOf('tabaquismo') !== -1 || nombreLower.indexOf('tabaco') !== -1) {
                tabaquismoItem = item;
            } else if (nombreLower.indexOf('diabetes') !== -1) {
                diabetesItem = item;
            } else if (nombreLower.indexOf('metabolico') !== -1 || nombreLower.indexOf('metab\u00F3lico') !== -1) {
                metabolicoItem = item;
            } else {
                otherItems.push(item);
            }
        }
        function createComorbidityTile(name, value, note) {
            var tile = document.createElement('div');
            tile.className = 'comorbidity-tile';
            var cmNameEl = document.createElement('div');
            cmNameEl.className = 'comorbidity-tile__name';
            cmNameEl.textContent = name;
            tile.appendChild(cmNameEl);
            if (value) {
                var cmValueEl = document.createElement('div');
                cmValueEl.className = 'comorbidity-tile__value';
                cmValueEl.textContent = value;
                tile.appendChild(cmValueEl);
            }
            if (note) {
                var cmNoteEl = document.createElement('div');
                cmNoteEl.className = 'comorbidity-tile__note';
                cmNoteEl.textContent = note;
                tile.appendChild(cmNoteEl);
            }
            return tile;
        }
        if (imcItem) grid.appendChild(createComorbidityTile('IMC', imcItem.nombre, imcItem.nota));
        if (tabaquismoItem) grid.appendChild(createComorbidityTile('Tabaquismo', tabaquismoItem.nombre, tabaquismoItem.nota));
        if (diabetesItem) grid.appendChild(createComorbidityTile('Diabetes', diabetesItem.nombre, diabetesItem.nota));
        if (metabolicoItem) grid.appendChild(createComorbidityTile('Sindrome Metabolico', metabolicoItem.nombre, metabolicoItem.nota));
        for (var oj = 0; oj < otherItems.length; oj++) {
            var o = otherItems[oj];
            grid.appendChild(createComorbidityTile(o.tipo || o.nombre, o.nombre, o.nota));
        }
        container.appendChild(grid);
    }

    function renderExtendedBlocks(patient) {
        // Las formas no-array (STRING legacy demo / null / desconocido) nunca se
        // convierten en array de PROMs: renderProms decide por la forma.
        // Se conserva el valor original de patient.proms para el fallback.
        var originalProms = patient.proms;
        // Buscar datos extendidos del paciente en longDataset
        var extData = null;
        if (!patient.__farmaciaRawPatient && longDataset && longDataset.pacientes) {
            for (var ei = 0; ei < longDataset.pacientes.length; ei++) {
                if (longDataset.pacientes[ei].cip === patient.cip) {
                    extData = longDataset.pacientes[ei];
                    break;
                }
            }
        }
        // Fusionar datos extendidos en patient
        if (extData) {
            patient.episodios_asistenciales = extData.episodios_asistenciales || [];
            patient.tratamientos = extData.tratamientos || [];
            patient.cambios_pauta = extData.cambios_pauta || [];
            patient.actividad_clinica = extData.actividad_clinica || [];
            patient.eventos_adversos = extData.eventos_adversos || [];
            patient.comorbilidades_relevantes = extData.comorbilidades_relevantes || [];
            patient.biologicos = extData.biologicos || patient.biologicos || [];
            patient.visitas_fh = extData.visitas_fh || [];
            // Proms estructurados del dataset longitudinal cuando existen;
            // en caso contrario se preserva el valor original (STRING incluida).
            patient.proms = Array.isArray(extData.proms) ? extData.proms : originalProms;
        } else {
            patient.episodios_asistenciales = patient.episodios_asistenciales || [];
            patient.tratamientos = patient.tratamientos || [];
            patient.cambios_pauta = patient.cambios_pauta || [];
            patient.actividad_clinica = patient.actividad_clinica || [];
            patient.eventos_adversos = patient.eventos_adversos || [];
            patient.comorbilidades_relevantes = patient.comorbilidades_relevantes || [];
            patient.biologicos = patient.biologicos || [];
            patient.visitas_fh = patient.visitas_fh || [];
            // No se muta patient.proms: se conserva la forma original (array/string/null).
            // Ficha demo sin dataset longitudinal ni visitas: los índices de la
            // SOLICITUD se muestran marcados como tales. No se inventan visitas
            // ni se clasifica la gravedad; ausente no es 0.
            if (!patient.__farmaciaRawPatient && patient.actividad_clinica.length === 0) {
                var fechaSolicitud = patient.fechaSolicitud || '';
                var fechaTexto = '';
                if (/^\d{4}-\d{2}-\d{2}$/.test(fechaSolicitud)) {
                    var fechaPartes = fechaSolicitud.split('-');
                    fechaTexto = ' (' + fechaPartes[2] + '-' + fechaPartes[1] + '-' + fechaPartes[0] + ')';
                }
                if (patient.ihs4 !== null && patient.ihs4 !== undefined && patient.ihs4 !== '') {
                    patient.actividad_clinica.push({
                        tipo_indice: 'IHS4',
                        valor: String(patient.ihs4),
                        fecha: fechaSolicitud,
                        interpretacion: 'Dato de la solicitud' + fechaTexto,
                        fuente: 'solicitud'
                    });
                }
                if (patient.hurley !== null && patient.hurley !== undefined && String(patient.hurley).trim() !== '') {
                    patient.actividad_clinica.push({
                        tipo_indice: 'Hurley',
                        valor: String(patient.hurley).trim().replace(/^Hurley\s+/i, ''),
                        fecha: fechaSolicitud,
                        interpretacion: 'Dato de la solicitud' + fechaTexto,
                        fuente: 'solicitud'
                    });
                }
            }
        }

        renderClinicalActivity(patient);
        renderProms(patient);
        renderBiologicLines(patient);
        renderTimelines(patient);
        renderAdverseEvents(patient);
        renderComorbidities(patient);
    }

    function renderPatientNotFound(ctx) {
        F.setText('patientIdBadge', ctx.cip);
        F.setText('patientName', ctx.sinPaciente ? 'Ning\u00FAn paciente elegido' : 'Paciente no encontrado');
        F.setText('patientDiagnosis', '\u2014');
        F.setText('patientService', '\u2014');
        F.setText('patientLastVisit', '\u2014');
        F.setText('patientAge', '\u2014');
        F.setText('patientGender', '\u2014');
        var badge = document.getElementById('patientStatusBadge');
        if (badge) {
            badge.className = 'nx-etiqueta nx-etiqueta--aviso status-badge status-badge--pending';
            badge.textContent = ctx.sinPaciente ? 'Sin paciente' : 'CIP no encontrado';
        }
        var summaryGrid = document.getElementById('dashboardSummaryGrid');
        if (summaryGrid) {
            F.clearChildren(summaryGrid);
            var msg = document.createElement('div');
            msg.className = 'empty-state';
            var icon = document.createElement('i');
            icon.className = 'fas fa-exclamation-triangle';
            icon.setAttribute('aria-hidden', 'true');
            msg.appendChild(icon);
            msg.appendChild(document.createTextNode(ctx.sinPaciente ? ' Elige un paciente desde el buscador de la pantalla principal' : ' CIP ' + ctx.cip + ' no encontrado en el sistema'));
            summaryGrid.appendChild(msg);
        }
        var containerIds = ['clinicalActivityContainer','promsDashboardContainer','biologicLinesContainer','timelineEpisodiosContainer','timelineTratamientoContainer','adverseEventsContainer','comorbiditiesContainer'];
        containerIds.forEach(function(id) {
            var el = document.getElementById(id);
            if (el) {
                F.clearChildren(el);
                var emptyEl = document.createElement('div');
                emptyEl.className = 'empty-state';
                var emptyIcon = document.createElement('i');
                emptyIcon.className = 'fas fa-info-circle';
                emptyIcon.setAttribute('aria-hidden', 'true');
                emptyEl.appendChild(emptyIcon);
                emptyEl.appendChild(document.createTextNode(' Paciente no encontrado'));
                el.appendChild(emptyEl);
            }
        });
        var longSection = document.getElementById('longitudinal-section');
        if (longSection) longSection.classList.add('hidden');
    }

    function renderDashboard(patient) {
        F.setText('patientIdBadge', patient.cip);
        F.setText('patientName', patient.nombre || (patient.__farmaciaRawPatient ? 'Paciente actual' : ''));
        F.setText('patientDiagnosis', patient.patologia);
        (function () {
            var tabla = window.FarmaciaCodigosPatologia;
            var cie = tabla && typeof tabla.camposCodigos === 'function' ? tabla.camposCodigos(patient.patologia).cie10 : '';
            var caja = document.getElementById('patientCie10');
            if (!caja) return;
            var hay = !!cie && cie !== 'no consta';
            F.setText('patientCie10Codigo', hay ? cie : '');
            caja.hidden = !hay;
        })();
        F.setText('patientService', patient.servicio);
        F.setText('patientLastVisit', patient.ultimaVisita);
        F.setText('patientAge', patient.edad);
        F.setText('patientGender', patient.sexo);
        document.getElementById('fhAgeMeta').hidden = !hasExplicit(patient.edad);
        document.getElementById('fhGenderMeta').hidden = !hasExplicit(patient.sexo);
        const badge = document.getElementById('patientStatusBadge');
        badge.className = F.statusClass(patient.estado);
        badge.textContent = patient.estadoLabel;
        var bioLines = getPatientBiologicLines(patient);
        var primaryLine = null;
        var otherLines = [];
        if (patient.__farmaciaRawPatient) {
            var explicitActiveLines = bioLines.filter(function (line) { return line.active_at_event === true; });
            if (explicitActiveLines.length === 1) primaryLine = explicitActiveLines[0];
            else otherLines = explicitActiveLines;
        } else {
            bioLines.forEach(function (line) {
                if (line.es_principal || line.tipo_relacion === 'principal' || (!primaryLine && line.estado_linea !== 'historico')) {
                    primaryLine = line;
                } else if (line.estado_linea !== 'historico') {
                    otherLines.push(line);
                }
            });
            if (!primaryLine && bioLines.length) primaryLine = bioLines[0];
        }
        var summaryFields = [];
        if (patient.__farmaciaRawPatient) {
            summaryFields.push({ label: 'Tratamiento solicitado', value: patient.solicitud && patient.solicitud.requested_drug_name });
            summaryFields.push({ label: 'Tratamiento validado', value: patient.validacion && patient.validacion.validated_drug_name });
        }
        if (primaryLine) {
            var primaryName = primaryLine.nombre_linea || primaryLine.farmaco_nombre || primaryLine.principio_activo || primaryLine.nombre_comercial || patient.farmaco || '—';
            summaryFields.push({ label: patient.__farmaciaRawPatient ? 'Tratamiento actual' : 'Tratamiento principal',
                value: patient.__farmaciaRawPatient ? window.FarmaciaResumenPaciente.lineText(primaryLine) : primaryName });
        } else if (patient.__farmaciaRawPatient && !otherLines.length) {
            summaryFields.push({label:'Tratamiento actual', value:'No registrado'});
        } else if (!patient.__farmaciaRawPatient && patient.farmaco) {
            summaryFields.push({ label: 'Tratamiento actual', value: patient.farmaco + ' · ' + (patient.pauta || '') });
        }
        if (otherLines.length) {
            var otherNames = patient.__farmaciaRawPatient ? otherLines.map(window.FarmaciaResumenPaciente.lineText).join(' · ') : otherLines.map(function (l) { return l.nombre_linea || l.farmaco_nombre || l.principio_activo || l.nombre_comercial || '—'; }).join(', ');
            summaryFields.push({ label: patient.__farmaciaRawPatient ? 'Líneas activas sin autoselección' : 'Otras líneas activas', value: otherNames });
        }
        summaryFields.push({ label: 'Estado validación', value: patient.estadoLabel });
        var adherenceText = window.FarmaciaAdherencePresentation.adherenceDisplayText(patient.adherencia);
        summaryFields.push({ label: 'Última adherencia', value: adherenceText === null || adherenceText === 'not_recorded' ? 'No registrado' : adherenceText });
        summaryFields.push({ label: 'Efectos adversos', value: explicitText(patient.efectosAdversos) });
        summaryFields.push({ label: 'Últimos PROMs Farmacia', value: getDashboardSummaryPromsText(patient) });
        F.renderFields(document.getElementById('dashboardSummaryGrid'), summaryFields);
        const grid = document.getElementById('dashboardSummaryGrid');
        grid.appendChild(window.FarmaciaResumenPaciente.createChecksVisualBlock(patient));
        const icons = {'Última adherencia':'clipboard-check','Efectos adversos':'shield-alt','Últimos PROMs Farmacia':'comment-medical'};
        summaryFields.forEach((field,i) => {
            const item = grid.children[i];
            const name = field.label;
            const tx = ['Tratamiento principal','Tratamiento actual','Líneas activas sin autoselección','Otras líneas activas'].includes(name);
            const icon = tx ? 'pills' : icons[name];
            if (!icon) {item.classList.add('fh-request');return;}
            if (patient.__farmaciaRawPatient && name === 'Últimos PROMs Farmacia') {
                const entries = patient.proms_consulta || getStructuredProms(patient);
                if (entries.length > 1) {
                    const value = item.querySelector('.info-field__value');
                    const full = value.textContent;
                    const detail = document.createElement('details');
                    const toggle = document.createElement('summary');
                    toggle.textContent = 'Ver registros ('+entries.length+')';
                    const history = document.createElement('small');
                    history.textContent = full;
                    detail.append(toggle,history);
                    const lastDate = entries.map(e=>e.fecha_acto).filter(Boolean).sort().at(-1);
                    const recent = entries.filter(e=>e.fecha_acto === lastDate);
                    value.textContent = recent.length ? recent.map(e=>e.tipo_prom+': '+(e.texto || explicitText(e.valor))).join(' · ') :
                        'Sin fecha de visita';
                    if (lastDate) {
                        const date = document.createElement('small');
                        date.textContent = 'Visita · '+lastDate;
                        item.append(date);
                    }
                    item.append(detail);
                }
            }
            item.classList.add('fh-metric');
            const pictogram = document.createElement('i');
            pictogram.className = 'fas fa-'+icon;
            pictogram.setAttribute('aria-hidden','true');
            item.querySelector('.info-field__label').prepend(pictogram);
        });
        const requests = Array.from(grid.querySelectorAll('.fh-request'));
        const group = document.createElement('div');
        group.className = 'fh-request-group';
        const title = document.createElement('h3');
        title.textContent = 'Solicitud y validación';
        group.append(title);
        function field(label, value) {
            group.append(F.createField(label, value || 'No registrado'));
        }
        field('Última solicitud FH',patient.ultimaSolicitud);
        if (patient.__farmaciaRawPatient) {
            group.append(requests[0],requests[1]);
            const result = document.createElement('small');
            result.textContent = patient.validacion?.validation_result || 'Resultado no registrado';
            requests[1].append(result);
            requests[2].remove(); // El estado del circuito ya figura en la cabecera.
        } else {
            field('Tratamiento solicitado',patient.solicitud?.requested_drug_name);
            field('Tratamiento validado',patient.validacion?.validated_drug_name);
            requests[0].remove();
        }
        grid.lastElementChild.before(group);
        const prebio = grid.querySelector('details');
        if (prebio && patient.analiticaEstruct && Object.values(patient.analiticaEstruct).some(v =>
            hasExplicit(v) && v !== 'not_recorded')) prebio.open = true;
        document.querySelector('.fh-panel-actions').hidden = false;

        const actionBtns = document.querySelectorAll('.fh-panel-actions a');
        const context = {cip:patient.cip, servicio:patient.servicioSlug, patologia:patient.patologia};
        const validation = actionBtns[1];
        F.setPatientLink(validation, 'farmacia_validacion.html', {...context,entrada:'validacion'});
        const pending = ['pending','denied','not_recorded'].includes(patient.estado);
        actionBtns[0].hidden = pending;
        if (pending) validation.classList.replace('nx-boton--secundario','nx-boton--principal');
        else {
            const first = patient.estado === 'validated';
            const route = first ? 'primera_visita' : 'seguimiento';
            if (first) actionBtns[0].textContent = 'Primera visita';
            F.setPatientLink(actionBtns[0], 'farmacia_'+route+'.html', {...context,entrada:route});
        }
        if (patient.__farmaciaRawPatient) {
            // Nunca cruzar el Excel de la sesión con el conjunto de demostración por coincidencia de CIP.
            longDataset = {pacientes:[]};
            try {
                const envelope = window.FarmaciaPatientFlowRuntime?.getCurrentEnvelope?.();
                if (envelope && envelope.identifier?.identifier_value === patient.cip &&
                    (!patient.patient_id || envelope.patient_id === patient.patient_id)) {
                    const series = window.FarmaciaLongitudinalRawAdapter.buildFromEnvelope(envelope);
                    if (series.cip === patient.cip) {
                        series.proms = series.proms.map(row => row.tipo_prom === 'DLQI' && row.content?.instrumentVersion
                            ? {...row,tipo_prom:row.tipo_prom+' · '+row.content.instrumentVersion} : row);
                        longDataset.pacientes.push(series);
                    }
                }
            } catch {
                document.querySelector('#longitudinal-no-data p').textContent = 'No se ha podido leer el historial de esta sesión.';
            }
            longSectionReady = true;
        } else initLongitudinalSection();

        renderLongitudinalForCip(patient.cip);

        renderExtendedBlocks(patient);
    }



    var longDataset = null;
    var longCurrentCip = null;
    var longSectionReady = false;
    /* F4.3: contexto de paciente resuelto por la operación de lectura async
       publicada (FarmaciaCommon.readPatientContext) durante la carga; los
       render reutilizan esta proyección en lugar de re-consultar la población. */
    var currentCtxPatient = null;

    var LONG_PROM_MAP = { dlqi: 'DLQI', eva_dolor: 'EVA dolor', eva_prurito: 'EVA prurito', haq: 'HAQ' };
    var LONG_CLINICAL_MAP = { ihs4: 'IHS4', hurley: 'Hurley', das28: 'DAS28', haq: 'HAQ' };

    function buildLongReverseMap(map) {
        var reversed = {};
        var keys = Object.keys(map);
        for (var i = 0; i < keys.length; i++) { reversed[map[keys[i]]] = keys[i]; }
        return reversed;
    }

    var LONG_PROM_REVERSE = buildLongReverseMap(LONG_PROM_MAP);
    var LONG_CLINICAL_REVERSE = buildLongReverseMap(LONG_CLINICAL_MAP);

    function getLongPatient(cip) {
        if (!longDataset || !longDataset.pacientes) return null;
        for (var i = 0; i < longDataset.pacientes.length; i++) {
            if (longDataset.pacientes[i].cip === cip) return longDataset.pacientes[i];
        }
        return null;
    }

    function initLongitudinalSection() {
        var section = document.getElementById('longitudinal-section');
        if (!section) return;
        var statusEl = document.getElementById('dbStatusIndicator');
        if (statusEl) {
            var timeEl = statusEl.querySelector('.db-status-indicator__time');
            if (timeEl) timeEl.textContent = 'Cargando datos longitudinales...';
        }
        F.loadLongitudinalDemoDataset()
            .then(function (data) {
                var normalize = window.FarmaciaLongitudinal.normalizePatient;
                data.pacientes = (data.pacientes || []).map(function (patient) { return normalize(patient); });
                longDataset = data;
                longSectionReady = true;
                if (statusEl) {
                    var timeEl = statusEl.querySelector('.db-status-indicator__time');
                    if (timeEl) timeEl.textContent = 'Longitudinal cargado';
                }
                if (longCurrentCip) {
                    renderLongitudinalForCip(longCurrentCip);
                }
                // Re-render secciones extendidas ahora que longDataset está disponible
                F.readPatientContext({ demoFallbackCip: longCurrentCip || '' }).then(function (ctx) {
                    if (ctx.patientNotFound) return;
                    if (ctx.patient) {
                        currentCtxPatient = ctx.patient;
                        renderExtendedBlocks(ctx.patient);
                    }
                });
            })
            .catch(function () {
                longSectionReady = false;
                if (statusEl) {
                    var timeEl = statusEl.querySelector('.db-status-indicator__time');
                    if (timeEl) timeEl.textContent = 'CSV sintetico';
                }
            });
    }

    function renderLongitudinalForCip(cip) {
        longCurrentCip = cip;
        if (!longSectionReady || !longDataset) return;
        var section = document.getElementById('longitudinal-section');
        if (!section) return;
        var patient = getLongPatient(cip);
        var noDataEl = document.getElementById('longitudinal-no-data');
        var chartContainer = document.getElementById('longitudinal-chart-container');
        var legendEl = document.getElementById('longitudinal-legend');
        var demoNoteEl = document.getElementById('longitudinal-demo-note');
        var toggleBtn = document.getElementById('toggle-legend');
        var standaloneLink = document.getElementById('longitudinalStandaloneLink');

        if (!patient) {
            if (currentCtxPatient && currentCtxPatient.cip === cip) {
                if (standaloneLink) standaloneLink.hidden = !currentCtxPatient.__farmaciaRawPatient;
                section.querySelector('.longitudinal-controls').hidden = true;
                section.classList.remove('hidden');
                if (standaloneLink) F.setPatientLink(standaloneLink, 'farmacia_dashboard_longitudinal.html', { cip: cip });
                if (chartContainer) F.clearChildren(chartContainer);
                if (noDataEl) noDataEl.classList.remove('hidden');
                if (legendEl) legendEl.classList.add('hidden');
                if (demoNoteEl) demoNoteEl.classList.add('hidden');
                return;
            }
            section.classList.add('hidden');
            return;
        }
        section.classList.remove('hidden');
        if (standaloneLink) standaloneLink.hidden = false;
        if (standaloneLink) {
            F.setPatientLink(standaloneLink, 'farmacia_dashboard_longitudinal.html', { cip: cip });
        }
        section.querySelector('.longitudinal-controls').hidden = false;
        if (noDataEl) noDataEl.classList.add('hidden');
        if (demoNoteEl) demoNoteEl.classList.toggle('hidden', !!patient.__farmaciaRawPatient);
        if (legendEl) legendEl.classList.add('hidden');
        if (toggleBtn) toggleBtn.textContent = 'Ver leyenda';

        populateLongSelectors(patient);
        F.clearChildren(chartContainer);
        renderLongDataSeries(patient, chartContainer);
        if (patient.__farmaciaRawPatient) legendEl.textContent = 'Valores explícitos del Excel sin interpretación clínica automática. Las mediciones incompletas o sin fecha se conservan en la tabla. No se conectan registros sin versión comparable.';
        else renderLongLegend(legendEl);
    }

    function populateLongSelectors(patient) {
        var clinicalSel = document.getElementById('clinical-var-select');
        var promSel = document.getElementById('prom-select');
        if (!patient) return;

        if (clinicalSel) {
            var prevClinical = clinicalSel.value;
            F.clearChildren(clinicalSel);
            var placeholderC = document.createElement('option');
            placeholderC.value = '';
            placeholderC.textContent = 'Variable clínica';
            clinicalSel.appendChild(placeholderC);
            var clinicalTypes = {};
            var actItems = patient.actividad_clinica || [];
            for (var i = 0; i < actItems.length; i++) {
                if (actItems[i].tipo_indice) clinicalTypes[actItems[i].tipo_indice] = true;
            }
            var uniqueClinical = Object.keys(clinicalTypes).sort();
            for (var j = 0; j < uniqueClinical.length; j++) {
                var displayName = uniqueClinical[j];
                var opt = document.createElement('option');
                opt.value = LONG_CLINICAL_REVERSE[displayName] || displayName.toLowerCase().replace(/ /g, '_');
                opt.textContent = displayName;
                clinicalSel.appendChild(opt);
            }
            var foundC = false;
            if (prevClinical && prevClinical !== '') {
                for (var k = 0; k < clinicalSel.options.length; k++) {
                    if (clinicalSel.options[k].value === prevClinical) { foundC = true; break; }
                }
            }
            clinicalSel.value = foundC ? prevClinical : (uniqueClinical.length > 0 ? clinicalSel.options[1] ? clinicalSel.options[1].value : '' : '');
        }

        if (promSel) {
            var prevProm = promSel.value;
            F.clearChildren(promSel);
            var placeholderP = document.createElement('option');
            placeholderP.value = '';
            placeholderP.textContent = 'PROM';
            promSel.appendChild(placeholderP);
            var promTypes = {};
            var promItems = getStructuredProms(patient);
            for (var m = 0; m < promItems.length; m++) {
                if (promItems[m].tipo_prom) promTypes[promItems[m].tipo_prom] = true;
            }
            var uniqueProms = Object.keys(promTypes).sort();
            for (var n = 0; n < uniqueProms.length; n++) {
                var pDisplay = uniqueProms[n];
                var optP = document.createElement('option');
                optP.value = LONG_PROM_REVERSE[pDisplay] || pDisplay.toLowerCase().replace(/ /g, '_');
                optP.textContent = pDisplay;
                promSel.appendChild(optP);
            }
            var foundP = false;
            if (prevProm && prevProm !== '') {
                for (var p = 0; p < promSel.options.length; p++) {
                    if (promSel.options[p].value === prevProm) { foundP = true; break; }
                }
            }
            promSel.value = foundP ? prevProm : (uniqueProms.length > 0 ? promSel.options[1] ? promSel.options[1].value : '' : '');
        }
    }

    function renderLongDataSeries(patient, container) {
        const previous = container.querySelector('.fh-plots');
        const expanded = previous?.querySelector('details')?.open;
        previous?.remove();
        const plots = document.createElement('div');
        plots.className = 'fh-plots';
        container.prepend(plots);
        function add(parent, tag, text, cls) {
            const node = document.createElement(tag);
            if (text != null) node.textContent = text;
            if (cls) node.className = cls;
            parent.appendChild(node);
            return node;
        }
        function shape(parent, tag, attrs, text) {
            const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
            Object.entries(attrs).forEach(([key,value]) => node.setAttribute(key,value));
            if (text != null) node.textContent = text;
            parent.appendChild(node);
            return node;
        }
        function time(date) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
            const t = Date.parse(date);
            return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === date ? t : NaN;
        }
        function dateLabel(date) {
            return Number.isFinite(time(date)) ? date.split('-').reverse().join('/') : date || 'Sin fecha';
        }
        function series(id, title, readRows) {
            const select = document.getElementById(id);
            select.disabled = select.options.length < 2;
            const name = select.value && select.selectedOptions[0].textContent;
            const rows = readRows(name).map(row => {
                const raw = String(row.valor ?? '').trim();
                const value = !row.parcial && /^[-+]?\d+(?:[.,]\d+)?$/.test(raw) ? Number(raw.replace(',','.')) : NaN;
                const version = row.content?.instrumentVersion;
                const comparable = !patient.__farmaciaRawPatient || (version && !/no comparar/i.test(row.contexto || ''));
                return {row, raw, value, t:time(row.fecha), key:comparable ?
                    JSON.stringify([version,row.content?.unit,row.unidad,row.content?.scale]) : null};
            });
            return {title,name,rows,available:!select.disabled};
        }
        const groups = [
            series('clinical-var-select','Actividad clínica',key =>
                key ? (patient.actividad_clinica || []).filter(row => row.tipo_indice === key) : []),
            series('prom-select','PROMs',promKey =>
                promKey ? getStructuredProms(patient).filter(row => row.tipo_prom === promKey) : [])
        ];
        const dates = [...new Set(groups.flatMap(g => g.rows.map(r => r.t)).filter(Number.isFinite))].sort((a,b)=>a-b);
        const start = dates[0], end = dates.at(-1);
        const x = t => start === end ? 200 : 36 + 328*(t-start)/(end-start);
        groups.forEach(({title,name,rows,available}) => {
            const box = add(plots,'div',null,'fh-plot');
            const head = add(box,'div',null,'fh-plot-title');
            const shared = name && groups[0].name === groups[1].name;
            add(head,'strong',shared ? name+' · '+title : name || title,'longitudinal-axis-legend__item');
            const dated = rows.filter(r => Number.isFinite(r.t)).sort((a,b)=>a.t-b.t);
            const values = dated.filter(r => Number.isFinite(r.value));
            if (!values.length) {
                add(box,'p',rows.length ? 'Sin valores completos con fecha. Consulta el detalle por fecha.' :
                    name || !available
                    ? 'Sin mediciones registradas.' : 'Selecciona un indicador.');
                return;
            }
            const last = dated.at(-1);
            if (Number.isFinite(last.value) && dated.at(-2)?.t !== last.t) add(head,'small','Último valor · '+last.raw);
            const max = Math.max(1,...values.map(r=>r.value));
            const min = Math.min(0,...values.map(r=>r.value));
            const y = v => 120-90*(v-min)/(max-min);
            const svg = shape(box,'svg',{viewBox:'0 0 400 150',role:'img','aria-label':name+' · '+values.length+' mediciones. Detalle por fecha debajo.'});
            for(let i=0;i<4;i++) shape(svg,'line',{x1:14,x2:386,y1:30+i*30,y2:30+i*30,stroke:'#dce3eb'});
            let prev, labelX = -Infinity;
            const repeated = new Set(dated.filter((r,i)=>i && dated[i-1].t===r.t).map(r=>r.t));
            dated.forEach(r => {
                if (!Number.isFinite(r.value)) { prev=null; return; }
                const cx=x(r.t), cy=y(r.value);
                if (prev && prev.key && prev.key===r.key && !repeated.has(prev.t) && !repeated.has(r.t) && dated.length===rows.length) {
                    shape(svg,'line',{x1:x(prev.t),y1:y(prev.value),x2:cx,y2:cy,stroke:'currentColor','stroke-width':2});
                }
                const dot=shape(svg,'circle',{cx,cy,r:4,fill:'currentColor'});
                shape(dot,'title',{},dateLabel(r.row.fecha)+' · '+r.raw);
                if (cx-labelX>40 && !repeated.has(r.t) && r.raw.length<=7) {
                    shape(svg,'text',{x:cx,y:cy-10,fill:'currentColor','text-anchor':'middle','font-weight':700},r.raw);
                    labelX=cx;
                }
                prev=r;
            });
            let tick=-Infinity;
            dates.forEach(t=>{
                const pos=x(t);
                if (pos-tick<80 || (t!==end && x(end)-pos<80)) return;
                shape(svg,'text',{x:pos,y:142,'text-anchor':'middle',fill:'#505f73'},dateLabel(new Date(t).toISOString().slice(0,10)));
                tick=pos;
            });
        });
        {
            const labels = {pharmacy_followup:'Seguimiento',pharmacy_first_visit:'Primera visita',
                pharmacy_validation:'Validación',cambio_farmaco:'Cambio de fármaco',first_visit:'Primera visita',follow_up:'Seguimiento',followup:'Seguimiento',validation:'Validación'};
            const events = [
                ...(patient.visitas_fh || []).map(v=>[v.fecha,labels[v.act_type] || v.act_type || 'Visita']),
                ...(patient.movimientos_terapeuticos || patient.cambios_pauta || []).map(v=>[v.fecha,[labels[v.tipo] || v.tipo,v.motivo].filter(Boolean).join(' · ') || 'Movimiento']),
                ...(patient.__farmaciaRawPatient ? [] : patient.tratamientos || []).flatMap(t => {
                    const text = [t.nombre_comercial || t.principio_activo,t.presentacion_dosis,t.pauta,t.via].filter(Boolean).join(' · ');
                    return [[t.fecha_inicio,'Inicio · '+text],[t.fecha_fin,'Fin · '+text]];
                }),
                ...(patient.eventos_adversos || []).map(v=>[v.fecha,v.tipo || 'Efecto adverso'])
            ].filter(([date])=>Number.isFinite(time(date))).sort((a,b)=>time(a[0])-time(b[0]));
            if (events.length) {
                const band=add(plots,'div',null,'fh-events');
                add(band,'h3','Tratamiento y eventos registrados');
                const list=add(band,'ol');
                events.forEach(([date,label])=>{
                    const item=add(list,'li');
                    add(item,'strong',dateLabel(date));
                    add(item,'span',label);
                });
            }
        }
        if (!groups.some(g=>g.rows.length)) return;
        const detail=add(plots,'details');
        detail.open=!!expanded;
        add(detail,'summary','Actividad clínica y PROMs por fecha');
        const table=add(detail,'table');
        const header=add(add(table,'thead'),'tr');
        ['Fecha','Indicador','Valor','Contexto'].forEach(s=>add(header,'th',s));
        const body=add(table,'tbody');
        groups.flatMap(g=>g.rows.map(r=>({...r,name:g.name}))).sort((a,b)=>(Number.isFinite(b.t)?b.t:0)-(Number.isFinite(a.t)?a.t:0)).forEach(({row,name,raw})=>{
            const tr=add(body,'tr');
            [dateLabel(row.fecha),name,raw || row.texto || 'Sin dato',
                [row.parcial?'Parcial':'',row.contexto,row.fecha_acto && !row.contexto?'Acto · '+dateLabel(row.fecha_acto):''].filter(Boolean).join(' · ') || '—'].forEach(s=>add(tr,'td',s));
        });
    }

    function renderLongLegend(container) {
        if (!container) return;
        while (container.firstChild) container.removeChild(container.firstChild);

        var panel = document.createElement('div');
        panel.className = 'longitudinal-legend-panel';

        var titleEl = document.createElement('h3');
        titleEl.className = 'longitudinal-legend-title';
        var titleIcon = document.createElement('i');
        titleIcon.className = 'fas fa-layer-group longitudinal-legend-title__icon';
        titleIcon.setAttribute('aria-hidden', 'true');
        titleEl.appendChild(titleIcon);
        titleEl.appendChild(document.createTextNode(' Umbrales demo por escala'));
        panel.appendChild(titleEl);

        var body = document.createElement('div');
        body.className = 'longitudinal-legend-body';

        var thresholds = [
            globalThis.NexusCuestionarios.dlqi.leyendaDemo,
            'EVA dolor: 0-3 bajo \u00b7 4-6 moderado \u00b7 7-10 alto',
            'EVA prurito: 0-3 bajo \u00b7 4-6 moderado \u00b7 7-10 alto',
            'IHS4: 0-3 leve \u00b7 4-10 moderado \u00b7 \u226511 severo',
            'Hurley: estadio I / II / III (categorico)',
            'DAS28: ' + window.HubTools.dashboard.activityCutoffs.das28.bands.legend,
            'HAQ: función física (0–3), sin clasificación de actividad'
        ];

        for (var i = 0; i < thresholds.length; i++) {
            var item = document.createElement('div');
            item.className = 'longitudinal-legend-threshold longitudinal-legend-row';
            var str = thresholds[i];
            var colonIdx = str.indexOf(':');
            if (colonIdx > -1) {
                var scaleSpan = document.createElement('span');
                scaleSpan.className = 'longitudinal-legend-scale';
                scaleSpan.textContent = str.substring(0, colonIdx + 1);
                item.appendChild(scaleSpan);
                var rangesSpan = document.createElement('span');
                rangesSpan.className = 'longitudinal-legend-ranges';
                rangesSpan.textContent = str.substring(colonIdx + 1);
                item.appendChild(rangesSpan);
            } else {
                item.textContent = str;
            }
            body.appendChild(item);
        }

        panel.appendChild(body);

        var note = document.createElement('p');
        note.className = 'longitudinal-legend-note';
        note.textContent = 'Demo exploratorio v0.3 — datos sinteticos — sin validez clinica.';
        panel.appendChild(note);

        container.appendChild(panel);
    }

    function onLongClinicalChange() {
        var clinicalSel = document.getElementById('clinical-var-select');
        if (!clinicalSel || !longCurrentCip || !longSectionReady) return;
        var patient = getLongPatient(longCurrentCip);
        if (!patient) return;
        var container = document.getElementById('longitudinal-chart-container');
        if (container) renderLongDataSeries(patient, container);
    }

    function onLongPromChange() {
        var promSel = document.getElementById('prom-select');
        if (!promSel || !longCurrentCip || !longSectionReady) return;
        var patient = getLongPatient(longCurrentCip);
        if (!patient) return;
        var container = document.getElementById('longitudinal-chart-container');
        if (container) renderLongDataSeries(patient, container);
    }

    function onToggleLegend() {
        var legendEl = document.getElementById('longitudinal-legend');
        var toggleBtn = document.getElementById('toggle-legend');
        if (!legendEl) return;
        if (legendEl.classList.contains('hidden')) {
            legendEl.classList.remove('hidden');
            if (toggleBtn) toggleBtn.textContent = 'Ocultar leyenda';
        } else {
            legendEl.classList.add('hidden');
            if (toggleBtn) toggleBtn.textContent = 'Ver leyenda';
        }
    }

    function bindLongitudinalEvents() {
        const expand = document.getElementById('fhAmpliar');
        const section = document.getElementById('longitudinal-section');
        const place = document.createComment('Evolución longitudinal');
        const dialog = document.createElement('dialog');
        dialog.className = 'fh-full';
        dialog.setAttribute('aria-label','Evolución longitudinal');
        document.body.appendChild(dialog);
        expand.onclick = () => {
            if (dialog.open) { dialog.close(); return; }
            section.before(place);
            dialog.appendChild(section);
            expand.textContent = 'Volver al panel';
            dialog.showModal();
            expand.focus();
        };
        dialog.onclose = () => {
            place.replaceWith(section);
            expand.textContent = 'Vista completa';
            expand.focus({preventScroll:true});
        };
        var clinicalSel = document.getElementById('clinical-var-select');
        var promSel = document.getElementById('prom-select');
        var toggleBtn = document.getElementById('toggle-legend');
        if (clinicalSel) clinicalSel.addEventListener('change', onLongClinicalChange);
        if (promSel) promSel.addEventListener('change', onLongPromChange);
        if (toggleBtn) toggleBtn.addEventListener('click', onToggleLegend);
    }

    document.addEventListener('DOMContentLoaded', () => {
        F = window.FarmaciaDemo || F;
        bindLongitudinalEvents();
        // F4.3: la lectura del paciente pasa por la operación de aplicación
        // async publicada (facade/contrato V2 → sesión → coexistencia legacy
        // dentro del seam). Mismos estados visibles; sin lookup directo.
        F.readPatientContext({ demoFallbackCip: '' }).then((ctx) => {
            if (ctx.patientNotFound) {
                renderPatientNotFound(ctx);
                return;
            }
            const patient = ctx.patient;
            if (!patient) {
                renderPatientNotFound({ cip: '', sinPaciente: true });
                return;
            }
            currentCtxPatient = patient;
            renderDashboard(patient);
        }).catch((error) => {
            if (window.console && typeof window.console.error === 'function') {
                window.console.error('[Farmacia Dashboard] readPatientContext failed:', error);
            }
            renderPatientNotFound({ cip: '' });
        });
    });
})();
