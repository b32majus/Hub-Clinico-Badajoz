'use strict';
(function () {
    // Presentación de Inicio. Se reutilizan los controles enlazados por los módulos de FH.
    const id = key => document.getElementById(key);
    const main = document.querySelector('main.nx-marco__contenido');
    function pieza(tag, atributos = {}, ...contenido) {
        const nodo = document.createElement(tag);
        for (const [clave, valor] of Object.entries(atributos)) nodo.setAttribute(clave, valor);
        nodo.append(...contenido);
        return nodo;
    }
    function ayuda(parent, titulo, ...contenido) {
        const boton = pieza('button', {"type": "button", "class": "fh-link", "aria-haspopup": "dialog"});
        boton.textContent = titulo;
        const modal = pieza('dialog', {"class": "fh-ayuda"}, pieza('form', {"method": "dialog"}, pieza('h2', {}), pieza('button', {"class": "nx-boton nx-boton--secundario", "aria-label": "Cerrar"}, 'Cerrar')));
        modal.querySelector('h2').textContent = titulo;
        modal.setAttribute('aria-label', titulo);
        modal.append(...contenido);
        main.append(modal);
        parent.append(boton);
        boton.addEventListener('click', () => modal.showModal());
    }
    function montarInicio() {
        main.classList.add('fh-inicio');
        const cab = main.querySelector('.nx-cabecera');
        cab.className = 'fh-box fh-portada';
        cab.replaceChildren(pieza('div', {}, pieza('div', {"class": "fh-kicker"}, 'Centro de control clínico ', pieza('span', {"data-solo-demo": ""}, '· Demo')), pieza('h1', {}, 'HUB Clínico de ', pieza('span', {}, 'Farmacia'))));
        const catalogo = id('catalogSidebarStatus').closest('.catalog-sidebar-block');
        cab.append(catalogo);
        const aviso = main.querySelector('nx-aviso[data-solo-demo]');
        if (aviso) main.append(aviso);
        const busqueda = id('fhLegacySearchPanel');
        busqueda.className = 'fh-box fh-trabajo';
        const campo = busqueda.querySelector('.nx-buscador');
        const bloque = pieza('div', {}, pieza('div', {"class": "fh-fila"}, pieza('h2', {"id": "fhBuscarTitulo"}, 'Buscar paciente')));
        id('fhCipInput').placeholder = 'CIP del paciente';
        id('fhSearchBtn').lastChild.textContent = ' Buscar';
        const caso = id('demoCaseFh004');
        if (caso && window.FARMACIA_MODO?.pacientesDemo !== false) {
            ayuda(bloque.firstElementChild, 'Casos de prueba', busqueda.querySelector('p:last-child:not(#fhSearchStatus)'), caso);
        }
        bloque.append(campo, id('fhSearchStatus'));
        busqueda.replaceChildren(bloque, pieza('div', {"class": "fh-rapido"}, pieza('h2', {}, 'Acceso rápido'), pieza('div', {}, pieza('a', {"href": "farmacia_validacion.html"}, 'Validación'), pieza('a', {"href": "farmacia_primera_visita.html"}, 'Primera visita'), pieza('a', {"href": "farmacia_seguimiento.html"}, 'Seguimiento'))));
        const titulo = id('inicioResumenTitle').parentElement;
        titulo.className = 'fh-fila';
        titulo.querySelector('p').remove();
        ayuda(titulo, 'Cómo se cuentan', pieza('p', {}, 'El total de solicitudes reúne las bandejas de Enfermería y de validación pendiente. Solo las de Enfermería se desglosan por estado. Por eso las tres cifras pueden sumar menos que el total.'),
            pieza('p', {}, 'Renovaciones y recogidas se calculan con el libro de Farmacia. Cada tarjeta tiene su propio total.'));
        const notas = ['Total de ambas bandejas. Desglose de Enfermería.', 'Validaciones caducadas o que vencen en 60 días o menos.', 'Pacientes que faltaron a su cita de recogida.'];
        main.querySelectorAll('.inicio-resumen-card').forEach((card, i) => {
            const fila = pieza('div', {"class": "fh-fila"});
            fila.append(card.querySelector('h3'), card.querySelector('.inicio-resumen-card__total'));
            card.querySelector('.nx-tarjeta__subtitulo')?.remove();
            const nota = pieza('p', {"class": "fh-nota"});
            nota.textContent = notas[i];
            card.prepend(fila, nota);
            const link = card.querySelector('a');
            link.classList.remove('nx-boton--principal');
            link.append(pieza('i', {"class": "fas fa-arrow-right", "aria-hidden": "true"}));
        });
        const archivos = id('modCargaDatosProyecto');
        const encabezado = pieza('header', {"class": "fh-fila"}, pieza('h2', {"id": "cargaDatosTitulo"}, 'Archivos de la sesión'));
        const filas = pieza('div', {"class": "fh-box", "aria-live": "polite"});
        const plantilla = archivos.querySelector('a[download]');
        const instrucciones = plantilla.parentElement;
        plantilla.textContent = 'Plantilla · 168 columnas';
        plantilla.className = 'fh-link';
        plantilla.setAttribute('data-solo-demo', '');
        plantilla.remove();
        instrucciones.textContent = instrucciones.textContent.trim().replace(/^· /, '');
        ayuda(encabezado, 'Uso de los Excel', archivos.querySelector('.nx-tarjeta__subtitulo'), instrucciones);
        const tipos = ['Farmacia','Enfermeria'];
        for (const tipo of tipos) {
            const estado = id('estadoCarga'+tipo);
            const seccion = estado.closest('section');
            const boton = id('btnCargarExcel'+tipo);
            const acciones = boton.parentElement;
            const texto = pieza('div', {});
            texto.append(seccion.querySelector('h3'), estado, id('detalleCarga'+tipo));
            if (tipo === 'Farmacia') acciones.prepend(plantilla, id('btnQuitarLibroFarmacia'));
            boton.setAttribute('aria-label', 'Cargar o cambiar ' + texto.firstChild.textContent);
            boton.className = 'nx-boton nx-boton--secundario';
            texto.firstChild.append(pieza('span', {id: 'fhNombre' + tipo}));
            seccion.className = 'fh-archivo';
            seccion.prepend(pieza('i', {"class": "fas fa-file-excel", "aria-hidden": "true"}), texto);
            filas.append(seccion);
        }
        archivos.className = 'fh-archivos';
        archivos.replaceChildren(encabezado, filas);
        function refrescar() {
            for (const tipo of tipos) {
                const cargado = window.FarmaciaDataImports?.hasImportData(tipo.toLowerCase());
                const nombre = cargado && window.FarmaciaDataImports.getState(tipo.toLowerCase())?.fileName;
                id('fhNombre'+tipo).textContent = nombre ? ' · ' + nombre : '';
                id('btnCargarExcel'+tipo).lastChild.textContent = cargado ? ' Cambiar Excel' : ' Cargar Excel';
            }
        }
        function colores() {
            main.querySelectorAll('.inicio-status-row > :last-child').forEach(n => n.classList.toggle('fh-cero', n.textContent.trim() === '0'));
        }
        const observer = new MutationObserver(colores);
        observer.observe(id('inicioResumen'), {childList:true, subtree:true});
        document.addEventListener('farmacia:data-imported', refrescar);
        colores();
        refrescar();
    }
    if (main?.querySelector?.('#inicioResumen') && id('fhLegacySearchPanel')) montarInicio();
})();

