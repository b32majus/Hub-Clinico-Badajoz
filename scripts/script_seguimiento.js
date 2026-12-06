// =====================================
// Script Seguimiento - Patrón Clásico
// =====================================
// Coordinador que inicializa la página de seguimiento, pre-rellena datos y gestiona eventos.

function getLast(items) {
    return Array.isArray(items) && items.length ? items[items.length - 1] : null;
}

function normalizePathology(value) {
    if (typeof HubTools?.normalizer?.normalizePathology === 'function') {
        return HubTools.normalizer.normalizePathology(value);
    }
    return (value || '').toString().trim().toLowerCase();
}

function normalizeRecord(record, extra) {
    if (typeof HubTools?.normalizer?.normalizeRecord === 'function') {
        return HubTools.normalizer.normalizeRecord(record, extra);
    }
    return { ...(record || {}), ...(extra || {}) };
}

function extractManifestations(visit) {
    if (!visit) return [];
    const output = [];
    if (Array.isArray(visit.manifestacionesExtra)) {
        output.push(...visit.manifestacionesExtra);
    }
    if (visit.manifestacionesExtraarticulares && typeof visit.manifestacionesExtraarticulares === 'object') {
        Object.entries(visit.manifestacionesExtraarticulares).forEach(([key, value]) => {
            if ((value || '').toString().toUpperCase() === 'SI') {
                output.push(key);
            }
        });
    }
    const digestiva = visit.ExtraArticular_Digestiva ?? visit.extraArticularDigestiva;
    const uveitis = visit.ExtraArticular_Uveitis ?? visit.extraArticularUveitis;
    const psoriasis = visit.ExtraArticular_Psoriasis ?? visit.extraArticularPsoriasis;
    if ((digestiva || '').toString().toUpperCase() === 'SI') output.push('digestiva');
    if ((uveitis || '').toString().toUpperCase() === 'SI') output.push('uveitis');
    if ((psoriasis || '').toString().toUpperCase() === 'SI') output.push('psoriasis');
    return [...new Set(output)];
}

function extractComorbidities(visit) {
    if (!visit) return [];
    if (Array.isArray(visit.comorbilidades)) {
        return [...visit.comorbilidades];
    }
    if (visit.comorbilidades && typeof visit.comorbilidades === 'object') {
        return Object.keys(visit.comorbilidades).filter(key => {
            return (visit.comorbilidades[key] || '').toString().toUpperCase() === 'SI';
        });
    }

    const mapped = [];
    const map = [
        ['hta', visit.Comorbilidad_HTA ?? visit.comorbilidadHTA],
        ['dm', visit.Comorbilidad_DM ?? visit.comorbilidadDM],
        ['dlp', visit.Comorbilidad_DLP ?? visit.comorbilidadDLP],
        ['ecv', visit.Comorbilidad_ECV ?? visit.comorbilidadECV],
        ['gastritis', visit.Comorbilidad_Gastritis ?? visit.comorbilidadGastritis],
        ['obesidad', visit.Comorbilidad_Obesidad ?? visit.comorbilidadObesidad],
        ['osteoporosis', visit.Comorbilidad_Osteoporosis ?? visit.comorbilidadOsteoporosis],
        ['gota', visit.Comorbilidad_Gota ?? visit.comorbilidadGota]
    ];
    map.forEach(([key, value]) => {
        if ((value || '').toString().toUpperCase() === 'SI') {
            mapped.push(key);
        }
    });

    return mapped;
}

