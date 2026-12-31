'use strict';
// Mismos campos y reglas de presentación en Inicio y en el panel.
(function () {
    function hasExplicit(value) {
        return value !== undefined && value !== null && value !== '';
    }
    function prebiologicText(value) {
        if (!hasExplicit(value) || value === 'not_recorded') return 'No registrado';
        if (value === true || value === 'yes') return 'Sí';
        if (value === false || value === 'no') return 'No';
        if (value === 'pending') return 'Pendiente';
        return typeof value === 'object' ? JSON.stringify(value) : String(value);
    }
    function evalCheckStatus(patient, type) {
        var est = patient.analiticaEstruct;
        var txt = (patient.analitica || '').toLowerCase();
        var raw = patient.__farmaciaRawPatient === true;

        function rawStatus(value, okValues, pendingValues) {
            if (!hasExplicit(value) || value === 'not_recorded') return 'missing';
            if (value === true || okValues.indexOf(String(value).toLowerCase()) !== -1) return 'ok';
            if (value === false || pendingValues.indexOf(String(value).toLowerCase()) !== -1) return 'pending';
            return 'review';
        }

        if (type === 'analitica') {
            if (est) {
                var recentStatus = rawStatus(est.reciente, ['yes', 'si', 'sí'], ['no']);
                var hemogramStatus = rawStatus(est.hemograma, [], []);
                var biochemistryStatus = rawStatus(est.bioquimica, [], []);
                if (recentStatus === 'missing' && hemogramStatus === 'missing' && biochemistryStatus === 'missing') return raw ? 'missing' : 'demo';
                if (recentStatus === 'ok' && hemogramStatus === 'ok' && biochemistryStatus === 'ok') return 'ok';
                if (recentStatus === 'pending' || hemogramStatus === 'pending' || biochemistryStatus === 'pending') return 'pending';
                return 'review';
            }
            if (/(?:analítica|analitica).*(?:completa|apto|ok)|prebiológico.*apto/i.test(txt)) return 'ok';
            if (/(?:analítica|analitica).*pendiente/i.test(txt)) return 'pending';
            return raw ? 'missing' : 'demo';
        }

        if (type === 'mantoux') {
            if (est && hasExplicit(est.mantoux)) {
                var m = String(est.mantoux).toLowerCase();
                if (m === 'not_recorded') return 'missing';
                if (/negative|negativo|ok|apto|positive_treated/.test(m)) return 'ok';
                if (/pending|pendiente/.test(m)) return 'pending';
                if (/positive|positivo|revisar/.test(m)) return 'review';
            }
            if (/(?:mantoux|igra|tubercul).*(?:negativo|ok|apto)/i.test(txt)) return 'ok';
            if (/(?:mantoux|igra|tubercul).*pendiente/i.test(txt)) return 'pending';
            return raw ? 'missing' : 'demo';
        }

        if (type === 'serologias') {
            if (est) {
                var sValues = [est.serologias, est.serologiasVhb, est.serologiasVhc, est.serologiasVih].filter(function(v) { return v !== undefined && v !== null && v !== ''; });
                if (sValues.length === 0 || sValues.every(function (value) { return value === 'not_recorded'; })) return raw ? 'missing' : 'demo';
                var anyPending = false;
                var anyReview = false;
                sValues.forEach(function(s) {
                    var sl = s.toLowerCase();
                    if (/pending|pendiente/.test(sl)) anyPending = true;
                    if (/positive|positivo|revisar/.test(sl)) anyReview = true;
                });
                if (anyReview) return 'review';
                if (anyPending) return 'pending';
                return 'ok';
            }
            if (/(?:serolog|vih|vhb|vhc).*(?:negativo|ok|apto)/i.test(txt)) return 'ok';
            if (/(?:serolog|vih|vhb|vhc).*pendiente/i.test(txt)) return 'pending';
            return raw ? 'missing' : 'demo';
        }

        if (type === 'vacunacion') {
            if (est && est.vacunacion !== undefined && est.vacunacion !== null && est.vacunacion !== '') {
                var v = String(est.vacunacion).toLowerCase();
                if (v === 'not_recorded') return 'missing';
                if (v === 'yes' || v === 'si' || /completa|al día|apto/.test(v)) return 'ok';
                if (v === 'no' || /pending|pendiente/.test(v)) return 'pending';
                if (/revisar/.test(v)) return 'review';
            }
            if (/vacuna.*(?:completa|al día|apto)/i.test(txt)) return 'ok';
            if (/vacuna.*pendiente/i.test(txt)) return 'pending';
            return raw ? 'missing' : 'demo';
        }

        return raw ? 'missing' : 'demo';
    }

    function createChecksVisualBlock(patient) {
        var wrapper = document.createElement('div');
        wrapper.className = 'info-field fh-dashboard-checks-wrapper';

        var label = document.createElement('span');
        label.className = 'info-field__label';
        label.textContent = 'Analítica / vacunación';
        wrapper.appendChild(label);

        var row = document.createElement('div');
        row.className = 'fh-dashboard-checks';

        var checks = [
            { type: 'analitica', label: 'Analítica' },
            { type: 'mantoux', label: 'Mantoux/IGRA' },
            { type: 'serologias', label: 'Serologías' },
            { type: 'vacunacion', label: 'Vacunación' }
        ];

        var statusLabels = { ok: 'OK', pending: 'Pendiente', review: 'Revisar', missing: 'No registrado', demo: 'Demo' };
        var iconsByStatus = {
            ok: 'fa-check-circle',
            pending: 'fa-clock',
            review: 'fa-exclamation-circle',
            missing: 'fa-question-circle',
            demo: 'fa-question-circle'
        };

        checks.forEach(function(check) {
            var status = evalCheckStatus(patient, check.type);
            var card = document.createElement('div');
            card.className = 'fh-dashboard-check fh-dashboard-check--' + status;

            var icon = document.createElement('i');
            icon.className = 'fas ' + iconsByStatus[status];
            icon.setAttribute('aria-hidden', 'true');

            var nameEl = document.createElement('span');
            nameEl.className = 'fh-dashboard-check__name';
            nameEl.textContent = check.label;

            var statusEl = document.createElement('span');
            statusEl.className = 'fh-dashboard-check__status';
            statusEl.textContent = statusLabels[status];

            card.append(icon, nameEl, statusEl);
            row.appendChild(card);
        });

        wrapper.appendChild(row);
        if (patient.__farmaciaRawPatient && patient.analiticaEstruct) {
            var meta = document.createElement('div');
            meta.className = 'fh-dashboard-checks__meta';
            var details = [];
            if (hasExplicit(patient.analiticaEstruct.fecha)) details.push('Fecha: ' + patient.analiticaEstruct.fecha);
            if (hasExplicit(patient.analiticaEstruct.observaciones)) details.push('Observaciones: ' + patient.analiticaEstruct.observaciones);
            details.push('Infecciones recurrentes: ' + prebiologicText(patient.analiticaEstruct.infeccionesRecurrentes));
            details.push('Riesgo cardiovascular: ' + prebiologicText(patient.analiticaEstruct.riesgoCardiovascular));
            details.push('Alteraciones neurológicas: ' + prebiologicText(patient.analiticaEstruct.alteracionesNeurologicas));
            details.push('Neoplasia: ' + prebiologicText(patient.analiticaEstruct.riesgoNeoplasia));
            details.push('Medicina Preventiva: ' + prebiologicText(patient.analiticaEstruct.medicinaPreventiva));
            details.push('Estado prebiológico: ' + prebiologicText(patient.analiticaEstruct.estadoGlobalPrebiologico));
            details.push('Bloqueos: ' + prebiologicText(patient.analiticaEstruct.bloqueosPrebiologicos));
            meta.textContent = details.length ? details.join(' · ') : 'No registrado';
            const more = document.createElement('details');
            const title = document.createElement('summary');
            title.textContent = 'Detalle prebiológico';
            more.append(title, meta);
            wrapper.appendChild(more);
        }
        return wrapper;
    }


    function lineText(line) {
        return [line.nombre_linea || line.farmaco_nombre || line.nombre_comercial || 'Sin nombre registrado',
            line.dosis_texto || line.dosis, line.via, line.pauta]
            .filter(value => value != null && value !== '' && value !== 'not_recorded').join(' · ');
    }
    window.FarmaciaResumenPaciente = Object.freeze({createChecksVisualBlock, lineText});
})();
