/**
 * drugAutocomplete.js — buscador de fármacos de Reuma: adaptador de la pieza
 * común `window.NexusBuscadorFarmacos` (#1114, decisión de Sil 06-12), como el
 * buscador de Farmacia: al escribir sale AL INSTANTE el catálogo publicado
 * (se empieza a leer al entrar en el campo, nunca al cargar la página) con el
 * nombre y debajo «principio activo · dosis · vía · CN»; a los 250 ms se pide
 * la AEMPS y sus filas se añaden DEBAJO sin repetir las del catálogo; si la
 * AEMPS no responde, la lista del catálogo se mantiene y se avisa (una
 * respuesta vacía de la AEMPS no avisa). La lista no se cierra con cada tecla.
 *
 * The native <select> stays in the DOM as the single value holder, so the
 * existing collection/export path (`collectTreatmentEntries`, export manager)
 * keeps working unchanged. Selecting a result writes the medicine name to that
 * select and, desde #1069, PROPONE en su misma línea la dosis y la vía que trae
 * la presentación (la vía solo si la AEMPS da una única): son propuestas
 * editables y nunca se imponen — con la regla de Farmacia
 * (`NexusBuscadorFarmacos.debeAplicarPropuesta`) solo se sobrescribe un campo
 * vacío, «—» o que sigue con la propuesta anterior. Pauta, inducción,
 * presentación, duración, línea terapéutica, cambio/asociación, renovación y
 * resultado de validación NUNCA se escriben. Dosis, vía y CN se ENSEÑAN en la
 * lista tal como vienen en la fila.
 *
 * Sin filtro por categoría: any medicine can be offered in any field. The
 * `data-drug-category` attribute may remain in the HTML but is no longer read.
 * The visible notice (`.drug-autocomplete__notice`) reports when the answer
 * came from the local catalogue fallback or when no source is available; an
 * empty AEMPS response shows no notice.
 *
 * When the common searcher module is missing the input stays disabled and no
 * option is invented.
 *
 * Namespace: HubTools.ui.initDrugAutocomplete
 */
