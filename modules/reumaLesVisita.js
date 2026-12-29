(() => {
    'use strict';

    const porId = id => document.getElementById(id);
    const brote = porId('broteActual');
    const raiz = brote?.closest('.les-only');
    if (!raiz) return;

    const seguimiento = location.pathname.endsWith('/seguimiento.html');
    const campos = new Map();
    const clavesHistoria = ['Fecha_Diagnostico', 'Brotes_Previos'];
    const clavesIntervalo = ['Brote_Intervalo', 'Numero_Brotes_Intervalo', 'Fecha_Ultimo_Brote', 'Fin_Ultimo_Brote', 'Atencion_Intervalo', 'Evolucion_Intervalo'];
    const activo = valor => window.HubTools.normalizer.broteActivo(valor);
    const valor = (fila, clave) => String(fila?.[clave] ?? '').trim();
    const fechaVisible = fecha => /^\d{4}-\d{2}-\d{2}$/.test(fecha)
        ? fecha.split('-').reverse().join('/') : fecha;

    function nodo(etiqueta, clase, texto) {
        const elemento = document.createElement(etiqueta);
        elemento.className = clase;
        if (texto) elemento.textContent = texto;
        return elemento;
    }

    function campo(destino, clave, etiqueta, tipo, opciones = [], soloBrote = false) {
        const id = 'T3_LES_' + clave;
        const grupo = nodo('div', 'nx-campo');
        const label = nodo('label', 'nx-campo__etiqueta', etiqueta);
        label.htmlFor = id;
        const entrada = nodo(tipo === 'date' ? 'input' : 'select', 'nx-campo__control');
        entrada.id = id;
        if (tipo === 'date') entrada.type = tipo;
        if (tipo === 'select') {
            entrada.dataset.noCustomSelect = 'true';
            entrada.add(new Option('Sin registrar', ''));
            for (const opcion of opciones) entrada.add(new Option(opcion, opcion));
        }
        grupo.append(label, entrada);
        destino.append(grupo);
        campos.set(id, { etiqueta, entrada, grupo, soloBrote });
        return entrada;
    }

    function titulo(seccion, texto) {
        const cabecera = seccion.querySelector('.header-icon-text');
        const icono = cabecera.querySelector('i');
        cabecera.replaceChildren(icono, document.createTextNode(' ' + texto));
    }

    function seccionAntes(referencia, nombre) {
        const seccion = nodo('div', 'collapsible-section');
        const cabecera = referencia.querySelector('.collapsible-header').cloneNode(true);
        cabecera.type = 'button';
        const contenido = nodo('div', 'collapsible-content');
        seccion.append(cabecera, contenido);
        titulo(seccion, nombre);
        referencia.before(seccion);
        return contenido;
    }

    function apartado(contenido, nombre) {
        const bloque = nodo('div', 'indices-apartado');
        bloque.append(nodo('h5', '', nombre));
        contenido.append(bloque);
        return bloque;
    }

    const actividad = brote.closest('.collapsible-section');
    const organos = porId('lesCutaneo').closest('.collapsible-section');
    const controlesOrganos = [...organos.querySelectorAll('select[data-manifestacion]')];
    const historia = seccionAntes(actividad, seguimiento ? 'LES · Evolución desde la visita anterior' : 'LES · Historia clínica');
    const rejillaHistoria = nodo('div', 'nx-formulario');
    historia.append(rejillaHistoria);
    const referencia = nodo('p', 'info-note');
    const sdiAnterior = nodo('p', 'info-note');
    referencia.hidden = true;
    sdiAnterior.hidden = true;

    if (seguimiento) {
        historia.prepend(referencia);
    } else {
        campo(rejillaHistoria, 'Fecha_Diagnostico', 'Fecha de diagnóstico si consta', 'date');
        campo(rejillaHistoria, 'Brotes_Previos', 'Brotes previos de LES', 'select',
            ['Sin brotes previos conocidos', 'Uno', 'Dos o más', 'Desconocido']);
        const bloqueOrganos = apartado(historia, 'Antecedentes por órgano');
        const rejilla = nodo('div', 'manifestations-grid');
        bloqueOrganos.append(rejilla);
        for (const control of controlesOrganos) {
            campo(rejilla, 'Historia_' + control.id.slice(3), control.labels[0].textContent.trim(), 'select',
                ['Presente en antecedentes', 'Sin antecedente conocido']);
        }
    }

    if (seguimiento) {
        campo(rejillaHistoria, 'Brote_Intervalo', 'Brotes desde la visita anterior', 'select',
            ['Ninguno', 'Uno o más resueltos', 'Alguno en curso']);
        campo(rejillaHistoria, 'Numero_Brotes_Intervalo', 'Número de brotes del intervalo', 'select',
            ['Uno', 'Dos', 'Tres o más', 'Desconocido']);
        campo(rejillaHistoria, 'Fecha_Ultimo_Brote', 'Inicio del último brote del intervalo', 'date');
        campo(rejillaHistoria, 'Fin_Ultimo_Brote', 'Resolución del último brote del intervalo', 'date');
        campo(rejillaHistoria, 'Atencion_Intervalo', 'Atención urgente o ingreso desde la última visita', 'select',
            ['Ninguno', 'Urgencias', 'Ingreso', 'Urgencias e ingreso', 'Desconocido']);
        campo(rejillaHistoria, 'Evolucion_Intervalo', 'Evolución global desde la última visita', 'select',
            ['Mejoría', 'Estabilidad', 'Empeoramiento', 'Fluctuante']);
    }

    actividad.before(organos);
    titulo(organos, 'LES · Exploración por órgano hoy');
    for (const control of controlesOrganos) {
        control.options[0].textContent = 'Sin explorar / revisar';
    }
    if (seguimiento) {
        const evolucion = apartado(organos.querySelector('.collapsible-content'), 'Evolución por órgano');
        const rejilla = nodo('div', 'manifestations-grid');
        evolucion.append(rejilla);
        for (const control of controlesOrganos) {
            campo(rejilla, 'Evolucion_' + control.id.slice(3), control.labels[0].textContent.trim(), 'select',
                ['Nueva', 'Persistente', 'Recurrente', 'Resuelta', 'En estudio']);
        }
    }
    const exploracion = porId('lesManifestacionesDescripcion');
    exploracion.labels[0].textContent = 'Hallazgos de la exploración de hoy';
    exploracion.placeholder = '';

    titulo(actividad, 'LES · Actividad hoy');
    titulo(porId('evaDolorLes').closest('.collapsible-section'), 'LES · Impacto hoy');
    const contenidoActividad = actividad.querySelector('.collapsible-content');
    const complementarios = brote.closest('.indices-apartado');
    contenidoActividad.prepend(complementarios);
    complementarios.querySelector('h5').textContent = 'Brote actual y valoración global';
    const datosBrote = nodo('div', 'nx-formulario');
    porId('tipoBroteGroup').after(datosBrote);
    campo(datosBrote, 'Inicio_Brote_Actual', 'Fecha de inicio del brote actual', 'date', [], true);
    for (const control of controlesOrganos) {
        campo(datosBrote, 'Organo_Brote_' + control.id.slice(3), 'Brote actual · ' + control.labels[0].textContent.trim(),
            'select', ['Afectado', 'Sin afectación'], true);
    }

    const sdi = porId('sliccAcrSdi').closest('.indices-apartado');
    const contenidoDano = seccionAntes(actividad.nextElementSibling, 'LES · Daño acumulado');
    if (seguimiento) contenidoDano.append(sdiAnterior);
    // Se conservan las columnas antiguas solo para consultar actos previos.
    contenidoDano.append(sdi);

    function sincronizarBrote() {
        const visible = activo(brote.value);
        for (const { entrada, grupo, soloBrote } of campos.values()) {
            if (!soloBrote) continue;
            grupo.hidden = !visible;
            grupo.style.display = visible ? '' : 'none';
            entrada.disabled = !visible;
            if (!visible) entrada.value = '';
        }
    }

    brote.addEventListener('change', sincronizarBrote);
    brote.addEventListener('input', sincronizarBrote);
    document.addEventListener('reset', () => setTimeout(sincronizarBrote, 0));
    document.addEventListener('DOMContentLoaded', sincronizarBrote);
    sincronizarBrote();

    const columnas = [

        ...clavesHistoria.map(clave => 'T3_LES_' + clave),
        ...controlesOrganos.map(control => 'T3_LES_Historia_' + control.id.slice(3)),
        ...clavesIntervalo.map(clave => 'T3_LES_' + clave),
        ...controlesOrganos.map(control => 'T3_LES_Organo_Brote_' + control.id.slice(3)),
        ...controlesOrganos.map(control => 'T3_LES_Evolucion_' + control.id.slice(3)),
        ...['Inicio_Brote_Actual', 'Estado_Revision_Dano', 'Fecha_Valoracion_Dano']
            .map(clave => 'T3_LES_' + clave)
    ];

    function recoger() {
        const datos = Object.fromEntries(columnas.map(clave => [clave, '']));
        for (const [clave, { entrada, soloBrote }] of campos) {
            datos[clave] = soloBrote && !activo(brote.value) ? '' : entrada.value.trim();
        }
        return datos;
    }

    function restaurar(fila) {
        for (const [clave, { entrada, soloBrote }] of campos) {
            entrada.value = soloBrote && !activo(brote.value) ? '' : valor(fila, clave);
        }
        const datoPrevio = [valor(fila,'T3_LES_Estado_Revision_Dano'), fechaVisible(valor(fila,'T3_LES_Fecha_Valoracion_Dano'))].filter(Boolean);
        if (datoPrevio.length && document.documentElement.classList.contains('reu-consulta')) {
            contenidoDano.prepend(nodo('p','info-note',datoPrevio.join(' · ')));
        }
        sincronizarBrote();
    }

    function nota(fila) {
        const lineas = [];
        const evolucion = [];
        for (const [clave, { etiqueta, soloBrote }] of campos) {
            if (soloBrote && !activo(fila?.broteActual ?? fila?.Brote_Actual ?? brote.value)) continue;
            const dato = valor(fila, clave);
            if (!dato) continue;
            const texto = etiqueta + ': ' + fechaVisible(dato);
            if (clave.startsWith('T3_LES_Evolucion_')) evolucion.push(texto);
            else lineas.push(clave.startsWith('T3_LES_Historia_') ? 'Antecedente ' + texto : texto);
        }
        if (evolucion.length) lineas.push('Evolución por órgano: ' + evolucion.join('; '));
        return lineas.join('\n');
    }

    function previo(fila, historial = []) {
        const fechaVisita = valor(fila, 'Fecha_Visita') || valor(fila, 'fechaVisita');
        const impacto = valor(fila, 'EVA_Global_LES');
        const actividad = valor(fila, 'SLEDAI_2K') || valor(fila, 'sledai2kResult');
        referencia.hidden = !fechaVisita;
        referencia.textContent = fechaVisita
            ? 'Visita anterior del ' + fechaVisible(fechaVisita) + (actividad ? ' · SLEDAI-2K registrado: ' + actividad : '')
                + (impacto ? ' · EVA global del paciente: ' + impacto : '')
            : '';
        const referencias = [fila, ...historial]
            .filter(acto => acto && (!acto.pathology || acto.pathology === 'les'))
            .map(acto => ({
                sdi: valor(acto, 'SLICC_SDI') || valor(acto, 'SLICC_ACR_SDI') || valor(acto, 'sliccAcrSdi'),
                fechaDano: valor(acto, 'T3_LES_Fecha_Valoracion_Dano'),
                fechaActo: valor(acto, 'Fecha_Visita') || valor(acto, 'fechaVisita')
            }))
            .filter(({ sdi, fechaDano, fechaActo }) => /^\d+$/.test(sdi) && (fechaDano || fechaActo));
        const dano = referencias[0];
        sdiAnterior.hidden = !dano;
        sdiAnterior.textContent = dano ? 'SDI previo: ' + dano.sdi
            + (dano.fechaDano ? ' · valoración del ' : ' · registrado en la visita del ')
            + fechaVisible(dano.fechaDano || dano.fechaActo) : '';
    }

    window.HubTools.lesVisita = { columnas, recoger, restaurar, nota, previo };
})();