function getMockSeguimientoBundle(patientId) {
    if (typeof window.MockPatients?.getById !== 'function') {
        return null;
    }
    const mock = window.MockPatients.getById(patientId);
    if (!mock) {
        return null;
    }

    const visits = Array.isArray(mock.visits) ? [...mock.visits] : [];
    const normalizedVisits = visits
        .map(visit => normalizeRecord(visit))
        .sort((a, b) => new Date(b.fechaVisita) - new Date(a.fechaVisita));
    const latestVisit = normalizedVisits[0] || null;

    return {
        summary: {
            ...normalizeRecord(mock.summary, {
                diagnosticoPrimario: mock.summary.pathology || mock.summary.diagnosticoPrimario || ''
            }),
            idPaciente: mock.summary.idPaciente,
            nombrePaciente: mock.summary.nombre,
            diagnosticoPrimario: normalizePathology(mock.summary.pathology || mock.summary.diagnosticoPrimario || ''),
            tratamientoActual: mock.summary.tratamientoActual || latestVisit?.tratamientoActual || '',
            fechaInicioTratamiento: getLast(mock.treatmentHistory)?.startDate || '',
            hlaB27: latestVisit?.hlaB27 || 'no-analizado',
            fr: latestVisit?.fr || 'no-analizado',
            apcc: latestVisit?.apcc || 'no-analizado',
            ana: latestVisit?.ana || 'no-analizado',
            imc: latestVisit?.imc || ''
        },
        history: {
            allVisits: normalizedVisits,
            latestVisit: latestVisit,
            firstVisit: normalizedVisits[normalizedVisits.length - 1] || null,
            pathology: normalizePathology(mock.pathology || mock.summary.pathology || mock.summary.diagnosticoPrimario || ''),
            treatmentHistory: Array.isArray(mock.treatmentHistory) ? mock.treatmentHistory.slice() : []
        }
    };
}

// Reads a patient bundle through the published read port
// (`scripts/reuma_patient_read_port.js`). Read-only: it never writes appState or
// sessionStorage and never resolves by name/fármaco/posición. The legacy demo mock
// (K8) stays reachable ONLY through a real `not_found`; `unavailable` and `error`
// are returned as explicit, distinct states so the caller can fail closed.
async function readSeguimientoBundle(patientId) {
    const port = (typeof window.ReumaPatientReadPort?.getPort === 'function')
        ? window.ReumaPatientReadPort.getPort()
        : null;
    if (!port) {
        return { status: 'unavailable' };
    }

    let read;
    try {
        read = await port.readPatientBundle(patientId);
    } catch (error) {
        return { status: 'error', error_code: 'read_failed' };
    }

    if (read && read.status === 'ok' && read.patient) {
        return {
            status: 'ok',
            source: 'port',
            baseRecord: read.patient.record,
            historyData: read.patient.history
        };
    }

    if (read && read.status === 'not_found') {
        const mockBundle = getMockSeguimientoBundle(patientId);
        if (mockBundle) {
            return {
                status: 'ok',
                source: 'mock',
                baseRecord: mockBundle.summary,
                historyData: mockBundle.history
            };
        }
        return { status: 'not_found', reason: read.reason };
    }

    if (read && read.status === 'error') {
        return { status: 'error', error_code: read.error_code };
    }

    return { status: 'unavailable' };
}

