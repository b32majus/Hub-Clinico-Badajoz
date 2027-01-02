'use strict';

(function () {
    var Cohort = window.FarmaciaStatisticsCohort;
    var allPatients = [];
    var filteredPatients = [];
    var currentFilters = {};
    var currentPage = 1;
    var ITEMS_PER_PAGE = 50;
    var sourceMode = 'loading';
    var sourceMetadata = {};
    var longitudinalSource = null;
    var longitudinalModel = null;

    function present(value) {
        return value !== null && value !== undefined && (typeof value !== 'string' || value.trim() !== '');
    }

    function text(value, fallback) {
        return present(value) ? String(value) : (fallback || 'No registrado');
    }

    function clone(value) {
        return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    }

    function compareText(left, right) {
        var a = String(left === null || left === undefined ? '' : left);
        var b = String(right === null || right === undefined ? '' : right);
        return a < b ? -1 : (a > b ? 1 : 0);
    }

    function unique(values) {
        var seen = {};
        return (values || []).filter(function (value) {
            if (!present(value)) return false;
            var key = String(value);
            if (seen[key]) return false;
            seen[key] = true;
            return true;
        }).map(String).sort(compareText);
    }

    function contextValues(values) {
        return unique((values || []).map(function (value) {
            return present(value && value.label) ? value.label : (present(value && value.code) ? value.code : '');
        }));
    }

    function serviceValues(services) {
        // Los dos códigos de la muestra están presentes con y sin etiqueta.
        var known = new Map([['DERMA_DEMO','Dermatología'], ['DIGESTIVO_DEMO','Digestivo']]);
        return unique((services || []).map(function (item) {
            var name = known.get(item.code);
            if (name && (!item.label || item.label === name || item.label === name + ' (demo)')) return name;
            return item.label || item.code;
        }));
    }

    function normalizeProfile(patient) {
        var lines = patient.lines || [];
        var activeLines = lines.filter(function (line) { return line.active_at_event === true; });
        var adherence = patient.adherence_summary || { result: 'not_recorded' };
        var latestProms = patient.latest_proms || [];
        return {
            identifier: patient.primary_identifier_value || '',
            services: serviceValues(patient.services),
            pathologies: contextValues(patient.pathologies),
            drugNames: unique(lines.map(function (line) { return line.drug_name; })),
            activeIngredients: unique(lines.map(function (line) { return line.active_ingredient; })),
            activeLineIngredients: unique(activeLines.map(function (line) { return line.active_ingredient; })),
            activeLines: activeLines,
            careStatus: patient.care_status || 'not_recorded',
            validationResult: patient.latest_validation && patient.latest_validation.validation_result || 'not_recorded',
            adherenceResult: present(adherence.result) ? String(adherence.result) : 'not_recorded',
            adverseStatus: Cohort.eaCategory(patient),
            declaration: Cohort.eaDeclaration(patient),
            declaredHistory: (patient.ea_declarations || []).filter(entry => entry.status === 'present'),
            promInstruments: unique(latestProms.map(function (prom) { return prom.instrument; })),
            movementTypes: unique((patient.therapeutic_movements || []).map(function (movement) { return movement.type; }))
        };
    }

    function wrapCohort(cohort) {
        return (cohort || []).map(function (patient) {
            return { record: patient, profile: normalizeProfile(patient) };
        });
    }

    function clearChildren(parent) {
        while (parent && parent.firstChild) parent.removeChild(parent.firstChild);
    }

    function el(tag, className, value) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (value !== undefined && value !== null) node.textContent = value;
        return node;
    }

    function icon(name) {
        var node = el('i', 'fas ' + name);
        node.setAttribute('aria-hidden', 'true');
        return node;
    }

    function setText(id, value) {
        var node = document.getElementById(id);
        if (node) node.textContent = value;
    }

    function updateFooter(message) {
        var node = document.querySelector('.stats-demo-footer-content span');
        if (node) node.textContent = message;
    }

    function updateBanner(message) {
        var node = document.querySelector('.demo-banner span');
        if (node) node.textContent = message;
    }

    function setSourceStatus(label, detail, notice) {
        setText('dbStatusLabel', label);
        setText('dbStatusTime', detail);
        var noticeNode = document.getElementById('statsImportNotice');
        if (noticeNode) {
            clearChildren(noticeNode);
            noticeNode.appendChild(icon('fa-info-circle'));
            noticeNode.appendChild(document.createTextNode(' ' + notice));
        }
    }

    function setWaitingState() {
        sourceMode = 'waiting';
        setSourceStatus('Sin libro de Farmacia', 'Cárguelo en Inicio', 'Cargue el libro de Farmacia en Inicio y vuelva a Estadísticas.');
        updateFooter('Sin libro de Farmacia cargado · datos de evaluación.');
        updateBanner('Datos sintéticos de evaluación. El libro se borra al cerrar la pestaña.');
        var exportButton = document.getElementById('exportReportBtn');
        if (exportButton) exportButton.disabled = true;
    }

    function setErrorState(error) {
        sourceMode = 'error';
        sourceMetadata = {};
        allPatients = [];
        filteredPatients = [];
        setSourceStatus('No se pudo leer el libro', 'Vuelva a Inicio y cárguelo de nuevo', 'No se pudo leer el libro de Farmacia. Vuelva a Inicio y cárguelo de nuevo. No se muestran datos parciales.');
        updateFooter('No se pudo leer el libro · no se muestran datos.');
        updateBanner('Datos sintéticos de evaluación.');
        renderAll();
        if (window.console && typeof window.console.warn === 'function') {
            window.console.warn('[Farmacia Estadísticas] libro no leído:', error && error.message || error);
        }
    }

    function setCohort(mode, cohort, metadata) {
        sourceMode = mode;
        sourceMetadata = metadata || {};
        allPatients = wrapCohort(cohort);
        filteredPatients = allPatients.slice();
        currentFilters = {};
        currentPage = 1;
        clearFilterControls();
        populateFilters();
        if (mode === 'raw') {
            var fileName = sourceMetadata.source_file_name || 'Excel Farmacia';
            var detail = fileName + ' · ' + allPatients.length + ' pacientes · ' + Number(sourceMetadata.event_count || 0) + ' eventos';
            var label = allPatients.length ? 'Libro de Farmacia' : 'Libro de Farmacia sin pacientes';
            setSourceStatus(label, detail, 'Datos del libro cargado en Inicio · ' + fileName + ' · ' + allPatients.length + ' pacientes · ' + Number(sourceMetadata.event_count || 0) + ' eventos. Se borra al cerrar la pestaña.');
            updateFooter('Libro de Farmacia cargado en Inicio · datos sintéticos de evaluación · no usar para decisiones clínicas.');
            updateBanner('Libro de Farmacia de evaluación (datos sintéticos). Se borra al cerrar la pestaña; sin uso clínico.');
        } else {
            setSourceStatus('Demo sintética', allPatients.length + ' pacientes · JSON versionado', 'Demo sintética desde farmacia_longitudinal_demo_v0_3.json. Datos inventados; no existe cohorte raw cargada.');
            updateFooter('Datos demo/sintéticos · no usar para decisiones clínicas.');
            updateBanner('Demo Farmacia v0.3 · Datos sintéticos. Prototipo funcional sin datos reales ni seguridad productiva.');
        }
        renderAll();
    }

    function careLabel(value) {
        var labels = {
            pending: 'Pendiente', validated: 'Validado', denied: 'Denegado',
            followup: 'En seguimiento', not_recorded: 'No registrado'
        };
        return labels[value] || text(value);
    }

    function adverseLabel(value) {
        var labels = {
            declared_present: 'Presencia declarada en el historial',
            declared_absent: 'Ausencia declarada en el historial',
            episodes: 'Con episodios registrados',
            no_episodes: 'Sin episodios registrados',
            not_recorded: 'No registrado',
            error: 'Error de lectura'
        };
        return labels[value] || text(value);
    }

    // «Líneas activas» (#691): opciones del filtro en lenguaje de pantalla.
    function concurrentLabel(value) {
        var labels = { '1': '1 línea activa', '2': '2 líneas activas', '3plus': '3 o más líneas activas' };
        return labels[value] || text(value);
    }

    // Filtros EA declarados en la página, en el vocabulario del modelo puro.
    // Sólo se envían las claves presentes: nunca se completa lo no declarado.
    function eaFiltersOf(filters) {
        var declared = {};
        if (present(filters && filters.ea_sospechoso)) declared.suspect = filters.ea_sospechoso;
        if (present(filters && filters.ea_metodo)) declared.method = filters.ea_metodo;
        return declared;
    }

    function eaRecords(items) {
        return (items || []).map(function (item) { return item.record; });
    }

    function eaSummaryOf(items) {
        return Cohort.eaSummary(eaRecords(items), eaFiltersOf(currentFilters));
    }

    // Tipos de movimiento terapéutico (claves internas) → texto en español.
    var MOVIMIENTO_ES = { sin_cambios: 'Sin cambios', optimizacion: 'Optimización', optimizacion_intervalo: 'Optimización de intervalo', tratamiento_anadido: 'Tratamiento añadido', cambio_terapeutico: 'Cambio terapéutico', cambio_farmaco: 'Cambio de fármaco', dose_change: 'Cambio de dosis', schedule_change: 'Cambio de pauta', dose_and_schedule_change: 'Cambio de dosis y pauta', other: 'Otro', suspension: 'Suspensión', no_aplica: 'No aplica' };
    function movementLabel(type) {
        if (MOVIMIENTO_ES[type]) return MOVIMIENTO_ES[type];
        var texto = String(type || '').replace(/_/g, ' ');
        return texto.charAt(0).toUpperCase() + texto.slice(1);
    }

    function explicitMovementTypes(types) {
        return (types || []).filter(function (type) {
            return present(type) && type !== 'not_recorded' && type !== 'no_change_recorded';
        });
    }

    function deriveFilterOptions() {
        var values = { servicio: [], patologia: [], farmaco: [], principio: [], estado: [], ea: [], adherencia: [], movimiento: [] };
        allPatients.forEach(function (item) {
            values.servicio = values.servicio.concat(item.profile.services);
            values.patologia = values.patologia.concat(item.profile.pathologies);
            values.farmaco = values.farmaco.concat(item.profile.drugNames, item.profile.activeIngredients);
            values.principio = values.principio.concat(item.profile.activeIngredients);
            values.estado.push(item.profile.careStatus);
            values.ea.push(item.profile.adverseStatus);
            (item.record.ea_declarations || []).filter(entry => !entry.act_id).forEach(entry => values.ea.push('declared_' + entry.status));
            values.adherencia.push(item.profile.adherenceResult);
            values.movimiento = values.movimiento.concat(explicitMovementTypes(item.profile.movementTypes));
        });
        Object.keys(values).forEach(function (key) { values[key] = unique(values[key]); });
        var eaOptions = Cohort.eaFilterOptions(eaRecords(allPatients));
        values.ea_sospechoso = eaOptions.suspects;
        values.ea_metodo = eaOptions.methods;
        values.validacion = Cohort.validationFilterOptions(eaRecords(allPatients));
        values.concurrentes = Cohort.concurrentFilterOptions(eaRecords(allPatients));
        // Dosis/Vía/Pauta (#687/#688/#689): valores vigentes de línea.
        values.dosis = Cohort.lineFieldOptions(eaRecords(allPatients), 'dose');
        values.via = Cohort.lineFieldOptions(eaRecords(allPatients), 'route');
        values.pauta = Cohort.lineFieldOptions(eaRecords(allPatients), 'schedule');
        return values;
    }

    function fillSelect(id, values, defaultLabel, labeler) {
        var select = document.getElementById(id);
        if (!select) return;
        clearChildren(select);
        var base = el('option', '', defaultLabel);
        base.value = '';
        select.appendChild(base);
        values.forEach(function (value) {
            var option = el('option', '', labeler ? labeler(value) : value);
            option.value = value;
            select.appendChild(option);
        });
    }

    function populateFilters() {
        var options = deriveFilterOptions();
        fillSelect('qf-servicio', options.servicio, 'Todos');
        fillSelect('qf-patologia', options.patologia, 'Todas');
        fillSelect('qf-farmaco', options.farmaco, 'Todos');
        fillSelect('qf-principio', options.principio, 'Todos');
        fillSelect('qf-ea_sospechoso', options.ea_sospechoso, 'Todos');
        fillSelect('qf-ea_metodo', options.ea_metodo, 'Todos');
        fillSelect('qf-movimiento', options.movimiento, 'Todos', movementLabel);
        fillSelect('qf-estado', options.estado, 'Todos', careLabel);
        fillSelect('qf-validacion', options.validacion, 'Todas', careLabel);
        fillSelect('qf-concurrentes', options.concurrentes, 'Todas', concurrentLabel);
        fillSelect('qf-dosis', options.dosis, 'Todas');
        fillSelect('qf-via', options.via, 'Todas');
        fillSelect('qf-pauta', options.pauta, 'Todas');
        fillSelect('qf-ea', options.ea, 'Todos', adverseLabel);
        fillSelect('qf-adherencia', options.adherencia, 'Todas', function (value) {
            return value === 'multiple' ? 'Múltiple' : (value === 'not_recorded' ? 'No registrado' : value);
        });
        // Ventana temporal (#690): sin ninguna fecha clínica en la población
        // los campos se deshabilitan y lo explican; con fechas quedan activos.
        var timeAvailable = Cohort.timeWindowAvailable(eaRecords(allPatients));
        Array.prototype.forEach.call(document.querySelectorAll('#qf-desde, #qf-hasta'), function (input) {
            input.disabled = !timeAvailable;
            if (timeAvailable) input.removeAttribute('title');
            else input.setAttribute('title', 'Sin fecha clínica registrada');
        });
    }

    function readFilters() {
        var filters = {};
        Array.prototype.forEach.call(document.querySelectorAll('.stats-quick-filter-select'), function (select) {
            if (select.dataset.quickFilter && select.value) filters[select.dataset.quickFilter] = select.value;
        });
        return filters;
    }

    function matches(item, filters) {
        var profile = item.profile;
        var eaFilters = eaFiltersOf(filters);
        if (filters.servicio && profile.services.indexOf(filters.servicio) === -1) return false;
        if (filters.patologia && profile.pathologies.indexOf(filters.patologia) === -1) return false;
        if (filters.farmaco && profile.drugNames.indexOf(filters.farmaco) === -1 && profile.activeIngredients.indexOf(filters.farmaco) === -1) return false;
        if (filters.principio && profile.activeIngredients.indexOf(filters.principio) === -1) return false;
        if (filters.movimiento && profile.movementTypes.indexOf(filters.movimiento) === -1) return false;
        if (filters.estado && profile.careStatus !== filters.estado) return false;
        if (filters.validacion && !Cohort.validationMatches(item.record, filters.validacion)) return false;
        if (filters.concurrentes && !Cohort.concurrentMatches(item.record, filters.concurrentes)) return false;
        var from = filters.desde || '', to = filters.hasta || '';
        if (from && to && from > to) return false; // ventana invertida: cero resultados, sin error
        if ((from || to) && !Cohort.timeWindowMatches(item.record, from, to)) return false;
        // Dosis/Vía/Pauta (#687/#688/#689): igualdad exacta con algún valor
        // vigente de línea del paciente.
        if (filters.dosis && !Cohort.lineFieldMatches(item.record, 'dose', filters.dosis)) return false;
        if (filters.via && !Cohort.lineFieldMatches(item.record, 'route', filters.via)) return false;
        if (filters.pauta && !Cohort.lineFieldMatches(item.record, 'schedule', filters.pauta)) return false;
        if (filters.ea && profile.adverseStatus !== filters.ea &&
            !(item.record.ea_declarations || []).some(entry => !entry.act_id && 'declared_' + entry.status === filters.ea)) return false;
        if (filters.ea_ultima && (profile.declaration || 'unknown') !== filters.ea_ultima) return false;
        if (filters.ea_historia && !profile.declaredHistory.length) return false;
        if (filters.adherencia && profile.adherenceResult !== filters.adherencia) return false;
        if (Object.keys(eaFilters).length && !Cohort.eaMatches(item.record, eaFilters)) return false;
        return true;
    }

    function applyFilters() {
        currentFilters = readFilters();
        filteredPatients = allPatients.filter(function (item) { return matches(item, currentFilters); });
        currentPage = 1;
        renderAll();
    }

    function clearFilterControls() {
        Array.prototype.forEach.call(document.querySelectorAll('.stats-quick-filter-select'), function (select) { select.value = ''; });
    }

    function clearFilters() {
        clearFilterControls();
        applyFilters();
    }

    function renderExecutiveSummary() {
        var services = [];
        var pathologies = [];
        var drugs = [];
        filteredPatients.forEach(function (item) {
            services = services.concat(item.profile.services.filter(function (value) { return value.toLowerCase() !== 'farmacia'; }));
            pathologies = pathologies.concat(item.profile.pathologies);
            drugs = drugs.concat(item.profile.drugNames);
        });
        setText('summary-pacientes', String(filteredPatients.length));
        setText('summary-servicios', String(unique(services).length));
        setText('summary-patologias', String(unique(pathologies).length));
        setText('summary-farmacos', String(unique(drugs).length));
        setText('summary-ea', String(eaSummaryOf(filteredPatients).patientsWithEpisodes));
        var history = filteredPatients.filter(item => item.profile.declaredHistory.length).length;
        var lastYes = filteredPatients.filter(item => item.profile.declaration === 'declared_present').length;
        var lastNo = filteredPatients.filter(item => item.profile.declaration === 'declared_absent').length;
        var reviewed = filteredPatients.filter(item => item.profile.declaration === 'declared_reviewed').length;
        setText('summary-ea-declarations', history || lastNo || reviewed ?
            ' · Historial completo de los pacientes filtrados · ' + history + ' con presencia declarada · Última declaración explícita · ' +
            lastYes + ' con presencia, ' + lastNo + ' con ausencia, ' + reviewed + ' con EA identificados o revisados y ' + (filteredPatients.length - lastYes - lastNo - reviewed) + ' sin dato' : '');
    }

    function renderKpis() {
        var container = document.getElementById('kpi-grid');
        if (!container) return;
        clearChildren(container);
        var values = {
            active: 0, prom: 0, adherence: 0, pending: 0
        };
        filteredPatients.forEach(function (item) {
            if (item.profile.activeLines.length) values.active += 1;
            if ((item.record.proms || []).length) values.prom += 1;
            if (item.profile.adherenceResult !== 'not_recorded') values.adherence += 1;
            if (item.profile.validationResult === 'pending') values.pending += 1;
        });
        var cards = [
            ['stats-kpi-card--neutro', 'fa-users', 'Pacientes incluidos', filteredPatients.length],
            ['stats-kpi-card--neutro', 'fa-syringe', 'Tratamiento activo explícito', values.active],
            ['stats-kpi-card--neutro', 'fa-clipboard-check', 'PROM registrado', values.prom],
            ['stats-kpi-card--neutro', 'fa-list-check', 'Adherencia registrada', values.adherence],
            ['stats-kpi-card--aviso', 'fa-exclamation-circle', 'Pacientes con EA registrado', eaSummaryOf(filteredPatients).patientsWithEpisodes],
            ['stats-kpi-card--aviso', 'fa-clock', 'Validación pendiente explícita', values.pending]
        ];
        cards.forEach(function (data) {
            // Pieza nx-cifra (DESIGN.md §4): nombre arriba, número grande; sin icono ni color.
            // stats-kpi-* se quedan solo como ganchos de los checks.
            var card = el('div', 'nx-cifra stats-kpi-card');
            card.appendChild(el('p', 'nx-cifra__etiqueta stats-kpi-label', data[2]));
            card.appendChild(el('p', 'nx-cifra__valor stats-kpi-value', String(data[3])));
            container.appendChild(card);
        });
        setText('notifyBadge', String(values.pending));
    }

    function renderCohortPills() {
        var container = document.getElementById('cohort-pills');
        if (!container) return;
        clearChildren(container);
        var keys = Object.keys(currentFilters);
        if (!keys.length) {
            container.appendChild(el('span', 'stats-cohort-empty', 'Sin filtros activos'));
            return;
        }
        var labels = { servicio: 'Servicio', patologia: 'Patología', farmaco: 'Fármaco', principio: 'Principio activo registrado', estado: 'Estado', ea: 'EA', ea_historia: 'Antecedente de EA', ea_ultima: 'Última declaración de EA', adherencia: 'Adherencia', ea_sospechoso: 'Sospechoso de EA', ea_metodo: 'Método de causalidad', movimiento: 'Movimiento terapéutico registrado', validacion: 'Validación', concurrentes: 'Líneas activas', dosis: 'Dosis', via: 'Vía', pauta: 'Pauta', desde: 'Desde', hasta: 'Hasta' };
        keys.forEach(function (key) {
            var chip = el('span', 'stats-cohort-chip');
            var choice = ['ea', 'ea_ultima', 'ea_historia'].includes(key) && document.getElementById('qf-' + key)?.selectedOptions?.[0];
            var displayed = choice ? choice.textContent : (key === 'movimiento' ? movementLabel(currentFilters[key]) : currentFilters[key]);
            chip.appendChild(el('span', '', labels[key] + ': ' + displayed));
            var remove = el('button', 'stats-cohort-chip-remove', '×');
            remove.type = 'button';
            remove.setAttribute('aria-label', 'Quitar filtro ' + labels[key]);
            remove.addEventListener('click', function () {
                var select = document.getElementById('qf-' + key);
                if (select) select.value = '';
                applyFilters();
            });
            chip.appendChild(remove);
            container.appendChild(chip);
        });
    }

    function renderResultCount() {
        var node = document.getElementById('filter-result-count');
        if (!node) return;
        node.textContent = filteredPatients.length === allPatients.length
            ? 'Mostrando todos los pacientes (' + allPatients.length + ')'
            : filteredPatients.length + ' de ' + allPatients.length + ' pacientes';
    }

    function countValues(items, getter) {
        var counts = {};
        items.forEach(function (item) {
            unique(getter(item) || []).forEach(function (value) { counts[value] = (counts[value] || 0) + 1; });
        });
        return Object.keys(counts).map(function (label) { return { label: label, value: counts[label] }; })
            .sort(function (left, right) { return right.value - left.value || compareText(left.label, right.label); });
    }

    // Conteos ya agregados por el modelo EA: sólo lo observado (> 0), ordenado
    // por valor descendente y después por etiqueta.
    function countPairs(counts) {
        return Object.keys(counts || {}).filter(function (label) { return counts[label] > 0; })
            .map(function (label) { return { label: label, value: counts[label] }; })
            .sort(function (left, right) { return right.value - left.value || compareText(left.label, right.label); });
    }

    function renderMiniBars(container, values) {
        clearChildren(container);
        if (!values.length) {
            container.appendChild(el('p', 'chart-empty', 'Sin datos explícitos'));
            return;
        }
        var maximum = values.reduce(function (max, item) { return Math.max(max, item.value); }, 1);
        var list = el('div', 'stats-mini-bars');
        values.slice(0, 10).forEach(function (item) {
            var row = el('div', 'stats-mini-bar-row');
            row.appendChild(el('span', 'stats-mini-bar-label', item.label));
            var track = el('div', 'stats-mini-bar-track');
            var fill = el('div', 'stats-mini-bar-fill');
            fill.style.width = Math.round((item.value / maximum) * 100) + '%';
            track.appendChild(fill);
            row.appendChild(track);
            row.appendChild(el('span', 'stats-mini-bar-value', String(item.value)));
            list.appendChild(row);
        });
        container.appendChild(list);
    }

    function chartGroup(title, data) {
        var group = el('div', 'stats-chart-block-subgroup');
        group.appendChild(el('h4', 'stats-chart-block-subtitle', title));
        var content = el('div');
        renderMiniBars(content, data);
        group.appendChild(content);
        return group;
    }

    function renderDonut(container, values, totalLabel) {
        clearChildren(container);
        if (!values.length) {
            container.appendChild(el('p', 'chart-empty', 'Sin datos explícitos'));
            return;
        }
        var total = values.reduce(function (sum, item) { return sum + item.value; }, 0);
        // Series sin significado clínico (DESIGN.md §1); «No registrado» siempre en gris.
        var colors = [1, 2, 3, 4, 5, 6].map(function (n) { return 'var(--nx-color-serie-' + n + ')'; });
        var colorOf = function (item, index) {
            return item.label === 'No registrado' ? 'var(--nx-color-serie-sin-dato)' : colors[index % colors.length];
        };
        var wrapper = el('div', 'stats-donut-wrap');
        var ring = el('div', 'stats-donut-ring');
        var current = 0;
        var gradient = values.map(function (item, index) {
            var percentage = total ? (item.value / total) * 100 : 0;
            var segment = colorOf(item, index) + ' ' + current + '% ' + (current + percentage) + '%';
            current += percentage;
            return segment;
        });
        ring.style.background = 'conic-gradient(' + gradient.join(', ') + ')';
        var inner = el('div', 'stats-donut-inner');
        inner.appendChild(el('div', 'stats-donut-value', String(total)));
        inner.appendChild(el('div', 'stats-donut-unit', totalLabel || 'pacientes'));
        ring.appendChild(inner);
        wrapper.appendChild(ring);
        var legend = el('div', 'stats-donut-legend');
        values.forEach(function (item, index) {
            var legendItem = el('div', 'stats-donut-legend-item');
            var dot = el('span', 'stats-donut-legend-dot');
            dot.style.backgroundColor = colorOf(item, index);
            legendItem.appendChild(dot);
            legendItem.appendChild(document.createTextNode(item.label + ' '));
            legendItem.appendChild(el('span', 'stats-donut-legend-count', item.value + ' (' + (total ? Math.round((item.value / total) * 100) : 0) + '%)'));
            legend.appendChild(legendItem);
        });
        wrapper.appendChild(legend);
        container.appendChild(wrapper);
    }

    function donutGroup(title, data) {
        var wrapper = el('div', 'stats-donut-wrap');
        wrapper.appendChild(el('h4', 'stats-donut-label', title));
        var content = el('div');
        renderDonut(content, data, 'pacientes');
        wrapper.appendChild(content);
        return wrapper;
    }

    function renderCharts() {
        var who = document.getElementById('chart-quienes-content');
        var treatment = document.getElementById('chart-tratamiento-content');
        var evolution = document.getElementById('chart-evolucion-content');
        var risks = document.getElementById('chart-riesgos-content');
        if (who) {
            clearChildren(who);
            var whoGrid = el('div', 'stats-who-grid');
            whoGrid.appendChild(chartGroup('Por servicio', countValues(filteredPatients, function (item) { return item.profile.services; })));
            whoGrid.appendChild(chartGroup('Por patología', countValues(filteredPatients, function (item) { return item.profile.pathologies; })));
            who.appendChild(whoGrid);
        }
        if (treatment) {
            clearChildren(treatment);
            var treatmentGrid = el('div', 'stats-treatment-grid');
            treatmentGrid.appendChild(chartGroup('Principios activos explícitos', countValues(filteredPatients, function (item) { return item.profile.activeLineIngredients; })));
            treatmentGrid.appendChild(donutGroup('Movimientos explícitos', countValues(filteredPatients, function (item) { return item.profile.movementTypes; }).map(function (item) { return { label: movementLabel(item.label), value: item.value }; })));
            treatment.appendChild(treatmentGrid);
        }
        if (evolution) {
            clearChildren(evolution);
            var evolutionGrid = el('div', 'stats-donut-grid');
            evolutionGrid.appendChild(donutGroup('Último PROM registrado', countValues(filteredPatients, function (item) { return item.profile.promInstruments; })));
            evolutionGrid.appendChild(donutGroup('Resultados explícitos de adherencia', countValues(filteredPatients, function (item) { return [item.profile.adherenceResult]; })));
            evolution.appendChild(evolutionGrid);
        }
        if (risks) {
            clearChildren(risks);
            var summary = eaSummaryOf(filteredPatients);
            var denominators = el('p', 'stats-ea-denominators', 'Pacientes con episodios: '
                + summary.patientsWithEpisodes + ' de ' + summary.patientsTotal
                + ' · Episodios: ' + summary.episodes + ' · Observaciones: ' + summary.observations);
            denominators.setAttribute('data-stats-ea-denominators', '');
            risks.appendChild(denominators);
            var info = document.getElementById('summary-ea-declarations');
            if (info && info.textContent) risks.appendChild(el('p', 'stats-ea-denominators',
                '«No registrado» se refiere a episodios. Las declaraciones del libro se filtran aparte y no crean episodios.' + info.textContent));
            var risksGrid = el('div', 'stats-donut-grid');
            risksGrid.appendChild(donutGroup('EA por paciente', countPairs(summary.categories).map(function (item) {
                return { label: adverseLabel(item.label), value: item.value };
            })));
            risksGrid.appendChild(chartGroup('Último estado registrado (episodios)', countPairs(summary.states)));
            risksGrid.appendChild(chartGroup('Sospechosos (episodios)', countPairs(summary.suspects)));
            risks.appendChild(risksGrid);
        }
    }

    function activeLineText(lines) {
        if (!lines.length) return 'No registrado';
        return lines.map(function (line) {
            var parts = [line.drug_name || line.active_ingredient, line.dose_text, line.route, line.schedule_label].filter(present);
            return parts.join(' · ') || 'Línea activa explícita';
        }).sort(compareText).join(' | ');
    }

    function latestVisit(patient) {
        return patient.latest_followup && patient.latest_followup.event_date
            || patient.latest_first_visit && patient.latest_first_visit.event_date || 'No registrado';
    }

    function latestPromText(proms) {
        if (!proms || !proms.length) return 'No registrado';
        return proms.map(function (prom) {
            return text(prom.instrument) + ' ' + text(prom.value, '');
        }).join(' | ');
    }

    function badge(value, className) {
        return el('span', 'stats-badge ' + (className || 'stats-badge--pendiente'), value);
    }

    function renderTable() {
        var head = document.querySelector('#patients-table thead');
        var body = document.querySelector('#patients-table tbody');
        if (!head || !body) return;
        clearChildren(head);
        clearChildren(body);
        var columns = ['Identificador', 'Servicio / patología', 'Tratamientos activos explícitos',
            'Último PROM registrado', 'Actividad clínica', 'Adherencia', 'EA', 'Validación', 'Última visita'];
        var header = el('tr');
        columns.forEach(function (column) { header.appendChild(el('th', '', column)); });
        head.appendChild(header);
        var start = (currentPage - 1) * ITEMS_PER_PAGE;
        filteredPatients.slice(start, start + ITEMS_PER_PAGE).forEach(function (item) {
            var patient = item.record;
            var profile = item.profile;
            var row = el('tr');
            row.appendChild(el('td', '', text(profile.identifier)));
            row.appendChild(el('td', '', text(profile.services.join(', '), 'No registrado') + ' / ' + text(profile.pathologies.join(', '), 'No registrado')));
            row.appendChild(el('td', '', activeLineText(profile.activeLines)));
            row.appendChild(el('td', '', latestPromText(patient.latest_proms)));
            row.appendChild(el('td', '', patient.clinical_activity
                ? text(patient.clinical_activity.instrument) + ' ' + text(patient.clinical_activity.value, '') : 'No registrado'));
            var adherenceClass = profile.adherenceResult === 'not_recorded' ? 'stats-badge--pendiente' : 'stats-badge--bajo';
            row.appendChild(el('td')).appendChild(badge(profile.adherenceResult === 'multiple' ? 'Múltiple' : (profile.adherenceResult === 'not_recorded' ? 'No registrado' : profile.adherenceResult), adherenceClass));
            if (profile.adverseStatus === 'episodes') {
                var eaEpisodes = patient.ea_episodes.model.episodes;
                var openEpisodes = eaEpisodes.filter(function (episode) { return episode.closed !== true; }).length;
                row.appendChild(el('td')).appendChild(badge(eaEpisodes.length
                    + (eaEpisodes.length === 1 ? ' episodio' : ' episodios') + ' · ' + openEpisodes + ' sin cierre', 'stats-badge--alto'));
            } else {
                row.appendChild(el('td')).appendChild(badge(adverseLabel(profile.adverseStatus), 'stats-badge--pendiente'));
            }
            if (profile.declaration) {
                var history = patient.ea_declarations;
                var last = history[history.length - 1];
                var previous = profile.declaredHistory[profile.declaredHistory.length - 1];
                function origin(entry) {
                    return (entry.event_date || 'fecha desconocida') + ' · ' +
                        (entry.source_sheet || entry.event_type || 'Libro') + ' · ' + (entry.act_id || entry.source_event_id);
                }
                var cell = row.lastElementChild;
                if (previous && previous !== last) cell.appendChild(el('div', '', ' · Presencia previa · ' + origin(previous)));
                cell.appendChild(el('div', '', ' · Última declaración explícita · ' +
                    ({ present: 'Presencia', absent: 'Ausencia', reviewed: 'EA identificados o revisados' })[last.status] + ' · ' + origin(last)));
            }
            var validationClass = profile.validationResult === 'validated'
                ? 'stats-badge--validado' : (profile.validationResult === 'denied' ? 'stats-badge--alto' : 'stats-badge--pendiente');
            row.appendChild(el('td')).appendChild(badge(careLabel(profile.validationResult), validationClass));
            row.appendChild(el('td', '', latestVisit(patient)));
            body.appendChild(row);
        });
        renderPagination();
    }

    function renderPagination() {
        var container = document.getElementById('table-pagination');
        if (!container) return;
        clearChildren(container);
        var pages = Math.ceil(filteredPatients.length / ITEMS_PER_PAGE);
        if (pages <= 1) return;
        container.appendChild(el('span', 'pagination-info', 'Página ' + currentPage + ' de ' + pages + ' (' + filteredPatients.length + ' pacientes)'));
        var buttons = el('div', 'pagination-buttons');
        var previous = el('button', 'btn btn-sm btn-outline', 'Anterior');
        previous.type = 'button';
        previous.disabled = currentPage <= 1;
        previous.addEventListener('click', function () { currentPage -= 1; renderTable(); });
        var next = el('button', 'btn btn-sm btn-outline', 'Siguiente');
        next.type = 'button';
        next.disabled = currentPage >= pages;
        next.addEventListener('click', function () { currentPage += 1; renderTable(); });
        buttons.appendChild(previous);
        buttons.appendChild(next);
        container.appendChild(buttons);
    }

    function renderAll() {
        renderExecutiveSummary();
        renderKpis();
        renderCohortPills();
        renderResultCount();
        var noResults = document.getElementById('no-results-message');
        var sections = ['kpi-section', 'charts-section', 'patients-table-section', 'cohort-section'];
        var empty = filteredPatients.length === 0;
        if (noResults) noResults.classList.toggle('hidden', !empty);
        sections.forEach(function (id) {
            var section = document.getElementById(id);
            if (section) section.classList.toggle('hidden', empty);
        });
        if (!empty) {
            renderCharts();
            renderTable();
        }
        var exportButton = document.getElementById('exportReportBtn');
        if (exportButton) exportButton.disabled = empty;
        var longButton = document.getElementById('exportLongitudinalBtn');
        if (longButton) longButton.disabled = empty || !longitudinalSource || !['raw','demo'].includes(sourceMode);
        invalidateLongitudinal();
    }

    function exportCsv() {
        if (!filteredPatients.length) return;
        var records = filteredPatients.map(function (item) { return item.record; });
        var content = Cohort.serializeCsv(records);
        var name = 'farmacia_cohorte_filtrada_' + new Date().toISOString().slice(0, 10) + '.csv';
        window.FarmaciaDemo.downloadFile(name, content, 'text/csv;charset=utf-8');
    }

    function invalidateLongitudinal() {
        longitudinalModel = null;
        var dialog = document.getElementById('fhLongitudinalDialog');
        if (dialog && dialog.open) dialog.close();
    }

    function longitudinalSourceCurrent() {
        if (!longitudinalSource || longitudinalSource.mode !== sourceMode) return false;
        if (sourceMode !== 'raw') return true;
        return window.FarmaciaDataImports?.getBridgeReadModel?.() === longitudinalSource.readModel;
    }

    function openLongitudinal() {
        if (!filteredPatients.length) return;
        var dialog = document.getElementById('fhLongitudinalDialog');
        var notice = document.getElementById('fhLongitudinalNotice');
        var download = document.getElementById('fhLongitudinalDownload');
        var summary = document.getElementById('fhLongitudinalSummary');
        longitudinalModel = null;
        notice.textContent = '';
        download.disabled = true;
        summary.hidden = true;
        dialog.showModal();
        try {
            if (!longitudinalSourceCurrent()) throw Error('FUENTE_CAMBIADA');
            var api = window.FarmaciaExportAnaliticaLongitudinal;
            longitudinalModel = api.build(Object.assign({}, longitudinalSource, {
                records: filteredPatients.map(function(item) { return item.record; })
            }));
            var c = longitudinalModel.counts;
            document.getElementById('fhLongitudinalSource').textContent = sourceMode === 'raw' ? 'Fuente: libro de evaluación cargado en Inicio' : 'Fuente: demo sintética';
            var metrics = document.getElementById('fhLongitudinalMetrics');
            metrics.replaceChildren();
            [['Pacientes',c.patients],['Actos',c.acts],['Filas principales',c.rows]].forEach(function(metric) {
                var card = document.createElement('div'); card.className = 'nx-cifra';
                var val = document.createElement('div');val.className = 'nx-cifra__valor';val.textContent=String(metric[1]);
                var label = document.createElement('div');label.className='nx-cifra__etiqueta';label.textContent=metric[0];card.append(val,label);metrics.appendChild(card);
            });
            document.getElementById('fhLongitudinalCollections').textContent = c.episodes+' episodios · '+c.observations+' observaciones EA · '+c.legacy+' declaraciones históricas · '+c.evaluations+' evaluaciones · '+c.proms+' PROMs ('+c.partial+' parciales)';
            document.getElementById('fhLongitudinalCoverage').textContent = 'Cobertura: '+c.warnings+' anotaciones en cobertura.csv. No registrado ≠ negativo. '+(sourceMode==='demo'?'La demo no acredita enlaces de sus registros independientes con los actos.':'Se conservan únicamente los enlaces acreditados por el lector.');
            summary.hidden=false;download.disabled=false;
        } catch (error) {
            longitudinalModel=null;
            notice.textContent = 'No se puede preparar la exportación longitudinal con la fuente actual. Compruebe el libro y los filtros; no se ha descargado nada.';
        }
    }

    function downloadLongitudinal() {
        if (!longitudinalModel || !longitudinalSourceCurrent()) { invalidateLongitudinal(); return; }
        var notice=document.getElementById('fhLongitudinalNotice');
        var button=document.getElementById('fhLongitudinalDownload');
        button.disabled=true;
        try {
            var bytes=window.FarmaciaExportAnaliticaLongitudinal.archive(longitudinalModel);
            var url=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
            var a=document.createElement('a');a.href=url;a.download='farmacia_longitudinal_'+new Date().toISOString().slice(0,10)+'.zip';
            document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},1000);
            notice.textContent='Descarga preparada. Revise cobertura.csv y el diccionario.';
        } catch (error) { notice.textContent='No se ha podido generar el ZIP. No se ha descargado ningún archivo.'; }
        finally {button.disabled=false;}
    }

    function bindEvents() {
        Array.prototype.forEach.call(document.querySelectorAll('.stats-quick-filter-select'), function (select) {
            select.addEventListener('change', applyFilters);
        });
        var clear = document.getElementById('clear-quick-filters');
        if (clear) clear.addEventListener('click', clearFilters);
        var emptyClear = document.getElementById('empty-clear-filters');
        if (emptyClear) emptyClear.addEventListener('click', clearFilters);
        var exportButton = document.getElementById('exportReportBtn');
        if (exportButton) exportButton.addEventListener('click', exportCsv);
        document.getElementById('exportLongitudinalBtn')?.addEventListener('click',openLongitudinal);
        document.getElementById('fhLongitudinalDownload')?.addEventListener('click',downloadLongitudinal);
        document.getElementById('fhLongitudinalCancel')?.addEventListener('click',invalidateLongitudinal);
        document.getElementById('fhLongitudinalDialog')?.addEventListener('close',function(){longitudinalModel=null;});
    }

    function loadDemo() {
        sourceMode = 'loading';
        setSourceStatus('Demo sintética', 'Cargando JSON versionado…', 'Cargando exclusivamente la demo sintética versionada.');
        /* F4.3: el dataset demo versionado se carga detrás del seam publicado
           (FarmaciaCommon.loadLongitudinalDemoDataset); la página no conoce la
           fuente física. */
        var loader = window.FarmaciaDemo && typeof window.FarmaciaDemo.loadLongitudinalDemoDataset === 'function'
            ? window.FarmaciaDemo.loadLongitudinalDemoDataset()
            : Promise.reject(new Error('DEMO_DATASET_LOADER_UNAVAILABLE'));
        return loader
            .then(function (dataset) {
                var cohort = Cohort.buildDemoCohort(dataset, { fileName: 'farmacia_longitudinal_demo_v0_3.json', importedAt: '' });
                longitudinalSource = {mode:'demo',dataset:dataset};
                setCohort('demo', cohort, { source_file_name: 'farmacia_longitudinal_demo_v0_3.json', event_count: cohort.reduce(function (sum, patient) { return sum + patient.valid_event_count; }, 0) });
            })
            .catch(function () {
                sourceMode = 'error';
                setSourceStatus('Demo no disponible', 'Demo no disponible', 'No se pudo cargar la demo versionada. Vuelva a Inicio para cargar el Excel de Farmacia.');
                renderAll();
            });
    }

    function bootstrap() {
        bindEvents();
        var imports = window.FarmaciaDataImports;
        if (imports && typeof imports.restaurarLibroCompartido === 'function') imports.restaurarLibroCompartido();
        var state = imports && typeof imports.getState === 'function' ? imports.getState('farmacia') : null;
        if (state && state.format === 'farmacia_bridge_v2_raw' && state.dataPort) {
            var cohort;
            try {
                cohort = Cohort.buildRawCohort(state.dataPort, { fileName: state.fileName || '', importedAt: state.importedAt || '' });
            } catch (error) {
                setErrorState(error);
                return;
            }
            longitudinalSource = {mode:'raw',dataPort:state.dataPort,readModel:state.bridgeReadModel || imports.getBridgeReadModel?.()};
            setCohort('raw', cohort, {
                source_file_name: state.fileName || '',
                imported_at: state.importedAt || '',
                patient_count: cohort.length,
                event_count: Number(state.eventCount || cohort.reduce(function (sum, patient) { return sum + patient.valid_event_count; }, 0))
            });
            return;
        }
        /* #1032: con el modo demo apagado la página espera el libro de Inicio. */
        if (window.FARMACIA_MODO && window.FARMACIA_MODO.pacientesDemo === false) {
            setWaitingState();
            return;
        }
        loadDemo();
    }

    window.FarmaciaStatisticsDashboard = Object.freeze({
        getState: function () {
            return {
                source_mode: sourceMode,
                source_metadata: clone(sourceMetadata),
                patient_count: allPatients.length,
                filtered_patient_count: filteredPatients.length,
                current_page: currentPage
            };
        }
    });

    document.addEventListener('DOMContentLoaded', bootstrap);
})();
