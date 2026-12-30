'use strict';

// ============================================
// DASHBOARD DE PACIENTE INDIVIDUAL - PREMIUM
// Hub Clínico Reumatología v2.0
// ============================================

window.patientHistory = null;
window.patientSummary = null;
window.currentPathology = null;
window.activityChartInstance = null;
window.proChartInstance = null;

// Variables para la tabla de visitas
let visitsTableState = {
    currentPage: 1,
    pageSize: 5,
    sortColumn: 'fecha',
    sortDirection: 'desc',
    data: []
};

// REU-09.5. Las visitas del libro se muestran desde las prescripciones del acto elegido.
let dashboardTreatmentSource = 'read';

// Los colores de los gráficos salen de los tokens (--nx-*): el canvas de Chart.js
// no lee var(), así que se resuelven aquí al cargar (H-24).
function nxColor(nombre, alfa) {
    if (typeof getComputedStyle !== 'function' || typeof document === 'undefined' || !document.documentElement) return '';
    const v = getComputedStyle(document.documentElement).getPropertyValue('--nx-color-' + nombre).trim();
    const m = /^#([0-9a-f]{6})$/i.exec(v);
    if (alfa === undefined || !m) return v;
    const n = parseInt(m[1], 16);
    return 'rgba(' + (n >> 16) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + alfa + ')';
}

// Colores consistentes con el sistema de diseño (tokens --nx-*)
const COLORS = {
    remission: nxColor('actividad-1'),
    lowActivity: nxColor('actividad-2'),
    moderate: nxColor('actividad-3'),
    highActivity: nxColor('actividad-4'),
    biologic: nxColor('serie-2'),
    primary: nxColor('serie-1'),
    secondary: nxColor('texto-suave')
};

function normalizePathology(value) {
    if (typeof HubTools?.normalizer?.normalizePathology === 'function') {
        return HubTools.normalizer.normalizePathology(value);
    }
    return (value || '').toString().trim().toLowerCase();
}

function parseStrictNumber(value) {
    if (value === undefined || value === null || value === '') return null;
    const raw = typeof value === 'string' ? value.trim().replace(',', '.') : value;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
}

function normalizeRecord(record, extra) {
    if (typeof HubTools?.normalizer?.normalizeRecord === 'function') {
        return HubTools.normalizer.normalizeRecord(record, extra);
    }
    return { ...(record || {}), ...(extra || {}) };
}

function isARPathology() {
    return (window.currentPathology || '').toLowerCase() === 'ar';
}

function isAPSPathology() {
    return (window.currentPathology || '').toLowerCase() === 'aps';
}

function isLESPathology() {
    return (window.currentPathology || '').toLowerCase() === 'les';
}

function isSjogrenPathology() {
    return (window.currentPathology || '').toLowerCase() === 'sjogren';
}

function getARPrimaryMetric(visit) {
    const das28Crp = parseStrictNumber(getVisitMetric(visit, 'das28Crp'));
    if (das28Crp !== null) return das28Crp;

    const das28Esr = parseStrictNumber(getVisitMetric(visit, 'das28Esr'));
    if (das28Esr !== null) return das28Esr;

    return null;
}

function getARSecondaryMetric(visit) {
    const cdai = parseStrictNumber(getVisitMetric(visit, 'cdai'));
    if (cdai !== null) return cdai;

    const sdai = parseStrictNumber(getVisitMetric(visit, 'sdai'));
    if (sdai !== null) return sdai;

    return null;
}

function configureDashboardMetricLabels() {
    const primaryKpiLabel = document.getElementById('kpiPrimaryMetricLabel');
    const secondaryKpiLabel = document.getElementById('kpiSecondaryMetricLabel');
    const primaryTableHeader = document.getElementById('visitsTablePrimaryHeader');
    const secondaryTableHeader = document.getElementById('visitsTableSecondaryHeader');

    const isAR = isARPathology();
    const isLES = (window.currentPathology || '').toLowerCase() === 'les';
    const isSJOGREN = (window.currentPathology || '').toLowerCase() === 'sjogren';
    const isAPS = (window.currentPathology || '').toLowerCase() === 'aps';
    let primaryLabel, secondaryLabel;
    if (isSJOGREN) {
        primaryLabel = 'ESSPRI';
        secondaryLabel = 'ESSDAI';
    } else if (isLES) {
        primaryLabel = 'SLEDAI-2K';
        secondaryLabel = 'SLICC/ACR SDI';
    } else if (isAR) {
        primaryLabel = 'DAS28';
        secondaryLabel = 'CDAI/SDAI';
    } else if (isAPS) {
        primaryLabel = 'DAPSA/RAPID3/HAQ';
        secondaryLabel = 'PASI/LEI/BSA';
    } else {
        primaryLabel = 'BASDAI';
        secondaryLabel = 'ASDAS';
    }

    if (primaryKpiLabel) primaryKpiLabel.textContent = primaryLabel;
    if (secondaryKpiLabel) secondaryKpiLabel.textContent = secondaryLabel;
    if (primaryTableHeader) primaryTableHeader.innerHTML = `${primaryLabel} <i class="fas fa-sort"></i>`;
    if (secondaryTableHeader) secondaryTableHeader.innerHTML = `${secondaryLabel} <i class="fas fa-sort"></i>`;
}
// Frozen fail-closed dashboard copies (PART 5).
const PENDING_BUNDLE = 'Cargando datos del paciente…';
const FAIL_CLOSED_UNAVAILABLE = 'No hay datos cargados. Carga el Excel para consultar pacientes.';
const FAIL_CLOSED_ERROR = 'No se pudo consultar los pacientes. Inténtalo de nuevo.';

document.addEventListener('DOMContentLoaded', async () => {
    const patientId = getPatientIdFromURL();

    if (!patientId) {
        showEmptyState('Busca un paciente para cargar su cuadro de mando.');
        return;
    }

    showEmptyState(PENDING_BUNDLE);

    const outcome = await loadPatientBundle(patientId);
    if (outcome.status !== 'ok' || !outcome.bundle) {
        if (outcome.status === 'cancelled') {
            showEmptyState('Selecciona una visita para ver el panel.');
        } else if (outcome.status === 'not_found') {
            showEmptyState(`No se encontró información para el ID ${patientId}.`);
        } else if (outcome.status === 'error') {
            showEmptyState(FAIL_CLOSED_ERROR);
        } else {
            showEmptyState(FAIL_CLOSED_UNAVAILABLE);
        }
        return;
    }

    const bundle = outcome.bundle;
    window.patientSummary = bundle.summary;
    window.patientHistory = bundle.history;
    window.currentPathology = (window.patientHistory.pathology || window.patientSummary.diagnosticoPrimario || 'espa').toLowerCase();

    populateDashboard();
    attachDashboardActions(patientId);
});

function attachDashboardActions(patientId) {
    // Botón de registrar seguimiento (#940): la dirección nunca lleva el CIP;
    // el paciente actual viaja en HubTools.currentPatient.
    const btnSeguimiento = document.getElementById('btnSeguimiento');
    if (btnSeguimiento) {
        const pathology = window.currentPathology || 'espa';
        btnSeguimiento.href = 'seguimiento.html';
        btnSeguimiento.addEventListener('click', (event) => {
            event.preventDefault();
            HubTools.currentPatient.goTo('seguimiento.html', patientId, pathology);
        });
    }

    // Botón de exportar visitas
    const exportBtn = document.getElementById('exportVisitsBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportVisitsToCSV);
    }

    // Botón de Solicitud FH
    const btnSolicitudFH = document.getElementById('btnSolicitudFH');
    if (btnSolicitudFH) {
        btnSolicitudFH.addEventListener('click', function() {
            var summary = window.patientSummary || {};
            var latestVisit = (window.patientHistory && window.patientHistory.latestVisit) ? normalizeRecord(window.patientHistory.latestVisit) : {};

            // Construir objeto datos: spread completo para no perder campos,
            // luego override con aliases y campos mínimos normalizados.
            // Train 25 F1 (procedencia del actual para ESTE payload
            // exclusivamente): el camelCase tratamientoActual puede ser un
            // alias sintetizado por el normalizador desde
            // Biologico/FAME/Sistemico ANTES del Read Port, así que no es un
            // testigo verificable de tratamiento activo y NO se promueve a
            // dato explícito. Sólo la columna física Tratamiento_Actual que
            // el spread del registro conserva acredita el actual consignado;
            // si no existe, se consigna vacío (el generador mantiene su
            // placeholder y nunca eleva el plan a activo). Las fuentes de
            // plan/selección siguen fluyendo íntegras en el spread, también
            // cuando su texto coincide con el actual.
            var datos = {
                ...latestVisit,
                ...summary,
                cip: summary.cip || latestVisit.cip || summary.idPaciente || latestVisit.idPaciente || latestVisit.CIP || '',
                idPaciente: summary.idPaciente || latestVisit.idPaciente || latestVisit.ID_Paciente || latestVisit.CIP || '',
                nombrePaciente: summary.nombre || summary.nombrePaciente || latestVisit.nombrePaciente || latestVisit.Nombre_Paciente || '',
                diagnosticoPrimario: summary.diagnosticoPrimario || latestVisit.diagnosticoPrimario || latestVisit.Diagnostico_Principal || window.currentPathology || '',
                diagnosticoSecundario: summary.diagnosticoSecundario || latestVisit.diagnosticoSecundario || latestVisit.Diagnostico_Secundario || '',
                tratamientoActual: latestVisit.Tratamiento_Actual || ''
            };

            if (typeof HubTools !== 'undefined' && HubTools.pharmacy && typeof HubTools.pharmacy.copyRequestToClipboard === 'function') {
                HubTools.pharmacy.copyRequestToClipboard(datos);
            } else {
                console.error('[Dashboard] HubTools.pharmacy.copyRequestToClipboard no disponible');
                if (typeof HubTools !== 'undefined' && HubTools.utils && typeof HubTools.utils.mostrarNotificacion === 'function') {
                    HubTools.utils.mostrarNotificacion('Módulo de solicitud FH no disponible.', 'error');
                }
            }
        });
    }

    // Ordenamiento de tabla
    initTableSorting();
}

// Paciente actual del panel (#940): se resuelve UNA vez por carga y el
// mismo valor (id o null) se reutiliza en el resto de lecturas.
let resolvedCurrentPatient = null;
let currentPatientResolveAttempted = false;

function getPatientIdFromURL() {
    if (!currentPatientResolveAttempted) {
        currentPatientResolveAttempted = true;
        resolvedCurrentPatient = HubTools.currentPatient.resolveOnLoad();
    }
    return (resolvedCurrentPatient && resolvedCurrentPatient.id) || null;
}

async function loadPatientBundle(patientId) {
    // The Reuma read port owns the unavailable vs not_found split; this consumer only maps
    // the closed result set into the dashboard's presentation contract.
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
        const history = read.patient.history;
        // Reutilizar la selección confirmada en Vista rápida. Un acceso directo
        // con empate solicita la misma elección antes de pintar el Panel.
        const seleccion = history?.allVisits?.some(f => f.Acto_ID)
            ? await consultaVisita.precargar(patientId, history) : history;
        if (!seleccion) return { status: 'cancelled' };
        const referencia = seleccion.latestVisit?.Acto_ID ? seleccion.latestVisit : read.patient.record;
        const bundle = buildBundleFromRead(patientId, referencia, seleccion);
        if (bundle) {
            console.log(' Datos obtenidos desde HubTools / Excel');
            return { status: 'ok', bundle };
        }
    }

    if (read && read.status === 'not_found') {
        // The legacy fallback surface stays reachable exactly where it was: a real read that
        // returned not_found may still try the (dormant) mock, while unavailable/error never do.
        const mockBundle = loadFromMock(patientId);
        if (mockBundle) {
            console.log(' Datos obtenidos desde MockPatients');
            return { status: 'ok', bundle: mockBundle };
        }
        console.warn(' No se encontraron datos ni en HubTools ni en MockPatients');
        return { status: 'not_found', reason: read.reason };
    }

    if (read && read.status === 'error') {
        return { status: 'error', error_code: read.error_code };
    }

    return { status: 'unavailable' };
}