function buildPrefillPayload({ patientId, history, baseRecord, patologiaParam, source }) {
    const normalizedBaseRecord = normalizeRecord(baseRecord);
    const latestVisit = normalizeRecord(history?.latestVisit || getLast(history?.allVisits));
    // RE-762 / D2: `#tratamientoActual` y su dato recopilado SOLO pueden provenir
    // de la clave física exacta `Tratamiento_Actual` (columna Excel retenida en el
    // spread del normalizador). El alias `tratamientoActual` del normalizador
    // promociona selectores de PLAN (Biologico/FAME/Sistemico) a tratamiento
    // actual: nunca usarlo como origen clínico. El literal exacto `No` se
    // conserva; vacío queda vacío. Tras D3 (#763): si hay nodo de última
    // visita, SU campo físico es la única fuente (aunque esté vacío: nunca
    // retroceder a filas antiguas para fabricar ACTUAL); sin visitas,
    // fail-closed al campo físico del registro base. `mockActual` se permite
    // exclusivamente en la rama demo `source:'mock'` del fallback `not_found`.
    const physicalFromRecord = (record) => {
        if (!record || !Object.prototype.hasOwnProperty.call(record, 'Tratamiento_Actual')) return '';
        const value = record.Tratamiento_Actual;
        return value === undefined || value === null ? '' : String(value);
    };
    const basePhysical = physicalFromRecord(baseRecord);
    const latestPhysical = physicalFromRecord(history?.latestVisit);
    const mockActual = source === 'mock' ? (baseRecord?.tratamientoActual ?? '') : '';
    const pathology = normalizePathology(patologiaParam || history?.pathology || normalizedBaseRecord.diagnosticoPrimario || normalizedBaseRecord.pathology);

    return {
        idPaciente: patientId,
        nombrePaciente: latestVisit?.nombrePaciente || normalizedBaseRecord.nombrePaciente || normalizedBaseRecord.nombre || '',
        diagnosticoPrimario: pathology,
        diagnosticoSecundario: normalizedBaseRecord.diagnosticoSecundario || '',
        hlaB27: latestVisit?.hlaB27 || normalizedBaseRecord.hlaB27 || 'no-analizado',
        fr: latestVisit?.fr || normalizedBaseRecord.fr || 'no-analizado',
        apcc: latestVisit?.apcc || normalizedBaseRecord.apcc || 'no-analizado',
        ana: latestVisit?.ana || normalizedBaseRecord.ana || 'no-analizado',
        // D3 (#763): la visita más reciente es la única fuente del ACTUAL
        // documentado; con `history.latestVisit` presente, su campo físico
        // manda aunque esté vacío (la presencia del nodo de visita, no el
        // truthiness del valor, determina la fuente).
        tratamientoActual: source === 'mock'
            ? (mockActual || latestPhysical || '')
            : (history?.latestVisit ? latestPhysical : basePhysical),
        // T22-02-C2: `Fecha_Inicio_Tratamiento` es una fecha de inicio
        // histórica APORTADA, no una fecha de visita (spec story 4). D3
        // (#763): la fecha pertenece a la MISMA fila física seleccionada
        // como tratamiento; `No` no acredita fecha activa aunque la fila
        // traiga una contradictoria; sin fecha física válida el campo queda
        // en blanco — nunca la salida manufacturada de
        // extractTreatmentHistory() (startDate = fecha de visita), ni la
        // fecha de visita, ni hoy. La conversión de representación sigue
        // siendo exclusivamente `toIsoDateInputValue()` en la copia UI.
        fechaInicioTratamiento: source === 'mock'
            ? (normalizedBaseRecord.fechaInicioTratamiento || '')
            : (history?.latestVisit
                ? ((history.latestVisit.Tratamiento_Actual === 'No' || !latestPhysical)
                    ? ''
                    : (history.latestVisit.Fecha_Inicio_Tratamiento || ''))
                : ((basePhysical && basePhysical !== 'No')
                    ? (baseRecord?.Fecha_Inicio_Tratamiento || '')
                    : '')),
        comorbilidades: extractComorbidities(latestVisit),
        manifestacionesExtra: extractManifestations(latestVisit),
        peso: latestVisit?.peso || normalizedBaseRecord.peso || '',
        talla: latestVisit?.talla || normalizedBaseRecord.talla || '',
        imc: latestVisit?.imc || normalizedBaseRecord.imc || '',
        sexoPaciente: latestVisit?.sexoPaciente || normalizedBaseRecord.sexoPaciente || '',
        fechaNacimiento: latestVisit?.fechaNacimiento || normalizedBaseRecord.fechaNacimiento || '',
        // Estado prebiológico por bloques (#445): sólo valores explícitos del
        // registro; el detalle legacy no produce ningún estado.
        estadoPrebiologicoAnalitica: latestVisit?.Estado_Prebiologico_Analitica || latestVisit?.estadoPrebiologicoAnalitica || '',
        estadoPrebiologicoMedicinaPreventiva: latestVisit?.Estado_Prebiologico_Medicina_Preventiva || latestVisit?.estadoPrebiologicoMedicinaPreventiva || ''
    };
}

