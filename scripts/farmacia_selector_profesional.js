/* Nombre declarado para la sesión de Farmacia, sin autenticación.
   Nombre y libro obligatorios también en demo. No heredar el perfil de Reuma. */
(function () {
    'use strict';
    var CLAVE = 'promueve.fh.profesional.sesion';

    function modoActivo() {
        return !!(window.FARMACIA_MODO && window.FARMACIA_MODO.selectorProfesional === true);
    }

    function crear(etiqueta, clase) {
        var nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        return nodo;
    }

    function leerGuardado() {
        try { return window.sessionStorage.getItem(CLAVE); } catch (error) { return null; }
    }

    function guardar(nombre) {
        try { window.sessionStorage.setItem(CLAVE, nombre); return true; } catch (error) { return false; }
    }

    function nombres() {
        return Array.isArray(window.NexusProfesionales) ? Array.from(window.NexusProfesionales) : [];
    }

    function construirDialogo(lista) {
        var dialogo = crear('dialog', 'session-gate');
        dialogo.setAttribute('aria-labelledby', 'gateTitulo');
        dialogo.addEventListener('cancel', function (event) { event.preventDefault(); });
        dialogo.id = 'sessionGate';

        var tarjeta = crear('section', 'nx-tarjeta session-gate__card');
        tarjeta.setAttribute('aria-labelledby', 'gateTitulo');

        var cabecera = crear('header', 'nx-cabecera');
        var ruta = crear('p', 'nx-cabecera__ruta');
        ruta.textContent = 'NEXus Farmacia · Hospital Universitario de Badajoz';
        var titulo = crear('h2', 'nx-cabecera__titulo');
        titulo.id = 'gateTitulo';
        titulo.textContent = 'NEXus Farmacia';
        cabecera.append(ruta, titulo);

        var cuerpo = crear('div', 'nx-tarjeta__cuerpo');
        var paso = crear('div', 'session-gate__step nx-campo');
        paso.id = 'gateStepSelect';

        var etiqueta = crear('label', 'nx-campo__etiqueta');
        etiqueta.setAttribute('for', 'gateProfessionalSelect');
        etiqueta.textContent = 'Seleccione su perfil profesional';

        var selector = crear('select', 'nx-campo__control');
        selector.id = 'gateProfessionalSelect';
        var inicial = crear('option');
        inicial.value = '';
        inicial.disabled = true;
        inicial.selected = true;
        inicial.textContent = 'Seleccionar profesional...';
        selector.appendChild(inicial);
        lista.forEach(function (nombre) {
            var opcion = crear('option');
            opcion.value = nombre;
            opcion.textContent = nombre;
            selector.appendChild(opcion);
        });

        var boton = crear('button', 'nx-boton nx-boton--principal');
        boton.type = 'button';
        boton.id = 'gateConfirmBtn';
        boton.disabled = true;
        var icono = crear('i', 'fas fa-check');
        icono.setAttribute('aria-hidden', 'true');
        boton.append(icono, document.createTextNode('Entrar'));

        var nombre = crear('input', 'nx-campo__control');
        nombre.id = 'fhNombreSesion';
        nombre.maxLength = 100;
        nombre.autocomplete = 'off';
        var tituloNombre = crear('label', 'nx-campo__etiqueta');
        tituloNombre.htmlFor = nombre.id;
        tituloNombre.textContent = 'Nombre del profesional para esta sesión';
        var ayuda = crear('p', 'nx-campo__ayuda');
        ayuda.textContent = 'El nombre acompañará a los actos de Farmacia hasta pulsar Terminar. No es una firma electrónica.';
        paso.append(tituloNombre, nombre, ayuda);
        if (lista.length) paso.append(etiqueta, selector);
        var archivo = crear('input', 'nx-campo__control');
        archivo.id = 'fhExcelSesion';
        archivo.type = 'file';
        archivo.accept = '.xlsx';
        var tituloArchivo = crear('label', 'nx-campo__etiqueta');
        tituloArchivo.htmlFor = archivo.id;
        tituloArchivo.textContent = 'Excel de Farmacia (168 columnas)';
        var aviso = crear('p', 'nx-campo__ayuda');
        aviso.setAttribute('role','alert');
        aviso.id = 'fhErrorSesion';
        paso.append(tituloArchivo, archivo);
        if (window.FARMACIA_MODO?.pacientesDemo === true) {
            var descarga = crear('a');
            descarga.href = 'templates/PROMueve_FH_Continuidad_DEMO.xlsx';
            descarga.download = '';
            descarga.textContent = 'Descargar plantilla de prueba';
            paso.appendChild(descarga);
        }
        var volver = crear('a');
        volver.href = 'index.html';
        volver.textContent = 'Volver a Nexus';
        paso.append(aviso, boton, volver);
        cuerpo.appendChild(paso);
        tarjeta.append(cabecera, cuerpo);
        dialogo.appendChild(tarjeta);

        return { aviso: aviso, archivo: archivo, nombre: nombre, dialogo: dialogo, selector: selector, boton: boton };
    }


    function iniciar() {
        var actual = document.getElementById('currentProfessional');
        var inicio = location.pathname.endsWith('/farmacia_index.html');
        function mostrar(valor) {
            if (actual) actual.textContent = valor || 'Sin identificar';
            var validacion = document.getElementById('fhValFarmaceutico');
            if (validacion) validacion.textContent = valor || '';
        }
        function entrada() {
            if (document.getElementById('sessionGate')) return;
            if (!inicio) {
                location.replace('farmacia_index.html');
                return;
            }
            var p = construirDialogo(modoActivo() ? nombres() : []);
            var guardado = leerGuardado();
            if (guardado) {
                p.nombre.value = guardado;
                p.nombre.readOnly = true;
                p.selector.disabled = true;
                var cerrar = crear('button', 'nx-boton nx-boton--secundario');
                cerrar.type = 'button';
                cerrar.textContent = 'Terminar y cambiar de profesional';
                cerrar.addEventListener('click', function () {
                    if (!ocupado) document.querySelector('.nx-shell__terminar')?.click();
                });
                p.boton.after(cerrar);
            }
            var ocupado = false;
            function elegido() { return p.nombre.value.trim() || p.selector.value; }
            function actualizar() {
                var valor = elegido();
                p.boton.disabled = ocupado || p.preparando || !valor || /^(sin identificar|no consta)$/i.test(valor) ||
                    /^[=+@-]/.test(valor) || !p.archivo.files.length;
            }
            p.nombre.addEventListener('input', function () { p.selector.value = ''; actualizar(); });
            p.selector.addEventListener('change', function () { p.nombre.value = ''; actualizar(); });
            p.archivo.addEventListener('change', actualizar);
            p.boton.addEventListener('click', async function () {
                actualizar();
                if (p.boton.disabled) return;
                var profesional = elegido();
                ocupado = true;
                actualizar();
                p.aviso.textContent = 'Comprobando el Excel…';
                try {
                    var estado = await window.FarmaciaDataImports.importFile('farmacia', p.archivo.files[0]);
                    if (!estado?.shared || !estado.bridgeReadModel) throw new Error('No se pudo conservar el libro en esta pestaña. Revisa el almacenamiento y vuelve a cargarlo.');
                    if (!guardar(profesional)) throw new Error('No se pudo guardar el nombre en esta pestaña.');
                    mostrar(profesional);
                    p.dialogo.close();
                    p.dialogo.remove();
                } catch (error) {
                    p.aviso.textContent = error.message || 'No se pudo cargar el archivo.';
                    ocupado = false;
                    actualizar();
                }
            });
            document.body.appendChild(p.dialogo);
            p.dialogo.showModal();
            (guardado ? p.archivo : p.nombre).focus();
            import('../modules/nexus/acceso.js?v=d74582dea300').then(function (vista) {
                vista.farmacia(p, window.FARMACIA_MODO?.pacientesDemo ? nombres() : [], actualizar, function () {
                    return fetch('templates/PROMueve_FH_Continuidad_DEMO.xlsx');
                });
            }).catch(function () { /* El diálogo de origen sigue disponible. */ });
        }
        var guardado = leerGuardado();
        var disponible = false;
        try {
            disponible = guardado && sessionStorage.getItem('HubClinico_LibroFarmacia') &&
                (!window.FarmaciaBridgeV2Reader || window.FarmaciaDataImports?.getState('farmacia')?.shared);
        } catch { disponible = false; }
        mostrar(guardado);
        document.addEventListener('farmacia:data-imported', function (e) {
            if (e.detail?.kind === 'farmacia' && (e.detail.cleared || e.detail.state?.shared === false)) entrada();
        });
        if (!disponible) entrada();
    }
    if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
