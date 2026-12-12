/* Portada de Farmacia: cifras de «Renovaciones de receta» (#1044) y
   «Recogidas pendientes» (#1041) desde el libro compartido, con las mismas
   reglas y la misma fecha local que la pantalla. Sin libro no hay cifras:
   se dice «Carga el libro para ver los avisos». No guarda nada. */
'use strict';

const avisos = window.FarmaciaAvisosPaciente;

function dosDigitos(numero) {
    return String(numero).padStart(2, '0');
}

function hoyLocal() {
    const fecha = new Date();
    return fecha.getFullYear() + '-' + dosDigitos(fecha.getMonth() + 1) + '-' + dosDigitos(fecha.getDate());
}

function mostrar(elemento, visible) {
    if (!elemento) return;
    elemento.hidden = !visible;
    elemento.classList.toggle('hidden', !visible);
}

function totalDe(cardId, valor) {
    const card = document.getElementById(cardId);
    if (!card) return;
    const cifra = card.querySelector('.inicio-resumen-card__total-value');
    if (cifra) cifra.textContent = String(valor);
}

function pintarTramo(cardId, atributo, valor, cuenta) {
    const card = document.getElementById(cardId);
    if (!card) return;
    const etiqueta = card.querySelector('li[' + atributo + '="' + valor + '"] .nx-etiqueta');
    if (etiqueta) etiqueta.textContent = String(cuenta);
}

function pintarVacio(cardId, vacioId, hayLibro) {
    const card = document.getElementById(cardId);
    const vacio = document.getElementById(vacioId);
    if (!card || !vacio) return;
    const total = card.querySelector('.inicio-resumen-card__total');
    const lista = card.querySelector('.inicio-status-list');
    mostrar(total, hayLibro);
    mostrar(lista, hayLibro);
    vacio.textContent = hayLibro ? '' : 'Carga el libro para ver los avisos';
    mostrar(vacio, !hayLibro);
}

function pintar() {
    const imports = window.FarmaciaDataImports;
    const modelo = imports && typeof imports.getBridgeReadModel === 'function' ? imports.getBridgeReadModel() : null;
    const hayLibro = !!(modelo && avisos);
    let renovaciones = [];
    let recogidas = [];
    if (hayLibro) {
        const filas = avisos.filasDelModelo(modelo);
        const hoy = hoyLocal();
        renovaciones = avisos.renovaciones(filas, { hoy: hoy });
        recogidas = avisos.recogidas(filas, { hoy: hoy });
    }

    pintarVacio('inicioRenovacionesCard', 'inicioRenovacionesVacio', hayLibro);
    pintarVacio('inicioRecogidasCard', 'inicioRecogidasVacio', hayLibro);

    totalDe('inicioRenovacionesCard', renovaciones.length);
    const tramos = { caducada: 0, error: 0, 'plazo-2': 0, 'plazo-1': 0 };
    renovaciones.forEach(function (item) { tramos[item.tramo] = (tramos[item.tramo] || 0) + 1; });
    pintarTramo('inicioRenovacionesCard', 'data-tramo', 'caducada', tramos.caducada);
    pintarTramo('inicioRenovacionesCard', 'data-tramo', 'error', tramos.error);
    pintarTramo('inicioRenovacionesCard', 'data-tramo', 'plazo-2', tramos['plazo-2']);
    pintarTramo('inicioRenovacionesCard', 'data-tramo', 'plazo-1', tramos['plazo-1']);

    totalDe('inicioRecogidasCard', recogidas.length);
    const estados = { avisar: 0, vigilancia: 0 };
    recogidas.forEach(function (item) { estados[item.estado] = (estados[item.estado] || 0) + 1; });
    pintarTramo('inicioRecogidasCard', 'data-estado', 'avisar', estados.avisar);
    pintarTramo('inicioRecogidasCard', 'data-estado', 'vigilancia', estados.vigilancia);
}

pintar();
document.addEventListener('farmacia:data-imported', pintar);
