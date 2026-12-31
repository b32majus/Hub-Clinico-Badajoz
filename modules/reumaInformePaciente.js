/* REU-24A · Informe asistencial para paciente a partir del acto actual.
 * Una sola implementación para Primera visita y Seguimiento.
 * Solo lee los recolectores existentes; no guarda, no pide red y no usa innerHTML con datos. */
(function (root) {
    'use strict';

    const DIAGNOSTICOS = Object.freeze({
        ar: 'Artritis reumatoide (AR)',
        aps: 'Artritis psoriásica (APs)',
        espa: 'Espondiloartritis axial (EspA)',
        les: 'Lupus eritematoso sistémico (LES)',
        sjogren: 'Síndrome de Sjögren'
    });

    const NOMBRES_LAB = Object.freeze({
        PCR: 'Proteína C reactiva (PCR)',
        VSG: 'Velocidad de sedimentación globular (VSG)',
        Colesterol_Total: 'Colesterol total',
        Trigliceridos: 'Triglicéridos',
        Filtrado: 'Filtrado estimado',
        Proteinas_24h: 'Proteínas en 24 h',
        Cociente_PC: 'Cociente proteína/creatinina',
        Proteinuria: 'Proteinuria'
    });

    const ESTADOS_LAB = ['Pendiente', 'No realizado', 'No consta'];

    let estado = null;
    let scrollPrevio = 0;

    function porId(id) {
        return document.getElementById(id);
    }

    function texto(valor) {
        return valor === null || valor === undefined ? '' : String(valor).trim();
    }

    function tiene(valor) {
        return texto(valor) !== '';
    }

    function valorIndice(valor) {
        const v = texto(valor);
        if (!v) return '';
        if (/^(incompleto|pendiente|sin datos|no evaluable|nd|na|—|–|-)$/i.test(v)) return '';
        return v;
    }

    function crear(etiqueta, clase, contenido) {
        const nodo = document.createElement(etiqueta);
        if (clase) nodo.className = clase;
        if (contenido !== undefined && contenido !== null) nodo.textContent = String(contenido);
        return nodo;
    }

    function fechaISO(valor) {
        const lab = root.HubTools && root.HubTools.reumaProfile && root.HubTools.reumaProfile.lab;
        return lab && typeof lab.fecha === 'function' ? lab.fecha(valor) : '';
    }

    function fechaCorta(valor) {
        const iso = fechaISO(valor);
        if (iso) return iso.split('-').reverse().join('/');
        return texto(valor);
    }

    function esPrimeraVisita() {
        const visita = porId('reuMedicacion') && porId('reuMedicacion').dataset.visita;
        if (visita === 'primera') return true;
        if (visita === 'seguimiento') return false;
        return /primera_visita\.html$/i.test(String(root.location && root.location.pathname || ''));
    }

    function tipoConsulta() {
        const bodyType = texto(document.body && document.body.dataset && document.body.dataset.formType).toLowerCase();
        if (/primera/.test(bodyType)) return 'Primera visita';
        if (/seguimiento/.test(bodyType)) return 'Seguimiento';
        return esPrimeraVisita() ? 'Primera visita' : 'Seguimiento';
    }

    function recopilar() {
        const form = root.HubTools && root.HubTools.form;
        const funcion = esPrimeraVisita()
            ? form && form.recopilarDatosFormulario
            : form && form.recopilarDatosFormularioSeguimiento;
        if (typeof funcion !== 'function') {
            throw new Error('No está disponible la recogida de datos de la visita.');
        }
        return funcion();
    }

    function contarVigentesSinDecision() {
        const ui = root.HubTools && root.HubTools.medicacionUI;
        return ui && typeof ui.vigentesSinDecision === 'function' ? ui.vigentesSinDecision() : null;
    }

    function huella(datos) {
        return JSON.stringify(datos) + '|' + contarVigentesSinDecision();
    }

    function validarContexto(datos) {
        const faltas = [];
        if (!tiene(datos && datos.idPaciente)) faltas.push('CIP del paciente');
        if (!DIAGNOSTICOS[texto(datos && datos.diagnosticoPrimario).toLowerCase()]) faltas.push('diagnóstico principal');
        if (!fechaISO(datos && datos.fechaVisita)) faltas.push('fecha de la visita');
        const profesional = texto(datos && datos.profesional);
        if (!profesional || /^No especificado$/i.test(profesional)) faltas.push('profesional de la sesión');
        if (root.NexusIdentidadReuma && typeof root.NexusIdentidadReuma.pendiente === 'function'
            && root.NexusIdentidadReuma.pendiente()) faltas.push('confirmación de identidad pendiente');
        return faltas;
    }

    function pautaTexto(rx) {
        const pauta = texto(rx && rx.pauta);
        if (!pauta) return '';
        if (pauta === 'OTRO') return texto(rx && rx.pautaOtro);
        const catalogo = root.FarmaciaPautasCatalog && typeof root.FarmaciaPautasCatalog.getPautaOptions === 'function'
            ? root.FarmaciaPautasCatalog.getPautaOptions()
            : [];
        const encontrada = catalogo.find((opcion) => opcion && opcion.value === pauta);
        return texto(encontrada ? encontrada.label : pauta);
    }

    function induccionTexto(rx) {
        const v = texto(rx && rx.induccion);
        if (v === 'SI') return 'Sí';
        if (v === 'NO') return 'No';
        return v;
    }

    function periodoReceta(rx) {
        const ui = root.HubTools && root.HubTools.medicacionUI;
        if (!ui || typeof ui.periodo !== 'function') return '';
        try {
            return texto(ui.periodo(rx));
        } catch (e) {
            return '';
        }
    }

    function filasReceta(rx) {
        const filas = [];
        const agregar = (etiqueta, valor) => {
            if (tiene(valor)) filas.push([etiqueta, texto(valor)]);
        };
        agregar('Dosis', rx && rx.dosis);
        agregar('Vía', rx && rx.via);
        agregar('Pauta', pautaTexto(rx));
        agregar('Inducción', induccionTexto(rx));
        agregar('Duración y fechas', periodoReceta(rx));
        agregar('Adherencia', rx && rx.adherencia);
        return filas;
    }

    function resumenReceta(rx) {
        const partes = [];
        if (tiene(rx && rx.farmaco)) partes.push(texto(rx.farmaco));
        if (tiene(rx && rx.dosis)) partes.push(texto(rx.dosis));
        if (tiene(rx && rx.via)) partes.push(texto(rx.via));
        const pauta = pautaTexto(rx);
        if (pauta) partes.push(pauta);
        const induccion = induccionTexto(rx);
        if (induccion === 'Sí') partes.push('Con inducción');
        else if (induccion === 'No') partes.push('Sin inducción');
        const periodo = periodoReceta(rx);
        if (periodo) partes.push(periodo);
        return partes.join(' · ');
    }

    function pautaCompleta(rx) {
        if (!tiene(rx && rx.dosis)) return false;
        if (texto(rx && rx.familia) === 'LocalesSjogren') return true;
        return !!pautaTexto(rx);
    }

    function filasEvolucion(datos, dx) {
        const filas = [];
        const eva = (etiqueta, id) => {
            const valor = texto(datos[id]);
            if (valor !== '') filas.push([etiqueta, valor + '/10']);
        };
        if (dx === 'les') {
            eva('Dolor referido por el paciente (EVA 0-10)', 'evaDolorLes');
            eva('Fatiga referida por el paciente (EVA 0-10)', 'evaFatigaLes');
            eva('Valoración global del paciente (EVA 0-10)', 'evaGlobalLes');
        } else if (dx === 'sjogren') {
            eva('Dolor referido por el paciente (EVA 0-10)', 'evaDolorSjogren');
            eva('Fatiga referida por el paciente (EVA 0-10)', 'evaFatigaSjogren');
            eva('Valoración global del paciente (EVA 0-10)', 'evaGlobalSjogren');
            eva('Sequedad oral referida por el paciente (EVA 0-10)', 'evaSequedadOral');
            eva('Sequedad ocular referida por el paciente (EVA 0-10)', 'evaSequedadOcular');
        } else {
            eva('Dolor referido por el paciente (EVA 0-10)', 'evaDolor');
            eva('Valoración global del paciente (EVA 0-10)', 'evaGlobal');
            eva('Fatiga referida por el paciente (EVA 0-10)', 'evaFatiga');
        }

        const rigidezComun = () => {
            const minutos = texto(datos.rigidezMatutinaMin);
            if (minutos !== '') return minutos + ' minutos';
            const refiere = texto(datos.rigidezMatutina).toLowerCase();
            if (refiere === 'si') {
                const duracion = texto(datos.duracionRigidez);
                return duracion ? duracion + ' minutos' : 'Sí · duración no registrada';
            }
            if (refiere === 'no') return 'No referida';
            return '';
        };

        if (dx === 'ar') {
            const dura = texto(datos.rigidezMatutinaAR) || texto(datos.rigidezMatutinaMin)
                || (texto(datos.rigidezMatutina).toLowerCase() === 'si' ? texto(datos.duracionRigidez) : '');
            if (dura) filas.push(['Rigidez matutina', dura + ' minutos']);
            else {
                const comun = rigidezComun();
                if (comun) filas.push(['Rigidez matutina', comun]);
            }
        } else {
            const comun = rigidezComun();
            if (comun) filas.push(['Rigidez matutina', comun]);
        }
        return filas;
    }

    function recuentoLista(lista, negativo) {
        if (negativo) return '0';
        return Array.isArray(lista) && lista.length ? String(lista.length) : '';
    }

    function filasExploracion(datos, dx) {
        const filas = [];
        const recuentos = [];
        const indices = [];

        const agregarRecuento = (etiqueta, valor) => {
            recuentos.push([etiqueta, tiene(valor) ? texto(valor) : 'No registrado en este acto']);
        };

        if (dx === 'ar') {
            agregarRecuento('Articulaciones dolorosas (recuento de 28)', datos.das28NAD);
            agregarRecuento('Articulaciones inflamadas (recuento de 28)', datos.das28NAT);
        } else if (dx === 'aps') {
            agregarRecuento('Articulaciones dolorosas (recuento de 68)', datos.dapsaNAD68);
            agregarRecuento('Articulaciones inflamadas (recuento de 66)', datos.dapsaNAT66);
        } else if (dx === 'espa') {
            agregarRecuento('Articulaciones dolorosas (recuento de 28)', recuentoLista(datos.nad, datos.nadNegativo));
            agregarRecuento('Articulaciones inflamadas (recuento de 28)', recuentoLista(datos.nat, datos.natNegativo));
        }

        const indice = (etiqueta, valor, sufijo) => {
            const principal = valorIndice(valor);
            if (!principal) return;
            const extra = valorIndice(sufijo) ? ' · ' + valorIndice(sufijo) : '';
            indices.push([etiqueta, principal + extra]);
        };

        if (dx === 'ar') {
            if (tiene(datos.evaMedico)) indice('Valoración global del profesional (EVA 0-10)', texto(datos.evaMedico) + '/10');
            indice('DAS28-PCR (proteína C reactiva)', datos.das28CrpResult);
            indice('DAS28-VSG (velocidad de sedimentación globular)', datos.das28EsrResult);
            indice('CDAI (índice de actividad clínica)', datos.cdaiResult);
            indice('SDAI (índice simplificado de actividad de la enfermedad)', datos.sdaiResult);
            indice('RAPID3 (valoración rápida de la actividad referida por el paciente)',
                datos.rapid3Total, datos.rapid3Categoria);
        } else if (dx === 'aps') {
            indice('DAPSA (índice de actividad de artritis psoriásica)', datos.dapsaResult, datos.dapsaCategoria);
            const veredicto = texto(datos.mdaVeredicto);
            if (veredicto === 'alcanzado') {
                indices.push(['MDA (actividad mínima de la enfermedad)', 'MDA alcanzado']);
            } else if (veredicto === 'no_alcanzado') {
                indices.push(['MDA (actividad mínima de la enfermedad)', 'MDA no alcanzado']);
            }
            indice('PASI (índice de gravedad de la psoriasis)', datos.pasiScore);
            if (tiene(datos.bsaPercentage)) {
                const bsa = texto(datos.bsaPercentage);
                indices.push(['BSA (superficie corporal afectada)', bsa.includes('%') ? bsa : bsa + ' %']);
            }
            indice('LEI (índice de entesitis de Leeds)', datos.leiScore);
        } else if (dx === 'espa') {
            indice('BASDAI (índice de actividad de la espondiloartritis axial)', datos.basdaiResult);
            indice('BASFI (índice funcional de la espondiloartritis axial)', datos.basfiResult);
            indice('ASDAS-PCR (actividad de la espondiloartritis axial con PCR)', datos.asdasCrpResult);
            indice('ASDAS-VSG (actividad de la espondiloartritis axial con VSG)', datos.asdasEsrResult);
        } else if (dx === 'les') {
            if (valorIndice(datos.sledai2kResult)) {
                indices.push(['SLEDAI-2K (índice de actividad del lupus)', valorIndice(datos.sledai2kResult)]);
            } else if (valorIndice(datos.sledaiResult)) {
                indices.push(['SLEDAI (índice de actividad del lupus)', valorIndice(datos.sledaiResult)]);
            }
            indice('SDI (índice de daño acumulado del lupus)', datos.sliccAcrSdi);
        } else if (dx === 'sjogren') {
            indice('ESSPRI (índice de síntomas del paciente con síndrome de Sjögren)', datos.esspriResult);
            indice('ESSDAI (índice de actividad de la enfermedad en el síndrome de Sjögren)', datos.essdaiResult);
        }

        return {
            recuentos,
            indices,
            filas: recuentos.concat(indices),
            hayRecuentos: recuentos.some(([, v]) => v !== 'No registrado en este acto'),
            hayIndices: indices.length > 0
        };
    }

    function filasPruebasOculares(detalle) {
        const filas = [];
        if (!detalle || typeof detalle !== 'object') return filas;
        for (const [prueba, etiqueta] of [['Schirmer', 'Schirmer'], ['Tincion', 'Tinción ocular']]) {
            for (const [lado, ojo] of [['OD', 'ojo derecho'], ['OI', 'ojo izquierdo']]) {
                const prefijo = 'T3_SJ_' + prueba + '_' + lado + '_';
                const estadoPrueba = texto(detalle[prefijo + 'Estado']);
                const fecha = texto(detalle[prefijo + 'Fecha']);
                const metodo = texto(detalle[prefijo + 'Metodo']);
                const resultado = texto(detalle[prefijo + 'Resultado']);
                const unidad = texto(detalle[prefijo + 'Unidad']);
                if (!estadoPrueba && !fecha && !metodo && !resultado && !unidad) continue;
                const partes = [];
                if (estadoPrueba) partes.push(estadoPrueba);
                if (resultado) partes.push(resultado + (unidad ? ' ' + unidad : ''));
                else if (unidad) partes.push(unidad);
                if (metodo) partes.push(metodo);
                if (fecha) partes.push('Fecha ' + fechaCorta(fecha));
                filas.push([etiqueta + ' · ' + ojo, partes.join(' · ')]);
            }
        }
        return filas;
    }

    function construirPruebas(datos, dx, avisos) {
        const grupos = [];
        const extra = [];
        const analitica = datos.analiticaManual;
        const analiticaApi = root.HubTools && root.HubTools.analiticaReuma;

        if (analitica && analiticaApi && typeof analiticaApi.agrupar === 'function') {
            for (const grupo of ['Sangre', 'Orina']) {
                let resultado;
                try {
                    resultado = analiticaApi.agrupar([datos], grupo);
                } catch (e) {
                    resultado = { muestras: [], historicos: [] };
                }
                const muestras = [...(resultado.muestras || []), ...(resultado.historicos || [])];
                for (const muestra of muestras) {
                    const resultados = [];
                    const pendientes = [];
                    for (const item of muestra.items || []) {
                        const nombre = NOMBRES_LAB[item.nombre] || item.nombre || item.clave || 'Determinación';
                        const valor = texto(item.literal);
                        if (!valor) continue;
                        if (ESTADOS_LAB.includes(valor)) pendientes.push([nombre, valor]);
                        else resultados.push([nombre, valor]);
                    }
                    if (!resultados.length && !pendientes.length) continue;
                    grupos.push({
                        titulo: grupo === 'Sangre' ? 'Muestra de sangre' : 'Muestra de orina',
                        fecha: muestra.fecha || '',
                        hora: muestra.hora || '',
                        resultados,
                        pendientes
                    });
                }
            }
        }

        const inmunologia = [];
        const agregarInmuno = (etiqueta, valor) => {
            if (tiene(valor)) inmunologia.push([etiqueta, texto(valor)]);
        };
        if (dx === 'les') {
            agregarInmuno('Anti-DNA', datos.antiDnaLes);
            agregarInmuno('Anti-Sm', datos.antiSmLes);
            agregarInmuno('Anti-Ro', datos.antiRoLes);
            agregarInmuno('Anti-La', datos.antiLaLes);
            agregarInmuno('Complemento C3', datos.complementoC3);
            agregarInmuno('Complemento C4', datos.complementoC4);
        } else if (dx === 'sjogren') {
            agregarInmuno('Anti-Ro (Sjögren)', datos.antiRoSjogren);
            agregarInmuno('Anti-La (Sjögren)', datos.antiLaSjogren);
            agregarInmuno('Complemento C3 (Sjögren)', datos.complementoC3Sjogren);
            agregarInmuno('Complemento C4 (Sjögren)', datos.complementoC4Sjogren);
            agregarInmuno('Crioglobulinas', datos.crioglobulinasSjogren);
            agregarInmuno('Proteinograma', datos.proteinogramaSjogren);
        }
        if (inmunologia.length) extra.push({ titulo: 'Inmunología', filas: inmunologia });

        if (dx === 'sjogren') {
            const oculares = filasPruebasOculares(datos.detalleReuma);
            if (oculares.length) extra.push({ titulo: 'Pruebas oculares', filas: oculares });
        }

        const imagen = [];
        if (tiene(datos.hallazgosRadiografia)) imagen.push(['Radiografía', texto(datos.hallazgosRadiografia)]);
        if (tiene(datos.hallazgosRMN)) imagen.push(['Resonancia magnética', texto(datos.hallazgosRMN)]);
        if (imagen.length) extra.push({ titulo: 'Pruebas de imagen', filas: imagen });

        if (grupos.some((g) => !g.fecha && g.resultados.length > 0)) {
            avisos.push('Hay resultados de laboratorio sin fecha de muestra registrada.');
        }

        const hayResultados = grupos.some((g) => g.resultados.length > 0)
            || extra.some((g) => g.filas.length > 0);
        const hayPendientes = grupos.some((g) => g.pendientes.length > 0);
        return { grupos, extra, hayResultados, hayPendientes };
    }

    function construirTratamiento(datos, avisos) {
        const activas = [];
        const entradas = [];
        const otras = [];
        const medicacion = datos.medicacion;
        const r17Activa = !!(root.R17Historia && typeof root.R17Historia.activa === 'function' && root.R17Historia.activa());
        let decisionesRegistradas = false;
        let excluidas = 0;

        const base = (introduccion) => ({
            introduccion,
            activas,
            entradas,
            otras,
            decisionesRegistradas,
            excluidas,
            hayLecturaValida: r17Activa && !!medicacion && !medicacion.error
        });

        if (!r17Activa) {
            avisos.push('La medicación de este acto no procede del registro R17; no se incluyen instrucciones de tratamiento en el informe.');
            return base('No se incluyen instrucciones de tratamiento en este informe.');
        }
        const sinDecision = contarVigentesSinDecision();
        if (!medicacion || medicacion.error || sinDecision === null) {
            avisos.push('No se ha podido leer la medicación registrada en esta visita; no se incluyen instrucciones de tratamiento en el informe.');
            return base('No se incluyen instrucciones de tratamiento en este informe.');
        }

        const lineas = Array.isArray(medicacion.lineas) ? medicacion.lineas : [];
        for (const linea of lineas) {
            if (!linea) continue;
            const decision = texto(linea.decision);
            if (!decision) continue;

            if (decision === 'Prescribir' || decision === 'Mantener' || decision === 'Ajustar') {
                decisionesRegistradas = true;
                const rx = linea.actual || (decision === 'Mantener' ? linea : null);
                const farmaco = texto((rx && rx.farmaco) || linea.farmaco || (linea.anterior && linea.anterior.farmaco));
                if (!rx || !farmaco) {
                    excluidas += 1;
                    avisos.push('Hay una decisión de tratamiento sin medicamento o pauta completos; no se incluye en el informe.');
                    continue;
                }
                if (!pautaCompleta(rx)) {
                    excluidas += 1;
                    avisos.push('No se incluye «' + farmaco + '» como instrucción vigente porque la pauta registrada está incompleta.');
                    continue;
                }
                if (decision === 'Ajustar') {
                    let anterior = linea.anterior ? resumenReceta(linea.anterior) : '';
                    if (anterior && !pautaCompleta(linea.anterior)) anterior += ' (registro incompleto)';
                    const actual = resumenReceta(rx);
                    activas.push({
                        titulo: farmaco + ' · Ajustar',
                        filas: [
                            ['Pauta anterior', anterior || 'No registrada'],
                            ['Pauta actual', actual || 'No registrada en el acto']
                        ]
                    });
                } else {
                    activas.push({
                        titulo: farmaco + ' · ' + decision,
                        filas: filasReceta(rx)
                    });
                }
            } else if (decision === 'Discontinuar' || decision === 'CancelarInicio') {
                decisionesRegistradas = true;
                const referencia = linea.anterior || linea.actual || linea;
                const farmaco = texto((referencia && referencia.farmaco) || linea.farmaco);
                if (!farmaco) {
                    excluidas += 1;
                    avisos.push('Hay una decisión de tratamiento sin medicamento identificado; no se incluye en el informe.');
                    continue;
                }
                const filas = [];
                const periodo = periodoReceta(linea);
                if (periodo) filas.push(['Fechas', periodo]);
                otras.push({
                    titulo: farmaco + ' · ' + (decision === 'CancelarInicio' ? 'Cancelar inicio' : decision),
                    nota: decision === 'Discontinuar'
                        ? 'Se retira este tratamiento en la visita actual; no figura entre los tratamientos activos.'
                        : 'Se cancela el inicio programado; no figura entre los tratamientos activos.',
                    filas
                });
            } else if (decision === 'Entrada') {
                const rx = linea.actual || linea;
                const farmaco = texto(rx && rx.farmaco);
                if (!farmaco) continue;
                const filas = filasReceta(rx);
                if (!filas.some(([k]) => k === 'Dosis')) filas.push(['Dosis', 'No registrada']);
                if (!filas.some(([k]) => k === 'Pauta') && texto(rx.familia) !== 'LocalesSjogren') {
                    filas.push(['Pauta', 'No registrada']);
                }
                entradas.push({ titulo: farmaco + ' · Entrada', filas });
            }
        }

        if (sinDecision > 0) {
            avisos.push('Hay tratamientos vigentes sin decisión en esta visita; no se incluyen como instrucciones en el informe.');
        }
        if (!decisionesRegistradas) {
            avisos.push('No consta una decisión terapéutica expresa en esta visita; no se incluyen instrucciones de tratamiento en el informe.');
        }

        let introduccion;
        if (!decisionesRegistradas && entradas.length) {
            introduccion = 'No consta una decisión terapéutica expresa en esta visita. Se incluye únicamente el tratamiento que el paciente ya traía, que no constituye una prescripción de este acto.';
        } else if (!decisionesRegistradas) {
            introduccion = 'No consta una decisión terapéutica expresa en esta visita. El informe no incorpora instrucciones de tratamiento ni establece una pauta.';
        } else if (!activas.length && !otras.length) {
            introduccion = 'Las decisiones de tratamiento registradas no pueden emitirse como instrucción porque la pauta no está completa; no se incluye pauta en este informe.';
        } else {
            introduccion = 'En este acto consta la decisión terapéutica registrada que se detalla a continuación.';
        }

        const resultado = base(introduccion);
        resultado.decisionesRegistradas = decisionesRegistradas;
        resultado.excluidas = excluidas;
        return resultado;
    }

    function construirModelo(datos) {
        const dx = texto(datos.diagnosticoPrimario).toLowerCase();
        const avisos = [];
        const diagnostico = DIAGNOSTICOS[dx] || '';
        const secundario = texto(datos.diagnosticoSecundario);
        const evolucion = { filas: filasEvolucion(datos, dx) };
        const exploracion = filasExploracion(datos, dx);
        const pruebas = construirPruebas(datos, dx, avisos);
        const tratamiento = construirTratamiento(datos, avisos);
        const revision = fechaCorta(datos.fechaProximaRevision);

        const fuentes = [];
        fuentes.push({
            nombre: 'Diagnóstico',
            detalle: secundario ? 'Diagnóstico principal y secundario registrados.' : 'Diagnóstico principal registrado.',
            estado: 'Registrado',
            tono: 'ok'
        });
        fuentes.push({
            nombre: 'Motivo de consulta',
            detalle: 'Sin campo estructurado en este acto.',
            estado: 'Sin registrar',
            tono: ''
        });
        fuentes.push({
            nombre: 'Evolución y síntomas',
            detalle: evolucion.filas.length ? 'Síntomas y escalas del acto.' : 'No consta registro en este acto.',
            estado: evolucion.filas.length ? 'Registrado' : 'Sin registrar',
            tono: evolucion.filas.length ? 'ok' : ''
        });
        if (exploracion.hayRecuentos && exploracion.hayIndices) {
            fuentes.push({ nombre: 'Exploración e índices', detalle: 'Recuentos e índices registrados.', estado: 'Registrado', tono: 'ok' });
        } else if (exploracion.hayRecuentos || exploracion.hayIndices) {
            fuentes.push({ nombre: 'Exploración e índices', detalle: 'Registro parcial de recuentos o índices.', estado: 'Parcial', tono: 'aviso' });
        } else {
            fuentes.push({ nombre: 'Exploración e índices', detalle: 'No consta exploración ni índices calculados.', estado: 'Sin registrar', tono: '' });
        }
        if (pruebas.hayResultados) {
            fuentes.push({ nombre: 'Pruebas complementarias', detalle: 'Resultados y pruebas registrados.', estado: 'Registrado', tono: 'ok' });
        } else if (pruebas.hayPendientes) {
            fuentes.push({ nombre: 'Pruebas complementarias', detalle: 'Solo determinaciones pendientes.', estado: 'Pendiente', tono: 'aviso' });
        } else {
            fuentes.push({ nombre: 'Pruebas complementarias', detalle: 'Sin resultados registrados en este acto.', estado: 'Sin registrar', tono: '' });
        }
        if (!tratamiento.hayLecturaValida) {
            fuentes.push({ nombre: 'Tratamiento', detalle: 'No se ha podido leer la medicación R17.', estado: 'Revisar', tono: 'aviso' });
        } else if (tratamiento.activas.length || tratamiento.otras.length) {
            fuentes.push({ nombre: 'Tratamiento', detalle: 'Decisión registrada con pauta completa.', estado: 'Registrado', tono: 'ok' });
        } else if (tratamiento.decisionesRegistradas) {
            fuentes.push({ nombre: 'Tratamiento', detalle: 'Decisión sin pauta completa; excluida del informe.', estado: 'Parcial', tono: 'aviso' });
        } else if (tratamiento.entradas.length) {
            fuentes.push({ nombre: 'Tratamiento', detalle: 'Solo tratamiento de entrada; sin decisión en esta visita.', estado: 'Parcial', tono: 'aviso' });
        } else {
            fuentes.push({ nombre: 'Tratamiento', detalle: 'No consta decisión terapéutica expresa.', estado: 'Sin registrar', tono: 'aviso' });
        }
        if (revision) {
            fuentes.push({ nombre: 'Plan de seguimiento', detalle: 'Fecha de próxima revisión registrada.', estado: 'Registrado', tono: 'ok' });
        } else {
            fuentes.push({ nombre: 'Plan de seguimiento', detalle: 'Fecha de próxima revisión no registrada.', estado: 'Parcial', tono: 'aviso' });
        }

        const paciente = texto(datos.nombrePaciente);
        const fecha = fechaCorta(datos.fechaVisita);
        const profesional = texto(datos.profesional);
        const pacienteContexto = [paciente, fecha].filter(Boolean).join(' · ');

        return {
            cabecera: {
                paciente,
                fecha,
                tipo: tipoConsulta(),
                profesional,
                contextoImpreso: pacienteContexto
            },
            diagnostico: {
                principal: diagnostico,
                secundario
            },
            evolucion,
            exploracion,
            pruebas,
            tratamiento,
            plan: { revision },
            fuentes,
            avisos
        };
    }

    function listaResultados(filas) {
        const dl = crear('dl', 'reu-informe-resultados');
        for (const [etiqueta, valor] of filas) {
            const fila = crear('div');
            fila.append(crear('dt', '', etiqueta), crear('dd', '', valor));
            dl.append(fila);
        }
        return dl;
    }

    function filaMedicacion(item) {
        const bloque = crear('article', 'reu-informe-medicacion');
        bloque.append(crear('strong', '', item.titulo));
        if (item.filas && item.filas.length) {
            const dl = crear('dl', 'reu-informe-medicacion-datos');
            for (const [etiqueta, valor] of item.filas) {
                const fila = crear('div');
                fila.append(crear('dt', '', etiqueta), crear('dd', '', valor));
                dl.append(fila);
            }
            bloque.append(dl);
        }
        if (item.nota) bloque.append(crear('p', 'reu-informe-medicacion-nota', item.nota));
        return bloque;
    }

    function pintarPapel(paper, modelo) {
        paper.replaceChildren();
        if (!modelo) return;

        const cabecera = crear('header');
        cabecera.append(crear('p', 'reu-informe-servicio', 'Servicio de Reumatología'));
        const titulo = crear('div', 'reu-informe-doc-cabecera');
        const bloqueTitulo = crear('div');
        bloqueTitulo.append(
            crear('h2', '', 'Informe de consulta de Reumatología'),
            crear('p', 'reu-informe-subtitulo', 'Información clínica y plan de seguimiento')
        );
        titulo.append(bloqueTitulo);
        cabecera.append(titulo);

        const meta = crear('dl', 'reu-informe-meta');
        const datoMeta = (etiqueta, valor) => {
            if (!tiene(valor)) return;
            const div = crear('div');
            div.append(crear('dt', '', etiqueta), crear('dd', '', valor));
            meta.append(div);
        };
        datoMeta('Paciente', modelo.cabecera.paciente);
        datoMeta('Fecha de consulta', modelo.cabecera.fecha);
        datoMeta('Tipo de consulta', modelo.cabecera.tipo);
        datoMeta('Profesional', modelo.cabecera.profesional);
        cabecera.append(meta);
        paper.append(cabecera);

        const seccion = (tituloSeccion, clase) => {
            const sec = crear('section', 'reu-informe-seccion' + (clase ? ' ' + clase : ''));
            sec.append(crear('h3', '', tituloSeccion));
            paper.append(sec);
            return sec;
        };

        const secDiagnostico = seccion('Diagnóstico y motivo de consulta');
        secDiagnostico.append(crear('p', 'reu-informe-diagnostico', modelo.diagnostico.principal));
        if (modelo.diagnostico.secundario) {
            secDiagnostico.append(crear('p', '', 'Diagnóstico secundario: ' + modelo.diagnostico.secundario));
        }

        const secEvolucion = seccion('Evolución y situación clínica');
        if (modelo.evolucion.filas.length) {
            secEvolucion.append(listaResultados(modelo.evolucion.filas));
        } else {
            secEvolucion.append(crear('p', '', 'No consta el registro de síntomas o escalas en este acto.'));
        }

        const secExploracion = seccion('Exploración y valoración de la enfermedad');
        if (modelo.exploracion.filas.length) {
            secExploracion.append(listaResultados(modelo.exploracion.filas));
        } else {
            secExploracion.append(crear('p', '', 'No consta exploración articular ni índices calculados en este acto.'));
        }

        const secPruebas = seccion('Pruebas complementarias');
        const hayPruebas = modelo.pruebas.grupos.length || modelo.pruebas.extra.length;
        if (!hayPruebas) {
            secPruebas.append(crear('p', '', 'No consta en este acto ningún resultado de pruebas complementarias.'));
        } else {
            for (const grupo of modelo.pruebas.grupos) {
                const linea = crear('p', 'reu-informe-muestra');
                linea.append(crear('strong', '', grupo.titulo));
                const fechaMuestra = grupo.fecha
                    ? 'Fecha de muestra: ' + fechaCorta(grupo.fecha)
                    : 'Fecha de muestra no registrada';
                const hora = grupo.hora ? ' · Hora: ' + grupo.hora : '';
                linea.append(document.createTextNode(' · ' + fechaMuestra + hora));
                secPruebas.append(linea);
                if (grupo.resultados.length) secPruebas.append(listaResultados(grupo.resultados));
                if (grupo.pendientes.length) {
                    secPruebas.append(crear('p', 'reu-informe-subtitulo-bloque',
                        'Determinaciones pendientes o sin resultado registrado'));
                    secPruebas.append(listaResultados(grupo.pendientes));
                }
            }
            for (const bloque of modelo.pruebas.extra) {
                secPruebas.append(crear('p', 'reu-informe-subtitulo-bloque', bloque.titulo));
                secPruebas.append(listaResultados(bloque.filas));
            }
        }

        const secTratamiento = seccion('Tratamiento y decisiones acordadas', 'reu-informe-tratamiento');
        secTratamiento.append(crear('p', '', modelo.tratamiento.introduccion));
        for (const medicacion of modelo.tratamiento.activas) {
            secTratamiento.append(filaMedicacion(medicacion));
        }
        if (modelo.tratamiento.entradas.length) {
            secTratamiento.append(crear('p', 'reu-informe-subtitulo-bloque',
                'Tratamiento que el paciente ya traía antes de esta visita (no es una prescripción de este acto)'));
            for (const entrada of modelo.tratamiento.entradas) {
                secTratamiento.append(filaMedicacion(entrada));
            }
        }
        if (modelo.tratamiento.otras.length) {
            secTratamiento.append(crear('p', 'reu-informe-subtitulo-bloque',
                'Otras decisiones registradas en este acto'));
            for (const decision of modelo.tratamiento.otras) {
                secTratamiento.append(filaMedicacion(decision));
            }
        }

        const secPlan = seccion('Plan de seguimiento', 'reu-informe-plan');
        const listaPlan = crear('ul');
        listaPlan.append(crear('li', '', modelo.plan.revision
            ? 'Próxima revisión: ' + modelo.plan.revision
            : 'Fecha de próxima revisión: no registrada en este acto.'));
        secPlan.append(listaPlan);

        const pie = crear('footer', 'reu-informe-pie');
        pie.append(crear('p', '', 'Este informe no sustituye la prescripción ni las indicaciones individualizadas del equipo.'));
        paper.append(pie);
    }

    function pintarFuentes(fuentes) {
        const lista = porId('reuInformePacienteFuentes');
        if (!lista) return;
        lista.replaceChildren();
        for (const fuente of fuentes) {
            const li = crear('li');
            const nombre = crear('strong', '', fuente.nombre);
            const detalle = crear('small', '', fuente.detalle);
            const etiqueta = crear('span', 'nx-etiqueta'
                + (fuente.tono === 'ok' ? ' nx-etiqueta--ok' : fuente.tono === 'aviso' ? ' nx-etiqueta--aviso' : ''),
                fuente.estado);
            li.append(nombre, detalle, etiqueta);
            lista.append(li);
        }
    }

    function pintarAvisos(avisos, avisoExtra) {
        const caja = porId('reuInformePacienteRevision');
        if (!caja) return;
        caja.replaceChildren();
        const todos = avisos.slice();
        if (avisoExtra) todos.unshift(avisoExtra);
        caja.hidden = todos.length === 0;
        for (const aviso of todos) {
            caja.append(crear('p', 'reu-informe-aviso', aviso));
        }
    }

    function actualizarRevision() {
        const revisado = porId('reuInformePacienteRevisado');
        const imprimir = porId('reuInformePacienteImprimir');
        const estadoEtiqueta = porId('reuInformePacienteEstado');
        const ayuda = porId('reuInformePacienteAyuda');
        const activo = !!(revisado && revisado.checked && estado);
        if (imprimir) imprimir.disabled = !activo;
        if (estadoEtiqueta) {
            estadoEtiqueta.textContent = activo ? 'Revisado' : 'Borrador';
            estadoEtiqueta.className = 'nx-etiqueta' + (activo ? ' nx-etiqueta--ok' : '');
        }
        if (ayuda) {
            ayuda.textContent = activo
                ? 'Listo para imprimir o guardar en PDF.'
                : 'La impresión se habilita tras revisar el borrador.';
        }
    }

    function limpiarContenido() {
        const paper = porId('reuInformePacientePapel');
        if (paper) paper.replaceChildren();
        const fuentes = porId('reuInformePacienteFuentes');
        if (fuentes) fuentes.replaceChildren();
        const avisos = porId('reuInformePacienteRevision');
        if (avisos) {
            avisos.replaceChildren();
            avisos.hidden = true;
        }
        const contexto = porId('reuInformePacienteContexto');
        if (contexto) contexto.textContent = '';
        const revisado = porId('reuInformePacienteRevisado');
        if (revisado) revisado.checked = false;
        estado = null;
        actualizarRevision();
    }

    function pintarEstado(modelo, avisoExtra) {
        pintarFuentes(modelo.fuentes);
        pintarAvisos(modelo.avisos, avisoExtra);
        pintarPapel(porId('reuInformePacientePapel'), modelo);
        const contexto = porId('reuInformePacienteContexto');
        if (contexto) contexto.textContent = modelo.cabecera.contextoImpreso;
        const revisado = porId('reuInformePacienteRevisado');
        if (revisado) revisado.checked = false;
        actualizarRevision();
    }

    function ocultarFormulario(ocultar) {
        const form = document.querySelector('main.nx-marco__contenido > .form-container');
        if (!form) return;
        form.hidden = !!ocultar;
        form.classList.toggle('reu-informe-oculta', !!ocultar);
    }

    function avisar(mensaje, tipo) {
        const utils = root.HubTools && root.HubTools.utils;
        if (utils && typeof utils.mostrarNotificacion === 'function') {
            utils.mostrarNotificacion(mensaje, tipo || 'warning');
            return;
        }
        if (typeof root.alert === 'function') root.alert(mensaje);
    }

    function abrir() {
        const vista = porId('reuInformePacienteVista');
        if (!vista) return;
        let datos;
        try {
            datos = recopilar();
        } catch (e) {
            avisar('No se pudo leer el acto actual para preparar el informe.', 'error');
            return;
        }
        const faltas = validarContexto(datos);
        if (faltas.length) {
            avisar('No se puede abrir el informe: falta ' + faltas.join(', ') + '.', 'warning');
            return;
        }
        scrollPrevio = typeof root.scrollY === 'number' ? root.scrollY : 0;
        estado = {
            huella: huella(datos),
            modelo: construirModelo(datos)
        };
        pintarEstado(estado.modelo);
        ocultarFormulario(true);
        vista.hidden = false;
        if (typeof root.scrollTo === 'function') root.scrollTo(0, 0);
        const volver = porId('reuInformePacienteVolver');
        if (volver && typeof volver.focus === 'function') volver.focus({ preventScroll: true });
    }

    function volver() {
        const vista = porId('reuInformePacienteVista');
        limpiarContenido();
        if (vista) vista.hidden = true;
        ocultarFormulario(false);
        const boton = porId('btnInformePaciente');
        if (typeof root.scrollTo === 'function') root.scrollTo(0, scrollPrevio);
        if (boton && typeof boton.focus === 'function') boton.focus({ preventScroll: true });
    }

    function invalidar(aviso) {
        limpiarContenido();
        const caja = porId('reuInformePacienteRevision');
        if (caja) {
            caja.hidden = false;
            caja.append(crear('p', 'reu-informe-aviso', aviso));
        }
        actualizarRevision();
    }

    function imprimir() {
        const revisado = porId('reuInformePacienteRevisado');
        if (!revisado || !revisado.checked || !estado) return;

        let datos;
        try {
            datos = recopilar();
        } catch (e) {
            invalidar('No se pudo volver a comprobar el acto actual; se ha invalidado la revisión.');
            return;
        }
        const faltas = validarContexto(datos);
        if (faltas.length) {
            invalidar('El acto o la identidad han cambiado; se ha invalidado la revisión. Vuelve a consulta y abre el informe de nuevo.');
            return;
        }
        const nuevaHuella = huella(datos);
        if (nuevaHuella !== estado.huella) {
            estado = {
                huella: nuevaHuella,
                modelo: construirModelo(datos)
            };
            pintarEstado(estado.modelo,
                'Los datos del acto han cambiado desde la vista previa; se ha actualizado el informe y debe revisarlo de nuevo antes de imprimir.');
            return;
        }
        if (typeof root.print === 'function') root.print();
    }

    function prepararCabeceraVista() {
        const contenedor = porId('reuInformePacienteCabeceraTexto');
        if (!contenedor || contenedor.childElementCount) return;
        contenedor.append(
            crear('p', 'nx-cabecera__ruta', 'Reumatología · Consulta'),
            crear('h1', 'nx-cabecera__titulo', 'Informe para paciente'),
            crear('p', 'nx-cabecera__texto', 'Información clínica y plan de seguimiento del acto actual.')
        );
    }

    function iniciar() {
        const boton = porId('btnInformePaciente');
        if (!boton) return;
        if (new URLSearchParams(root.location.search).has('consulta')) {
            boton.hidden = true;
            return;
        }
        prepararCabeceraVista();
        boton.addEventListener('click', abrir);
        const volverBtn = porId('reuInformePacienteVolver');
        if (volverBtn) volverBtn.addEventListener('click', volver);
        const revisado = porId('reuInformePacienteRevisado');
        if (revisado) revisado.addEventListener('change', actualizarRevision);
        const imprimirBtn = porId('reuInformePacienteImprimir');
        if (imprimirBtn) imprimirBtn.addEventListener('click', imprimir);
        actualizarRevision();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', iniciar, { once: true });
    } else {
        iniciar();
    }
})(globalThis);
