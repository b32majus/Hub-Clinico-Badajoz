/* Aviso «Pendiente de renovación» (#1044, tramo 3): la pieza nx-chip-renovacion
   en la vista rápida del paciente (portada de Farmacia) y en Seguimiento.
   Pinta el aviso con sus dos botones y prepara la fila `pharmacy_worklist_action`
   para pegarla en la hoja de su servicio.
   Contrato: docs/contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md.
   Nexus no guarda nada en el navegador: la fila vive en la memoria de la visita. */
(function (root) {
    'use strict';

    /* Filas generadas por los botones de este módulo en esta visita. */
    var generadas = [];
    var contadorAccion = 0;

    function dosDigitos(numero) {
        return String(numero).padStart(2, '0');
    }

    function fechaLocal(fecha) {
        return fecha.getFullYear() + '-' + dosDigitos(fecha.getMonth() + 1) + '-' + dosDigitos(fecha.getDate());
    }

    function hoyLocal() {
        return fechaLocal(new Date());
    }

    function formatearFecha(valor) {
        var texto = typeof valor === 'string' ? valor.slice(0, 10) : '';
        var partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
        return partes ? partes[3] + '/' + partes[2] + '/' + partes[1] : '—';
    }

    function normalizar(valor) {
        return String(valor === null || valor === undefined ? '' : valor)
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim();
    }

    function normalizarCip(valor) {
        return String(valor === null || valor === undefined ? '' : valor).replace(/\s+/g, '').toLowerCase();
    }

    function textoFarmaco(item) {
        var principio = typeof item.validated_active_ingredient === 'string' && item.validated_active_ingredient.trim() !== ''
            ? item.validated_active_ingredient : null;
        var marca = typeof item.validated_drug_name === 'string' && item.validated_drug_name.trim() !== ''
            ? item.validated_drug_name : null;
        if (principio && marca) return normalizar(principio) === normalizar(marca) ? principio : principio + ' (' + marca + ')';
        if (principio) return principio;
        if (marca) return marca;
        return '—';
    }

    function clasePlazo(tramo) {
        if (tramo === 'caducada' || tramo === 'error') return 'nx-etiqueta--error';
        if (tramo === 'plazo-2') return 'nx-etiqueta--plazo-2';
        return 'nx-etiqueta--plazo-1';
    }

    function profesionalActual() {
        var nodo = document.getElementById('currentProfessional');
        var texto = nodo ? nodo.textContent.trim() : '';
        if (!texto || texto === 'Sin identificar') return { ref: null, display: null };
        return { ref: null, display: texto };
    }

    function pacienteDe(item) {
        return {
            patient_id: item.patient_id,
            identifier_system: item.identifier_system,
            identifier_value: item.identifier_value,
            service_code: item.service_code,
            service_label: item.service_label,
            patient_name: item.patient_name === undefined ? null : item.patient_name
        };
    }

    function textoAviso(item) {
        var farmaco = textoFarmaco(item);
        var fecha = formatearFecha(item.caduca);
        if (item.dias < 0) {
            var pasados = -item.dias;
            return farmaco + ': la validación caducó el ' + fecha + ', hace ' + pasados + (pasados === 1 ? ' día.' : ' días.');
        }
        if (item.dias === 0) return farmaco + ': la validación caduca hoy (' + fecha + ').';
        return farmaco + ': la validación caduca el ' + fecha + ', en ' + item.dias + (item.dias === 1 ? ' día.' : ' días.');
    }

    function generarFila(accion, item, opciones) {
        var datos = opciones || {};
        contadorAccion += 1;
        var sourceEventId = 'WL-' + Date.now().toString(36).toUpperCase() + '-' + contadorAccion;
        var result = root.FarmaciaAvisosPaciente.filaAccion({
            accion: accion,
            sourceEventId: sourceEventId,
            eventId: sourceEventId + '-EV',
            occurredAt: datos.occurredAt,
            recordedAt: new Date().toISOString(),
            demoFlag: true,
            paciente: pacienteDe(item),
            profesional: profesionalActual(),
            renovacion: item,
            citaPerdida: datos.citaPerdida === undefined ? item.cita_perdida : datos.citaPerdida
        });
        // Una acción de bandeja no declara eventos adversos. Reservar las 14 celdas vacías.
        if (result.tsv.split('\t').length !== 154) throw new Error('Formato de acción incompatible');
        return { ...result, tsv: result.tsv + '\t'.repeat(14) };
    }

    async function copiarTexto(texto) {
        if (typeof texto !== 'string') throw new Error('No hay texto que copiar.');
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            try {
                await navigator.clipboard.writeText(texto);
                return;
            } catch (error) {
                /* Sigue la copia local. */
            }
        }
        var area = document.createElement('textarea');
        area.value = texto;
        area.setAttribute('readonly', '');
        area.setAttribute('aria-hidden', 'true');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        area.setSelectionRange(0, area.value.length);
        let copiado = false;
        try {
            copiado = typeof document.execCommand === 'function' && document.execCommand('copy') === true;
        } catch (error) {
            copiado = false;
        } finally {
            document.body.removeChild(area);
        }
        if (!copiado) throw new Error('No se pudo copiar al portapapeles.');
    }

    /* Hoja del libro donde pegar la fila: la source_sheet del paciente. */
    function hojaDe(patientId) {
        var imports = root.FarmaciaDataImports;
        var modelo = imports && typeof imports.getBridgeReadModel === 'function' ? imports.getBridgeReadModel() : null;
        var eventos = modelo && Array.isArray(modelo.events) ? modelo.events : [];
        var hoja = null;
        eventos.forEach(function (evento) {
            if (evento && evento.patient_id === patientId && evento.source_sheet) hoja = evento.source_sheet;
        });
        return hoja;
    }

    function crearAviso(contenedor, item) {
        var chip = document.createElement('div');
        chip.className = 'nx-chip-renovacion';

        var etiqueta = document.createElement('span');
        etiqueta.className = 'nx-etiqueta ' + clasePlazo(item.tramo);
        etiqueta.textContent = 'Pendiente de renovación';

        var textoEl = document.createElement('p');
        textoEl.className = 'nx-chip-renovacion__texto';
        textoEl.textContent = textoAviso(item);

        var acciones = document.createElement('div');
        acciones.className = 'nx-acciones';

        var renovado = document.createElement('button');
        renovado.type = 'button';
        renovado.className = 'nx-boton nx-boton--secundario nx-boton--pequeno';
        renovado.textContent = 'Renovado';
        renovado.addEventListener('click', function () { prepararAccion(contenedor, item, 'renewal_done'); });

        var noRenueva = document.createElement('button');
        noRenueva.type = 'button';
        noRenueva.className = 'nx-boton nx-boton--discreto nx-boton--pequeno';
        noRenueva.textContent = 'No se renueva';
        noRenueva.addEventListener('click', function () { prepararAccion(contenedor, item, 'renewal_declined'); });

        acciones.append(renovado, noRenueva);
        chip.append(etiqueta, textoEl, acciones);
        return chip;
    }

    function prepararAccion(contenedor, item, accion) {
        var cip = contenedor.getAttribute('data-cip') || '';
        var generada = generarFila(accion, item, { occurredAt: hoyLocal() });
        generadas.push(generada.row);
        pintar(contenedor, cip);
        mostrarResultado(contenedor, generada.tsv, accion, hojaDe(item.patient_id));
    }

    function mostrarResultado(contenedor, tsv, accion, hoja) {
        var texto = accion === 'renewal_done'
            ? 'Renovación preparada y copiada.'
            : '«No se renueva» preparado y copiado.';
        texto += ' Pégala en la hoja ' + (hoja ? hoja + ' del libro' : 'de su servicio')
            + ', debajo de la última fila. Hasta que no esté en el libro, vuelve a salir al recargarlo.';
        var caja = document.createElement('div');
        caja.className = 'nx-acciones';
        var estado = document.createElement('p');
        estado.className = 'nx-campo__ayuda';
        estado.setAttribute('role', 'status');
        estado.textContent = texto;
        var copiar = document.createElement('button');
        copiar.type = 'button';
        copiar.className = 'nx-boton nx-boton--secundario nx-boton--pequeno';
        copiar.textContent = 'Copiar fila';
        function falloCopia() {
            estado.textContent = texto + ' Error: no se pudo copiar; usa «Copiar fila».';
        }
        copiar.addEventListener('click', function () { copiarTexto(tsv).catch(falloCopia); });
        caja.append(estado, copiar);
        contenedor.appendChild(caja);
        copiarTexto(tsv).catch(falloCopia);
    }

    function pintar(contenedor, cip) {
        if (!contenedor) return;
        contenedor.textContent = '';
        contenedor.setAttribute('data-cip', cip || '');
        var clave = normalizarCip(cip);
        var avisos = root.FarmaciaAvisosPaciente;
        var imports = root.FarmaciaDataImports;
        var modelo = imports && typeof imports.getBridgeReadModel === 'function' ? imports.getBridgeReadModel() : null;
        if (!clave || !avisos || !modelo) return;
        var filas = avisos.filasDelModelo(modelo).concat(generadas);
        avisos.renovaciones(filas, { hoy: hoyLocal() }).forEach(function (item) {
            if (normalizarCip(item.identifier_value) !== clave) return;
            contenedor.appendChild(crearAviso(contenedor, item));
        });
    }

    root.FarmaciaAvisoRenovacion = Object.freeze({
        textoFarmaco: textoFarmaco,
        clasePlazo: clasePlazo,
        profesionalActual: profesionalActual,
        pacienteDe: pacienteDe,
        copiarTexto: copiarTexto,
        generarFila: generarFila,
        hojaDe: hojaDe,
        pintar: pintar
    });
})(typeof window !== 'undefined' ? window : this);
