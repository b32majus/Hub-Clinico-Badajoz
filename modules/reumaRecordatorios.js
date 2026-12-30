/* REU-19AC · Avisos discretos de seguimiento por última medición válida.
 * Lee solo el historial ya cargado en la pestaña (sin releer Excel, sin mutar
 * visitas ni formulario, sin exportar). Aplica los plazos acordados:
 * actividad/PRO 6 meses; función/daño 12 meses. Cero es un resultado válido;
 * un registro parcial, ausente, futuro o con fecha inválida no sustituye a una
 * medición válida. Nunca mezcla pacientes ni patologías.
 * Cobertura acotada a instrumentos y resultados operativos de R17. */
(function (root) {
    'use strict';

    const PLAZOS_MESES = Object.freeze({
        actividad: 6,
        pro: 6,
        funcion: 12,
        danio: 12
    });
    const CATEGORIA_TEXTO = Object.freeze({
        actividad: 'actividad',
        pro: 'PRO',
        funcion: 'función',
        danio: 'daño'
    });
    const PATOLOGIA_TEXTO = Object.freeze({
        espa: 'EspA',
        aps: 'APs',
        ar: 'AR',
        les: 'LES',
        sjogren: 'Sjögren'
    });

    function plegar(valor) {
        return String(valor === undefined || valor === null ? '' : valor)
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function normalizarPatologia(valor) {
        const v = plegar(valor);
        if (!v) return '';
        if (v === 'espa' || v === 'espa axial' || v === 'espondiloartritis axial' || v === 'espondiloartritis axial (espa)') return 'espa';
        if (v === 'aps' || v === 'apsoriatica' || v === 'artritis psoriasica' || v === 'artritis psoriasica (aps)') return 'aps';
        if (v === 'ar' || v === 'artritis reumatoide') return 'ar';
        if (v === 'les' || v === 'lupus' || v === 'lupus eritematoso sistemico' || v === 'lupus eritematoso sistemico (les)') return 'les';
        if (v === 'sjogren' || v === 'ss' || v === 'sindrome de sjogren' || v === 'sindrome de sjogren primario') return 'sjogren';
        return '';
    }

    function esBisiesto(anio) {
        return anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0);
    }

    function fechaValida(anio, mes, dia) {
        if (!Number.isInteger(anio) || !Number.isInteger(mes) || !Number.isInteger(dia)) return false;
        if (anio < 1900 || anio > 2100 || mes < 1 || mes > 12 || dia < 1) return false;
        const dias = [31, esBisiesto(anio) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        return dia <= dias[mes - 1];
    }

    function formarFecha(anio, mes, dia) {
        return String(anio).padStart(4, '0') + '-' + String(mes).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
    }

    // Devuelve YYYY-MM-DD o ''. No usa Date.parse permisivo ni completa fechas.
    function parsearFecha(valor) {
        if (valor instanceof Date) {
            if (!Number.isFinite(valor.getTime())) return '';
            const anio = valor.getFullYear();
            const mes = valor.getMonth() + 1;
            const dia = valor.getDate();
            return fechaValida(anio, mes, dia) ? formarFecha(anio, mes, dia) : '';
        }
        if (typeof valor === 'number') {
            if (!Number.isFinite(valor) || valor < 61) return '';
            const fecha = new Date(1899, 11, 30 + Math.floor(valor));
            if (fecha.getFullYear() < 1900 || fecha.getFullYear() > 2100) return '';
            return formarFecha(fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate());
        }
        if (typeof valor !== 'string') return '';
        const texto = valor.trim();
        if (!texto) return '';
        const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/.exec(texto);
        if (iso) {
            const anio = Number(iso[1]);
            const mes = Number(iso[2]);
            const dia = Number(iso[3]);
            return fechaValida(anio, mes, dia) ? formarFecha(anio, mes, dia) : '';
        }
        const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto);
        if (dmy) {
            const dia = Number(dmy[1]);
            const mes = Number(dmy[2]);
            const anio = Number(dmy[3]);
            return fechaValida(anio, mes, dia) ? formarFecha(anio, mes, dia) : '';
        }
        return '';
    }

    function hoyIso() {
        const hoy = new Date();
        return formarFecha(hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate());
    }

    function sumarMeses(iso, meses) {
        const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
        if (!partes || !Number.isInteger(meses)) return '';
        const anio = Number(partes[1]);
        const mes = Number(partes[2]);
        const dia = Number(partes[3]);
        const total = (anio * 12 + (mes - 1)) + meses;
        const nuevoAnio = Math.floor(total / 12);
        const nuevoMes = ((total % 12) + 12) % 12 + 1;
        const ultimoDia = new Date(Date.UTC(nuevoAnio, nuevoMes, 0)).getUTCDate();
        return formarFecha(nuevoAnio, nuevoMes, Math.min(dia, ultimoDia));
    }

    function fechaCorta(iso) {
        if (!iso) return '';
        return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
    }

    function tieneDato(valor) {
        if (valor === undefined || valor === null) return false;
        if (typeof valor === 'string') {
            const texto = valor.trim();
            return texto !== '' && !/^(?:ND|NA|N\/A|---)$/i.test(texto);
        }
        return true;
    }

    function parsearNumero(valor, permitirCategoria) {
        if (typeof valor === 'number') {
            return Number.isFinite(valor) && valor >= 0 ? valor : null;
        }
        if (typeof valor !== 'string') return null;
        let texto = valor.trim();
        if (!texto) return null;
        if (permitirCategoria) {
            const conCategoria = /^(\d+(?:[.,]\d+)?)\s+-\s+\D.*$/.exec(texto);
            if (conCategoria) texto = conCategoria[1];
        }
        if (!/^\d+(?:[.,]\d+)?$/.test(texto)) return null;
        const numero = Number(texto.replace(',', '.'));
        return Number.isFinite(numero) && numero >= 0 ? numero : null;
    }

    function parsearBooleano(valor) {
        if (typeof valor === 'boolean') return valor;
        if (typeof valor !== 'string') return null;
        const texto = plegar(valor);
        if (texto === 'si' || texto === 's') return true;
        if (texto === 'no') return false;
        return null;
    }

    function instrumento(id, nombre, categoria, resultados, opciones) {
        const extra = opciones || {};
        return Object.freeze({
            id: id,
            nombre: nombre,
            categoria: categoria,
            plazoMeses: PLAZOS_MESES[categoria],
            resultados: Object.freeze(resultados.map(r => Object.freeze(r))),
            componentes: Object.freeze(extra.componentes || []),
            tipo: extra.tipo || 'numero',
            permiteCategoria: !!extra.permiteCategoria
        });
    }

    const BASDAI_ITEMS = [];
    for (let i = 1; i <= 6; i += 1) BASDAI_ITEMS.push('BASDAI_P' + i, 'basdaiP' + i);
    const BASFI_ITEMS = [];
    for (let i = 1; i <= 10; i += 1) BASFI_ITEMS.push('BASFI_P' + i, 'basfiP' + i);
    const MDHAQ_ITEMS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map(x => 'MDHAQ_' + x);
    const HAQ_ITEMS = ['HAQ_Vestirse', 'HAQ_Levantarse', 'HAQ_Comer', 'HAQ_Caminar', 'HAQ_Higiene', 'HAQ_Alcanzar', 'HAQ_Agarrar', 'HAQ_Actividades'];
    const LEI_ITEMS = [
        'LEI_Epicondilo_Lat_Izq', 'LEI_Epicondilo_Lat_Der', 'LEI_Epicondilo_Med_Izq',
        'LEI_Epicondilo_Med_Der', 'LEI_Aquiles_Izq', 'LEI_Aquiles_Der'
    ];
    const SLEDAI_ITEMS = [
        'sledaiSeizure', 'sledaiPsychosis', 'sledaiOrganicBrainSyndrome', 'sledaiVisualDisturbance',
        'sledaiCranialNerveDisorder', 'sledaiLupusHeadache', 'sledaiCVA', 'sledaiVasculitis',
        'sledaiArthritis', 'sledaiMyositis', 'sledaiUrinaryCasts', 'sledaiHematuria',
        'sledaiProteinuria', 'sledaiPyuria', 'sledaiRash', 'sledaiAlopecia', 'sledaiMucosalUlcers',
        'sledaiPleurisy', 'sledaiPericarditis', 'sledaiLowComplement', 'sledaiIncreasedDNABinding',
        'sledaiFever', 'sledaiThrombocytopenia', 'sledaiLeukopenia'
    ];
    const SLICC_ITEMS = [
        'sliccOcular', 'sliccNeuropsychiatric', 'sliccRenal', 'sliccPulmonary', 'sliccCardiovascular',
        'sliccPeripheralVascular', 'sliccGastrointestinal', 'sliccMusculoskeletal', 'sliccSkin',
        'sliccEndocrineDiabetes', 'sliccGonadal', 'sliccMalignancy'
    ];
    const ESSDAI_ITEMS = [
        'essdaiConstitutional', 'essdaiLymphadenopathy', 'essdaiGlandular', 'essdaiArticular',
        'essdaiCutaneous', 'essdaiPulmonary', 'essdaiRenal', 'essdaiMuscular',
        'essdaiPeripheralNervousSystem', 'essdaiCentralNervousSystem', 'essdaiHematological',
        'essdaiBiological'
    ];
    const DAPSA_ITEMS = [
        'DAPSA_NAD68', 'DAPSA_NAT66', 'DAPSA_EVA_Dolor_Paciente', 'DAPSA_EVA_Global_Paciente',
        'DAPSA_PCR', 'dapsaNAD68', 'dapsaNAT66', 'dapsaEvaDolorPaciente', 'dapsaEvaGlobalPaciente',
        'dapsaPCR'
    ];
    const MDA_ITEMS = ['MDA_NAT', 'MDA_NAD', 'MDA_PASI', 'MDA_Dolor', 'MDA_Global', 'MDA_HAQ', 'MDA_Entesitis', 'MDA_Criterios_Cumplidos'];
    const RAPID3_ITEMS = MDHAQ_ITEMS.concat([
        'RAPID3_Funcion', 'RAPID3_Dolor', 'RAPID3_Global',
        'rapid3Funcion', 'rapid3Dolor', 'rapid3Global'
    ]);
    const ESSPRI_ITEMS = ['ESSPRI_Sequedad', 'ESSPRI_Fatiga', 'ESSPRI_Dolor', 'esspriSequedad', 'esspriFatiga', 'esspriDolor'];

    // Cobertura: resultados operativos R17. DAS28 y ASDAS agrupan PCR/VSG en un
    // solo instrumento equivalente. No se incluyen criterios diagnósticos ni
    // pruebas no seriadas (ASAS/CASPAR/ACR, Schirmer, tinción...).
    const INSTRUMENTOS = Object.freeze({
        ar: Object.freeze([
            instrumento('das28', 'DAS28', 'actividad', [
                { claves: ['das28CrpResult', 'DAS28_CRP_Result', 'DAS28_CRP', 'das28Crp'], variante: 'PCR' },
                { claves: ['das28EsrResult', 'DAS28_ESR_Result', 'DAS28_ESR', 'das28Esr'], variante: 'VSG' }
            ]),
            instrumento('cdai', 'CDAI', 'actividad', [{ claves: ['cdaiResult', 'CDAI_Result', 'CDAI', 'cdai'] }], { permiteCategoria: true }),
            instrumento('sdai', 'SDAI', 'actividad', [{ claves: ['sdaiResult', 'SDAI_Result', 'SDAI', 'sdai'] }], { permiteCategoria: true }),
            instrumento('rapid3', 'RAPID3', 'pro', [{ claves: ['rapid3Result', 'RAPID3_Score', 'RAPID3', 'rapid3Total', 'rapid3'] }], { componentes: RAPID3_ITEMS }),
            instrumento('haq', 'HAQ-DI', 'funcion', [{ claves: ['haqResult', 'HAQ_Total', 'HAQ', 'haq', 'haqTotal'] }], { componentes: HAQ_ITEMS })
        ]),
        aps: Object.freeze([
            instrumento('dapsa', 'DAPSA', 'actividad', [{ claves: ['dapsaResult', 'DAPSA_Result', 'DAPSA', 'dapsa'] }], { componentes: DAPSA_ITEMS }),
            instrumento('mda', 'MDA', 'actividad', [{ claves: ['MDA_Cumple', 'mdaCumple'] }], { tipo: 'booleano', componentes: MDA_ITEMS }),
            instrumento('pasi', 'PASI', 'actividad', [{ claves: ['pasiResult', 'PASI_Score', 'PASI', 'pasi'] }]),
            instrumento('bsa', 'BSA', 'actividad', [{ claves: ['bsaResult', 'BSA_Percentage', 'BSA', 'bsa'] }]),
            instrumento('lei', 'LEI', 'actividad', [{ claves: ['leiResult', 'LEI_Score', 'LEI', 'lei'] }], { componentes: LEI_ITEMS }),
            instrumento('rapid3', 'RAPID3', 'pro', [{ claves: ['rapid3Result', 'RAPID3_Score', 'RAPID3', 'rapid3Total', 'rapid3'] }], { componentes: RAPID3_ITEMS }),
            instrumento('haq', 'HAQ-DI', 'funcion', [{ claves: ['haqResult', 'HAQ_Total', 'HAQ', 'haq', 'haqTotal'] }], { componentes: HAQ_ITEMS })
        ]),
        espa: Object.freeze([
            instrumento('basdai', 'BASDAI', 'actividad', [{ claves: ['basdaiResult', 'BASDAI_Result', 'BASDAI', 'basdai'] }], { componentes: BASDAI_ITEMS }),
            instrumento('asdas', 'ASDAS', 'actividad', [
                { claves: ['asdasCrpResult', 'ASDAS_CRP_Result', 'ASDAS_CRP', 'ASDAS', 'asdasCrp'], variante: 'PCR' },
                { claves: ['asdasEsrResult', 'ASDAS_ESR_Result', 'ASDAS_ESR', 'asdasEsr'], variante: 'VSG' }
            ], { componentes: ['ASDAS_Dolor_Espalda', 'ASDAS_Duracion_Rigidez', 'ASDAS_EVA_Global', 'asdasDolorEspalda', 'asdasDuracionRigidez', 'asdasEvaGlobal'] }),
            instrumento('basfi', 'BASFI', 'funcion', [{ claves: ['basfiResult', 'BASFI_Result', 'BASFI', 'basfi'] }], { componentes: BASFI_ITEMS })
        ]),
        les: Object.freeze([
            instrumento('sledai2k', 'SLEDAI-2K', 'actividad', [{ claves: ['sledai2kResult', 'SLEDAI_2K_Result', 'SLEDAI_2K', 'SLEDAI_Result', 'SLEDAI', 'sledaiResult', 'sledai2k', 'sledai'] }], { componentes: SLEDAI_ITEMS }),
            instrumento('slicc', 'SLICC/ACR SDI', 'danio', [{ claves: ['sliccSdi', 'SLICC_ACR_SDI', 'SLICC_SDI', 'SLICC', 'sliccAcrSdi', 'slicc'] }], { componentes: SLICC_ITEMS })
        ]),
        sjogren: Object.freeze([
            instrumento('essdai', 'ESSDAI', 'actividad', [{ claves: ['essdaiResult', 'ESSDAI_Result', 'ESSDAI', 'essdai'] }], { componentes: ESSDAI_ITEMS }),
            instrumento('esspri', 'ESSPRI', 'pro', [{ claves: ['esspriResult', 'ESSPRI_Result', 'ESSPRI', 'esspri'] }], { componentes: ESSPRI_ITEMS })
        ])
    });

    function normalizarId(valor) {
        return String(valor === undefined || valor === null ? '' : valor).trim();
    }

    function primerDato(fila, claves) {
        for (const clave of claves) {
            if (tieneDato(fila[clave])) return fila[clave];
        }
        return '';
    }

    function idPacienteDe(fila) {
        return normalizarId(primerDato(fila, ['ID_Paciente', 'idPaciente', 'cip', 'CIP', '_id', 'ID']));
    }

    function patologiaDeFila(fila) {
        for (const clave of ['pathology', 'Diagnostico_Primario', 'diagnosticoPrimario']) {
            const patologia = normalizarPatologia(fila[clave]);
            if (patologia) return patologia;
        }
        return '';
    }

    function fechaDeFila(fila) {
        for (const clave of ['Fecha_Visita', 'fechaVisita', '_fecha']) {
            const fecha = parsearFecha(fila[clave]);
            if (fecha) return fecha;
        }
        return '';
    }

    function leerResultado(inst, fila) {
        for (const resultado of inst.resultados) {
            for (const clave of resultado.claves) {
                const valor = inst.tipo === 'booleano'
                    ? parsearBooleano(fila[clave])
                    : parsearNumero(fila[clave], inst.permiteCategoria);
                if (valor !== null) {
                    return { valor: valor, variante: resultado.variante || '', campo: clave };
                }
            }
        }
        return null;
    }

    function tieneResultadoNoValido(inst, fila) {
        for (const resultado of inst.resultados) {
            for (const clave of resultado.claves) {
                if (tieneDato(fila[clave])) return true;
            }
        }
        return false;
    }

    function tieneComponente(inst, fila) {
        for (const clave of inst.componentes) {
            if (tieneDato(fila[clave])) return true;
        }
        return false;
    }

    function mensajeInstrumento(item) {
        const etiqueta = item.nombre + ' (' + item.categoriaTexto + ', cada ' + item.plazoMeses + ' meses)';
        const parcial = item.parcial
            ? ' Constan datos parciales que no cuentan como medición válida.' : '';
        if (item.estado === 'al_dia') {
            return etiqueta + ': última medición válida el ' + fechaCorta(item.fechaUltima) + '; al día.';
        }
        if (item.estado === 'vencido') {
            return item.nombre + ' · Vencido el ' + fechaCorta(sumarMeses(item.fechaUltima, item.plazoMeses)) + ' · Última medición ' + fechaCorta(item.fechaUltima) + '.';
        }
        if (item.estado === 'sin_medicion') {
            return etiqueta + ': sin medición válida registrada en el historial; el historial ya cubre el plazo.' + parcial;
        }
        return etiqueta + ': historial insuficiente para valorar el plazo.' + parcial;
    }

    function evaluar(opciones) {
        const entrada = opciones && typeof opciones === 'object' ? opciones : {};
        const paciente = normalizarId(entrada.paciente);
        const patologia = normalizarPatologia(entrada.patologia);
        const fechaReferencia = parsearFecha(entrada.fechaReferencia);
        const base = {
            ok: false,
            paciente: paciente,
            patologia: patologia,
            fechaReferencia: fechaReferencia,
            historialDesde: null,
            instrumentos: [],
            avisos: [],
            insuficientes: [],
            cobertura: [],
            textoCobertura: ''
        };
        if (!paciente) return Object.assign(base, { motivo: 'paciente' });
        if (!patologia || !INSTRUMENTOS[patologia]) return Object.assign(base, { motivo: 'patologia' });
        if (!fechaReferencia) return Object.assign(base, { motivo: 'fecha_referencia' });

        const visitas = Array.isArray(entrada.visitas) ? entrada.visitas : [];
        const validas = [];
        for (const fila of visitas) {
            if (!fila || typeof fila !== 'object') continue;
            if (idPacienteDe(fila) !== paciente) continue;
            if (patologiaDeFila(fila) !== patologia) continue;
            const fecha = fechaDeFila(fila);
            if (!fecha || fecha > fechaReferencia) continue;
            validas.push({ fila: fila, fecha: fecha });
        }
        let historialDesde = null;
        for (const visita of validas) {
            if (!historialDesde || visita.fecha < historialDesde) historialDesde = visita.fecha;
        }

        const definiciones = INSTRUMENTOS[patologia];
        const instrumentos = definiciones.map(inst => {
            let mejor = null;
            let parcial = false;
            for (const visita of validas) {
                const resultado = leerResultado(inst, visita.fila);
                if (resultado) {
                    if (!mejor || visita.fecha > mejor.fecha) {
                        mejor = Object.assign({}, resultado, { fecha: visita.fecha });
                    }
                } else if (tieneResultadoNoValido(inst, visita.fila) || tieneComponente(inst, visita.fila)) {
                    parcial = true;
                }
            }
            const historialCubrePlazo = historialDesde !== null &&
                fechaReferencia >= sumarMeses(historialDesde, inst.plazoMeses);
            let estado;
            let fechaUltima = null;
            let valor = null;
            let variante = '';
            if (mejor) {
                fechaUltima = mejor.fecha;
                valor = mejor.valor;
                variante = mejor.variante || '';
                estado = fechaReferencia >= sumarMeses(mejor.fecha, inst.plazoMeses) ? 'vencido' : 'al_dia';
            } else if (historialCubrePlazo) {
                estado = 'sin_medicion';
            } else {
                estado = 'historial_insuficiente';
            }
            const item = {
                id: inst.id,
                nombre: inst.nombre,
                categoria: inst.categoria,
                categoriaTexto: CATEGORIA_TEXTO[inst.categoria],
                plazoMeses: inst.plazoMeses,
                estado: estado,
                fechaUltima: fechaUltima,
                valor: valor,
                variante: variante,
                parcial: !mejor && parcial,
                historialDesde: historialDesde,
                historialCubrePlazo: historialCubrePlazo
            };
            item.mensaje = mensajeInstrumento(item);
            return item;
        });

        const avisos = instrumentos.filter(item => item.estado === 'vencido' || item.estado === 'sin_medicion');
        const insuficientes = instrumentos.filter(item => item.estado === 'historial_insuficiente');
        const cobertura = definiciones.map(inst => ({
            id: inst.id,
            nombre: inst.nombre,
            categoria: inst.categoria,
            plazoMeses: inst.plazoMeses
        }));
        const textoCobertura = 'Cobertura R17 (' + PATOLOGIA_TEXTO[patologia] + '): ' +
            cobertura.map(item => item.nombre).join(', ') + '.';

        return {
            ok: true,
            paciente: paciente,
            patologia: patologia,
            patologiaTexto: PATOLOGIA_TEXTO[patologia],
            fechaReferencia: fechaReferencia,
            historialDesde: historialDesde,
            instrumentos: instrumentos,
            avisos: avisos,
            insuficientes: insuficientes,
            cobertura: cobertura,
            textoCobertura: textoCobertura
        };
    }

    function cobertura(patologia) {
        const dx = normalizarPatologia(patologia);
        return (INSTRUMENTOS[dx] || []).map(inst => ({
            id: inst.id,
            nombre: inst.nombre,
            categoria: inst.categoria,
            plazoMeses: inst.plazoMeses
        }));
    }

    function crearAviso(documento, item) {
        const caja = documento.createElement('div');
        caja.className = 'reu-recordatorio-aviso';
        caja.dataset.instrumento = item.id;
        caja.dataset.estado = item.estado;
        const icono = documento.createElement('i');
        icono.className = 'fas fa-info-circle';
        icono.setAttribute('aria-hidden', 'true');
        const texto = documento.createElement('span');
        texto.textContent = item.mensaje;
        caja.append(icono, texto);
        return caja;
    }

    function pintar(contenedor, resultado) {
        if (!contenedor) return;
        contenedor.textContent = '';
        if (!resultado || resultado.ok !== true || !Array.isArray(resultado.instrumentos) || !resultado.instrumentos.length) {
            contenedor.classList.add('hidden');
            return;
        }
        const documento = contenedor.ownerDocument || (typeof document !== 'undefined' ? document : null);
        if (!documento) return;
        if (!resultado.avisos?.length && !resultado.insuficientes?.length) {
            contenedor.classList.add('hidden');
            return;
        }
        contenedor.classList.remove('hidden');
        contenedor.classList.add('reu-recordatorios');
        const titulo = documento.createElement('strong');
        titulo.textContent = 'Índices y PRO · recordatorios';
        contenedor.append(titulo);
        for (const item of resultado.avisos || []) {
            contenedor.appendChild(crearAviso(documento, item));
        }
        if (Array.isArray(resultado.insuficientes) && resultado.insuficientes.length) {
            const nota = documento.createElement('p');
            nota.className = 'nx-campo__ayuda';
            nota.textContent = 'Historial insuficiente para valorar: ' +
                resultado.insuficientes.map(item => item.nombre + ' (' + item.plazoMeses + ' meses)').join(', ') + '.';
            contenedor.appendChild(nota);
        }

    }

    const api = Object.freeze({
        PLAZOS_MESES: PLAZOS_MESES,
        INSTRUMENTOS: INSTRUMENTOS,
        fechaISO: parsearFecha,
        hoy: hoyIso,
        sumarMeses: sumarMeses,
        normalizarPatologia: normalizarPatologia,
        cobertura: cobertura,
        evaluar: evaluar,
        pintar: pintar
    });

    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root) {
        root.ReumaRecordatorios = api;
        if (root.HubTools) root.HubTools.recordatorios = api;
    }
})(typeof globalThis !== 'undefined' ? globalThis : this);
