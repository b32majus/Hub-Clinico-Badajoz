/*
 * reumaBorrador.js - Borrador del formulario en sessionStorage (#1076, Carril R2).
 *
 * Decisión de Sil (05-12): tras F5 Primera visita y Seguimiento de Reuma vuelven
 * tal cual estaban. El borrador vive en sessionStorage (NUNCA localStorage),
 * ligado al paciente (cip) y solo con lo que el formulario ya tiene: no infiere,
 * no calcula ni decide nada clínico. Los calculados (readonly) no se guardan:
 * se recalculan al restaurar disparando los mismos eventos que el profesional.
 *
 * Se borra al exportar con éxito (mostrarChecklistPostExport), con «Nuevo
 * paciente» (PV), al cambiar de paciente o «empezar de cero» (PATIENT_BOUND_KEYS
 * de reumaCurrentPatient) y al cerrar la pestaña (sessionStorage). Un borrador de
 * otro paciente no se aplica (Seguimiento).
 *
 * Namespace (congelado): window.NexusBorradorReuma = { guardar, restaurar, borrar, clave, editado }
 * Claves: HubClinico_BorradorPrimeraVisita | HubClinico_BorradorSeguimiento
 */
(function () {
    'use strict';

    if (document.documentElement.classList.contains('reu-consulta')) return;
    var CLAVE_PRIMERA = 'HubClinico_BorradorPrimeraVisita';
    var CLAVE_SEGUIMIENTO = 'HubClinico_BorradorSeguimiento';
    var RETARDO = 300;
    var turno = '';
    try { turno = window.sessionStorage.getItem('nexus.reuma.turno') || ''; } catch { /* sin sesión */ }
    function mismoTurno() {
        return turno && turno === window.sessionStorage.getItem('nexus.reuma.turno');
    }
    var GRUPOS_BIOMARCADOR = ['fr-btn', 'apcc-btn', 'ana-btn', 'hla-btn'];
    // Cada contenedor *Extras con su botón «+» (tipo de línea de tratamiento).
    var TIPO_LINEA = {
        sistemicosExtras: 'sistemico',
        famesExtras: 'fame',
        biologicosExtras: 'biologico'
    };

    // Mientras se restaura no se guarda: un formulario a medio rellenar no debe
    // pisar el borrador.
    var restaurando = true;
    // borrar() suspende el guardado hasta la siguiente interacción distinta (la
    // que provocó el borrado no vuelve a guardar en pagehide).
    var suspendido = false;
    var suspenderHasta = null;
    var eventoActual = null;
    var temporizador = null;
    var sucio = false;
    // Guardar un borrador de pestaña no confirma la exportación de la visita.
    var editado = false;

    function esSeguimiento() {
        try {
            return /(^|\/)seguimiento\.html$/i.test(String(window.location.pathname || ''));
        } catch (e) {
            return false;
        }
    }

    function clave() {
        return esSeguimiento() ? CLAVE_SEGUIMIENTO : CLAVE_PRIMERA;
    }

    // El formulario vive entero dentro de <main>; la barra de búsqueda y la
    // puerta de sesión quedan fuera.
    function zona() {
        return document.querySelector('main') || document.body;
    }

    function fueraDelFormulario(el) {
        return !!(el && el.closest && el.closest('#sessionGate, .modal, [role="dialog"]'));
    }

    function esControl(el) {
        if (!el || !el.id || !el.tagName) return false;
        var etiqueta = el.tagName;
        if (etiqueta !== 'INPUT' && etiqueta !== 'SELECT' && etiqueta !== 'TEXTAREA') return false;
        if (el.disabled || el.readOnly === true) return false;
        if (etiqueta === 'INPUT') {
            var tipo = String(el.type || '').toLowerCase();
            if (tipo === 'file' || tipo === 'button' || tipo === 'submit' || tipo === 'reset' || tipo === 'image') return false;
        }
        return true;
    }

    function esCasilla(el) {
        if (!el || el.tagName !== 'INPUT') return false;
        var tipo = String(el.type || '').toLowerCase();
        return tipo === 'checkbox' || tipo === 'radio';
    }

    function controles() {
        var raiz = zona();
        if (!raiz || typeof raiz.querySelectorAll !== 'function') return [];
        var nodos = raiz.querySelectorAll('input[id], select[id], textarea[id]');
        var lista = [];
        for (var i = 0; i < nodos.length; i++) {
            if (!nodos[i].closest('#reuMedicacion') && esControl(nodos[i]) && !fueraDelFormulario(nodos[i])) lista.push(nodos[i]);
        }
        return lista;
    }

    function listarBloques() {
        var raiz = zona();
        var lista = [];
        if (!raiz || typeof raiz.querySelectorAll !== 'function') return lista;
        var nodos = raiz.querySelectorAll('[data-nx-bloque]');
        for (var i = 0; i < nodos.length; i++) {
            var nombre = nodos[i].getAttribute('data-nx-bloque');
            if (nombre) lista.push({ nombre: nombre, el: nodos[i] });
        }
        return lista;
    }

    function valorCip() {
        var el = document.getElementById('idPaciente');
        return el ? String(el.value == null ? '' : el.value) : '';
    }

    function leerChips() {
        var datos = {};
        var lista = listarBloques();
        for (var i = 0; i < lista.length; i++) {
            var activos = [];
            var botones = lista[i].el.querySelectorAll('.toggle-btn.active');
            for (var j = 0; j < botones.length; j++) {
                if (botones[j].closest('[data-nx-bloque]') !== lista[i].el) continue;
                var valor = botones[j].getAttribute('data-value');
                if (valor) activos.push(valor);
            }
            if (activos.length) datos[lista[i].nombre] = activos;
        }
        return datos;
    }

    function grupoDeTarjeta(tarjeta) {
        for (var i = 0; i < GRUPOS_BIOMARCADOR.length; i++) {
            if (tarjeta.querySelector('.' + GRUPOS_BIOMARCADOR[i])) return GRUPOS_BIOMARCADOR[i];
        }
        return '';
    }

    function leerBiomarcadores() {
        var datos = {};
        var raiz = zona();
        if (!raiz || typeof raiz.querySelectorAll !== 'function') return datos;
        var tarjetas = raiz.querySelectorAll('.biomarker-card');
        for (var i = 0; i < tarjetas.length; i++) {
            var grupo = grupoDeTarjeta(tarjetas[i]);
            if (!grupo) continue;
            var activo = tarjetas[i].querySelector('.' + grupo + '.active');
            var valor = activo ? activo.getAttribute('data-value') : '';
            if (valor) datos[grupo] = valor;
        }
        return datos;
    }

    function leerNinguna() {
        var datos = {};
        if (!window.NexusBloqueNinguna || typeof window.NexusBloqueNinguna.estado !== 'function') return datos;
        var lista = listarBloques();
        var vistos = {};
        for (var i = 0; i < lista.length; i++) {
            var nombre = lista[i].nombre;
            if (vistos[nombre]) continue;
            vistos[nombre] = true;
            datos[nombre] = window.NexusBloqueNinguna.estado(nombre);
        }
        return datos;
    }

    function leerHomunculo() {
        try {
            var homunculo = window.HubTools && window.HubTools.homunculus;
            if (homunculo && typeof homunculo.getHomunculusData === 'function') return homunculo.getHomunculusData();
        } catch (e) {}
        return null;
    }

    function leerTratamientos() {
        var datos = {};
        var raiz = zona();
        if (!raiz || typeof raiz.querySelectorAll !== 'function') return datos;
        var contenedores = raiz.querySelectorAll('[id$="Extras"]');
        for (var i = 0; i < contenedores.length; i++) {
            var id = contenedores[i].id;
            if (!id || !TIPO_LINEA[id]) continue;
            var lineas = [];
            var extras = contenedores[i].querySelectorAll('.treatment-extra');
            for (var j = 0; j < extras.length; j++) {
                var select = extras[j].querySelector('select');
                var dosis = extras[j].querySelector('.treatment-dose-input, .treatment-dose-input-improved, .dosis-input');
                var pauta = extras[j].querySelector('select.treatment-pauta-select');
                var pautaOtro = extras[j].querySelector('.treatment-pauta-otro');
                // #1069: vía siempre en las líneas con pauta; la inducción solo
                // en las de biológicos (vacía si la línea no tiene el control).
                var via = extras[j].querySelector('select.treatment-via-select');
                var induccion = extras[j].querySelector('select.treatment-induccion-select');
                lineas.push({
                    select: select ? String(select.value == null ? '' : select.value) : '',
                    dosis: dosis ? String(dosis.value == null ? '' : dosis.value) : '',
                    pauta: pauta ? String(pauta.value == null ? '' : pauta.value) : '',
                    pautaOtro: pautaOtro ? String(pautaOtro.value == null ? '' : pautaOtro.value) : '',
                    via: via ? String(via.value == null ? '' : via.value) : '',
                    induccion: induccion ? String(induccion.value == null ? '' : induccion.value) : ''
                });
            }
            if (lineas.length) datos[id] = lineas;
        }
        return datos;
    }

    function escribir(datos) {
        try {
            if (!mismoTurno()) return;
            datos.turno = turno;
            window.sessionStorage.setItem(clave(), JSON.stringify(datos));
            document.getElementById('nxAvisoBorrador')?.remove();
            sucio = false;
        } catch (e) {
            // Evitar que tras un fallo de cuota reaparezca una edición anterior.
            try { window.sessionStorage.removeItem(clave()); } catch { /* acceso bloqueado */ }
            if (!document.getElementById('nxAvisoBorrador')) {
                var aviso = document.createElement('p');
                aviso.id = 'nxAvisoBorrador';
                aviso.setAttribute('role','alert');
                aviso.textContent = 'No se pudo guardar el borrador. Exporta antes de salir o recargar.';
                zona().prepend(aviso);
            }
        }
    }

    function guardar() {
        if (window.NexusIdentidadReuma?.pendiente()) return;
        if (!document.body) return;
        var datos = {
            v: 1,
            libro: window.HubTools?.data?.perfilLibro?.()?.carga,
            cip: valorCip(),
            manual: !esSeguimiento() || !document.getElementById('idPaciente')?.readOnly,
            campos: {},
            casillas: {},
            chips: leerChips(),
            biomarcadores: leerBiomarcadores(),
            ninguna: leerNinguna(),
            homunculo: leerHomunculo(),
            medicacion: window.HubTools.medicacionUI?.leer(),
            tratamientos: leerTratamientos()
        };
        var lista = controles();
        for (var i = 0; i < lista.length; i++) {
            var el = lista[i];
            if (esCasilla(el)) {
                datos.casillas[el.id] = !!el.checked;
            } else {
                datos.campos[el.id] = String(el.value == null ? '' : el.value);
            }
        }
        escribir(datos);
    }

    function borrar() {
        if (temporizador) {
            window.clearTimeout(temporizador);
            temporizador = null;
        }
        sucio = false;
        editado = false;
        suspendido = true;
        suspenderHasta = eventoActual;
        try {
            window.sessionStorage.removeItem(clave());
        } catch (e) {}
        window.ReumaEnCurso.proteger();
    }

    function leerBorrador() {
        try {
            var bruto = window.sessionStorage.getItem(clave());
            if (!bruto) return null;
            var datos = JSON.parse(bruto);
            if (!datos || typeof datos !== 'object' || datos.v !== 1 || !mismoTurno() || datos.turno !== turno ||
                datos.libro !== window.HubTools?.data?.perfilLibro?.()?.carga) return null;
            return datos;
        } catch (e) {
            return null;
        }
    }

    function emitir(el, tipo) {
        if (!el) return;
        try {
            el.dispatchEvent(new Event(tipo, { bubbles: true }));
        } catch (e) {}
    }

    function restaurarTratamientos(tratamientos) {
        if (!tratamientos) return;
        var ids = Object.keys(tratamientos);
        for (var i = 0; i < ids.length; i++) {
            var id = ids[i];
            var tipo = TIPO_LINEA[id];
            var contenedor = document.getElementById(id);
            if (!tipo || !contenedor) continue;
            var boton = zona().querySelector('.add-treatment-line-btn[data-type="' + tipo + '"]');
            if (!boton) continue;
            var lineas = tratamientos[id] || [];
            for (var j = 0; j < lineas.length; j++) {
                boton.click();
                var extras = contenedor.querySelectorAll('.treatment-extra');
                var linea = extras.length ? extras[extras.length - 1] : null;
                if (!linea) continue;
                var select = linea.querySelector('select');
                var dosis = linea.querySelector('.treatment-dose-input, .treatment-dose-input-improved, .dosis-input');
                var pauta = linea.querySelector('select.treatment-pauta-select');
                var pautaOtro = linea.querySelector('.treatment-pauta-otro');
                var via = linea.querySelector('select.treatment-via-select');
                var induccion = linea.querySelector('select.treatment-induccion-select');
                if (select) {
                    select.value = String(lineas[j].select == null ? '' : lineas[j].select);
                    emitir(select, 'change');
                }
                if (dosis) {
                    dosis.value = String(lineas[j].dosis == null ? '' : lineas[j].dosis);
                    emitir(dosis, 'input');
                    emitir(dosis, 'change');
                }
                if (pauta) {
                    pauta.value = String(lineas[j].pauta == null ? '' : lineas[j].pauta);
                    emitir(pauta, 'change');
                }
                if (pautaOtro) {
                    pautaOtro.value = String(lineas[j].pautaOtro == null ? '' : lineas[j].pautaOtro);
                    emitir(pautaOtro, 'input');
                    emitir(pautaOtro, 'change');
                }
                if (via) {
                    via.value = String(lineas[j].via == null ? '' : lineas[j].via);
                    emitir(via, 'change');
                }
                if (induccion) {
                    induccion.value = String(lineas[j].induccion == null ? '' : lineas[j].induccion);
                    emitir(induccion, 'change');
                }
            }
        }
    }

    function restaurarCampos(campos, casillas) {
        campos = campos || {};
        casillas = casillas || {};
        // Antes de REU-07 el secundario era texto libre, incluido si decía «ar».
        if (campos.diagnosticoSecundario && !Object.prototype.hasOwnProperty.call(campos, 'secundarioOtro')) {
            campos = Object.assign({}, campos, {
                secundarioOtro: campos.diagnosticoSecundario,
                diagnosticoSecundario: '__otro'
            });
        }
        var lista = controles();
        for (var i = 0; i < lista.length; i++) {
            var el = lista[i];
            if (esCasilla(el)) {
                if (!Object.prototype.hasOwnProperty.call(casillas, el.id)) continue;
                var marcado = !!casillas[el.id];
                if (el.checked === marcado) continue;
                if (marcado && String(el.type || '').toLowerCase() === 'radio' && el.name) {
                    var radios = zona().querySelectorAll('input[type="radio"]');
                    for (var r = 0; r < radios.length; r++) {
                        if (radios[r] !== el && radios[r].name === el.name) radios[r].checked = false;
                    }
                }
                el.checked = marcado;
                emitir(el, 'change');
                continue;
            }
            if (el.id === 'diagnosticoPrimario') continue;
            // Del formato anterior solo una marca afirmativa era inequívoca.
            if (el.matches('[data-manifestacion], .sledai-item') && casillas[el.id] === true &&
                !Object.prototype.hasOwnProperty.call(campos, el.id)) {
                el.value = 'SI';
                emitir(el, 'change');
                continue;
            }
            if (!Object.prototype.hasOwnProperty.call(campos, el.id)) continue;
            var valor = campos[el.id] == null ? '' : String(campos[el.id]);
            if (String(el.value == null ? '' : el.value) === valor) continue;
            el.value = valor;
            emitir(el, 'input');
            emitir(el, 'change');
        }
    }

    function restaurarChips(chips) {
        chips = chips || {};
        var lista = listarBloques();
        var i;
        var j;
        for (i = 0; i < lista.length; i++) {
            var botones = lista[i].el.querySelectorAll('.toggle-btn');
            for (j = 0; j < botones.length; j++) botones[j].classList.remove('active');
        }
        for (i = 0; i < lista.length; i++) {
            var activos = chips[lista[i].nombre];
            if (!activos || !activos.length) continue;
            for (j = 0; j < activos.length; j++) {
                var boton = lista[i].el.querySelector('.toggle-btn[data-value="' + activos[j] + '"]');
                if (boton) boton.classList.add('active');
            }
        }
    }

    function restaurarBiomarcadores(biomarcadores) {
        biomarcadores = biomarcadores || {};
        var raiz = zona();
        if (!raiz || typeof raiz.querySelectorAll !== 'function') return;
        var tarjetas = raiz.querySelectorAll('.biomarker-card');
        for (var i = 0; i < tarjetas.length; i++) {
            var grupo = grupoDeTarjeta(tarjetas[i]);
            if (!grupo || !biomarcadores[grupo]) continue;
            var botones = tarjetas[i].querySelectorAll('.' + grupo);
            var j;
            for (j = 0; j < botones.length; j++) botones[j].classList.remove('active');
            for (j = 0; j < botones.length; j++) {
                if (botones[j].getAttribute('data-value') === biomarcadores[grupo]) botones[j].classList.add('active');
            }
        }
    }

    function restaurarHomunculo(homunculo) {
        if (!homunculo) return;
        try {
            var modulo = window.HubTools && window.HubTools.homunculus;
            if (modulo && typeof modulo.setHomunculusData === 'function') modulo.setHomunculusData(homunculo);
        } catch (e) {}
    }

    function restaurarNinguna(ninguna) {
        if (!ninguna) return;
        if (!window.NexusBloqueNinguna || typeof window.NexusBloqueNinguna.marcar !== 'function') return;
        var nombres = listarBloques().map(b => b.nombre);
        for (var i = 0; i < nombres.length; i++) {
            const marcado = ninguna[nombres[i]] === 'SI';
            if (marcado || window.NexusBloqueNinguna.estado(nombres[i]) === 'SI')
                window.NexusBloqueNinguna.marcar(nombres[i], marcado);
        }
    }

    function terminar() {
        window.NexusIdentidadReuma?.fijar();
        restaurando = false;
        sucio = false;
        suspendido = false;
        suspenderHasta = null;
    }

    function restaurar() {
        var datos = leerBorrador();
        if (!datos) {
            terminar();
            return;
        }
        const cip = String(datos.cip || '').trim();
        if ((datos.campos?.idPaciente != null && datos.campos.idPaciente.trim() !== cip) ||
            (esSeguimiento() && !datos.manual && cip !== valorCip().trim())) {
            document.querySelector('main').inert = true;
            window.alert('No se puede comprobar la identidad de la visita. Vuelve al inicio para revisar el borrador.');
            window.location.replace('reuma_index.html');
            return;
        }
        const continuar = () => aplicar(datos);
        const descartar = () => {
            window.ReumaEnCurso.descartar({ clave:clave() });
            window.location.replace(window.location.pathname);
        };
        const tipo = esSeguimiento() ? 'Seguimiento' : 'Primera visita';
        const fecha = datos.campos?.fechaVisita?.split('-').reverse().join('/');
        window.ReumaEnCurso.elegir('Tienes una visita sin terminar',
            [cip ? 'CIP ' + cip : 'Sin CIP', tipo, fecha].filter(Boolean).join(' · '),
            [['Continuar visita',continuar,'principal'],['Descartar borrador',descartar]], continuar);
    }

    function aplicar(datos) {
        // 1. Diagnóstico primero: adapta el formulario (visibilidad por patología).
        var diagnostico = datos.campos ? datos.campos.diagnosticoPrimario : '';
        if (diagnostico) {
            var selectDiagnostico = document.getElementById('diagnosticoPrimario');
            if (selectDiagnostico) {
                selectDiagnostico.value = diagnostico;
                emitir(selectDiagnostico, 'change');
            }
        }
        if (datos.medicacion && !document.getElementById('reuMedicacion')?.dataset.errorLectura)
            window.HubTools.medicacionUI?.restaurar(datos.medicacion);
        // 2. Líneas de tratamiento añadidas.
        restaurarTratamientos(datos.tratamientos);
        // 3. Resto de campos (los calculados se recalculan con sus eventos).
        // ANA habilita título y patrón durante la restauración, antes de emitir cambios.
        restaurarBiomarcadores(datos.biomarcadores);
        restaurarCampos(datos.campos, datos.casillas);
            // El tipo se restaura después de la decisión en el orden de los controles.
            if (typeof sincronizarBroteActual === 'function') sincronizarBroteActual();
        // 4. Chips y biomarcadores (clase active, sin clic: el clic alterna).
        restaurarChips(datos.chips);
        window.HubTools?.cabeceraReuma?.actualizarBiomarcadores();
        // 5. Homúnculo.
        restaurarHomunculo(datos.homunculo);
        // 6. «Ninguna» al final: cualquier change posterior lo quitaría.
        restaurarNinguna(datos.ninguna);
        guardar();
        terminar();
        editado = true;
        window.ReumaEnCurso.proteger();
    }

    function programar() {
        if (temporizador) window.clearTimeout(temporizador);
        temporizador = window.setTimeout(function () {
            temporizador = null;
            guardar();
        }, RETARDO);
    }

    function alInteractuar(ev) {
        if (restaurando || !zona().contains(ev.target) || fueraDelFormulario(ev.target)) return;
        const el = ev.target;
        const seleccion = ev.type === 'click' && el.closest?.('.toggle-btn,.biomarker-badge,.nx-bloque__ninguna,[data-region-id],.add-treatment-line-btn,.remove-treatment-line-btn,#clearHomunculusBtn,.custom-select__option,.drug-autocomplete__item');
        const cambio = ev.type !== 'click' && (el.id === 'reuMedicacion' ||
            el.matches?.('input:not([type="hidden"]),select,textarea') && !el.readOnly && (ev.isTrusted || ev.type === 'change'));
        if (!seleccion && !cambio) return;
        if (suspendido && suspenderHasta && ev === suspenderHasta) return;
        suspendido = false;
        suspenderHasta = null;
        editado = true;
        window.ReumaEnCurso.proteger();
        sucio = true;
        programar();
    }

    var tiposVigilados = ['input', 'change', 'click'];
    for (var t = 0; t < tiposVigilados.length; t++) {
        document.addEventListener(tiposVigilados[t], function (ev) {
            eventoActual = ev;
        }, true);
        document.addEventListener(tiposVigilados[t], alInteractuar);
    }

    function guardarPendiente() {
        if (restaurando || suspendido || !sucio) return;
        if (temporizador) {
            window.clearTimeout(temporizador);
            temporizador = null;
        }
        guardar();
        sucio = false;
    }
    window.addEventListener('pagehide', guardarPendiente);
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) guardarPendiente();
    });

    document.addEventListener('nx-formulario-listo', function () {
        if (!restaurando) return;
        restaurar();
    });

    window.NexusBorradorReuma = Object.freeze({
        editado: function () { return editado; },
        guardar: guardar,
        restaurar: restaurar,
        borrar: borrar,
        clave: clave
    });
})();
