/* Solo para PROMueve_FH_Continuidad_DEMO. Sin escritura directa en el libro. */
(function (root) {
    'use strict';
    var PENDING_KEY = 'fh-continuidad-demo-pendiente';
    // Las tarjetas de eventos adversos solo existen en la pantalla de edición.
    // Al salir queda una señal de transferencia, nunca su contenido clínico.
    var transientCopy = null;
    function storage() { try { return root.sessionStorage; } catch (e) { return null; } }
    function readPending() {
        var st = storage(); if (!st) return null;
        var raw = null; try { raw = st.getItem(PENDING_KEY); } catch (e) { return null; }
        if (!raw) return null;
        if (transientCopy && transientCopy.marker === raw) return transientCopy.record;
        if (String(raw).trim().charAt(0) === '{') {
            try { var parsed = JSON.parse(raw); if (parsed && typeof parsed === 'object') return parsed.source ? parsed : null; } catch (e) {}
        }
        return { source: raw, legacy: true };
    }
    function savePending(record) {
        var st = storage(); if (!st) throw new Error('PENDING_STORAGE_UNAVAILABLE');
        var full = Object.assign({ version: 2 }, record);
        var marker = JSON.stringify(full.transient ? { source: full.source, transient: true, form: full.form } : full);
        st.setItem(PENDING_KEY, marker);
        transientCopy = full.transient && full.tsv ? { marker: marker, record: full } : null;
    }
    function clearPending() { transientCopy = null; var st = storage(); if (!st) return; try { st.removeItem(PENDING_KEY); } catch (e) {} }
    function compararPendiente(pending, book) {
        if (!pending || !pending.tsv || !book || !root.FarmaciaDataImports?.compararActoConLibro) return null;
        try { return root.FarmaciaDataImports.compararActoConLibro(pending.tsv, book); } catch (e) { return null; }
    }
    function estadoPendienteEnLibro(pending, book) {
        return compararPendiente(pending, book)?.status || 'unknown';
    }
    function avisoHoja(result) {
        return 'Copia bloqueada. El acto pendiente figura en ' + result.observed_sheets.join(', ') +
            '. Revisa el libro y deja una sola copia en ' +
            result.expected_sheet + '. No vuelvas a pegarlo. Guarda y vuelve a cargar el libro en Inicio.';
    }
    function compatible(pending, form, cip, load) {
        return !!(pending && !pending.legacy && pending.version >= 2 && pending.tsv && pending.form === form && pending.cip === cip && pending.load === load);
    }
    function confirmarDescartePendiente(detalle) {
        // Seguimiento también consulta esta comprobación antes de sustituir la copia.
        var result = compararPendiente(readPending(), model());
        if (result?.status === 'wrong_sheet') {
            root.alert(avisoHoja(result));
            return false;
        }
        return root.confirm('Hay una copia pendiente sin confirmar' + (detalle ? ' (' + detalle + ')' : '') +
            '. Cancela para conservarla y comprobar el libro; acepta para descartarla expresamente y continuar con una copia nueva de identificadores distintos. No se modifica el libro.') === true;
    }
    function resolverModificacion() {
        if (root.confirm('Hay cambios respecto a la copia original pendiente. Acepta para «Recuperar copia original» sin modificarla. Cancela para decidir si se descarta expresamente.') === true) return 'recover';
        if (root.confirm('¿Descartar explícitamente la copia pendiente y preparar una nueva copia con identificadores nuevos? Acepta para «Descartar»; Cancela para conservar la copia original.') === true) return 'discard';
        return 'cancel';
    }
    function confirmarRecuperarSeguimiento() {
        return root.confirm('Hay una copia de seguimiento pendiente de la visita anterior. Acepta para «Recuperar copia» (mismos identificadores y fecha de registro). Cancela para «Nueva visita» sin reutilizar identificadores.') === true;
    }
    function model() {
        var current = root.FarmaciaDataImports?.getBridgeReadModel();
        return current?.metadata.continuity_demo === true ? current : null;
    }
    function id(prefix) {
        const api = root.crypto; let uuid;
        if (typeof api?.randomUUID === 'function') uuid = api.randomUUID().replace(/-/g, '');
        else {
            if (typeof api?.getRandomValues !== 'function') throw new Error('DEMO_ID_UNAVAILABLE');
            const bytes = api.getRandomValues(new Uint8Array(16));
            bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
            uuid = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
        }
        return 'demo-' + prefix + '-' + uuid;
    }
    function technical(first, patientId, date) {
        var now = new Date().toISOString();
        var ctx = { eventId: id('event'), sourceEventId: id('source'), patientId: patientId,
            identifierSystem: 'urn:promueve:demo', occurredAt: date || now, recordedAt: now,
            demoFlag: true, eventStatus: 'recorded' };
        if (first) {
            ctx.firstVisitId = id('first');
            ctx.lineContext = { rowKey: id('row'), treatmentId: id('treatment'), lineId: id('line'),
                lineRole: 'principal', isPrimaryLine: true, lineStatusAtEvent: 'active', activeAtEvent: true };
        } else { ctx.validationId = id('validation'); ctx.rowKey = id('row'); }
        return ctx;
    }
    function withObservations(row, extra) {
        var existing = row.clinical_observations_json;
        var observations = existing == null ? [] : [].concat(existing);
        for (const [code, value] of Object.entries(extra)) {
            if (value == null || String(value).trim() === '') continue;
            if (!['string', 'number', 'boolean'].includes(typeof value)) throw new Error('INVALID_OBSERVATION');
            observations.push({ code, value, source: 'fh_context', pathology_label: row.pathology_label });
        }
        return observations.length ? { ...row, clinical_observations_json: observations } : row;
    }
    function bind(opts) {
        var button = document.querySelector('[data-fh-continuidad]');
        if (!button) return;
        var note = document.getElementById('fhContinuidadEstado');
        button.dataset.bookReady = model() ? 'yes' : 'no';
        if (button.dataset.bookReady === 'no') {
            button.disabled = true;
            note.textContent = 'Para copiar, carga primero la plantilla de Farmacia de 168 columnas en Inicio.';
            return;
        }
        var form = opts.first ? 'first' : 'validation';
        var previous = null;
        button.disabled = !opts.first && !opts.ready();
        note.textContent = 'Solo datos ficticios. Guarda y vuelve a cargar el libro después de cada copia.';
        button.addEventListener('click', async function () {
            button.disabled = true;
            button.dataset.copying = 'yes';
            try {
                note.textContent = 'Copia sin confirmar. No pegues el contenido anterior del portapapeles.';
                var book = model(), cip = String(opts.cip() || '').trim();
                if (!book || !root.FarmaciaDataImports.esCargaVigente(book.metadata.imported_at) || !opts.ready() || !/^(?:DEMO-CIP-|CIP-(?:DEMO|SYN|SINTETICO|RECON|PRUEBA)-)[A-Z0-9-]+$/.test(cip)) {
                    note.textContent = 'Revisa el CIP sintético (DEMO-CIP-…), el paciente activo y los datos del acto.';
                    return;
                }
                var loadId = book.metadata.imported_at;
                var stored = readPending();
                var result = compararPendiente(stored, book);
                if (result?.status === 'wrong_sheet') {
                    note.textContent = avisoHoja(result);
                    return;
                }
                if (result?.status === 'match') {
                    clearPending(); stored = null; previous = null;
                }
                var pending = stored ? stored.source : null;
                if (stored && compatible(stored, form, cip, loadId)) {
                    if (!previous || previous.source !== stored.source || previous.load !== loadId || previous.form !== form) {
                        previous = stored;
                    }
                } else if (pending) {
                    var sameLegacy = previous && previous.source === pending && previous.cip === cip && stored && stored.legacy;
                    if (!sameLegacy) {
                        note.textContent = 'Copia anterior sin confirmar. Puedes volver a Inicio y cargar el libro actualizado. El portapapeles podría haber cambiado.';
                        if (!confirmarDescartePendiente('otra pantalla, paciente o libro')) return;
                        clearPending(); previous = null; pending = null; stored = null;
                        note.textContent = 'Transferencia descartada. No se ha confirmado ningún guardado.';
                    }
                } else if (!pending) previous = null;

                var match = Object.values(book.patients).find(p => p.identifiers[0].identifier_value.toUpperCase() === cip);
                var current = root.FarmaciaPatientFlowRuntime?.getCurrentEnvelope?.();
                if (current && current.identifier?.identifier_value === cip && current.patient_id !== match?.patient_id) throw new Error('CIP_CONFLICT');
                if (match && match.identifiers[0].identifier_value !== cip) throw new Error('CIP_CONFLICT');
                if (opts.first && match && book.events.some(e => e.patient_id === match.patient_id &&
                    (e.event_type === 'pharmacy_first_visit' || e.event_type === 'pharmacy_followup'))) {
                    note.textContent = 'El paciente ya tiene visitas. Revisa las líneas en Seguimiento antes de continuar.';
                    return;
                }
                var retry = !!(previous && previous.source === pending && previous.cip === cip &&
                    previous.form === form && previous.load === loadId && previous.version >= 2 && previous.tsv);
                var sheet = '';
                function craft(ctx, ref, act) {
                    if (typeof opts.beforeCopy === 'function' && opts.beforeCopy() === false) {
                        var cancelMessage = typeof opts.copyCancelMessage === 'function' ? opts.copyCancelMessage() : '';
                        note.textContent = cancelMessage || 'Copia cancelada. Revisa y confirma los valores visibles antes de copiar.';
                        return null;
                    }
                    var projection = opts.build(ctx), row = projection.rows[0];
                    if (projection.rows.length !== 1 || row.identifier_value !== cip || row.patient_id !== ctx.patientId) throw new Error('CIP_CONFLICT');
                    var reader = root.FarmaciaBridgeV2Reader;
                    sheet = reader.openingSheet(row);
                    if (!sheet || sheet === '04_ONCO' || !row.pathology_label || (opts.first && root.FarmaciaServicioPendiente?.(document.getElementById('fhPvServicio')?.value))) {
                        note.textContent = 'Elige un servicio de la plantilla y una patología.';
                        return null;
                    }
                    var enriched = withObservations(row, opts.observations(cip));
                    var tsv = reader.serializeOpening(enriched, act, ref);
                    if (tsv.split('\t').some(cell => cell.length > 32767)) {
                        note.textContent = 'Copia bloqueada. Un valor supera el límite de una celda de Excel.';
                        return null;
                    }
                    return tsv;
                }
                var currentDate = opts.date?.();
                var ref = retry ? previous.ref : (match ? book.patient_refs[match.patient_id] : id('ref'));
                var ctx = retry ? previous.ctx : technical(opts.first, match ? match.patient_id : id('patient'), currentDate);
                var act = retry ? previous.act : id('act');
                var tsv = craft(ctx, ref, act);
                if (tsv === null) return;
                if (previous && retry && (previous.tsv !== tsv || previous.date !== currentDate)) {
                    var choice = resolverModificacion();
                    if (choice === 'recover') {
                        try { await opts.copy(previous.tsv); note.textContent = 'Copia original recuperada. No confirma el guardado. Para recuperarla repite la copia sin cambios. Pega una sola vez, guarda el libro y vuelve a cargarlo en Inicio.'; }
                        catch (error) { note.textContent = 'Copia bloqueada. No se pudo recuperar la copia original en el portapapeles.'; }
                        return;
                    }
                    if (choice !== 'discard') { note.textContent = 'Copia bloqueada. Hay cambios respecto a la copia original; recupera la original o descártala explícitamente.'; return; }
                    clearPending(); previous = null; pending = null; retry = false;
                    ref = match ? book.patient_refs[match.patient_id] : id('ref');
                    ctx = technical(opts.first, match ? match.patient_id : id('patient'), currentDate);
                    act = id('act');
                    tsv = craft(ctx, ref, act);
                    if (tsv === null) return;
                }
                if (!root.confirm((match ? 'Paciente del libro' : 'Crear paciente ficticio') + ' · ' + cip + ' · ' + sheet +
                    (opts.first ? '\n¿Confirmas que el tratamiento indicado es la línea principal activa en esta primera visita?' :
                        '\n¿Confirmas el registro de esta validación de prueba?'))) return;
                if (!previous || !retry) previous = { version: 2, source: ctx.sourceEventId, form, cip, load: loadId, ctx, ref, tsv, date: currentDate, act };
                savePending(previous);
                pending = previous.source;
                try { await opts.copy(previous.tsv); }
                catch (error) {
                    if (!retry) { clearPending(); previous = null; }
                    throw error;
                }
                note.textContent = 'Copia lista. No confirma el guardado. Para recuperarla repite la copia sin cambios. Pega una sola vez en ' + sheet + ', guarda el libro y vuelve a cargarlo en Inicio.';
            } catch (error) {
                note.textContent = error.code === 'MDHAQ_INCOMPLETE' ? error.message : 'Copia bloqueada. Revisa la identidad, los datos del formulario y el acceso al portapapeles. ' + (error.details?.some?.(e => e.code === 'PROMS_REQUIRED') ? 'Marca una respuesta o revisa si se recogieron PROMs.' : (error.code || ''));
            } finally { button.dataset.copying = 'no'; button.disabled = !opts.first && !opts.ready(); }
        });
    }
    root.FarmaciaContinuidad = { bind: bind, withObservations: withObservations, PENDING_KEY: PENDING_KEY,
        leerPendiente: readPending, guardarPendiente: savePending, limpiarPendiente: clearPending,
        estadoPendienteEnLibro: estadoPendienteEnLibro, esCompatible: compatible,
        confirmarDescartePendiente: confirmarDescartePendiente, resolverModificacion: resolverModificacion,
        confirmarRecuperarSeguimiento: confirmarRecuperarSeguimiento };
})(window);
