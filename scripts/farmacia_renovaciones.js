/* Renovaciones de receta (#1044) y recogidas pendientes (#1041), tramo 2: pantalla.
   Maqueta aprobada por Sil 11-12; reglas en scripts/farmacia_avisos_paciente.js y
   contrato en docs/contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md.

   Nexus no guarda nada en el navegador: las filas generadas viven solo en la
   memoria de esta visita. Cada acción produce una fila pharmacy_worklist_action
   (TSV) para pegar en la hoja de su servicio del libro. Sin datos reales. */
'use strict';

const avisos = window.FarmaciaAvisosPaciente;

const estado = { renovServicio: null, recogServicio: null };
let filasModelo = [];
let filasGeneradas = [];
let hojas = new Map();
let pacientes = new Map();
let casillas = [];
let listaRenovaciones = [];
let listaRecogidas = [];
let ultimaAccion = null;
let contadorAccion = 0;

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
    const texto = typeof valor === 'string' ? valor.slice(0, 10) : '';
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
    return partes ? partes[3] + '/' + partes[2] + '/' + partes[1] : '—';
}

function lunesDeLaSemana(hoy) {
    const fecha = new Date(hoy + 'T00:00:00');
    const desplazamiento = (fecha.getDay() + 6) % 7;
    fecha.setDate(fecha.getDate() - desplazamiento);
    return fechaLocal(fecha);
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

function textoPaciente(nombre) {
    return typeof nombre === 'string' && nombre.trim() !== '' ? nombre : '—';
}

function textoFarmaco(item) {
    const principio = typeof item.validated_active_ingredient === 'string' && item.validated_active_ingredient.trim() !== ''
        ? item.validated_active_ingredient : null;
    const marca = typeof item.validated_drug_name === 'string' && item.validated_drug_name.trim() !== ''
        ? item.validated_drug_name : null;
    if (principio && marca) return normalizar(principio) === normalizar(marca) ? principio : principio + ' (' + marca + ')';
    if (principio) return principio;
    if (marca) return marca;
    return '—';
}

function textoPlazo(dias) {
    if (dias < 0) {
        const pasados = -dias;
        return 'Caducada hace ' + pasados + (pasados === 1 ? ' día' : ' días');
    }
    if (dias === 0) return 'Caduca hoy';
    return dias + (dias === 1 ? ' día' : ' días');
}

function clasePlazo(tramo) {
    if (tramo === 'caducada' || tramo === 'error') return 'nx-etiqueta--error';
    if (tramo === 'plazo-2') return 'nx-etiqueta--plazo-2';
    return 'nx-etiqueta--plazo-1';
}

function textoEstado(estadoRecogida) {
    return estadoRecogida === 'avisar' ? 'Avisar al servicio' : 'En vigilancia';
}

function claseEstado(estadoRecogida) {
    return estadoRecogida === 'avisar' ? 'nx-etiqueta--error' : 'nx-etiqueta--info';
}

function servicioDe(fila) {
    return typeof fila.service_label === 'string' ? fila.service_label : '';
}

function crearCelda(texto, numerica) {
    const celda = document.createElement('td');
    if (numerica) celda.className = 'nx-tabla__num';
    celda.textContent = texto;
    return celda;
}

function crearBoton(texto, clase) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = clase;
    boton.textContent = texto;
    return boton;
}

function crearEtiqueta(texto, clase) {
    const etiqueta = document.createElement('span');
    etiqueta.className = 'nx-etiqueta ' + clase;
    etiqueta.textContent = texto;
    return etiqueta;
}

function mostrar(elemento, visible) {
    if (!elemento) return;
    elemento.hidden = !visible;
    elemento.classList.toggle('hidden', !visible);
}