(function () {
    'use strict';

    if (typeof HubTools === 'undefined') {
        console.error('drugAutocomplete.js: HubTools namespace no encontrado.');
        return;
    }

    HubTools.ui = HubTools.ui || {};

    var SELECTOR = '[data-drug-autocomplete="true"]';
    var WRAPPER_CLASS = 'drug-autocomplete';
    var READY_FLAG = 'drugAutocompleteReady';
    var CLEAR_LABEL = 'Sin fármaco';
    var SEARCH_MIN_QUERY_FALLBACK = 2;
    var AVISO_RESPALDO = 'Sin respuesta de la AEMPS: resultados del catálogo local.';
    var AVISO_SIN_NADA = 'Sin respuesta de la AEMPS y catálogo local no disponible.';

    /**
     * Sin filtro por categoría (decisión de Sil, 12-11): a control is usable
     * whenever the common searcher piece and the live AEMPS presentation
     * search are available. The published catalogue is the instant list and
     * the fallback when the AEMPS does not answer.
     */
    function isUsable(state) {
        return !!(window.NexusBuscadorFarmacos && typeof window.NexusBuscadorFarmacos.conectar === 'function'
            && HubTools.cimaSearch && typeof HubTools.cimaSearch.searchPresentations === 'function');
    }

    function statusText() {
        return 'Buscador de fármacos no disponible';
    }

    function statusTextFor(state) {
        if (isUsable(state)) return '';
        return statusText();
    }

    function currentLabel(state) {
        var select = state.select;
        var selected = select.options[select.selectedIndex];
        if (selected && selected.value && selected.value !== 'No') {
            return selected.textContent || selected.value;
        }
        return 'No';
    }

    /**
     * Projects the authoritative selected medicine into the visible input.
     * A field that is initialized/restored with an existing selection must show
     * its label immediately, without waiting for an incidental blur.
     */
    function syncInputToSelection(state) {
        var label = currentLabel(state);
        var shown = label === 'No' ? '' : label;
        if (state.input.value.trim() !== shown) state.input.value = shown;
    }

    /**
     * Replaces the native select value keeping exactly one option for the
     * selected medicine (plus the neutral "No"), so re-selecting or
     * re-initialising never duplicates options.
     */
    function setSelectValue(select, value) {
        var name = value === undefined || value === null ? '' : String(value).trim();
        var keep = (!name || name === 'No') ? 'No' : name;

        while (select.firstChild) select.removeChild(select.firstChild);

        var no = document.createElement('option');
        no.value = 'No';
        no.textContent = 'No';
        select.appendChild(no);

        if (keep !== 'No') {
            var opt = document.createElement('option');
            opt.value = keep;
            opt.textContent = keep;
            select.appendChild(opt);
        }

        select.value = keep;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        select.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function ensureDefaultOption(select) {
        if (select.options.length > 0) return;
        var no = document.createElement('option');
        no.value = 'No';
        no.textContent = 'No';
        select.appendChild(no);
        select.value = 'No';
    }

    // La lista va con posición fija, colocada bajo el campo: así no la recorta
    // ninguna tarjeta ni sección plegable que la contenga (overflow: hidden).
    // Si abajo no cabe y arriba sí, se abre hacia arriba.
    var todos = [];
    function placeList(state) {
        var list = state.list;
        if (list.hidden || !state.wrapper) return;
        var box = state.wrapper.getBoundingClientRect();
        var alto = Math.min(list.scrollHeight || 240, 240);
        var abajo = window.innerHeight - box.bottom - 8;
        list.style.left = box.left + 'px';
        list.style.width = box.width + 'px';
        list.style.right = 'auto';
        if (abajo < alto && box.top - 8 > abajo) {
            list.style.top = 'auto';
            list.style.bottom = (window.innerHeight - box.top + 4) + 'px';
            list.style.maxHeight = Math.min(240, box.top - 12) + 'px';
        } else {
            list.style.bottom = 'auto';
            list.style.top = (box.bottom + 4) + 'px';
            list.style.maxHeight = Math.min(240, Math.max(abajo, 120)) + 'px';
        }
    }

    function placeOpenLists() {
        for (var i = 0; i < todos.length; i++) placeList(todos[i]);
    }

    function closeList(state) {
        state.list.textContent = '';
        state.list.hidden = true;
        state.input.setAttribute('aria-expanded', 'false');
        state.results = [];
        state.activeIndex = -1;
        state.paintedKeys = [];
    }

    /**
     * The notice reports the answer source of the LAST completed search.
     * `closeList` never hides it: a new valid query updates it when it
     * resolves, and emptying the field hides it.
     */
    function hideNotice(state) {
        state.notice.hidden = true;
        state.notice.textContent = '';
        state.paintedNoticeText = null;
    }

    function showNotice(state, texto) {
        if (typeof texto === 'string' && texto.length > 0) {
            state.notice.hidden = false;
            state.notice.textContent = texto;
            state.paintedNoticeText = texto;
            return;
        }
        hideNotice(state);
    }

    function highlight(state) {
        var items = state.list.querySelectorAll('.drug-autocomplete__item');
        Array.prototype.forEach.call(items, function (item, index) {
            item.classList.toggle('is-active', index === state.activeIndex);
        });
    }

    function filaKey(fila) {
        return fila && fila.id !== undefined && fila.id !== null ? String(fila.id) : '';
    }

    function detalleTexto(fila) {
        var partes = [];
        var valores = [
            fila ? fila.principio_activo : '',
            fila ? fila.dosis : '',
            fila ? fila.via : '',
            fila && fila.codigo_nacional ? 'CN ' + fila.codigo_nacional : ''
        ];
        for (var i = 0; i < valores.length; i++) {
            var texto = valores[i] === undefined || valores[i] === null ? '' : String(valores[i]).trim();
            if (texto) partes.push(texto);
        }
        return partes.join(' · ');
    }

    function buildItem(state, fila) {
        var item = document.createElement('button');
        item.type = 'button';
        item.className = 'drug-autocomplete__item';
        item.setAttribute('role', 'option');
        item.dataset.index = String(state.list.querySelectorAll('.drug-autocomplete__item:not(.drug-autocomplete__item--clear)').length);
        item.dataset.drugId = fila.id;
        var name = document.createElement('span');
        name.className = 'drug-autocomplete__name';
        name.textContent = fila.name;
        item.appendChild(name);
        var detalle = detalleTexto(fila);
        if (detalle) {
            var detalleNode = document.createElement('span');
            detalleNode.className = 'drug-autocomplete__detalle';
            detalleNode.textContent = detalle;
            item.appendChild(detalleNode);
        }
        item.addEventListener('mousedown', function (event) { event.preventDefault(); });
        item.addEventListener('click', function () { applySelection(state, fila); });
        return item;
    }

    /**
     * Pinta la lista de la ronda: si lo nuevo conserva el prefijo ya pintado
     * (misma lista, o la misma con las filas nuevas de la AEMPS debajo) los
     * nodos ya pintados NO se recrean —un clic en curso no se pierde— y solo
     * se añaden las filas nuevas y el aviso. Si no, se vacía y se repinta.
     * Con 0 filas la lista se oculta; el aviso vive fuera de la lista.
     */
    function paint(state, filas, aviso) {
        var lista = Array.isArray(filas) ? filas : [];
        var texto = typeof aviso === 'string' ? aviso : '';
        var hasAviso = texto.length > 0;
        var clearItem = state.list.querySelector('.drug-autocomplete__item--clear');
        if (clearItem) state.list.removeChild(clearItem);

        var keys = [];
        for (var k = 0; k < lista.length; k++) keys.push(filaKey(lista[k]));

        var prefix = !clearItem && state.paintedKeys.length <= keys.length;
        if (prefix) {
            for (var c = 0; c < state.paintedKeys.length; c++) {
                if (state.paintedKeys[c] !== keys[c]) { prefix = false; break; }
            }
        }
        var avisoIgual = hasAviso
            ? (state.paintedNoticeText === texto)
            : (state.paintedNoticeText === null);
        if (prefix && keys.length === state.paintedKeys.length && avisoIgual) return;

        showNotice(state, texto);
        if (prefix) {
            for (var n = state.paintedKeys.length; n < lista.length; n++) {
                state.list.appendChild(buildItem(state, lista[n]));
            }
            state.paintedKeys = keys;
            state.results = lista.slice();
        } else {
            closeList(state);
            for (var i = 0; i < lista.length; i++) state.list.appendChild(buildItem(state, lista[i]));
            state.paintedKeys = keys;
            state.results = lista.slice();
        }
        if (lista.length === 0) {
            state.list.hidden = true;
            state.input.setAttribute('aria-expanded', 'false');
            return;
        }
        state.list.hidden = false;
        placeList(state);
        state.input.setAttribute('aria-expanded', 'true');
    }

    function renderClear(state) {
        closeList(state);
        var item = document.createElement('button');
        item.type = 'button';
        item.className = 'drug-autocomplete__item drug-autocomplete__item--clear';
        item.setAttribute('role', 'option');
        item.textContent = CLEAR_LABEL;
        item.addEventListener('mousedown', function (event) { event.preventDefault(); });
        item.addEventListener('click', function () { clearSelection(state); });
        state.list.appendChild(item);
        state.list.hidden = false;
        placeList(state);
        state.input.setAttribute('aria-expanded', 'true');
    }

    function propuestaTexto(valor) {
        return valor === undefined || valor === null ? '' : String(valor).trim();
    }

    /**
     * Propone dosis y vía de la presentación elegida (#1069) en la MISMA línea
     * del control: dosis = la de la fila; vía = la única de la AEMPS traducida
     * a las opciones del selector (sin vía o con varias, vacía). Solo en las
     * líneas del plan y del cambio (las que llevan selector de vía): los
     * tratamientos previos y de psoriasis no llevan vía y siguen escribiendo
     * solo el nombre, como hasta ahora (#1069 no los toca). Se respeta lo
     * escrito a mano: solo se sobrescribe un campo vacío, «—» o que sigue con
     * la propuesta anterior (`debeAplicarPropuesta`). Pauta e inducción no se
     * tocan nunca.
     */
    function dosisPresentacion(select, drug) {
        const valor = propuestaTexto(drug.dosis);
        if (!select.__reuAcepta || !drug.principio_activo) return valor;
        const m = valor.match(/^([\d.,]+\s*(?:mg|g|mcg|µg|microgramos|UI))\s+([^/]+)(.*)$/i);
        return m && m[2].trim().toUpperCase() === drug.principio_activo.trim().toUpperCase()
            ? m[1] + m[3] : valor;
    }

    function proponerDesdePresentacion(state, drug) {
        var controls = state.select.closest('.treatment-controls, .treatment-controls-improved');
        var buscador = window.NexusBuscadorFarmacos;
        if (!controls || !buscador || typeof buscador.debeAplicarPropuesta !== 'function'
            || typeof buscador.viaParaSelect !== 'function') return;

        var viaSelect = controls.querySelector('.treatment-via-select');
        if (!viaSelect) return;

        var campos = [
            {
                campo: controls.querySelector('.treatment-dose-input, .treatment-dose-input-improved, .dosis-input'),
                propuesta: dosisPresentacion(state.select, drug),
                eventos: ['input', 'change']
            },
            {
                campo: viaSelect,
                propuesta: buscador.viaParaSelect(drug.via),
                eventos: ['change']
            }
        ];

        campos.forEach(function (item) {
            var campo = item.campo;
            if (!campo) return;
            var anterior = campo.dataset.propuesta || '';
            if (buscador.debeAplicarPropuesta(campo.value, anterior)) {
                campo.value = item.propuesta;
                item.eventos.forEach(function (tipo) {
                    campo.dispatchEvent(new Event(tipo, { bubbles: true }));
                });
            }
            campo.dataset.propuesta = item.propuesta;
        });
    }

    // Las líneas de Reuma pueden rechazar una sustitución antes de tocar la receta.
    function aceptarSeleccion(state, drug) {
        const select = state.select;
        if (select.__reuAcepta && !select.__reuAcepta(drug)) {
            closeList(state);
            syncInputToSelection(state);
            return false;
        }
        select.__picked = drug;
        return true;
    }

    function applySelection(state, drug) {
        if (!drug || !drug.name) return;
        if (state.buscador) state.buscador.cancelar();
        if (!aceptarSeleccion(state, drug)) return;
        setSelectValue(state.select, drug.name);
        if (!state.select.__reuAcepta || (state.select.dataset.mode === 'new' && drug.nregistro)) {
            proponerDesdePresentacion(state, drug);
        }
        state.input.value = drug.name;
        closeList(state);
        state.input.focus();
    }

    function clearSelection(state) {
        if (state.buscador) state.buscador.cancelar();
        if (!aceptarSeleccion(state, null)) return;
        setSelectValue(state.select, 'No');
        state.input.value = '';
        closeList(state);
        state.input.focus();
    }

    /**
     * Conecta la pieza común #1114 para este campo: catálogo al instante,
     * AEMPS debajo sin repetir y aviso cuando la AEMPS no responde.
     */
    function crearBuscador(state) {
        if (!isUsable(state)) return null;
        return window.NexusBuscadorFarmacos.conectar({
            buscarCatalogo: function (texto) {
                return (HubTools.catalog && HubTools.catalog.isLoaded && HubTools.catalog.isLoaded()
                    && typeof HubTools.catalog.buscarConDetalle === 'function')
                    ? HubTools.catalog.buscarConDetalle(texto) : [];
            },
            catalogoListo: function () {
                return !!(HubTools.catalog && HubTools.catalog.isLoaded && HubTools.catalog.isLoaded());
            },
            cargarCatalogo: function () {
                return HubTools.catalog && HubTools.catalog.ensureLoaded
                    ? Promise.resolve(HubTools.catalog.ensureLoaded()).catch(function () { return null; })
                    : Promise.resolve(null);
            },
            buscarAemps: function (texto) {
                if (state.select.__reuAcepta) return HubTools.cimaSearch.searchPresentations(texto, { incluirPrincipio: true });
                return HubTools.cimaSearch.searchPresentations(texto);
            },
            clave: function (fila) { return fila && fila.nregistro ? fila.nregistro : ''; },
            nombre: function (fila) { return fila ? fila.name : ''; },
            avisoRespaldo: AVISO_RESPALDO,
            avisoSinNada: AVISO_SIN_NADA,
            alResultado: function (filas, aviso) {
                // Una respuesta que ya no es del texto del campo no pinta.
                if (state.input.value.trim() !== state.query) return;
                paint(state, filas, aviso);
            }
        });
    }

    function bindEvents(state) {
        state.input.addEventListener('input', function () {
            if (!isUsable(state)) return;
            var query = state.input.value.trim();
            var minQuery = (HubTools.cimaSearch && HubTools.cimaSearch.MIN_QUERY) || SEARCH_MIN_QUERY_FALLBACK;
            state.query = query;
            if (query.length < minQuery) {
                if (state.buscador) state.buscador.cancelar();
                if (!query && state.select.value && state.select.value !== 'No') {
                    renderClear(state);
                } else {
                    closeList(state);
                }
                hideNotice(state);
                return;
            }
            // La lista NO se cierra al teclear: la pieza común repinta al
            // instante el catálogo y, después, añade la AEMPS debajo.
            state.buscador.buscar(query);
        });

        state.input.addEventListener('focus', function () {
            if (!isUsable(state)) return;
            // Carga perezosa (#956): el catálogo se empieza a leer al entrar
            // en el campo, nunca al cargar la página (una sola vez por página).
            if (HubTools.catalog && typeof HubTools.catalog.ensureLoaded === 'function') {
                var carga = HubTools.catalog.ensureLoaded();
                if (carga && typeof carga.catch === 'function') carga.catch(function () {});
            }
            if (!state.input.value.trim() && state.select.value && state.select.value !== 'No') {
                renderClear(state);
            }
        });

        state.input.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                closeList(state);
                return;
            }
            if (state.list.hidden) return;
            var items = state.list.querySelectorAll('.drug-autocomplete__item');
            if (items.length === 0) return;
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                state.activeIndex = Math.min(state.activeIndex + 1, items.length - 1);
                highlight(state);
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                state.activeIndex = Math.max(state.activeIndex - 1, -1);
                highlight(state);
            } else if (event.key === 'Enter') {
                event.preventDefault();
                items[state.activeIndex >= 0 ? state.activeIndex : 0].click();
            }
        });

        state.input.addEventListener('blur', function () {
            window.setTimeout(function () {
                if (document.activeElement && state.list.contains(document.activeElement)) return;
                // Si el foco ha vuelto a la casilla en estos 150 ms, se está
                // escribiendo otra búsqueda: no cerrar ni reponer el nombre (#1146).
                if (document.activeElement === state.input) return;
                closeList(state);
                syncInputToSelection(state);
            }, 150);
        });
    }

    /**
     * Refreshes a field's availability and status. Initialization (no options)
     * always hydrates the visible input from the authoritative selection. A
     * catalogue state change (`refreshAll`) refreshes every field but must not
     * clobber the field the user is editing: while the visible input holds
     * focus the in-progress query is left untouched, and the authoritative
     * label is projected again once the field is left (the blur handler).
     * Fields that are not being edited are synchronised, so a selection
     * restored/initialised before the catalogue became ready still hydrates
     * without an incidental blur.
     */
    function refreshOne(state, options) {
        var ready = isUsable(state);
        state.input.disabled = !ready;
        if (ready) {
            state.input.placeholder = 'Buscar fármaco…';
            state.input.title = '';
        } else {
            var status = statusTextFor(state);
            state.input.placeholder = status;
            state.input.title = status;
            closeList(state);
        }
        var editing = !!(options && options.preserveActiveQuery) && document.activeElement === state.input;
        if (!editing) syncInputToSelection(state);
    }

    function refreshAll() {
        if (typeof document === 'undefined') return;
        var selects = document.querySelectorAll(SELECTOR);
        Array.prototype.forEach.call(selects, function (select) {
            if (select.__drugAutocompleteState) refreshOne(select.__drugAutocompleteState, { preserveActiveQuery: true });
        });
    }

    function enhance(select) {
        if (!select || select.dataset[READY_FLAG] === 'true') return null;
        select.dataset[READY_FLAG] = 'true';
        select.setAttribute('data-no-custom-select', 'true');
        select.hidden = true;

        var wrapper = document.createElement('div');
        wrapper.className = WRAPPER_CLASS;

        var input = document.createElement('input');
        input.type = 'text';
        input.className = 'drug-autocomplete__input';
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-expanded', 'false');
        input.setAttribute('autocomplete', 'off');

        var list = document.createElement('div');
        list.className = 'drug-autocomplete__list';
        list.setAttribute('role', 'listbox');
        list.hidden = true;

        // Aviso del origen de los resultados (AEMPS en directo o respaldo
        // local): pequeño, role=status, oculto hasta la primera respuesta.
        var notice = document.createElement('p');
        notice.className = 'drug-autocomplete__notice';
        notice.setAttribute('role', 'status');
        notice.hidden = true;

        if (select.parentNode) select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(input);
        wrapper.appendChild(list);
        wrapper.appendChild(notice);
        wrapper.appendChild(select);

        var state = {
            wrapper: wrapper,
            select: select,
            input: input,
            list: list,
            notice: notice,
            results: [],
            activeIndex: -1,
            query: '',
            paintedKeys: [],
            paintedNoticeText: null,
            buscador: null
        };
        select.__drugAutocompleteState = state;
        todos.push(state);
        // Las filas se montan fuera del árbol antes de reemplazar la anterior.
        queueMicrotask(() => {
            todos = todos.filter(item => {
                if (item.wrapper.isConnected) return true;
                item.buscador?.cancelar();
                return false;
            });
        });

        state.buscador = crearBuscador(state);
        ensureDefaultOption(select);
        bindEvents(state);
        refreshOne(state);
        return state;
    }

    function initDrugAutocomplete(root) {
        if (typeof document === 'undefined') return 0;
        var scope = root && typeof root.querySelectorAll === 'function' ? root : document;
        var selects = scope.querySelectorAll(SELECTOR);
        Array.prototype.forEach.call(selects, enhance);
        return selects.length;
    }

    document.addEventListener('hubcatalog:changed', refreshAll);
    // Reposicionar al desplazar (también dentro de secciones con scroll) o redimensionar.
    window.addEventListener('scroll', placeOpenLists, true);
    window.addEventListener('resize', placeOpenLists);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { initDrugAutocomplete(document); });
    } else {
        initDrugAutocomplete(document);
    }

    HubTools.ui.initDrugAutocomplete = initDrugAutocomplete;
})();
