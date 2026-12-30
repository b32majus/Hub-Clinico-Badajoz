/**
 * pharmacyRequest.js - Módulo de Solicitud a Farmacia Hospitalaria
 *
 * Genera texto plano de solicitud FH listo para copiar y pegar en orden clínica.
 * Incluye bloques por patología (AR, EspA, APs, LES, Sjögren) y
 * estado prebiológico desde HubTools.prebiologic.
 *
 * Namespace: HubTools.pharmacy
 * Dependencias: HubTools.prebiologic, HubTools.normalizer, HubTools.form (modal fallback)
 */

(function () {
    'use strict';

    // ── Constantes ────────────────────────────────────────────────
    var SEPARATOR = '═══════════════════════════════════════════════════';

    // ── Helpers ───────────────────────────────────────────────────

    /**
     * Obtiene el CIP del paciente desde los datos.
     * Acepta múltiples aliases: cip, CIP, idPaciente, ID_Paciente, NHC, NHS.
     */
    function getCIP(datos) {
        if (!datos) return '';
        return (
            datos.cip ||
            datos.CIP ||
            datos.idPaciente ||
            datos.ID_Paciente ||
            datos.NHC ||
            datos.NHS ||
            ''
        ).toString().trim();
    }

    /**
     * Normaliza la patología usando el normalizer si está disponible.
     */
    function normalizePath(datos) {
        var path = (datos.diagnosticoPrimario || datos.Diagnostico_Primario || datos.Diagnostico_Principal || datos.pathology || '').toString().trim();
        if (typeof HubTools !== 'undefined' && HubTools.normalizer && typeof HubTools.normalizer.normalizePathology === 'function') {
            return HubTools.normalizer.normalizePathology(path);
        }
        return path.toLowerCase();
    }

    /**
     * Formatea una fecha ISO o string a DD/MM/YYYY.
     */
    function formatDateES(dateString) {
        if (!dateString) return '';
        try {
            var date = new Date(dateString);
            if (isNaN(date.getTime())) return dateString;
            var dd = String(date.getDate()).padStart(2, '0');
            var mm = String(date.getMonth() + 1).padStart(2, '0');
            var yyyy = date.getFullYear();
            return dd + '/' + mm + '/' + yyyy;
        } catch (e) {
            return dateString;
        }
    }

    /**
     * Devuelve la fecha actual en formato DD/MM/YYYY.
     */
    function todayES() {
        return formatDateES(new Date().toISOString());
    }

    /**
     * Obtiene el valor de un campo del objeto datos, probando múltiples nombres.
     */
    function getField(datos, names, fallback) {
        if (!datos) return fallback !== undefined ? fallback : '';
        for (var i = 0; i < names.length; i++) {
            if (datos[names[i]] !== undefined && datos[names[i]] !== null && datos[names[i]] !== '') {
                return datos[names[i]];
            }
        }
        return fallback !== undefined ? fallback : '';
    }

    // #1160: la unidad es la registrada; si falta se dice, nunca se supone.
    // La PCR propia de LES y Sjögren (#pcrLes, #pcrSjogren) se recoge siempre en mg/L.
    function unidadPcr(datos) {
        var unidad = getField(datos, ['pcrUnit', 'PCR_Unidad', 'pcrUnidad'], '');
        if (unidad) return unidad;
        return getField(datos, ['pcr', 'PCR', 'pcrValue'], '') ? '(unidad no consta)' : 'mg/L';
    }

    function displayValue(value, fallback) {
        if (value === undefined || value === null || value === '') {
            return fallback !== undefined ? fallback : 'ND';
        }
        return value;
    }

    // ── Bloques de texto ──────────────────────────────────────────

    /**
     * Genera el bloque de cabecera de la solicitud.
     */
    function getHeaderBlock(datos, titulo = 'SOLICITUD A FARMACIA HOSPITALARIA') {
        var cip = getCIP(datos);
        var nombre = getField(datos, ['nombrePaciente', 'nombre', 'Nombre_Paciente'], 'N/A');
        var profesional = getField(datos, ['profesional', 'Profesional'], '');
        var fecha = datos.fechaVisita ? formatDateES(datos.fechaVisita) : (datos.medicacion ? 'No consta' : todayES());

        var text = SEPARATOR + '\n';
        text += '        ' + titulo + '\n';
        text += SEPARATOR + '\n';
        text += (datos.medicacion ? 'Fecha de visita: ' : 'Fecha solicitud: ') + fecha + '\n';
        if (profesional) text += 'Profesional: ' + profesional + '\n';
        text += 'CIP: ' + cip + '\n';
        text += 'Paciente: ' + nombre + '\n\n';
        return text;
    }

    /**
     * Genera el bloque de diagnóstico.
     */
    function getDiagnosisBlock(datos) {
        var primario = getField(datos, ['diagnosticoPrimario', 'Diagnostico_Principal', 'pathology'], 'No especificado');
        var secundario = getField(datos, ['diagnosticoSecundario', 'Diagnostico_Secundario'], '');

        var text = 'DIAGNÓSTICO\n';
        text += 'Diagnóstico Primario: ' + primario + '\n';
        const situacion = getField(datos, ['situacionDiagnostica', 'Situacion_Diagnostica'], '');
        if (situacion) text += 'Situación diagnóstica: ' + situacion + '\n';
        text += 'Diagnóstico Secundario: ' + (secundario || 'No registrado') + '\n\n';
        return text;
    }

    /**
     * Genera el bloque de evaluación de actividad según patología.
     */
    function resumenMedidas(datos, pathology) {
        const medidas = HubTools.normalizer.medidasSistemicas(datos, pathology);
        return [...medidas.analitica, ...medidas.inmuno, ...medidas.pro]
            .map(valor => '- ' + valor + '\n').join('');
    }

    function getActivityBlock(datos) {
        var pathology = normalizePath(datos);
        var text = 'EVALUACIÓN DE ACTIVIDAD\n';
        const laboratorio = HubTools.analiticaReuma?.resumen(datos) || [];
        if (laboratorio.length) {
            text += laboratorio.join('\n') + '\n';
            datos = { ...datos, pcr:'', vsg:'', PCR:'', VSG:'', pcrValue:'', vsgValue:'' };
        }

        if (pathology === 'ar') {
            // Artritis Reumatoide
            var das28Crp = getField(datos, ['das28CrpResult', 'das28Crp', 'DAS28_CRP_Result'], '');
            var das28Esr = getField(datos, ['das28EsrResult', 'das28Esr', 'DAS28_ESR_Result'], '');
            var cdai = getField(datos, ['cdaiResult', 'cdai', 'CDAI_Result'], '');
            var sdai = getField(datos, ['sdaiResult', 'sdai', 'SDAI_Result'], '');
            var rapid3 = getField(datos, ['rapid3Total', 'rapid3Score', 'rapid3Result', 'RAPID3'], '');
            var rapid3Cat = getField(datos, ['rapid3Categoria', 'RAPID3_Categoria'], '');
            var pcr = getField(datos, ['pcr', 'PCR', 'pcrValue'], '');
            var vsg = getField(datos, ['vsg', 'VSG', 'vsgValue'], '');
            var evaMedico = getField(datos, ['evaMedico', 'EVA_Medico'], '');

            if (das28Crp) text += '- DAS28-CRP: ' + das28Crp + '\n';
            if (das28Esr) text += '- DAS28-VSG: ' + das28Esr + '\n';
            if (cdai) text += '- CDAI: ' + cdai + '\n';
            if (sdai) text += '- SDAI: ' + sdai + '\n';
            if (rapid3) {
                text += '- RAPID3: ' + rapid3;
                if (rapid3Cat) text += ' (' + rapid3Cat + ')';
                text += '\n';
            }
            if (pcr) text += '- PCR: ' + pcr + ' ' + unidadPcr(datos) + '\n';
            if (vsg) text += '- VSG: ' + vsg + ' mm/h\n';
            if (evaMedico) text += '- EVA Médico: ' + evaMedico + '\n';

            if (!das28Crp && !das28Esr && !cdai && !sdai && !rapid3 && !laboratorio.length && !pcr && !vsg && !evaMedico) {
                text += '(Sin datos de actividad registrados)\n';
            }

        } else if (pathology === 'espa') {
            // Espondiloartritis Axial
            var basdaiResult = getField(datos, ['basdaiResult', 'basdai', 'BASDAI'], '');
            var asdasCrp = getField(datos, ['asdasCrpResult', 'asdasCrp', 'ASDAS_CRP'], '');
            var asdasEsr = getField(datos, ['asdasEsrResult', 'asdasEsr', 'ASDAS_ESR'], '');
            var evaGlobal = getField(datos, ['evaGlobal', 'EVA_Global'], '');
            var evaDolor = getField(datos, ['evaDolor', 'EVA_Dolor'], '');
            var pcr = getField(datos, ['pcr', 'PCR', 'pcrValue'], '');
            var vsg = getField(datos, ['vsg', 'VSG', 'vsgValue'], '');

            if (basdaiResult) text += '- BASDAI: ' + basdaiResult + '\n';
            if (asdasCrp) text += '- ASDAS-CRP: ' + asdasCrp + '\n';
            if (asdasEsr) text += '- ASDAS-VSG: ' + asdasEsr + '\n';
            if (evaGlobal) text += '- EVA Global: ' + evaGlobal + '\n';
            if (evaDolor) text += '- EVA Dolor: ' + evaDolor + '\n';
            if (pcr) text += '- PCR: ' + pcr + ' ' + unidadPcr(datos) + '\n';
            if (vsg) text += '- VSG: ' + vsg + ' mm/h\n';

            if (!basdaiResult && !asdasCrp && !asdasEsr && !evaGlobal && !evaDolor && !laboratorio.length && !pcr && !vsg) {
                text += '(Sin datos de actividad registrados)\n';
            }

        } else if (pathology === 'aps') {
            // Artritis Psoriásica
            var dapsa = getField(datos, ['dapsaResult', 'dapsa', 'DAPSA', 'DAPSA_Result'], '');
            var pasi = getField(datos, ['pasiScore', 'pasiResult', 'pasi', 'PASI', 'PASI_Result', 'PASI_Score'], '');
            var bsa = getField(datos, ['bsaPercentage', 'bsaResult', 'bsa', 'BSA', 'BSA_Result', 'BSA_Percentage'], '');
            var lei = getField(datos, ['leiScore', 'leiResult', 'lei', 'LEI', 'LEI_Score'], '');
            var haq = getField(datos, ['haqTotal', 'haqResult', 'haq', 'HAQ', 'HAQ_Total'], '');
            var rapid3Aps = getField(datos, ['rapid3Total', 'rapid3Score', 'rapid3Result', 'RAPID3', 'RAPID3_Score'], '');
            var pcr = getField(datos, ['pcr', 'PCR', 'pcrValue'], '');
            var vsg = getField(datos, ['vsg', 'VSG', 'vsgValue'], '');
            if (dapsa !== '') text += '- DAPSA: ' + dapsa + '\n';
            if (pasi !== '') text += '- PASI: ' + pasi + '\n';
            if (bsa !== '') text += '- BSA: ' + bsa + '\n';
            if (lei !== '') text += '- LEI: ' + lei + '\n';
            if (haq !== '') text += '- HAQ: ' + haq + '\n';
            if (rapid3Aps !== '') text += '- RAPID3: ' + rapid3Aps + '\n';
            if (pcr !== '') text += '- PCR: ' + pcr + ' ' + unidadPcr(datos) + '\n';
            if (vsg !== '') text += '- VSG: ' + vsg + ' mm/h\n';
            if (!laboratorio.length && [dapsa, pasi, bsa, lei, haq, rapid3Aps, pcr, vsg].every(value => value === '')) {
                text += '(Sin datos de actividad registrados)\n';
            }

        } else if (pathology === 'les') {
            // Lupus Eritematoso Sistémico
            var sledai2k = getField(datos, ['SLEDAI_2K', 'SLEDAI_2K_Result', 'sledai2kResult', 'sledai2k'], '');
            var slicc = getField(datos, ['sliccSdi', 'SLICC_SDI', 'SLICC_ACR_SDI', 'sliccAcrSdi', 'slicc'], '');
            var prednisona = getField(datos, ['dosisPrednisona'], '');
            var brote = getField(datos, ['broteActual'], '');
            if (sledai2k) text += '- SLEDAI-2K: ' + sledai2k + '\n';
            if (!sledai2k) {
                var sledai = getField(datos, ['sledaiResult', 'sledai'], '');
                if (sledai) text += '- SLEDAI: ' + sledai + '\n';
            }
            slicc = HubTools.scores?.textoIndiceRegistrado?.(datos, 'sliccSdi', slicc) || '';
            if (slicc) text += '- SLICC/ACR SDI: ' + slicc + '\n';
            if (prednisona) text += '- Dosis prednisona: ' + prednisona + ' mg/día\n';
            if (brote) text += '- Brote actual: ' + brote + '\n';
            // Manifestaciones activas
            var manifestaciones = [];
            var organos = ['Cutáneo', 'Articular', 'Renal', 'Neurológico', 'Hematológico', 'Seroso', 'Cardiopulmonar', 'Vascular', 'Ocular', 'Otros'];
            var organosIds = ['lesCutaneo', 'lesArticular', 'lesRenal', 'lesNeurologico', 'lesHematologico', 'lesSeroso', 'lesCardiopulmonar', 'lesVascular', 'lesOcular', 'lesOtros'];
            for (var i = 0; i < organos.length; i++) {
                var val = getField(datos, [organosIds[i]], 'ND');
                if (val.toUpperCase() === 'SI') manifestaciones.push(organos[i]);
            }
            if (manifestaciones.length > 0) text += '- Manifestaciones activas: ' + manifestaciones.join(', ') + '\n';
            // Analítica relevante
            var antiDna = getField(datos, ['antiDnaLes'], '');
            var c3 = getField(datos, ['complementoC3'], '');
            var c4 = getField(datos, ['complementoC4'], '');
            if (antiDna) text += '- Anti-DNA: ' + antiDna + '\n';
            if (c3 || c4) text += '- Complemento: C3 ' + (c3 || 'N/D') + ', C4 ' + (c4 || 'N/D') + '\n';
            text += resumenMedidas(datos, pathology);

        } else if (pathology === 'sjogren') {
            // Síndrome de Sjögren
            var esspri = getField(datos, ['esspriResult'], '');
            var essdai = getField(datos, ['essdaiResult'], '');
            var evaSequedadOral = getField(datos, ['evaSequedadOral'], '');
            var evaSequedadOcular = getField(datos, ['evaSequedadOcular'], '');
            if (esspri) text += '- ESSPRI: ' + esspri + '\n';
            essdai = HubTools.scores?.textoIndiceRegistrado?.(datos, 'essdaiResult', essdai) || '';
            if (essdai) text += '- ESSDAI: ' + essdai + '\n';
            if (evaSequedadOral) text += '- EVA Sequedad oral: ' + evaSequedadOral + '\n';
            if (evaSequedadOcular) text += '- EVA Sequedad ocular: ' + evaSequedadOcular + '\n';
            // Manifestaciones activas
            var manifSjogren = [];
            var organosSj = ['Ocular', 'Oral', 'Glandular', 'Articular', 'Cutáneo', 'Pulmonar', 'Renal', 'Neurológico', 'Hematológico'];
            var organosSjIds = ['sjogrenOcular', 'sjogrenOral', 'sjogrenGlandular', 'sjogrenArticular', 'sjogrenCutaneo', 'sjogrenPulmonar', 'sjogrenRenal', 'sjogrenNeurologico', 'sjogrenHematologico'];
            for (var s = 0; s < organosSj.length; s++) {
                var val = getField(datos, [organosSjIds[s]], 'ND');
                if (val.toUpperCase() === 'SI') manifSjogren.push(organosSj[s]);
            }
            if (manifSjogren.length > 0) text += '- Manifestaciones activas: ' + manifSjogren.join(', ') + '\n';
            // Riesgo linfoma
            var linfoma = getField(datos, ['sjogrenLinfomaRiesgo'], 'ND');
            if (linfoma.toUpperCase() === 'SI') text += '- Riesgo linfoma: SÍ\n';
            // Pruebas relevantes
            var antiRo = getField(datos, ['antiRoSjogren'], '');
            var antiLa = getField(datos, ['antiLaSjogren'], '');
            var schirmer = getField(datos, ['testSchirmer'], '');
            if (antiRo) text += '- Anti-Ro: ' + antiRo + '\n';
            if (antiLa) text += '- Anti-La: ' + antiLa + '\n';
            const ojos = datos.detalleReuma && HubTools.sjogrenVisita?.schirmer?.(datos.detalleReuma);
            if (ojos?.length) text += ojos.map(linea => '- ' + linea + '\n').join('');
            else if (schirmer !== '') text += '- Test Schirmer: ' + schirmer + '\n';
            text += resumenMedidas(datos, pathology);

        } else {
            // Otra patología - texto genérico
            var pcr = getField(datos, ['pcr', 'PCR', 'pcrValue'], '');
            var vsg = getField(datos, ['vsg', 'VSG', 'vsgValue'], '');
            var evaGlobal = getField(datos, ['evaGlobal', 'EVA_Global'], '');
            if (pcr) text += '- PCR: ' + pcr + ' ' + unidadPcr(datos) + '\n';
            if (vsg) text += '- VSG: ' + vsg + ' mm/h\n';
            if (evaGlobal) text += '- EVA Global: ' + evaGlobal + '\n';
            if (!laboratorio.length && !pcr && !vsg && !evaGlobal) {
                text += '(Sin datos de actividad registrados)\n';
            }
        }

        return text + '\n';
    }

    /**
     * Valor explícito de tratamiento actual (dato de origen consignado).
     * Sólo `tratamientoActual` / `Tratamiento_Actual` acreditan tratamiento
     * activo (Train 25 A1): las fuentes de plan/selección nunca lo
     * sustituyen ni desplazan. Ausencia se mantiene ausente (A2): nunca se
     * fabrica ni se convierte en No informado/NO/pendiente.
     * Train 25 F2: un `No`/`no` explícito consignado es DATO, no ausencia —
     * se preserva literal; sólo el campo verdaderamente ausente/vacío
     * devuelve ''. De ese `No` no se deduce ningún estado de dispensación
     * ni validación.
     */
    function getExplicitCurrentTreatment(datos) {
        if (!datos) return '';
        var candidates = [datos.tratamientoActual, datos.Tratamiento_Actual];
        for (var i = 0; i < candidates.length; i++) {
            var value = candidates[i];
            if (value !== undefined && value !== null && typeof value !== 'object') {
                var text = value.toString().trim();
                if (text) {
                    return text;
                }
            }
        }
        return '';
    }

    /**
     * Recolecta los valores de plan/selección registrados (Train 25 A3), en
     * la precedencia existente: plan*Entries → cambio*Entries → selectores
     * con dosis → tratamientoData.cambio. Cada fuente acredita sólo el valor
     * consignado: nunca una línea, un inicio, un cambio, el tratamiento
     * actual, una prescripción, una dispensación, una solicitud efectuada ni
     * una validación.
     * Train 25 F3: dentro de la fase fallback seleccionada se conservan
     * TODOS los elementos válidos no vacíos (p. ej. Sistemico + FAME
     * juntos), con las dosis introducidas expresamente; la precedencia entre
     * fases sigue gobernada por los guardas de fase externos.
     */
    function collectPlanSelectionItems(datos) {
        var items = [];

        var addEntries = function(entries) {
            if (Array.isArray(entries)) {
                entries.forEach(function(entry) {
                    if (entry && entry.farmaco) {
                        var farmaco = entry.farmaco.toString().trim();
                        if (farmaco && farmaco.toLowerCase() !== 'no') {
                            items.push({
                                farmaco: farmaco,
                                dosis: (entry.dosis || '').toString().trim(),
                                // Solo cadenas (valor de un select/input); cualquier otro tipo = no consta.
                                pauta: typeof entry.pauta === 'string' ? entry.pauta : '',
                                pautaOtro: typeof entry.pautaOtro === 'string' ? entry.pautaOtro : '',
                                // #1069: vía e inducción consignadas en la línea ('' = no consta).
                                via: typeof entry.via === 'string' ? entry.via : '',
                                induccion: typeof entry.induccion === 'string' ? entry.induccion : ''
                            });
                        }
                    }
                });
            }
        };

        var addFallback = function(select, dose) {
            var farmaco = (select || '').toString().trim();
            if (farmaco && farmaco.toLowerCase() !== 'no') {
                items.push({ farmaco: farmaco, dosis: (dose || '').toString().trim() });
            }
        };

        addEntries(datos.planSistemicosEntries);
        addEntries(datos.planFamesEntries);
        addEntries(datos.planBiologicosEntries);

        // También revisar cambio*Entries (formulario seguimiento)
        if (items.length === 0) {
            addEntries(datos.cambioSistemicosEntries);
            addEntries(datos.cambioFamesEntries);
            addEntries(datos.cambioBiologicosEntries);
        }

        // Fallback desde datos individuales
        if (items.length === 0) {
            addFallback(getField(datos, ['sistemicoSelect', 'Sistemico'], ''), getField(datos, ['sistemicoDose', 'Sistemico_Dosis'], ''));
            addFallback(getField(datos, ['fameSelect', 'FAME'], ''), getField(datos, ['fameDose', 'FAME_Dosis'], ''));
            addFallback(getField(datos, ['biologicoSelect', 'Biologico'], ''), getField(datos, ['biologicoDose', 'Biologico_Dosis'], ''));
        }

        // También intentar desde tratamientoData.cambio (formulario seguimiento)
        if (items.length === 0 && datos.tratamientoData && datos.tratamientoData.cambio) {
            var cambio = datos.tratamientoData.cambio;
            addFallback(
                getField(cambio.sistemicos || {}, ['farmaco'], ''),
                getField(cambio.sistemicos || {}, ['dosis'], '')
            );
            addFallback(
                getField(cambio.fames || {}, ['farmaco'], ''),
                getField(cambio.fames || {}, ['dosis'], '')
            );
            addFallback(
                getField(cambio.biologicos || {}, ['farmaco'], ''),
                getField(cambio.biologicos || {}, ['dosis'], '')
            );
        }

        return items;
    }

    /**
     * Etiqueta legible de la pauta solicitada consignada (decisión Sil 13-11).
     * Sólo traduce el código consignado en la propia entrada; nunca deduce
     * una pauta del fármaco ni de la dosis. «Otra pauta» muestra el texto
     * escrito por el médico; sin texto, la etiqueta del catálogo. Sin
     * catálogo o con código desconocido, el valor guardado tal cual.
     * Sin pauta consignada devuelve '' (la línea no añade nada).
     */
    /**
     * Texto consignado de la vía (#1069). Solo la vía elegida en la línea;
     * nunca se deduce del fármaco ni de la dosis. Sin vía no añade nada.
     */
    function formatViaConsignada(item) {
        return String(item.via || '').trim();
    }

    /**
     * Texto consignado de la inducción (#1069): Sí/No solo si consta en la
     * línea; sin rellenar no añade nada y NUNCA se interpreta como «No».
     */
    function formatInduccionConsignada(item) {
        var induccion = String(item.induccion || '').trim().toUpperCase();
        if (induccion === 'SI') return 'Sí';
        if (induccion === 'NO') return 'No';
        return '';
    }

    function formatPautaSolicitada(item) {
        var codigo = String(item.pauta || '').trim();
        if (!codigo) return '';
        if (codigo.toUpperCase() === 'OTRO') {
            var otro = String(item.pautaOtro || '').trim();
            if (otro) return otro;
        }
        var catalog = window.FarmaciaPautasCatalog;
        if (catalog && typeof catalog.getPautaByCodigo === 'function') {
            var pauta = catalog.getPautaByCodigo(codigo);
            if (pauta && pauta.pauta_label) return pauta.pauta_label;
        }
        return codigo;
    }

    /**
     * Genera el bloque de tratamiento actual.
     * Reproduce verbatim el valor explícito consignado
     * (tratamientoActual/Tratamiento_Actual) como dato de origen, sin
     * añadir dosis, vía ni estado deducidos, y sin sustituirlo por contenido
     * de plan/selección (Train 25 A1). Sin fuente explícita permanece el
     * placeholder fail-safe existente; la ausencia no se fabrica.
     */
    function getTreatmentBlock(datos) {
        var explicitCurrent = getExplicitCurrentTreatment(datos);

        var text = 'TRATAMIENTO ACTUAL\n';
        if (explicitCurrent) {
            text += '- ' + explicitCurrent + '\n';
        } else {
            text += '(Sin tratamiento activo registrado)\n';
        }
        return text + '\n';
    }

    /**
     * Genera el bloque de plan/selección registrada (Train 25 A1/A2/A3).
     *
     * Se emite sólo cuando existe alguna fuente de plan/selección, siempre
     * FUERA del bloque TRATAMIENTO ACTUAL y antes de DECISIÓN TERAPÉUTICA.
     * Presenta únicamente el valor consignado (nombre y dosis tal como se
     * introdujeron), sin proponer nada y sin afirmar prescripción, inicio,
     * dispensación, solicitud efectuada ni validación. El oráculo congela
     * esos tokens de afirmación como prohibidos en todo el artefacto, por
     * eso el rótulo veraz no puede enumerarlos literalmente: la separación
     * de procedencia es el criterio de aceptación, no el rótulo.
     * Train 25 F1: no se deduplica globalmente entre actual explícito y
     * plan/selección por comparación de cadenas — el mismo nombre NO
     * equivale al mismo hecho clínico; ambos hechos se presentan bajo sus
     * rótulos diferenciados incluso con cadena idéntica.
     */
    function getPlanSelectionBlock(datos) {
        var items = collectPlanSelectionItems(datos);
        if (items.length === 0) return '';

        var text = 'PLAN / SELECCIÓN REGISTRADA (valor consignado como plan; no tratamiento activo)\n';
        items.forEach(function(item) {
            text += '- ' + item.farmaco;
            if (item.dosis) text += ' ' + item.dosis;
            var viaLabel = formatViaConsignada(item);
            if (viaLabel) text += ' · Vía: ' + viaLabel;
            var pautaLabel = formatPautaSolicitada(item);
            if (pautaLabel) text += ' · Pauta solicitada: ' + pautaLabel;
            var induccionLabel = formatInduccionConsignada(item);
            if (induccionLabel) text += ' · Inducción: ' + induccionLabel;
            text += '\n';
        });
        return text + '\n';
    }

    /**
     * Genera el bloque de decisión terapéutica.
     */
    function getDecisionBlock(datos) {
        var decision = getField(datos, ['decisionTerapeutica', 'Decision_Terapeutica'], '');
        if (!decision) return '';

        var text = 'DECISIÓN TERAPÉUTICA\n';
        text += '- Tipo: ';

        switch (decision.toLowerCase()) {
            case 'mantener':
            case 'continuar':
                text += 'Mantener tratamiento actual\n';
                break;
            case 'cambiar':
                text += 'Cambio de tratamiento\n';
                var cambioData = datos.tratamientoData && datos.tratamientoData.cambio ? datos.tratamientoData.cambio : {};

                function agregarCambio(label, slot) {
                    if (slot && slot.farmaco && slot.farmaco.toString().trim().toLowerCase() !== 'no') {
                        text += '  · ' + label + ': ' + slot.farmaco;
                        if (slot.dosis) text += ' ' + slot.dosis;
                        var viaLabel = formatViaConsignada(slot);
                        if (viaLabel) text += ' · Vía: ' + viaLabel;
                        var induccionLabel = formatInduccionConsignada(slot);
                        if (induccionLabel) text += ' · Inducción: ' + induccionLabel;
                        text += '\n';
                    }
                }

                agregarCambio('Biológico', cambioData.biologicos);
                agregarCambio('FAME', cambioData.fames);
                agregarCambio('Sistémico', cambioData.sistemicos);
                break;
            case 'suspender':
                text += 'Suspender tratamiento\n';
                break;
            case 'iniciar':
                text += 'Inicio de nuevo tratamiento\n';
                break;
            default:
                text += decision + '\n';
        }
        return text + '\n';
    }

    /**
     * Genera el bloque prebiológico resumido de la solicitud FH
     * (TRAIN-NEXUS-REUMA-PHARMACY-REQUEST-SAFETY-14, #528/#530).
     *
     * El bloque saliente contiene ÚNICAMENTE los dos estados explícitos
     * `Analítica` y `Medicina Preventiva`, cada uno emitido sólo cuando
     * existe un estado explícito válido (NO_SOLICITADA |
     * SOLICITADA_PENDIENTE | OK) leído mediante
     * HubTools.prebiologic.getBlockStatesFromVisit. La ausencia o un valor
     * desconocido/inválido permanece ausente: nunca se fabrica ningún
     * valor (ni NO_SOLICITADA, ni OK, ni APTO, ni ND, ni línea etiquetada
     * vacía). Sin cabecera legacy, sin estado global, sin fecha de
     * validación, sin fuente de datos, sin detalle legacy y sin
     * observaciones.
     */
    function getPrebiologicBlock(datos) {
        var analitica = '';
        var medicinaPreventiva = '';

        if (
            typeof HubTools !== 'undefined' &&
            HubTools.prebiologic &&
            typeof HubTools.prebiologic.getBlockStatesFromVisit === 'function'
        ) {
            var blocks = HubTools.prebiologic.getBlockStatesFromVisit(datos || {});
            analitica = blocks.analitica || '';
            medicinaPreventiva = blocks.medicinaPreventiva || '';
        }

        var text = '';
        if (analitica) text += '- Analítica: ' + analitica + '\n';
        if (medicinaPreventiva) text += '- Medicina Preventiva: ' + medicinaPreventiva + '\n';
        if (!text) return '';

        return text + '\n';
    }

    /**
     * Genera el bloque de comorbilidades activas / factores relevantes.
     * Detecta comorbilidades desde múltiples nombres de campo posibles.
     */
    function getComorbiditiesBlock(datos) {
        var ACTIVE_VALUES = ['si', 'sí', 'true', '1', 'activa'];
        var COMORBIDITY_MAP = {
            hta: 'HTA',
            dm: 'Diabetes Mellitus',
            dlp: 'Dislipidemia',
            ecv: 'Enfermedad cardiovascular',
            gastritis: 'Gastritis/úlcera péptica',
            obesidad: 'Obesidad',
            osteoporosis: 'Osteoporosis',
            gota: 'Gota/hiperuricemia'
        };

        var active = [];

        /**
         * Comprueba si un valor indica comorbilidad activa.
         */
        function isActive(val) {
            if (val === undefined || val === null || val === '') return false;
            if (val === true) return true;
            var s = val.toString().trim().toLowerCase();
            return ACTIVE_VALUES.indexOf(s) !== -1;
        }

        /**
         * Intenta extraer comorbilidades de un array o string.
         */
        function collectFromSource(source) {
            if (!source) return;

            // Si es un string, intentar split por coma o ;
            if (typeof source === 'string') {
                var parts = source.split(/[,;]+/);
                parts.forEach(function(p) {
                    var key = p.trim().toLowerCase();
                    if (key === 'activa') return; // descartar palabra suelta
                    if (COMORBIDITY_MAP[key]) {
                        active.push(key);
                    }
                });
                return;
            }

            // Si es array de strings
            if (Array.isArray(source)) {
                source.forEach(function(item) {
                    if (typeof item === 'string') {
                        var key = item.trim().toLowerCase();
                        if (key === 'activa') return;
                        if (COMORBIDITY_MAP[key]) {
                            active.push(key);
                        }
                    } else if (typeof item === 'object' && item !== null) {
                        // Array de objetos: {nombre: 'HTA', activa: true}
                        var name = (item.nombre || item.name || item.comorbilidad || '').toString().trim().toLowerCase();
                        if (name === 'activa') return;
                        if (COMORBIDITY_MAP[name]) {
                            if (isActive(item.activa || item.activo || item.valor || true)) {
                                active.push(name);
                            }
                        }
                    }
                });
                return;
            }
        }

        // 1. Intentar fuentes agregadas: comorbilidades, comorbilidadesActivas, Comorbilidades
        collectFromSource(datos.comorbilidades);
        collectFromSource(datos.comorbilidadesActivas);
        collectFromSource(datos.Comorbilidades);

        // 2. Intentar campos booleanos/string individuales
        Object.keys(COMORBIDITY_MAP).forEach(function(key) {
            // Probar múltiples variantes de nombre: Comorbilidad_HTA, comorbilidadHTA, hta, etc.
            var variants = [
                'Comorbilidad_' + key.toUpperCase(),
                'comorbilidad' + key.charAt(0).toUpperCase() + key.slice(1),
                key
            ];

            for (var i = 0; i < variants.length; i++) {
                if (isActive(datos[variants[i]])) {
                    if (active.indexOf(key) === -1) {
                        active.push(key);
                    }
                    break;
                }
            }
        });

        // Construir texto
        var text = '▓▓▓ COMORBILIDADES ACTIVAS / FACTORES RELEVANTES ▓▓▓\n';
        if (active.length === 0) {
            text += '- Sin comorbilidades activas registradas\n';
        } else {
            // Desduplicar manteniendo orden
            var seen = {};
            var unique = [];
            active.forEach(function(k) {
                if (!seen[k]) {
                    seen[k] = true;
                    unique.push(k);
                }
            });
            unique.forEach(function(k) {
                text += '- ' + (COMORBIDITY_MAP[k] || k) + '\n';
            });
        }
        return text + '\n';
    }

    /**
     * Genera el pie de la solicitud.
     */
    function getFooterBlock() {
        var text = SEPARATOR + '\n';
        text += 'Solicitud generada desde Hub Clínico Reumatología v2\n';
        text += SEPARATOR + '\n';
        return text;
    }

    // REU-09. El TXT y la copia a FH leen la misma presentación consignada.
    function formatoPrescripcion(rx) {
        const nombre = String(rx?.farmaco || '').trim();
        if (!nombre || nombre.toLowerCase() === 'no') return '';
        const induccion = formatInduccionConsignada(rx);
        return [nombre, rx.dosis, formatViaConsignada(rx), formatPautaSolicitada(rx),
            induccion && 'Inducción: ' + induccion]
            .filter(Boolean).join(' · ').replace(/[\r\n\t]+/g, ' ');
    }

    // Las comunicaciones de baja nunca se mezclan con los medicamentos a dispensar.
    // Una marca incompatible cancela la copia completa, sin omitir líneas en silencio.
    function comunicacionMedicacion(datos) {
        const solicitudes = [];
        const bajas = [];
        for (const linea of datos.medicacion.lineas) {
            if (!linea.fh) continue;
            const baja = linea.decision === 'Discontinuar';
            const rx = formatoPrescripcion(baja ? linea.anterior : linea.actual);
            if (!rx) return '';
            const periodo = datos.medicacion.r17 && globalThis.HubTools.medicacionUI.periodo?.(linea);
            const medicamento = periodo ? rx + ' · ' + periodo : rx;
            if (baja && linea.fh === 'Discontinuación') {
                bajas.push('- ' + medicamento);
            } else if (!baja && ['Inicio', 'Switch'].includes(linea.fh)) {
                solicitudes.push('- ' + linea.fh + ': ' + medicamento);
            } else {
                return '';
            }
        }
        if (!solicitudes.length && !bajas.length) return '';
        const titulo = !bajas.length ? 'SOLICITUD A FARMACIA HOSPITALARIA'
            : (solicitudes.length ? 'COMUNICACIÓN A FARMACIA HOSPITALARIA' : 'AVISO A FARMACIA HOSPITALARIA');
        let texto = getHeaderBlock(datos, titulo);
        if (bajas.length) {
            texto += 'AVISO DE DISCONTINUACIÓN\nSe solicita interrumpir la dispensación de los siguientes medicamentos:\n';
            texto += bajas.join('\n') + '\n\n';
        }
        if (solicitudes.length) {
            texto += 'SOLICITUD DE DISPENSACIÓN\n' + solicitudes.join('\n') + '\n\n';
        }
        texto += getDiagnosisBlock(datos);
        if (solicitudes.length) {
            texto += getActivityBlock(datos) + getComorbiditiesBlock(datos) + getPrebiologicBlock(datos);
        }
        return texto + SEPARATOR + '\n';
    }

    // ── API Principal ─────────────────────────────────────────────

    /**
     * Genera el texto completo de Solicitud a Farmacia Hospitalaria.
     *
     * @param {Object} datos - Datos del paciente y visita.
     * @returns {string} - Texto formateado de la solicitud FH.
     */
    function generateRequestText(datos) {
        if (!datos || typeof datos !== 'object') {
            return 'Error: Datos de paciente no disponibles para generar la solicitud FH.';
        }

        if (datos.medicacion) return comunicacionMedicacion(datos);

        var text = '';
        text += getHeaderBlock(datos);
        text += getDiagnosisBlock(datos);
        text += getActivityBlock(datos);
        text += getComorbiditiesBlock(datos);
        text += getTreatmentBlock(datos);
        text += getPlanSelectionBlock(datos);
        text += getDecisionBlock(datos);
        text += getPrebiologicBlock(datos);
        text += getFooterBlock();

        return text;
    }

    /**
     * Muestra el texto en un modal para copia manual.
     * Usa HubTools.form.mostrarModalTexto como fallback.
     */
    function renderRequestModal(datos) {
        var texto = generateRequestText(datos);
        if (!texto) return false;
        var titulo = datos.medicacion ? 'Comunicación a Farmacia Hospitalaria · Copia manual'
            : 'Solicitud a Farmacia Hospitalaria - Copia Manual';
        var mensaje = 'No se pudo copiar automáticamente. Copie el texto manualmente:';

        if (typeof HubTools !== 'undefined' && HubTools.form && typeof HubTools.form.mostrarModalTexto === 'function') {
            HubTools.form.mostrarModalTexto(texto, titulo, mensaje);
            return true;
        }

        // Fallback: descargar como archivo .txt
        try {
            var timestamp = new Date().getTime();
            var cip = getCIP(datos);
            var filename = 'solicitud_FH_' + (cip || 'paciente') + '_' + timestamp + '.txt';
            var blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
            var url = URL.createObjectURL(blob);
            var link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(function() { URL.revokeObjectURL(url); }, 100);
            return true;
        } catch (e) {
            console.error('[pharmacyRequest] Error en fallback de descarga:', e);
            return false;
        }
    }

    /**
     * Copia el texto de solicitud FH al portapapeles.
     * Fallback: modal de copia manual o descarga .txt.
     *
     * @param {Object} datos - Datos del paciente y visita.
     * @returns {Promise} - Promise que se resuelve al copiar o mostrar modal.
     */
    function copyRequestToClipboard(datos) {
        var texto = generateRequestText(datos);

        if (!texto) {
            HubTools.utils?.mostrarNotificacion?.(
                'Revisa la selección de Farmacia. Marca Inicio, Switch o Notificar a FH en los medicamentos que quieras comunicar.', 'warning');
            return Promise.resolve(false);
        }

        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
            renderRequestModal(datos);
            return Promise.resolve(false);
        }

        return navigator.clipboard.writeText(texto).then(function() {
            console.log('[pharmacyRequest] Solicitud FH copiada al portapapeles.');
            if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
                HubTools.utils.mostrarNotificacion(datos.medicacion
                    ? 'Texto para Farmacia copiado al portapapeles. No se ha enviado.'
                    : 'Solicitud FH copiada al portapapeles.', 'success');
            }
            return true;
        }).catch(function(err) {
            console.warn('[pharmacyRequest] Fallo al copiar automáticamente:', err);
            renderRequestModal(datos);
            if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
                HubTools.utils.mostrarNotificacion('No se pudo copiar automáticamente. Se ha abierto el modal de copia manual.', 'info');
            }
            return false;
        });
    }

    // ── Exponer en HubTools ───────────────────────────────────────

    window.HubTools = window.HubTools || {};
    window.HubTools.pharmacy = window.HubTools.pharmacy || {};

    window.HubTools.pharmacy.formatoPrescripcion = formatoPrescripcion;
    window.HubTools.pharmacy.generateRequestText = generateRequestText;
    window.HubTools.pharmacy.copyRequestToClipboard = copyRequestToClipboard;
    window.HubTools.pharmacy.renderRequestModal = renderRequestModal;

    console.log('[pharmacyRequest] Módulo de solicitud FH inicializado. HubTools.pharmacy disponible.');
})();