function profesionalActual() {
    const nodo = document.getElementById('currentProfessional');
    const texto = nodo ? nodo.textContent.trim() : '';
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

function nuevaFila(accion, paciente, opciones) {
    contadorAccion += 1;
    const sourceEventId = 'WL-' + Date.now().toString(36).toUpperCase() + '-' + contadorAccion;
    return avisos.filaAccion({
        accion: accion,
        sourceEventId: sourceEventId,
        eventId: sourceEventId + '-EV',
        occurredAt: opciones.occurredAt,
        recordedAt: new Date().toISOString(),
        demoFlag: true,
        paciente: paciente,
        profesional: profesionalActual(),
        renovacion: opciones.renovacion,
        citaPerdida: opciones.citaPerdida
    });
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
    const area = document.createElement('textarea');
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

// Copia con aviso breve: el profesional ve que se copió (o que no) sin mirar el portapapeles.
function copiarConAviso(texto, hecho) {
    const estadoCopia = document.getElementById('avisosEstadoCopia');
    return copiarTexto(texto)
        .then(function () { if (estadoCopia) estadoCopia.textContent = hecho; })
        .catch(function () { if (estadoCopia) estadoCopia.textContent = 'Error: no se pudo copiar; el navegador no deja usar el portapapeles.'; });
}

function cargarPacientes(modelo) {
    pacientes = new Map();
    hojas = new Map();
    const eventos = modelo && Array.isArray(modelo.events) ? modelo.events : [];
    eventos.forEach(function (evento) {
        if (evento && evento.patient_id && evento.source_sheet) hojas.set(evento.patient_id, evento.source_sheet);
        const filas = evento && Array.isArray(evento.rows) ? evento.rows : [];
        filas.forEach(function (traza) {
            const fila = traza && traza.canonical_row;
            if (!fila) return;
            const clave = normalizarCip(fila.identifier_value);
            if (!clave) return;
            const fecha = typeof fila.occurred_at === 'string' ? fila.occurred_at : '';
            const previo = pacientes.get(clave);
            if (previo && previo.fecha > fecha) return;
            pacientes.set(clave, {
                fecha: fecha,
                paciente: {
                    patient_id: fila.patient_id,
                    identifier_system: fila.identifier_system,
                    identifier_value: fila.identifier_value,
                    service_code: fila.service_code,
                    service_label: fila.service_label,
                    patient_name: fila.patient_name === undefined ? null : fila.patient_name
                }
            });
        });
    });
}

function serviciosConCuenta(lista) {
    const cuenta = new Map();
    lista.forEach(function (item) {
        const servicio = servicioDe(item);
        if (!servicio) return;
        cuenta.set(servicio, (cuenta.get(servicio) || 0) + 1);
    });
    return [...cuenta.entries()].sort(function (izquierda, derecha) {
        return izquierda[0].localeCompare(derecha[0], 'es');
    });
}

function pintarServicios(lista, idSelect, claveEstado) {
    const select = document.getElementById(idSelect);
    if (!select) return;
    const servicios = serviciosConCuenta(lista);
    select.textContent = '';
    servicios.forEach(function (pareja) {
        const opcion = document.createElement('option');
        opcion.value = pareja[0];
        opcion.textContent = pareja[0] + ' (' + pareja[1] + ')';
        select.append(opcion);
    });
    const todos = document.createElement('option');
    todos.value = '';
    todos.textContent = 'Todos (' + lista.length + ')';
    select.append(todos);
    const valores = servicios.map(function (pareja) { return pareja[0]; });
    let elegido = estado[claveEstado];
    if (elegido === null) elegido = valores.length ? valores[0] : '';
    else if (elegido !== '' && valores.indexOf(elegido) === -1) elegido = valores.length ? valores[0] : '';
    estado[claveEstado] = elegido;
    select.value = elegido;
}

function filasDeServicio(lista, servicio) {
    if (servicio === '') return lista.slice();
    return lista.filter(function (item) { return servicioDe(item) === servicio; });
}

function mostrarResultado(titulo, tsvs, hoja) {
    ultimaAccion = { tsvs: tsvs.slice() };
    const aviso = document.getElementById('avisosResultado');
    const tituloEl = document.getElementById('avisosResultadoTitulo');
    const textoEl = document.getElementById('avisosResultadoTexto');
    if (!aviso || !tituloEl || !textoEl) return;
    tituloEl.textContent = titulo;
    textoEl.textContent = '';
    if (hoja) {
        textoEl.append('Pégalas en la hoja ');
        const fuerte = document.createElement('strong');
        fuerte.textContent = hoja;
        textoEl.append(fuerte, ' del libro, debajo de la última fila. Hasta que no estén en el libro, vuelven a salir al recargarlo.');
    } else {
        textoEl.append('Pégalas en la hoja de su servicio, debajo de la última fila. Hasta que no estén en el libro, vuelven a salir al recargarlo.');
    }
    mostrar(aviso, true);
}

function tituloDeAccion(accion, cuantas) {
    if (accion === 'renewal_done') return cuantas === 1 ? '1 renovación preparada' : cuantas + ' renovaciones preparadas';
    if (accion === 'renewal_declined') return '«No se renueva» preparado';
    if (accion === 'pickup_missed') return 'Recogida perdida preparada';
    return 'Recogida quitada';
}

function registrar(accion, items, hojaDe) {
    if (!items.length) return;
    const fechaRenovacion = document.getElementById('renovFecha');
    const occurredAt = accion === 'pickup_missed' || accion === 'pickup_cleared'
        ? hoyLocal()
        : (fechaRenovacion && fechaRenovacion.value ? fechaRenovacion.value : hoyLocal());
    const generadas = items.map(function (item) {
        return nuevaFila(accion, pacienteDe(item), {
            occurredAt: occurredAt,
            renovacion: item,
            citaPerdida: item.cita_perdida
        });
    });
    generadas.forEach(function (generada) { filasGeneradas.push(generada.row); });
    pintar();
    const hoja = hojaDe ? hojaDe(items[0]) : null;
    mostrarResultado(tituloDeAccion(accion, generadas.length), generadas.map(function (generada) { return generada.tsv; }), hoja);
}

function renovarItems(items) {
    registrar('renewal_done', items, function (item) { return hojas.get(item.patient_id) || null; });
}

function declinarItem(item) {
    registrar('renewal_declined', [item], function (elemento) { return hojas.get(elemento.patient_id) || null; });
}

function quitarRecogida(item) {
    registrar('pickup_cleared', [item], function (elemento) { return hojas.get(elemento.patient_id) || null; });
}

function pintarPestanas(renovaciones, recogidas) {
    const renovacionesEl = document.getElementById('pestanaRenovaciones');
    const recogidasEl = document.getElementById('pestanaRecogidas');
    if (renovacionesEl) renovacionesEl.textContent = 'Renovaciones (' + renovaciones + ')';
    if (recogidasEl) recogidasEl.textContent = 'Recogidas (' + recogidas + ')';
}

function pintarRenovaciones() {
    const servicio = estado.renovServicio;
    const visibles = filasDeServicio(listaRenovaciones, servicio);
    const caption = document.getElementById('tablaRenovacionesCaption');
    if (caption) {
        caption.textContent = (servicio === '' ? 'Todos los servicios' : servicio) + ': ' + visibles.length
            + ' fármacos con la validación a punto de caducar';
    }
    const cuerpo = document.querySelector('#tablaRenovaciones tbody');
    if (!cuerpo) return;
    cuerpo.textContent = '';
    casillas = [];
    visibles.forEach(function (item) {
        const fila = document.createElement('tr');

        const celdaCasilla = document.createElement('td');
        const casilla = document.createElement('input');
        casilla.type = 'checkbox';
        casilla.setAttribute('aria-label', 'Elegir ' + (item.identifier_value || '—'));
        casilla.addEventListener('change', actualizarBotonLote);
        celdaCasilla.append(casilla);
        fila.append(celdaCasilla);

        fila.append(crearCelda(textoPaciente(item.patient_name)));
        fila.append(crearCelda(item.identifier_value || '—'));
        fila.append(crearCelda(textoFarmaco(item)));
        fila.append(crearCelda(formatearFecha(item.inicio), true));
        fila.append(crearCelda(formatearFecha(item.caduca), true));

        const celdaPlazo = document.createElement('td');
        celdaPlazo.append(crearEtiqueta(textoPlazo(item.dias), clasePlazo(item.tramo)));
        fila.append(celdaPlazo);

        const celdaAcciones = document.createElement('td');
        const renovado = crearBoton('Renovado', 'nx-boton nx-boton--secundario nx-boton--pequeno');
        renovado.addEventListener('click', function () { renovarItems([item]); });
        const noRenueva = crearBoton('No se renueva', 'nx-boton nx-boton--discreto nx-boton--pequeno');
        noRenueva.addEventListener('click', function () { declinarItem(item); });
        celdaAcciones.append(renovado, noRenueva);
        fila.append(celdaAcciones);

        cuerpo.append(fila);
        casillas.push({ casilla: casilla, item: item });
    });
    actualizarBotonLote();
}

function pintarRecogidas() {
    const servicio = estado.recogServicio;
    const visibles = filasDeServicio(listaRecogidas, servicio);
    const caption = document.getElementById('tablaRecogidasCaption');
    if (caption) {
        caption.textContent = (servicio === '' ? 'Todos los servicios' : servicio) + ': ' + visibles.length
            + ' pacientes que faltaron a la recogida';
    }
    const cuerpo = document.querySelector('#tablaRecogidas tbody');
    if (!cuerpo) return;
    cuerpo.textContent = '';
    visibles.forEach(function (item) {
        const fila = document.createElement('tr');
        fila.append(crearCelda(textoPaciente(item.patient_name)));
        fila.append(crearCelda(item.identifier_value || '—'));
        fila.append(crearCelda(formatearFecha(item.cita_perdida), true));
        fila.append(crearCelda(String(item.dias), true));
        const celdaEstado = document.createElement('td');
        celdaEstado.append(crearEtiqueta(textoEstado(item.estado), claseEstado(item.estado)));
        fila.append(celdaEstado);
        const celdaAcciones = document.createElement('td');
        const quitar = crearBoton('Quitar', 'nx-boton nx-boton--discreto nx-boton--pequeno');
        quitar.addEventListener('click', function () { quitarRecogida(item); });
        celdaAcciones.append(quitar);
        fila.append(celdaAcciones);
        cuerpo.append(fila);
    });
}

function seleccionadas() {
    return casillas.filter(function (pareja) { return pareja.casilla.checked; }).map(function (pareja) { return pareja.item; });
}

function actualizarBotonLote() {
    const boton = document.getElementById('renovMarcar');
    const ayuda = document.getElementById('renovMarcarAyuda');
    if (!boton) return;
    const cuantas = seleccionadas().length;
    if (cuantas === 0) boton.textContent = 'Marcar como renovados';
    else if (cuantas === 1) boton.textContent = 'Marcar 1 como renovado';
    else boton.textContent = 'Marcar ' + cuantas + ' como renovados';
    boton.disabled = cuantas === 0 || estado.renovServicio === '';
    if (ayuda) {
        ayuda.textContent = estado.renovServicio === ''
            ? 'Elige un servicio para marcar en lote: cada servicio pega en su hoja.'
            : '';
    }
}

function pintarDatalist() {
    const lista = document.getElementById('recogPacientesLista');
    if (!lista) return;
    lista.textContent = '';
    [...pacientes.entries()].sort(function (izquierda, derecha) {
        return String(izquierda[0]).localeCompare(String(derecha[0]));
    }).forEach(function (pareja) {
        const opcion = document.createElement('option');
        opcion.value = pareja[1].paciente.identifier_value;
        opcion.textContent = textoPaciente(pareja[1].paciente.patient_name);
        lista.append(opcion);
    });
}

function pintar() {
    const hoy = hoyLocal();
    const filas = filasModelo.concat(filasGeneradas);
    listaRenovaciones = avisos.renovaciones(filas, { hoy: hoy });
    listaRecogidas = avisos.recogidas(filas, { hoy: hoy });
    pintarPestanas(listaRenovaciones.length, listaRecogidas.length);
    pintarServicios(listaRenovaciones, 'renovServicio', 'renovServicio');
    pintarServicios(listaRecogidas, 'recogServicio', 'recogServicio');
    pintarRenovaciones();
    pintarRecogidas();
    pintarDatalist();
}

function copiarExcelRenovaciones() {
    const filas = filasDeServicio(listaRenovaciones, estado.renovServicio);
    const lineas = ['CIP\tFármaco\tCaduca el\tDías'];
    filas.forEach(function (item) {
        lineas.push([item.identifier_value || '', textoFarmaco(item), formatearFecha(item.caduca), item.dias < 0 ? 'Caducada' : String(item.dias)].join('\t'));
    });
    return copiarConAviso(lineas.join('\n'), 'Copiado para Excel: pégalo en la primera celda.');
}

function copiarTextoRenovaciones() {
    const filas = filasDeServicio(listaRenovaciones, estado.renovServicio);
    const servicio = estado.renovServicio === '' ? 'Todos los servicios' : estado.renovServicio;
    const lineas = ['Renovaciones de receta · ' + servicio + ' · semana del ' + formatearFecha(lunesDeLaSemana(hoyLocal()))];
    filas.forEach(function (item) {
        if (item.dias < 0) {
            lineas.push('- ' + (item.identifier_value || '') + ' · ' + textoFarmaco(item) + ' · caducada el ' + formatearFecha(item.caduca));
        } else {
            const plazo = item.dias === 0 ? 'hoy' : item.dias + (item.dias === 1 ? ' día' : ' días');
            lineas.push('- ' + (item.identifier_value || '') + ' · ' + textoFarmaco(item) + ' · caduca el ' + formatearFecha(item.caduca) + ' (' + plazo + ')');
        }
    });
    return copiarConAviso(lineas.join('\n'), 'Texto copiado: pégalo en el correo.');
}

function copiarExcelRecogidas() {
    const filas = filasDeServicio(listaRecogidas, estado.recogServicio);
    const lineas = ['CIP\tCita perdida\tDías sin recoger\tEstado'];
    filas.forEach(function (item) {
        lineas.push([item.identifier_value || '', formatearFecha(item.cita_perdida), String(item.dias), textoEstado(item.estado)].join('\t'));
    });
    return copiarConAviso(lineas.join('\n'), 'Copiado para Excel: pégalo en la primera celda.');
}

function copiarTextoRecogidas() {
    const filas = filasDeServicio(listaRecogidas, estado.recogServicio);
    const servicio = estado.recogServicio === '' ? 'Todos los servicios' : estado.recogServicio;
    const lineas = ['Recogidas pendientes · ' + servicio + ' · semana del ' + formatearFecha(lunesDeLaSemana(hoyLocal()))];
    filas.forEach(function (item) {
        lineas.push('- ' + (item.identifier_value || '') + ' · cita perdida el ' + formatearFecha(item.cita_perdida)
            + ' · ' + item.dias + ' días sin recoger · ' + (item.estado === 'avisar' ? 'avisar al servicio' : 'en vigilancia'));
    });
    return copiarConAviso(lineas.join('\n'), 'Texto copiado: pégalo en el correo.');
}

function abrirDialogoRecogida() {
    const dialogo = document.getElementById('dialogoRecogida');
    const paciente = document.getElementById('recogPaciente');
    const cita = document.getElementById('recogCita');
    const ayuda = document.getElementById('recogPacienteAyuda');
    const errorPaciente = document.getElementById('recogPacienteError');
    const errorCita = document.getElementById('recogCitaError');
    if (!dialogo) return;
    if (paciente) paciente.value = '';
    if (cita) cita.value = hoyLocal();
    if (ayuda) ayuda.textContent = '';
    if (errorPaciente) errorPaciente.textContent = '';
    if (errorCita) errorCita.textContent = '';
    dialogo.showModal();
    if (paciente) paciente.focus();
}

function actualizarAyudaPaciente() {
    const paciente = document.getElementById('recogPaciente');
    const ayuda = document.getElementById('recogPacienteAyuda');
    if (!paciente || !ayuda) return;
    const encontrado = pacientes.get(normalizarCip(paciente.value));
    ayuda.textContent = encontrado
        ? textoPaciente(encontrado.paciente.patient_name) + ' · ' + (encontrado.paciente.service_label || '—')
        : '';
}

async function guardarRecogida() {
    const dialogo = document.getElementById('dialogoRecogida');
    const pacienteEl = document.getElementById('recogPaciente');
    const citaEl = document.getElementById('recogCita');
    const errorPaciente = document.getElementById('recogPacienteError');
    const errorCita = document.getElementById('recogCitaError');
    if (errorPaciente) errorPaciente.textContent = '';
    if (errorCita) errorCita.textContent = '';
    const encontrado = pacientes.get(normalizarCip(pacienteEl ? pacienteEl.value : ''));
    if (!encontrado) {
        if (errorPaciente) errorPaciente.textContent = 'Error: no hay ningún paciente con ese CIP en el libro.';
        return;
    }
    const cita = citaEl && citaEl.value ? citaEl.value : '';
    if (!cita) {
        if (errorCita) errorCita.textContent = 'Error: falta la fecha de la cita perdida.';
        return;
    }
    const generada = nuevaFila('pickup_missed', encontrado.paciente, { occurredAt: hoyLocal(), citaPerdida: cita });
    filasGeneradas.push(generada.row);
    try {
        await copiarTexto(generada.tsv);
    } catch (error) {
        /* La fila queda preparada aunque el portapapeles falle. */
    }
    if (dialogo) dialogo.close();
    pintar();
    mostrarResultado(tituloDeAccion('pickup_missed', 1), [generada.tsv], hojas.get(encontrado.paciente.patient_id) || null);
}

function conectar() {
    const renovServicio = document.getElementById('renovServicio');
    if (renovServicio) renovServicio.addEventListener('change', function () {
        estado.renovServicio = renovServicio.value;
        pintar();
    });
    const recogServicio = document.getElementById('recogServicio');
    if (recogServicio) recogServicio.addEventListener('change', function () {
        estado.recogServicio = recogServicio.value;
        pintar();
    });
    const renovFecha = document.getElementById('renovFecha');
    if (renovFecha && !renovFecha.value) renovFecha.value = hoyLocal();
    const marcar = document.getElementById('renovMarcar');
    if (marcar) marcar.addEventListener('click', function () { renovarItems(seleccionadas()); });
    const copiarExcelRenov = document.getElementById('renovCopiarExcel');
    if (copiarExcelRenov) copiarExcelRenov.addEventListener('click', function () { copiarExcelRenovaciones().catch(function () {}); });
    const copiarTextoRenov = document.getElementById('renovCopiarTexto');
    if (copiarTextoRenov) copiarTextoRenov.addEventListener('click', function () { copiarTextoRenovaciones().catch(function () {}); });
    const copiarExcelRecog = document.getElementById('recogCopiarExcel');
    if (copiarExcelRecog) copiarExcelRecog.addEventListener('click', function () { copiarExcelRecogidas().catch(function () {}); });
    const copiarTextoRecog = document.getElementById('recogCopiarTexto');
    if (copiarTextoRecog) copiarTextoRecog.addEventListener('click', function () { copiarTextoRecogidas().catch(function () {}); });
    const nuevo = document.getElementById('recogNuevo');
    if (nuevo) nuevo.addEventListener('click', abrirDialogoRecogida);
    const recogPaciente = document.getElementById('recogPaciente');
    if (recogPaciente) recogPaciente.addEventListener('input', actualizarAyudaPaciente);
    const cancelar = document.getElementById('recogCancelar');
    if (cancelar) cancelar.addEventListener('click', function () {
        const dialogo = document.getElementById('dialogoRecogida');
        if (dialogo) dialogo.close();
    });
    const guardar = document.getElementById('recogGuardar');
    if (guardar) guardar.addEventListener('click', function () { guardarRecogida(); });
    const copiarFilas = document.getElementById('avisosCopiarFilas');
    if (copiarFilas) copiarFilas.addEventListener('click', function () {
        if (!ultimaAccion) return;
        copiarConAviso(ultimaAccion.tsvs.join('\n'), 'Filas copiadas: pégalas en el libro.');
    });
}

function iniciar() {
    const sinLibro = document.getElementById('avisosSinLibro');
    const contenido = document.getElementById('avisosContenido');
    const imports = window.FarmaciaDataImports;
    const modelo = imports && typeof imports.getBridgeReadModel === 'function' ? imports.getBridgeReadModel() : null;
    const renovFecha = document.getElementById('renovFecha');
    if (renovFecha) renovFecha.value = hoyLocal();
    if (!modelo || !avisos) {
        mostrar(sinLibro, true);
        mostrar(contenido, false);
        return;
    }
    filasModelo = avisos.filasDelModelo(modelo);
    cargarPacientes(modelo);
    mostrar(sinLibro, false);
    mostrar(contenido, true);
    conectar();
    pintar();
    elegirPestanaPorHash();
    window.addEventListener('hashchange', elegirPestanaPorHash);
}

function elegirPestanaPorHash() {
    if (location.hash !== '#recogidas') return;
    customElements.whenDefined('nx-pestanas').then(function () {
        const pestana = document.getElementById('pestanaRecogidas');
        if (pestana && pestana.getAttribute('aria-selected') !== 'true') pestana.click();
    }).catch(function () {});
}

iniciar();
