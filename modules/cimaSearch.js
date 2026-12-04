/**
 * cimaSearch.js — live drug search against the AEMPS CIMA REST API for the
 * Reuma medication fields, with the published catalogue as fallback.
 *
 * Decision (Sil, 12-11):
 *  - searches live against the CIMA REST API by commercial name (`nombre`)
 *    AND active ingredient (`practiv1`), in parallel, deduplicated by
 *    registration number (`nregistro`);
 *  - if the AEMPS does not answer (network error, abort/timeout, non-2xx or
 *    invalid JSON), falls back to the published catalogue
 *    (`HubTools.catalog`, unscoped single-argument search) and the UI reports
 *    it; an EMPTY valid AEMPS response does NOT fall back to the catalogue;
 *  - no category filter: any medicine can be offered in any field;
 *  - to the AEMPS goes ONLY the searched text (no patient, clinical or
 *    session data, no extra parameters or headers); results carry identity
 *    only: the medicine name is stored, never dose, route, schedule,
 *    presentation or any other therapeutic data.
 *
 * `search(query)` resolves `{ source, results }` and NEVER rejects:
 *   source is 'aemps' | 'local' | 'none', results are `[{ id, name }]`.
 *
 * `searchPresentations(query)` (decisión de Sil 12-11, tramo 3) es SOLO para
 * Farmacia: mismo flujo que `search` (dos peticiones en paralelo con
 * `&pagesize=15`, timeout, dedupe, máx. 15, nunca rechaza) pero cada fila es
 * `{ id, name, nregistro, dosis, via }`, con la vía solo si la AEMPS da
 * exactamente UNA. SIN respaldo de catálogo: si la AEMPS no responde resuelve
 * `{ source: 'none', results: [] }` y el respaldo lo pone Farmacia (catálogo
 * entero + aviso en pantalla); una respuesta válida (aunque vacía) es
 * `{ source: 'aemps', results }`.
 *
 * `combinarCatalogoPrimero(catalogo, aemps, opciones)` (#1031) es pura:
 * sin DOM ni red. Devuelve primero las filas del catálogo (como mucho
 * `maxCatalogo`) y después las de la AEMPS cuya clave de identidad (si la
 * tienen) y nombre normalizado no estén ya en la lista; todo recortado a
 * `max`. La usa Farmacia para pintar el catálogo al instante y la AEMPS
 * debajo.
 *
 * `presentations(nregistro)` (decisión de Sil 25-11, #954) es SOLO para
 * Farmacia: pide a la AEMPS los envases de un nº de registro ya elegido
 * (`/cima/rest/presentaciones?nregistro=`) y devuelve `{ source, results }`
 * con filas `{ cn, nombre, comercializado, problemaSuministro }` en el orden
 * de CIMA. SIN respaldo de catálogo y SIN tocar el estado de CIMA: cualquier
 * fallo resuelve `{ source: 'none', results: [] }`. Nunca rechaza y nunca
 * inventa un CN: una fila sin `cn` o sin `nombre` se descarta.
 *
 * Namespace: HubTools.cimaSearch
 */