// T22-G2-C2: conversión ESTRICTA de representación de fecha para controles
// `<input type="date">` (valor HTML obligatorio `YYYY-MM-DD`), sólo en la
// copia dirigida a la UI — el payload documental de buildPrefillPayload()
// sigue devolviendo el valor verbatim (testigo de migración). Reglas:
//   - ISO `YYYY-MM-DD` válido y gregoriano => sin modificación.
//   - `DD/MM/YYYY` estrictamente válido (día primero, calendario gregoriano
//     con bisiestos) => `YYYY-MM-DD` equivalente (10/01/2026 => 2026-01-10).
//   - Fecha imposible (31/02/2026), fuera de formato (2026/01/10, 10-01-2026,
//     texto) o ausente => ''. NUNCA se corrige a otro día: sin Date.parse()
//     permisivo, sin `new Date()` por defecto, sin fecha de visita ni fecha
//     manufacturada. La conversión de representación no crea eventos
//     terapéuticos ni validación.
function isGregorianCalendarDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
    if (month < 1 || month > 12 || day < 1) return false;
    const leapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day <= daysInMonth[month - 1];
}

function toIsoDateInputValue(value) {
    if (typeof value !== 'string') return '';
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (isoMatch) {
        const year = Number(isoMatch[1]);
        const month = Number(isoMatch[2]);
        const day = Number(isoMatch[3]);
        return isGregorianCalendarDate(year, month, day) ? value : '';
    }
    const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (dmyMatch) {
        const day = Number(dmyMatch[1]);
        const month = Number(dmyMatch[2]);
        const year = Number(dmyMatch[3]);
        return isGregorianCalendarDate(year, month, day) ? `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}` : '';
    }
    return '';
}

function getHubModule(path, required = true) {
    const value = path.split('.').reduce((acc, key) => acc && acc[key], typeof HubTools !== 'undefined' ? HubTools : undefined);
    if (!value && required) {
        const message = 'Módulo no disponible: ' + path + '. Recargue la página.';
        console.error(message);
        HubTools?.utils?.mostrarNotificacion?.(message, 'error');
    }
    return value;
}

