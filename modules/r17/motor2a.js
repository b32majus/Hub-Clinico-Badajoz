// REU-R17 T2A · Episodios por acto y día civil. Adaptado de revision7/motor.js.
(function (root) {
    'use strict';
    const diagnosticos = new Set(['AR', 'APS', 'ESPA', 'LES', 'SJOGREN']);
    const texto = valor => typeof valor === 'string' && valor.trim() !== '';
    const iso = fecha => fecha.toISOString().slice(0, 10);
    const civil = dia => new Date(dia + 'T00:00:00Z');

    function exigirFecha(dia) {
        const fecha = civil(dia);
        if (!texto(dia) || !/^\d{4}-\d{2}-\d{2}$/.test(dia) || dia.startsWith('0000') ||
            !Number.isFinite(fecha.getTime()) || iso(fecha) !== dia) {
            throw Error('Se necesita una fecha completa y válida para determinar la vigencia.');
        }
    }

    // Último día incluido. Recortar primero al final del mes de destino.
    function fin(fechaISO, cantidad, unidad) {
        if ((!unidad || unidad === 'INDETERMINADA') && (cantidad == null || cantidad === '')) return '';
        const n = Number(cantidad);
        if (!['DIAS', 'MESES'].includes(unidad) || !Number.isSafeInteger(n) || n < 1)
            throw Error('Indica una duración entera positiva y elige días o meses.');
        exigirFecha(fechaISO);
        const fecha = civil(fechaISO);
        if (unidad === 'DIAS') fecha.setUTCDate(fecha.getUTCDate() + n - 1);
        else {
            const dia = fecha.getUTCDate();
            fecha.setUTCMonth(fecha.getUTCMonth() + n + 1, 0);
            fecha.setUTCDate(Math.min(dia, fecha.getUTCDate()) - 1);
        }
        if (!Number.isFinite(fecha.getTime()) || fecha.getUTCFullYear() > 9999)
            throw Error('Duración fuera del calendario admitido.');
        return iso(fecha);
    }

    function ordenar(actos) {
        if (!Array.isArray(actos)) throw Error('Falta la secuencia de actos.');
        const ids = new Set(), sucesores = new Map();
        for (const acto of actos) {
            if (!texto(acto?.id) || ids.has(acto.id)) throw Error('Acto sin ID único.');
            exigirFecha(acto.fecha);
            if (!texto(acto.cip) || !diagnosticos.has(acto.hoja) || !Array.isArray(acto.lineas))
                throw Error('Acto ' + acto.id + '. Revisa CIP, hoja y líneas.');
            if (acto.lineas.length > 18 || (acto.previos?.length || 0) > 9)
                throw Error('El acto supera las 18 posiciones de medicación o los 9 tratamientos previos.');
            const anteriorId = acto.anteriorId ?? '';
            if (typeof anteriorId !== 'string' || sucesores.has(anteriorId))
                throw Error('Acto ' + acto.id + '. Hay más de una continuación o inicio de historia.');
            ids.add(acto.id);
            sucesores.set(anteriorId, acto);
        }
        const ordenados = [];
        for (let acto = sucesores.get(''); acto; acto = sucesores.get(acto.id)) {
            const anterior = ordenados.at(-1);
            if (anterior && (acto.fecha < anterior.fecha || acto.cip !== anterior.cip || acto.hoja !== anterior.hoja))
                throw Error('Acto ' + acto.id + '. Revisa orden, paciente y hoja de la historia.');
            ordenados.push(acto);
        }
        if (ordenados.length !== actos.length) throw Error('Falta el acto anterior o existe un ciclo.');
        return ordenados;
    }

    function agrupar(acto) {
        const grupos = new Map();
        for (const linea of acto.lineas) {
            if (!texto(linea?.episodioId)) throw Error('Hay una línea sin identificador de episodio.');
            if (!grupos.has(linea.episodioId)) grupos.set(linea.episodioId, []);
            grupos.get(linea.episodioId).push(linea);
        }
        // H1. Una Entrada y su cambio comparten episodio, en cualquier orden físico.
        for (const grupo of grupos.values()) {
            if (grupo.length === 1) continue;
            const entrada = grupo.find(l => l.decision === 'Entrada');
            const cambio = grupo.find(l => ['Ajustar', 'Discontinuar'].includes(l.decision));
            if (acto.anteriorId || grupo.length !== 2 || !entrada || !cambio)
                throw Error('Episodio repetido fuera de la excepción de entrada y cambio en primera visita.');
            grupo.splice(0, 2, entrada, cambio);
        }
        return grupos;
    }

    function duracion(linea, anterior, dia, reprogramar) {
        const cantidad = String(linea.cantidad ?? ''), unidad = linea.unidad || '';
        if (linea.fin) exigirFecha(linea.fin);
        if (unidad === 'INDETERMINADA' && linea.fin) throw Error('La duración indeterminada no admite fecha de fin.');
        const igual = anterior && unidad === anterior.unidad && cantidad === anterior.cantidad;
        if (anterior && ((!unidad && !cantidad) || (igual && (!linea.fin || linea.fin === anterior.fin)))) {
            // Ajustar dosis no prolonga una pauta. Mover el inicio pendiente sí desplaza el plazo.
            const mover = reprogramar && anterior.cantidad && dia !== anterior.inicio;
            return { cantidad: anterior.cantidad, unidad: anterior.unidad,
                fin: mover ? fin(dia, anterior.cantidad, anterior.unidad) : anterior.fin };
        }
        const entradaSinFecha = linea.decision === 'Entrada' && !linea.efectiva;
        if (entradaSinFecha && cantidad && !linea.fin)
            throw Error('Falta la fecha de inicio o de fin de la receta de entrada.');
        const calculado = fin(entradaSinFecha ? (linea.fin || dia) : dia, cantidad, unidad);
        if (!entradaSinFecha && calculado && linea.fin && linea.fin !== calculado)
            throw Error('El fin registrado no coincide con la duración y la fecha efectiva.');
        return { cantidad, unidad, fin: linea.fin || calculado };
    }

    function aplicar(eventos, acto, linea) {
        const decision = linea.decision || '';
        const inicial = eventos[0], anterior = eventos.at(-1);
        const meta = { actoId: acto.id, fechaActo: acto.fecha, decision,
            adherencia: linea.adherencia || '', motivo: linea.motivo || '', efectos: linea.efectos || '',
            detalle: linea.detalle || '', fh: linea.fh || '' };
        const dia = linea.efectiva || acto.fecha;
        exigirFecha(dia);
        if (decision === 'Entrada' || decision === 'Prescribir') {
            if (inicial) throw Error('Una nueva prescripción requiere otro identificador de episodio.');
            const entrada = decision === 'Entrada';
            if (entrada && (acto.anteriorId || dia > acto.fecha))
                throw Error('La entrada debe corresponder al inicio de la primera visita.');
            const inicio = entrada && !linea.efectiva ? '' : dia;
            const plazo = duracion(linea, null, dia, false);
            if (plazo.fin && plazo.fin < (entrada ? acto.fecha : dia)) throw Error('La receta ya había finalizado.');
            eventos.push({...linea, ...meta, ...plazo, inicio, efectiva: inicio});
            return;
        }
        if (!inicial) throw Error('Falta el inicio de este episodio.');
        if (!decision || decision === 'Mantener') {
            if (linea.efectiva && linea.efectiva !== anterior.efectiva)
                throw Error('Mantener no admite una nueva fecha efectiva.');
            return;
        }
        if (['Discontinuar','CancelarInicio'].includes(anterior.decision))
            throw Error('El episodio ya tiene una baja o cancelación. Revisa el plan.');
        const pendiente = inicial.inicio > acto.fecha;
        if (linea.familia !== inicial.familia)
            throw Error('La familia del episodio no puede cambiar.');
        if (decision === 'Ajustar') {
            if (['dosis','via','pauta'].some(k=>anterior[k] && !linea[k]))
                throw Error('El ajuste deja incompleta la prescripción anterior.');
            if (linea.farmaco !== anterior.farmaco && (!linea.principio || !anterior.principio ||
                linea.principio.trim().toUpperCase() !== anterior.principio.trim().toUpperCase()))
                throw Error('Para otro principio activo abre un episodio nuevo.');
        }
        if (decision === 'CancelarInicio') {
            if (!pendiente) throw Error('Solo se puede cancelar un inicio pendiente.');
            eventos.push({...inicial, ...meta, efectiva: acto.fecha});
            return;
        }
        if (!['Ajustar', 'Discontinuar'].includes(decision)) throw Error('Decisión no reconocida.');
        if (pendiente && decision === 'Discontinuar') throw Error('Para un inicio pendiente usa Cancelar inicio.');
        const efecto = pendiente && !linea.efectiva ? inicial.inicio : dia;
        if (pendiente && efecto < acto.fecha) throw Error('El nuevo inicio pendiente no puede preceder a la revisión.');
        if (!pendiente && (efecto < anterior.efectiva ||
            (decision === 'Ajustar' && anterior.decision === 'Ajustar' && anterior.efectiva > acto.fecha)))
            throw Error('Cambios incompatibles. Revisa la fecha y el plan pendiente.');
        if (anterior.fin && efecto > anterior.fin && !pendiente)
            throw Error('La decisión sería posterior al fin del episodio.');
        if (decision === 'Discontinuar') {
            eventos.push({...anterior, ...meta, efectiva: efecto});
            return;
        }
        const plazo = duracion(linea, anterior, efecto, pendiente);
        if (plazo.fin && plazo.fin < efecto) throw Error('El plazo termina antes del cambio.');
        const ajuste = {...anterior, ...linea, ...meta, ...plazo, efectiva: efecto,
            inicio: pendiente ? efecto : inicial.inicio};
        if (pendiente) eventos[0] = ajuste;
        else eventos.push(ajuste);
    }

    function resolver(actos, fechaISO, corteId) {
        exigirFecha(fechaISO);
        const ordenados = ordenar(actos);
        const corte = corteId ? ordenados.findIndex(a => a.id === corteId) : -1;
        if (corteId && corte < 0) throw Error('Acto de corte desconocido.');
        const conocidos = corteId ? ordenados.slice(0, corte + 1) : ordenados.filter(a => a.fecha <= fechaISO);
        const episodios = new Map();
        for (const acto of conocidos) {
            for (const [id, grupo] of agrupar(acto)) {
                if (!episodios.has(id)) episodios.set(id, []);
                for (const linea of grupo) {
                    try { aplicar(episodios.get(id), acto, linea); }
                    catch (e) { throw Error('Acto ' + acto.id + ', episodio ' + id + '. ' + e.message); }
                }
            }
        }
        const vigentes = [], programados = [], cerrados = [];
        for (const eventos of episodios.values()) {
            const ultimo = eventos.at(-1);
            if (ultimo.decision === 'CancelarInicio' && ultimo.efectiva <= fechaISO) {
                cerrados.push({...ultimo, estado:'Cancelado'});
                continue;
            }
            let actual;
            for (const [i, evento] of eventos.entries()) {
                if (evento.efectiva <= fechaISO) actual = evento;
                else if (evento.decision !== 'CancelarInicio') {
                    const estado = !i ? 'Inicio programado' :
                        evento.decision === 'Discontinuar' ? 'Baja programada' : 'Ajuste programado';
                    programados.push({...evento, estado});
                }
            }
            if (!actual) continue;
            if (actual.decision === 'Discontinuar') cerrados.push({...actual, estado:'Discontinuado'});
            else if (actual.fin && actual.fin < fechaISO) cerrados.push({...actual, estado:'Finalizado'});
            else vigentes.push({...actual, estado:'Vigente'});
        }
        return { vigentes, programados, cerrados };
    }
    const api = Object.freeze({resolver, fin, ordenar});
    root.R17Motor = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