(function () {
    'use strict';

    if (typeof HubTools === 'undefined') {
        console.error('cimaSearch.js: HubTools namespace no encontrado.');
        return;
    }

    var ENDPOINT = 'https://cima.aemps.es/cima/rest/medicamentos';
    var PRESENTACIONES_ENDPOINT = 'https://cima.aemps.es/cima/rest/presentaciones';
    var TIMEOUT_MS = 4000;
    var MAX_RESULTS = 15;
    var MIN_QUERY = 2;
    // Estado de CIMA en la sesión (decisión de Sil 25-11, #956 carga):
    // 'directo' (buscador en uso) o 'respaldo' (la AEMPS no respondió y el
    // catálogo local está en uso). Se recuerda en sessionStorage y se anuncia
    // en 'nexus:cima-estado' para que cada pantalla pinte el aviso verdadero.
    var ESTADO_KEY = 'nexusCimaEstado';

    function marcarEstado(estado) {
        try {
            sessionStorage.setItem(ESTADO_KEY, estado);
        } catch (error) {
            // Sin almacenamiento disponible la búsqueda sigue igual.
        }
        if (typeof document !== 'undefined' && typeof document.dispatchEvent === 'function') {
            document.dispatchEvent(new CustomEvent('nexus:cima-estado', { detail: { estado: estado } }));
        }
    }

    function estado() {
        try {
            var guardado = sessionStorage.getItem(ESTADO_KEY);
            if (guardado === 'directo' || guardado === 'respaldo') return guardado;
        } catch (error) {
            // Sin lectura de almacenamiento: por defecto, CIMA en directo.
        }
        return 'directo';
    }

    /**
     * One AEMPS request with its own AbortController and timeout. Never
     * rejects: resolves `{ valid: true, rows }` for a usable response
     * (2xx + JSON object with a `resultados` array) or `{ valid: false }`
     * for any failure (network error, abort, timeout, bad JSON).
     */
    function requestOnce(url) {
        var controller = typeof AbortController === 'function' ? new AbortController() : null;
        var timer = controller ? setTimeout(function () { controller.abort(); }, TIMEOUT_MS) : null;
        function finish() {
            if (timer !== null) { clearTimeout(timer); timer = null; }
        }
        return fetch(url, controller ? { signal: controller.signal } : undefined)
            .then(function (response) {
                if (!response.ok) { finish(); return { valid: false, rows: null }; }
                return response.json().then(function (body) {
                    finish();
                    if (!body || typeof body !== 'object' || !Array.isArray(body.resultados)) {
                        return { valid: false, rows: null };
                    }
                    return { valid: true, rows: body.resultados };
                }).catch(function () {
                    finish();
                    return { valid: false, rows: null };
                });
            })
            .catch(function () {
                finish();
                return { valid: false, rows: null };
            });
    }

    /**
     * Parameterized projection of one AEMPS row. Without `withPresentation`
     * it is the identity-only projection of Reuma (`search`): registration
     * number plus trimmed name. With it, the presentation row for the Farmacia
     * common search (`searchPresentations`, tramo 3): name, dosis as given,
     * and the route ONLY when the AEMPS reports exactly ONE administration
     * route (0 or several: empty — nothing is inferred). Rows without
     * `nregistro` or `nombre` are discarded in both variants.
     */
    function projectRow(row, withPresentation) {
        if (!row || typeof row !== 'object') return null;
        var nregistro = row.nregistro === undefined || row.nregistro === null ? '' : String(row.nregistro).trim();
        var nombre = row.nombre === undefined || row.nombre === null ? '' : String(row.nombre).trim();
        if (!nregistro || !nombre) return null;
        var projected = { id: 'AEMPS:' + nregistro, name: nombre };
        if (!withPresentation) return projected;
        var vias = Array.isArray(row.viasAdministracion) ? row.viasAdministracion : [];
        projected.nregistro = nregistro;
        projected.dosis = row.dosis === undefined || row.dosis === null ? '' : String(row.dosis).trim();
        projected.via = vias.length === 1 && vias[0] && typeof vias[0] === 'object'
            && vias[0].nombre !== undefined && vias[0].nombre !== null
            ? String(vias[0].nombre).trim() : '';
        return projected;
    }

    function toRow(row) {
        return projectRow(row, false);
    }

    function toPresentationRow(row) {
        return projectRow(row, true);
    }

    /**
     * Merges the `nombre` rows first and the `practiv1` rows after,
     * deduplicating by `nregistro` and by name, keeping at most MAX_RESULTS.
     * `project` selects the row shape: identity-only (`search`) or
     * presentation (`searchPresentations`).
     */
    function unionRows(nombreRows, practivRows, project) {
        var projectRow = typeof project === 'function' ? project : toRow;
        var seen = {};
        var out = [];
        var rows = nombreRows.concat(practivRows);
        for (var i = 0; i < rows.length && out.length < MAX_RESULTS; i++) {
            var row = projectRow(rows[i]);
            if (!row) continue;
            // Solo se guarda el nombre: dos registros con el mismo nombre
            // (p. ej. distintos envases) se muestran una sola vez.
            var nameKey = 'N:' + row.name.toUpperCase();
            if (seen[row.id] || seen[nameKey]) continue;
            seen[row.id] = true;
            seen[nameKey] = true;
            out.push(row);
        }
        return out;
    }

    /**
     * Local fallback when BOTH AEMPS requests failed. Lazy (#956 carga):
     * nothing is downloaded on page load; the published catalogue is fetched
     * ONLY here, once per page, through `HubTools.catalog.ensureLoaded()`.
     * Returns a promise resolving `{ source: 'local', results }` when the
     * catalogue ends up loaded (its unscoped `search(query)` form, one
     * argument, is the sanctioned fallback path) or `{ source: 'none',
     * results: [] }` otherwise. Any error degrades to 'none'; the promise
     * never rejects.
     */
    function localFallback(q) {
        var catalog = HubTools.catalog;
        if (!catalog || typeof catalog.ensureLoaded !== 'function') {
            return Promise.resolve({ source: 'none', results: [] });
        }
        try {
            return Promise.resolve(catalog.ensureLoaded()).then(function () {
                if (typeof catalog.isLoaded === 'function' && catalog.isLoaded()) {
                    return { source: 'local', results: catalog.search(q) };
                }
                return { source: 'none', results: [] };
            }).catch(function () {
                return { source: 'none', results: [] };
            });
        } catch (error) {
            return Promise.resolve({ source: 'none', results: [] });
        }
    }

    /**
     * Live search. Short queries resolve immediately without network.
     * Otherwise two parallel AEMPS requests are issued; at least one usable
     * response answers with source 'aemps' (even with zero rows, without
     * falling back). Every error path ends in the local fallback, and the
     * returned promise never rejects.
     */
    function search(query) {
        var q = String(query === undefined || query === null ? '' : query).trim();
        if (q.length < MIN_QUERY) {
            return Promise.resolve({ source: 'aemps', results: [] });
        }
        var nombreUrl = ENDPOINT + '?nombre=' + encodeURIComponent(q) + '&pagesize=' + MAX_RESULTS;
        var practivUrl = ENDPOINT + '?practiv1=' + encodeURIComponent(q) + '&pagesize=' + MAX_RESULTS;
        return Promise.all([requestOnce(nombreUrl), requestOnce(practivUrl)])
            .then(function (outcomes) {
                if (outcomes[0].valid || outcomes[1].valid) {
                    marcarEstado('directo');
                    return {
                        source: 'aemps',
                        results: unionRows(outcomes[0].rows || [], outcomes[1].rows || [])
                    };
                }
                marcarEstado('respaldo');
                return localFallback(q);
            })
            .catch(function () {
                marcarEstado('respaldo');
                return localFallback(q);
            });
    }

    /**
     * Presentation search for the Farmacia common drug search (tramo 3).
     * Same flow and guarantees as `search`, but each row carries dosis and
     * the single route when available, and there is NO catalogue fallback:
     * `source: 'none'` leaves the fallback decision to Farmacia. Never
     * rejects.
     */
    function searchPresentations(query) {
        var q = String(query === undefined || query === null ? '' : query).trim();
        if (q.length < MIN_QUERY) {
            return Promise.resolve({ source: 'aemps', results: [] });
        }
        var nombreUrl = ENDPOINT + '?nombre=' + encodeURIComponent(q) + '&pagesize=' + MAX_RESULTS;
        var practivUrl = ENDPOINT + '?practiv1=' + encodeURIComponent(q) + '&pagesize=' + MAX_RESULTS;
        return Promise.all([requestOnce(nombreUrl), requestOnce(practivUrl)])
            .then(function (outcomes) {
                if (outcomes[0].valid || outcomes[1].valid) {
                    marcarEstado('directo');
                    return {
                        source: 'aemps',
                        results: unionRows(outcomes[0].rows || [], outcomes[1].rows || [], toPresentationRow)
                    };
                }
                marcarEstado('respaldo');
                return { source: 'none', results: [] };
            })
            .catch(function () {
                marcarEstado('respaldo');
                return { source: 'none', results: [] };
            });
    }

    function projectPresentation(row, nregistro) {
        if (!row || typeof row !== 'object') return null;
        var cn = row.cn === undefined || row.cn === null ? '' : String(row.cn).trim();
        var nombre = row.nombre === undefined || row.nombre === null ? '' : String(row.nombre).trim();
        if (!cn || !nombre) return null;
        if (row.nregistro !== undefined && row.nregistro !== null
                && String(row.nregistro).trim() !== nregistro) return null;
        return {
            cn: cn,
            nombre: nombre,
            comercializado: row.comerc === true,
            problemaSuministro: row.psum === true
        };
    }

    /**
     * Packages (código nacional) of ONE registration number already chosen
     * (decisión de Sil 25-11, #954). No catalogue fallback and no session
     * state: every failure path resolves `{ source: 'none', results: [] }`.
     * Never rejects.
     */
    function presentations(nregistro) {
        var n = String(nregistro === undefined || nregistro === null ? '' : nregistro).trim();
        if (!n) {
            return Promise.resolve({ source: 'none', results: [] });
        }
        return requestOnce(PRESENTACIONES_ENDPOINT + '?nregistro=' + encodeURIComponent(n))
            .then(function (outcome) {
                if (!outcome.valid) {
                    return { source: 'none', results: [] };
                }
                var rows = Array.isArray(outcome.rows) ? outcome.rows : [];
                var results = [];
                for (var i = 0; i < rows.length; i++) {
                    var projected = projectPresentation(rows[i], n);
                    if (projected) results.push(projected);
                }
                return { source: 'aemps', results: results };
            })
            .catch(function () {
                return { source: 'none', results: [] };
            });
    }

    /**
     * Combina el catálogo ya cargado con la respuesta de la AEMPS (#1031):
     * primero las filas del catálogo en su orden (como mucho `maxCatalogo`),
     * después las de la AEMPS en su orden cuya clave de identidad (si no es
     * vacía) y cuyo nombre normalizado (mayúsculas, sin espacios sobrantes)
     * no estén ya en la lista; todo recortado a `max`. Pura: sin DOM ni red.
     * `opciones.clave(fila)` y `opciones.nombre(fila)` son opcionales; sin
     * ellas no se deduplica nada.
     */
    function combinarCatalogoPrimero(catalogo, aemps, opciones) {
        opciones = opciones && typeof opciones === 'object' ? opciones : {};
        var claveFn = typeof opciones.clave === 'function' ? opciones.clave : null;
        var nombreFn = typeof opciones.nombre === 'function' ? opciones.nombre : null;
        var maxCatalogo = typeof opciones.maxCatalogo === 'number' && isFinite(opciones.maxCatalogo)
            ? Math.max(0, opciones.maxCatalogo) : Infinity;
        var max = typeof opciones.max === 'number' && isFinite(opciones.max)
            ? Math.max(0, opciones.max) : Infinity;
        function claveDe(fila) {
            if (!claveFn) return '';
            var raw = claveFn(fila);
            return raw === undefined || raw === null ? '' : String(raw).trim();
        }
        function nombreDe(fila) {
            if (!nombreFn) return '';
            var raw = nombreFn(fila);
            var texto = raw === undefined || raw === null ? '' : String(raw);
            return texto.trim().replace(/\s+/g, ' ').toUpperCase();
        }
        var filasCatalogo = Array.isArray(catalogo) ? catalogo : [];
        var filasAemps = Array.isArray(aemps) ? aemps : [];
        var claves = {};
        var nombres = {};
        var resultado = [];
        var i;
        var fila;
        var clave;
        var nombre;
        for (i = 0; i < filasCatalogo.length && resultado.length < maxCatalogo && resultado.length < max; i++) {
            fila = filasCatalogo[i];
            resultado.push(fila);
            clave = claveDe(fila);
            if (clave) claves['K:' + clave] = true;
            nombre = nombreDe(fila);
            if (nombre) nombres['N:' + nombre] = true;
        }
        for (i = 0; i < filasAemps.length && resultado.length < max; i++) {
            fila = filasAemps[i];
            clave = claveDe(fila);
            if (clave && claves['K:' + clave]) continue;
            nombre = nombreDe(fila);
            if (nombre && nombres['N:' + nombre]) continue;
            resultado.push(fila);
            if (clave) claves['K:' + clave] = true;
            if (nombre) nombres['N:' + nombre] = true;
        }
        return resultado;
    }

    HubTools.cimaSearch = {
        search: search,
        searchPresentations: searchPresentations,
        combinarCatalogoPrimero: combinarCatalogoPrimero,
        presentations: presentations,
        estado: estado,
        ENDPOINT: ENDPOINT,
        TIMEOUT_MS: TIMEOUT_MS,
        MAX_RESULTS: MAX_RESULTS,
        MIN_QUERY: MIN_QUERY
    };
})();
