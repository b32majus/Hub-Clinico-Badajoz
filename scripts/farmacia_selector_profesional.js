/* #1054/#1063: selector de profesional de Farmacia.
   Solo actúa si la publicación activa el interruptor (FARMACIA_MODO.selectorProfesional);
   la versión de pruebas del repo lo deja en false y no pregunta nada. Con el
   interruptor activo, la primera página de Farmacia pide el nombre con la lista
   central de profesionales de prueba y lo conserva entre páginas en
   localStorage['hubSelectedProfessional'] (la misma clave que Reuma y <nx-shell>;
   «Terminar» la borra). Script clásico con defer: no usa import/export. */
(function () {
    'use strict';

    var CLAVE = 'hubSelectedProfessional';

    function modoActivo() {
        return !!(window.FARMACIA_MODO && window.FARMACIA_MODO.selectorProfesional === true);
    }

    function crear(etiqueta, clase) {
        var nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        return nodo;
    }

    function leerGuardado() {
        try { return window.localStorage.getItem(CLAVE); } catch (error) { return null; }
    }

    function guardar(nombre) {
        try { window.localStorage.setItem(CLAVE, nombre); return true; } catch (error) { return false; }
    }

    function nombres() {
        return Array.isArray(window.NexusProfesionales) ? Array.from(window.NexusProfesionales) : [];
    }

    function construirDialogo(lista) {
        var dialogo = crear('div', 'session-gate');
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

        paso.append(etiqueta, selector, boton);
        cuerpo.appendChild(paso);
        tarjeta.append(cabecera, cuerpo);
        dialogo.appendChild(tarjeta);

        return { dialogo: dialogo, selector: selector, boton: boton };
    }

    function iniciar() {
        if (!modoActivo()) return;
        var actual = document.getElementById('currentProfessional');
        if (!actual) return;

        var guardado = leerGuardado();
        if (guardado) {
            actual.textContent = guardado;
            return;
        }

        var lista = nombres();
        if (!lista.length) return;

        var piezas = construirDialogo(lista);
        piezas.selector.addEventListener('change', function () {
            piezas.boton.disabled = !piezas.selector.value;
        });
        piezas.boton.addEventListener('click', function () {
            var elegido = piezas.selector.value;
            if (!elegido) return;
            guardar(elegido);
            actual.textContent = elegido;
            piezas.dialogo.classList.add('hidden');
        });
        document.body.appendChild(piezas.dialogo);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar);
    } else {
        iniciar();
    }
})();
