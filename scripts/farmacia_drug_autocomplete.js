'use strict';

/* Widget común de búsqueda de fármaco (catálogo) para los formularios de
   Farmacia. Tramo 2a: Seguimiento (primer fármaco y otros fármacos);
   Validación y Primera visita lo adoptan desde el 2b con el mismo widget.
   Tramo 3 (decisión de Sil 12-11) y #1031 (Sil 04-12): si el buscador común
   de la AEMPS está disponible (`HubTools.cimaSearch.searchPresentations`), al
   escribir sale AL INSTANTE el catálogo de Farmacia (CIMA + locales) y debajo
   se añaden las filas de la AEMPS que el catálogo no tiene (a la AEMPS solo va
   el texto buscado); si la AEMPS no responde, la lista del catálogo se
   mantiene y se avisa. Al entrar en el campo (focus) se empieza a leer el
   catálogo completo, nunca al cargar la página. Sin el módulo común (p. ej.
   checks de Node con DOM de mentira), el comportamiento síncrono de catálogo
   no cambia.
   Publica `window.FarmaciaDrugAutocomplete = { attach, hasWrittenData,
   replacementDecision, confirmReplacement, MESSAGES }`. El DOM se construye con
   createElement/textContent. Sin estilos en línea. */

(function () {
    function isTruthyRobust(value) {
        if (value === true || value === 1 || value === '1') return true;
        if (value === false || value === 0 || value === '0') return false;
        if (value === null || value === undefined || value === '') return false;
        var s = String(value).trim().toUpperCase();
        return s === 'TRUE' || s === 'SI' || s === 'SÍ' || s === 'YES' || s === '1';
    }

    /* Política común al elegir OTRO fármaco sobre uno ya elegido, por este
       orden: sospechoso en ficha EA → dispensado en esta visita → datos
       escritos a mano (pide confirmación) → reescribir directamente. */
    var MESSAGES = {
        blocked_ea: 'Este medicamento está marcado como sospechoso en una ficha EA. Desvincúlelo antes de cambiar su identidad o seleccionar otro medicamento.',
        blocked_dispensed: 'Este medicamento consta como dispensado en esta visita. Quite la dispensación antes de seleccionar otro medicamento.',
        confirm: 'Este medicamento tiene datos escritos (dosis, vía, pauta o datos de la visita). Si selecciona otro medicamento, se borrarán. ¿Continuar?'
    };

    /* Buscador común (tramo 3): aviso literal del respaldo y debounce de la
       búsqueda en directo en la AEMPS. */
    var AEMPS_FALLBACK_NOTICE = 'Sin respuesta de la AEMPS: resultados del catálogo de Farmacia.';
    var CIMA_DEBOUNCE_MS = 250;
    /* #1031: cuántas filas del catálogo salen antes de las de la AEMPS. */
    var MAX_CATALOGO_PRIMERO = 10;

    function replacementDecision(state) {
        state = state || {};
        if (state.eaSuspect) return 'blocked_ea';
        if (state.dispensed) return 'blocked_dispensed';
        if (state.writtenData) return 'confirm';
        return 'replace';
    }

    /* Al reemplazar un fármaco ya elegido: ¿ha escrito el profesional dosis,
       vía o pauta? Lo que propuso el
       catálogo (previousSnapshot.proposal_values) no cuenta como escrito:
       la misma regla que conserva el campo editado a mano al reconciliar. */
    function hasWrittenData(current, previousSnapshot) {
        current = current || {};
        /* Sin selección previa del catálogo no hay fármaco que reemplazar: la
           primera elección conserva lo que el profesional ya hubiera escrito. */
        if (!previousSnapshot) return false;
        var previous = previousSnapshot && previousSnapshot.proposal_values &&
            typeof previousSnapshot.proposal_values === 'object'
            ? previousSnapshot.proposal_values : {};
        function clean(value) { return String(value == null ? '' : value).trim(); }
        if (clean(current.pauta)) return true;
        var fields = ['dosis_texto', 'via'];
        for (var i = 0; i < fields.length; i++) {
            var value = clean(current[fields[i]]);
            if (value && value !== clean(previous[fields[i]])) return true;
        }
        return false;
    }

    function confirmReplacement(state) {
        var decision = replacementDecision(state);
        if (decision === 'blocked_ea') {
            window.alert(MESSAGES.blocked_ea);
            return false;
        }
        if (decision === 'blocked_dispensed') {
            window.alert(MESSAGES.blocked_dispensed);
            return false;
        }
        if (decision === 'confirm') return window.confirm(MESSAGES.confirm);
        return true;
    }

    function emptyNode(node) {
        while (node && node.firstChild) node.removeChild(node.firstChild);
    }

    /* ¿Está disponible el buscador común de la AEMPS (tramo 3)? */
    function commonSearchAvailable() {
        return Boolean(window.HubTools && window.HubTools.cimaSearch
            && typeof window.HubTools.cimaSearch.searchPresentations === 'function');
    }

    /* Convierte una fila de la AEMPS (HubTools.cimaSearch.searchPresentations)
       en el fármaco que las páginas de Farmacia ya consumen: identidad
       comercial únicamente — sin principio activo, sin código nacional y sin
       ningún dato terapéutico inventado; dosis y vía solo si el propio
       registro de la AEMPS las aporta (la vía, solo si es única). */
    function fromAempsRow(row) {
        if (!row || typeof row !== 'object') return null;
        var name = String(row.name == null ? '' : row.name).trim();
        var id = String(row.id == null ? '' : row.id).trim();
        if (!name || !id) return null;
        return {
            nombre_comercial: name,
            display_name: name,
            nombre_presentacion: name,
            principio_activo: '',
            codigo_nacional: '',
            nregistro: String(row.nregistro == null ? '' : row.nregistro).trim(),
            dosis: String(row.dosis == null ? '' : row.dosis).trim(),
            via: String(row.via == null ? '' : row.via).trim(),
            es_hospitalario: '',
            biosimilar: '',
            drug_id: id,
            source_type: 'CIMA',
            forma_farmaceutica: ''
        };
    }

    /* Ítem de resultado idéntico al que pintaba el buscador de Seguimiento. */
    function paintDrugItem(drug) {
        var item = document.createElement('div');
        item.className = 'autocomplete-item';

        var mainRow = document.createElement('div');
        mainRow.className = 'autocomplete-item-main';

        var nameSpan = document.createElement('span');
        nameSpan.className = 'autocomplete-item-name';
        nameSpan.textContent = drug.display_name || drug.nombre_comercial || '\u2014';
        mainRow.appendChild(nameSpan);

        if (isTruthyRobust(drug.es_hospitalario)) {
            var hospTag = document.createElement('span');
            hospTag.className = 'drug-tag drug-tag--hosp';
            hospTag.textContent = 'HOSP';
            mainRow.appendChild(hospTag);
        }
        if (isTruthyRobust(drug.biosimilar)) {
            var bioTag = document.createElement('span');
            bioTag.className = 'drug-tag drug-tag--bio';
            bioTag.textContent = 'BIO';
            mainRow.appendChild(bioTag);
        }
        var sourceType = (drug.source_type || '').toLowerCase();
        var sourceTag = document.createElement('span');
        sourceTag.className = 'drug-source-tag drug-source-tag--' + (sourceType === 'cima' ? 'cima' : 'local');
        sourceTag.textContent = drug.source_type || '\u2014';
        mainRow.appendChild(sourceTag);

        item.appendChild(mainRow);

        var detailRow = document.createElement('div');
        detailRow.className = 'autocomplete-item-detail';
        var parts = [];
        if (drug.principio_activo) parts.push(drug.principio_activo);
        if (drug.dosis) parts.push(drug.dosis);
        if (drug.via) parts.push(drug.via);
        if (drug.codigo_nacional) parts.push('CN ' + drug.codigo_nacional);
        detailRow.textContent = parts.join(' \u00B7 ');
        item.appendChild(detailRow);

        return item;
    }

    /* attach(options) → { clear }. options: input y dropdown (nodos),
       getCatalog (devuelve el catálogo), onSelect(drug) y maxResults
       (por defecto 15). Con input o dropdown ausentes no engancha nada. */
    function attach(options) {
        options = options || {};
        var input = options.input;
        var dropdown = options.dropdown;
        var getCatalog = typeof options.getCatalog === 'function' ? options.getCatalog : null;
        var onSelect = typeof options.onSelect === 'function' ? options.onSelect : null;
        var maxResults = typeof options.maxResults === 'number' && options.maxResults > 0 ? options.maxResults : 15;
        if (!input || !dropdown) return { clear: function () {} };

        var activeIndex = -1;
        var debounceTimer = null;
        var requestSeq = 0;

        /* Vaciar/cerrar el desplegable también cancela la búsqueda con
           debounce pendiente e invalida la respuesta en curso (sube
           `requestSeq`): tras elegir un fármaco el desplegable no se reabre
           solo, y ninguna respuesta vieja vuelve a pintar. */
        function clear() {
            if (debounceTimer !== null) {
                window.clearTimeout(debounceTimer);
                debounceTimer = null;
            }
            requestSeq += 1;
            emptyNode(dropdown);
            paintedKeys = [];
            paintedNoticeNode = null;
            paintedNoticeText = null;
            dropdown.classList.add('hidden');
            activeIndex = -1;
        }

        function paintActive(items) {
            for (var i = 0; i < items.length; i++) {
                if (items[i].classList && typeof items[i].classList.toggle === 'function') {
                    items[i].classList.toggle('autocomplete-item--active', i === activeIndex);
                }
            }
        }

        /* Ítems ya pintados (por identidad) y aviso pintado: permiten
           actualizar la lista sin recrear nodos cuando lo nuevo amplía lo
           anterior. */
        var paintedKeys = [];
        var paintedNoticeText = null;
        var paintedNoticeNode = null;

        function drugKey(drug) {
            if (!drug) return '';
            return (drug.source_type || '') + '|' + (drug.drug_id || '') + '|'
                + (drug.display_name || drug.nombre_comercial || '');
        }

        function buildItem(drug) {
            var item = paintDrugItem(drug);
            item.addEventListener('click', function () {
                clear();
                if (onSelect) onSelect(drug);
            });
            return item;
        }

        function updateNotice(notice, hasNotice) {
            if (!hasNotice) {
                if (paintedNoticeNode && paintedNoticeNode.parentNode === dropdown) {
                    dropdown.removeChild(paintedNoticeNode);
                }
                paintedNoticeNode = null;
                paintedNoticeText = null;
                return;
            }
            if (!paintedNoticeNode) {
                paintedNoticeNode = document.createElement('div');
                paintedNoticeNode.className = 'autocomplete-notice';
                dropdown.insertBefore(paintedNoticeNode, dropdown.firstChild);
            }
            paintedNoticeNode.textContent = notice;
            paintedNoticeText = notice;
        }

        /* `notice`: aviso no seleccionable (`autocomplete-notice`, nunca
           `autocomplete-item`), primer hijo del desplegable; la navegación
           con teclado sigue usando solo los ítems. Con aviso y 0 resultados
           el desplegable se muestra solo con el aviso; sin aviso y 0
           resultados, oculto. Si lo nuevo conserva el prefijo ya pintado
           (misma lista, o la misma con filas nuevas debajo), los ítems ya
           pintados NO se recrean: un clic en curso no se pierde cuando la
           AEMPS contesta mientras se pulsa. */
        function paint(results, notice) {
            var hasNotice = typeof notice === 'string' && notice.length > 0;
            var lista = results ? results.slice(0, maxResults) : [];
            var keys = [];
            for (var k = 0; k < lista.length; k++) keys.push(drugKey(lista[k]));
            var prefix = paintedKeys.length <= keys.length;
            if (prefix) {
                for (var c = 0; c < paintedKeys.length; c++) {
                    if (paintedKeys[c] !== keys[c]) { prefix = false; break; }
                }
            }
            if (prefix) {
                if (keys.length === paintedKeys.length
                        && hasNotice === (paintedNoticeText !== null)
                        && (!hasNotice || notice === paintedNoticeText)) {
                    return;
                }
                updateNotice(notice, hasNotice);
                for (var n = paintedKeys.length; n < lista.length; n++) {
                    dropdown.appendChild(buildItem(lista[n]));
                }
                paintedKeys = keys;
                if (!lista.length && !hasNotice) {
                    dropdown.classList.add('hidden');
                } else {
                    dropdown.classList.remove('hidden');
                }
                return;
            }
            emptyNode(dropdown);
            activeIndex = -1;
            paintedKeys = [];
            paintedNoticeNode = null;
            paintedNoticeText = null;
            if (hasNotice) {
                var noticeNode = document.createElement('div');
                noticeNode.className = 'autocomplete-notice';
                noticeNode.textContent = notice;
                dropdown.appendChild(noticeNode);
                paintedNoticeNode = noticeNode;
                paintedNoticeText = notice;
            }
            for (var i = 0; i < lista.length; i++) {
                dropdown.appendChild(buildItem(lista[i]));
            }
            paintedKeys = keys;
            if (!lista.length) {
                if (hasNotice) {
                    dropdown.classList.remove('hidden');
                } else {
                    dropdown.classList.add('hidden');
                }
                return;
            }
            dropdown.classList.remove('hidden');
        }

        /* Resultados del catálogo de Farmacia para una consulta. */
        function catalogResults(catalog, query) {
            var results = catalog && typeof catalog.search === 'function' ? catalog.search(query) : [];
            return results || [];
        }

        /* #1031: la ronda viva del buscador común. Guarda el texto, el token
           de petición, lo que ya llegó de la AEMPS y si el catálogo completo
           se está leyendo, para que una respuesta o una carga vieja nunca
           pinten. */
        var rondaActual = null;

        function claveFarmacia(drug) {
            return drug && drug.nregistro != null ? String(drug.nregistro).trim() : '';
        }

        function nombreFarmacia(drug) {
            return drug ? (drug.display_name || drug.nombre_comercial || '') : '';
        }

        /* Primero el catálogo de Farmacia (como mucho MAX_CATALOGO_PRIMERO) y
           debajo solo las filas de la AEMPS cuya clave de identidad y nombre
           no estén ya en la lista (máximo maxResults en total). */
        function combinarFarmacia(catalog, query, aemps) {
            var catalogo = catalogResults(catalog, query);
            var cima = window.HubTools && window.HubTools.cimaSearch;
            if (cima && typeof cima.combinarCatalogoPrimero === 'function') {
                return cima.combinarCatalogoPrimero(catalogo, aemps || [], {
                    clave: claveFarmacia,
                    nombre: nombreFarmacia,
                    maxCatalogo: MAX_CATALOGO_PRIMERO,
                    max: maxResults
                });
            }
            return catalogo.slice(0, Math.min(MAX_CATALOGO_PRIMERO, maxResults)).concat(aemps || []);
        }

        function aempsDrugs(outcome) {
            var rows = outcome && Array.isArray(outcome.results) ? outcome.results : [];
            var drugs = [];
            for (var i = 0; i < rows.length; i++) {
                var drug = fromAempsRow(rows[i]);
                if (drug) drugs.push(drug);
            }
            return drugs;
        }

        function catalogSlice(catalog, query) {
            return catalogResults(catalog, query).slice(0, Math.min(MAX_CATALOGO_PRIMERO, maxResults));
        }

        /* Respaldo cuando la AEMPS no responde: catálogo de Farmacia entero
           (CIMA + locales) con aviso en pantalla, como hasta ahora. Con carga
           perezosa (#956): el catálogo completo se lee UNA vez, solo aquí; se
           espera `cargarRespaldo()` y antes de pintar se comprueba que sigue
           siendo la petición viva (mismo texto y misma ronda) — si el campo
           cambió o llegó otra petición, no se pinta nada. */
        function pintarConRespaldo(catalog, query, notice) {
            // Respaldo ya leído en esta página: se pinta al momento, como antes.
            if (catalog.nivel === 'completo') {
                paint(catalogResults(catalog, query), notice);
                return;
            }
            var token = requestSeq;
            catalog.cargarRespaldo().then(function () {
                if (token !== requestSeq) return;
                if (String(input.value == null ? '' : input.value).trim() !== query) return;
                paint(catalogResults(catalog, query), notice);
            });
        }

        /* #1031 (d): la lista del catálogo se mantiene y se añade el aviso de
           siempre; la carga del respaldo y su repintado los lleva
           `whenFullCatalogLoads`. */
        function paintCatalogFallback(catalog, query) {
            paint(catalogResults(catalog, query), AEMPS_FALLBACK_NOTICE);
        }

        /* Tramo 3 / #1031 (c): con respuesta de la AEMPS, primero el catálogo
           de Farmacia y debajo solo sus filas nuevas; sin respuesta ('none'),
           la lista del catálogo se mantiene y se avisa. */
        function paintCommonResults(catalog, query, outcome) {
            var source = outcome && outcome.source ? outcome.source : 'none';
            if (source !== 'aemps') {
                paintCatalogFallback(catalog, query);
                return;
            }
            paint(combinarFarmacia(catalog, query, aempsDrugs(outcome)), '');
        }

        /* Repinta la ronda viva si sigue siendo la misma (mismo token y mismo
           texto): catálogo solo, catálogo + AEMPS o catálogo + aviso. */
        function repaintRound(round) {
            if (!round || round !== rondaActual) return;
            if (round.token !== requestSeq) return;
            if (String(input.value == null ? '' : input.value).trim() !== round.query) return;
            if (round.outcome) {
                paintCommonResults(round.catalog, round.query, round.outcome);
                return;
            }
            paint(catalogSlice(round.catalog, round.query), '');
        }

        /* #1031 (e): si el catálogo completo termina de cargar mientras hay
           una consulta viva (mismo texto y misma ronda), se repinta con el
           catálogo nuevo y lo que ya haya llegado de la AEMPS.
           `cargarRespaldo()` está protegida contra repeticiones: pedirla aquí
           no vuelve a leer el Excel. */
        function whenFullCatalogLoads(round) {
            if (!round || round.catalogLoadedRequested) return;
            var catalog = round.catalog;
            if (!catalog || typeof catalog.cargarRespaldo !== 'function') return;
            if (catalog.nivel === 'completo') return;
            round.catalogLoadedRequested = true;
            catalog.cargarRespaldo().then(function () {
                repaintRound(round);
            });
        }

        /* Búsqueda común (tramo 3 / #1031): al escribir se pinta AL INSTANTE
           el catálogo de Farmacia (sin debounce ni aviso) y la AEMPS se pide
           con el debounce de siempre; una respuesta vieja, o con el texto del
           campo ya distinto, se ignora. La petición nunca rechaza y las
           opciones salen de `paintDrugItem`/`fromAempsRow`: no se inventa
           nada. */
        function searchCommon(catalog, query) {
            clear();
            var round = {
                token: ++requestSeq,
                query: query,
                catalog: catalog,
                outcome: null,
                catalogLoadedRequested: false
            };
            rondaActual = round;
            paint(catalogSlice(catalog, query), '');
            whenFullCatalogLoads(round);
            debounceTimer = window.setTimeout(function () {
                debounceTimer = null;
                if (round.token !== requestSeq) return;
                window.HubTools.cimaSearch.searchPresentations(query).then(function (outcome) {
                    if (round.token !== requestSeq) return;
                    if (String(input.value == null ? '' : input.value).trim() !== query) return;
                    round.outcome = outcome;
                    paintCommonResults(catalog, query, outcome);
                    if (!outcome || outcome.source !== 'aemps') whenFullCatalogLoads(round);
                });
            }, CIMA_DEBOUNCE_MS);
        }

        /* El clic en un ítem hacía perder el foco y el blur cerraba el
           desplegable antes del clic: cancelar el mousedown conserva el
           foco en el campo y el clic llega. */
        if (typeof dropdown.addEventListener === 'function') {
            dropdown.addEventListener('mousedown', function (event) { event.preventDefault(); });
        }

        /* #1031: al entrar en el campo se empieza a leer el catálogo
           completo (una sola vez: `cargarRespaldo` está protegida contra
           repeticiones), nunca al cargar la página. */
        input.addEventListener('focus', function () {
            var catalog = getCatalog ? getCatalog() : null;
            if (!catalog || !commonSearchAvailable()) return;
            if (typeof catalog.cargarRespaldo !== 'function' || catalog.nivel === 'completo') return;
            catalog.cargarRespaldo();
        });

        input.addEventListener('input', function () {
            var catalog = getCatalog ? getCatalog() : null;
            if (!catalog || !catalog.loaded) {
                clear();
                return;
            }
            var query = String(input.value == null ? '' : input.value).trim();
            if (query.length < 2) {
                clear();
                return;
            }
            if (commonSearchAvailable()) {
                searchCommon(catalog, query);
                return;
            }
            if (catalog && typeof catalog.cargarRespaldo === 'function') {
                pintarConRespaldo(catalog, query, '');
                return;
            }
            paint(catalogResults(catalog, query));
        });

        input.addEventListener('keydown', function (event) {
            if (dropdown.classList.contains('hidden')) return;
            var items = dropdown.querySelectorAll('.autocomplete-item');
            if (!items || !items.length) return;
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                activeIndex = Math.min(activeIndex + 1, items.length - 1);
                paintActive(items);
            } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                activeIndex = Math.max(activeIndex - 1, -1);
                paintActive(items);
            } else if (event.key === 'Enter') {
                if (activeIndex >= 0 && activeIndex < items.length) {
                    event.preventDefault();
                    items[activeIndex].click();
                }
            } else if (event.key === 'Escape') {
                clear();
            }
        });

        input.addEventListener('blur', function () {
            window.setTimeout(function () {
                var focus = document.activeElement;
                /* Si el foco ya volvió al campo, el cierre pendiente es de un blur viejo. */
                if (focus === input) return;
                if (!focus || !dropdown.contains(focus)) clear();
            }, 150);
        });

        return { clear: clear };
    }

    window.FarmaciaDrugAutocomplete = {
        attach: attach,
        hasWrittenData: hasWrittenData,
        replacementDecision: replacementDecision,
        confirmReplacement: confirmReplacement,
        MESSAGES: MESSAGES
    };
})();
