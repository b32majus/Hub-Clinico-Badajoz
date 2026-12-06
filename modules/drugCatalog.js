/**
 * drugCatalog.js — read-only search seam over the published pharmacological
 * catalogue already versioned in the repository. Las filas del catálogo las
 * entrega el único lector (`modules/catalogoFarmacos.js`,
 * window.NexusCatalogoFarmacos): primero el JSON ligero y, solo si falla, el
 * Excel completo. Este módulo solo identifica y busca.
 *
 * Scope (TRAIN-NEXUS-CLINICAL-SAFETY-REUMA-06 / tickets #444 + #447):
 *  - the catalogue may only identify/select a medicine name;
 *  - it NEVER returns or writes dose, route, schedule, presentation, induction,
 *    duration, therapeutic line, switch/add-on, renewal or validation outcome;
 *    (única excepción, #1114: `buscarConDetalle` devuelve el detalle que trae
 *    cada fila del catálogo —nº de registro, principio activo, dosis, vía y
 *    CN— SOLO para enseñarlo en la lista; nunca se escribe en ningún campo);
 *  - it is fail-safe: without a loaded catalogue `search()` returns nothing and
 *    the UI must not invent options;
 *  - category-scoped search: medication controls MUST pass their declared
 *    category explicitly (`search(query, category)`). Membership comes only
 *    from the explicit versioned source
 *    `data/catalogos/reuma/reuma_medication_categories.v1.json` and is joined
 *    deterministically at load time (exact normalized name-prefix keys declared
 *    in that file). Category is never inferred at runtime from name, dose,
 *    route, presentation, context or history. An unknown category, a missing
 *    classification source or an empty category returns nothing (fail closed:
 *    no unrestricted fallback). The unscoped `search(query)` form is preserved
 *    only as the frozen #444 oracle contract and MUST NOT be used by any
 *    medication control.
 *
 * This is a small, non-inferring seam. It deliberately does not reuse the
 * richer Farmacia adapter (which owns therapeutic proposal semantics that are
 * forbidden for Reuma) and it does not depend on any future CIMA refresh
 * mechanism: it only consumes the files that are already published.
 *
 * Namespace: HubTools.catalog
 */
