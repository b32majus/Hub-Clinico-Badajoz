/* REU-22 · Resultados clínicos longitudinales (poblacional y agregado).
 * Serie temporal por intervalo calendario y comparación emparejada primera/
 * última medición válida. Sin DOM, sin almacenamiento, sin red. Publica solo
 * agregados: nunca devuelve ni retiene identificadores en las salidas.
 * Deriva instrumentos y validez de ReumaRecordatorios y HubTools.normalizer. */
(function (root) {
    'use strict';

    const PATOLOGIAS = ['ar', 'aps', 'espa', 'les', 'sjogren'];
    const CAMPO_COHORTE = Object.freeze({
        basdai: 'basdaiResult',
        basfi: 'basfiResult',
        asdas_pcr: 'asdasCrpResult',
        haq: 'haqResult',
        das28_pcr: 'das28CrpResult',
        das28_vsg: 'das28EsrResult',
        cdai: 'cdaiResult',
        sdai: 'sdaiResult',
        rapid3: 'rapid3Result',
        sledai2k: 'sledai2kResult',
        slicc: 'sliccSdi',
        essdai: 'essdaiResult',
        esspri: 'esspriResult',
        dapsa: 'dapsaResult'
    });
    const UNIDADES = Object.freeze({ bsa: '%' });

    function recordatorios() {
        if (root.ReumaRecordatorios) return root.ReumaRecordatorios;
        if (typeof require === 'function') {
            try { return require('./reumaRecordatorios.js'); } catch (_) { /* sin dependencia */ }
        }
        return null;
    }

    function plegar(valor) {
        return String(valor === undefined || valor === null ? '' : valor)
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function numeroEstricto(valor) {
        if (typeof valor === 'number') {
            return Number.isFinite(valor) && valor >= 0 ? valor : null;
        }
        if (typeof valor !== 'string') return null;
        const texto = valor.trim();
        if (!texto) return null;
        if (!/^\d+(?:[.,]\d+)?$/.test(texto)) return null;
        const numero = Number(texto.replace(',', '.'));
        return Number.isFinite(numero) && numero >= 0 ? numero : null;
    }

    function booleanoNumero(valor) {
        if (typeof valor === 'boolean') return valor ? 1 : 0;
        if (typeof valor === 'number') {
            if (valor === 1) return 1;
            if (valor === 0) return 0;
            return null;
        }
        if (typeof valor !== 'string') return null;
        const texto = plegar(valor);
        if (texto === 'si' || texto === 's' || texto === '1' || texto === 'true' || texto === 'verdadero') return 1;
        if (texto === 'no' || texto === '0' || texto === 'false' || texto === 'falso') return 0;
        return null;
    }

    function clavesUnicas(lista) {
        const vistas = new Set();
        const salida = [];
        for (const clave of lista || []) {
            if (typeof clave !== 'string' || !clave || vistas.has(clave)) continue;
            vistas.add(clave);
            salida.push(clave);
        }
        return salida;
    }

    function leerEstricto(claves) {
        return function (fila) {
            if (!fila || typeof fila !== 'object') return null;
            for (const clave of claves) {
                const valor = numeroEstricto(fila[clave]);
                if (valor !== null) return valor;
            }
            return null;
        };
    }

    function leerBooleano(claves) {
        return function (fila) {
            if (!fila || typeof fila !== 'object') return null;
            for (const clave of claves) {
                const valor = booleanoNumero(fila[clave]);
                if (valor !== null) return valor;
            }
            return null;
        };
    }

    function leerCohorte(campo) {
        return function (fila) {
            if (!fila || typeof fila !== 'object') return null;
            const cohortScore = root.HubTools && root.HubTools.normalizer && root.HubTools.normalizer.cohortScore;
            if (typeof cohortScore !== 'function') return null;
            const valor = cohortScore(fila, campo);
            return typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 ? valor : null;
        };
    }

    function aliasDe(campo, inst) {
        const aliases = root.HubTools && root.HubTools.normalizer && root.HubTools.normalizer.FIELD_ALIASES;
        const propios = aliases && Array.isArray(aliases[campo]) ? aliases[campo] : null;
        if (propios && propios.length) return propios.slice();
        const resultado = (inst.resultados || [])[0];
        return resultado && Array.isArray(resultado.claves) ? resultado.claves.slice() : [];
    }

    function construirInstrumento(inst, resultado, id, nombre) {
        const tipo = inst.tipo === 'booleano' ? 'booleano' : 'numero';
        const campo = CAMPO_COHORTE[id] || '';
        let claves;
        let leer;
        if (campo) {
            claves = aliasDe(campo, { resultados: [resultado] });
            if (campo === 'sliccSdi' || campo === 'essdaiResult') {
                claves = clavesUnicas(claves.concat(inst.componentes || []));
            }
            claves = clavesUnicas(claves);
            leer = leerCohorte(campo);
        } else {
            claves = clavesUnicas(resultado.claves || []);
            leer = tipo === 'booleano' ? leerBooleano(claves) : leerEstricto(claves);
        }
        return {
            id: id,
            nombre: nombre,
            unidad: UNIDADES[id] || '',
            tipo: tipo,
            claves: claves,
            leer: leer
        };
    }

    function instrumentos(patologia) {
        const R = recordatorios();
        if (!R || !R.INSTRUMENTOS) return [];
        const dx = R.normalizarPatologia(patologia);
        const definiciones = R.INSTRUMENTOS[dx];
        if (!definiciones) return [];
        const salida = [];
        for (const inst of definiciones) {
            const resultados = Array.isArray(inst.resultados) ? inst.resultados : [];
            const variantes = resultados.filter(item => item && item.variante);
            if (variantes.length > 1 || (variantes.length === 1 && resultados.length > 1)) {
                for (const resultado of variantes) {
                    const id = inst.id + '_' + plegar(resultado.variante);
                    const nombre = inst.nombre + ' (' + resultado.variante + ')';
                    salida.push(construirInstrumento(inst, resultado, id, nombre));
                }
            } else {
                salida.push(construirInstrumento(inst, resultados[0] || {}, inst.id, inst.nombre));
            }
        }
        return salida;
    }

    function resolverInstrumento(instrumento) {
        if (typeof instrumento === 'string') {
            for (const dx of PATOLOGIAS) {
                const encontrado = instrumentos(dx).find(item => item.id === instrumento);
                if (encontrado) return encontrado;
            }
            return null;
        }
        if (!instrumento || typeof instrumento !== 'object') return null;
        if (typeof instrumento.leer === 'function' && typeof instrumento.id === 'string') return instrumento;
        if (typeof instrumento.id === 'string') return resolverInstrumento(instrumento.id);
        return null;
    }

    function partesFecha(iso) {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
        if (!match) return null;
        return { anio: Number(match[1]), mes: Number(match[2]), dia: Number(match[3]) };
    }

    function amplitudMeses(desde, hasta) {
        const a = partesFecha(desde);
        const b = partesFecha(hasta);
        if (!a || !b) return 0;
        const meses = (b.anio - a.anio) * 12 + (b.mes - a.mes) + (b.dia - a.dia) / 30.4375;
        return meses > 0 ? meses : 0;
    }

    function elegirIntervalo(desde, hasta) {
        if (!desde || !hasta) return 'mes';
        const amplitud = amplitudMeses(desde, hasta);
        if (amplitud <= 12) return 'mes';
        if (amplitud <= 36) return 'trimestre';
        if (amplitud <= 96) return 'semestre';
        return 'año';
    }

    function indiceIntervalo(iso, intervalo) {
        const p = partesFecha(iso);
        if (!p) return null;
        if (intervalo === 'mes') return p.anio * 12 + (p.mes - 1);
        if (intervalo === 'trimestre') return p.anio * 4 + Math.floor((p.mes - 1) / 3);
        if (intervalo === 'semestre') return p.anio * 2 + Math.floor((p.mes - 1) / 6);
        return p.anio;
    }

    function etiquetaIntervalo(indice, intervalo) {
        if (intervalo === 'mes') {
            const anio = Math.floor(indice / 12);
            const mes = ((indice % 12) + 12) % 12 + 1;
            return String(anio).padStart(4, '0') + '-' + String(mes).padStart(2, '0');
        }
        if (intervalo === 'trimestre') {
            const anio = Math.floor(indice / 4);
            const trimestre = ((indice % 4) + 4) % 4 + 1;
            return anio + ' T' + trimestre;
        }
        if (intervalo === 'semestre') {
            const anio = Math.floor(indice / 2);
            const semestre = ((indice % 2) + 2) % 2 + 1;
            return anio + ' S' + semestre;
        }
        return String(indice);
    }

    function crear(instrumento, opciones) {
        const inst = resolverInstrumento(instrumento);
        if (!inst) throw new Error('Instrumento no reconocido');
        const R = recordatorios();
        const fechaISO = R && typeof R.fechaISO === 'function' ? R.fechaISO : () => '';
        const opcionesEntrada = opciones && typeof opciones === 'object' ? opciones : {};
        const desde = fechaISO(opcionesEntrada.desde);
        const hasta = fechaISO(opcionesEntrada.hasta);
        const pacientesDatos = [];

        function paciente(filas) {
            const lista = Array.isArray(filas) ? filas : [];
            const hoy = typeof R.hoy === 'function' ? fechaISO(R.hoy()) : '';
            const mediciones = [];
            for (let i = 0; i < lista.length; i += 1) {
                const fila = lista[i];
                if (!fila || typeof fila !== 'object') continue;
                const fecha = fechaISO(fila.Fecha_Visita);
                if (!fecha) continue;
                if (desde && fecha < desde) continue;
                if (hasta && fecha > hasta) continue;
                if (hoy && fecha > hoy) continue;
                const valor = inst.leer(fila);
                if (typeof valor !== 'number' || !Number.isFinite(valor)) continue;
                mediciones.push({ fecha: fecha, valor: valor, orden: i });
            }
            pacientesDatos.push(mediciones);
        }

        function resultado() {
            const pacientes = pacientesDatos.length;
            const usadas = [];
            let desdeReal = '';
            let hastaReal = '';
            let conMedicion = 0;
            for (const mediciones of pacientesDatos) {
                if (!mediciones.length) continue;
                conMedicion += 1;
                for (const medicion of mediciones) {
                    if (!desdeReal || medicion.fecha < desdeReal) desdeReal = medicion.fecha;
                    if (!hastaReal || medicion.fecha > hastaReal) hastaReal = medicion.fecha;
                    usadas.push(medicion);
                }
            }
            const intervalo = conMedicion ? elegirIntervalo(desdeReal, hastaReal) : 'mes';
            const puntos = [];
            let medicionesSerie = 0;

            if (conMedicion) {
                const inicio = indiceIntervalo(desdeReal, intervalo);
                const fin = indiceIntervalo(hastaReal, intervalo);
                const cubos = new Map();
                for (let indice = inicio; indice <= fin; indice += 1) {
                    cubos.set(indice, { etiqueta: etiquetaIntervalo(indice, intervalo), n: 0, suma: 0 });
                }
                for (const mediciones of pacientesDatos) {
                    if (!mediciones.length) continue;
                    const porCubo = new Map();
                    for (const medicion of mediciones) {
                        const indice = indiceIntervalo(medicion.fecha, intervalo);
                        const previa = porCubo.get(indice);
                        if (!previa || medicion.fecha > previa.fecha ||
                            (medicion.fecha === previa.fecha && medicion.orden > previa.orden)) {
                            porCubo.set(indice, medicion);
                        }
                    }
                    for (const [indice, medicion] of porCubo) {
                        const cubo = cubos.get(indice);
                        if (!cubo) continue;
                        cubo.n += 1;
                        cubo.suma += medicion.valor;
                        medicionesSerie += 1;
                    }
                }
                for (const cubo of cubos.values()) {
                    puntos.push({
                        etiqueta: cubo.etiqueta,
                        n: cubo.n,
                        media: cubo.n ? cubo.suma / cubo.n : null
                    });
                }
            }

            let pareadaN = 0;
            let sumaInicial = 0;
            let sumaFinal = 0;
            for (const mediciones of pacientesDatos) {
                if (!mediciones.length) continue;
                let primeraFecha = '';
                let ultimaFecha = '';
                for (const medicion of mediciones) {
                    if (!primeraFecha || medicion.fecha < primeraFecha) primeraFecha = medicion.fecha;
                    if (!ultimaFecha || medicion.fecha > ultimaFecha) ultimaFecha = medicion.fecha;
                }
                if (!primeraFecha || primeraFecha === ultimaFecha) continue;
                let inicial = null;
                let final = null;
                for (const medicion of mediciones) {
                    if (medicion.fecha === primeraFecha && (!inicial || medicion.orden > inicial.orden)) inicial = medicion;
                    if (medicion.fecha === ultimaFecha && (!final || medicion.orden > final.orden)) final = medicion;
                }
                if (!inicial || !final) continue;
                pareadaN += 1;
                sumaInicial += inicial.valor;
                sumaFinal += final.valor;
            }

            return {
                instrumento: {
                    id: inst.id,
                    nombre: inst.nombre,
                    unidad: inst.unidad || '',
                    tipo: inst.tipo || 'numero'
                },
                periodo: { desde: desdeReal, hasta: hastaReal },
                intervalo: intervalo,
                pacientes: pacientes,
                conMedicion: conMedicion,
                mediciones: medicionesSerie,
                puntos: puntos,
                pareada: {
                    elegibles: pacientes,
                    n: pareadaN,
                    mediaInicial: pareadaN ? sumaInicial / pareadaN : null,
                    mediaFinal: pareadaN ? sumaFinal / pareadaN : null
                }
            };
        }

        return { paciente: paciente, resultado: resultado };
    }

    const api = Object.freeze({
        instrumentos: instrumentos,
        crear: crear
    });

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) root.ReumaEvolucion = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
