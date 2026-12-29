// REU-09.5 · Medicación estructurada del acto ya seleccionado por la vista.
(function (root) {
    'use strict';
    const node = typeof module !== 'undefined' && module.exports;
    const datos = node ? require('./reumaMedicacionDatos.js') : root.HubTools?.medicacionDatos;
    const texto = valor => String(valor ?? '').trim();

    function leer(fila) {
        const actoId = texto(fila?.Acto_ID);
        const fecha = texto(fila?.Fecha_Visita);
        const salida = (estado, lineas = []) => ({ actoId, fecha, estado, lineas });
        if (!datos) return salida('invalido');
        try {
            // Sin contador, leer detecta celdas huérfanas. No usar aquí previas,
            // que en ese caso recuperaría la medicación de la demo antigua.
            if (!texto(fila?.Medicacion_Lineas)) {
                datos.leer(fila);
                return salida('ausente');
            }
            // Con contador, previas valida mediante leer y conserva solo actual.
            const lineas = datos.previas(fila);
            return salida(lineas.length ? 'vigente' : 'vacio', lineas);
        } catch {
            return salida('invalido');
        }
    }

    // Texto plano para textContent. La vista debe escapar si genera HTML.
    function formatear(linea) {
        // Con el catálogo cargado, reutilizar la misma etiqueta que el editor.
        const formato = root.HubTools?.pharmacy?.formatoPrescripcion;
        if (formato) return formato(linea);
        const pauta = linea.pauta === 'OTRO' ? linea.pautaOtro : linea.pauta;
        return [linea.farmaco, linea.dosis, pauta].map(texto).filter(Boolean).join(' · ');
    }

    function resumen(fila) {
        const { estado, lineas } = leer(fila);
        const mensajes = {
            ausente: 'No consta la medicación',
            invalido: 'Revisa la medicación de esta visita',
            vacio: 'Sin prescripciones vigentes registradas'
        };
        return { estado, nombres: lineas.map(l => texto(l.farmaco)), textos: lineas.map(formatear), mensaje: mensajes[estado] || '' };
    }

    const api = Object.freeze({ leer, formatear, resumen });
    if (node) module.exports = api;
    else (root.HubTools ||= {}).medicacionVigente = api;
})(globalThis);