(function () {
    const F = window.FarmaciaDemo;
    let farmaciaOverlayMount = null;

    function createOverlay() {
        const overlay = document.createElement('div');
        overlay.id = 'fhQuickViewOverlay';
        overlay.className = 'quick-view-overlay hidden';
        var backdrop = document.createElement('div');
        backdrop.className = 'quick-view-backdrop';
        backdrop.setAttribute('data-fh-qv-close', '');

        var panel = document.createElement('section');
        panel.id = 'fhQuickViewPanel';
        panel.className = 'search-results quick-view-panel hidden';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        panel.setAttribute('aria-labelledby', 'fhTitle');
        panel.setAttribute('aria-live', 'polite');

        var header = document.createElement('header');
        header.className = 'results-header';

        var headerInner = document.createElement('div');
        var title = document.createElement('h2');
        title.className = 'results-title';
        title.id = 'fhTitle';
        title.textContent = 'Farmacia · Vista rápida';
        var subtitle = document.createElement('p');
        subtitle.className = 'results-subtitle';
        subtitle.id = 'fhSubtitle';
        headerInner.append(title, subtitle);

        var closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'quick-view-close-btn';
        closeBtn.setAttribute('data-fh-qv-close', '');
        closeBtn.setAttribute('aria-label', 'Cerrar vista r\u00e1pida');
        var closeIcon = document.createElement('i');
        closeIcon.className = 'fas fa-times';
        closeIcon.setAttribute('aria-hidden', 'true');
        closeBtn.appendChild(closeIcon);

        header.append(headerInner, closeBtn);

        var content = document.createElement('div');
        content.id = 'fhContent';
        content.className = 'results-content';

        panel.append(header, content);
        overlay.append(backdrop, panel);
        document.body.appendChild(overlay);

        var _triggerEl = null;
        var close = function () {
            panel.classList.add('hidden');
            overlay.classList.add('hidden');
            document.body.classList.remove('quick-view-open');
            if (_triggerEl) { _triggerEl.focus(); _triggerEl = null; }
        };

        overlay.addEventListener('click', function (e) {
            if (e.target.closest('[data-fh-qv-close]') && !overlay.classList.contains('hidden')) close();
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close();
        });

        panel.addEventListener('keydown', function (e) {
            if (e.key !== 'Tab') return;
            const focusable = [...panel.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),summary')]
                .filter(el => el.getClientRects().length);
            const first = focusable[0], last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
        var open = function (triggerEl) {
            _triggerEl = triggerEl || null;
            panel.classList.remove('hidden');
            overlay.classList.remove('hidden');
            document.body.classList.add('quick-view-open');
            closeBtn.focus();
        };
        farmaciaOverlayMount = { overlay: overlay, panel: panel, content: content, title: title, subtitle: subtitle, close: close, open: open };
        return farmaciaOverlayMount;
    }

    function ensureOverlay() {
        return farmaciaOverlayMount || createOverlay();
    }

    function contextFromPatient(patient, entrada) {
        return {
            cip: patient.cip,
            servicio: patient.servicioSlug || patient.servicio,
            patologia: patient.patologia,
            entrada: entrada || ''
        };
    }

    function actionDefinitions(patient) {
        if (patient.estado === 'pending' || patient.estado === 'denied' || patient.estado === 'not_recorded') {
            return [
                { label: 'Validaci\u00f3n', icon: 'fa-check-double', href: 'farmacia_validacion.html', entrada: 'validacion', cls: 'btn-primary' },
                { label: 'Panel', icon: 'fa-user-circle', href: 'farmacia_dashboard_paciente.html', entrada: 'dashboard', cls: 'btn-secondary' }
            ];
        }
        if (patient.estado === 'validated') {
            return [
                { label: 'Primera Visita', icon: 'fa-plus-circle', href: 'farmacia_primera_visita.html', entrada: 'primera_visita', cls: 'btn-primary' },
                { label: 'Panel', icon: 'fa-user-circle', href: 'farmacia_dashboard_paciente.html', entrada: 'dashboard', cls: 'btn-secondary' }
            ];
        }
        return [
            { label: 'Seguimiento', icon: 'fa-clipboard-list', href: 'farmacia_seguimiento.html', entrada: 'seguimiento', cls: 'btn-primary' },
            { label: 'Panel', icon: 'fa-user-circle', href: 'farmacia_dashboard_paciente.html', entrada: 'dashboard', cls: 'btn-secondary' }
        ];
    }

    function renderActions(patient, container) {
        F.clearChildren(container);
        /* Deuda 12-12 (Sil): un paciente que solo tiene validación lo dice en
           la ventana rápida. Solo se lee `estado`, no se deduce nada. */
        if (patient && patient.estado === 'validated') {
            var avisoSoloValidacion = document.createElement('p');
            avisoSoloValidacion.className = 'nx-campo__ayuda';
            avisoSoloValidacion.textContent = 'Este paciente solo tiene validación: el siguiente paso es la primera visita.';
            container.appendChild(avisoSoloValidacion);
        }
        actionDefinitions(patient).forEach(function (action) {
            var link = document.createElement('a');
            link.className = 'btn ' + action.cls;
            F.setPatientLink(link, action.href, contextFromPatient(patient, action.entrada));
            F.appendIconText(link, action.icon, action.label);
            container.appendChild(link);
        });
    }

    /* ─── Quick View visual field helpers ─── */

    var SCORE_INTERPRETATIONS = {
        // IHS4: cortes publicados (Zouboulis 2017, doi:10.1111/bjd.15748), los mismos que las leyendas del panel (#1040).
        IHS4: function (v) { return v <= 3 ? 'Leve' : v <= 10 ? 'Moderado' : 'Grave'; },
        DLQI: function (v) { return globalThis.NexusCuestionarios.dlqi.tramoDemo(v)?.text || ''; },
        DAS28: function (v) {
            var rule = window.HubTools.dashboard.activityCutoffs.das28.bands;
            var level = rule.level(v);
            return level === null ? '' : rule.labels[level];
        },
        HAQ: function () { return 'Función física'; }
    };

    function knownScoreInterpretation(name, val) {
        var num = parseFloat(val);
        if (isNaN(num)) return '';
        var fn = SCORE_INTERPRETATIONS[name];
        return fn ? fn(num) : '';
    }

    function parseScores(str) {
        var out = [];
        if (!str || str === '\u2014') return out;
        var known = ['IHS4', 'DLQI', 'DAS28', 'HAQ'];
        for (var ki = 0; ki < known.length; ki++) {
            var name = known[ki];
            var escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            var re = new RegExp(escaped + '\\s*(?:demo)?:?\\s*(\\d+(?:\\.\\d+)?)(?:\\s*\u2192\\s*(\\d+(?:\\.\\d+)?))?', 'i');
            var m = str.match(re);
            if (m) {
                var val = m[2] || m[1];
                var interp = knownScoreInterpretation(name, val);
                out.push({ name: name, value: val, interpretation: interp });
            }
        }
        return out;
    }

    function parseAdherencia(str) {
        if (!str || str === '\u2014') return { value: '\u2014', interpretation: 'Sin registro' };
        var morisky = str.match(/Morisky[^:]*:\s*(\d+\/\d+)/i);
        if (morisky) return { value: morisky[1], interpretation: 'Alta' };
        if (/alta/i.test(str)) return { value: str, interpretation: 'Alta' };
        if (/media/i.test(str)) return { value: str, interpretation: 'Media' };
        if (/baja/i.test(str)) return { value: str, interpretation: 'Baja' };
        if (/sin registro/i.test(str)) return { value: '\u2014', interpretation: 'Sin registro' };
        return { value: str, interpretation: '' };
    }

    function parseProms(str) {
        var out = [];
        if (!str || str === '\u2014') return out;
        if (/basal pendiente/i.test(str) || /sin registro/i.test(str)) {
            out.push({ name: 'PROMs demo / último valor', value: 'Basal pendiente', interpretation: 'No disponible' });
            return out;
        }
        var dlqi = str.match(/DLQI\s*(\d+)/i);
        if (dlqi) {
            out.push({ name: 'DLQI demo / último valor', value: dlqi[1], interpretation: knownScoreInterpretation('DLQI', dlqi[1]) });
        }
        var eva = str.match(/EVA\s*(picor|dolor)?\s*(\d+)\/10/i);
        if (eva) {
            var evaVal = parseInt(eva[2]);
            var evaName = 'EVA' + (eva[1] ? ' ' + eva[1] : '');
            var evaInterp = isNaN(evaVal) ? '' : evaVal <= 3 ? 'Leve' : evaVal <= 6 ? 'Moderado' : 'Grave';
            out.push({ name: evaName, value: eva[2] + '/10', interpretation: evaInterp });
        }
        var haq = str.match(/HAQ\s*(\d+(?:\.\d+)?)/i);
        if (haq) {
            out.push({ name: 'HAQ', value: haq[1], interpretation: knownScoreInterpretation('HAQ', haq[1]) });
        }
        return out;
    }

    function createScoreChip(score) {
        var chip = document.createElement('div');
        chip.className = 'fh-qv-score-chip';
        var nameEl = document.createElement('span');
        nameEl.className = 'fh-qv-score-chip__name';
        nameEl.textContent = score.name;
        var valueEl = document.createElement('span');
        valueEl.className = 'fh-qv-score-chip__value';
        valueEl.textContent = score.value;
        chip.append(nameEl, valueEl);
        if (score.interpretation) {
            var interpEl = document.createElement('span');
            interpEl.className = 'fh-qv-score-chip__interp';
            interpEl.textContent = score.interpretation;
            chip.appendChild(interpEl);
        }
        return chip;
    }

    function createAdherenciaChip(adh) {
        var chip = document.createElement('div');
        chip.className = 'fh-qv-score-chip';
        var nameEl = document.createElement('span');
        nameEl.className = 'fh-qv-score-chip__name';
        nameEl.textContent = 'Adherencia';
        var valueEl = document.createElement('span');
        valueEl.className = 'fh-qv-score-chip__value';
        valueEl.textContent = adh.value;
        chip.append(nameEl, valueEl);
        if (adh.interpretation) {
            var interpEl = document.createElement('span');
            interpEl.className = 'fh-qv-score-chip__interp';
            interpEl.textContent = adh.interpretation;
            chip.appendChild(interpEl);
        }
        return chip;
    }

    function createPromCard(prom) {
        var card = document.createElement('div');
        card.className = 'fh-qv-score-chip';
        var nameEl = document.createElement('span');
        nameEl.className = 'fh-qv-score-chip__name';
        nameEl.textContent = prom.name;
        var valueEl = document.createElement('span');
        valueEl.className = 'fh-qv-score-chip__value';
        valueEl.textContent = prom.value;
        card.append(nameEl, valueEl);
        if (prom.interpretation) {
            var interpEl = document.createElement('span');
            interpEl.className = 'fh-qv-score-chip__interp';
            interpEl.textContent = prom.interpretation;
            card.appendChild(interpEl);
        }
        return card;
    }

    function createRawPromsGroup(proms) {
        var wrapper = document.createElement('div');
        wrapper.className = 'fh-qv-farmaco-field fh-qv-span-full';
        wrapper.setAttribute('data-fh-qv-raw-proms', '');
        var label = document.createElement('span');
        label.className = 'info-field__label';
        label.textContent = 'PROMs Farmacia registrados';
        wrapper.appendChild(label);
        var group = document.createElement('div');
        group.className = 'fh-qv-farmaco-group';
        (Array.isArray(proms) ? proms : []).forEach(function (prom) {
            if (!prom || typeof prom !== 'object'
                || !Object.prototype.hasOwnProperty.call(prom, 'tipo_prom')
                || prom.tipo_prom === null || prom.tipo_prom === undefined) return;
            var hasValue = Object.prototype.hasOwnProperty.call(prom, 'valor');
            var valueType = typeof prom.valor;
            var value = hasValue && (valueType === 'string' || valueType === 'number' || valueType === 'boolean')
                ? String(prom.valor) : 'No registrado';
            var hasDate = Object.prototype.hasOwnProperty.call(prom, 'fecha')
                && prom.fecha !== null && prom.fecha !== undefined && String(prom.fecha).trim() !== '';
            group.appendChild(createPromCard({
                name: String(prom.tipo_prom),
                value: prom.texto || value,
                interpretation: prom.contexto || (hasDate ? String(prom.fecha) : '')
            }));
        });
        wrapper.appendChild(group);
        return wrapper;
    }

    function createFarmacoGroup(patient) {
        var wrapper = document.createElement('div');
        wrapper.className = 'fh-qv-farmaco-field fh-qv-span-full';
        var label = document.createElement('span');
        label.className = 'info-field__label';
        label.textContent = 'F\u00e1rmaco / Dosis / Pauta';
        wrapper.appendChild(label);
        var group = document.createElement('div');
        group.className = 'fh-qv-farmaco-group';
        function miniCard(lbl, val) {
            var c = document.createElement('div');
            c.className = 'fh-qv-farmaco-chip';
            var l = document.createElement('span');
            l.className = 'fh-qv-farmaco-chip__label';
            l.textContent = lbl;
            var v = document.createElement('span');
            v.className = 'fh-qv-farmaco-chip__value';
            v.textContent = val || '\u2014';
            c.append(l, v);
            return c;
        }
        group.appendChild(miniCard('F\u00e1rmaco', patient.farmaco));
        group.appendChild(miniCard('Dosis', patient.dosis));
        group.appendChild(miniCard('Pauta', patient.pauta));
        wrapper.appendChild(group);
        return wrapper;
    }

    function createEaQuickViewField(patient) {
        var ea = patient.ea_episodes;
        var status = ea && typeof ea === 'object' ? ea.status : null;
        var farmaciaEaScreenModel = window.HubTools && window.HubTools.farmaciaEaScreenModel;
        if (status === 'ok' && farmaciaEaScreenModel && typeof farmaciaEaScreenModel.quickView === 'function') {
            var view = null;
            try {
                view = farmaciaEaScreenModel.quickView(ea.model);
            } catch (problem) {
                view = null;
            }
            if (view && view.ok === true && Array.isArray(view.lines)) {
                var wrapper = document.createElement('div');
                wrapper.className = 'fh-qv-farmaco-field fh-qv-span-full';
                wrapper.setAttribute('data-fh-qv-ea', '');
                var title = typeof view.title === 'string' ? view.title : '';
                var label = document.createElement('span');
                label.className = 'info-field__label';
                label.textContent = title;
                label.title = title;
                wrapper.appendChild(label);
                view.lines.forEach(function (line) {
                    var value = document.createElement('span');
                    value.className = 'info-field__value';
                    value.textContent = String(line);
                    wrapper.appendChild(value);
                });
                return wrapper;
            }
        }
        if (status === 'error') {
            return F.createField('Efectos adversos', 'No se pudieron leer los registros de EA');
        }
        return F.createField('Efectos adversos', patient.efectosAdversos);
    }

    function renderFhQuickViewFields(grid, patient) {
        F.clearChildren(grid);
        function heading(text) {
            const h = document.createElement('h3');
            h.textContent = text;
            grid.appendChild(h);
        }
        heading('Solicitud y tratamiento');
        if (patient.__farmaciaRawPatient) {
            var request = patient.solicitud || {};
            var validation = patient.validacion || {};
            grid.appendChild(F.createField('Última solicitud FH', patient.ultimaSolicitud));
            grid.appendChild(F.createField('Tratamiento solicitado', request.requested_drug_name));
            grid.appendChild(F.createField('Resultado de validación', validation.validation_result));
            grid.appendChild(F.createField('Tratamiento validado', validation.validated_drug_name));
            grid.appendChild(F.createField('Tratamiento actual', (patient.lineasActivas || []).map(window.FarmaciaResumenPaciente.lineText).join(' · ') || patient.lineaActiva?.nombre_linea));
            grid.appendChild(F.createField('Líneas activas explícitas', Array.isArray(patient.lineasActivas) ? String(patient.lineasActivas.length) : null));
            heading('Última valoración');
            grid.appendChild(F.createField('Última adherencia', patient.adherencia));
            grid.appendChild(createEaQuickViewField(patient));
            grid.appendChild(createRawPromsGroup(patient.proms_consulta || patient.proms));
            grid.appendChild(window.FarmaciaResumenPaciente.createChecksVisualBlock(patient));
            return;
        }
        grid.appendChild(F.createField('\u00daltima solicitud FH', patient.ultimaSolicitud));
        grid.appendChild(F.createField('Tratamiento solicitado',patient.solicitud?.requested_drug_name || 'No registrado'));
        grid.appendChild(F.createField('Tratamiento validado',patient.validacion?.validated_drug_name || 'No registrado'));
        grid.appendChild(createFarmacoGroup(patient));
        heading('Última valoración');
        var scores = parseScores(patient.scores);
        var proms = parseProms(patient.proms);
        for (var si = 0; si < scores.length; si++) {
            if (proms.some(p => p.name.split(' demo')[0] === scores[si].name && p.value === scores[si].value)) continue;
            grid.appendChild(createScoreChip(scores[si]));
        }
        grid.appendChild(createAdherenciaChip(parseAdherencia(patient.adherencia)));
        grid.appendChild(F.createField('Efectos adversos', patient.efectosAdversos));
        for (var pi = 0; pi < proms.length; pi++) {
            grid.appendChild(createPromCard(proms[pi]));
        }
        grid.appendChild(window.FarmaciaResumenPaciente.createChecksVisualBlock(patient));
    }

    function renderPatientView(patient) {
        var mount = ensureOverlay();
        F.clearChildren(mount.content);

        var card = document.createElement('div');
        card.className = 'fh-overlay-card';

        var summary = document.createElement('div');
        summary.className = 'fh-overlay-card__summary';

        var avatar = document.createElement('div');
        avatar.className = 'patient-avatar';
        var avatarIcon = document.createElement('i');
        avatarIcon.className = 'fas fa-user';
        avatarIcon.setAttribute('aria-hidden', 'true');
        avatar.appendChild(avatarIcon);

        var info = document.createElement('div');
        info.className = 'fh-overlay-card__info';

        var idBadge = document.createElement('div');
        idBadge.className = 'patient-id-badge';
        idBadge.textContent = patient.__farmaciaRawPatient ? 'Paciente actual' : 'Paciente demo';

        var nameEl = document.createElement('h3');
        nameEl.className = 'patient-name';
        nameEl.textContent = patient.nombre || 'Paciente actual';

        var meta = document.createElement('div');
        meta.className = 'patient-meta';

        function metaSpan(iconClass, text) {
            var span = document.createElement('span');
            var icon = document.createElement('i');
            icon.className = 'fas ' + iconClass;
            icon.setAttribute('aria-hidden', 'true');
            span.appendChild(icon);
            span.appendChild(document.createTextNode(' ' + text));
            return span;
        }
        meta.appendChild(metaSpan('fa-stethoscope', patient.patologia));
        meta.appendChild(metaSpan('fa-hospital', patient.servicio));
        if (patient.ultimaVisita) meta.appendChild(metaSpan('fa-calendar-alt', '\u00daltima visita cl\u00ednica: ' + patient.ultimaVisita));
        if (patient.edad) meta.appendChild(metaSpan('fa-birthday-cake', patient.edad + ' a\u00f1os'));
        if (patient.sexo) meta.appendChild(metaSpan('fa-venus-mars', patient.sexo));

        info.append(idBadge, nameEl, meta);

        var statusSpan = document.createElement('span');
        statusSpan.className = F.statusClass(patient.estado);
        statusSpan.textContent = patient.estadoLabel;

        summary.append(avatar, info, statusSpan);
        card.appendChild(summary);
        mount.panel.querySelector('.fh-overlay-card')?.remove();
        mount.panel.querySelector('.results-header').appendChild(card);
        mount.content.scrollTop = 0;

        var grid = document.createElement('div');
        grid.className = 'info-grid';
        grid.id = 'fhQvGrid';
        mount.content.appendChild(grid);

        var renovacionesDiv = document.createElement('div');
        renovacionesDiv.id = 'fhQvRenovaciones';
        renovacionesDiv.className = 'fh-qv-renovaciones';
        mount.content.insertBefore(renovacionesDiv, grid);
        if (window.FarmaciaAvisoRenovacion) window.FarmaciaAvisoRenovacion.pintar(renovacionesDiv, patient.cip);

        var actionsDiv = document.createElement('div');
        actionsDiv.id = 'fhQvActions';
        actionsDiv.className = 'fh-overlay-card__actions';
        mount.panel.querySelector('#fhQvActions')?.remove();
        mount.panel.appendChild(actionsDiv);

        mount.title.textContent = 'Farmacia · Vista rápida';
        mount.subtitle.textContent = patient.cip;

        renderFhQuickViewFields(document.getElementById('fhQvGrid'), patient);
        renderActions(patient, document.getElementById('fhQvActions'));

        var guidedPanel = document.getElementById('guidedIntakePanel');
        if (guidedPanel) guidedPanel.classList.add('hidden');
        var mainEl = document.querySelector('main.nx-marco__contenido');
        if (mainEl) mainEl.classList.remove('fh-intake-active');
        var trigger = document.getElementById('fhVistaRapida') || document.getElementById('fhSearchBtn');
        const other = document.createElement('button');
        other.className = 'nx-boton nx-boton--discreto';
        other.type = 'button';
        other.textContent = 'Buscar otro paciente';
        other.onclick = () => {
            mount.close();
            const field = document.getElementById('fhCipInput') || document.getElementById('patientSearch');
            field?.focus();
            field?.select();
        };
        actionsDiv.prepend(other);
        mount.open(trigger);
    }

    function showGuidedIntake(cip) {
        if (farmaciaOverlayMount) {
            farmaciaOverlayMount.close();
        }
        F.setText('guidedCip', cip);
        document.getElementById('guidedIntakePanel').classList.remove('hidden');
        var mainEl = document.querySelector('main.nx-marco__contenido');
        if (mainEl) mainEl.classList.add('fh-intake-active');
    }

    function setSearchStatus(message) {
        var status = document.getElementById('fhSearchStatus');
        if (status) status.textContent = message || '';
    }

    // Search/selection migrated to the async patient-read facade (#428 WU-B, Addendum C). When the
    // facade CANNOT be constructed (no data port / missing modules / it throws) the sanctioned V1
    // coexistence path runs the exact pre-migration body below, because the `cip` hand-off/restore
    // on DOMContentLoaded has no data port. When a facade EXISTS the async path owns the behaviour:
    // only an `ok` selection touches the runtime and the Quick View; `ambiguous`/`unavailable`/
    // `error` surface a status message and never fall back to legacy population; a superseded
    // result renders nothing; `not_found` keeps today's branch exactly.
    var searchPending = 0;

    function setSearchPending(pending) {
        searchPending = pending ? searchPending + 1 : Math.max(0, searchPending - 1);
        var button = document.getElementById('fhSearchBtn');
        if (button) button.disabled = searchPending > 0;
    }

    function applySearchResult(runtime, cip, result) {
        if (!result || typeof result !== 'object') {
            setSearchStatus('No se pudo completar la búsqueda. Inténtelo de nuevo.');
            return;
        }
        if (result.superseded === true) return;
        if (result.state === 'ok' && result.selected === true) {
            var selected = seamCipPatient(cip) || result.patient;
            if (result.previousCip && String(result.previousCip).toUpperCase() !== String(cip).toUpperCase()
                && window.FarmaciaDataImports && typeof window.FarmaciaDataImports.clearTransientPatientImports === 'function') {
                window.FarmaciaDataImports.clearTransientPatientImports();
                renderEnfermeriaBoard();
                renderInicioResumen();
            }
            runtime.enrichCurrentPatient(selected);
            setSearchStatus('Paciente encontrado.');
            renderPatientView(seamCipPatient(cip) || selected);
            return;
        }
        if (result.state === 'ambiguous') {
            setSearchStatus('Identificador ambiguo entre varios sistemas. No se ha seleccionado ningún paciente.');
            return;
        }
        if (result.state === 'unavailable' || result.state === 'error') {
            setSearchStatus('No se pudo recuperar el paciente. Inténtelo de nuevo.');
            return;
        }
        if (result.state === 'not_found') {
            var patient = seamCipPatient(cip);
            if (patient) {
                setSearchStatus('Paciente encontrado.');
                renderPatientView(patient);
            } else {
                setSearchStatus('Paciente no encontrado.');
                showGuidedIntake(cip);
            }
        }
    }

    // Published seam sync CIP read (F4.3): same coexistence lookup the legacy
    // alias performed, consumed through the published application read op. Used
    // only inside the synchronous result-application paths of the guarded
    // in-page CIP search, whose interaction contract is genuinely synchronous.
    function seamCipPatient(cip) {
        var resolved = F.readPatientByCipSync(cip);
        return resolved && resolved.patient ? resolved.patient : null;
    }

    // Exact pre-migration `search()` body. Used only when no usable facade exists; it traverses
    // no population because the data port is absent in that situation.
    function runLegacySearch(cip) {
        var runtime = window.FarmaciaPatientFlowRuntime;
        var result = runtime && typeof runtime.selectByCip === 'function' ? runtime.selectByCip(cip) : { status: 'unavailable' };
        if (result.status === 'ambiguous') {
            setSearchStatus('Identificador ambiguo entre varios sistemas. No se ha seleccionado ningún paciente.');
            return;
        }
        if (result.status === 'pending_changes') {
            var discard = (window.NexusConfirmarDescarte ? window.NexusConfirmarDescarte() : window.confirm('Hay cambios no exportados del paciente actual.\n¿Desea descartarlos y cambiar de paciente?'));
            if (!discard) {
                setSearchStatus('Cambio de paciente cancelado.');
                return;
            }
            result = runtime.selectByCip(cip, { discardPendingChanges: true });
        }
        if (result.status === 'selected') {
            var selected = seamCipPatient(cip) || result.patient;
            if (result.previousCip && String(result.previousCip).toUpperCase() !== String(cip).toUpperCase()
                && window.FarmaciaDataImports && typeof window.FarmaciaDataImports.clearTransientPatientImports === 'function') {
                window.FarmaciaDataImports.clearTransientPatientImports();
                renderEnfermeriaBoard();
                renderInicioResumen();
            }
            runtime.enrichCurrentPatient(selected);
            setSearchStatus('Paciente encontrado.');
            renderPatientView(seamCipPatient(cip) || selected);
            return;
        }
        var patient = seamCipPatient(cip);
        if (patient) {
            setSearchStatus('Paciente encontrado.');
            renderPatientView(patient);
        } else {
            setSearchStatus('Paciente no encontrado.');
            showGuidedIntake(cip);
        }
    }

    async function search() {
        var cip = document.getElementById('fhCipInput').value.trim();
        if (!cip) return;
        var runtime = window.FarmaciaPatientFlowRuntime;
        var facade = null;
        try {
            facade = runtime && typeof runtime.createPatientReadFacade === 'function'
                ? runtime.createPatientReadFacade()
                : null;
        } catch (error) {
            facade = null;
        }
        if (!facade || typeof facade.selectPatientByValue !== 'function') {
            runLegacySearch(cip);
            return;
        }
        setSearchPending(true);
        setSearchStatus('Buscando paciente...');
        var result = null;
        try {
            result = await facade.selectPatientByValue(cip);
            if (result && result.state === 'ok' && result.pendingChanges === true) {
                var discard = (window.NexusConfirmarDescarte ? window.NexusConfirmarDescarte() : window.confirm('Hay cambios no exportados del paciente actual.\n¿Desea descartarlos y cambiar de paciente?'));
                if (!discard) {
                    setSearchStatus('Cambio de paciente cancelado.');
                    return;
                }
                setSearchStatus('Buscando paciente...');
                result = await facade.selectPatientByValue(cip, { discardPendingChanges: true });
            }
        } catch (error) {
            result = { state: 'error' };
        } finally {
            setSearchPending(false);
        }
        applySearchResult(runtime, cip, result);
    }

    function initGuidedIntake() {
        var servicio = document.getElementById('fhAltaServicio');
        var patologia = document.getElementById('fhAltaPatologia');
        servicio.addEventListener('change', function () {
            F.populateSelect(patologia, F.patologiaPorServicio[servicio.value] || [], 'Seleccionar...');
            patologia.disabled = !servicio.value;
        });
        document.getElementById('fhAltaCancelar').addEventListener('click', function () {
            document.getElementById('guidedIntakePanel').classList.add('hidden');
            var mainEl = document.querySelector('main.nx-marco__contenido');
            if (mainEl) mainEl.classList.remove('fh-intake-active');
        });
        document.getElementById('fhAltaAcceder').addEventListener('click', function (event) {
            event.preventDefault();
            var punto = document.getElementById('fhAltaPuntoEntrada').value;
            var cip = document.getElementById('guidedCip').textContent.trim();
            var servicioOption = servicio.selectedOptions && servicio.selectedOptions[0];
            var servicioLabel = servicioOption ? servicioOption.textContent.trim() : '';
            var destinos = {
                validacion: 'farmacia_validacion.html',
                primera_visita: 'farmacia_primera_visita.html',
                seguimiento: 'farmacia_seguimiento.html'
            };
            if (!punto || !destinos[punto]) {
                window.alert('Seleccione un circuito de entrada para continuar.');
                return;
            }
            if (!cip || !servicio.value || !patologia.value) {
                window.alert('Complete CIP, servicio origen y patolog\u00eda/indicaci\u00f3n para continuar.');
                return;
            }
            var currentParams = new URLSearchParams(window.location.search);
            /* #714 tramo 1: el paciente va al puntero de sessionStorage, no a la URL. */
            F.goToPatient(destinos[punto], {
                cip: cip,
                servicio: servicioLabel,
                patologia: patologia.value,
                entrada: currentParams.get('entrada') || punto
            }, { destino: punto });
        });
    }


    function textOrDash(value) {
        return value === null || value === undefined || String(value).trim() === '' ? '—' : String(value).trim();
    }

    function buildPendingMeta(iconClass, text) {
        var row = document.createElement('div');
        row.className = 'pending-validation-card__meta';
        var icon = document.createElement('i');
        icon.className = 'fas ' + iconClass;
        icon.setAttribute('aria-hidden', 'true');
        row.appendChild(icon);
        row.appendChild(document.createTextNode(' ' + text));
        return row;
    }

    /* ── Board de solicitudes Enfermería WO8.1c.8 ────────────────── */

    /* Issue #367 (N3): grupos de reconciliación por solicitud_id. Reutilizan
       el patrón de grupos/badges existente; no es un rediseño general. */
    var ENFERMERIA_GROUP_CONFIG = {
        ok_farmacia: { label: 'Listos para validación', icon: 'fa-check-circle', cls: 'enf-group--ok' },
        listo_para_citar: { label: 'Listo para citar', icon: 'fa-check-double', cls: 'enf-group--ok' },
        denegado: { label: 'Validación denegada · No citar', icon: 'fa-ban', cls: 'enf-group--blocked' },
        conflicto: { label: 'Conflicto de reconciliación', icon: 'fa-exclamation-circle', cls: 'enf-group--blocked' },
        en_vigilancia: { label: 'En vigilancia prebiológica', icon: 'fa-hourglass-half', cls: 'enf-group--vigilance' },
        bloqueado: { label: 'Bloqueados', icon: 'fa-exclamation-triangle', cls: 'enf-group--blocked' },
        sin_clasificar: { label: 'Estado pendiente de clasificación', icon: 'fa-question-circle', cls: '' }
    };

    const classifyEnfermeriaState = F.classifyEnfermeriaState;

    /**
     * Construye una tarjeta clínica para Enfermería reutilizando el
     * patrón DOM/clases de pending-validation-card (tarjeta bonita existente).
     */
    function renderEnfermeriaAsPendingCard(patient, groupKey) {
        var card = document.createElement('article');
        card.className = 'pending-validation-card';
        card.setAttribute('data-enf-cip', patient.cip);
        card.setAttribute('data-enf-estado', groupKey);
        if (patient.solicitud_id) {
            card.setAttribute('data-enf-solicitud', patient.solicitud_id);
        }

        // Header: CIP + nombre + badge estado
        var header = document.createElement('div');
        header.className = 'pending-validation-card__header';
        var titleWrap = document.createElement('div');
        titleWrap.className = 'pending-validation-card__title-wrap';
        var title = document.createElement('h3');
        title.className = 'pending-validation-card__title';
        title.textContent = textOrDash(patient.cip);
        var subtitle = document.createElement('p');
        subtitle.className = 'pending-validation-card__subtitle';
        subtitle.textContent = textOrDash(patient.nombre || patient.paciente_nombre);
        titleWrap.append(title, subtitle);
        /* Issue #367: badge por resolución reconciliada, reutilizando las
           clases de badge existentes (ok verde positivo / blocked rojo). */
        var resolvedBadge = groupKey === 'listo_para_citar'
            ? { cls: 'ok', text: ENFERMERIA_GROUP_CONFIG.listo_para_citar.label }
            : groupKey === 'denegado'
                ? { cls: 'blocked', text: ENFERMERIA_GROUP_CONFIG.denegado.label }
                : groupKey === 'conflicto'
                    ? { cls: 'blocked', text: ENFERMERIA_GROUP_CONFIG.conflicto.label }
                    : null;
        var badge = document.createElement('span');
        badge.className = 'status-badge status-badge--' + (resolvedBadge ? resolvedBadge.cls : (groupKey === 'ok_farmacia' ? 'ok' : groupKey === 'bloqueado' ? 'blocked' : groupKey === 'en_vigilancia' ? 'vigilance' : 'pending'));
        badge.textContent = resolvedBadge ? resolvedBadge.text : (groupKey === 'sin_clasificar'
            ? ENFERMERIA_GROUP_CONFIG.sin_clasificar.label
            : (patient.estadoLabel || patient.estado_prebiologico_enfermeria || '—'));
        header.append(titleWrap, badge);
        card.appendChild(header);

        // Body: meta rows con iconos
        var body = document.createElement('div');
        body.className = 'pending-validation-card__body';
        body.appendChild(buildPendingMeta('fa-hospital', 'Servicio: ' + textOrDash(patient.servicio || patient.servicio_origen)));
        body.appendChild(buildPendingMeta('fa-stethoscope', 'Patología: ' + textOrDash(patient.patologia || patient.patologia_indicacion)));
        body.appendChild(buildPendingMeta('fa-pills', 'Fármaco: ' + textOrDash(patient.farmaco || patient.farmaco_solicitado)));
        body.appendChild(buildPendingMeta('fa-database', 'Origen: Excel Enfermería'));
        if (patient.fecha_ok_farmacia) {
            body.appendChild(buildPendingMeta('fa-calendar-check', 'Fecha OK Farmacia: ' + patient.fecha_ok_farmacia));
        }
        /* Issue #367: identidad técnica visible y resolución de reconciliación
           con detalles explícitos (terminales FH leídos del Excel Farmacia). */
        if (patient.solicitud_id) {
            body.appendChild(buildPendingMeta('fa-fingerprint', 'solicitud_id: ' + patient.solicitud_id));
        }
        var rec = patient.reconciliacion_fh;
        if (rec && rec.reconciliable && rec.estado === 'READY_TO_CITE') {
            body.appendChild(buildPendingMeta('fa-check-double', 'Validación FH: ' + rec.terminales.join(' + ') + ' · ' + rec.solicitud_id));
        } else if (rec && rec.reconciliable && rec.estado === 'DENIED_DO_NOT_CITE') {
            body.appendChild(buildPendingMeta('fa-ban', 'Validación FH denegada · No citar · ' + rec.solicitud_id));
        } else if (rec && rec.reconciliable && rec.estado === 'RECONCILIATION_CONFLICT') {
            body.appendChild(buildPendingMeta('fa-exclamation-circle', 'Terminales incompatibles: ' + rec.terminales.join(' + ') + ' · ' + rec.solicitud_id + ' · No accionable'));
        }
        if (rec && rec.inconsistencia) {
            body.appendChild(buildPendingMeta('fa-exclamation-triangle', 'Incidencia de reconciliación: validación FH terminal con Enfermería no OK FARMACIA · No accionable'));
        }
        card.appendChild(body);

        // Badges prebiológicos
        var badges = F.getEnfermeriaBadges(patient);
        if (badges.length > 0) {
            var badgesContainer = document.createElement('div');
            badgesContainer.className = 'pending-validation-card__prebio-chips';
            for (var bi = 0; bi < badges.length; bi++) {
                var chip = document.createElement('span');
                chip.className = 'prebio-chip status-' + badges[bi].status;
                chip.textContent = badges[bi].label + ': ' + badges[bi].display;
                badgesContainer.appendChild(chip);
            }
            card.appendChild(badgesContainer);
        }

        // Observación
        if (patient.observaciones_prebiologico) {
            var obsRow = document.createElement('div');
            obsRow.className = 'pending-validation-card__meta';
            obsRow.style.fontStyle = 'italic';
            obsRow.textContent = 'Observación: ' + patient.observaciones_prebiologico;
            card.appendChild(obsRow);
        }

        // ── Detail panel: todos los ítems prebiológicos ────────────
        var detailPanel = document.createElement('div');
        detailPanel.className = 'enfermeria-detail-panel';
        /* Issue #367: el id usa la identidad de la solicitud para no colisionar
           cuando la misma CIP tiene varias solicitudes. */
        detailPanel.id = 'enfDetail_' + (patient.solicitud_id || patient.cip || '0');

        var detailTitle = document.createElement('h4');
        detailTitle.className = 'enfermeria-detail-panel__title';
        detailTitle.textContent = 'Detalle prebiológico Enfermería';
        detailPanel.appendChild(detailTitle);

        var detailGrid = document.createElement('div');
        detailGrid.className = 'enfermeria-detail-panel__grid';

        var enfFields = [
            { key: 'analitica_estado', label: 'Analítica' },
            { key: 'mantoux_estado', label: 'Mantoux' },
            { key: 'igra_estado', label: 'IGRA' },
            { key: 'vhb_estado', label: 'VHB' },
            { key: 'vhc_estado', label: 'VHC' },
            { key: 'vih_estado', label: 'VIH' },
            { key: 'medicina_preventiva_estado', label: 'Med. Preventiva' }
        ];
        for (var fi = 0; fi < enfFields.length; fi++) {
            var rawVal = patient[enfFields[fi].key];
            var displayVal = rawVal ? String(rawVal).trim() : '—';
            var normalized = F.normalizeEnfermeriaFieldValue ? F.normalizeEnfermeriaFieldValue(rawVal) : displayVal;
            var item = document.createElement('div');
            item.className = 'enfermeria-detail-panel__item';
            var labelSpan = document.createElement('span');
            labelSpan.className = 'enfermeria-detail-panel__item-label';
            labelSpan.textContent = enfFields[fi].label;
            var valueSpan = document.createElement('span');
            valueSpan.className = 'enfermeria-detail-panel__item-value';
            valueSpan.textContent = normalized;
            item.append(labelSpan, valueSpan);
            detailGrid.appendChild(item);
        }
        detailPanel.appendChild(detailGrid);
        card.appendChild(detailPanel);

        // ── Actions ───────────────────────────────────────────────
        var actions = document.createElement('div');
        actions.className = 'pending-validation-card__actions';
        if (groupKey === 'ok_farmacia') {
            var link = document.createElement('a');
            link.className = 'btn btn-primary';
            F.setPatientLink(link, 'farmacia_validacion.html', {
                cip: patient.cip,
                servicio: patient.servicioSlug || patient.servicio || patient.servicio_origen,
                patologia: patient.patologia || patient.patologia_indicacion,
                entrada: 'validacion',
                /* Issue #367 N4: la solicitud_id exacta viaja en la URL
                   técnica para que Validación resuelva ESTA solicitud, no
                   otra del mismo CIP. */
                solicitud_id: patient.solicitud_id || ''
            });
            F.appendIconText(link, 'fa-check-double', 'Abrir validación');
            link.setAttribute('data-enf-action', 'validar');
            actions.appendChild(link);
        } else {
            var toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'btn btn-secondary';
            toggleBtn.style.cursor = 'pointer';
            toggleBtn.setAttribute('data-enf-toggle', patient.cip || '');
            if (groupKey === 'bloqueado') {
                F.appendIconText(toggleBtn, 'fa-exclamation-triangle', 'Ver bloqueantes');
            } else if (groupKey === 'sin_clasificar') {
                F.appendIconText(toggleBtn, 'fa-info-circle', 'Ver detalle');
            } else if (groupKey === 'listo_para_citar' || groupKey === 'denegado' || groupKey === 'conflicto') {
                /* Issue #367: resueltas/conflicto NO ofrecen Abrir validación
                   pendiente; solo detalles explícitos no accionables. */
                F.appendIconText(toggleBtn, 'fa-info-circle', 'Ver detalle');
            } else {
                F.appendIconText(toggleBtn, 'fa-hourglass-half', 'Ver pendientes prebiológicos');
            }
            toggleBtn.addEventListener('click', function (cip, panel) {
                return function () {
                    panel.classList.toggle('open');
                    var isOpen = panel.classList.contains('open');
                    var isResolvedGroup = groupKey === 'listo_para_citar' || groupKey === 'denegado' || groupKey === 'conflicto';
                    var btnText = groupKey === 'bloqueado'
                        ? (isOpen ? 'Ocultar bloqueantes' : 'Ver bloqueantes')
                        : (groupKey === 'sin_clasificar' || isResolvedGroup
                            ? (isOpen ? 'Ocultar detalle' : 'Ver detalle')
                            : (isOpen ? 'Ocultar detalle prebiológico' : 'Ver pendientes prebiológicos'));
                    // Update button text keeping icon
                    var icon = this.querySelector('i');
                    F.clearChildren(this);
                    if (icon) this.appendChild(icon);
                    this.appendChild(document.createTextNode(' ' + btnText));
                };
            }(patient.cip, detailPanel));
            actions.appendChild(toggleBtn);
        }
        // Dashboard siempre disponible
        var dashLink = document.createElement('a');
        dashLink.className = 'btn btn-secondary';
        F.setPatientLink(dashLink, 'farmacia_dashboard_paciente.html', {
            cip: patient.cip,
            entrada: 'dashboard'
        });
        F.appendIconText(dashLink, 'fa-user-circle', 'Panel');
        actions.appendChild(dashLink);
        card.appendChild(actions);

        return card;
    }

    function renderEnfermeriaBoard() {
        if (!F.getEnfermeriaVisiblePatients || !F.getEnfermeriaBadges) return;
        var board = document.getElementById('enfermeriaBoard');
        var cards = document.getElementById('enfermeriaBoardCards');
        var empty = document.getElementById('enfermeriaBoardEmpty');
        var count = document.getElementById('enfermeriaBoardCount');
        if (!board || !cards || !empty || !count) return;

        var patients = F.getEnfermeriaVisiblePatients();
        F.clearChildren(cards);
        count.textContent = String(patients.length);
        empty.classList.toggle('hidden', patients.length > 0);
        if (!patients.length) return;

        var groups = { ok_farmacia: [], listo_para_citar: [], denegado: [], conflicto: [], en_vigilancia: [], bloqueado: [], sin_clasificar: [] };
        patients.forEach(function (p) {
            groups[classifyEnfermeriaState(p)].push(p);
        });

        var order = ['ok_farmacia', 'listo_para_citar', 'denegado', 'conflicto', 'en_vigilancia', 'bloqueado', 'sin_clasificar'];
        for (var gi = 0; gi < order.length; gi++) {
            var gk = order[gi];
            var g = groups[gk];
            if (!g || !g.length) continue;
            var cfg = ENFERMERIA_GROUP_CONFIG[gk] || { label: gk, icon: 'fa-question-circle', cls: '' };

            var groupHeader = document.createElement('h3');
            groupHeader.className = 'enfermeria-group__header ' + (cfg.cls || '');
            var gIcon = document.createElement('i');
            gIcon.className = 'fas ' + cfg.icon;
            gIcon.setAttribute('aria-hidden', 'true');
            groupHeader.appendChild(gIcon);
            groupHeader.appendChild(document.createTextNode(' ' + cfg.label + ' (' + g.length + ')'));
            cards.appendChild(groupHeader);

            // Grid responsive para las tarjetas
            var grid = document.createElement('div');
            grid.className = 'enfermeria-card-grid';

            for (var pi = 0; pi < g.length; pi++) {
                var card = renderEnfermeriaAsPendingCard(g[pi], gk);
                grid.appendChild(card);
            }

            cards.appendChild(grid);
        }
    }

    /* WO #550 (issue #550) — tarjeta compacta `Solicitudes pendientes`
     * de Inicio. Reutiliza EXACTAMENTE la semantica de cola ya publicada
     * por #549 (misma union desduplicada por identidad de tray E + tray G
     * sobre la poblacion publicada, misma frontera tray-E, mismo mapeo
     * congelado total/listas/vigilancia/bloqueadas). No inventa un segundo
     * clasificador: consume classifyEnfermeriaState, la clasificacion
     * publicada de esta misma unidad. Solo escribe conteos y nunca
     * previsualizaciones de paciente/CIP dentro de la tarjeta. Sin
     * seams, cuenta ceros (nada que inventar); sin monturas, no hace
     * nada. */
    function inicioRecordIdentityKey(patient) {
        var sid = patient && patient.solicitud_id ? String(patient.solicitud_id).trim().toUpperCase() : '';
        if (sid) return 'SID:' + sid;
        return 'CIP:' + String((patient && patient.cip) || '').trim().toUpperCase();
    }

    function readInicioResumen() {
        var empty = { total: 0, listas: 0, vigilancia: 0, bloqueadas: 0 };
        if (!F || typeof F.readAvailablePatientsSync !== 'function' ||
            typeof F.readPendingValidationPatientsSync !== 'function' ||
            typeof F.getEnfermeriaVisiblePatients !== 'function') {
            return empty;
        }
        var population = F.readAvailablePatientsSync() || [];
        var trayEnfermeria = F.getEnfermeriaVisiblePatients() || [];
        var trayPending = F.readPendingValidationPatientsSync() || [];
        var trayEKeys = {};
        for (var i = 0; i < trayEnfermeria.length; i++) {
            trayEKeys[inicioRecordIdentityKey(trayEnfermeria[i])] = true;
        }
        var queueKeys = {};
        for (var key in trayEKeys) {
            if (Object.prototype.hasOwnProperty.call(trayEKeys, key)) queueKeys[key] = true;
        }
        for (var k = 0; k < trayPending.length; k++) {
            queueKeys[inicioRecordIdentityKey(trayPending[k])] = true;
        }
        var summary = { total: 0, listas: 0, vigilancia: 0, bloqueadas: 0 };
        for (var j = 0; j < population.length; j++) {
            var patient = population[j];
            if (!patient || !queueKeys[inicioRecordIdentityKey(patient)]) continue;
            summary.total += 1;
            /* Frontera tray-E en el conteo (#549 congelado): solo una
               fila tray-E alimenta las tres categorias; el resto de la
               cola cuenta solo en el total. */
            if (!trayEKeys[inicioRecordIdentityKey(patient)]) continue;
            var group = classifyEnfermeriaState(patient);
            if (group === 'ok_farmacia') summary.listas += 1;
            else if (group === 'en_vigilancia') summary.vigilancia += 1;
            else if (group === 'bloqueado') summary.bloqueadas += 1;
        }
        return summary;
    }

    function renderInicioResumen() {
        var total = document.getElementById('inicioTotalCount');
        var listas = document.getElementById('inicioListasCount');
        var vigilancia = document.getElementById('inicioVigilanciaCount');
        var bloqueadas = document.getElementById('inicioBloqueadasCount');
        if (!total || !listas || !vigilancia || !bloqueadas) return;
        var summary = readInicioResumen();
        total.textContent = String(summary.total);
        listas.textContent = String(summary.listas);
        vigilancia.textContent = String(summary.vigilancia);
        bloqueadas.textContent = String(summary.bloqueadas);
        var fila = bloqueadas.closest ? bloqueadas.closest('.inicio-status-row') : null;
        if (fila) fila.classList.toggle('inicio-status-row--cero', summary.bloqueadas === 0);
    }

    document.addEventListener('DOMContentLoaded', function () {
        const quick = document.querySelector('.farmacia-paciente--dashboard #fhVistaRapida');
        if (quick) {
            quick.addEventListener('click', async () => {
                const ctx = await F.readPatientContext({demoFallbackCip:''});
                if (ctx.patient && !ctx.patientNotFound && ctx.patient.cip === document.getElementById('patientIdBadge').textContent) renderPatientView(ctx.patient);
            });
            return;
        }
        ensureOverlay();
        var searchBtn = document.getElementById('fhSearchBtn');
        var cipInput = document.getElementById('fhCipInput');
        // Correction cycle (#476): monotonic user-intent generation guard.
        // Freshness derives purely from interaction ordering (never from
        // clinical data comparison): every supported user search or edit
        // supersedes the pending init-time read, so a late init response
        // becomes a no-op instead of overwriting the user's newer CIP or
        // launching a stale search. Programmatic value assignment does not
        // fire 'input', so the init restore cannot supersede itself.
        var userSearchIntent = 0;
        function markUserSearchIntent() { userSearchIntent += 1; }
        if (searchBtn) searchBtn.addEventListener('click', function () {
            markUserSearchIntent();
            search();
        });
        if (cipInput) {
            /* #1115: un solo buscador en toda la app. Sugerencias por CIP y,
               si el paciente tiene `nombreReal`, también por nombre (nunca por
               el relleno `nombre`). La pieza va primero: si consume el Enter
               de una sugerencia activa, el Enter escrito a mano no busca dos
               veces. */
            var buscador = window.NexusBuscadorPacientes;
            if (buscador && typeof buscador.conectarCampo === 'function' &&
                F && typeof F.getAvailablePatients === 'function') {
                var controlador = buscador.conectarCampo(cipInput, {
                    obtenerPacientes: function () {
                        return F.getAvailablePatients().filter(function (patient) {
                            return patient && patient.cip;
                        }).map(function (patient) {
                            return { id: patient.cip, nombre: patient.nombreReal || '' };
                        });
                    },
                    id: function (patient) { return patient.id; },
                    nombre: function (patient) { return patient.nombre; },
                    alElegir: function (patient) {
                        cipInput.value = String(patient.id || '');
                        markUserSearchIntent();
                        search();
                    }
                });
                document.addEventListener('farmacia:data-imported', function () { controlador.refrescar(); });
                /* Al cambiar el texto se cierra la lista: una sugerencia de la
                   consulta anterior no debe poder elegirse. */
                cipInput.addEventListener('input', function () { controlador.cerrar(); });
            }
            cipInput.addEventListener('keydown', function (event) {
                if (event.key !== 'Enter' || event.defaultPrevented) return;
                event.preventDefault();
                markUserSearchIntent();
                search();
            });
            cipInput.addEventListener('input', markUserSearchIntent);
        }
        initGuidedIntake();
        /* WO #549: el render Enfermeria se conserva como referencia del
           oraculo de paridad tools/farmacia_pendientes_queue_check.mjs
           (inyecta sus propias monturas en vm); en Inicio ya no hay
           monturas y esta llamada es un no-op. */
        renderEnfermeriaBoard();
        renderInicioResumen();
        document.addEventListener('farmacia:data-imported', function () {
            var runtime = window.FarmaciaPatientFlowRuntime;
            var current = runtime && runtime.getCurrentPatient ? runtime.getCurrentPatient() : null;
            if (current) {
                var merged = seamCipPatient(current.cip);
                if (merged) runtime.enrichCurrentPatient(merged);
            }
            renderEnfermeriaBoard();
            renderInicioResumen();
        });
        // F4.3: the published async application read operation is the init-time
        // read; only the transported CIP drives the guarded search below.
        // Correction cycle (#476): the init generation is captured before the
        // read; if a supported user interaction superseded init while the read
        // was in flight, the late response is a no-op (no input overwrite, no
        // stale search, no session/commit effect).
        var initGeneration = userSearchIntent;
        /* #714 tramo 1: la búsqueda automática (abre la ficha rápida) solo se
           lanza si se pidió: dirección antigua con ?cip=/?id= (se lee ANTES de
           que el runtime la limpie) o búsqueda lateral (aviso de un solo uso en
           sessionStorage). Volver a Inicio con un paciente puesto no la abre. */
        var legacyParams = new URLSearchParams(window.location.search);
        var searchRequested = !!(legacyParams.get('cip') || legacyParams.get('id')) || (typeof F.consumePendingSearch === 'function' && F.consumePendingSearch());
        F.readPatientContext().then(function (context) {
            if (context.cip && searchRequested && cipInput && userSearchIntent === initGeneration) {
                cipInput.value = context.cip;
                search();
            }
        });
    });
})();
