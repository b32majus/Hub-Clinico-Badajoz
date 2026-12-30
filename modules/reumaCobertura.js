/* REU-22B · Cobertura agregada de seguimiento por patología.
 * Reutiliza ReumaRecordatorios.evaluar (mismo calendario, plazos y validez).
 * No guarda filas ni identificadores: solo contadores por instrumento. */
(function (root) {
    'use strict';

    const node = typeof module !== 'undefined' && module.exports;
    const R = node && typeof require === 'function'
        ? require('./reumaRecordatorios.js')
        : (root && (root.ReumaRecordatorios || (root.HubTools && root.HubTools.recordatorios)));

    const PATOLOGIA_TEXTO = Object.freeze({
        espa: 'EspA',
        aps: 'APs',
        ar: 'AR',
        les: 'LES',
        sjogren: 'Sjögren'
    });

    function claves(patologia) {
        const dx = R.normalizarPatologia(patologia);
        const lista = (R.INSTRUMENTOS && R.INSTRUMENTOS[dx]) || [];
        const vistas = new Set();
        const salida = [];
        const anadir = clave => {
            if (vistas.has(clave)) return;
            vistas.add(clave);
            salida.push(clave);
        };
        for (const inst of lista) {
            for (const resultado of inst.resultados || []) {
                for (const clave of resultado.claves || []) anadir(clave);
            }
            for (const clave of inst.componentes || []) anadir(clave);
        }
        return salida;
    }

    function crear(patologia, fechaReferencia) {
        const dx = R.normalizarPatologia(patologia);
        const ref = R.fechaISO(fechaReferencia) || R.hoy();
        const definiciones = R.cobertura(dx);
        const contadores = definiciones.map(def => ({
            id: def.id,
            nombre: def.nombre,
            categoria: def.categoria,
            plazoMeses: def.plazoMeses,
            actualizado: 0,
            vencido: 0,
            sinMedicion: 0,
            historialInsuficiente: 0,
            noEvaluable: 0
        }));
        const porId = new Map(contadores.map(c => [c.id, c]));
        let elegibles = 0;

        function paciente(cip, filas) {
            const evaluado = R.evaluar({
                paciente: cip,
                patologia: dx,
                visitas: Array.isArray(filas) ? filas : [],
                fechaReferencia: ref
            });
            if (!evaluado || evaluado.ok !== true) return;
            elegibles += 1;
            for (const item of evaluado.instrumentos || []) {
                const c = porId.get(item.id);
                if (!c) continue;
                if (item.estado === 'al_dia') {
                    c.actualizado += 1;
                } else if (item.estado === 'vencido') {
                    c.vencido += 1;
                } else if (item.estado === 'sin_medicion') {
                    c.sinMedicion += 1;
                    if (item.parcial) c.noEvaluable += 1;
                } else if (item.estado === 'historial_insuficiente') {
                    c.historialInsuficiente += 1;
                    if (item.parcial) c.noEvaluable += 1;
                }
            }
        }

        function resultado() {
            return {
                patologia: dx,
                patologiaTexto: PATOLOGIA_TEXTO[dx] || '',
                fechaReferencia: ref,
                elegibles: elegibles,
                instrumentos: contadores.map(c => ({
                    id: c.id,
                    nombre: c.nombre,
                    categoria: c.categoria,
                    plazoMeses: c.plazoMeses,
                    actualizado: c.actualizado,
                    vencido: c.vencido,
                    sinMedicion: c.sinMedicion,
                    historialInsuficiente: c.historialInsuficiente,
                    noEvaluable: c.noEvaluable,
                    cobertura: elegibles === 0 ? null : Math.round((c.actualizado / elegibles) * 1000) / 10
                }))
            };
        }

        return { paciente: paciente, resultado: resultado };
    }

    const api = Object.freeze({
        claves: claves,
        crear: crear
    });

    if (node) module.exports = api;
    if (root) {
        root.ReumaCobertura = api;
        if (root.HubTools) root.HubTools.cobertura = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
