/**
 * buscadorPacientes.js — un solo buscador de pacientes en toda la app
 * (#1115, decisión de Sil 06-12): un índice preparado UNA vez por lista (no se
 * relee en cada tecla), nombre en cualquier orden y por comienzo de palabra,
 * orden por relevancia y desplegable accesible con la pieza `nx-sugerencias`.
 *
 * `plegar`, `crearIndice` y `buscar` son lógica pura. `conectarCampo(input,
 * opciones)` conecta un campo y devuelve `{ refrescar(), cerrar() }`. Opciones:
 *   obtenerPacientes() → array o promesa de array (se llama una vez por índice),
 *   id(paciente), nombre(paciente),
 *   etiqueta(paciente) → texto corto opcional ('' = sin etiqueta),
 *   alElegir(paciente), botonLimpiar (elemento o null), max (8), min (2),
 *   esperaMs (150).
 *
 * Solo datos sintéticos. Namespace: window.NexusBuscadorPacientes
 */
(function () {
    'use strict';

    function numero(valor, porDefecto) {
        return typeof valor === 'number' && isFinite(valor) && valor >= 0 ? valor : porDefecto;
    }

    /** Minúsculas, sin tildes ni signos; cada tramo raro es un espacio. */
    function plegar(texto) {
        return String(texto === undefined || texto === null ? '' : texto)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, ' ')
            .trim();
    }

    function compactar(plegado) {
        return plegado.replace(/ /g, '');
    }

    /**
     * Prepara UNA vez cada paciente: { paciente, idCompacto, palabras,
     * nombrePlegado }. Ignora pacientes sin id y se queda el primero de cada
     * id repetido.
     */
    function crearIndice(pacientes, opciones) {
        var config = opciones && typeof opciones === 'object' ? opciones : {};
        var idDe = typeof config.id === 'function' ? config.id : function (p) { return p && p.id; };
        var nombreDe = typeof config.nombre === 'function' ? config.nombre : function (p) { return p && p.nombre; };
        var lista = Array.isArray(pacientes) ? pacientes : [];
        var vistos = Object.create(null);
        var indice = [];
        for (var i = 0; i < lista.length; i += 1) {
            var paciente = lista[i];
            var id = idDe(paciente);
            if (!id) continue;
            var clave = String(id);
            if (vistos[clave]) continue;
            vistos[clave] = true;
            var nombrePlegado = plegar(nombreDe(paciente));
            indice.push({
                paciente: paciente,
                id: clave,
                idCompacto: compactar(plegar(id)),
                palabras: nombrePlegado ? nombrePlegado.split(' ') : [],
                nombrePlegado: nombrePlegado
            });
        }
        return indice;
    }

    function empiezaPalabra(palabra, comienzo) {
        return palabra.indexOf(comienzo) === 0;
    }

    function todasEmpiezan(palabrasNombre, palabrasTexto) {
        for (var i = 0; i < palabrasTexto.length; i += 1) {
            var casan = false;
            for (var j = 0; j < palabrasNombre.length; j += 1) {
                if (empiezaPalabra(palabrasNombre[j], palabrasTexto[i])) { casan = true; break; }
            }
            if (!casan) return false;
        }
        return true;
    }

    /**
     * Resultados por relevancia: 0 id exacto, 1 id empieza, 2 nombre empieza
     * por la primera palabra buscada, 3 otra palabra del nombre, 4 id contiene.
     * Orden: puntuación, nombre y id. `total` = todos; `resultados` = `max`.
     */
    function buscar(indice, texto, max, min) {
        var maximo = numero(max, 8) || 8;
        var minimo = typeof min === 'number' && min >= 0 ? min : 2;
        var consulta = plegar(texto);
        var compacto = compactar(consulta);
        if (compacto.length < minimo) return { resultados: [], total: 0 };
        var palabrasTexto = consulta ? consulta.split(' ') : [];
        var candidatos = [];
        var lista = Array.isArray(indice) ? indice : [];
        for (var i = 0; i < lista.length; i += 1) {
            var entrada = lista[i];
            var puntuacion = -1;
            if (entrada.idCompacto === compacto) {
                puntuacion = 0;
            } else if (empiezaPalabra(entrada.idCompacto, compacto)) {
                puntuacion = 1;
            } else if (todasEmpiezan(entrada.palabras, palabrasTexto) && empiezaPalabra(entrada.palabras[0] || '', palabrasTexto[0] || '')) {
                puntuacion = 2;
            } else if (todasEmpiezan(entrada.palabras, palabrasTexto)) {
                puntuacion = 3;
            } else if (entrada.idCompacto.indexOf(compacto) !== -1) {
                puntuacion = 4;
            }
            if (puntuacion >= 0) candidatos.push({ entrada: entrada, puntuacion: puntuacion });
        }
        candidatos.sort(function (a, b) {
            if (a.puntuacion !== b.puntuacion) return a.puntuacion - b.puntuacion;
            var porNombre = a.entrada.nombrePlegado.localeCompare(b.entrada.nombrePlegado);
            if (porNombre !== 0) return porNombre;
            return a.entrada.id.localeCompare(b.entrada.id);
        });
        return {
            resultados: candidatos.slice(0, maximo).map(function (c) { return c.entrada.paciente; }),
            total: candidatos.length
        };
    }

    /**
     * Conecta un campo: combobox accesible + lista `nx-sugerencias`, índice
     * perezoso (se rehace con `refrescar()` o al cargar otra BD).
     */
    function conectarCampo(input, opciones) {
        var vacio = { refrescar: function () {}, cerrar: function () {} };
        if (!input || typeof input.getAttribute !== 'function') return vacio;
        var config = opciones && typeof opciones === 'object' ? opciones : {};
        var max = numero(config.max, 8) || 8;
        var min = typeof config.min === 'number' && config.min >= 0 ? config.min : 2;
        var esperaMs = numero(config.esperaMs, 150);
        var idDe = typeof config.id === 'function' ? config.id : function (p) { return p && p.id; };
        var nombreDe = typeof config.nombre === 'function' ? config.nombre : function (p) { return p && p.nombre; };
        var etiquetaDe = typeof config.etiqueta === 'function' ? config.etiqueta : function () { return ''; };
        var alElegir = typeof config.alElegir === 'function' ? config.alElegir : function () {};
        var botonLimpiar = config.botonLimpiar || null;

        var idLista = String(input.id || 'buscador') + '-sugerencias';
        var idEstado = idLista + '-estado';
        var ancla = input.parentElement;
        var indice = null;
        var cargando = null;
        var generacion = 0;
        var temporizador = null;
        var resultados = [];
        var activo = -1;

        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-expanded', 'false');
        input.setAttribute('aria-controls', idLista);
        input.setAttribute('autocomplete', 'off');

        if (ancla) ancla.classList.add('nx-sugerencias__ancla');

        var region = document.getElementById(idEstado);
        if (!region && ancla) {
            region = document.createElement('p');
            region.id = idEstado;
            region.className = 'nx-solo-lector';
            region.setAttribute('role', 'status');
            ancla.appendChild(region);
        }
        if (region) {
            var descrito = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
            if (descrito.indexOf(idEstado) === -1) descrito.push(idEstado);
            input.setAttribute('aria-describedby', descrito.join(' '));
        }

        var lista = document.getElementById(idLista);
        if (!lista && ancla) {
            lista = document.createElement('ul');
            lista.id = idLista;
            lista.className = 'nx-sugerencias';
            lista.setAttribute('role', 'listbox');
            lista.hidden = true;
            ancla.appendChild(lista);
        }
        if (!lista) return vacio;

        function anunciar(texto) {
            if (region) region.textContent = texto;
        }

        function abrir() {
            lista.hidden = false;
            input.setAttribute('aria-expanded', 'true');
        }

        function cerrar() {
            lista.hidden = true;
            input.setAttribute('aria-expanded', 'false');
            input.removeAttribute('aria-activedescendant');
            activo = -1;
        }

        function actualizarLimpiar() {
            if (!botonLimpiar || !botonLimpiar.classList) return;
            botonLimpiar.classList.toggle('hidden', !input.value);
        }

        function leerPacientes() {
            if (typeof config.obtenerPacientes !== 'function') return Promise.resolve([]);
            return Promise.resolve().then(function () {
                return config.obtenerPacientes();
            }).then(function (pacientes) {
                return Array.isArray(pacientes) ? pacientes : [];
            }).catch(function () {
                return [];
            });
        }

        function asegurarIndice() {
            if (indice) return Promise.resolve(indice);
            if (cargando) return cargando;
            var actual = generacion;
            cargando = leerPacientes().then(function (pacientes) {
                var construido = crearIndice(pacientes, { id: idDe, nombre: nombreDe });
                if (actual === generacion) {
                    indice = construido;
                    cargando = null;
                }
                return construido;
            });
            return cargando;
        }

        function marcarActiva() {
            var opcionesLista = lista.querySelectorAll('[role="option"]');
            for (var i = 0; i < opcionesLista.length; i += 1) {
                opcionesLista[i].setAttribute('aria-selected', i === activo ? 'true' : 'false');
            }
            if (activo >= 0 && opcionesLista[activo]) {
                input.setAttribute('aria-activedescendant', opcionesLista[activo].id);
                if (typeof opcionesLista[activo].scrollIntoView === 'function') {
                    opcionesLista[activo].scrollIntoView({ block: 'nearest' });
                }
            } else {
                input.removeAttribute('aria-activedescendant');
            }
        }

        function pintar(pacientes, total) {
            while (lista.firstChild) lista.removeChild(lista.firstChild);
            resultados = pacientes.slice();
            activo = -1;
            input.removeAttribute('aria-activedescendant');
            for (var i = 0; i < pacientes.length; i += 1) {
                (function (paciente, posicion) {
                    var opcion = document.createElement('li');
                    opcion.className = 'nx-sugerencias__opcion';
                    opcion.setAttribute('role', 'option');
                    opcion.id = idLista + '-opcion-' + posicion;
                    opcion.setAttribute('aria-selected', 'false');
                    opcion.setAttribute('data-id', String(idDe(paciente) || ''));
                    var principal = document.createElement('span');
                    principal.className = 'nx-sugerencias__principal';
                    principal.textContent = String(idDe(paciente) || '');
                    var secundario = document.createElement('span');
                    secundario.className = 'nx-sugerencias__secundario';
                    secundario.textContent = String(nombreDe(paciente) || '');
                    opcion.appendChild(principal);
                    opcion.appendChild(secundario);
                    var etiqueta = String(etiquetaDe(paciente) || '');
                    if (etiqueta) {
                        var marca = document.createElement('span');
                        marca.className = 'nx-etiqueta';
                        marca.textContent = etiqueta;
                        opcion.appendChild(marca);
                    }
                    opcion.addEventListener('mousedown', function (event) {
                        event.preventDefault();
                        elegir(paciente);
                    });
                    lista.appendChild(opcion);
                })(pacientes[i], i);
            }
            if (total > max) {
                var mas = document.createElement('li');
                mas.className = 'nx-sugerencias__mas';
                mas.setAttribute('role', 'presentation');
                mas.textContent = 'y ' + (total - max) + ' más';
                lista.appendChild(mas);
            }
        }

        function elegir(paciente) {
            input.value = String(idDe(paciente) || '');
            cerrar();
            actualizarLimpiar();
            alElegir(paciente);
        }

        function buscarAhora() {
            temporizador = null;
            var texto = input.value;
            if (compactar(plegar(texto)).length < min) {
                cerrar();
                anunciar('');
                return;
            }
            asegurarIndice().then(function (indiceActual) {
                if (texto !== input.value) return;
                var encontrado = buscar(indiceActual, texto, max, min);
                if (encontrado.resultados.length) {
                    pintar(encontrado.resultados, encontrado.total);
                    abrir();
                } else {
                    pintar([], 0);
                    cerrar();
                }
                if (!encontrado.total) anunciar('Sin resultados');
                else anunciar(encontrado.total === 1 ? '1 paciente' : encontrado.total + ' pacientes');
            });
        }

        input.addEventListener('input', function () {
            if (temporizador !== null) clearTimeout(temporizador);
            actualizarLimpiar();
            temporizador = setTimeout(buscarAhora, esperaMs);
        });

        input.addEventListener('keydown', function (event) {
            var abierto = !lista.hidden;
            if (event.key === 'ArrowDown') {
                if (!abierto || !resultados.length) return;
                event.preventDefault();
                activo = activo < 0 ? 0 : (activo + 1) % resultados.length;
                marcarActiva();
            } else if (event.key === 'ArrowUp') {
                if (!abierto || !resultados.length) return;
                event.preventDefault();
                activo = activo < 0 ? resultados.length - 1 : (activo - 1 + resultados.length) % resultados.length;
                marcarActiva();
            } else if (event.key === 'Enter') {
                if (abierto && activo >= 0 && resultados[activo]) {
                    event.preventDefault();
                    elegir(resultados[activo]);
                }
            } else if (event.key === 'Escape') {
                cerrar();
            }
        });

        document.addEventListener('click', function (event) {
            var objetivo = event.target;
            if (objetivo === input || input.contains(objetivo) || lista.contains(objetivo)) return;
            cerrar();
        });

        if (botonLimpiar && typeof botonLimpiar.addEventListener === 'function') {
            botonLimpiar.addEventListener('click', function () {
                input.value = '';
                cerrar();
                anunciar('');
                actualizarLimpiar();
                input.focus();
            });
        }

        document.addEventListener('databaseLoaded', function () {
            refrescar();
        });

        function refrescar() {
            generacion += 1;
            indice = null;
            cargando = null;
            cerrar();
            anunciar('');
        }

        actualizarLimpiar();

        return { refrescar: refrescar, cerrar: cerrar };
    }

    window.NexusBuscadorPacientes = {
        plegar: plegar,
        crearIndice: crearIndice,
        buscar: buscar,
        conectarCampo: conectarCampo
    };
})();