// Maps a port read result ({ record, history }) into the dashboard summary/history
// contract, preserving the legacy normalization exactly. The port owns fetching and DTO
// isolation; this function owns presentation mapping only.
function buildBundleFromRead(patientId, record, history) {
    if (!record || !history || !Array.isArray(history.allVisits) || history.allVisits.length === 0) {
        return null;
    }

    dashboardTreatmentSource = 'read';

    const normalizedRecord = normalizeRecord(record);
    const normalizedVisits = history.allVisits.map(visit => normalizeRecord(visit));
    const latestVisit = history.latestVisit ? normalizeRecord(history.latestVisit) : (normalizedVisits[0] || null);
    const firstVisit = history.firstVisit ? normalizeRecord(history.firstVisit) : (normalizedVisits[normalizedVisits.length - 1] || null);
    const pathology = normalizePathology(history.pathology || normalizedRecord.diagnosticoPrimario);

    const summary = {
        idPaciente: normalizedRecord.idPaciente || patientId,
        nombre: normalizedRecord.nombrePaciente || record.Nombre || record.nombre || 'Paciente',
        sexoPaciente: normalizedRecord.sexoPaciente || latestVisit?.sexoPaciente || '',
        diagnosticoPrimario: pathology,
        diagnostico: record.Diagnostico_Principal || record.diagnostico || getPathologyLabel(pathology),
        prescripciones: resumenPrescripcionesDelActo(latestVisit, window.R17Historia?.activa() ? R17Historia.dia() : undefined),
        ultimaVisita: getVisitDate(latestVisit || history.latestVisit),
        fechaNacimiento: normalizedRecord.fechaNacimiento || latestVisit?.fechaNacimiento || ''
    };

    const builtHistory = {
        ...history,
        allVisits: normalizedVisits,
        treatmentHistory: window.R17Historia?.activa() ? R17Historia.cronologia(latestVisit) : history.treatmentHistory,
        latestVisit: latestVisit || history.latestVisit,
        firstVisit: firstVisit || history.firstVisit,
        pathology: pathology || history.pathology || ''
    };

    return { summary, history: builtHistory };
}

function loadFromMock(patientId) {
    if (typeof window.MockPatients.getById !== 'function') {
        return null;
    }

    const bundle = window.MockPatients.getById(patientId);
    if (!bundle) {
        return null;
    }

    // Train 27: this bundle is authored demo data (MockPatients owns its
    // camelCase summary and its treatmentHistory date semantics), so
    // presentation keeps the legacy mock mapping below.
    dashboardTreatmentSource = 'mock';

    const sortedVisits = [...(bundle.visits || [])]
        .map(visit => normalizeRecord(visit))
        .sort((a, b) => new Date(getVisitDate(a)) - new Date(getVisitDate(b)));

    const history = {
        allVisits: sortedVisits,
        latestVisit: sortedVisits[sortedVisits.length - 1] || null,
        firstVisit: sortedVisits[0] || null,
        pathology: normalizePathology(bundle.pathology || bundle.summary.diagnosticoPrimario),
        treatmentHistory: bundle.treatmentHistory || [],
        keyEvents: bundle.keyEvents || []
    };

    const summary = {
        ...normalizeRecord(bundle.summary, {
            diagnosticoPrimario: bundle.pathology || bundle.summary.diagnosticoPrimario || history.pathology || ''
        }),
        nombre: bundle.summary.nombre || bundle.summary.nombrePaciente,
        diagnosticoPrimario: normalizePathology(bundle.pathology || bundle.summary.diagnosticoPrimario || history.pathology || ''),
        diagnostico: bundle.summary.diagnostico || getPathologyLabel(history.pathology)
    };

    return { summary, history };
}

function resumenPrescripcionesDelActo(visit,fechaISO) {
    const resumen = HubTools.medicacionVigente.resumen(visit,fechaISO);
    const literal = String(visit?.Tratamiento_Actual ?? '').trim();
    if (resumen.estado === 'ausente' && literal) {
        const mensaje = 'Tratamiento histórico: ' + literal;
        return { ...resumen, mensaje, textos: [mensaje] };
    }
    return resumen;
}

function tratamientoDelActo(visit) {
    const { textos, mensaje } = resumenPrescripcionesDelActo(visit);
    return textos.length ? textos.join(' | ') : mensaje;
}

function mostrarPrescripciones(summary) {
    const nombre = document.getElementById('activeTreatmentName');
    const inicio = document.getElementById('activeTreatmentStartDate');
    const duracion = document.getElementById('activeTreatmentDuration');
    if (dashboardTreatmentSource === 'mock') {
        const tratamiento = getLastItem(window.patientHistory.treatmentHistory) || {};
        const fecha = tratamiento.startDate || summary.fechaInicioTratamiento;
        nombre.textContent = summary.tratamientoActual || tratamiento.name || 'Sin tratamiento asignado';
        inicio.textContent = formatDate(fecha) || 'Sin registrar';
        duracion.textContent = calculateTreatmentDuration(fecha);
        return;
    }
    const { textos, mensaje } = summary.prescripciones;
    // El modelo actual no asocia la fecha global con ninguna línea concreta.
    inicio.closest('li').hidden = true;
    duracion.closest('li').hidden = true;
    const etiqueta = nombre.closest('li').querySelector('strong');
    etiqueta.textContent = window.R17Historia?.activa() ? 'Medicación y cambios previstos a fecha de hoy' : 'Medicación del acto';
    nombre.replaceChildren();
    for (const texto of textos.length ? textos : [mensaje]) {
        const linea = document.createElement('span');
        linea.className = 'nx-etiqueta';
        linea.textContent = texto;
        nombre.append(linea);
    }
    nombre.classList.add('nx-acciones');
}

function populateDashboard() {
    if (!window.patientHistory || !window.patientSummary) {
        showEmptyState('No hay información disponible para este paciente.');
        return;
    }

    const latest = window.patientHistory.latestVisit || {};
    const summary = window.patientSummary;
    const firstVisit = window.patientHistory.firstVisit || latest;
    const allVisits = window.patientHistory.allVisits || [];

    configureDashboardMetricLabels();
    renderPrebiologicBadge(summary.idPaciente || getPatientIdFromURL(), latest);

    // Mostrar contenido, ocultar estado vacío
    document.getElementById('emptyState').classList.add('hidden');
    document.getElementById('dashboardContent').classList.remove('hidden');

    // ============================================
    // HEADER PREMIUM
    // ============================================
    populatePatientHeader(summary, latest, firstVisit);

    // ============================================
    // KPIs
    // ============================================
    populatePatientKPIs(latest, summary, allVisits);
    mostrarSjogren(latest);
    HubTools.analiticaReuma?.historial(document.getElementById('labPanel'), allVisits);

    // ============================================
    // TARJETAS DE INFORMACIN
    // ============================================

    // Tarjeta 1: Datos Generales
    const age = summary.fechaNacimiento ? calculateAge(summary.fechaNacimiento) : (latest.fechaNacimiento ? calculateAge(latest.fechaNacimiento) : '---');
    document.getElementById('patientGeneralId').textContent = summary.idPaciente || '---';
    document.getElementById('patientGeneralName').textContent = summary.nombre || '---';
    document.getElementById('patientGeneralGender').textContent = summary.sexoPaciente || latest.sexoPaciente || latest.Sexo || '---';
    document.getElementById('patientGeneralAge').textContent = age !== '---' ? `${age} años` : '---';
    document.getElementById('patientGeneralDiagnosis').textContent = getPathologyLabel(window.currentPathology);
    document.getElementById('patientDiseaseYears').textContent = formatDiseaseYears(allVisits);

    const detalleDx = document.getElementById('patientDiagnosisDetail');
    if (detalleDx) {
        const secundario = latest.Diagnostico_Secundario || latest.diagnosticoSecundario;
        detalleDx.textContent = [
            latest.Situacion_Diagnostica && 'Situación · ' + latest.Situacion_Diagnostica,
            secundario && 'Secundario · ' + secundario
        ].filter(Boolean).join('   ·   ');
        detalleDx.hidden = !detalleDx.textContent;
    }

    // Tarjeta 2: Biomarcadores Clave
    // El último registrado en todo el historial, con la fecha desde la que consta (#1160).
    [['biomarkerHlaB27', 'hlaB27'], ['biomarkerFr', 'fr'], ['biomarkerApcc', 'apcc'], ['biomarkerAna', 'ana']].forEach(([elementId, campo]) => {
        const dato = HubTools.normalizer.ultimoBiomarcador(allVisits, campo);
        applyBiomarkerStatus(elementId, dato?.valor, dato?.desde);
    });

    // Tarjeta 3: Resumen Clínico
    const comorbidities = (latest.comorbilidades || '').split(',').filter(Boolean).map(s => `<li>${escapeHtml(s.trim())}</li>`).join('') || '<li>Sin comorbilidades registradas</li>';
    document.getElementById('comorbiditiesList').innerHTML = comorbidities;

    const extraArticularManifestations = collectManifestations(latest);
    document.getElementById('extraArticularManifestationsList').innerHTML = extraArticularManifestations.length
        ? extraArticularManifestations.map(item => `<li>${escapeHtml(item)}</li>`).join('')
        : '<li>Sin manifestaciones registradas</li>';

    // Tarjeta 4: Tratamiento Activo
    mostrarPrescripciones(summary);

    // Tarjeta 5: Historial de Tratamientos
    populateTreatmentHistory();

    // Tarjeta 6: Eventos Clínicos Clave
    populateKeyEvents();

    // ============================================
    // GRÁFICOS
    // ============================================
    populateChartSelectors();
    filterMetricSelectorsByPathology(window.currentPathology);
    initActivityChart();
    initPROChart();

    // ============================================
    // TABLA DE VISITAS
    // ============================================
    initVisitsTable(allVisits);

    console.log(' Dashboard premium poblado correctamente');
}

function populatePatientHeader(summary, latest, firstVisit) {
    // ID Badge - buscar en mltiples fuentes
    const patientId = summary.idPaciente || latest.idPaciente || firstVisit.idPaciente || getPatientIdFromURL() || '---';
    document.getElementById('patientIdBadge').textContent = patientId;

    // Nombre
    document.getElementById('patientName').textContent = summary.nombre || 'Paciente';

    // Diagnóstico
    document.getElementById('patientDiagnosis').textContent = getPathologyLabel(window.currentPathology);

    // ltima visita
    document.getElementById('patientLastVisit').textContent = formatDate(summary.ultimaVisita || getVisitDate(latest)) || '---';

    // Edad
    const age = summary.fechaNacimiento ? calculateAge(summary.fechaNacimiento) : (latest.fechaNacimiento ? calculateAge(latest.fechaNacimiento) : '---');
    document.getElementById('patientAge').textContent = age;

    // Sexo
    document.getElementById('patientGender').textContent = summary.sexoPaciente || latest.sexoPaciente || '---';

    // Estado clínico (badge)
    const clinicalStatus = calculateClinicalStatus(latest);
    updateStatusBadge(clinicalStatus);
}

// Conservar las centésimas si redondear a una décima puede cambiar de franja.
function formatVisitScore(value, precise) {
    const n = Number(value);
    return precise && n !== Number(n.toFixed(1)) ? String(n) : n.toFixed(1);
}

function indexStatus(metric, value) {
    const rule = HubTools.dashboard.activityCutoffs[metric].bands;
    const level = rule.level(value);
    if (level === null) return { status: 'unknown', text: 'Sin datos', class: '' };
    return {
        status: ['remission', 'low', 'moderate', 'high'][level],
        text: rule.labels[level],
        class: ['', 'nx-etiqueta--ok', 'nx-etiqueta--aviso', 'nx-etiqueta--error'][level]
    };
}

