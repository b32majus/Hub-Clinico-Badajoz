/* Solo para PROMueve_FH_Continuidad_DEMO. Sin escritura directa en el libro. */
(function (root) {
    'use strict';
    function model() {
        var current = root.FarmaciaDataImports?.getBridgeReadModel();
        return current?.metadata.continuity_demo === true ? current : null;
    }
    function id(prefix) {
        // En una vista HTTP privada, randomUUID puede no estar disponible.
        const api = root.crypto;
        let uuid;
        if (typeof api?.randomUUID === 'function') {
            uuid = api.randomUUID().replace(/-/g, '');
        } else {
            if (typeof api?.getRandomValues !== 'function') throw new Error('DEMO_ID_UNAVAILABLE');
            const bytes = api.getRandomValues(new Uint8Array(16));
            bytes[6] = (bytes[6] & 0x0f) | 0x40;
            bytes[8] = (bytes[8] & 0x3f) | 0x80;
            uuid = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
        }
        return 'demo-' + prefix + '-' + uuid;
    }
    function technical(first, patientId, date) {
        var now = new Date().toISOString();
        var ctx = { eventId:id('event'), sourceEventId:id('source'), patientId:patientId,
            identifierSystem:'urn:promueve:demo', occurredAt:date || now, recordedAt:now,
            demoFlag:true, eventStatus:'recorded' };
        if (first) {
            ctx.firstVisitId = id('first');
            ctx.lineContext = {rowKey:id('row'), treatmentId:id('treatment'), lineId:id('line'),
                lineRole:'principal', isPrimaryLine:true, lineStatusAtEvent:'active', activeAtEvent:true};
        } else {
            ctx.validationId = id('validation');
            ctx.rowKey = id('row');
        }
        return ctx;
    }
    // Solo valores explícitos del acto, con procedencia. No recrear una segunda fila.
    function withObservations(row, extra) {
        var existing = row.clinical_observations_json;
        var observations = existing == null ? [] : [].concat(existing);
        for (const [code, value] of Object.entries(extra)) {
            if (value == null || String(value).trim() === '') continue;
            if (!['string', 'number', 'boolean'].includes(typeof value)) throw new Error('INVALID_OBSERVATION');
            observations.push({code, value, source:'fh_context', pathology_label:row.pathology_label});
        }
        return observations.length ? {...row, clinical_observations_json:observations} : row;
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
        var pendingKey = 'fh-continuidad-demo-pendiente';
        var previous;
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
                // La plantilla no incluye un UUID de archivo. Distinguir cada carga y
                // reconciliar por el identificador de origen, nunca por el nombre del archivo.
                var loadId = book.metadata.imported_at;
                var stored = sessionStorage.getItem(pendingKey);
                var transfer = stored && stored.startsWith('{') ? JSON.parse(stored) : { source: stored };
                var pending = transfer.source;
                if (pending && book.events.some(e => e.source_event_id === pending)) {
                    sessionStorage.removeItem(pendingKey);
                    previous = null;
                    pending = null;
                }
                var sameCopy = pending && previous?.source === pending && previous.cip === cip &&
                    transfer.load === loadId && transfer.form === (opts.first ? 'first' : 'validation');
                if (pending && !sameCopy) {
                    note.textContent = 'Copia anterior sin confirmar. Puedes volver a Inicio y cargar el libro actualizado. El portapapeles podría haber cambiado.';
                    if (!root.confirm('No consta el acto anterior en este libro. Cancela para comprobar el pegado y cargar el archivo actualizado. Si no lo pegaste, ¿descartas expresamente la transferencia pendiente? No se borran filas del libro.')) return;
                    sessionStorage.removeItem(pendingKey);
                    previous = null;
                    pending = null;
                    note.textContent = 'Transferencia descartada. No se ha confirmado ningún guardado.';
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
                var retry = previous && previous.cip === cip && previous.source === pending;
                var ref = retry ? previous.ref : (match ? book.patient_refs[match.patient_id] : id('ref'));
                var ctx = retry ? previous.ctx : technical(opts.first, match ? match.patient_id : id('patient'), opts.date?.());
                if (typeof opts.beforeCopy === 'function' && opts.beforeCopy() === false) {
                    note.textContent = 'Copia cancelada. Revisa y confirma los valores visibles antes de copiar.';
                    return;
                }
                var projection = opts.build(ctx), row = projection.rows[0];
                if (projection.rows.length !== 1 || row.identifier_value !== cip || row.patient_id !== ctx.patientId) throw new Error('CIP_CONFLICT');
                var reader = root.FarmaciaBridgeV2Reader, sheet = reader.openingSheet(row);
                if (!sheet || sheet === '04_ONCO' || !row.pathology_label || (opts.first && root.FarmaciaServicioPendiente?.(document.getElementById('fhPvServicio')?.value))) {
                    note.textContent = 'Elige un servicio de la plantilla y una patología.';
                    return;
                }
                var enriched = withObservations(row, opts.observations(cip));
                var act = retry ? previous.act : id('act');
                var tsv = reader.serializeOpening(enriched, act, ref);
                if (tsv.split('\t').some(cell => cell.length > 32767)) {
                    note.textContent = 'Copia bloqueada. Un valor supera el límite de una celda de Excel.';
                    return;
                }
                if (previous && (!retry || previous.tsv !== tsv || previous.date !== opts.date?.())) {
                    note.textContent = 'Ya hay una copia. Comprueba el libro y vuelve a cargarlo antes de cambiar el acto.';
                    return;
                }
                if (!root.confirm((match ? 'Paciente del libro' : 'Crear paciente ficticio') + ' · ' + cip + ' · ' + sheet +
                    (opts.first ? '\n¿Confirmas que el tratamiento indicado es la línea principal activa en esta primera visita?' :
                        '\n¿Confirmas el registro de esta validación de prueba?'))) return;
                if (!previous) previous = {source:ctx.sourceEventId, cip, ctx, ref, tsv, date:opts.date?.(), act};
                sessionStorage.setItem(pendingKey, JSON.stringify({
                    source: previous.source, load: loadId, form: opts.first ? 'first' : 'validation'
                }));
                try { await opts.copy(previous.tsv); }
                catch (error) {
                    if (!retry) {
                        sessionStorage.removeItem(pendingKey);
                        previous = null;
                    }
                    throw error;
                }
                note.textContent = 'Copia lista. No confirma el guardado. Para recuperarla repite la copia sin cambios. Pega una sola vez en ' + sheet + ', guarda el libro y vuelve a cargarlo en Inicio.';
            } catch (error) {
                note.textContent = error.code === 'MDHAQ_INCOMPLETE' ? error.message : 'Copia bloqueada. Revisa la identidad, los datos del formulario y el acceso al portapapeles. ' + (error.details?.some?.(e => e.code === 'PROMS_REQUIRED') ? 'Marca una respuesta o revisa si se recogieron PROMs.' : (error.code || ''));
            } finally { button.dataset.copying = 'no'; button.disabled = !opts.first && !opts.ready(); }
        });
    }
    root.FarmaciaContinuidad = {bind:bind, withObservations:withObservations};
})(window);
