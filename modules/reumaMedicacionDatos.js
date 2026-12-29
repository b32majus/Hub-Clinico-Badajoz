// REU-09. Adaptador de revisión provisional. Una visita conserva tanto la
// prescripción recibida como la que queda tras la decisión de cada línea.
(function (root) {
    'use strict';
    const version = 'reuma-reu09.1';
    const capacidad = 18;
    const familias = { Sistemicos: 'Sistemico', FAMEs: 'FAME', Biologicos: 'Biologico' };
    const receta = {
        farmaco: 'Farmaco', dosis: 'Dosis', via: 'Via', pauta: 'Pauta',
        pautaOtro: 'Pauta_Otro', induccion: 'Induccion', registro: 'Registro', principio: 'Principio'
    };
    const acto = {
        familia: 'Familia', decision: 'Decision', adherencia: 'Adherencia', motivo: 'Motivo',
        efectos: 'Efectos_Adversos', detalle: 'Detalle_Efectos', fh: 'Solicitud_FH'
    };
    const grupos = [['anterior', 'Antes_', receta], ['actual', 'Prescrito_', receta], [null, '', acto]];
    const bloques = Array.from({ length: capacidad }, (_, i) =>
        grupos.flatMap(([origen, prefijo, campos]) => Object.entries(campos).map(([clave, nombre]) =>
            ({ origen, clave, columna: 'Med_' + (i + 1) + '_' + prefijo + nombre }))));
    const cabeceras = Object.freeze(['Medicacion_Lineas', 'Medicacion_Observaciones',
        ...bloques.flatMap(b => b.map(c => c.columna))]);
    const familiaLocal = 'LocalesSjogren';
    const productosLocales = Object.freeze(['Lágrimas artificiales', 'Saliva artificial']);
    const finalidades = Object.freeze(['Sintomática de la sequedad', 'Inmunomoduladora', 'Otra']);
    const cabecerasFinalidad = Object.freeze(bloques.map((_, i) => 'Med_' + (i + 1) + '_Finalidad'));
    const columnasHistoricas = ['Trat_Sintomatico_Sequedad', 'Trat_Sintomatico_Sequedad_Dosis',
        'Trat_Inmunomodulador', 'Trat_Inmunomodulador_Dosis'];
    const texto = v => String(v ?? '');
    const presente = v => texto(v).trim() !== '';
    const sinDato = v => /^(?:no|na|nd|n\/a|—|-)$/i.test(texto(v).trim()) || !presente(v);
    function comprobar(linea) {
        const { anterior, actual, decision, familia, fh } = linea;
        if (familia !== familiaLocal && !Object.hasOwn(familias, familia)) return 'Revisa la categoría del medicamento.';
        if (presente(linea.finalidad) && !finalidades.includes(linea.finalidad))
            return 'Revisa la finalidad del tratamiento.';
        if (familia === familiaLocal && (fh || [anterior, actual].filter(Boolean).some(rx =>
            !productosLocales.includes(rx.farmaco) || Object.keys(receta).some(k =>
                !['farmaco', 'dosis'].includes(k) && presente(rx[k])))))
            return 'Revisa los datos del producto local.';
        if (!['', 'Prescribir', 'Mantener', 'Ajustar', 'Discontinuar'].includes(decision) ||
            !['', 'Inicio', 'Switch', 'Discontinuación'].includes(fh || '')) return 'Decisión o solicitud no reconocida.';
        if ((decision === 'Prescribir') !== !anterior || (decision === 'Discontinuar') !== !actual)
            return 'Revisa la prescripción anterior y la decisión.';
        for (const rx of [anterior, actual].filter(Boolean)) {
            if (sinDato(rx.farmaco)) return 'Falta identificar el medicamento.';
            if (rx === actual && ['Prescribir', 'Ajustar'].includes(decision) &&
                (rx.pauta === 'OTRO') !== presente(rx.pautaOtro)) return 'Revisa el detalle de la pauta.';
        }
        if (anterior && actual) {
            const cambio = Object.keys(receta).some(k => texto(anterior[k]) !== texto(actual[k]));
            if (cambio !== (decision === 'Ajustar')) return 'El ajuste y la prescripción no coinciden.';
            if (['dosis', 'via', 'pauta'].some(k => presente(anterior[k]) && !presente(actual[k])))
                return 'El ajuste deja incompleta una prescripción.';
        }
        if (fh && ((fh === 'Discontinuación') !== (decision === 'Discontinuar')))
            return 'La comunicación a Farmacia no corresponde a esta decisión.';
        if ((linea.adherencia && decision !== 'Mantener') ||
            ((linea.motivo || linea.efectos || linea.detalle) && !['Ajustar', 'Discontinuar'].includes(decision)) ||
            (linea.detalle && linea.efectos !== 'Sí') || (linea.motivo === 'Efectos adversos' && linea.efectos === 'No'))
            return 'Hay datos de otra decisión de tratamiento. Revisa la línea.';
        return '';
    }
    // El pegado tabulado no admite saltos ni tabuladores literales. Conservamos
    // esos caracteres en las observaciones y protegemos prefijos de fórmula.
    function escribirTexto(v) {
        const s = texto(v).replace(/\\/g, '\\\\').replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
        return /^\s*[=+@'"-]/.test(s) ? "'" + s : s;
    }
    function leerTexto(v) {
        return texto(v).replace(/^'(?=\s*[=+@'"-])/, '').replace(/\\([\\rnt])/g,
            (_, c) => ({ r: '\r', n: '\n', t: '\t', '\\': '\\' })[c]);
    }
    function proyectar(medicacion) {
        if (!Array.isArray(medicacion?.lineas)) return { error: 'Revisa el bloque de tratamiento.' };
        const { lineas, observaciones } = medicacion;
        if (lineas.length > capacidad) return { error: 'La plantilla de revisión admite hasta ' + capacidad +
            ' líneas de tratamiento por visita, incluidas las discontinuadas. La visita sigue abierta.' };
        const celdas = [String(lineas.length), escribirTexto(observaciones)];
        for (let i = 0; i < lineas.length; i++) {
            const linea = lineas[i];
            const problema = comprobar(linea || {});
            if (problema) return { error: 'Tratamiento ' + (i + 1) + '. ' + problema };
            for (const { origen, clave } of bloques[i]) {
                const valor = origen ? linea[origen]?.[clave] : linea[clave];
                const sinMotivo = clave === 'motivo' && !presente(valor) &&
                    ['Ajustar', 'Discontinuar'].includes(linea.decision);
                celdas.push(escribirTexto(sinMotivo ? 'No consta' : valor));
            }
        }
        if (celdas.some(v => v.length > 32767)) return { error: 'Una celda de tratamiento supera el límite de Excel.' };
        while (celdas.length < cabeceras.length) celdas.push('');
        return { celdas, celdasFinalidad: cabecerasFinalidad.map((_, i) => escribirTexto(lineas[i]?.finalidad)) };
    }
    function leer(fila) {
        const lineas = [];
        const historico = Object.fromEntries(columnasHistoricas.filter(k =>
            presente(fila?.[k]) && !/^(?:NA|ND|N\/A)$/i.test(texto(fila[k]).trim()))
            .map(k => [k, fila[k]]));
        const resultado = observaciones => Object.keys(historico).length
            ? { lineas, observaciones, historico } : { lineas, observaciones };
        const total = fila?.Medicacion_Lineas;
        const error = 'Tratamiento incompleto. Revisa la fila de la última visita en el libro.';
        if (!presente(total)) {
            if (fila && [...cabeceras, ...cabecerasFinalidad].some(k => presente(fila[k]))) throw Error(error);
            return resultado('');
        }
        if (!/^\d+$/.test(total) || Number(total) > capacidad) throw Error(error);
        bloques.forEach((bloque, i) => {
            if (i >= Number(total)) {
                if (presente(fila[cabecerasFinalidad[i]]) || bloque.some(c => presente(fila[c.columna]))) throw Error(error);
                return;
            }
            const linea = { anterior: {}, actual: {} };
            for (const { origen, clave, columna } of bloque)
                (origen ? linea[origen] : linea)[clave] = leerTexto(fila[columna]);
            for (const k of ['anterior', 'actual']) {
                if (!Object.values(linea[k]).some(presente)) linea[k] = null;
            }
            const finalidad = leerTexto(fila[cabecerasFinalidad[i]]);
            if (finalidad) linea.finalidad = finalidad;
            if (comprobar(linea)) throw Error(error);
            lineas.push(linea);
        });
        return resultado(leerTexto(fila.Medicacion_Observaciones));
    }
    // Solo para lectura de la demo anterior a REU-09. No interpretar texto
    // libre, previos, ni un supuesto inicio a partir de una fecha.
    function anterioresDemo(fila) {
        const previas = [];
        const cambio = [fila.Decision_Terapeutica_SEG, fila.Decision_Terapeutica_PV]
            .some(v => texto(v).trim().toLowerCase() === 'cambiar');
        for (const [familia, grupo] of Object.entries(familias)) {
            const tipo = cambio ? 'Cambio_' : 'Trat_';
            const raiz = tipo + grupo;
            for (let n = 1; n <= 3; n++) {
                const sufijo = n === 1 ? '' : '_' + n;
                const campo = clave => sinDato(fila[raiz + clave]) ? '' : texto(fila[raiz + clave]);
                const farmaco = campo((cambio ? '_Farmaco' : '') + sufijo);
                if (!farmaco) continue;
                const pauta = campo('_Pauta_' + n);
                previas.push({ familia, farmaco, dosis: campo('_Dosis' + sufijo), via: campo('_Via_' + n), pauta,
                    pautaOtro: pauta === 'OTRO' ? campo('_Pauta_Otro_' + n) : '',
                    induccion: grupo === 'Biologico' ? texto(fila[raiz + '_Induccion_' + n]) : '',
                    registro: '', principio: '' });
            }
        }
        return previas;
    }
    function previas(fila) {
        if (!fila) return [];
        const { lineas } = leer(fila);
        if (!presente(fila.Medicacion_Lineas)) return anterioresDemo(fila);
        return lineas.filter(l => l.actual).map(l => ({ familia: l.familia, ...l.actual, ...(l.finalidad ? { finalidad: l.finalidad } : {}) }));
    }
    const api = Object.freeze({ version, capacidad, cabeceras, cabecerasFinalidad,
        familiaLocal, productosLocales, finalidades, proyectar, leer, previas });
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else (root.HubTools ||= {}).medicacionDatos = api;
})(globalThis);