(function () {
    'use strict';

    if (typeof HubTools === 'undefined') {
        console.error('drugCatalog.js: HubTools namespace no encontrado.');
        return;
    }

    HubTools.catalog = HubTools.catalog || {};

    // Único lector del catálogo (#1058): se busca al usarlo, nunca al cargar
    // este script.
    function nucleoCatalogo() {
        return typeof window !== 'undefined' && window.NexusCatalogoFarmacos ? window.NexusCatalogoFarmacos : null;
    }
    var CIMA_SHEET = 'CATALOGO_CIMA';
    var LOCAL_SHEET = 'CATALOGO_LOCAL_ESPECIAL';
    var CATEGORIES_PATH = 'data/catalogos/reuma/reuma_medication_categories.v1.json';
    var EXPECTED_CATEGORIES = ['Sistemicos', 'FAMEs', 'Biologicos'];
    var MIN_QUERY = 2;
    var MAX_RESULTS = 15;

    var state = 'idle';
    var stateMessage = 'Catálogo farmacológico: pendiente de carga.';
    var drugs = [];
    var counts = { cima: 0, local: 0 };
    var categoriesState = 'idle';
    var categoriesData = null;
    var categoryCounts = {};

    function normalizeText(value) {
        return String(value === undefined || value === null ? '' : value)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    function stableHash(text) {
        var hash = 2166136261;
        for (var i = 0; i < text.length; i++) {
            hash ^= text.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return (hash >>> 0).toString(16).padStart(8, '0');
    }

    var CAMPOS_DETALLE = ['nregistro', 'principio_activo', 'dosis', 'via', 'codigo_nacional'];

    function textoRecortado(valor) {
        return String(valor === undefined || valor === null ? '' : valor).trim();
    }

    /**
     * Copia del detalle que trae la propia fila del catálogo (para ENSEÑARLO
     * bajo el nombre). Nunca se inventa: lo que falta queda `''`.
     */
    function detalleDe(detalle) {
        var copia = { nregistro: '', principio_activo: '', dosis: '', via: '', codigo_nacional: '' };
        if (!detalle || typeof detalle !== 'object') return copia;
        CAMPOS_DETALLE.forEach(function (campo) {
            copia[campo] = textoRecortado(detalle[campo]);
        });
        return copia;
    }

    /**
     * Builds an identity-only catalogue entry. `searchParts` feed the search
     * index (active ingredient, codes) but are never returned to callers.
     * `detalle` is the row's own detail (registration number, active
     * ingredient, dose, route, national code): it is stored only to be shown
     * by `buscarConDetalle`, never to fill any dose/route/schedule field.
     */
    function buildEntry(sourceType, nativeId, name, searchParts, detalle) {
        var cleanName = String(name === undefined || name === null ? '' : name).trim();
        if (!cleanName) return null;
        var id = nativeId === undefined || nativeId === null ? '' : String(nativeId).trim();
        if (!id) {
            var canonical = normalizeText([sourceType, cleanName].join('\u001f'));
            id = sourceType + '-AUTO-' + stableHash(canonical) + '-' + canonical.length;
        }
        return {
            id: sourceType + ':' + id,
            name: cleanName,
            search: normalizeText([cleanName].concat(searchParts || []).join(' ')),
            detalle: detalleDe(detalle)
        };
    }

    /**
     * Validates the explicit versioned category source. Strict and fail-closed:
     * exactly the three expected categories, each with string arrays
     * `catalogue_tokens` (declared join keys against the published catalogue)
     * and `explicit_entries` (identity-only names the catalogue does not
     * contain). Anything else is rejected, never silently tolerated.
     */
    function parseCategories(data) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error('drugCategories: fuente de categorías inválida.');
        }
        if (typeof data.version !== 'string' || !data.version.trim()) {
            throw new Error('drugCategories: versión de la fuente de categorías ausente.');
        }
        var categories = data.categories;
        if (!categories || typeof categories !== 'object' || Array.isArray(categories)) {
            throw new Error('drugCategories: objeto categories ausente.');
        }
        var keys = Object.keys(categories).sort();
        var expected = EXPECTED_CATEGORIES.slice().sort();
        if (keys.length !== expected.length || keys.join('\u001f') !== expected.join('\u001f')) {
            throw new Error('drugCategories: las categorías declaradas no son exactamente ' + EXPECTED_CATEGORIES.join(' / ') + '.');
        }
        EXPECTED_CATEGORIES.forEach(function (category) {
            var definition = categories[category];
            if (!definition || typeof definition !== 'object' || Array.isArray(definition)) {
                throw new Error('drugCategories: definición inválida para ' + category + '.');
            }
            ['catalogue_tokens', 'explicit_entries'].forEach(function (field) {
                if (!Array.isArray(definition[field])) {
                    throw new Error('drugCategories: ' + field + ' de ' + category + ' debe ser un array.');
                }
                definition[field].forEach(function (value) {
                    if (typeof value !== 'string') {
                        throw new Error('drugCategories: ' + field + ' de ' + category + ' contiene un valor no textual.');
                    }
                });
            });
        });
        return data;
    }

    /**
     * Deterministic load-time join of the declared membership to the parsed
     * catalogue entries. This is the ONLY place category membership is
     * computed: it joins the explicit versioned keys declared in the category
     * source, it never classifies by name/dose/route/context heuristics.
     * Identity-only explicit entries from the category source are appended so
     * declared members missing from the published hospital catalogue remain
     * available without inventing therapeutic data.
     */
    function recomputeMembership() {
        if (state !== 'loaded' || categoriesState !== 'loaded' || !categoriesData) return;
        var categories = categoriesData.categories;
        drugs = drugs.filter(function (drug) { return !drug.explicitCategoryEntry; });
        drugs.forEach(function (drug) { drug.categories = []; });
        categoryCounts = {};
        EXPECTED_CATEGORIES.forEach(function (category) {
            var tokens = categories[category].catalogue_tokens.map(normalizeText).filter(Boolean);
            var joined = 0;
            drugs.forEach(function (drug) {
                for (var i = 0; i < tokens.length; i++) {
                    if (drug.search.indexOf(tokens[i]) === 0) {
                        drug.categories.push(category);
                        joined++;
                        break;
                    }
                }
            });
            var explicit = 0;
            categories[category].explicit_entries.forEach(function (name) {
                var cleanName = String(name === undefined || name === null ? '' : name).trim();
                if (!cleanName) return;
                var canonical = normalizeText(category + '\u001f' + cleanName);
                drugs.push({
                    id: 'REUMACAT:AUTO-' + stableHash(canonical) + '-' + canonical.length,
                    name: cleanName,
                    search: normalizeText(cleanName),
                    categories: [category],
                    explicitCategoryEntry: true
                });
                explicit++;
            });
            categoryCounts[category] = joined + explicit;
        });
    }

    function parseRows(cimaRows, localRows) {
        var next = [];
        cimaRows.forEach(function (row) {
            var entry = buildEntry(
                'CIMA',
                row.drug_source_id || row.codigo_nacional,
                row.nombre_comercial || row.nombre_presentacion,
                [row.principio_activo, row.codigo_nacional, row.nregistro],
                {
                    nregistro: row.nregistro,
                    principio_activo: row.principio_activo,
                    dosis: row.dosis_presentacion || row.dosis || '',
                    via: row.via,
                    codigo_nacional: row.codigo_nacional
                }
            );
            if (entry) next.push(entry);
        });
        var cimaCount = next.length;
        localRows.forEach(function (row) {
            var entry = buildEntry(
                'LOCAL',
                row.local_drug_id,
                row.display_name || row.nombre_comercial_si_existe,
                [row.principio_activo_o_molecula],
                {
                    nregistro: '',
                    principio_activo: row.principio_activo_o_molecula,
                    dosis: row.dosis_texto,
                    via: row.via,
                    codigo_nacional: ''
                }
            );
            if (entry) next.push(entry);
        });
        return { drugs: next, cima: cimaCount, local: next.length - cimaCount };
    }

    function parseWorkbook(workbook) {
        if (!workbook || !workbook.Sheets) {
            throw new Error('drugCatalog: workbook inválido.');
        }
        var nucleo = nucleoCatalogo();
        if (nucleo) {
            var filas = nucleo.filasDesdeLibro(workbook);
            return parseRows(filas.cima, filas.local);
        }
        // Sin el núcleo (oráculos que evalúan este módulo solo, sin navegador)
        // se mantiene la lectura local de las dos hojas con SheetJS.
        if (typeof XLSX === 'undefined' || !XLSX.utils || typeof XLSX.utils.sheet_to_json !== 'function') {
            throw new Error('drugCatalog: SheetJS (XLSX) no disponible.');
        }
        var cimaSheet = workbook.Sheets[CIMA_SHEET];
        var localSheet = workbook.Sheets[LOCAL_SHEET];
        if (!cimaSheet || !localSheet) {
            throw new Error('drugCatalog: faltan las hojas ' + CIMA_SHEET + ' / ' + LOCAL_SHEET + '.');
        }
        return parseRows(
            XLSX.utils.sheet_to_json(cimaSheet, { defval: '' }),
            XLSX.utils.sheet_to_json(localSheet, { defval: '' })
        );
    }

    function emit() {
        if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function') {
            var detail = getState();
            document.dispatchEvent(new CustomEvent('hubcatalog:changed', { detail: detail }));
        }
        notifyLoad();
    }

    function setState(nextState, message, nextDrugs, nextCounts) {
        state = nextState;
        stateMessage = message;
        if (nextDrugs) drugs = nextDrugs;
        if (nextCounts) counts = nextCounts;
        emit();
    }

    // Aplica filas ya parseadas: el único punto que deja el catálogo cargado.
    function applyParsed(parsed) {
        drugs = parsed.drugs;
        counts = { cima: parsed.cima, local: parsed.local };
        state = 'loaded';
        stateMessage = 'Catálogo farmacológico cargado: ' + drugs.length + ' fármacos.';
        recomputeMembership();
        emit();
        return { total: drugs.length, cima: counts.cima, local: counts.local };
    }

    function loadFromWorkbook(workbook) {
        return applyParsed(parseWorkbook(workbook));
    }

    function loadCategories(data) {
        var parsed = parseCategories(data);
        categoriesData = parsed;
        categoriesState = 'loaded';
        recomputeMembership();
        if (state === 'loaded') emit();
        return { version: parsed.version, categories: Object.keys(parsed.categories), counts: getCategoryCounts() };
    }

    function failCategories() {
        categoriesState = 'missing';
        categoriesData = null;
        categoryCounts = {};
        if (state === 'loaded') emit();
    }

    function getCategoryCounts() {
        var copy = {};
        Object.keys(categoryCounts).forEach(function (key) { copy[key] = categoryCounts[key]; });
        return copy;
    }

    function fail(nextState, message) {
        drugs = [];
        counts = { cima: 0, local: 0 };
        categoryCounts = {};
        setState(nextState, message);
    }

    function searchUnscoped(query) {
        var q = normalizeText(query);
        if (q.length < MIN_QUERY) return [];
        var out = [];
        for (var i = 0; i < drugs.length && out.length < MAX_RESULTS; i++) {
            if (drugs[i].search.indexOf(q) !== -1) {
                out.push({ id: drugs[i].id, name: drugs[i].name });
            }
        }
        return out;
    }

    /**
     * Misma búsqueda no filtrada que `searchUnscoped`, pero cada fila lleva
     * además el detalle de solo lectura que trae el catálogo (nº de registro,
     * principio activo, dosis, vía y código nacional) para enseñarlo bajo el
     * nombre en la lista. Nunca se escribe en ningún campo: son copias de
     * texto y `''` cuando la entrada no tiene detalle.
     */
    function buscarConDetalle(query) {
        var q = normalizeText(query);
        if (q.length < MIN_QUERY) return [];
        var out = [];
        for (var i = 0; i < drugs.length && out.length < MAX_RESULTS; i++) {
            if (drugs[i].search.indexOf(q) === -1) continue;
            var detalle = detalleDe(drugs[i].detalle);
            out.push({
                id: drugs[i].id,
                name: drugs[i].name,
                nregistro: detalle.nregistro,
                principio_activo: detalle.principio_activo,
                dosis: detalle.dosis,
                via: detalle.via,
                codigo_nacional: detalle.codigo_nacional
            });
        }
        return out;
    }

    /**
     * Search over the loaded catalogue. With an explicit `category` (the ONLY
     * supported form for medication controls) results are restricted to that
     * category's explicit membership: unknown category, missing classification
     * source or empty category returns nothing — never the full catalogue.
     * The unscoped form `search(query)` exists only for the frozen #444 oracle
     * contract and must not be used by medication controls.
     */
    function search(query, category) {
        if (state !== 'loaded') return [];
        // Only a 1-arg call keeps the frozen #444 unscoped oracle contract;
        // any explicit-but-unknown/empty category fails closed.
        if (category === undefined) return searchUnscoped(query);
        if (category === null || String(category).trim() === '') return [];
        if (categoriesState !== 'loaded' || !categoriesData) return [];
        var categories = categoriesData.categories;
        if (!Object.prototype.hasOwnProperty.call(categories, category)) return [];
        var q = normalizeText(query);
        if (q.length < MIN_QUERY) return [];
        var out = [];
        for (var i = 0; i < drugs.length && out.length < MAX_RESULTS; i++) {
            if (drugs[i].categories && drugs[i].categories.indexOf(category) !== -1 && drugs[i].search.indexOf(q) !== -1) {
                out.push({ id: drugs[i].id, name: drugs[i].name });
            }
        }
        return out;
    }

    function getState() {
        return {
            state: state,
            message: stateMessage,
            // `ready` keeps the frozen #444 semantics (workbook loaded); the
            // classification availability is reported separately so medication
            // controls can fail closed on their own category contract.
            ready: state === 'loaded',
            total: drugs.length,
            cima: counts.cima,
            local: counts.local,
            categoriesState: categoriesState,
            categoriesLoaded: categoriesState === 'loaded',
            categoryCounts: getCategoryCounts()
        };
    }

    function isLoaded() {
        return state === 'loaded';
    }

    function isUnavailable() {
        return state === 'missing' || state === 'error';
    }

    // Carga perezosa (#956, decisión de Sil 25-11): NADA se descarga al
    // entrar en una pantalla. `ensureLoaded()` pide el Excel una sola vez por
    // página y devuelve una promesa que SIEMPRE se resuelve (nunca rechaza)
    // con `getState()` al terminar la carga, bien o mal ('loaded', 'missing'
    // o 'error'). Si ya está cargada se resuelve enseguida; si hay una carga
    // en curso (o un intento anterior fallido: no se reintenta en esta
    // página) devuelve SIEMPRE la misma promesa.
    var loadPromise = null;
    var loadResolve = null;

    function notifyLoad() {
        if (!loadResolve) return;
        if (state !== 'loaded' && state !== 'missing' && state !== 'error') return;
        var resolve = loadResolve;
        loadResolve = null;
        resolve(getState());
    }

    function ensureLoaded() {
        if (state === 'loaded') return Promise.resolve(getState());
        if (loadPromise) return loadPromise;
        loadPromise = new Promise(function (resolve) { loadResolve = resolve; });
        startLoad();
        return loadPromise;
    }

    function autoLoad() {
        ensureLoaded();
    }

    function startLoad() {
        setState('loading', 'Catálogo farmacológico: cargando…');
        var nucleo = nucleoCatalogo();
        if (!nucleo || typeof nucleo.cargarFilas !== 'function') {
            fail('error', 'Catálogo farmacológico no disponible.');
            autoLoadCategories();
            return;
        }
        try {
            nucleo.cargarFilas().then(function (filas) {
                applyParsed(parseRows(filas.cima, filas.local));
            }).catch(function () {
                fail('missing', 'Catálogo farmacológico no disponible.');
            });
        } catch (error) {
            fail('error', 'Catálogo farmacológico no disponible.');
        }
        autoLoadCategories();
    }

    function autoLoadCategories() {
        if (categoriesState === 'loaded' || categoriesState === 'loading') return;
        categoriesState = 'loading';
        if (typeof fetch !== 'function') {
            failCategories();
            return;
        }
        fetch(CATEGORIES_PATH)
            .then(function (response) {
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return response.json();
            })
            .then(function (data) {
                try {
                    loadCategories(data);
                } catch (error) {
                    failCategories();
                }
            })
            .catch(function () {
                failCategories();
            });
    }

    HubTools.catalog = {
        get CATALOG_PATH() {
            var nucleo = nucleoCatalogo();
            return nucleo && nucleo.RUTA_JSON ? nucleo.RUTA_JSON : '';
        },
        CATEGORIES_PATH: CATEGORIES_PATH,
        EXPECTED_CATEGORIES: EXPECTED_CATEGORIES,
        MIN_QUERY: MIN_QUERY,
        MAX_RESULTS: MAX_RESULTS,
        normalizeText: normalizeText,
        parseWorkbook: parseWorkbook,
        parseCategories: parseCategories,
        loadFromWorkbook: loadFromWorkbook,
        loadCategories: loadCategories,
        failCategories: failCategories,
        search: search,
        buscarConDetalle: buscarConDetalle,
        getState: getState,
        isLoaded: isLoaded,
        isUnavailable: isUnavailable,
        autoLoad: autoLoad,
        ensureLoaded: ensureLoaded
    };

    // Sin arranque automático (#956): el catálogo se lee solo cuando alguien
    // llama a `ensureLoaded()` (hoy, el respaldo de `HubTools.cimaSearch`
    // cuando la AEMPS no responde).
})();