function calculateClinicalStatus(visit) {
    if (!visit) return { status: 'unknown', text: 'Sin datos', class: '' };

    if (isARPathology()) {
        const das28 = getARPrimaryMetric(visit);
        if (das28 !== null && !isNaN(das28)) {
            return indexStatus('das28', das28);
        }

        const cdai = getVisitMetric(visit, 'cdai');
        if (cdai !== null && !isNaN(cdai)) {
            if (cdai <= 2.8) return { status: 'remission', text: 'Remisión', class: '' };
            if (cdai <= 10) return { status: 'low', text: 'Baja Actividad', class: 'nx-etiqueta--ok' };
            if (cdai <= 22) return { status: 'moderate', text: 'Actividad Moderada', class: 'nx-etiqueta--aviso' };
            return { status: 'high', text: 'Alta Actividad', class: 'nx-etiqueta--error' };
        }

        // Fallback SDAI
        const sdai = getVisitMetric(visit, 'sdai');
        if (sdai !== null && !isNaN(sdai)) {
            if (sdai <= 3.3) return { status: 'remission', text: 'Remisión', class: '' };
            if (sdai <= 11) return { status: 'low', text: 'Baja Actividad', class: 'nx-etiqueta--ok' };
            if (sdai <= 26) return { status: 'moderate', text: 'Actividad Moderada', class: 'nx-etiqueta--aviso' };
            return { status: 'high', text: 'Alta Actividad', class: 'nx-etiqueta--error' };
        }
    }

    const basdai = getVisitMetric(visit, 'basdai');
    const asdas = getVisitMetric(visit, 'asdas');

    if (asdas !== null && !isNaN(asdas)) {
        return indexStatus('asdas', asdas);
    }

    // ── APs: DAPSA > RAPID3 > HAQ ──
    if (isAPSPathology()) {
        const dapsa = getVisitMetric(visit, 'dapsa');
        if (dapsa !== null && !isNaN(dapsa)) {
            if (dapsa <= 4) return { status: 'remission', text: 'Remisión', class: '' };
            if (dapsa <= 14) return { status: 'low', text: 'Baja Actividad', class: 'nx-etiqueta--ok' };
            if (dapsa <= 28) return { status: 'moderate', text: 'Actividad Moderada', class: 'nx-etiqueta--aviso' };
            return { status: 'high', text: 'Alta Actividad', class: 'nx-etiqueta--error' };
        }
        const rapid3 = getVisitMetric(visit, 'rapid3');
        if (rapid3 !== null && !isNaN(rapid3)) {
            if (rapid3 <= 3) return { status: 'remission', text: 'Remisión', class: '' };
            if (rapid3 <= 12) return { status: 'moderate', text: 'Actividad Moderada', class: 'nx-etiqueta--aviso' };
            return { status: 'high', text: 'Alta Actividad', class: 'nx-etiqueta--error' };
        }
        if (getVisitMetric(visit, 'haq') !== null) {
            return { status: 'unknown', text: 'Actividad no evaluable con HAQ-DI', class: '' };
        }
    }

    // ── LES: SLEDAI-2K ──
    if (isLESPathology()) {
        const sledai = getVisitMetric(visit, 'sledai2k');
        if (sledai !== null && !isNaN(sledai)) {
            if (sledai <= 2) return { status: 'remission', text: 'Remisión', class: '' };
            if (sledai <= 6) return { status: 'low', text: 'Baja Actividad', class: 'nx-etiqueta--ok' };
            if (sledai <= 12) return { status: 'moderate', text: 'Actividad Moderada', class: 'nx-etiqueta--aviso' };
            return { status: 'high', text: 'Alta Actividad', class: 'nx-etiqueta--error' };
        }
    }

    // ── Sjögren: ESSDAI ──
    if (isSjogrenPathology()) {
        const essdai = getVisitMetric(visit, 'essdai');
        if (essdai !== null && !isNaN(essdai)) {
            if (essdai < 5) return { status: 'remission', text: 'Baja Actividad', class: '' };
            if (essdai < 14) return { status: 'moderate', text: 'Actividad Moderada', class: 'nx-etiqueta--aviso' };
            return { status: 'high', text: 'Alta Actividad', class: 'nx-etiqueta--error' };
        }
    }

    if (basdai !== null) {
        return { status: 'unknown', text: 'BASDAI sin clasificación', class: '' };
    }
    return { status: 'unknown', text: 'Sin datos', class: '' };
}

function updateStatusBadge(clinicalStatus) {
    const badge = document.getElementById('patientStatusBadge');
    const statusText = document.getElementById('patientStatusText');

    if (!badge || !statusText) return;

    // Resetear clases
    badge.className = 'nx-etiqueta';
    if (clinicalStatus.class) {
        badge.classList.add(clinicalStatus.class);
    }

    statusText.textContent = clinicalStatus.text;
}

function mostrarSjogren(visit) {
    const oral = document.getElementById('sjogrenEvaOral');
    const ocular = document.getElementById('sjogrenEvaOcular');
    const detalle = document.getElementById('sjogrenPruebasOculares');
    if (!oral || !ocular || !detalle) return;

    const visible = isSjogrenPathology();
    for (const [card, metric] of [[oral, 'evaSequedadOral'], [ocular, 'evaSequedadOcular']]) {
        card.classList.toggle('hidden', !visible);
        card.querySelector('.kpi-value').textContent = visible ? (getVisitMetric(visit, metric) ?? 'Sin datos') : '';
    }
    detalle.hidden = !visible;
    detalle.classList.toggle('hidden', !visible);
    detalle.open = false;

    const lista = document.getElementById('sjogrenPruebasLista');
    const vacio = document.getElementById('sjogrenPruebasVacio');
    lista.replaceChildren();
    if (visible) {
        for (const [prueba, titulo] of [['Schirmer', 'Schirmer'], ['Tincion', 'Tinción ocular']]) {
            for (const ojo of ['OD', 'OI']) {
                const prefijo = 'T3_SJ_' + prueba + '_' + ojo + '_';
                const leer = campo => String(visit[prefijo + campo] ?? '').trim();
                const estado = leer('Estado');
                const fecha = leer('Fecha');
                const metodo = leer('Metodo');
                const resultado = leer('Resultado');
                const unidad = leer('Unidad');
                if (![estado, fecha, metodo, resultado, unidad].some(Boolean)) continue;

                const item = document.createElement('li');
                const etiqueta = document.createElement('strong');
                etiqueta.textContent = titulo + ' · ' + ojo;
                const campos = [
                    estado,
                    fecha && 'Fecha: ' + formatDate(fecha),
                    metodo && 'Método: ' + metodo,
                    resultado && 'Resultado: ' + resultado + (unidad ? ' ' + unidad : ''),
                    !resultado && unidad && 'Unidad o escala: ' + unidad
                ].filter(Boolean);
                item.append(etiqueta, ' · ' + campos.join(' · '));
                lista.append(item);
            }
        }
    }
    vacio.hidden = lista.childElementCount > 0;
}

function populatePatientKPIs(latest, summary, allVisits) {
    const isAR = isARPathology();
    const isLES = (window.currentPathology || '').toLowerCase() === 'les';
    const isSJOGREN = (window.currentPathology || '').toLowerCase() === 'sjogren';

    let primaryMetric, primaryMetricKey, secondaryMetric, secondaryMetricKey;

    const isESPA = (window.currentPathology || '').toLowerCase() === 'espa';
    const isAPS = (window.currentPathology || '').toLowerCase() === 'aps';

    if (isSJOGREN) {
        primaryMetric = getVisitMetric(latest, 'esspri');
        primaryMetricKey = 'esspri';
        secondaryMetric = getVisitMetric(latest, 'essdai');
        secondaryMetricKey = 'essdai';
    } else if (isLES) {
        primaryMetric = getVisitMetric(latest, 'sledai2k');
        primaryMetricKey = 'sledai2k';
        secondaryMetric = getVisitMetric(latest, 'slicc');
        secondaryMetricKey = 'slicc';
    } else if (isAR) {
        primaryMetric = getARPrimaryMetric(latest);
        primaryMetricKey = 'das28';
        secondaryMetric = getARSecondaryMetric(latest);
        secondaryMetricKey = secondaryMetric !== null && getVisitMetric(latest, 'cdai') === null ? 'sdai' : 'cdai';
    } else if (isAPS) {
        primaryMetric = getVisitMetric(latest, 'dapsa') ?? getVisitMetric(latest, 'rapid3') ?? getVisitMetric(latest, 'haq');
        primaryMetricKey = primaryMetric !== null ? (getVisitMetric(latest, 'dapsa') !== null ? 'dapsa' : (getVisitMetric(latest, 'rapid3') !== null ? 'rapid3' : 'haq')) : 'haq';
        secondaryMetric = getVisitMetric(latest, 'pasi') ?? getVisitMetric(latest, 'lei') ?? getVisitMetric(latest, 'bsa');
        secondaryMetricKey = secondaryMetric !== null ? (getVisitMetric(latest, 'pasi') !== null ? 'pasi' : (getVisitMetric(latest, 'lei') !== null ? 'lei' : 'bsa')) : 'lei';
    } else if (isESPA) {
        primaryMetric = getVisitMetric(latest, 'basdai');
        primaryMetricKey = 'basdai';
        secondaryMetric = getVisitMetric(latest, 'asdas');
        secondaryMetricKey = 'asdas';
    } else {
        primaryMetric = getVisitMetric(latest, 'basdai');
        primaryMetricKey = 'basdai';
        secondaryMetric = getVisitMetric(latest, 'asdas');
        secondaryMetricKey = 'asdas';
    }
    const primaryLabelEl = document.getElementById('kpiPrimaryMetricLabel');
    const secondaryLabelEl = document.getElementById('kpiSecondaryMetricLabel');
    if (primaryLabelEl) {
        primaryLabelEl.textContent = isAR && primaryMetric !== null
            ? getMetricLabel(getVisitMetric(latest, 'das28Crp') !== null ? 'das28Crp' : 'das28Esr')
            : getMetricLabel(primaryMetricKey);
    }
    if (secondaryLabelEl) {
        const historico = esIndiceHistorico(latest, secondaryMetricKey, secondaryMetric);
        secondaryLabelEl.textContent = getMetricLabel(secondaryMetricKey) + (historico ? ' · ' + ETIQUETA_INDICE_HISTORICO : '');
    }

    const primaryMetricValue = primaryMetric !== null ? formatVisitScore(primaryMetric, primaryMetricKey === 'das28') : '---';
    const primaryStatus = getKPIStatus(primaryMetricKey, primaryMetric);
    document.getElementById('kpiBASDAIValue').textContent = primaryMetricValue;
    document.getElementById('kpiBASDAIStatus').textContent = primaryStatus.text;
    const kpiBASDAIThreshold = document.getElementById('kpiBASDAIThreshold');
    if (kpiBASDAIThreshold) kpiBASDAIThreshold.textContent = primaryStatus.threshold || '';
    updateKPICardClass('kpiBASDAI', primaryStatus.class);

    const secondaryMetricValue = secondaryMetric !== null ? formatVisitScore(secondaryMetric, secondaryMetricKey === 'asdas') : '---';
    const secondaryStatus = getKPIStatus(secondaryMetricKey, secondaryMetric);
    document.getElementById('kpiASDASValue').textContent = secondaryMetricValue;
    document.getElementById('kpiASDASStatus').textContent = secondaryStatus.text;
    const kpiASDASThreshold = document.getElementById('kpiASDASThreshold');
    if (kpiASDASThreshold) kpiASDASThreshold.textContent = secondaryStatus.threshold || '';
    updateKPICardClass('kpiASDAS', secondaryStatus.class);

    const pcr = getVisitMetric(latest, 'pcr');
    const pcrSinUnidad = pcr === null ? getPcrSinUnidad(latest) : null;
    const pcrValue = pcr !== null ? Number(pcr).toFixed(1) : (pcrSinUnidad ?? '---');
    const pcrStatus = pcrSinUnidad === null
        ? getKPIStatus('pcr', pcr)
        : { text: 'Unidad no consta', class: '', threshold: 'Sin unidad no se puede clasificar' };
    document.getElementById('kpiPCRLabel').textContent = pcrSinUnidad === null ? 'PCR (mg/L)' : 'PCR';
    document.getElementById('kpiPCRValue').textContent = pcrValue;
    document.getElementById('kpiPCRStatus').textContent = pcrStatus.text;
    const kpiPCRThreshold = document.getElementById('kpiPCRThreshold');
    if (kpiPCRThreshold) kpiPCRThreshold.textContent = pcrStatus.threshold || '';
    updateKPICardClass('kpiPCR', pcrStatus.class);

    const valor = document.getElementById('kpiTratamientoValue');
    const detalle = document.getElementById('kpiTratamientoStatus');
    if (dashboardTreatmentSource === 'mock') {
        const tratamiento = getLastItem(window.patientHistory.treatmentHistory) || {};
        valor.textContent = (summary.tratamientoActual || tratamiento.name || '---').split(' ')[0];
        detalle.textContent = tratamiento.startDate ? 'Desde ' + formatDate(tratamiento.startDate).substring(3) : 'Activo';
    } else {
        const { nombres, mensaje } = summary.prescripciones;
        valor.textContent = nombres.length ? nombres.join('\n') : '—';
        detalle.textContent = mensaje || (nombres.length === 1 ? 'Prescripción vigente' : 'Prescripciones vigentes');
    }

    const visitCount = allVisits.length;
    document.getElementById('kpiVisitasValue').textContent = visitCount;
    document.getElementById('kpiVisitasStatus').textContent = visitCount === 1 ? 'visita' : 'visitas';
    updateKPICardClass('kpiVisitas', 'kpi-card--info');
}

