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

    // Presentación compartida de solo lectura: el estado procede del motor, no del texto.
    function vistaLinea(linea, episodios = true) {
        const nombre = texto(linea.farmaco);
        const estado = episodios ? texto(linea.estado) : 'Vigente';
        const rx = formatear(linea);
        const detalle = rx.startsWith(nombre + ' · ') ? rx.slice(nombre.length + 3) : rx === nombre ? '' : rx;
        const fecha = dia => texto(dia).split('-').reverse().join('/');
        const meta = [];
        if (estado === 'Vigente' && linea.inicio) meta.push('Inicio ' + fecha(linea.inicio));
        if (estado === 'Vigente' && linea.decision === 'Ajustar' && linea.efectiva) meta.push('Ajuste ' + fecha(linea.efectiva));
        if (estado !== 'Vigente' && linea.efectiva) meta.push('Fecha prevista ' + fecha(linea.efectiva));
        if (estado !== 'Baja programada') {
            if (linea.fin) meta.push('Hasta ' + fecha(linea.fin));
            else if (linea.unidad === 'INDETERMINADA') meta.push('Duración indeterminada');
        }
        return { nombre, estado, detalle, meta: meta.join(' · ') };
    }

    function pintarResumen(lista, resumen) {
        if (!lista) return;
        const d = lista.ownerDocument;
        const crear = (tag, clase, valor) => {
            const el = d.createElement(tag); el.className = clase; el.textContent = valor || ''; return el;
        };
        lista.classList.remove('nx-acciones');
        lista.classList.add('reu-med-lista');
        lista.replaceChildren();
        const items = resumen.items || [];
        if (!items.length) {
            for (const t of resumen.textos?.length ? resumen.textos : [resumen.mensaje]) {
                if (t) lista.append(crear('li', 'reu-med-vacio', t));
            }
            return;
        }
        for (const item of items) {
            const fila = crear('li', 'reu-med-fila');
            const cab = crear('div', 'reu-med-cab');
            cab.append(crear('strong', 'reu-med-nombre', item.nombre));
            if (item.estado) cab.append(crear('span', 'nx-etiqueta ' + (item.estado === 'Vigente' ? 'nx-etiqueta--ok' : 'nx-etiqueta--aviso'), item.estado));
            fila.append(cab);
            if (item.detalle) fila.append(crear('div', 'reu-med-detalle', item.detalle));
            if (item.meta) fila.append(crear('div', 'reu-med-meta', item.meta));
            lista.append(fila);
        }
    }

    function resumen(fila, fechaISO) {
        const { estado, lineas, programados } = leer(fila,fechaISO);
        const mensajes = {
            ausente: 'No consta la medicación',
            invalido: 'Revisa la medicación de esta visita',
            vacio: 'Sin prescripciones vigentes registradas'
        };
        const textos = programados ? [...lineas, ...programados].map(textoEpisodio) : lineas.map(formatear);
        const items = [...lineas, ...(programados || [])].map(l => vistaLinea(l, !!programados));
        return { estado, nombres: lineas.map(l => texto(l.farmaco)), textos, items, mensaje: mensajes[estado] || '' };
    }

    const api = Object.freeze({ leer, formatear, textoEpisodio, resumen, vistaLinea, pintarResumen });
    if (node) module.exports = api;
    else (root.HubTools ||= {}).medicacionVigente = api;
})(globalThis);
