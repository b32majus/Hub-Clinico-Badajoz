/* Farmacia avisos al paciente: renovaciones (#1044) y recogidas (#1041).
   Modulo puro y determinista: sin DOM, sin almacenamiento y sin reloj del sistema.
   Reglas y fila TSV de cada accion del farmaceutico; contrato en
   docs/contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md. */
(function (root) {
    'use strict';

    var ACCIONES = ['renewal_done', 'renewal_declined', 'pickup_missed', 'pickup_cleared'];
    var TIPOS_DE_VISITA = ['pharmacy_validation', 'pharmacy_first_visit', 'pharmacy_followup'];
    var DIAS_RENOVACION = 365;
    var DIAS_AVISO = 60;

    function core() {
        var api = root.FarmaciaExportV2Core;
        if (!api) throw new Error('Falta FarmaciaExportV2Core para construir la fila de la accion.');
        return api;
    }

    function dia(valor) {
        return typeof valor === 'string' && valor.length >= 10 ? valor.slice(0, 10) : null;
    }

    function aDias(fecha) {
        var partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha || '');
        if (!partes) return null;
        return Math.floor(Date.UTC(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3])) / 86400000);
    }

    function diferencia(desde, hasta) {
        var a = aDias(desde);
        var b = aDias(hasta);
        if (a === null || b === null) return null;
        return a - b;
    }

    function caducidad(fecha) { return sumarDias(fecha, DIAS_RENOVACION); }

    function sumarDias(fecha, dias) {
        var d = new Date(fecha + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() + dias);
        return d.toISOString().slice(0, 10);
    }

    function normalizar(texto) {
        if (texto === null || texto === undefined) return '';
        var limpio = String(texto).toLowerCase();
        if (typeof limpio.normalize === 'function') limpio = limpio.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return limpio.replace(/\s+/g, ' ').trim();
    }

    // Clave del farmaco: validated_line_id o, si falta, nombre normalizado.
    function claveFarmaco(linea, nombre) {
        if (typeof linea === 'string' && linea.trim() !== '') return 'linea:' + linea;
        var normalizado = normalizar(nombre);
        return normalizado ? 'farmaco:' + normalizado : null;
    }

    function tramoDe(dias) {
        if (dias < 0) return 'caducada';
        if (dias >= 31) return 'plazo-1';
        if (dias >= 16) return 'plazo-2';
        return 'error';
    }

    function hoyDe(opciones) {
        var hoy = dia(opciones && opciones.hoy);
        if (!hoy) throw new Error('Falta la fecha de hoy (opciones.hoy) para calcular los avisos.');
        return hoy;
    }

    function renovaciones(filas, opciones) {
        var hoy = hoyDe(opciones);
        var lista = Array.isArray(filas) ? filas : [];
        var grupos = Object.create(null);
        var declinadas = Object.create(null);
        var seguimientos = Object.create(null);

        function grupo(patientId, clave) {
            var k = patientId + '\u0000' + clave;
            if (!grupos[k]) {
                grupos[k] = {
                    patient_id: patientId,
                    fechaValidacion: null,
                    fechaRenovado: null,
                    filaRenovado: null,
                    ultimaValidacion: null
                };
            }
            return grupos[k];
        }

        // Por clave, la validacion y el «Renovado» de fecha mas reciente (a igual
        // fecha, la ultima del libro); manda la mas reciente de los dos (y, a
        // igualdad, el «Renovado»). La ultima foto de Seguimiento, igual.
        lista.forEach(function (fila) {
            if (!fila) return;
            if (fila.row_role === 'validation') {
                if (fila.validation_result !== 'validated') return;
                var claveValidacion = claveFarmaco(fila.validated_line_id, fila.validated_drug_name);
                if (!claveValidacion) return;
                var fechaValidacion = dia(fila.occurred_at);
                if (!fechaValidacion) return;
                var gValidacion = grupo(fila.patient_id, claveValidacion);
                if (gValidacion.fechaValidacion !== null && fechaValidacion < gValidacion.fechaValidacion) return;
                gValidacion.ultimaValidacion = fila;
                gValidacion.fechaValidacion = fechaValidacion;
            } else if (fila.row_role === 'renewal_done') {
                var claveRenovado = claveFarmaco(fila.validated_line_id, fila.validated_drug_name);
                if (!claveRenovado) return;
                var fechaRenovado = dia(fila.occurred_at);
                if (!fechaRenovado) return;
                var gRenovado = grupo(fila.patient_id, claveRenovado);
                if (gRenovado.fechaRenovado !== null && fechaRenovado < gRenovado.fechaRenovado) return;
                gRenovado.fechaRenovado = fechaRenovado;
                gRenovado.filaRenovado = fila;
            } else if (fila.row_role === 'renewal_declined') {
                var claveDeclinada = claveFarmaco(fila.validated_line_id, fila.validated_drug_name);
                var fechaDeclinada = dia(fila.occurred_at);
                if (!claveDeclinada || !fechaDeclinada) return;
                var kDeclinada = fila.patient_id + '\u0000' + claveDeclinada;
                if (declinadas[kDeclinada] === undefined || fechaDeclinada > declinadas[kDeclinada]) declinadas[kDeclinada] = fechaDeclinada;
            } else if (fila.row_role === 'followup_line') {
                var claveSeguimiento = claveFarmaco(fila.line_id, fila.line_drug_name);
                var fechaSeguimiento = dia(fila.occurred_at);
                if (!claveSeguimiento || !fechaSeguimiento) return;
                var kSeguimiento = fila.patient_id + '\u0000' + claveSeguimiento;
                if (seguimientos[kSeguimiento] && fechaSeguimiento < seguimientos[kSeguimiento].fecha) return;
                seguimientos[kSeguimiento] = { fecha: fechaSeguimiento, suspension_status: fila.suspension_status };
            }
        });

        var resultado = [];
        Object.keys(grupos).forEach(function (k) {
            var g = grupos[k];
            var inicio = null;
            var filaInicio = null;
            if (g.fechaRenovado !== null && (g.fechaValidacion === null || g.fechaRenovado >= g.fechaValidacion)) {
                inicio = g.fechaRenovado;
                filaInicio = g.filaRenovado;
            } else if (g.fechaValidacion !== null) {
                inicio = g.fechaValidacion;
                filaInicio = g.ultimaValidacion;
            }
            if (!inicio || !filaInicio) return;
            var caduca = caducidad(inicio);
            var dias = diferencia(caduca, hoy);
            if (dias === null || dias > DIAS_AVISO) return;
            var declinada = declinadas[k];
            if (declinada !== undefined && diferencia(declinada, inicio) >= 0) return;
            var seguimiento = seguimientos[k];
            if (seguimiento && seguimiento.suspension_status === 'yes') return;

            function dato(campo) {
                var valor = filaInicio[campo];
                if (valor !== null && valor !== undefined) return valor;
                if (filaInicio.row_role === 'renewal_done' && g.ultimaValidacion) return g.ultimaValidacion[campo];
                return valor === undefined ? null : valor;
            }

            resultado.push({
                patient_id: filaInicio.patient_id,
                identifier_system: filaInicio.identifier_system,
                identifier_value: filaInicio.identifier_value,
                service_code: filaInicio.service_code,
                service_label: filaInicio.service_label,
                patient_name: dato('patient_name'),
                validated_line_id: dato('validated_line_id'),
                validated_treatment_id: dato('validated_treatment_id'),
                validated_drug_name: dato('validated_drug_name'),
                validated_active_ingredient: dato('validated_active_ingredient'),
                inicio: inicio,
                caduca: caduca,
                dias: dias,
                tramo: tramoDe(dias)
            });
        });

        resultado.sort(function (a, b) {
            if (a.dias !== b.dias) return a.dias - b.dias;
            return String(a.patient_id).localeCompare(String(b.patient_id));
        });
        return resultado;
    }

    function recogidas(filas, opciones) {
        var hoy = hoyDe(opciones);
        var lista = Array.isArray(filas) ? filas : [];
        var citas = Object.create(null);
        var limpiadas = Object.create(null);
        var visitas = Object.create(null);

        lista.forEach(function (fila) {
            if (!fila) return;
            if (fila.row_role === 'pickup_missed') {
                var cita = dia(fila.pharmacy_appointment_date);
                if (!cita) return;
                var k = fila.patient_id + '\u0000' + cita;
                var previa = citas[k];
                if (!previa || (dia(fila.occurred_at) || '') >= (dia(previa.occurred_at) || '')) citas[k] = fila;
            } else if (fila.row_role === 'pickup_cleared') {
                var citaQuitada = dia(fila.pharmacy_appointment_date);
                if (citaQuitada) limpiadas[fila.patient_id + '\u0000' + citaQuitada] = true;
            }
            if (TIPOS_DE_VISITA.indexOf(fila.event_type) !== -1) {
                var fechaVisita = dia(fila.occurred_at);
                if (fechaVisita && (!visitas[fila.patient_id] || fechaVisita > visitas[fila.patient_id])) visitas[fila.patient_id] = fechaVisita;
            }
        });

        var resultado = [];
        Object.keys(citas).forEach(function (k) {
            var fila = citas[k];
            if (limpiadas[k]) return;
            var cita = dia(fila.pharmacy_appointment_date);
            var visita = visitas[fila.patient_id];
            if (visita && diferencia(visita, cita) > 0) return;
            var dias = diferencia(hoy, cita);
            if (dias === null) return;
            resultado.push({
                patient_id: fila.patient_id,
                identifier_system: fila.identifier_system,
                identifier_value: fila.identifier_value,
                service_code: fila.service_code,
                service_label: fila.service_label,
                patient_name: fila.patient_name === undefined ? null : fila.patient_name,
                cita_perdida: cita,
                dias: dias,
                estado: dias > DIAS_AVISO ? 'avisar' : 'vigilancia'
            });
        });

        resultado.sort(function (a, b) {
            if (a.dias !== b.dias) return b.dias - a.dias;
            return String(a.patient_id).localeCompare(String(b.patient_id));
        });
        return resultado;
    }

    function filasDelModelo(modelo) {
        var filas = [];
        var eventos = modelo && Array.isArray(modelo.events) ? modelo.events : [];
        eventos.forEach(function (evento) {
            var rows = evento && Array.isArray(evento.rows) ? evento.rows : [];
            rows.forEach(function (fila) {
                if (fila && fila.canonical_row) filas.push(fila.canonical_row);
            });
        });
        return filas;
    }

    function filaAccion(entrada) {
        var datos = entrada || {};
        var accion = datos.accion;
        if (ACCIONES.indexOf(accion) === -1) {
            throw new Error('accion no soportada: usa renewal_done, renewal_declined, pickup_missed o pickup_cleared.');
        }
        var api = core();
        var paciente = datos.paciente || {};
        var profesional = datos.profesional || {};
        var fila = {
            bridge_status: 'PENDIENTE',
            event_schema_version: api.EVENT_SCHEMA_VERSION,
            row_schema_version: api.ROW_SCHEMA_VERSION,
            event_id: datos.eventId,
            source_event_id: datos.sourceEventId,
            row_role: accion,
            row_index: 1,
            row_count: 1,
            event_type: 'pharmacy_worklist_action',
            event_status: 'recorded',
            occurred_at: datos.occurredAt,
            recorded_at: datos.recordedAt,
            demo_flag: datos.demoFlag,
            patient_id: paciente.patient_id,
            identifier_system: paciente.identifier_system,
            identifier_value: paciente.identifier_value,
            service_code: paciente.service_code,
            service_label: paciente.service_label,
            patient_name: paciente.patient_name === undefined ? null : paciente.patient_name,
            professional_ref: profesional.ref,
            professional_display: profesional.display
        };
        if (accion === 'renewal_done' || accion === 'renewal_declined') {
            var renovacion = datos.renovacion;
            if (!renovacion || typeof renovacion !== 'object') {
                throw new Error('Falta la renovación de la que copiar los datos del fármaco.');
            }
            fila.validated_line_id = renovacion.validated_line_id;
            fila.validated_treatment_id = renovacion.validated_treatment_id;
            fila.validated_drug_name = renovacion.validated_drug_name;
            fila.validated_active_ingredient = renovacion.validated_active_ingredient;
        } else {
            if (!datos.citaPerdida) throw new Error('Falta la cita perdida de la recogida.');
            fila.pharmacy_appointment_date = datos.citaPerdida;
        }
        fila.row_id = api.buildRowId(datos.sourceEventId, accion, '1');
        var canonical = api.createRow(fila);
        return { row: canonical, tsv: api.serializeRowToTsv(canonical) };
    }

    root.FarmaciaAvisosPaciente = Object.freeze({
        caducidad: caducidad,
        renovaciones: renovaciones,
        recogidas: recogidas,
        filasDelModelo: filasDelModelo,
        filaAccion: filaAccion
    });
})(typeof window !== 'undefined' ? window : globalThis);
