// REU-09.5 · Medicación estructurada del acto ya seleccionado por la vista.
(function (root) {
    'use strict';
    const node = typeof module !== 'undefined' && module.exports;
    const datos = node ? require('./reumaMedicacionDatos.js') : root.HubTools?.medicacionDatos;
    const texto = valor => String(valor ?? '').trim();

    function leer(fila, fechaISO) {
        const actoId = texto(fila?.Acto_ID);
        const fecha = texto(fila?.Fecha_Visita);
        const salida = (estado, lineas = []) => ({ actoId, fecha, estado, lineas });
        if (!datos) return salida('invalido');
        try {
            if (root.R17Historia?.activa()) {
                const {vigentes,programados,cerrados} = root.R17Historia.resolver(fila,fechaISO);
                return {...salida(vigentes.length ? 'vigente' : 'vacio', vigentes),programados,cerrados};
            }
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
        const pauta = linea.pauta === 'OTRO' ? linea.pautaOtro :
            root.FarmaciaPautasCatalog?.getPautaByCodigo(linea.pauta)?.pauta_label || linea.pauta;
        const induccion = { SI: 'Inducción: Sí', NO: 'Inducción: No' }[linea.induccion];
        return [linea.farmaco, linea.dosis, linea.via, pauta, induccion].map(texto).filter(Boolean).join(' · ');
    }

    // El motor ya distingue inicio del episodio, fecha del ajuste y vigencia al corte.
    function textoEpisodio(linea) {
        const fecha = dia => dia.split('-').reverse().join('/');
        const vigente = linea.estado === 'Vigente';
        const detalles = [vigente ? 'Vigente' : linea.estado + ' · ' + fecha(linea.efectiva), formatear(linea)];
        if (vigente && linea.inicio) detalles.push('Inicio ' + fecha(linea.inicio));
        if (vigente && linea.decision === 'Ajustar' && linea.efectiva)
            detalles.push('Ajuste ' + fecha(linea.efectiva));
        if (linea.estado !== 'Baja programada') {
            if (linea.fin) detalles.push('Hasta ' + fecha(linea.fin));
            else if (linea.unidad === 'INDETERMINADA') detalles.push('Duración indeterminada');
        }
        return detalles.filter(Boolean).join(' · ');
    }

    function resumen(fila, fechaISO) {
        const { estado, lineas, programados } = leer(fila,fechaISO);
        const mensajes = {
            ausente: 'No consta la medicación',
            invalido: 'Revisa la medicación de esta visita',
            vacio: 'Sin prescripciones vigentes registradas'
        };
        const textos = programados ? [...lineas, ...programados].map(textoEpisodio) : lineas.map(formatear);
        return { estado, nombres: lineas.map(l => texto(l.farmaco)), textos, mensaje: mensajes[estado] || '' };
    }

    const api = Object.freeze({ leer, formatear, textoEpisodio, resumen });
    if (node) module.exports = api;
    else (root.HubTools ||= {}).medicacionVigente = api;
})(globalThis);
