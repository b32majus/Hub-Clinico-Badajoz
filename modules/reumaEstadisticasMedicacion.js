/* REU-22F · Agregado único de medicación vigente a hoy para Estadísticas.
 * Reutiliza HubTools.medicacionVigente.leer con la fecha de R17Historia.dia().
 * No reconstruye historia ni infiere familia/principio desde el nombre.
 * Publica globalThis.ReumaEstadisticasMedicacion y module.exports. */
(function (root) {
    'use strict';

    const FAMILIAS = Object.freeze([
        Object.freeze({ clave: 'Sistemicos', etiqueta: 'Sistémicos', color: 'serie-3' }),
        Object.freeze({ clave: 'FAMEs', etiqueta: 'FAME convencionales (familia FAME registrada)', color: 'serie-2' }),
        Object.freeze({ clave: 'Biologicos', etiqueta: 'Biológicos / terapias dirigidas (familia registrada)', color: 'serie-1' })
    ]);
    const CLAVES_FAMILIA = Object.freeze(FAMILIAS.map(f => f.clave));
    const FAMILIA_INNOVADORES = 'Biologicos';
    const FAMILIA_LOCALES = 'LocalesSjogren';
    const MAX_INNOVADORES = 10;
    const TEXTO_VACIO = 'Sin prescripciones vigentes registradas';
    const TEXTO_NO_CONSTA = 'No consta';
    const TEXTO_NO_EVALUABLE = 'No evaluable';

    let cache = { clave: null, filas: null };

    function texto(valor) {
        return String(valor === null || valor === undefined ? '' : valor).trim();
    }

    function formatearFecha(iso) {
        const s = texto(iso);
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
        return m ? m[3] + '/' + m[2] + '/' + m[1] : s;
    }

    function formatearPorcentaje(valor) {
        return Number.isFinite(valor) ? valor.toFixed(1).replace('.', ',') + ' %' : 'Sin datos';
    }

    function porcentajeDe(numerador, denominador) {
        return Number.isFinite(denominador) && denominador > 0
            ? (numerador * 100) / denominador
            : null;
    }

    function resolverContexto(opciones) {
        const op = opciones || {};
        const r17 = root.R17Historia;
        const hub = root.HubTools;
        const leer = Object.prototype.hasOwnProperty.call(op, 'leer')
            ? op.leer
            : hub?.medicacionVigente?.leer;
        const activa = Object.prototype.hasOwnProperty.call(op, 'activa')
            ? !!op.activa
            : !!(r17 && typeof r17.activa === 'function' && r17.activa());
        const fecha = op.fecha !== undefined
            ? texto(op.fecha)
            : texto(r17 && typeof r17.dia === 'function' ? r17.dia() : '');
        const carga = op.carga !== undefined
            ? texto(op.carga)
            : texto(hub?.data?.perfilLibro?.()?.carga);
        return { leer, activa, fecha, carga };
    }

    function resultadoNoEvaluable(motivo, etiqueta) {
        return {
            evaluable: false,
            estado: motivo,
            motivo,
            texto: etiqueta,
            nombres: [],
            identidades: [],
            porFamilia: Object.fromEntries(CLAVES_FAMILIA.map(k => [k, []])),
            innovadores: [],
            locales: [],
            conBiologicos: false
        };
    }

    function resultadoEvaluableVacio() {
        return {
            evaluable: true,
            estado: 'vacio',
            motivo: '',
            texto: TEXTO_VACIO,
            nombres: [],
            identidades: [],
            porFamilia: Object.fromEntries(CLAVES_FAMILIA.map(k => [k, []])),
            innovadores: [],
            locales: [],
            conBiologicos: false
        };
    }

    function resultadoConLineas(lineas) {
        const identidades = new Map();
        const familias = Object.fromEntries(CLAVES_FAMILIA.map(k => [k, new Set()]));
        const locales = new Set();
        let conBiologicos = false;

        for (const linea of lineas) {
            if (!linea || typeof linea !== 'object') continue;
            const principio = texto(linea.principio);
            const farmaco = texto(linea.farmaco);
            const etiqueta = principio || farmaco;
            const clave = etiqueta.toLowerCase();
            if (!clave) continue;
            if (!identidades.has(clave)) {
                identidades.set(clave, {
                    clave,
                    etiqueta,
                    nombrePresentado: farmaco || etiqueta
                });
            }
            const familia = texto(linea.familia);
            if (Object.prototype.hasOwnProperty.call(familias, familia)) {
                familias[familia].add(clave);
                if (familia === FAMILIA_INNOVADORES) conBiologicos = true;
            } else if (familia === FAMILIA_LOCALES) {
                locales.add(clave);
            }
        }

        if (!identidades.size) return resultadoNoEvaluable('invalido', TEXTO_NO_EVALUABLE);

        const listaIdentidades = [...identidades.values()];
        const porFamilia = Object.fromEntries(
            CLAVES_FAMILIA.map(k => [k, [...familias[k]]])
        );
        const innovadores = porFamilia[FAMILIA_INNOVADORES]
            .map(clave => ({ clave, etiqueta: identidades.get(clave).etiqueta }));
        return {
            evaluable: true,
            estado: 'vigente',
            motivo: '',
            texto: listaIdentidades.map(i => i.nombrePresentado).join(', '),
            nombres: listaIdentidades.map(i => i.nombrePresentado),
            identidades: listaIdentidades,
            porFamilia,
            innovadores,
            locales: [...locales],
            conBiologicos
        };
    }

    function evaluarFila(fila, contexto) {
        if (!contexto.activa) return resultadoNoEvaluable('sinR17', TEXTO_NO_EVALUABLE);
        if (!fila || typeof fila !== 'object') return resultadoNoEvaluable('ausente', TEXTO_NO_CONSTA);
        if (typeof contexto.leer !== 'function') return resultadoNoEvaluable('invalido', TEXTO_NO_EVALUABLE);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(contexto.fecha)) return resultadoNoEvaluable('invalido', TEXTO_NO_EVALUABLE);

        let salida;
        try {
            salida = contexto.leer(fila, contexto.fecha);
        } catch (error) {
            return resultadoNoEvaluable('invalido', TEXTO_NO_EVALUABLE);
        }
        if (!salida || typeof salida !== 'object') return resultadoNoEvaluable('invalido', TEXTO_NO_EVALUABLE);

        const estado = texto(salida.estado);
        const lineas = Array.isArray(salida.lineas) ? salida.lineas : [];
        const programados = Array.isArray(salida.programados) ? salida.programados : [];
        const cerrados = Array.isArray(salida.cerrados) ? salida.cerrados : [];

        if (estado === 'vigente') {
            if (lineas.length) return resultadoConLineas(lineas);
            if (programados.length || cerrados.length) return resultadoEvaluableVacio();
            return resultadoNoEvaluable('sinHistorial', TEXTO_NO_CONSTA);
        }
        if (estado === 'vacio') {
            if (lineas.length) return resultadoConLineas(lineas);
            // Un vacio sin ningún episodio conocido no es un cero evaluable:
            // exige historial resuelto (programados/cerrados) o afirmación negativa explícita.
            if (programados.length || cerrados.length) return resultadoEvaluableVacio();
            return resultadoNoEvaluable('sinHistorial', TEXTO_NO_CONSTA);
        }
        if (estado === 'ausente') return resultadoNoEvaluable('ausente', TEXTO_NO_CONSTA);
        return resultadoNoEvaluable('invalido', TEXTO_NO_EVALUABLE);
    }

    function claveCache(contexto) {
        return [contexto.activa ? '1' : '0', contexto.fecha, contexto.carga].join('|');
    }

    function memoriaDeContexto(contexto) {
        const clave = claveCache(contexto);
        if (!cache || cache.clave !== clave) {
            cache = { clave, filas: new WeakMap() };
        }
        return cache.filas;
    }

    function evaluarConMemo(fila, contexto) {
        if (!fila || typeof fila !== 'object') return evaluarFila(fila, contexto);
        const memorias = memoriaDeContexto(contexto);
        if (memorias.has(fila)) return memorias.get(fila);
        const resultado = evaluarFila(fila, contexto);
        memorias.set(fila, resultado);
        return resultado;
    }

    function evaluarFilas(filas, opciones) {
        const lista = Array.isArray(filas) ? filas : [];
        const contexto = resolverContexto(opciones);
        const porFila = new WeakMap();
        for (const fila of lista) {
            const resultado = evaluarConMemo(fila, contexto);
            if (fila && typeof fila === 'object') porFila.set(fila, resultado);
        }
        return porFila;
    }

    function agregar(filas, opciones) {
        const lista = Array.isArray(filas) ? filas : [];
        const contexto = resolverContexto(opciones);
        const porFila = new WeakMap();
        const innovadores = new Map();
        const cuentasFamilia = Object.fromEntries(CLAVES_FAMILIA.map(k => [k, 0]));
        const motivos = { ausente: 0, sinHistorial: 0, invalido: 0, sinR17: 0 };
        let evaluables = 0;
        let sinInformacion = 0;
        let conBiologicos = 0;
        let localesFuera = 0;

        for (const fila of lista) {
            const resultado = evaluarConMemo(fila, contexto);
            if (fila && typeof fila === 'object') porFila.set(fila, resultado);
            if (!resultado.evaluable) {
                sinInformacion += 1;
                motivos[resultado.motivo] = (motivos[resultado.motivo] || 0) + 1;
                continue;
            }
            evaluables += 1;
            if (resultado.conBiologicos) conBiologicos += 1;
            for (const clave of CLAVES_FAMILIA) {
                cuentasFamilia[clave] += (resultado.porFamilia[clave] || []).length;
            }
            localesFuera += resultado.locales.length;
            for (const item of resultado.innovadores) {
                if (!innovadores.has(item.clave)) {
                    innovadores.set(item.clave, { clave: item.clave, etiqueta: item.etiqueta, cuenta: 0 });
                }
                innovadores.get(item.clave).cuenta += 1;
            }
        }

        const total = lista.length;
        const ordenInnovadores = [...innovadores.values()].sort((a, b) => {
            if (b.cuenta !== a.cuenta) return b.cuenta - a.cuenta;
            const etiqueta = a.etiqueta.localeCompare(b.etiqueta, 'es', { sensitivity: 'base' });
            return etiqueta !== 0 ? etiqueta : a.clave.localeCompare(b.clave);
        });
        const topInnovadores = ordenInnovadores.slice(0, MAX_INNOVADORES);
        const filasFamilias = FAMILIAS.map(familia => {
            const valor = cuentasFamilia[familia.clave];
            const porcentaje = porcentajeDe(valor, Object.values(cuentasFamilia).reduce((a, b) => a + b, 0));
            return {
                clave: familia.clave,
                etiqueta: familia.etiqueta,
                color: familia.color,
                valor,
                porcentaje
            };
        });
        const totalPares = Object.values(cuentasFamilia).reduce((a, b) => a + b, 0);
        const porcentajeBiologicos = porcentajeDe(conBiologicos, evaluables);

        const motivosDetalle = [];
        if (motivos.invalido) motivosDetalle.push(motivos.invalido + ' con medicación inválida (no evaluable)');
        if (motivos.sinR17) motivosDetalle.push(motivos.sinR17 + ' sin historia R17 (no evaluable)');
        if (motivos.sinHistorial) motivosDetalle.push(motivos.sinHistorial + ' sin historial de episodios (no consta)');
        if (motivos.ausente) motivosDetalle.push(motivos.ausente + ' sin datos estructurados (no consta)');

        const fechaTexto = formatearFecha(contexto.fecha);
        const coberturaTexto = 'A fecha de hoy' + (fechaTexto ? ' (' + fechaTexto + ')' : '')
            + ' · ' + evaluables + ' de ' + total + ' fichas evaluables · ' + sinInformacion + ' sin información';

        return {
            fecha: contexto.fecha,
            fechaTexto,
            total,
            evaluables,
            sinInformacion,
            invalidos: motivos.invalido,
            motivos,
            motivosDetalle,
            coberturaTexto,
            kpiBiologicos: {
                etiqueta: 'Con biológicos / FAME dirigidos',
                numerador: conBiologicos,
                denominador: evaluables,
                total,
                porcentaje: porcentajeBiologicos
            },
            innovadores: {
                etiquetas: topInnovadores.map(i => i.etiqueta),
                valores: topInnovadores.map(i => i.cuenta),
                max: total,
                denominador: evaluables,
                totalDiferentes: innovadores.size
            },
            familias: {
                filas: filasFamilias,
                totalPares,
                localesFuera
            },
            porFila
        };
    }

    function limpiarCache() {
        cache = { clave: null, filas: null };
    }

    const api = Object.freeze({
        FAMILIAS,
        FAMILIA_INNOVADORES,
        FAMILIA_LOCALES,
        TEXTO_VACIO,
        TEXTO_NO_CONSTA,
        TEXTO_NO_EVALUABLE,
        agregar,
        evaluarFilas,
        limpiarCache,
        formatearFecha,
        formatearPorcentaje,
        porcentajeDe
    });

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.ReumaEstadisticasMedicacion = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