document.addEventListener('DOMContentLoaded', async () => {
    if (typeof HubTools === 'undefined') {
        console.error('❌ HubTools no disponible. Asegúrate de cargar hubTools.js primero.');
        return;
    }

    try {

    console.log('✅ Iniciando script de Seguimiento (coordinador)...');
    const dataModule = getHubModule('data');
    const homunculusModule = getHubModule('homunculus');
    const formModule = getHubModule('form');
    if (!dataModule || !homunculusModule || !formModule) {
        return;
    }

    dataModule.initDatabaseFromStorage?.();
    homunculusModule.initHomunculus?.();
    formModule.inicializarCollapsibles?.();
    formModule.initScoreWiring?.();

    // --- TRATAMIENTOS: eventos de dosis y añadir línea ---
    // Los campos de fármaco se buscan contra el catálogo farmacológico publicado
    // mediante modules/drugAutocomplete.js (HubTools.catalog).
    if (typeof HubTools !== 'undefined' && HubTools.form && typeof HubTools.form.inicializarEventosTratamientos === 'function') {
        HubTools.form.inicializarEventosTratamientos();
        console.log('✅ Eventos de tratamientos (activación/añadir) inicializados en seguimiento');
    }

    // Paciente actual (#940): la dirección nunca lleva el CIP; se resuelve
    // una vez por carga desde HubTools.currentPatient.
    const current = HubTools.currentPatient.resolveOnLoad();
    const patientId = current ? current.id : null;
    const patologiaParam = (current && current.patologia || '').toLowerCase();

    if (patientId) {

        const outcome = await readSeguimientoBundle(patientId);

        if (outcome.status === 'unavailable' || outcome.status === 'error') {
            // Fail visibly and safely: an unavailable or failed read is never a demo
            // patient and never becomes a fabricated prefill.
            const failClosed = outcome.status === 'error'
                ? 'No se pudo consultar los datos del paciente. Inténtalo de nuevo.'
                : 'No hay datos cargados. Carga el Excel para consultar pacientes.';
            console.error('[Seguimiento] ' + failClosed);
            HubTools.utils?.mostrarNotificacion?.(failClosed, 'error');
            const idInput = document.getElementById('idPaciente');
            if (idInput) {
                idInput.value = patientId;
            }
            if (patologiaParam) {
                HubTools.form.adaptarFormulario(patologiaParam);
            }
        } else if (outcome.status === 'not_found') {
            // Real `not_found` from the read port with no demo mock: the queried CIP
            // stays identified/readonly, but no patient identity is fabricated and
            // the name becomes manually editable (unlock lives ONLY here, never
            // globally and never on ok/unavailable/error outcomes).
            const idInput = document.getElementById('idPaciente');
            if (idInput) {
                idInput.value = patientId;
                idInput.setAttribute('readonly', 'readonly');
            }
            const nombreInput = document.getElementById('nombrePaciente');
            if (nombreInput) {
                nombreInput.value = '';
                nombreInput.removeAttribute('readonly');
            }
            // T22-02: the preexisting-treatment baseline fields become manually
            // editable ONLY in this real `not_found` branch. Both stay OPTIONAL:
            // they are cleared and never auto-completed with the visit date,
            // today's date, a catalog drug, a dose, a schedule or any inferred
            // value; `#fechaInicioTratamiento` is a historical start date supplied
            // by the professional, not a visit date. Filling them creates NO
            // therapeutic event and no validation.
            const tratamientoInput = document.getElementById('tratamientoActual');
            if (tratamientoInput) {
                tratamientoInput.value = '';
                tratamientoInput.removeAttribute('readonly');
            }
            const fechaInicioInput = document.getElementById('fechaInicioTratamiento');
            if (fechaInicioInput) {
                fechaInicioInput.value = '';
                fechaInicioInput.removeAttribute('readonly');
            }
            if (patologiaParam) {
                HubTools.form.adaptarFormulario(patologiaParam);
            }
        } else {
            const prefillPayload = buildPrefillPayload({
                patientId,
                history: outcome.historyData,
                baseRecord: outcome.baseRecord,
                patologiaParam,
                source: outcome.source
            });

            if (prefillPayload && prefillPayload.idPaciente) {
                // T22-G2-C2: la conversión de representación vive SOLO en esta
                // copia dirigida a la UI (el `<input type="date">` exige
                // `YYYY-MM-DD`); `prefillPayload` documental no se muta y
                // sigue siendo el testigo verbatim del Read Port.
                const uiPrefillPayload = {
                    ...prefillPayload,
                    fechaInicioTratamiento: toIsoDateInputValue(prefillPayload.fechaInicioTratamiento)
                };
                HubTools.form.prefillSeguimientoForm(uiPrefillPayload);
                var pathologyForForm = patologiaParam || prefillPayload.diagnosticoPrimario;
                if (pathologyForForm) {
                    HubTools.form.adaptarFormulario(pathologyForForm);
                }
                renderPrebiologicBadge(prefillPayload.idPaciente, prefillPayload);
            } else {
                console.warn(`⚠️ No se pudo pre-rellenar el formulario del paciente`);
                const idInput = document.getElementById('idPaciente');
                if (idInput) {
                    idInput.value = patientId;
                }
                if (patologiaParam) {
                    HubTools.form.adaptarFormulario(patologiaParam);
                }
            }
        }
    }

    // --- EVENTOS DE UI ---
    const diagnosticoSelect = document.getElementById('diagnosticoPrimario');
    diagnosticoSelect?.addEventListener('change', () => {
        HubTools.form.adaptarFormulario(diagnosticoSelect.value);
    });

    document.querySelectorAll('.biomarker-badge').forEach(btn => {
        btn.addEventListener('click', function () {
            let group;
            if (this.classList.contains('hla-btn')) group = '.hla-btn';
            else if (this.classList.contains('fr-btn')) group = '.fr-btn';
            else if (this.classList.contains('apcc-btn')) group = '.apcc-btn';
            else if (this.classList.contains('ana-btn')) group = '.ana-btn';
            else return;

            this.closest('.biomarker-card').querySelectorAll(group).forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });

    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            this.classList.toggle('active');
        });
    });

    document.querySelectorAll('.toxic-item input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', function () {
            const detailsInput = this.closest('.toxic-item').querySelector('.toxic-details');
            if (detailsInput) {
                detailsInput.disabled = !this.checked;
                if (!this.checked) {
                    detailsInput.value = '';
                }
            }
        });
    });

    const pesoInput = document.getElementById('peso');
    const tallaInput = document.getElementById('talla');
    const imcInput = document.getElementById('imc');
    if (pesoInput && tallaInput && imcInput) {
        const calcularIMC = () => {
            const peso = parseFloat(pesoInput.value);
            const talla = parseFloat(tallaInput.value);
            if (peso > 0 && talla > 0) {
                const imc = HubTools.utils.calcularIMC(peso, talla);
                imcInput.value = imc !== null ? imc.toFixed(1) : '';
            } else {
                imcInput.value = '';
            }
        };
        pesoInput.addEventListener('input', calcularIMC);
        tallaInput.addEventListener('input', calcularIMC);
    }

    // ==========================================
    // BOTONES CAMBIAR TRATAMIENTO
    // ==========================================
    const btnContinuarTratamiento = document.getElementById('btnContinuarTratamiento');
    const btnCambiarTratamiento = document.getElementById('btnCambiarTratamiento');

    if (btnContinuarTratamiento && btnCambiarTratamiento) {
        btnContinuarTratamiento.addEventListener('click', function () {
            // Activar botón seleccionado
            btnContinuarTratamiento.classList.add('active');
            btnCambiarTratamiento.classList.remove('active');

            // Mostrar sección correspondiente
            if (HubTools.form.mostrarContinuar) {
                HubTools.form.mostrarContinuar();
            }

            console.log('✓ Modo: Continuar tratamiento');
        });

        btnCambiarTratamiento.addEventListener('click', function () {
            // Activar botón seleccionado
            btnCambiarTratamiento.classList.add('active');
            btnContinuarTratamiento.classList.remove('active');

            // Mostrar sección correspondiente
            if (HubTools.form.mostrarCambio) {
                HubTools.form.mostrarCambio();
            }

            console.log('✓ Modo: Cambiar tratamiento');
        });

        console.log('✓ Event listeners para botones de tratamiento inicializados');
    } else {
        console.warn('⚠ Botones de tratamiento no encontrados');
    }

    const btnExportTxt = document.getElementById('btnExportarTXT');



    if (btnExportTxt) {

        btnExportTxt.addEventListener('click', () => {

            console.log('🔄 === INICIANDO EXPORTACIÓN TXT (SEGUIMIENTO) ===');

            console.log('📊 Estado de HubTools:', {

                disponible: typeof HubTools !== 'undefined',

                form: typeof HubTools?.form !== 'undefined',

                export: typeof HubTools?.export !== 'undefined',

                utils: typeof HubTools?.utils !== 'undefined'

            });



            try {

                const errores = HubTools.form.validarFormularioSeguimiento(); // Use seguimiento validation

                console.log('📋 Resultado validación (seguimiento):', errores);



                if (errores.length === 0) {

                    console.log('✓ Formulario válido, recopilando datos...');



                    if (typeof HubTools?.form?.recopilarDatosFormularioSeguimiento !== 'function') {

                        console.error('❌ HubTools.form.recopilarDatosFormularioSeguimiento no disponible');

                        HubTools.utils?.mostrarNotificacion?.('Error: función de recopilación no disponible', 'error');

                        return;

                    }



                    if (typeof HubTools?.export?.exportarTXT !== 'function') {

                        console.error('❌ HubTools.export.exportarTXT no disponible');

                        HubTools.utils?.mostrarNotificacion?.('Error: función de exportación no disponible', 'error');

                        return;

                    }



                    const datos = HubTools.form.recopilarDatosFormularioSeguimiento(); // Use seguimiento data collection

                    console.log('📊 Datos recopilados (seguimiento):', datos);



                    console.log('📤 Iniciando exportación TXT...');

                    HubTools.export.exportarTXT(datos);

                } else {

                    console.warn('⚠ Errores de validación (seguimiento):', errores);

                    HubTools.utils?.mostrarNotificacion?.(`Faltan campos obligatorios: ${errores.join(', ')}`, 'error');

                }

            } catch (error) {

                console.error('❌ Error capturado en exportación TXT (seguimiento):', error);

                console.error('Stack trace:', error.stack);

                HubTools.utils?.mostrarNotificacion?.(`Error al exportar: ${error.message}`, 'error');

            }

        });

    }



    // --- EVENTO: Botón Estructurar CSV ---

    const btnExportCsv = document.getElementById('btnEstructurarCSV');

    if (btnExportCsv) {

        btnExportCsv.addEventListener('click', () => {
            console.log('🔄 === INICIANDO EXPORTACIÓN CSV (SEGUIMIENTO) ===');
            console.log('📊 Estado de HubTools:', {
                disponible: typeof HubTools !== 'undefined',
                form: typeof HubTools?.form !== 'undefined',
                export: typeof HubTools?.export !== 'undefined',
                utils: typeof HubTools?.utils !== 'undefined'
            });

            try {
                const errores = HubTools.form.validarFormularioSeguimiento();
                console.log('📋 Resultado validación (seguimiento):', errores);

                if (errores.length === 0) {
                    console.log('✓ Formulario válido, recopilando datos...');

                    // Ruta cutover F5.4C (#464): acto de visita → adapter → transporte.
                    if (typeof HubTools?.form?.recopilarDatosFormularioSeguimiento !== 'function') {
                        console.error('Error al exportar CSV: HubTools.form.recopilarDatosFormularioSeguimiento no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: función de recopilación no disponible', 'error');
                        return;
                    }

                    if (typeof HubTools?.reumaActContract?.createVisitAct !== 'function') {
                        console.error('Error al exportar CSV: contrato de acto de visita no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: contrato de acto de visita no disponible', 'error');
                        return;
                    }

                    if (typeof HubTools?.reumaLegacyExportAdapter?.projectVisitAct497 !== 'function') {
                        console.error('Error al exportar CSV: adaptador de exportación no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: adaptador de exportación no disponible', 'error');
                        return;
                    }

                    if (typeof HubTools?.export?.exportarAct497 !== 'function') {
                        console.error('Error al exportar CSV: transporte CSV no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: transporte CSV no disponible', 'error');
                        return;
                    }

                    const datos = HubTools.form.recopilarDatosFormularioSeguimiento();
                    console.log('📊 Datos recopilados (seguimiento):', datos);

                    const diagnostico = document.getElementById('diagnosticoPrimario').value;
                    console.log('🔍 Diagnóstico seleccionado:', diagnostico);

                    console.log('📤 Iniciando exportación CSV...');
                    const act = HubTools.reumaActContract.createVisitAct({
                        kind: 'seguimiento',
                        patientRef: datos.idPaciente,
                        pathology: diagnostico,
                        payload: datos
                    });
                    if (!act || act.ok !== true) {
                        HubTools.utils?.mostrarNotificacion?.('Exportación CSV bloqueada: acto de visita inválido', 'error');
                        return;
                    }

                    const proyeccion = HubTools.reumaLegacyExportAdapter.projectVisitAct497(act);
                    if (!proyeccion || proyeccion.ok !== true) {
                        HubTools.utils?.mostrarNotificacion?.('Exportación CSV bloqueada en la frontera de compatibilidad', 'error');
                        return;
                    }

                    HubTools.export.exportarAct497(proyeccion, datos);
                } else {
                    console.warn('⚠ Errores de validación encontrados (seguimiento)');
                    HubTools.utils?.mostrarNotificacion?.(`Faltan campos obligatorios: ${errores.join(', ')}`, 'error');
                }
            } catch (error) {
                console.error('Error al exportar CSV:', error);
                HubTools.utils?.mostrarNotificacion?.(`Error al exportar CSV: ${error.message}`, 'error');
            }
        });

    }

    // Botón de Solicitud FH
    const btnSolicitudFH = document.getElementById('btnSolicitudFH');
    if (btnSolicitudFH) {
        btnSolicitudFH.addEventListener('click', function() {
            console.log('🔄 === GENERANDO SOLICITUD FH (SEGUIMIENTO) ===');

            try {
                const errores = HubTools.form.validarFormularioSeguimiento();

                if (errores.length === 0) {
                    if (typeof HubTools?.form?.recopilarDatosFormularioSeguimiento !== 'function') {
                        console.error('❌ HubTools.form.recopilarDatosFormularioSeguimiento no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: función de recopilación no disponible', 'error');
                        return;
                    }

                    const datos = HubTools.form.recopilarDatosFormularioSeguimiento();
                    console.log('📊 Datos recopilados para FH:', datos);

                    // T22-02-C: los datos de tratamiento actual son captura de línea base y
                    // NO forman parte del contrato publicado del artefacto FH. Se pasa una
                    // COPIA sin esas claves; `datos` no se muta (baseline/TXT/CSV intactos).
                    const datosFH = Object.assign({}, datos);
                    delete datosFH.tratamientoActual;
                    delete datosFH.fechaInicioTratamiento;

                    if (typeof HubTools?.pharmacy?.copyRequestToClipboard === 'function') {
                        HubTools.pharmacy.copyRequestToClipboard(datosFH);
                    } else {
                        console.error('❌ HubTools.pharmacy.copyRequestToClipboard no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Módulo de solicitud FH no disponible.', 'error');
                    }
                } else {
                    console.warn('⚠ Errores de validación:', errores);
                    HubTools.utils?.mostrarNotificacion?.(`Faltan campos obligatorios: ${errores.join(', ')}`, 'error');
                }
            } catch (error) {
                console.error('❌ Error al generar solicitud FH:', error);
                HubTools.utils?.mostrarNotificacion?.(`Error al generar solicitud FH: ${error.message}`, 'error');
            }
        });
    }

    // Formulario listo (#1076): el borrador se restaura tras el prefill (también sin paciente).
    document.dispatchEvent(new CustomEvent('nx-formulario-listo'));

    console.log('✅ Seguimiento inicializado correctamente');
    } catch (error) {
        console.error('❌ Error durante la inicialización de la página:', error);
        HubTools?.utils?.mostrarNotificacion?.('Error de inicialización. Recargue la página.', 'error');
    }
});

function renderPrebiologicBadge(cip, visitData) {
    var container = document.getElementById('prebiologicBadgeContainer');
    if (!container) return;

    if (!cip) {
        container.style.display = 'none';
        container.innerHTML = '';
        return;
    }

    var badgeHTML = '';
    if (typeof HubTools.prebiologic.getBadgeHTML === 'function') {
        badgeHTML = HubTools.prebiologic.getBadgeHTML(cip, visitData || {});
    }

    if (badgeHTML) {
        container.innerHTML = badgeHTML;
        container.style.display = '';
    } else {
        container.style.display = 'none';
        container.innerHTML = '';
    }
}

// Nuevo Paciente: olvida al paciente actual (y su borrador, ligado a él) antes de volver a la portada.
document.addEventListener("DOMContentLoaded", function () {
    var boton = document.getElementById("btnNuevoPaciente");
    if (!boton) return;
    boton.addEventListener("click", function () {
        if (window.HubTools && HubTools.currentPatient && typeof HubTools.currentPatient.clear === "function") {
            HubTools.currentPatient.clear();
        }
        window.location.href = "reuma_index.html";
    });
});
