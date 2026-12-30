(function () {
    'use strict';

    const porId = id => document.getElementById(id);
    const actividad = porId('esspriSequedad')?.closest('.collapsible-section');
    if (!actividad) return;
    const esSeguimiento = location.pathname.endsWith('/seguimiento.html');
    const campos = [];
    const pruebas = [];
    const opcionesEstado = ['Realizada', 'Pendiente', 'No realizada'];

    function crear(etiqueta, clase, texto) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (texto) nodo.textContent = texto;
        return nodo;
    }

    function seccionAntes(referencia, titulo) {
        const seccion = crear('div', 'collapsible-section');
        const boton = crear('button', 'collapsible-header');
        boton.type = 'button';
        boton.append(
            crear('span', 'header-icon-text', titulo),
            crear('i', 'fas fa-chevron-down arrow')
        );
        const contenido = crear('div', 'collapsible-content');
        seccion.append(boton, contenido);
        referencia.before(seccion);
        return contenido;
    }

    function campo(destino, sufijo, etiqueta, tipo, opciones) {
        const clave = 'T3_SJ_' + sufijo;
        const grupo = crear('div', 'nx-campo');
        const label = crear('label', 'nx-campo__etiqueta', etiqueta);
        const control = crear(tipo, 'nx-campo__control');
        control.id = clave;
        label.htmlFor = clave;
        if (tipo === 'select') {
            control.dataset.noCustomSelect = 'true';
            control.add(new Option('Sin registrar', ''));
            for (const opcion of opciones) control.add(new Option(opcion, opcion));
        }
        grupo.append(label, control);
        destino.append(grupo);
        campos.push({ clave, etiqueta, control });
        return control;
    }

    function mover(id, destino) {
        destino.append(porId(id).closest('.nx-campo'));
    }

    const sintomas = seccionAntes(actividad, 'Síntomas e impacto');
    for (const [titulo, eva, clave, etiqueta] of [
        ['Síntomas orales', 'evaSequedadOral', 'Sintomas_Orales', 'Necesita beber para deglutir alimentos secos'],
        ['Síntomas oculares', 'evaSequedadOcular', 'Sintomas_Oculares', 'Sensación de arenilla ocular']
    ]) {
        sintomas.append(crear('h5', '', titulo));
        mover(eva, sintomas);
        campo(sintomas, clave, etiqueta, 'select', ['Sí', 'No', 'No valorado']);
    }
    sintomas.append(crear('h5', '', 'Impacto y ESSPRI'));
    for (const id of ['evaFatigaSjogren', 'evaDolorSjogren', 'evaGlobalSjogren',
        'esspriSequedad', 'esspriFatiga', 'esspriDolor', 'esspriResult']) {
        mover(id, sintomas);
    }

    const manifestaciones = porId('sjogrenGlandular').closest('.collapsible-section');
    manifestaciones.after(actividad);
    actividad.querySelector('.header-icon-text').textContent = 'Actividad sistémica · ESSDAI';

    const analitica = porId('testSchirmer').closest('.collapsible-section');
    const pruebasOculares = seccionAntes(analitica, 'Pruebas objetivas oculares');
    for (const [prueba, titulo, metodos, unidades] of [
        ['Schirmer', 'Schirmer', ['Sin anestesia', 'Con anestesia', 'Otro método', 'No consta'], ['mm', 'mm/5 min']],
        ['Tincion', 'Tinción ocular', ['Fluoresceína', 'Verde de lisamina', 'Rosa de Bengala', 'Combinada', 'Otro método', 'No consta'],
            ['OSS', 'van Bijsterveld', 'Oxford', 'NEI', 'Otra escala', 'No consta']]
    ]) {
        pruebasOculares.append(crear('h5', '', titulo));
        const grupo = crear('div', 'manifestations-grid');
        pruebasOculares.append(grupo);
        for (const [lado, ojo] of [['OD', 'ojo derecho'], ['OI', 'ojo izquierdo']]) {
            const panel = crear('div');
            panel.append(crear('h5', '', ojo[0].toUpperCase() + ojo.slice(1)));
            grupo.append(panel);
            const prefijo = prueba + '_' + lado + '_';
            const estado = campo(panel, prefijo + 'Estado', 'Estado · ' + ojo, 'select', opcionesEstado);
            const fecha = campo(panel, prefijo + 'Fecha', 'Fecha · ' + ojo, 'input');
            fecha.type = 'date';
            const metodo = campo(panel, prefijo + 'Metodo', 'Método · ' + ojo, 'select', metodos);
            const resultado = campo(panel, prefijo + 'Resultado', 'Resultado · ' + ojo, 'input');
            resultado.type = 'number';
            resultado.min = '0';
            resultado.step = 'any';
            const medida = campo(panel, prefijo + 'Unidad', 'Unidad o escala · ' + ojo, 'select', unidades);
            const actualizarEstado = () => {
                const bloqueado = estado.value === 'Pendiente' || estado.value === 'No realizada';
                resultado.disabled = bloqueado;
                medida.disabled = bloqueado;
                if (bloqueado) {
                    resultado.value = '';
                    medida.value = '';
                }
            };
            estado.addEventListener('change', actualizarEstado);
            estado.closest('form')?.addEventListener('reset', () => queueMicrotask(actualizarEstado));
            pruebas.push({ titulo, ojo, controles: [estado, fecha, metodo, resultado, medida], actualizarEstado });
        }
    }

    const historico = crear('div');
    historico.hidden = true;
    pruebasOculares.append(historico);
    for (const id of ['testSchirmer', 'tincionOcular']) {
        const control = porId(id);
        control.closest('.nx-campo').hidden = true;
    }

    const referencia = crear('div');
    referencia.hidden = true;
    if (esSeguimiento) {
        const evolucion = seccionAntes(sintomas.parentElement, 'Desde la visita anterior');
        evolucion.append(referencia);
        const cambios = ['Mejoría', 'Sin cambios', 'Empeoramiento', 'No valorado'];
        campo(evolucion, 'Cambios_Orales', 'Evolución oral', 'select', cambios);
        campo(evolucion, 'Cambios_Oculares', 'Evolución ocular', 'select', cambios);
        campo(evolucion, 'Cambios_Sistemicos', 'Evolución sistémica', 'select', cambios);
        campo(evolucion, 'Actuacion', 'Actuación principal', 'select',
            ['Mantener plan', 'Revisar plan', 'Solicitar valoración o pruebas', 'Otra actuación']);
        const cuidados = ['Revisados', 'Indicados o reforzados', 'Pendientes', 'No valorados'];
        campo(evolucion, 'Cuidados_Orales', 'Cuidados orales', 'select', cuidados);
        campo(evolucion, 'Cuidados_Oculares', 'Cuidados oculares', 'select', cuidados);
        const coordinacion = ['En seguimiento', 'Valoración solicitada', 'Valoración pendiente', 'No precisa'];
        campo(evolucion, 'Coordinacion_Oftalmologia', 'Coordinación con Oftalmología', 'select', coordinacion);
        campo(evolucion, 'Coordinacion_Salud_Oral', 'Coordinación con Salud Oral', 'select', coordinacion);
    }

    function valor(fila, ...claves) {
        for (const clave of claves) {
            const dato = fila?.[clave];
            if (dato !== '' && dato !== null && dato !== undefined) return String(dato);
        }
        return '';
    }

    function historicos(fila) {
        return [
            ['Schirmer', valor(fila, 'Test_Schirmer', 'testSchirmer')],
            ['Tinción ocular', valor(fila, 'Tincion_Ocular', 'tincionOcular')]
        ].filter(([, dato]) => dato).map(([titulo, dato]) => titulo + ' · ' + dato);
    }

    function mostrar(panel, titulo, lineas) {
        panel.replaceChildren();
        panel.hidden = !lineas.length;
        if (!lineas.length) return;
        panel.append(crear('h5', '', titulo));
        for (const linea of lineas) {
            const parrafo = crear('p', 'reu-antecedente', linea);
            panel.append(parrafo);
        }
    }

    function textosPruebas(fila, prueba) {
        const etiquetas = ['Estado', 'Fecha', 'Método', 'Resultado', 'Unidad o escala'];
        return pruebas.flatMap(({ titulo, ojo, controles }) => {
            if (prueba && titulo !== prueba) return [];
            const detalles = controles.flatMap((control, i) => {
                const dato = valor(fila, control.id);
                return dato ? [etiquetas[i] + ' ' + dato] : [];
            });
            return detalles.length ? [titulo + ' · ' + ojo + ' · ' + detalles.join(' · ')] : [];
        });
    }

    function fechaActo(fila) {
        return HubTools.reumaProfile.lab.fecha(fila.Fecha_Visita ?? fila.fechaVisita);
    }

    function fechaVisible(fecha) {
        return fecha.split('-').reverse().join('/');
    }

    function essdaiDocumentado(fila) {
        return HubTools.scores.textoIndiceRegistrado(fila, 'essdaiResult',
            valor(fila, 'ESSDAI_Result', 'essdaiResult', 'ESSDAI'));
    }

    function ultimoEssdai(fila, fecha, historial) {
        const cip = valor(fila, 'ID_Paciente', 'cip', 'idPaciente');
        if (!cip || !fecha) return '';

        const candidatos = historial
            .filter(acto => valor(acto, 'ID_Paciente', 'cip', 'idPaciente') === cip
                && valor(acto, 'pathology', 'diagnosticoPrimario') === 'sjogren')
            .map(acto => ({ fecha: fechaActo(acto), actividad: essdaiDocumentado(acto) }))
            .filter(acto => acto.fecha && acto.fecha < fecha && acto.actividad)
            .sort((a, b) => b.fecha.localeCompare(a.fecha));
        const [ultimo, siguiente] = candidatos;
        if (!ultimo) return '';
        if (ultimo.fecha === siguiente?.fecha) {
            return 'Último ESSDAI documentado · Varios registros del ' + fechaVisible(ultimo.fecha);
        }
        return 'Último ESSDAI documentado · ' + ultimo.actividad + ' el ' + fechaVisible(ultimo.fecha);
    }

    window.HubTools ||= {};
    window.HubTools.sjogrenVisita = {
        schirmer: fila => textosPruebas(fila, 'Schirmer'),
        columnas: campos.map(({ clave }) => clave),
        recoger() {
            return Object.fromEntries(campos.map(({ clave, control }) => [clave, control.value]));
        },
        restaurar(fila) {
            for (const { clave, control } of campos) control.value = valor(fila, clave);
            for (const prueba of pruebas) prueba.actualizarEstado();
            mostrar(historico, 'Resultados históricos sin desglose', historicos(fila));
        },
        nota(fila) {
            const textos = campos.filter(({ clave }) => !/^T3_SJ_(Schirmer|Tincion)_/.test(clave))
                .flatMap(({ clave, etiqueta }) => {
                    const dato = valor(fila, clave);
                    return dato ? [etiqueta + ' · ' + dato] : [];
                });
            return [...textos, ...textosPruebas(fila)].join('\n');
        },
        previo(fila, historial) {
            const fecha = fechaActo(fila);
            const sintomas = [
                ['Sequedad oral EVA', 'EVA_Sequedad_Oral', 'evaSequedadOral'],
                ['Sequedad ocular EVA', 'EVA_Sequedad_Ocular', 'evaSequedadOcular'],
                ['ESSPRI', 'ESSPRI_Result', 'esspriResult']
            ].flatMap(([etiqueta, ...claves]) => {
                const dato = valor(fila, ...claves);
                return dato ? [etiqueta + ' ' + dato] : [];
            });
            const actividad = essdaiDocumentado(fila);
            const lineas = [];
            if (sintomas.length) lineas.push('Síntomas e impacto · ' + sintomas.join(' · '));
            lineas.push('Actividad sistémica · ESSDAI ' + (actividad || 'sin registrar'));
            if (!actividad) {
                const anterior = ultimoEssdai(fila, fecha, historial);
                if (anterior) lineas.push(anterior);
            }
            lineas.push(...textosPruebas(fila));
            lineas.push(...historicos(fila).map(linea => 'Histórico sin desglose · ' + linea));
            mostrar(referencia, 'Referencia de la visita previa · ' + (fecha ? fechaVisible(fecha) : 'Sin fecha registrada'), lineas);
        }
    };
})();
