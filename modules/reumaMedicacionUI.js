/* REU-09.1 · Editor único de prescripciones de Reuma para primera visita y seguimiento. */
(function (root) {
    'use strict';
    const hub = root.HubTools ||= {};
    const familias = {
        Sistemicos: ['Tratamientos sistémicos', 'sistemico', 'Sistemico'],
        FAMEs: ['FAMEs', 'fame', 'Fame'],
        Biologicos: ['Biológicos', 'biologico', 'Biologico']
    };
    const familiaLocal = 'LocalesSjogren';
    familias[familiaLocal] = ['Productos locales para la sequedad', 'local-sjogren', 'LocalSjogren'];
    const diagnostico = () => document.getElementById('diagnosticoPrimario');
    const esSjogren = () => diagnostico()?.value === 'sjogren';
    const campos = ['farmaco', 'dosis', 'via', 'pauta', 'pautaOtro', 'induccion', 'registro', 'principio'];
    const receta = datos => Object.fromEntries(campos.map(k => [k, String(datos?.[k] ?? '').trim()]));
    const contenedor = () => document.getElementById('reuMedicacion');
    const primera = () => contenedor().dataset.visita === 'primera';
    const tipo = familia => (primera() ? 'plan-' : 'cambio-') + familias[familia][1];
    let lineas = [];
    let observaciones, estado, resumen, accesoLocal;

    function linea(familia, anterior = null, finalidad = '') {
        return {
            familia, finalidad, anterior, actual: receta(anterior), decision: anterior ? '' : 'Prescribir',
            adherencia: '', motivo: '', efectos: '', detalle: '', fh: ''
        };
    }

    function leer() {
        // Las filas disponibles para elegir por primera vez no son prescripciones.
        const ocupadas = lineas.filter(l => l.anterior ||
            (l.actual?.farmaco && (esSjogren() || l.familia !== familiaLocal)));
        return {
            lineas: ocupadas.map(({ finalidad, ...l }) => ({
                ...l, ...(esSjogren() && finalidad ? { finalidad } : {}), anterior: l.anterior && { ...l.anterior }, actual: l.actual && { ...l.actual }
            })),
            observaciones: observaciones?.value || ''
        };
    }

    function modificada(l) {
        return l.decision === 'Ajustar' && campos.some(k => l.anterior[k] !== l.actual[k]);
    }

    function aviso(l) {
        if (l.decision === 'Ajustar') {
            if (!modificada(l)) return 'Modifica la prescripción o desmarca Ajustar.';
            for (const k of ['farmaco', 'dosis', 'via', 'pauta']) {
                if (l.anterior[k] && !l.actual[k].trim()) return 'Completa la prescripción antes de guardar el ajuste.';
            }
        }
        if (l.actual?.pauta === 'OTRO' && !l.actual.pautaOtro.trim() &&
            ['Prescribir', 'Ajustar'].includes(l.decision)) return 'Indica la otra pauta.';
        if (l.motivo === 'Efectos adversos' && l.efectos === 'No') return 'Revisa el motivo y los efectos adversos.';
        return '';
    }

    function error() {
        const pendiente = leer().lineas.find(l => aviso(l));
        return pendiente ? familias[pendiente.familia][0] + ' · ' + aviso(pendiente) : '';
    }

    function nodo(tag, clase, ...hijos) {
        const el = document.createElement(tag);
        el.className = clase;
        el.append(...hijos);
        return el;
    }

    function boton(texto, accion, variante = 'secundario') {
        const b = nodo('button', 'nx-boton nx-boton--pequeno nx-boton--' + variante, texto);
        b.type = 'button';
        b.addEventListener('click', accion);
        return b;
    }

    function campo(titulo, control) {
        control.classList.add('nx-campo__control');
        return nodo('label', 'nx-campo', nodo('span', 'nx-campo__etiqueta', titulo), control);
    }

    function actualizar(cambio = false) {
        const previas = lineas.filter(l => l.anterior);
        const revisadas = previas.filter(l => l.decision && !aviso(l)).length;
        const solicitudes = lineas.filter(l => l.fh).length;
        if (!primera()) {
            estado.textContent = !previas.length ? 'Sin prescripciones previas registradas'
                : !revisadas ? 'Sin revisar' : revisadas + ' de ' + previas.length + ' revisados';
            estado.className = 'nx-etiqueta' + (revisadas && revisadas === previas.length ? ' nx-etiqueta--ok' : '');
        }
        resumen.textContent = solicitudes ? 'Selección para Farmacia Hospitalaria · ' + solicitudes : '';
        hub.form.refreshOpenCollapsibles?.();
        if (cambio) contenedor().dispatchEvent(new Event('change', { bubbles: true }));
    }

    function grupo(titulo, opciones, valor, elegir) {
        const botones = nodo('div', 'nx-acciones');
        const bloque = nodo('div', 'reu-med-grupo', nodo('span', 'nx-campo__etiqueta', titulo), botones);
        bloque.setAttribute('role', 'group');
        bloque.setAttribute('aria-label', titulo);
        for (const opcion of opciones) {
            const activo = opcion === valor;
            const texto = opcion === 'Discontinuación' ? 'Notificar a FH' : opcion;
            const b = boton(texto, () => elegir(activo ? '' : opcion, texto), activo ? 'principal' : 'secundario');
            b.setAttribute('aria-pressed', String(activo));
            botones.append(b);
        }
        return bloque;
    }

    function cambiarDecision(l, decision) {
        const retirar = l.fh && (l.decision === 'Discontinuar' || decision === 'Discontinuar' || l.decision === 'Ajustar');
        if ((retirar || modificada(l) || l.adherencia || l.motivo || l.efectos || l.detalle) &&
            !root.confirm('¿Descartar los cambios de esta línea?' + (retirar ? ' Se retirará su selección para Farmacia.' : ''))) return false;
        Object.assign(l, linea(l.familia, l.anterior), { decision, fh: retirar ? '' : l.fh });
        if (decision === 'Discontinuar') l.actual = null;
        return true;
    }

    function prescripcion(rx) {
        const pauta = rx.pauta === 'OTRO' ? rx.pautaOtro
            : root.FarmaciaPautasCatalog?.getPautaOptions().find(o => o.value === rx.pauta)?.label || rx.pauta;
        const induccion = rx.induccion === 'SI' ? 'Con inducción' : rx.induccion === 'NO' ? 'Sin inducción' : '';
        return nodo('div', 'reu-med-receta', nodo('strong', '', rx.farmaco),
            nodo('div', 'nx-campo__ayuda', [rx.dosis, rx.via, pauta, induccion].filter(Boolean).join(' · ')));
    }

    // CIMA identifica la presentación. Cambiarla en un ajuste no redefine la pauta ni la dosis.
    function editorLocal(l, alCambiar) {
        const rx = l.actual;
        const producto = document.createElement('select');
        producto.dataset.noCustomSelect = 'true';
        producto.append(new Option('Seleccionar', ''));
        for (const nombre of hub.medicacionDatos.productosLocales) producto.append(new Option(nombre, nombre));
        producto.value = rx.farmaco;
        producto.disabled = Boolean(l.anterior);
        const dosis = document.createElement('input');
        dosis.type = 'text';
        dosis.value = rx.dosis;
        dosis.disabled = !rx.farmaco;
        producto.addEventListener('change', () => {
            if (rx.farmaco && !root.confirm('¿Cambiar el producto y borrar su dosis o frecuencia?')) {
                producto.value = rx.farmaco;
                return;
            }
            rx.farmaco = producto.value;
            rx.dosis = dosis.value = '';
            dosis.disabled = !rx.farmaco;
            limpiarFinalidad(l, producto);
            alCambiar();
            actualizar(true);
        });
        dosis.addEventListener('input', () => {
            rx.dosis = dosis.value;
            alCambiar();
        });
        return nodo('div', 'nx-formulario nx-formulario--estirar',
            campo('Producto local', producto), campo('Dosis o frecuencia', dosis));
    }

    function limpiarFinalidad(l, control) {
        l.finalidad = '';
        const finalidad = control.closest('[data-reu-linea]')?.querySelector('[data-finalidad-reu]');
        if (finalidad) finalidad.value = '';
    }

    function editor(l, principal, alCambiar) {
        if (l.familia === familiaLocal) return editorLocal(l, alCambiar);
        const rx = l.actual;
        const base = familias[l.familia];
        const prefijo = primera() ? base[1] : 'cambio' + base[2];
        const nombres = rx.farmaco ? ['No', rx.farmaco] : ['No'];
        const fila = hub.form.createTreatmentLine(tipo(l.familia), nombres, false, l.familia);
        if (principal || l.anterior) fila.classList.remove('treatment-extra');
        hub.form.wirePautaControls(fila);
        const controles = fila.querySelector('.treatment-controls');
        const select = controles.querySelector('.treatment-select');
        const buscador = controles.querySelector('.drug-autocomplete');
        const entrada = buscador.querySelector('.drug-autocomplete__input');
        const alerta = nodo('div', 'nx-campo__ayuda');
        alerta.setAttribute('role', 'status');
        if (principal) select.id = prefijo + 'Select';
        select.dataset.mode = l.anterior ? 'adjust' : 'new';
        select.value = rx.farmaco || 'No';
        entrada.value = rx.farmaco;
        entrada.setAttribute('aria-label', 'Buscar medicamento CIMA · ' + base[0]);
        entrada.addEventListener('focus', () => entrada.select());
        const datos = nodo('div', 'nx-formulario nx-formulario--estirar');
        const camposRx = [
            ['dosis', 'dose-input', 'Dose', 'Dosis'], ['via', 'via-select', 'Via', 'Vía'],
            ['pauta', 'pauta-select', 'Pauta', 'Pauta'], ['induccion', 'induccion-select', 'Induccion', '¿Con inducción?'],
            ['pautaOtro', 'pauta-otro', 'PautaOtro', 'Otra pauta']
        ];
        const inputs = {};
        for (const [k, clase, sufijo, etiqueta] of camposRx) {
            const control = controles.querySelector('.treatment-' + clase);
            if (!control) continue;
            if (principal) control.id = prefijo + sufijo;
            inputs[k] = control;
            control.addEventListener(control.tagName === 'SELECT' ? 'change' : 'input', () => {
                rx[k] = control.value;
                if (k === 'pauta') {
                    if (rx.pauta !== 'OTRO') rx.pautaOtro = '';
                    inputs.pautaOtro.parentElement.hidden = rx.pauta !== 'OTRO';
                }
                alCambiar();
            });
            datos.append(campo(etiqueta, control));
        }
        function sincronizar() {
            for (const [clave, control] of Object.entries(inputs)) {
                control.disabled = !rx.farmaco;
                control.value = rx[clave];
            }
            inputs.pautaOtro.hidden = inputs.pautaOtro.parentElement.hidden = rx.pauta !== 'OTRO';
        }
        sincronizar();
        controles.replaceChildren(nodo('div', 'nx-campo', nodo('span', 'nx-campo__etiqueta',
            'Presentación del medicamento · CIMA'), buscador, alerta), datos);

        select.__reuAcepta = drug => {
            alerta.textContent = '';
            const mismo = rx.farmaco === drug?.name && rx.registro === String(drug?.nregistro || '');
            if (mismo) return true;
            if (l.anterior) {
                if (!drug?.principio_activo || !l.anterior.principio ||
                    l.anterior.principio.toUpperCase() !== drug.principio_activo.trim().toUpperCase()) {
                    alerta.textContent = 'Para un principio activo diferente o sin confirmar, usa Añadir tratamiento.';
                    actualizar();
                    return false;
                }
                return true;
            }
            return !rx.farmaco || root.confirm('¿Retirar la prescripción de esta línea y su selección para Farmacia?');
        };
        select.addEventListener('change', () => {
            const drug = select.__picked;
            const farmaco = select.value === 'No' ? '' : select.value;
            const registro = String(drug?.nregistro || '');
            if (farmaco === rx.farmaco && registro === rx.registro) return;
            if (!l.anterior) {
                Object.assign(rx, receta());
                limpiarFinalidad(l, entrada);
            }
            Object.assign(rx, { farmaco, registro, principio: drug?.principio_activo || '' });
            l.fh = '';
            sincronizar();
            alCambiar(true);
        });
        return fila;
    }

    function pintarLinea(l, principal) {
        const art = nodo('article', 'reu-med-linea');
        art.dataset.reuLinea = l.anterior ? 'previa' : 'nueva';
        const fila = nodo('div', 'reu-med-fila');
        const alerta = nodo('div', 'reu-med-aviso');
        alerta.setAttribute('role', 'status');
        const farmacia = nodo('div', 'reu-med-fh');
        function repintar(texto) {
            const nueva = pintarLinea(l, principal);
            art.replaceWith(nueva);
            Array.from(nueva.querySelectorAll('button')).find(b => b.textContent === texto)?.focus({ preventScroll: true });
            actualizar(true);
        }
        function elegir(k, v, texto) {
            if (k === 'decision') {
                if (!cambiarDecision(l, v)) return;
            } else {
                if (k === 'efectos' && v !== 'Sí') {
                    if (l.detalle && !root.confirm('¿Descartar la descripción del efecto adverso?')) return;
                    l.detalle = '';
                }
                l[k] = v;
            }
            repintar(texto);
        }
        function opciones(k, titulo, lista) {
            return grupo(titulo, lista, l[k], (valor, texto) => elegir(k, valor, texto));
        }
        function alCambiar(refrescarFH = false) {
            if (refrescarFH && l.familia !== familiaLocal) {
                const baja = l.decision === 'Discontinuar';
                farmacia.replaceChildren(opciones('fh', 'Farmacia Hospitalaria', baja ? ['Discontinuación'] : ['Inicio', 'Switch']));
                if (!baja && !l.actual.farmaco) farmacia.querySelectorAll('button').forEach(b => { b.disabled = true; });
                if (baja && l.fh) farmacia.append(nodo('span', 'nx-campo__ayuda', 'Aviso seleccionado. Copiarlo no lo envía.'));
            }
            alerta.textContent = aviso(l);
            actualizar();
        }
        if (l.anterior) {
            fila.append(prescripcion(l.anterior), opciones('decision', 'Decisión en esta visita', ['Mantener', 'Ajustar', 'Discontinuar']), farmacia);
            art.append(fila);
        } else {
            const eliminar = boton('Eliminar', () => {
                if (l.actual.farmaco && !root.confirm('¿Eliminar esta prescripción y su selección para Farmacia?')) return;
                lineas = lineas.filter(otra => otra !== l);
                pintarFamilia(l.familia);
                actualizar(true);
            }, 'peligro');
            eliminar.classList.add('remove-treatment-line-btn');
            fila.append(farmacia, eliminar);
            art.append(editor(l, principal, alCambiar), fila);
        }
        const finalidad = document.createElement('select');
        finalidad.dataset.noCustomSelect = 'true';
        finalidad.dataset.finalidadReu = 'true';
        finalidad.append(new Option('No consta', ''));
        for (const valor of hub.medicacionDatos.finalidades) finalidad.append(new Option(valor, valor));
        finalidad.value = l.finalidad || '';
        finalidad.addEventListener('change', () => {
            l.finalidad = finalidad.value;
            actualizar(true);
        });
        const campoFinalidad = campo('Finalidad del tratamiento', finalidad);
        campoFinalidad.dataset.reuCampoFinalidad = 'true';
        campoFinalidad.hidden = !esSjogren();
        art.append(campoFinalidad);
        if (l.decision === 'Mantener') {
            art.append(opciones('adherencia', 'Adherencia', ['Buena', 'Regular', 'Mala', 'No evaluada']));
        }
        if (l.decision === 'Ajustar' || l.decision === 'Discontinuar') {
            const ajuste = l.decision === 'Ajustar';
            const bloque = nodo('div', 'reu-med-detalle');
            if (ajuste) bloque.append(editor(l, false, alCambiar));
            const motivo = document.createElement('select');
            motivo.dataset.noCustomSelect = 'true';
            motivo.append(new Option('No consta', ''));
            const motivos = ajuste ? ['Respuesta insuficiente', 'Tolerabilidad', 'Efectos adversos', 'Optimización', 'Cambio de presentación', 'Otro']
                : ['Falta de eficacia', 'Pérdida de eficacia', 'Efectos adversos', 'Remisión', 'Decisión del paciente', 'Otro'];
            for (const m of motivos) motivo.append(new Option(m, m));
            motivo.value = l.motivo === 'No consta' ? '' : l.motivo;
            motivo.addEventListener('change', () => { l.motivo = motivo.value; alCambiar(); });
            bloque.append(nodo('div', 'nx-formulario nx-formulario--estirar',
                campo(ajuste ? 'Motivo del ajuste' : 'Motivo de la discontinuación', motivo),
                opciones('efectos', 'Efectos adversos', ['Sí', 'No', 'No consta'])));
            if (l.efectos === 'Sí') {
                const detalle = document.createElement('input');
                detalle.value = l.detalle;
                detalle.addEventListener('input', () => { l.detalle = detalle.value; });
                bloque.append(campo('Efecto comunicado', detalle));
            }
            art.append(bloque);
        }
        art.append(alerta);
        alCambiar(true);
        return art;
    }

    function pintarFamilia(familia) {
        const bloque = contenedor().querySelector('[data-familia="' + familia + '"]');
        const [titulo, , sufijo] = familias[familia];
        const agregar = boton('+', () => agregarLinea(familia));
        agregar.className = 'add-treatment-line-btn';
        agregar.dataset.type = tipo(familia);
        agregar.dataset.listenerAttached = 'true';
        agregar.title = 'Añadir tratamiento en ' + titulo;
        agregar.setAttribute('aria-label', agregar.title);
        const extras = nodo('div', 'reu-med-extras');
        extras.id = (primera() ? 'plan' : 'cambio') + sufijo + 'sExtras';
        bloque.replaceChildren(nodo('div', 'reu-med-titulo', nodo('h3', '', titulo), agregar));
        const grupo = lineas.filter(l => l.familia === familia);
        for (const l of grupo.filter(l => l.anterior)) bloque.append(pintarLinea(l, false));
        const nuevas = grupo.filter(l => !l.anterior);
        if (!nuevas.length && primera()) {
            const vacia = linea(familia);
            lineas.push(vacia);
            nuevas.push(vacia);
        }
        if (nuevas.length) bloque.append(pintarLinea(nuevas[0], true));
        for (const l of nuevas.slice(1)) extras.append(pintarLinea(l, false));
        bloque.append(extras);
    }

    function agregarLinea(familia) {
        let l = lineas.find(x => x.familia === familia && !x.anterior && !x.actual.farmaco);
        if (!l) {
            l = linea(familia);
            lineas.push(l);
            pintarFamilia(familia);
            actualizar(true);
        }
        const bloque = contenedor().querySelector('[data-familia="' + familia + '"]');
        const posicion = lineas.filter(x => x.familia === familia && !x.anterior).indexOf(l);
        bloque.querySelectorAll('[data-reu-linea="nueva"]')[posicion].querySelector(familia === familiaLocal ? 'select' : '.drug-autocomplete__input').focus();
    }

    function mostrarHistorico(fila) {
        const bloque = document.getElementById('reuMedHistorico') ||
            document.getElementById('tratSintomaticoSequedad')?.closest('.collapsible-section');
        if (!bloque) return;
        bloque.id = 'reuMedHistorico';
        const camposLegado = {
            tratSintomaticoSequedad: ['Trat_Sintomatico_Sequedad', 'Tratamiento sintomático de la sequedad'],
            tratSintomaticoSequedadDosis: ['Trat_Sintomatico_Sequedad_Dosis', 'Dosis o frecuencia del sintomático'],
            tratInmunomodulador: ['Trat_Inmunomodulador', 'Inmunomodulador'],
            tratInmunomoduladorDosis: ['Trat_Inmunomodulador_Dosis', 'Dosis o frecuencia del inmunomodulador']
        };
        bloque.querySelector('[data-reu-med-historico]')?.remove();
        bloque.hidden = true;
        const historico = nodo('dl', '');
        historico.dataset.reuMedHistorico = 'true';
        for (const [id, [clave, etiqueta]] of Object.entries(camposLegado)) {
            document.getElementById(id)?.closest('.nx-campo').remove();
            const valor = fila?.[clave];
            if (valor != null && String(valor).trim())
                historico.append(nodo('dt', '', etiqueta), nodo('dd', '', String(valor)));
        }
        if (!historico.childElementCount) return;
        bloque.querySelector('.header-icon-text').textContent = 'Tratamiento Sjögren registrado en el formato anterior';
        bloque.querySelector('.collapsible-content').append(historico);
        bloque.hidden = false;
    }

    function adaptarPatologia() {
        const panel = contenedor();
        const local = panel.querySelector('[data-familia="' + familiaLocal + '"]');
        if (!local) return;
        const sjogren = esSjogren();
        const mantenerPrevias = lineas.some(l => l.familia === familiaLocal && l.anterior);
        local.hidden = !sjogren && !mantenerPrevias;
        local.querySelector('.add-treatment-line-btn').hidden = !sjogren;
        accesoLocal.hidden = !sjogren;
        for (const campo of panel.querySelectorAll('[data-reu-campo-finalidad]')) campo.hidden = !sjogren;
        for (const nueva of local.querySelectorAll('[data-reu-linea="nueva"]')) nueva.hidden = !sjogren;
        actualizar();
    }

    function restaurar(datos) {
        const panel = contenedor();
        if (!panel) return;
        mostrarHistorico(datos.historico);
        lineas = (datos.lineas || []).map(l => ({ ...l, anterior: l.anterior && receta(l.anterior), actual: l.actual && receta(l.actual) }));
        estado = nodo('span', 'nx-etiqueta');
        estado.setAttribute('role', 'status');
        resumen = nodo('span', 'nx-campo__ayuda');
        resumen.setAttribute('role', 'status');
        observaciones = document.createElement('textarea');
        observaciones.rows = 2;
        observaciones.value = datos.observaciones || '';
        panel.replaceChildren();
        if (!primera()) panel.append(estado);
        for (const familia of Object.keys(familias)) {
            const bloque = nodo('section', 'reu-med-familia');
            bloque.dataset.familia = familia;
            panel.append(bloque);
            pintarFamilia(familia);
        }
        const opciones = nodo('div', 'nx-acciones');
        const agregar = boton('+ Añadir tratamiento', () => {
            opciones.hidden = !opciones.hidden;
            agregar.setAttribute('aria-expanded', String(!opciones.hidden));
            actualizar();
        });
        agregar.classList.add('reu-med-agregar');
        agregar.setAttribute('aria-label', 'Añadir tratamiento');
        agregar.setAttribute('aria-expanded', 'false');
        opciones.hidden = true;
        for (const [familia, [titulo]] of Object.entries(familias)) {
            const acceso = boton(titulo, () => {
                opciones.hidden = true;
                agregar.setAttribute('aria-expanded', 'false');
                agregarLinea(familia);
            });
            opciones.append(acceso);
            if (familia === familiaLocal) accesoLocal = acceso;
        }
        panel.append(nodo('div', 'reu-med-fila', agregar, resumen), opciones,
            campo('Observaciones del tratamiento', observaciones));
        diagnostico()?.addEventListener('change', adaptarPatologia);
        adaptarPatologia();
    }

    function montar(previas = []) {
        restaurar({ lineas: previas.map(rx => linea(rx.familia, receta(rx), rx.finalidad || '')) });
    }

    hub.medicacionUI = Object.freeze({ montar, leer, restaurar, error, mostrarHistorico });
})(window);
