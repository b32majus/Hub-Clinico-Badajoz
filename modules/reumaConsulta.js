// REU-09.2A · Releer el acto en el formulario de captura. Ningún dato llega del borrador.
(function () {
    'use strict';
    const porId = id => document.getElementById(id);
    const dato = v => v != null && !/^(?:|ND|NA|N\/A|---)$/i.test(String(v).trim());
    const lab = HubTools.reumaProfile.lab;
    function asignar(el, valor) {
        if (!el) return;
        let v = dato(valor) ? String(valor) : '';
        if (el.type === 'number') v = v.replace(',', '.');
        if (el.type === 'date') v = lab.fecha(valor);
        if (el.type === 'time') v = lab.hora(valor);
        if (el.tagName === 'SELECT' && v && ![...el.options].some(o => o.value === v)) {
            const opcion = [...el.options].find(o => o.value.toLowerCase() === v.toLowerCase() || o.text === v);
            if (opcion) v = opcion.value;
            else el.add(new Option(v,v));
        }
        if (el.matches('select,textarea,input')) el.value = v;
        else el.textContent = v || '—';
    }
    const poner = (id,valor) => asignar(porId(id), valor);
    function marcar(id,valor) {
        const el = porId(id);
        if (el) el.checked = valor === true || /^s[ií]$/i.test(String(valor));
    }
    function chip(selector, activo) {
        const b = typeof selector === 'string' ? document.querySelector(selector) : selector;
        if (!b) return;
        b.classList.toggle('active', !!activo);
        b.setAttribute('aria-pressed', String(!!activo));
    }
    const seguimiento = porId('reuMedicacion').dataset.visita === 'seguimiento';
    const api = Object.freeze({ poner, marcar, chip, dato, seguimiento });

    function analitica(f) {
        // Mantener separadas la cifra exacta y la cota. Una muestra revisada
        // queda como referencia, sin copiar sus mediciones al acto actual.
        for (const k of lab.columnas) {
            const el = porId('lab_' + k);
            if (!el) continue;
            if (el.type === 'checkbox') marcar(el.id, f[k]);
            else asignar(el, f[k] === 'Exacto' ? '' : f[k]);
        }
        for (const m of lab.medidas) {
            const estado = f[m.estado];
            const limite = lab.cotas.includes(estado);
            const original = porId(m.id || 'lab_' + m.valor);
            original.hidden = lab.estadosLab.includes(estado) || (!!m.id && limite);
            if (m.id) {
                porId('lab_' + m.valor).hidden = !limite;
                asignar(original, original.hidden ? '' : f[m.clave]);
            }
        }
        porId('lab_Proteinuria_Metodo').dispatchEvent(new Event('change'));
        poner('pcrUnit', f.PCR_Unidad);
        poner('otrosHallazgosAnalitica', f.Otros_Hallazgos_Analitica);
        for (const grupo of ['Sangre','Orina']) {
            const ref = porId('lab_' + grupo + '_Revisada_ID');
            if (!ref.value) ref.closest('.nx-campo').hidden = true;
        }
    }

    function antecedentes(f,dx) {
        const grupos = [
            ['Previo_Sistemico','previoSistemico','sistemicosExtras'],
            ['Previo_FAME','previoFame','famesExtras'],
            ['Previo_Biologico','previoBiologico','biologicosExtras']
        ];
        if (dx === 'aps') grupos.push(['Psoriasis_Sistemico','psoriasisSistemico','psoriasisSistemicosExtras'],
            ['Psoriasis_Topico','psoriasisTopico','psoriasisTopicosExtras'],
            ['Psoriasis_Fototerapia','psoriasisFototerapia','psoriasisFototerapiasExtras']);
        for (const [col,id,extras] of grupos) {
            const base = porId(id + 'Select');
            const principal = base.closest('.treatment-line');
            for (let n=1; n<=HubTools.reumaProfile.capacidades.lineasPorGrupo; n++) {
                const valor = campo => f[col + campo + '_' + n];
                const nombre = valor('');
                if (!dato(nombre) && n > 1) continue;
                let fila = principal;
                if (n > 1) {
                    const tipo = principal.querySelector('.add-treatment-line-btn')?.dataset.type || 'sistemico';
                    fila = HubTools.form.createTreatmentLine(tipo, [...base.options].map(o => o.value), false, base.dataset.drugCategory || '');
                    porId(extras).append(fila);
                    HubTools.form.wirePautaControls(fila);
                }
                const en = selector => fila.querySelector(selector);
                asignar(en('select.treatment-select'), nombre);
                asignar(en('.drug-autocomplete__input'), nombre === 'No' ? '' : nombre);
                asignar(en('.treatment-dose-input, .treatment-dose-input-improved'), valor('_Dosis'));
                asignar(en('.treatment-via-select'), valor('_Via'));
                asignar(en('.treatment-pauta-select'), valor('_Pauta'));
                const otra = en('.treatment-pauta-otro');
                if (otra) {
                    asignar(otra, valor('_Pauta_Otro'));
                    otra.hidden = !otra.value;
                }
            }
        }
    }

    function tratamiento(f) {
        // Restaurar el acto entero, no previas(): esta última excluiría las
        // bajas y perdería las decisiones y la prescripción previa al ajuste.
        HubTools.cribado.restaurar(f);
        if (window.R17Historia?.activa()) {
            if (seguimiento) porId('reuPrescripciones').closest('.nx-campo').hidden=true;
            HubTools.medicacionUI.consultar(f);
            return;
        }
        const registrado = HubTools.medicacionDatos.leer(f);
        HubTools.medicacionUI.restaurar(registrado);
        // El resumen de captura «última visita» resulta ambiguo en consulta.
        // Las tarjetas ya presentan la prescripción de entrada.
        if (seguimiento) porId('reuPrescripciones').closest('.nx-campo').hidden = true;
        const panel = porId('reuMedicacion');
        for (const grupo of panel.querySelectorAll('[data-familia]')) {
            if (!registrado.lineas.some(l => l.familia === grupo.dataset.familia)) grupo.hidden = true;
        }
        if (!registrado.lineas.length) {
            const nota = document.createElement('p');
            nota.className = 'nx-campo__ayuda';
            nota.textContent = dato(f.Medicacion_Lineas) ? 'Sin prescripciones registradas en esta visita.'
                : 'No consta el registro estructurado de medicación de esta visita.';
            panel.prepend(nota);
        }
    }

    function bloquear(formulario) {
        // Acordeones y modos del homúnculo son navegación. El resto de acciones
        // clínicas permanece inactivo incluso si un catálogo acaba de cargarse.
        const navegacion = '.collapsible-header, .homunculus-mode-btn, summary, nx-ayuda';
        for (const el of formulario.querySelectorAll('input,textarea,select,button')) {
            if (el.closest(navegacion)) continue;
            if (el.matches('textarea,input:not([type="checkbox"],[type="radio"],[type="range"],.drug-autocomplete__input)')) el.readOnly = true;
            else el.disabled = true;
            if (el.placeholder) el.placeholder = '';
        }
        formulario.addEventListener('click', event => {
            if (event.target.closest(navegacion + ',a[data-volver],textarea,input[readonly]')) return;
            event.stopImmediatePropagation();
            event.preventDefault();
        },true);
        HubTools.ui.syncCustomSelects?.();
        HubTools.form.refreshOpenCollapsibles?.();
    }

    function volver() {
        const enlace = document.createElement('a');
        enlace.href = 'reuma_index.html';
        enlace.dataset.volver = '';
        enlace.className = 'nx-boton nx-boton--secundario';
        enlace.textContent = 'Volver al inicio';
        return enlace;
    }
    function error() {
        const destino = document.querySelector('main');
        const mensaje = document.createElement('p');
        mensaje.setAttribute('role','alert');
        mensaje.textContent = 'No se ha podido verificar la visita. Vuelve al inicio y selecciona de nuevo al paciente en su libro.';
        destino.replaceChildren(mensaje, volver());
        destino.inert = false;
    }

    function iniciar() {
        const main = document.querySelector('main');
        try {
            const acto = consultaVisita.resolver();
            if (!acto) return error();
            const f = acto.fila;
            const dx = f.pathology;
            poner('diagnosticoPrimario',dx);
            HubTools.form.adaptarFormulario(dx);
            HubTools.consultaCampos(f,dx,api);
            // Solo una referencia anterior a la fecha del acto. No se toca el resultado original.
            if (seguimiento) HubTools.cabeceraReuma.referenciaEstable(f, acto.anteriores);
            analitica(f);
            if (!seguimiento) antecedentes(f,dx);
            tratamiento(f);
            HubTools.consultaClinica(f,dx,api);
            HubTools.consultaEscalas(f,dx,api);
            if (dx === 'les') HubTools.lesVisita.restaurar(f);
            if (dx === 'sjogren') {
                HubTools.sjogrenVisita.restaurar(f);
            }
            const cabecera = main.querySelector('.nx-cabecera');
            const etiqueta = document.createElement('span');
            etiqueta.className = 'nx-etiqueta nx-etiqueta--info';
            etiqueta.textContent = 'Solo lectura';
            cabecera.querySelector('.nx-cabecera__ruta').replaceChildren(etiqueta);
            porId('patologiaSubtitle').textContent = [lab.fecha(f.Fecha_Visita).split('-').reverse().join('/'),
                dato(f.Profesional) ? f.Profesional : ''].filter(Boolean).join(' · ');
            cabecera.append(volver());
            bloquear(main);
            document.documentElement.classList.add('reu-consulta-lista');
            main.inert = false;
            window.addEventListener('pageshow', e => {
                if (e.persisted) location.reload();
            });
            window.addEventListener('pagehide', () => { main.inert = true; main.hidden = true; });
        } catch (e) {
            console.error('Error de lectura de la visita', e.name, e.stack?.split('\n')[1]);
            error();
        }
    }
    if (new URLSearchParams(location.search).has('consulta')) {
        document.documentElement.classList.add('reu-consulta');
        document.querySelector('main').inert = true;
    }
    HubTools.consultaReuma = Object.freeze({ iniciar });
})();