function getKPIStatus(metric, value) {
    if (value === null || value === undefined || isNaN(value)) {
        return { text: 'Sin datos', class: '', threshold: '' };
    }

    const numValue = Number(value);

    switch (metric) {
        case 'basdai':
            return { text: 'Sin clasificación', class: '', threshold: '' };
        case 'haq':
            return { text: 'Función física', class: '', threshold: '' };

        case 'asdas':
        case 'das28': {
            const rule = HubTools.dashboard.activityCutoffs[metric].bands;
            const level = rule.level(numValue);
            if (level === null) return { text: 'Sin datos', class: '', threshold: '' };
            return {
                text: rule.labels[level],
                class: 'kpi-card--' + ['success', 'info', 'warning', 'danger'][level],
                threshold: rule.legend
            };
        }
        case 'cdai':
            if (numValue <= 2.8) return { text: 'Remisi\u00f3n', class: 'kpi-card--success', threshold: '\u22642.8 remisi\u00f3n | \u226410 baja | \u226422 moderada | \u003e22 alta' };
            if (numValue <= 10) return { text: 'Baja', class: 'kpi-card--info', threshold: '\u22642.8 remisi\u00f3n | \u226410 baja | \u226422 moderada | \u003e22 alta' };
            if (numValue <= 22) return { text: 'Moderada', class: 'kpi-card--warning', threshold: '\u22642.8 remisi\u00f3n | \u226410 baja | \u226422 moderada | \u003e22 alta' };
            return { text: 'Alta', class: 'kpi-card--danger', threshold: '\u22642.8 remisi\u00f3n | \u226410 baja | \u226422 moderada | \u003e22 alta' };

        case 'sdai':
            if (numValue <= 3.3) return { text: 'Remisi\u00f3n', class: 'kpi-card--success', threshold: '\u22643.3 remisi\u00f3n | \u226411 baja | \u226426 moderada | \u003e26 alta' };
            if (numValue <= 11) return { text: 'Baja', class: 'kpi-card--info', threshold: '\u22643.3 remisi\u00f3n | \u226411 baja | \u226426 moderada | \u003e26 alta' };
            if (numValue <= 26) return { text: 'Moderada', class: 'kpi-card--warning', threshold: '\u22643.3 remisi\u00f3n | \u226411 baja | \u226426 moderada | \u003e26 alta' };
            return { text: 'Alta', class: 'kpi-card--danger', threshold: '\u22643.3 remisi\u00f3n | \u226411 baja | \u226426 moderada | \u003e26 alta' };

        case 'pcr':
            if (numValue < 5) return { text: 'Normal', class: 'kpi-card--success', threshold: '\u003c5 mg/L normal | 5\u201310 mg/L elevado | \u003e10 mg/L alto' };
            if (numValue <= 10) return { text: 'Elevado', class: 'kpi-card--warning', threshold: '\u003c5 mg/L normal | 5\u201310 mg/L elevado | \u003e10 mg/L alto' };
            return { text: 'Alto', class: 'kpi-card--danger', threshold: '\u003c5 mg/L normal | 5\u201310 mg/L elevado | \u003e10 mg/L alto' };

        case 'sledai2k':
            if (numValue <= 2) return { text: 'Remisión', class: 'kpi-card--success', threshold: '\u22642 remisión | 3\u20136 baja | 7\u201312 moderada | >12 alta' };
            if (numValue <= 6) return { text: 'Baja', class: 'kpi-card--info', threshold: '\u22642 remisión | 3\u20136 baja | 7\u201312 moderada | >12 alta' };
            if (numValue <= 12) return { text: 'Moderada', class: 'kpi-card--warning', threshold: '\u22642 remisión | 3\u20136 baja | 7\u201312 moderada | >12 alta' };
            return { text: 'Alta', class: 'kpi-card--danger', threshold: '\u22642 remisión | 3\u20136 baja | 7\u201312 moderada | >12 alta' };

        case 'slicc':
            if (numValue <= 0) return { text: 'Sin daño', class: 'kpi-card--success', threshold: '0 sin daño | ≥1 daño acumulado' };
            return { text: 'Daño acumulado', class: 'kpi-card--warning', threshold: '0 sin daño | ≥1 daño acumulado' };

        case 'esspri':
            if (numValue < 5) return { text: 'Aceptable', class: 'kpi-card--success', threshold: '<5 aceptable | ≥5 mal control' };
            return { text: 'Mal control', class: 'kpi-card--danger', threshold: '<5 aceptable | ≥5 mal control' };

        case 'essdai':
            if (numValue < 5) return { text: 'Baja actividad', class: 'kpi-card--success', threshold: '<5 baja | 5-13 moderada | ≥14 alta' };
            if (numValue < 14) return { text: 'Moderada', class: 'kpi-card--warning', threshold: '<5 baja | 5-13 moderada | ≥14 alta' };
            return { text: 'Alta', class: 'kpi-card--danger', threshold: '<5 baja | 5-13 moderada | ≥14 alta' };

        default:
            return { text: '', class: '', threshold: '' };
    }
}

function updateKPICardClass(cardId, newClass) {
    const card = document.getElementById(cardId);
    if (!card) return;

    // Remover clases anteriores
    card.classList.remove('kpi-card--success', 'kpi-card--warning', 'kpi-card--danger', 'kpi-card--info', 'kpi-card--biologic');

    // Aadir nueva clase si existe
    if (newClass) {
        card.classList.add(newClass);
    }
}

