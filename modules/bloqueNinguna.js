/*
 * Bloques de casillas con «Ninguna» (#1062 tramo 2). Pieza nx-bloque (DESIGN.md).
 * Marcado: <div class="nx-bloque" data-nx-bloque="comorbilidad"> con una cabecera
 * (.nx-bloque__cabecera) que lleva la etiqueta y el botón .nx-bloque__ninguna.
 * Pulsar «Ninguna» desmarca las casillas del bloque y deja data-ninguna="si".
 * Marcar cualquier casilla del bloque quita «Ninguna».
 * Lo que va dentro de .nx-bloque__aparte (p. ej. «Sin cambios») no es casilla del bloque.
 * El recolector lee NexusBloqueNinguna.estado(nombre): 'SI' o ''.
 */
(function () {
    'use strict';

    function bloque(nombre) {
        return document.querySelector('[data-nx-bloque="' + nombre + '"]');
    }

    function fijar(el, activo) {
        if (!el) return;
        const boton = el.querySelector('.nx-bloque__ninguna');
        if (activo) {
            el.dataset.ninguna = 'si';
        } else {
            delete el.dataset.ninguna;
        }
        if (boton) boton.setAttribute('aria-pressed', activo ? 'true' : 'false');
        el.dispatchEvent(new CustomEvent('nx-bloque-ninguna', { bubbles: true }));
    }

    function vaciar(el) {
        el.querySelectorAll('.toggle-btn.active').forEach(function (b) {
            b.classList.remove('active');
        });
        el.querySelectorAll('input[type="checkbox"]:checked').forEach(function (c) {
            if (c.closest('.nx-bloque__aparte')) return;
            c.checked = false;
            c.dispatchEvent(new Event('change', { bubbles: true }));
        });
    }

    document.addEventListener('click', function (ev) {
        const boton = ev.target.closest('.nx-bloque__ninguna');
        if (boton) {
            const el = boton.closest('.nx-bloque');
            const activar = el.dataset.ninguna !== 'si';
            if (activar) vaciar(el);
            fijar(el, activar);
            return;
        }
        const chip = ev.target.closest('.nx-bloque .toggle-btn');
        if (chip) fijar(chip.closest('.nx-bloque'), false);
    });

    document.addEventListener('change', function (ev) {
        const t = ev.target;
        if (t && t.type === 'checkbox' && t.checked && t.closest('.nx-bloque') && !t.closest('.nx-bloque__aparte')) {
            fijar(t.closest('.nx-bloque'), false);
        }
    });

    window.NexusBloqueNinguna = {
        estado: function (nombre) {
            const el = bloque(nombre);
            return el && el.dataset.ninguna === 'si' ? 'SI' : '';
        },
        marcar: function (nombre, activo) {
            const el = bloque(nombre);
            if (!el) return;
            if (activo) vaciar(el);
            fijar(el, !!activo);
        }
    };
})();