function calculateTreatmentDuration(startDate) {
    if (!startDate) return '---';

    const start = new Date(startDate);
    if (isNaN(start.getTime())) return '---';

    const now = new Date();
    const diffMs = now - start;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 30) return `${diffDays} das`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} meses`;

    const years = Math.floor(diffDays / 365);
    const months = Math.floor((diffDays % 365) / 30);

    if (months === 0) return `${years} año${years > 1 ? 's' : ''}`;
    return `${years} año${years > 1 ? 's' : ''} y ${months} mes${months > 1 ? 'es' : ''}`;
}

// ============================================
// TABLA DE VISITAS
// ============================================

function initVisitsTable(visits) {
    const isAR = isARPathology();
    const isAPS = isAPSPathology();
    const isLES = isLESPathology();
    const isSJOGREN = (window.currentPathology || '').toLowerCase() === 'sjogren';
    visitsTableState.data = visits.map(visit => ({
        rawVisit: visit,
        fecha: getVisitDate(visit),
        basdai: isAR ? getARPrimaryMetric(visit) : (
            isLES ? getVisitMetric(visit, 'sledai2k') : (
                isSJOGREN ? getVisitMetric(visit, 'esspri') : (
                    isAPS ? (getVisitMetric(visit, 'dapsa') ?? getVisitMetric(visit, 'rapid3') ?? getVisitMetric(visit, 'haq')) : getVisitMetric(visit, 'basdai')
                )
            )
        ),
        asdas: isAR ? getARSecondaryMetric(visit) : (
            isLES ? getVisitMetric(visit, 'slicc') : (
                isSJOGREN ? getVisitMetric(visit, 'essdai') : (
                    isAPS ? (getVisitMetric(visit, 'pasi') ?? getVisitMetric(visit, 'lei') ?? getVisitMetric(visit, 'bsa')) : getVisitMetric(visit, 'asdas')
                )
            )
        ),
        indiceSecundario: isLES ? 'slicc' : isSJOGREN ? 'essdai' : '',
        evaDolor: getVisitMetric(visit, 'evaDolor'),
        pcr: getVisitMetric(visit, 'pcr'),
        pcrSinUnidad: getPcrSinUnidad(visit),
        // Tabla y CSV comparten el texto de las prescripciones de cada acto.
        tratamiento: dashboardTreatmentSource === 'mock'
            ? (visit.tratamientoActual || visit.Tratamiento_Actual || '---')
            : tratamientoDelActo(visit)
    }));

    sortVisitsData('fecha', 'desc');
    renderVisitsTable();
}

function initTableSorting() {
    const headers = document.querySelectorAll('.nx-tabla th[data-sort]');
    headers.forEach(header => {
        header.addEventListener('click', () => {
            const column = header.dataset.sort;
            const newDirection = visitsTableState.sortColumn === column && visitsTableState.sortDirection === 'desc' ? 'asc' : 'desc';

            // Actualizar estado
            visitsTableState.sortColumn = column;
            visitsTableState.sortDirection = newDirection;
            visitsTableState.currentPage = 1;

            // Actualizar clases visuales
            headers.forEach(h => {
                h.classList.remove('sort-asc', 'sort-desc');
            });
            header.classList.add(newDirection === 'asc' ? 'sort-asc' : 'sort-desc');

            // Reordenar y renderizar
            sortVisitsData(column, newDirection);
            renderVisitsTable();
        });
    });
}

function sortVisitsData(column, direction) {
    visitsTableState.data.sort((a, b) => {
        // Fecha: comparador común (parseVisitDate + compareVisitDates); las
        // fechas ilegibles van siempre al final en los dos sentidos.
        if (column === 'fecha') {
            return compareVisitDates(parseVisitDate(a[column]), parseVisitDate(b[column]), direction === 'asc' ? 'asc' : 'desc');
        }

        let valA = parseStrictNumber(a[column]) ?? 0;
        let valB = parseStrictNumber(b[column]) ?? 0;

        if (direction === 'asc') {
            return valA > valB ? 1 : -1;
        }
        return valA < valB ? 1 : -1;
    });
}

function renderVisitsTable() {
    const tbody = document.getElementById('visitsTableBody');
    const paginationInfo = document.getElementById('paginationInfo');
    const paginationControls = document.getElementById('paginationControls');

    if (!tbody) return;

    const { data, currentPage, pageSize } = visitsTableState;
    const totalItems = data.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = Math.min(startIndex + pageSize, totalItems);
    const pageData = data.slice(startIndex, endIndex);

    if (totalItems === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-message">No hay visitas registradas.</td></tr>';
        if (paginationInfo) paginationInfo.textContent = 'Mostrando 0 de 0 visitas';
        if (paginationControls) paginationControls.innerHTML = '';
        return;
    }

    // Renderizar filas
    tbody.innerHTML = pageData.map(visit => `
        <tr>
            <td>${formatDate(visit.fecha)}</td>
            <td>${visit.basdai !== null ? formatVisitScore(visit.basdai, isARPathology()) : '---'}</td>
            <td>${visit.asdas !== null ? formatVisitScore(visit.asdas, window.currentPathology?.toLowerCase() === 'espa') : '---'}${esIndiceHistorico(visit.rawVisit, visit.indiceSecundario, visit.asdas) ? ' · ' + ETIQUETA_INDICE_HISTORICO : ''}</td>
            <td>${visit.evaDolor !== null ? Number(visit.evaDolor).toFixed(0) : '---'}</td>
            <td>${visit.pcr !== null ? Number(visit.pcr).toFixed(1) : (visit.pcrSinUnidad !== null ? `${visit.pcrSinUnidad} (unidad no consta)` : '---')}</td>
            <td>${escapeHtml(visit.tratamiento)}</td>
        </tr>
    `).join('');

    // Actualizar info de paginacin
    if (paginationInfo) {
        paginationInfo.textContent = `Mostrando ${startIndex + 1}-${endIndex} de ${totalItems} visitas`;
    }

    // Renderizar controles de paginacin
    if (paginationControls) {
        let controlsHTML = '';

        // Botón anterior
        controlsHTML += `<button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})">
            <i class="fas fa-chevron-left"></i>
        </button>`;

        // Pginas
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
                controlsHTML += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
            } else if (i === currentPage - 2 || i === currentPage + 2) {
                controlsHTML += `<span class="pagination-ellipsis">...</span>`;
            }
        }

        // Botón siguiente
        controlsHTML += `<button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})">
            <i class="fas fa-chevron-right"></i>
        </button>`;

        paginationControls.innerHTML = controlsHTML;
    }
}

function goToPage(page) {
    const totalPages = Math.ceil(visitsTableState.data.length / visitsTableState.pageSize);
    if (page < 1 || page > totalPages) return;

    visitsTableState.currentPage = page;
    renderVisitsTable();
}

function getVisitCSVMetricDefinitions() {
    const pathology = normalizePathology(window.currentPathology);
    const definitions = {
        ar: [
            ['DAS28-CRP', 'das28Crp'],
            ['DAS28-VSG', 'das28Esr'],
            ['CDAI', 'cdai'],
            ['SDAI', 'sdai'],
            ['RAPID3', 'rapid3'],
            ['HAQ', 'haq'],
            ['PCR (mg/L)', 'pcr'],
            ['VSG', 'vsg']
        ],
        espa: [
            ['BASDAI', 'basdai'],
            ['ASDAS', 'asdas'],
            ['BASFI', 'basfi'],
            ['HAQ', 'haq'],
            ['PCR (mg/L)', 'pcr'],
            ['VSG', 'vsg']
        ],
        aps: [
            ['DAPSA', 'dapsa'],
            ['PASI', 'pasi'],
            ['BSA', 'bsa'],
            ['LEI', 'lei'],
            ['HAQ', 'haq'],
            ['RAPID3', 'rapid3'],
            ['PCR (mg/L)', 'pcr'],
            ['VSG', 'vsg']
        ],
        les: [
            ['SLEDAI-2K', 'sledai2k'],
            ['SLICC/ACR SDI', 'slicc'],
            ['Prednisona', 'prednisona'],
            ['PCR (mg/L)', 'pcr'],
            ['VSG', 'vsg']
        ],
        sjogren: [
            ['ESSPRI', 'esspri'],
            ['ESSDAI', 'essdai'],
            ['EVA Sequedad Oral', 'evaSequedadOral'],
            ['EVA Sequedad Ocular', 'evaSequedadOcular'],
            ['EVA Fatiga', 'evaFatiga'],
            ['PCR (mg/L)', 'pcr'],
            ['VSG', 'vsg']
        ]
    };
    return definitions[pathology] || definitions.espa;
}

function formatCSVMetricValue(value) {
    const num = parseStrictNumber(value);
    return num === null ? '' : String(num).replace('.', ',');
}

function escapeCSVCell(value) {
    const text = value === undefined || value === null ? '' : String(value);
    return /[;"\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function exportVisitsToCSV() {
    const data = visitsTableState.data;
    if (data.length === 0) {
        alert('No hay datos para exportar.');
        return;
    }

    const metricDefinitions = getVisitCSVMetricDefinitions();
    const headers = ['Fecha', ...metricDefinitions.map(([label]) => label), 'Tratamiento'];
    const rows = data.map(row => {
        const visit = row.rawVisit || row;
        return [
            formatDate(row.fecha),
            ...metricDefinitions.map(([, metric]) => {
                const pcrSinUnidad = metric === 'pcr' ? getPcrSinUnidad(visit) : null;
                return pcrSinUnidad === null
                    ? formatCSVMetricValue(getVisitMetric(visit, metric))
                    : `${formatCSVMetricValue(pcrSinUnidad)} (unidad no consta)`;
            }),
            row.tratamiento
        ];
    });

    const csvContent = [headers, ...rows].map(row => row.map(escapeCSVCell).join(';')).join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'historial_visitas_' + (window.patientSummary.idPaciente || 'paciente') + '.csv';
    link.click();
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

function populateChartSelectors() {
    const isAR = isARPathology();
    const isLES = (window.currentPathology || '').toLowerCase() === 'les';
    const isSJOGREN = (window.currentPathology || '').toLowerCase() === 'sjogren';

    const isESPA = (window.currentPathology || '').toLowerCase() === 'espa';
    const isAPS = (window.currentPathology || '').toLowerCase() === 'aps';

    let activityMetrics;
    if (isLES) {
        activityMetrics = [
            { value: 'sledai2k', text: 'SLEDAI-2K' },
            { value: 'slicc', text: 'SLICC/ACR SDI' },
            { value: 'prednisona', text: 'Prednisona' },
            { value: 'pcr', text: 'PCR (mg/L)' },
            { value: 'vsg', text: 'VSG' }
        ];
    } else if (isSJOGREN) {
        activityMetrics = [
            { value: 'esspri', text: 'ESSPRI' },
            { value: 'essdai', text: 'ESSDAI' },
            { value: 'pcr', text: 'PCR (mg/L)' },
            { value: 'vsg', text: 'VSG' }
        ];
    } else if (isAR) {
        activityMetrics = [
            { value: 'das28Crp', text: 'DAS28-CRP' },
            { value: 'das28Esr', text: 'DAS28-ESR' },
            { value: 'cdai', text: 'CDAI' },
            { value: 'sdai', text: 'SDAI' },
            { value: 'rapid3', text: 'RAPID3' },
            { value: 'haq', text: 'HAQ' },
            { value: 'pcr', text: 'PCR (mg/L)' },
            { value: 'vsg', text: 'VSG' }
        ];
    } else if (isAPS) {
        activityMetrics = [
            { value: 'dapsa', text: 'DAPSA' },
            { value: 'pasi', text: 'PASI' },
            { value: 'bsa', text: 'BSA' },
            { value: 'haq', text: 'HAQ' },
            { value: 'lei', text: 'LEI' },
            { value: 'rapid3', text: 'RAPID3' },
            { value: 'pcr', text: 'PCR (mg/L)' },
            { value: 'vsg', text: 'VSG' }
        ];
    } else if (isESPA) {
        activityMetrics = [
            { value: 'basdai', text: 'BASDAI' },
            { value: 'asdas', text: 'ASDAS' },
            { value: 'basfi', text: 'BASFI' },
            { value: 'haq', text: 'HAQ' },
            { value: 'pcr', text: 'PCR (mg/L)' },
            { value: 'vsg', text: 'VSG' }
        ];
    } else {
        activityMetrics = [
            { value: 'basdai', text: 'BASDAI' },
            { value: 'asdas', text: 'ASDAS' },
            { value: 'basfi', text: 'BASFI' },
            { value: 'haq', text: 'HAQ' },
            { value: 'lei', text: 'LEI' },
            { value: 'rapid3', text: 'RAPID3' },
            { value: 'pcr', text: 'PCR (mg/L)' },
            { value: 'vsg', text: 'VSG' }
        ];
    }

    let proMetrics;
    if (isSJOGREN) {
        proMetrics = [
            { value: 'evaSequedadOral', text: 'EVA Sequedad Oral' },
            { value: 'evaSequedadOcular', text: 'EVA Sequedad Ocular' },
            { value: 'evaFatiga', text: 'EVA Fatiga' },
            { value: 'evaDolor', text: 'EVA Dolor' },
            { value: 'evaGlobal', text: 'EVA Global' }
        ];
    } else {
        proMetrics = [
            { value: 'evaDolor', text: 'EVA Dolor' },
            { value: 'evaGlobal', text: 'EVA Global' }
        ];
    }

    const selectActivityIndex = document.getElementById('selectActivityIndex');
    const compareActivityIndexSelect = document.getElementById('compareActivityIndexSelect');
    const selectPRO = document.getElementById('selectPRO');
    const comparePROSelect = document.getElementById('comparePROSelect');

    [selectActivityIndex, compareActivityIndexSelect].forEach(select => {
        if (!select) return;
        select.innerHTML = '';
        activityMetrics.forEach(metric => {
            const option = document.createElement('option');
            option.value = metric.value;
            option.textContent = metric.text;
            select.appendChild(option);
        });
    });

    [selectPRO, comparePROSelect].forEach(select => {
        if (!select) return;
        select.innerHTML = '';
        proMetrics.forEach(metric => {
            const option = document.createElement('option');
            option.value = metric.value;
            option.textContent = metric.text;
            select.appendChild(option);
        });
    });

    if (selectActivityIndex) {
        selectActivityIndex.value = isLES ? 'sledai2k' : (isSJOGREN ? 'esspri' : (isAR ? 'das28Crp' : (isAPS ? 'dapsa' : 'basdai')));
    }
    if (compareActivityIndexSelect) {
        compareActivityIndexSelect.value = isLES ? 'slicc' : (isSJOGREN ? 'essdai' : (isAR ? 'cdai' : (isAPS ? 'rapid3' : 'asdas')));
    }
    if (selectPRO) selectPRO.value = isSJOGREN ? 'evaSequedadOral' : 'evaDolor';
    if (comparePROSelect) comparePROSelect.value = isSJOGREN ? 'evaFatiga' : 'evaGlobal';
}

/**
 * Filtra las opciones de los selectores de métrica según la patología activa.
 * Oculta métricas irrelevantes y ajusta la selección actual si es necesario.
 * @param {string} pathology - Código de patología normalizado (ar, espa, aps, les, sjogren)
 */
function filterMetricSelectorsByPathology(pathology) {
    const normalized = normalizePathology(pathology);

    const metricsByPathology = {
        ar: ['das28Crp', 'das28Esr', 'cdai', 'sdai', 'rapid3', 'haq', 'pcr', 'vsg'],
        espa: ['basdai', 'asdas', 'basfi', 'haq', 'pcr', 'vsg'],
        aps: ['dapsa', 'pasi', 'bsa', 'haq', 'lei', 'rapid3', 'pcr', 'vsg'],
        les: ['sledai2k', 'slicc', 'prednisona', 'pcr', 'vsg'],
        sjogren: ['esspri', 'essdai', 'evaSequedadOral', 'evaSequedadOcular', 'evaFatiga', 'evaDolor', 'evaGlobal']
    };

    const allowed = metricsByPathology[normalized] || [];

    const selectors = ['selectActivityIndex', 'compareActivityIndexSelect', 'selectPRO', 'comparePROSelect'];
    selectors.forEach(function(id) {
        const select = document.getElementById(id);
        if (!select) return;

        Array.from(select.options).forEach(function(option) {
            const value = option.value;
            const isCommonPRO = ['evaDolor', 'evaGlobal'].includes(value);
            const isAllowed = allowed.includes(value) || isCommonPRO;
            option.hidden = !isAllowed;
        });

        if (select.selectedOptions[0] && select.selectedOptions[0].hidden) {
            const firstVisible = Array.from(select.options).find(function(o) { return !o.hidden; });
            if (firstVisible) select.value = firstVisible.value;
        }
    });
}

function applyBiomarkerStatus(elementId, value, desde) {
    const el = document.getElementById(elementId);
    if (!el) return;

    el.className = '';
    el.textContent = formatBiomarker(value) + (value && desde ? ` (desde ${formatDate(desde)})` : '');

    const normalized = (value || '').toString().toLowerCase();
    if (normalized === 'positivo' || normalized === 'positive') {
        el.classList.add('positive');
    } else if (normalized === 'negativo' || normalized === 'negative') {
        el.classList.add('negative');
    } else {
        el.classList.add('unknown');
    }
}

function collectManifestations(visit) {
    const labels = new Set();
    if (!visit) return [];

    if (Array.isArray(visit.manifestacionesExtra)) {
        visit.manifestacionesExtra.forEach(item => labels.add(capitalizeFirst(item)));
    }

    const map = visit.manifestacionesExtraarticulares || visit.manifestacionesExtraArticulares || {};
    if ((map.uveitis || '').toUpperCase() === 'SI') labels.add('Uvetis');
    if ((map.psoriasis || '').toUpperCase() === 'SI') labels.add('Psoriasis');
    if ((map.digestiva || '').toUpperCase() === 'SI') labels.add('EII');

    return Array.from(labels);
}

// R17 representa la decisión documentada en el acto. No etiquetar una cancelación como inicio.
function anotacionesTratamiento(labels, options) {
    const lista = window.patientHistory.treatmentHistory || [];
    const eventos = window.R17Historia?.activa() ? lista.map(e =>
        ({...e, name:[e.accion,e.name].filter(Boolean).join(' · ')})) : lista;
    return HubTools.events.buildTreatmentDrugAnnotations(eventos, labels, options);
}
function populateTreatmentHistory() {
    var container = document.getElementById('treatmentHistory');
    if (!container) return;

    var treatments = window.patientHistory.treatmentHistory || [];
    if (!treatments.length) {
        container.innerHTML = '<p class="empty-message">No hay historial de tratamientos previos.</p>';
        return;
    }

    // Ordenar por fecha descendente
    var sorted = treatments.slice().sort(function(a, b) {
        return new Date(b.startDate || 0) - new Date(a.startDate || 0);
    });

    var html = '<div class="treatment-timeline">';

    sorted.forEach(function(treatment) {
        var dateStr = formatDate(treatment.startDate);
        var name = treatment.name || 'Tratamiento no especificado';
        var type = treatment.type || 'otro';
        var typeLabel = {
            'biologico': 'Biológico',
            'biologic': 'Biológico',
            'fame': 'FAME',
            'sistemico': 'Sistémico',
            'sistemic': 'Sistémico',
            'corticoide': 'Corticoide',
            'otro': 'Otro'
        }[type] || type;

        var dose = treatment.dose || '';
        var reason = treatment.reason || '';
        var status = treatment.status || 'registrado';
        var isSuspended = status === 'suspendido' || status === 'suspended';
        var isExplicitActive = status === 'activo' || status === 'active';
        var statusClass = isSuspended ? 'status-suspended' : (isExplicitActive ? 'status-active' : '');
        var statusLabel = treatment.accion ? escapeHtml(treatment.accion) : isSuspended ? 'Suspendido' : (isExplicitActive ? 'Activo' : 'Registrado');

        html += '<div class="treatment-item ' + statusClass + '">';
        html += '<div class="treatment-item__fila">';
        html += '<div>';
        html += '<div class="treatment-item__nombre">' + escapeHtml(name) + '</div>';
        html += '<div class="treatment-item__meta">';
        html += '<span class="treatment-type-badge">' + typeLabel + '</span>';
        if (dose) html += ' · ' + escapeHtml(dose);
        html += '</div>';
        if (reason) {
            html += '<div class="treatment-item__motivo">' + escapeHtml(reason) + '</div>';
        }
        html += '</div>';
        html += '<div class="treatment-item__lado">';
        html += '<div class="treatment-item__fecha">' + dateStr + '</div>';
        html += '<div class="treatment-item__estado ' + statusClass + '">' + statusLabel + '</div>';
        html += '</div>';
        html += '</div>';
        html += '</div>';
    });

    html += '</div>';
    container.innerHTML = html;
}

function populateKeyEvents() {
    var container = document.getElementById('keyEventsTimeline');
    if (!container) return;

    // Intentar usar el pipeline de eventos del módulo treatmentEventsManager (9B.5)
    if (typeof HubTools !== 'undefined' && HubTools.events &&
        typeof HubTools.events.extractTreatmentEvents === 'function' &&
        typeof HubTools.events.renderTreatmentTimeline === 'function') {

        try {
            var patientId = (window.patientSummary && window.patientSummary.idPaciente)
                || getPatientIdFromURL() || '';
            var prebiologicStatus = null;
            if (typeof HubTools.prebiologic !== 'undefined' &&
                typeof HubTools.prebiologic.getStatus === 'function' && patientId) {
                prebiologicStatus = HubTools.prebiologic.getStatus(patientId);
            }

            var allEvents = HubTools.events.extractTreatmentEvents(window.patientHistory, prebiologicStatus,
                window.R17Historia?.activa() ? R17Historia.actos(window.patientHistory.latestVisit) : undefined);

            // FILTRAR: solo eventos clínicos no puramente farmacológicos
            var clinicalEvents = allEvents.filter(function(e) {
                if (!e) return false;
                // Excluir eventos de tratamiento puro (ya están en Historial de Tratamientos)
                if (e.type === 'treatment_start' || e.type === 'treatment_change' || e.type === 'treatment_suspend') {
                    // PERO mantener si tiene efecto adverso asociado
                    if (e.metadata && e.metadata.hasAdverseEvent) return true;
                    return false;
                }
                // Excluir biológicos puros (ya están en Historial)
                if (e.type === 'biologic_start' || e.type === 'biologic_change') {
                    return false;
                }
                // Mantener: flare, remission, adverse_event, prebiologic_apto
                return true;
            });

            // Guardar en variable global para que los gráficos puedan acceder sin recalcular
            window.currentEvents = clinicalEvents;

            // Renderizar timeline
            if (window.R17Historia?.activa() && !clinicalEvents.length) {
                container.textContent = 'No hay eventos clínicos registrados.';
                return;
            }
            HubTools.events.renderTreatmentTimeline(clinicalEvents, 'keyEventsTimeline');
            return;
        } catch (e) {
            console.warn('[Dashboard] Error en pipeline de eventos terapéuticos:', e);
            // Fallback al comportamiento anterior
        }
    }

    // Fallback: comportamiento original con keyEvents del patientHistory
    var events = window.patientHistory.keyEvents || [];
    if (!events.length) {
        container.innerHTML = '<p class="empty-message">No hay eventos clínicos registrados.</p>';
        return;
    }

    container.innerHTML = events.map(function (event) {
        return '<div class="timeline-item event-type-' + event.type + '">' +
            '<div class="timeline-marker"></div>' +
            '<div class="timeline-date">' + formatDate(event.date) + '</div>' +
            '<div class="timeline-content">' +
            '<div class="timeline-title">' + capitalizeFirst(event.type) + '</div>' +
            '<div class="timeline-description">' + escapeHtml(event.description) + '</div>' +
            '</div></div>';
    }).join('');
}

// ============================================
// EVENTOS TERAPÉUTICOS — Anotaciones en gráficos (9B.6)
// ============================================

/**
 * Obtiene anotaciones de eventos terapéuticos para los gráficos Chart.js.
 * Usa window.currentEvents si ya fue poblado por populateKeyEvents.
 * @param {string[]} chartLabels - Labels del eje X del gráfico
 * @returns {Object} Objeto de anotaciones para merge en plugin annotation
 */
function getEventAnnotations(chartLabels) {
    if (typeof HubTools === 'undefined' || !HubTools.events ||
        typeof HubTools.events.buildChartAnnotationsFromEvents !== 'function') {
        return {};
    }

    // Usar eventos cacheados si están disponibles
    var events = window.currentEvents;
    if (!events || !events.length) {
        // Computar eventos si no están cacheados
        try {
            var patientId = (window.patientSummary && window.patientSummary.idPaciente)
                || getPatientIdFromURL() || '';
            var prebiologicStatus = null;
            if (typeof HubTools.prebiologic !== 'undefined' &&
                typeof HubTools.prebiologic.getStatus === 'function' && patientId) {
                prebiologicStatus = HubTools.prebiologic.getStatus(patientId);
            }
            if (typeof HubTools.events.extractTreatmentEvents === 'function') {
                events = HubTools.events.extractTreatmentEvents(window.patientHistory, prebiologicStatus,
                window.R17Historia?.activa() ? R17Historia.actos(window.patientHistory.latestVisit) : undefined);
                window.currentEvents = events;
            }
        } catch (e) {
            console.warn('[Dashboard] Error generando anotaciones de eventos:', e);
            return {};
        }
    }

    return HubTools.events.buildChartAnnotationsFromEvents(events || [], chartLabels);
}

// ============================================
// GRÁFICOS
// ============================================

function initActivityChart() {
    const canvas = document.getElementById('activityChart');
    const selector = document.getElementById('selectActivityIndex');
    const compareCheckbox = document.getElementById('compareActivityCheckbox');
    const compareSelector = document.getElementById('compareActivityIndexSelect');
    const emptyChartMessage = document.getElementById('emptyActivityChart');

    if (!canvas || !selector) return;

    if (selector.dataset.chartBound !== 'yes') {
        selector.dataset.chartBound = 'yes';
        selector.addEventListener('change', updateActivityChart);
        compareCheckbox.addEventListener('change', () => {
            compareSelector.classList.toggle('hidden', !compareCheckbox.checked);
            updateActivityChart();
        });
        compareSelector.addEventListener('change', updateActivityChart);
    }

    const primaryMetric = selector.value || 'basdai';
    const secondaryMetric = compareCheckbox.checked ? compareSelector.value : null;

    const chartData = prepareChartData(primaryMetric, secondaryMetric);
    actualizarLeyendaHistorico(chartData);

    if (chartData.datasets[0].data.filter(value => value !== null).length < 2) {
        emptyChartMessage.classList.remove('hidden');
        canvas.classList.add('hidden');
        if (window.activityChartInstance) window.activityChartInstance.destroy();
        window.activityChartInstance = null;
        return;
    }

    emptyChartMessage.classList.add('hidden');
    canvas.classList.remove('hidden');

    const ctx = canvas.getContext('2d');
    if (window.activityChartInstance) {
        window.activityChartInstance.destroy();
    }

    const treatmentAnnotations = (typeof HubTools !== 'undefined' && HubTools.events && HubTools.events.buildTreatmentDrugAnnotations)
        ? anotacionesTratamiento(chartData.labels, { maxVisible: 8 })
        : {};
    const eventAnnotations = getEventAnnotations(chartData.labels);
    const cutoffAnnotations = getCutoffAnnotations(primaryMetric, secondaryMetric, window.currentPathology);

    window.activityChartInstance = new Chart(ctx, {
        type: 'line',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: nxColor('texto'),
                    cornerRadius: 8,
                    padding: 12,
                    callbacks: {
                        afterLabel: ({ dataset, dataIndex }) => dataset.historicos[dataIndex] ? ETIQUETA_INDICE_HISTORICO : ''
                    }
                },
                annotation: {
                    annotations: {
                        ...cutoffAnnotations,
                        ...treatmentAnnotations,
                        ...eventAnnotations
                    }
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'month',
                        displayFormats: {
                            day: 'dd/MM/yyyy',
                            week: 'dd/MM/yyyy',
                            month: 'MMM yyyy',
                            quarter: 'MMM yyyy',
                            year: 'yyyy'
                        },
                        tooltipFormat: 'dd/MM/yyyy'
                    },
                    title: { display: true, text: 'Fecha' },
                    grid: { color: nxColor('borde') }
                },
                y: {
                    beginAtZero: true,
                    title: { display: true, text: getMetricLabel(primaryMetric) },
                    grid: { color: nxColor('borde') }
                },
                ...(secondaryMetric ? { y1: {
                    position: 'right',
                    beginAtZero: true,
                    title: { display: true, text: getMetricLabel(secondaryMetric) },
                    grid: { display: false }
                } } : {})
            },
            animation: {
                duration: 750,
                easing: 'easeOutQuart'
            }
        }
    });


}

function updateActivityChart() {
    const selector = document.getElementById('selectActivityIndex');
    const compareCheckbox = document.getElementById('compareActivityCheckbox');
    const compareSelector = document.getElementById('compareActivityIndexSelect');

    const primaryMetric = selector.value || 'basdai';
    const secondaryMetric = compareCheckbox.checked ? compareSelector.value : null;

    const chartData = prepareChartData(primaryMetric, secondaryMetric);
    actualizarLeyendaHistorico(chartData);

    if (chartData.datasets[0].data.filter(value => value !== null).length < 2) {
        document.getElementById('emptyActivityChart').classList.remove('hidden');
        document.getElementById('activityChart').classList.add('hidden');
        if (window.activityChartInstance) window.activityChartInstance.destroy();
        window.activityChartInstance = null;
        return;
    }

    document.getElementById('emptyActivityChart').classList.add('hidden');
    document.getElementById('activityChart').classList.remove('hidden');

    if (window.activityChartInstance) {
        window.activityChartInstance.data = chartData;
        window.activityChartInstance.options.scales.y.title.text = getMetricLabel(primaryMetric);
        if (secondaryMetric) {
            window.activityChartInstance.options.scales.y1 = {
                position: 'right',
                beginAtZero: true,
                title: { display: true, text: getMetricLabel(secondaryMetric) },
                grid: { display: false }
            };
        } else if (window.activityChartInstance.options.scales.y1) {
            delete window.activityChartInstance.options.scales.y1;
        }
        const treatmentAnnotations = (typeof HubTools !== 'undefined' && HubTools.events && HubTools.events.buildTreatmentDrugAnnotations)
            ? anotacionesTratamiento(chartData.labels, { maxVisible: 8 })
            : {};
        const eventAnnotations = getEventAnnotations(chartData.labels);
        const cutoffAnnotations = getCutoffAnnotations(primaryMetric, secondaryMetric, window.currentPathology);
        window.activityChartInstance.options.plugins.annotation.annotations = { ...cutoffAnnotations, ...treatmentAnnotations, ...eventAnnotations };
        window.activityChartInstance.update();
    } else {
        initActivityChart();
    }
}

function initPROChart() {
    const canvas = document.getElementById('proChart');
    const selector = document.getElementById('selectPRO');
    const compareCheckbox = document.getElementById('comparePROCheckbox');
    const compareSelector = document.getElementById('comparePROSelect');
    const emptyChartMessage = document.getElementById('emptyPROChart');

    if (!canvas || !selector) return;

    if (selector.dataset.chartBound !== 'yes') {
        selector.dataset.chartBound = 'yes';
        selector.addEventListener('change', updatePROChart);
        compareCheckbox.addEventListener('change', () => {
            compareSelector.classList.toggle('hidden', !compareCheckbox.checked);
            updatePROChart();
        });
        compareSelector.addEventListener('change', updatePROChart);
    }

    if (isSjogrenPathology()) {
        const conflicts = ['evaFatiga', 'evaDolor', 'evaGlobal'].filter(metric =>
            window.patientHistory.allVisits.some(visit => {
                const generic = parseStrictNumber(visit['EVA_' + metric.slice(3)] ?? visit[metric]);
                return generic !== null && generic !== getVisitMetric(visit, metric);
            }));
        let note = document.getElementById('sjogrenSourceNote');
        if (!note) {
            note = document.createElement('p');
            note.id = 'sjogrenSourceNote';
            selector.parentElement.after(note);
        }
        note.textContent = conflicts.length
            ? 'Solo se muestran valores específicos de Sjögren. Hay datos genéricos distintos o sin equivalente en ' + conflicts.map(getMetricLabel).join(', ') + '.'
            : '';
        note.hidden = !conflicts.length;
    }
    const primaryMetric = selector.value || 'evaDolor';
    const secondaryMetric = compareCheckbox.checked ? compareSelector.value : null;

    const chartData = prepareChartData(primaryMetric, secondaryMetric);

    if (chartData.datasets[0].data.filter(value => value !== null).length < 2) {
        emptyChartMessage.classList.remove('hidden');
        canvas.classList.add('hidden');
        if (window.proChartInstance) window.proChartInstance.destroy();
        window.proChartInstance = null;
        return;
    }

    emptyChartMessage.classList.add('hidden');
    canvas.classList.remove('hidden');

    const ctx = canvas.getContext('2d');
    if (window.proChartInstance) {
        window.proChartInstance.destroy();
    }

    const treatmentAnnotations = (typeof HubTools !== 'undefined' && HubTools.events && HubTools.events.buildTreatmentDrugAnnotations)
        ? anotacionesTratamiento(chartData.labels, { maxVisible: 6 })
        : {};
    const eventAnnotations = getEventAnnotations(chartData.labels);

    window.proChartInstance = new Chart(ctx, {
        type: 'line',
        data: chartData,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        padding: 20
                    }
                },
                tooltip: {
                    backgroundColor: nxColor('texto'),
                    cornerRadius: 8,
                    padding: 12
                },
                annotation: {
                    annotations: {
                        ...treatmentAnnotations,
                        ...eventAnnotations
                    }
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'month',
                        displayFormats: {
                            day: 'dd/MM/yyyy',
                            week: 'dd/MM/yyyy',
                            month: 'MMM yyyy',
                            quarter: 'MMM yyyy',
                            year: 'yyyy'
                        },
                        tooltipFormat: 'dd/MM/yyyy'
                    },
                    title: { display: true, text: 'Fecha' },
                    grid: { color: nxColor('borde') }
                },
                y: {
                    beginAtZero: true,
                    max: 10,
                    title: { display: true, text: getMetricLabel(primaryMetric) },
                    grid: { color: nxColor('borde') }
                },
                ...(secondaryMetric ? { y1: {
                    position: 'right',
                    beginAtZero: true,
                    max: 10,
                    title: { display: true, text: getMetricLabel(secondaryMetric) },
                    grid: { display: false }
                } } : {})
            },
            animation: {
                duration: 750,
                easing: 'easeOutQuart'
            }
        }
    });


}

function updatePROChart() {
    const canvas = document.getElementById('proChart');
    const selector = document.getElementById('selectPRO');
    const compareCheckbox = document.getElementById('comparePROCheckbox');
    const compareSelector = document.getElementById('comparePROSelect');
    const emptyChartMessage = document.getElementById('emptyPROChart');

    const primaryMetric = selector.value || 'evaDolor';
    const secondaryMetric = compareCheckbox.checked ? compareSelector.value : null;

    const chartData = prepareChartData(primaryMetric, secondaryMetric);

    if (chartData.datasets[0].data.filter(value => value !== null).length < 2) {
        emptyChartMessage.classList.remove('hidden');
        canvas.classList.add('hidden');
        if (window.proChartInstance) window.proChartInstance.destroy();
        window.proChartInstance = null;
        return;
    }

    emptyChartMessage.classList.add('hidden');
    canvas.classList.remove('hidden');

    if (window.proChartInstance) {
        window.proChartInstance.data = chartData;
        window.proChartInstance.options.scales.y.title.text = getMetricLabel(primaryMetric);
        if (secondaryMetric) {
            window.proChartInstance.options.scales.y1 = {
                position: 'right',
                beginAtZero: true,
                max: 10,
                title: { display: true, text: getMetricLabel(secondaryMetric) },
                grid: { display: false }
            };
        } else if (window.proChartInstance.options.scales.y1) {
            delete window.proChartInstance.options.scales.y1;
        }
        const treatmentAnnotations = (typeof HubTools !== 'undefined' && HubTools.events && HubTools.events.buildTreatmentDrugAnnotations)
            ? anotacionesTratamiento(chartData.labels, { maxVisible: 6 })
            : {};
        const eventAnnotations = getEventAnnotations(chartData.labels);
        window.proChartInstance.options.plugins.annotation.annotations = { ...treatmentAnnotations, ...eventAnnotations };
        window.proChartInstance.update();
    } else {
        initPROChart();
    }
}

// #1160: PCR registrada sin unidad (mg/L o mg/dL): se enseña tal cual, sin
// clasificarla ni dibujarla. null si no hay PCR o si su unidad consta.
function getPcrSinUnidad(visit) {
    if (HubTools.normalizer.pcrEnMgL(visit) !== null) return null;
    return parseStrictNumber(HubTools.normalizer.getCanonicalField(visit, 'pcr', ''));
}

function getVisitMetric(visit, metric) {
    if (metric === 'essdai') return HubTools.normalizer.cohortScore(visit, 'essdaiResult');
    if (metric === 'slicc') return HubTools.normalizer.cohortScore(visit, 'sliccSdi');
    if (isSjogrenPathology() && ['evaFatiga', 'evaDolor', 'evaGlobal'].includes(metric)) {
        return HubTools.normalizer.evaSjogren(visit, metric);
    }
    if (metric === 'pcr') return HubTools.normalizer.pcrEnMgL(visit);
    const fieldMap = {
        'basdai': ['basdaiResult', 'BASDAI', 'basdai'],
        'asdas': ['asdasCrpResult', 'ASDAS_CRP_Result', 'ASDAS_CRP', 'ASDAS', 'asdas'],
        'basfi': ['basfiResult', 'BASFI', 'basfi'],
        'haq': ['haqResult', 'HAQ_Total', 'HAQ', 'haq'],
        'lei': ['leiResult', 'LEI_Score', 'LEI', 'lei'],
        'rapid3': ['rapid3Result', 'RAPID3', 'RAPID3_Score', 'rapid3Total', 'rapid3'],
        'das28Crp': ['das28CrpResult', 'DAS28_CRP_Result', 'DAS28_CRP', 'das28Crp', 'DAS28-CRP'],
        'das28Esr': ['das28EsrResult', 'DAS28_ESR_Result', 'DAS28_ESR', 'das28Esr', 'DAS28-ESR'],
        'cdai': ['cdaiResult', 'CDAI_Result', 'CDAI', 'cdai'],
        'sdai': ['sdaiResult', 'SDAI_Result', 'SDAI', 'sdai'],
        'vsg': ['vsgResult', 'VSG', 'vsg'],
        'evaDolor': ['evaDolor', 'EVA_Dolor', 'eva_dolor'],
        'evaGlobal': ['evaGlobal', 'EVA_Global', 'eva_global'],
        'sledai2k': ['sledai2kResult', 'SLEDAI_2K_Result', 'SLEDAI_2K', 'SLEDAI', 'sledai2k', 'SLEDAI_Result', 'sledai'],
        'esspri': ['esspriResult', 'ESSPRI_Result', 'ESSPRI', 'esspri'],
        'essdai': ['essdaiResult', 'ESSDAI_Result', 'ESSDAI', 'essdai'],
        'slicc': ['sliccAcrSdi', 'SLICC_ACR_SDI', 'SLICC_SDI', 'SLICC', 'slicc'],
        'prednisona': ['dosisPrednisona', 'Dosis_Prednisona_Mg_Dia', 'prednisona', 'Prednisona'],
        'evaSequedadOral': ['evaSequedadOral', 'EVA_Sequedad_Oral', 'eva_sequedad_oral'],
        'evaSequedadOcular': ['evaSequedadOcular', 'EVA_Sequedad_Ocular', 'eva_sequedad_ocular'],
        'evaFatiga': ['evaFatiga', 'EVA_Fatiga', 'eva_fatiga'],
        'dapsa': ['dapsaResult', 'DAPSA_Result', 'DAPSA', 'dapsa'],
        'pasi': ['pasiResult', 'PASI_Score', 'PASI', 'pasi'],
        'bsa': ['bsaResult', 'BSA_Percentage', 'BSA', 'bsa']
    };

    const possibleFields = fieldMap[metric] || [metric];
    const invalidValues = ['NA', 'ND', '---', 'N/A', 'n/a', 'na'];

    for (const field of possibleFields) {
        const val = visit[field];
        if (val === null || val === undefined || val === '') continue;
        const strVal = String(val).trim();
        if (invalidValues.includes(strVal)) continue;
        const num = parseStrictNumber(strVal);
        if (num !== null) return num;
        return null;
    }

    return null;
}

const ETIQUETA_INDICE_HISTORICO = 'Histórico sin desglose verificable';

function actualizarLeyendaHistorico(chartData) {
    const nota = document.getElementById('indiceHistoricoNota');
    if (!nota) return;
    const suficientes = chartData.datasets[0].data.filter(v => v != null).length >= 2;
    nota.hidden = !suficientes || !chartData.datasets.some(d => d.historicos?.some(Boolean));
}

function campoIndiceConDesglose(metric) {
    if (metric === 'slicc' && isLESPathology()) return 'sliccSdi';
    if (metric === 'essdai' && isSjogrenPathology()) return 'essdaiResult';
    return '';
}

function esIndiceHistorico(visit, metric, value) {
    const campo = campoIndiceConDesglose(metric);
    return Boolean(campo && value != null && HubTools.scores.revisarIndiceRegistrado(visit, campo, value).historico);
}

function prepareChartData(primaryMetric, secondaryMetric = null) {
    const visits = Array.isArray(window.patientHistory.allVisits) ? [...window.patientHistory.allVisits] : [];
    visits.sort((a, b) => compareVisitDates(parseVisitDate(getVisitDate(a)), parseVisitDate(getVisitDate(b)), 'asc'));

    const labels = [];
    const primaryValues = [];
    const secondaryValues = [];
    const primaryHistorical = [];
    const secondaryHistorical = [];
    const compare = secondaryMetric && secondaryMetric !== primaryMetric;
    const mantenerHuecos = campoIndiceConDesglose(primaryMetric) || (compare && campoIndiceConDesglose(secondaryMetric));

    visits.forEach(visit => {
        const primaryValue = getVisitMetric(visit, primaryMetric);
        const secondaryValue = compare ? getVisitMetric(visit, secondaryMetric) : null;
        const visitDate = getVisitDate(visit);
        const dateObj = parseVisitDate(visitDate);
        if (primaryValue != null || secondaryValue != null || (mantenerHuecos && !isNaN(dateObj.getTime()))) {
            // Usar formato ISO para que Chart.js pueda parsear correctamente con escala de tiempo
            // Si la fecha es vlida, usar formato ISO; si no, usar la fecha original
            const isoDate = !isNaN(dateObj.getTime()) ? dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0') : String(visitDate);
            labels.push(isoDate);
            primaryValues.push(primaryValue ?? null);
            primaryHistorical.push(esIndiceHistorico(visit, primaryMetric, primaryValue));
            if (compare) {
                secondaryValues.push(secondaryValue ?? null);
                secondaryHistorical.push(esIndiceHistorico(visit, secondaryMetric, secondaryValue));
            }
        }
    });

    const datasets = [
        {
            label: getMetricLabel(primaryMetric),
            data: primaryValues,
            historicos: primaryHistorical,
            borderColor: COLORS.primary,
            backgroundColor: nxColor('serie-1', 0.1),
            fill: true,
            tension: 0.3,
            pointRadius: 5,
            pointHoverRadius: 7,
            pointBackgroundColor: primaryHistorical.some(Boolean)
                ? primaryHistorical.map(h => h ? nxColor('superficie') : COLORS.primary) : COLORS.primary,
            pointBorderColor: COLORS.primary,
            pointBorderWidth: primaryHistorical.some(Boolean) ? primaryHistorical.map(h => h ? 2 : 1) : 1,
            yAxisID: 'y'
        }
    ];

    if (compare) {
        datasets.push({
            label: getMetricLabel(secondaryMetric),
            data: secondaryValues,
            historicos: secondaryHistorical,
            borderColor: nxColor('serie-3'),
            backgroundColor: nxColor('serie-3', 0.1),
            fill: false,
            tension: 0.3,
            pointRadius: 5,
            pointHoverRadius: 7,
            pointBackgroundColor: secondaryHistorical.some(Boolean)
                ? secondaryHistorical.map(h => h ? nxColor('superficie') : nxColor('serie-3')) : nxColor('serie-3'),
            pointBorderColor: nxColor('serie-3'),
            pointBorderWidth: secondaryHistorical.some(Boolean) ? secondaryHistorical.map(h => h ? 2 : 1) : 1,
            yAxisID: 'y1'
        });
    }

    return { labels, datasets };
}

function getMetricLabel(metric) {
    const labels = {
        basdai: 'BASDAI',
        asdas: 'ASDAS-CRP',
        basfi: 'BASFI',
        haq: 'HAQ',
        lei: 'LEI',
        rapid3: 'RAPID3',
        das28Crp: 'DAS28-CRP',
        das28Esr: 'DAS28-ESR',
        cdai: 'CDAI',
        sdai: 'SDAI',
        pcr: 'PCR (mg/L)',
        vsg: 'VSG',
        evaDolor: 'EVA Dolor',
        evaGlobal: 'EVA Global',
        sledai2k: 'SLEDAI-2K',
        esspri: 'ESSPRI',
        essdai: 'ESSDAI',
        slicc: 'SLICC/ACR SDI',
        prednisona: 'Prednisona (mg/día)',
        evaSequedadOral: 'EVA Sequedad Oral',
        evaSequedadOcular: 'EVA Sequedad Ocular',
        evaFatiga: 'EVA Fatiga',
        dapsa: 'DAPSA',
        pasi: 'PASI',
        bsa: 'BSA'
    };
    return labels[metric] || metric.toUpperCase();
}

function getCutoffAnnotations(primaryMetric, secondaryMetric, pathology) {
    const annotations = {};
    const cutoffs = HubTools.dashboard.activityCutoffs || {};

    const addCutoffLine = (metric, axisID, color, value, label) => {
        if (value !== undefined) {
            annotations[`${metric}-${label}`] = {
                type: 'line',
                yMin: value,
                yMax: value,
                borderColor: color,
                borderWidth: 1,
                borderDash: [5, 5],
                label: {
                    content: label,
                    display: true,
                    position: 'start',
                    color: color,
                    font: { size: 10 }
                },
                scaleID: axisID
            };
        }
    };

    const processMetricCutoffs = (metricKey, scaleID) => {
        if (metricKey === 'basdai' || metricKey === 'haq') return;
        const cutoffKeyMap = { das28Crp: 'das28', das28Esr: 'das28', cdai: 'cdai', sdai: 'sdai', rapid3: 'rapid3', asdas: 'asdas', sledai2k: 'sledai2k', esspri: 'esspri', essdai: 'essdai' };
        const metricCutoffs = cutoffs[cutoffKeyMap[metricKey] || metricKey];
        if (metricCutoffs?.bands) {
            const rule = metricCutoffs.bands;
            const colors = [COLORS.lowActivity, COLORS.moderate, COLORS.highActivity];
            rule.boundaries.forEach((value, i) => {
                const label = (i === 2 ? '> ' : '≥ ') + String(value).replace('.', ',') + ' ' + rule.notes[i + 1];
                addCutoffLine(metricKey, scaleID, colors[i], value, label);
            });
            return;
        }
        if (metricCutoffs) {
            if (metricCutoffs.remission !== undefined) addCutoffLine(metricKey, scaleID, COLORS.remission, metricCutoffs.remission, 'Remisi\u00f3n');
            if (metricCutoffs.lowActivity !== undefined) addCutoffLine(metricKey, scaleID, COLORS.lowActivity, metricCutoffs.lowActivity, 'Baja Actividad');
            if (metricCutoffs.moderate !== undefined) addCutoffLine(metricKey, scaleID, COLORS.moderate, metricCutoffs.moderate, 'Actividad Moderada');
            if (metricCutoffs.high !== undefined) addCutoffLine(metricKey, scaleID, COLORS.highActivity, metricCutoffs.high, 'Alta Actividad');
        }
    };

    processMetricCutoffs(primaryMetric, 'y');
    if (secondaryMetric) {
        processMetricCutoffs(secondaryMetric, 'y1');
    }

    return annotations;
}

function getChartAnnotations(treatmentHistory, chartLabels, pathology) {
    const annotations = {};
    let annotationIndex = 0;

    treatmentHistory.forEach(treatment => {
        const startDate = new Date(treatment.startDate);
        const endDate = treatment.endDate ? new Date(treatment.endDate) : new Date();

        let startIndex = -1;
        let endIndex = -1;

        for (let i = 0; i < chartLabels.length; i++) {
            const chartDate = new Date(chartLabels[i]);
            if (chartDate >= startDate && (startIndex === -1 || chartDate < new Date(chartLabels[startIndex]))) {
                startIndex = i;
            }
            if (chartDate <= endDate && (endIndex === -1 || chartDate > new Date(chartLabels[endIndex]))) {
                endIndex = i;
            }
        }

        if (startIndex !== -1) {
            annotations[`treatment-${annotationIndex++}`] = {
                type: 'box',
                xMin: chartLabels[startIndex],
                xMax: endIndex !== -1 ? chartLabels[endIndex] : chartLabels[chartLabels.length - 1],
                backgroundColor: nxColor('serie-2', 0.1),
                borderColor: nxColor('serie-2', 0.5),
                borderWidth: 1,
                label: {
                    content: treatment.name,
                    display: true,
                    position: 'start',
                    color: COLORS.biologic,
                    font: { size: 10 }
                }
            };
        }
    });

    return annotations;
}

function showEmptyState(message = 'Busca un paciente para ver su panel.') {
    const emptyState = document.getElementById('emptyState');
    const dashboardContent = document.getElementById('dashboardContent');

    emptyState.classList.remove('hidden');
    dashboardContent.classList.add('hidden');

    const titleEl = document.getElementById('emptyStateTitle');
    const messageEl = document.getElementById('emptyStateSubtitle');
    if (titleEl) titleEl.textContent = 'Sin datos disponibles';
    if (messageEl) messageEl.textContent = message;
}

function getPathologyLabel(code) {
    if (!code) return 'Sin diagnóstico';
    const map = { 
        espa: 'Espondiloartritis Axial', 
        aps: 'Artritis Psoriásica', 
        ar: 'Artritis Reumatoide',
        les: 'Lupus eritematoso sistémico',
        sjogren: 'Síndrome de Sjögren' 
    };
    return map[code.toLowerCase()] || code.toUpperCase();
}

function getVisitDate(visit) {
    if (!visit) return '';
    return visit.fechaVisita || visit.Fecha_Visita || visit.date || '';
}

function pickValue(source, keys) {
    if (!source) return undefined;
    for (const key of keys) {
        if (source[key] !== undefined && source[key] !== null && source[key] !== '') {
            return source[key];
        }
    }
    return undefined;
}

function formatBiomarker(value) {
    if (value === null || value === undefined || value === '' || value === false) return 'No analizado';
    const normalized = value.toString().toLowerCase();
    if (normalized === 'positivo' || normalized === 'positive') return 'Positivo';
    if (normalized === 'negativo' || normalized === 'negative') return 'Negativo';
    if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'No analizado';
    return capitalizeFirst(value);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = parseVisitDate(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function escapeHtml(text) {
    if (!text) return '';
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function calculateAge(birthDate) {
    const date = new Date(birthDate);
    if (Number.isNaN(date.getTime())) return '';
    const diff = Date.now() - date.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

// #1160: años cumplidos desde el inicio de síntomas (solo se recoge en Primera
// visita; se busca en todas). Sin fecha válida o futura: «No consta».
function formatDiseaseYears(visits) {
    const now = new Date();
    const inicio = visits
        .map((visit) => parseVisitDate(pickValue(visit, ['Inicio_Sintomas', 'inicioSintomas'])))
        .find((fecha) => !Number.isNaN(fecha.getTime()) && fecha <= now);
    if (!inicio) return 'No consta';
    let years = now.getFullYear() - inicio.getFullYear();
    if (now.getMonth() < inicio.getMonth() || (now.getMonth() === inicio.getMonth() && now.getDate() < inicio.getDate())) years -= 1;
    if (years < 1) return 'Menos de 1 año';
    return years === 1 ? '1 año' : `${years} años`;
}

function capitalizeFirst(text) {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function getLastItem(list) {
    if (!Array.isArray(list) || !list.length) return null;
    return list[list.length - 1];
}

function renderPrebiologicBadge(cip, latestVisit) {
    var container = document.getElementById('prebiologicBadgeContainer');
    if (!container) return;

    if (!cip) {
        container.style.display = 'none';
        container.innerHTML = '';
        return;
    }

    var badgeHTML = '';
    if (
        typeof HubTools !== 'undefined' &&
        HubTools.prebiologic &&
        typeof HubTools.prebiologic.getBadgeHTML === 'function'
    ) {
        badgeHTML = HubTools.prebiologic.getBadgeHTML(cip, latestVisit || {});
    }

    if (badgeHTML) {
        container.innerHTML = badgeHTML;
        container.style.display = '';
    } else {
        container.style.display = 'none';
        container.innerHTML = '';
    }
}

// ============================================
// EXPONER FUNCIONES GLOBALES
// ============================================
window.goToPage = goToPage;
window.getPatientIdFromURL = getPatientIdFromURL;
window.loadPatientBundle = loadPatientBundle;
window.populateDashboard = populateDashboard;
window.populateTreatmentHistory = populateTreatmentHistory;
window.populateKeyEvents = populateKeyEvents;
window.showEmptyState = showEmptyState;
window.formatBiomarker = formatBiomarker;
window.formatDate = formatDate;
window.escapeHtml = escapeHtml;
window.calculateAge = calculateAge;
window.formatDiseaseYears = formatDiseaseYears;
window.capitalizeFirst = capitalizeFirst;
window.initActivityChart = initActivityChart;
window.updateActivityChart = updateActivityChart;
window.initPROChart = initPROChart;
window.updatePROChart = updatePROChart;
window.prepareChartData = prepareChartData;
window.getChartAnnotations = getChartAnnotations;
window.getCutoffAnnotations = getCutoffAnnotations;
window.getEventAnnotations = getEventAnnotations;
window.getVisitMetric = getVisitMetric;
window.exportVisitsToCSV = exportVisitsToCSV;

/**
 * Placeholder para resaltar un evento en el gráfico al hacer click en el timeline.
 * Implementación futura: desplazar chart, aplicar highlight visual al punto correspondiente.
 * @param {string} eventId - ID del evento a resaltar
 */
window.highlightChartEvent = function (eventId) {
    console.log('[Dashboard] highlightChartEvent llamado con:', eventId);
    // TODO: Implementar resaltado visual en el gráfico (9B.6 - futuro)
};
















