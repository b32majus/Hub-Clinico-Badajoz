'use strict';

let quickViewMount = null;

const PATHOLOGY_LABELS = {
    espa: 'Espondiloartritis axial',
    aps: 'Artritis psoriásica',
    ar: 'Artritis Reumatoide',
    les: 'Lupus eritematoso sistémico (LES)',
    sjogren: 'Síndrome de Sjögren'
};

function labelForPathology(code) {
    const normalized = (code || '').toString().toLowerCase();
    return PATHOLOGY_LABELS[normalized] || (normalized ? normalized.toUpperCase() : 'Sin diagnóstico');
}

function coalesce(...values) {
    for (const value of values) {
        if (value !== undefined && value !== null && value !== '') {
            return value;
        }
    }
    return null;
}

function formatDisplayValue(value) {
    if (value === undefined || value === null || value === '') {
        return '—';
    }
    return value;
}

function formatDisplayDate(value) {
    if (!value) return '';
    if (typeof HubTools?.utils?.formatearFecha === 'function') {
        try {
            const formatted = HubTools.utils.formatearFecha(value);
            if (formatted) return formatted;
        } catch (error) {
            console.warn('formatearFecha (HubTools) falló, se usará valor original.', error);
        }
    }
    return value;
}

function inferPathologyFromPatientId(id) {
    var normalized = (id || '').toString().trim().toLowerCase();
    if (normalized.startsWith('esp')) return 'espa';
    if (normalized.startsWith('aps')) return 'aps';
    if (normalized.startsWith('ar')) return 'ar';
    return '';
}

function normalizeRecord(record, extra) {
    if (typeof HubTools?.normalizer?.normalizeRecord === 'function') {
        return HubTools.normalizer.normalizeRecord(record, extra);
    }
    return { ...(record || {}), ...(extra || {}) };
}

// === Indicador de estado de BD en sidebar ===

function ensureExcelFileInput() {
    var input = document.getElementById('excelFileInput') || document.getElementById('csvFileInput');
    if (input && input.id !== 'excelFileInput') {
        input.id = 'excelFileInput';
    }
    if (!input) {
        input = document.createElement('input');
        input.type = 'file';
        input.id = 'excelFileInput';
        input.accept = '.xlsx';
        input.hidden = true;
        document.body.appendChild(input);
    }
    return input;
}

function continuarConLibroR17() {
    if (window.abrirVolumenR17 && sessionStorage.getItem('hubSelectedProfessional') &&
        sessionStorage.getItem('hubClinicoDB')?.startsWith('R17E.')) {
        window.location.replace('modules/r17/sesion.html');
    }
}

async function loadDatabaseFromFile(file, hooks) {
    if (!file) return false;
    if (typeof HubTools === 'undefined' || !HubTools.data || !HubTools.data.loadDatabase) {
        hooks?.onError?.('Error: módulo dataManager no cargado. Recargue la página.');
        return false;
    }

    try {
        hooks?.onStart?.();
        const anterior = HubTools.data.perfilLibro?.();
        if ((anterior || sessionStorage.getItem('hubClinicoDB')) && document.getElementById('btnEstructurarCSV')) {
            hooks?.onError?.('Termina la visita y cambia el libro desde el inicio de Reuma.');
            return false;
        }
        if (ReumaEnCurso.pendiente() && !window.confirm('¿Cambiar de libro? Si se carga el nuevo Excel, se descartará la visita sin exportar.')) return false;
        var success = await HubTools.data.loadDatabase(file);
        if (!success) {
            hooks?.onError?.(HubTools.data.errorLibro || 'Error al cargar el archivo Excel. Verifique el formato y la consola.');
            return false;
        }

        if (anterior && anterior.carga !== HubTools.data.perfilLibro?.()?.carga) {
            HubTools.currentPatient?.clear?.();
            sessionStorage.removeItem('nexus.reuma.consulta');
            document.getElementById('searchResults')?.classList.add('hidden');
            quickViewMount?.overlay?.classList.add('hidden');
            document.body.classList.remove('quick-view-open');
            for (const key of ['HubClinico_PacienteActual','HubClinico_PrebiologicoActual','HubClinico_BorradorPrimeraVisita','HubClinico_BorradorSeguimiento']) sessionStorage.removeItem(key);
        }
        document.dispatchEvent(new CustomEvent('databaseLoaded'));
        ReumaEnCurso.proteger();
        hooks?.onSuccess?.(HubTools.data.getProfesionales().length);
        updateDbStatus();
        continuarConLibroR17();
        return true;
    } catch (error) {
        console.error('Error crítico al procesar el archivo:', error);
        hooks?.onError?.('Error crítico al procesar el archivo.');
        return false;
    }
}

function formatRelativeTime(timestamp) {
    var parsed = parseInt(timestamp, 10);
    if (!parsed) return '';
    var diffMs = Math.max(0, Date.now() - parsed);
    var diffMinutes = Math.floor(diffMs / 60000);
    if (diffMinutes < 60) return 'hace ' + diffMinutes + ' min';
    var diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return 'hace ' + diffHours + 'h';
    var diffDays = Math.floor(diffHours / 24);
    return 'hace ' + diffDays + ' días';
}

var HUB_DB_STALE_AFTER_MINUTES = 180;
var HUB_DB_LONG_SESSION_AFTER_MINUTES = 360;

function getDbStatusSnapshot() {
    var hasDb = !!sessionStorage.getItem('hubClinicoDB');
    var timestamp = parseInt(sessionStorage.getItem('hubClinicoDB_loadTime') || '', 10);
    var hasTimestamp = !isNaN(timestamp) && timestamp > 0;
    var isLimited = sessionStorage.getItem('hubClinicoDB_limited') === 'true';

    if (!hasDb) {
        return {
            state: 'empty',
            modifier: 'db-status-indicator--empty',
            icon: 'fa-database',
            label: 'BD no cargada',
            time: '',
            title: 'No hay base de datos cargada en esta sesión. Clic para cargar o recargar el Excel.'
        };
    }

    if (!hasTimestamp) {
        return {
            state: 'stale',
            modifier: 'db-status-indicator--stale',
            icon: 'fa-exclamation-triangle',
            label: 'BD en caché sin fecha',
            time: '· recargue la BD',
            title: 'Hay datos en caché, pero falta la hora de carga. Recargue el Excel para sincronizar la sesión.'
        };
    }

    var elapsedMinutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
    var ageText = formatRelativeTime(timestamp);
    var reasons = [];

    if (isLimited) {
        reasons.push('caché limitada');
    }

    if (elapsedMinutes >= HUB_DB_LONG_SESSION_AFTER_MINUTES) {
        reasons.push('sesión larga');
    }

    if (elapsedMinutes >= HUB_DB_STALE_AFTER_MINUTES || isLimited) {
        var staleTimeParts = [];
        if (ageText) staleTimeParts.push(ageText);
        staleTimeParts.push.apply(staleTimeParts, reasons);

        return {
            state: 'stale',
            modifier: 'db-status-indicator--stale',
            icon: 'fa-exclamation-triangle',
            label: 'BD potencialmente desactualizada',
            time: staleTimeParts.length ? '· ' + staleTimeParts.join(' · ') : '',
            title: 'La base de datos fue cargada ' + (ageText || 'en una sesión anterior') + '. Recárguela si el Excel cambió fuera de esta sesión.'
                + (isLimited ? ' La caché actual es limitada y puede no incluir todo el histórico.' : '')
        };
    }

    return {
        state: 'loaded',
        modifier: 'db-status-indicator--loaded',
        icon: 'fa-check-circle',
        label: 'BD cargada',
        time: ageText ? '· ' + ageText : '',
        title: 'Base de datos cargada ' + (ageText || 'en esta sesión') + '. Clic para recargar si hubo cambios externos en el Excel.'
    };
}

function updateDbStatus() {
    var indicator = document.getElementById('dbStatusIndicator');
    var icon = document.getElementById('dbStatusIcon');
    var label = document.getElementById('dbStatusLabel');
    var time = document.getElementById('dbStatusTime');
    if (!indicator || !icon || !label || !time) return;

    var snapshot = getDbStatusSnapshot();

    indicator.classList.remove('db-status-indicator--loaded', 'db-status-indicator--stale', 'db-status-indicator--empty');
    indicator.classList.add(snapshot.modifier);
    indicator.dataset.dbState = snapshot.state;
    indicator.title = snapshot.title;
    indicator.setAttribute('aria-label', snapshot.label + (snapshot.time ? '. ' + snapshot.time.replace(/^·\s*/, '') : ''));
    icon.className = 'fas ' + snapshot.icon + ' db-status-indicator__icon';
    label.textContent = snapshot.label;
    time.textContent = snapshot.time;
}

// === Sidebar unificado ===

function initSidebar() {
    // El profesional solo dura esta sesión de pestaña.
    var stored = sessionStorage.getItem('hubSelectedProfessional');
    var label = document.getElementById('currentProfessional');
    if (label && stored) label.textContent = stored;

    // Inicializar indicador de BD
    initDbStatusIndicator();
}

// === Sesi\u00f3n de profesional ===

function checkProfessionalSession() {
    var currentPage = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (currentPage === 'reuma_index.html') return;
    if (!sessionStorage.getItem('hubSelectedProfessional')) {
        window.location.href = 'reuma_index.html';
    }
}

function initSessionGate() {
    var gate = document.getElementById('sessionGate');
    if (!gate) return;

    // Si ya hay profesional, ocultar overlay y continuar
    if (sessionStorage.getItem('hubSelectedProfessional')) {
        gate.classList.add('hidden');
        return;
    }

    // Mostrar el overlay (arranca oculto por defecto en el HTML)
    gate.classList.remove('hidden');

    var stepLoad   = document.getElementById('gateStepLoad');
    var stepSelect = document.getElementById('gateStepSelect');
    var gateLoadBtn    = document.getElementById('gateLoadBtn');
    var gateExcelInput = document.getElementById('gateExcelInput');
    var gateError      = document.getElementById('gateLoadError');
    var gateProfSelect = document.getElementById('gateProfessionalSelect');
    var gateConfirmBtn = document.getElementById('gateConfirmBtn');

    import('./modules/nexus/acceso.js?v=644789_73846d').then(function (vista) {
        vista.reuma(gate);
    }).catch(function () { /* Se conserva la entrada R17 original. */ });

    function populateGateSelect() {
        if (!gateProfSelect || typeof HubTools === 'undefined') return;
        var pros = HubTools.data.getProfesionales() || [];
        gateProfSelect.innerHTML = '<option value="" disabled selected>Seleccionar profesional...</option>';
        pros.forEach(function(p) {
            var opt = document.createElement('option');
            opt.value = p.Nombre_Completo;
            opt.textContent = p.Nombre_Completo;
            gateProfSelect.appendChild(opt);
        });
    }

    function showSelectStep() {
        if (stepLoad) stepLoad.classList.add('hidden');
        if (stepSelect) stepSelect.classList.remove('hidden');
        populateGateSelect();
    }

    // Si la BD ya está en caché de esta pestaña, ir directamente al paso de selección
    if (sessionStorage.getItem('hubClinicoDB')) {
        showSelectStep();
    }

    window.r17CargarDemo = file => loadDatabaseFromFile(file,{onSuccess:()=>{ gate.dataset.libro = 'Libro R17 · Cinco casos de prueba'; showSelectStep(); },onError:message=>alert(message)});
    if (gateLoadBtn && gateExcelInput) {
        gateLoadBtn.addEventListener('click', function() {
            gateExcelInput.value = '';
            gateExcelInput.click();
        });
        gateExcelInput.addEventListener('change', function() {
            var file = gateExcelInput.files && gateExcelInput.files[0];
            if (!file) return;
            loadDatabaseFromFile(file, {
                onStart: function() {
                    if (gateError) gateError.classList.add('hidden');
                },
                onSuccess: function() {
                    gate.dataset.libro = file.name;
                    showSelectStep();
                },
                onError: function(message) {
                    if (gateError) { gateError.textContent = message; gateError.classList.remove('hidden'); }
                }
            });
            gateExcelInput.value = '';
        });
    }

    if (gateProfSelect) {
        gateProfSelect.addEventListener('change', function() {
            if (gateConfirmBtn) gateConfirmBtn.disabled = !gateProfSelect.value;
        });
    }

    if (gateConfirmBtn) {
        gateConfirmBtn.addEventListener('click', function() {
            var sel = gateProfSelect ? gateProfSelect.value : '';
            if (!sel) return;
            try {
                // Toda elección abre un contexto nuevo, también al repetir el nombre.
                for (const key of ['HubClinico_PacienteActual','HubClinico_PrebiologicoActual','HubClinico_BorradorPrimeraVisita','HubClinico_BorradorSeguimiento']) sessionStorage.removeItem(key);
                sessionStorage.setItem('nexus.reuma.turno', crypto.getRandomValues(new Uint32Array(4)).join('-'));
                sessionStorage.setItem('hubSelectedProfessional', sel);
            } catch {
                window.alert('No se pudo iniciar la sesión en esta pestaña. Revisa el almacenamiento del navegador.');
                return;
            }
            var label = document.getElementById('currentProfessional');
            if (label) label.textContent = sel;
            continuarConLibroR17();
            gate.classList.add('hidden');
        });
    }
}

function initDbStatusIndicator() {
    var indicator = document.getElementById('dbStatusIndicator');
    if (!indicator) return;

    if (!indicator.dataset.bound) {
        indicator.addEventListener('click', function() {
            var input = ensureExcelFileInput();
            input.value = '';
            input.click();
        });
        indicator.dataset.bound = 'true';
    }

    var input = ensureExcelFileInput();
    // Inicio ya vincula el mismo input a handleFileSelection. Una selección, una carga.
    if (!input.dataset.boundDbLoader && !document.getElementById('csvBtn')) {
        input.addEventListener('change', function() {
            var file = input.files && input.files[0];
            if (!file) return;
            loadDatabaseFromFile(file, {
                onSuccess: function(professionalCount) {
                    if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                        HubTools.utils.mostrarNotificacion(
                            'Base de datos cargada (' + professionalCount + ' profesionales).',
                            'success'
                        );
                    }
                },
                onError: function(message) {
                    if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                        HubTools.utils.mostrarNotificacion(message, 'error');
                    }
                }
            });
            input.value = '';
        });
        input.dataset.boundDbLoader = 'true';
    }

    if (!window.__hubDbStatusListenersBound) {
        window.addEventListener('databaseLoaded', updateDbStatus);
        document.addEventListener('databaseLoaded', updateDbStatus);
        window.addEventListener('focus', updateDbStatus);
        document.addEventListener('visibilitychange', function() {
            if (!document.hidden) {
                updateDbStatus();
            }
        });
        window.__hubDbStatusListenersBound = true;
    }

    if (window.__hubDbStatusInterval) clearInterval(window.__hubDbStatusInterval);
    window.__hubDbStatusInterval = setInterval(updateDbStatus, 60000);
    updateDbStatus();
}


function escapeQuickViewHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function renderQuickViewMetric(label, value) {
    return '<div class="quick-view-metric-card"><div class="quick-view-metric-card__label">' + escapeQuickViewHtml(label) + '</div><div class="quick-view-metric-card__value">' + escapeQuickViewHtml(value) + '</div></div>';
}

function renderQuickViewEmptyState(id) {
    return '<div class="quick-view-empty-card"><i class="fas fa-search quick-view-empty-card__icon" aria-hidden="true"></i><p class="quick-view-empty-card__text">No se encontraron resultados para el ID proporcionado (' + escapeQuickViewHtml(id) + ').</p><p class="quick-view-empty-card__subtext">¿Desea crear una nueva historia clínica para este paciente?</p><a href="primera_visita.html" class="action-btn primary-btn quick-view-link-btn"><i class="fas fa-plus-circle quick-view-inline-icon" aria-hidden="true"></i>Crear Nueva Historia Clínica</a></div>';
}

function renderQuickViewNewPatient(id) {
    return '<div class="quick-view-empty-card"><div class="quick-view-empty-card__hero"><i class="fas fa-user-plus quick-view-empty-card__icon quick-view-empty-card__icon--primary" aria-hidden="true"></i><h3 class="quick-view-empty-card__title">Nuevo Paciente</h3><p class="quick-view-empty-card__text quick-view-empty-card__text--tight">Se procederá a crear una nueva historia clínica</p></div><div class="quick-view-patient-chip"><div class="quick-view-patient-chip__row"><i class="fas fa-id-card quick-view-patient-chip__icon" aria-hidden="true"></i><div class="quick-view-patient-chip__content">                    <div class="quick-view-patient-chip__label">CIP</div><div class="quick-view-patient-chip__value">' + escapeQuickViewHtml(id) + '</div></div></div></div><div class="quick-view-empty-card__actions"><a href="primera_visita.html" class="action-btn primary-btn quick-view-link-btn quick-view-link-btn--spaced"><i class="fas fa-plus-circle quick-view-inline-icon" aria-hidden="true"></i>Crear Primera Visita</a><button type="button" class="quick-view-secondary-btn" id="quickViewCancelNewPatient"><i class="fas fa-times-circle quick-view-inline-icon" aria-hidden="true"></i>Cancelar</button></div></div>';
}

function createQuickViewOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'quickViewOverlay';
    overlay.className = 'quick-view-overlay hidden';
    overlay.innerHTML = `
        <div class="quick-view-backdrop" data-quick-view-close></div>
        <section id="searchResults" class="search-results quick-view-panel hidden" aria-live="polite">
            <header class="results-header">
                <div>
                    <h2 id="searchResultsTitle" class="results-title">Resultados de B\u00fasqueda</h2>
                    <p id="searchResultsSubtitle" class="results-subtitle"></p>
                </div>
                <button type="button" class="quick-view-close-btn" id="closeQuickView" data-quick-view-close aria-label="Cerrar vista r\u00e1pida">
                    <i class="fas fa-times"></i>
                </button>
            </header>
            <div id="resultsContent" class="results-content"></div>
        </section>
    `;
    document.body.appendChild(overlay);

    const searchResults = overlay.querySelector('#searchResults');
    const resultsContent = overlay.querySelector('#resultsContent');
    const searchResultsTitle = overlay.querySelector('#searchResultsTitle');
    const searchResultsSubtitle = overlay.querySelector('#searchResultsSubtitle');

    const closeQuickView = () => {
        searchResults.classList.add('hidden');
        overlay.classList.add('hidden');
        document.body.classList.remove('quick-view-open');
        const dashboardContent = document.getElementById('dashboardContent');
        if (dashboardContent) {
            dashboardContent.classList.remove('hidden');
        }
    };

    overlay.addEventListener('click', (event) => {
        const trigger = event.target.closest('[data-quick-view-close]');
        if (trigger && !overlay.classList.contains('hidden')) {
            closeQuickView();
        }
    });

    if (!window.__hubQuickViewEscBound) {
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !overlay.classList.contains('hidden')) {
                closeQuickView();
            }
        });
        window.__hubQuickViewEscBound = true;
    }

    quickViewMount = {
        resultsContent,
        searchResults,
        searchResultsTitle,
        searchResultsSubtitle,
        overlay,
        close: closeQuickView
    };

    return quickViewMount;
}

function ensureQuickViewElements() {
    if (quickViewMount) {
        return quickViewMount;
    }

    const existingOverlay = document.getElementById('quickViewOverlay');
    if (existingOverlay) {
        const resultsContent = existingOverlay.querySelector('#resultsContent');
        const searchResults = existingOverlay.querySelector('#searchResults');
        const searchResultsTitle = existingOverlay.querySelector('#searchResultsTitle');
        const searchResultsSubtitle = existingOverlay.querySelector('#searchResultsSubtitle');

        if (resultsContent && searchResults && searchResultsTitle && searchResultsSubtitle) {
            quickViewMount = {
                resultsContent,
                searchResults,
                searchResultsTitle,
                searchResultsSubtitle,
                overlay: existingOverlay,
                close: () => {
                    searchResults.classList.add('hidden');
                    existingOverlay.classList.add('hidden');
                    document.body.classList.remove('quick-view-open');
                    const dashboardContent = document.getElementById('dashboardContent');
                    if (dashboardContent) {
                        dashboardContent.classList.remove('hidden');
                    }
                }
            };
            return quickViewMount;
        }
    }

    return createQuickViewOverlay();
}

function getMockPatientBundle(id) {
    if (typeof window.MockPatients?.getById !== 'function') {
        return null;
    }
    const mock = window.MockPatients.getById(id);
    if (!mock) {
        return null;
    }

    const visits = Array.isArray(mock.visits) ? [...mock.visits] : [];
    visits.sort((a, b) => new Date(b.fechaVisita) - new Date(a.fechaVisita));
    const latestVisit = visits[0] || {};
    const firstVisit = visits[visits.length - 1] || null;
    const pathologyCode = (mock.pathology || mock.summary.pathology || mock.summary.diagnosticoPrimario || '').toLowerCase();

    const treatmentHistory = Array.isArray(mock.treatmentHistory) ? mock.treatmentHistory.slice() : [];
    const activeTreatment = treatmentHistory.length ? treatmentHistory[treatmentHistory.length - 1] : null;

    const summary = {
        idPaciente: mock.summary.idPaciente,
        id: mock.summary.idPaciente,
        nombre: mock.summary.nombre,
        diagnostico: labelForPathology(pathologyCode),
        diagnosticoPrimario: pathologyCode,
        tratamientoActual: coalesce(mock.summary.tratamientoActual, latestVisit.biologicoSelect, activeTreatment?.name),
        fechaInicioTratamiento: activeTreatment?.startDate || '',
        ultimaVisita: latestVisit.fechaVisita || mock.summary.ultimaVisita || '',
        evaGlobal: coalesce(latestVisit.evaGlobal, latestVisit.EVA_Global),
        evaDolor: coalesce(latestVisit.evaDolor, latestVisit.EVA_Dolor),
        basdai: coalesce(latestVisit.basdaiResult, latestVisit.basdai),
        asdasCrp: coalesce(latestVisit.asdasCrpResult, latestVisit.asdasCrp),
        estadoPrebiologicoFinal: coalesce(latestVisit.estadoPrebiologicoFinal, latestVisit.Estado_Prebiologico_Final),
        fechaValidacionPrebiologico: coalesce(latestVisit.fechaValidacionPrebiologico, latestVisit.Fecha_Validacion_Prebiologico)
    };

    return {
        patient: summary,
        history: {
            allVisits: visits,
            latestVisit,
            firstVisit,
            pathology: pathologyCode,
            treatmentHistory,
            keyEvents: Array.isArray(mock.keyEvents) ? mock.keyEvents.slice() : []
        }
    };
}

function mapRecordToPatientSummary(record, history) {
    if (!record) return null;
    const normalizedRecord = normalizeRecord(record);
    const id = normalizedRecord.idPaciente;
    const nombre = normalizedRecord.nombrePaciente || 'Paciente sin nombre';
    const historyData = history && Array.isArray(history.allVisits) && history.allVisits.length > 0 ? history : null;
    const latestVisit = historyData ? normalizeRecord(historyData.latestVisit) : null;
    const pathologyCode = (normalizedRecord.pathology || normalizedRecord.diagnosticoPrimario || historyData?.pathology || '').toLowerCase();

    return {
        idPaciente: id,
        id,
        nombre,
        diagnostico: record.Diagnostico_Principal || record.diagnostico || labelForPathology(pathologyCode),
        diagnosticoPrimario: pathologyCode || normalizedRecord.diagnosticoPrimario,
        prescripciones: HubTools.medicacionVigente.resumen(historyData?.latestVisit || record, globalThis.R17Historia?.activa() ? R17Historia.dia() : undefined),
        ultimaVisita: coalesce(normalizedRecord.fechaVisita, latestVisit?.fechaVisita),
        evaGlobal: coalesce(normalizedRecord.evaGlobal, latestVisit?.evaGlobal),
        evaDolor: coalesce(normalizedRecord.evaDolor, latestVisit?.evaDolor),
        basdai: coalesce(normalizedRecord.basdaiResult, latestVisit?.basdaiResult),
        asdasCrp: coalesce(normalizedRecord.asdasCrpResult, latestVisit?.asdasCrpResult),
        das28Crp: coalesce(normalizedRecord.das28CrpResult, latestVisit?.das28CrpResult),
        das28Esr: coalesce(normalizedRecord.das28EsrResult, latestVisit?.das28EsrResult),
        cdai: coalesce(normalizedRecord.cdaiResult, latestVisit?.cdaiResult),
        sdai: coalesce(normalizedRecord.sdaiResult, latestVisit?.sdaiResult),
        haq: coalesce(normalizedRecord.haqResult, latestVisit?.haqResult),
        rapid3: coalesce(normalizedRecord.rapid3Result, latestVisit?.rapid3Result),
        estadoPrebiologicoFinal: coalesce(
            normalizedRecord.estadoPrebiologicoFinal,
            latestVisit?.estadoPrebiologicoFinal,
            latestVisit?.Estado_Prebiologico_Final
        ),
        fechaValidacionPrebiologico: coalesce(
            normalizedRecord.fechaValidacionPrebiologico,
            latestVisit?.fechaValidacionPrebiologico,
            latestVisit?.Fecha_Validacion_Prebiologico
        )
    };
}

// Navegación sin CIP en la dirección (#940): el paciente actual vive en
// HubTools.currentPatient y la página se pide por su nombre. Si la página
// no carga el módulo del paciente actual, se navega sin parámetros en
// lugar de lanzar un error de página.
function goToPageWithCurrentPatient(page, patientId, pathology) {
    if (typeof HubTools !== 'undefined' && HubTools.currentPatient && typeof HubTools.currentPatient.goTo === 'function') {
        HubTools.currentPatient.goTo(page, patientId, pathology);
        return;
    }
    window.location.href = page;
}

function navigateToDashboard(patientId, pathology) {
    if (!patientId) return;

    if (quickViewMount) {
        try {
            quickViewMount.searchResults?.classList.add('hidden');
            quickViewMount.overlay?.classList.add('hidden');
            document.body.classList.remove('quick-view-open');
            const dashboardContent = document.getElementById('dashboardContent');
            if (dashboardContent) {
                dashboardContent.classList.remove('hidden');
            }
        } catch (error) {
            console.warn('navigateToDashboard: error cerrando quick view', error);
        }
    }

    goToPageWithCurrentPatient('dashboard_paciente.html', patientId, pathology || '');
}

// REU-09.2A · La revisión apunta a un acto del libro de esta pestaña.
// No guarda una copia de la visita ni pone datos del paciente en la URL.
const consultaVisita = (() => {
    const clave = 'nexus.reuma.consulta';
    const turno = () => sessionStorage.getItem('nexus.reuma.turno');
    const carga = () => HubTools.data.perfilLibro()?.carga;
    const activo = () => HubTools.currentPatient?.get()?.id || '';
    const texto = v => String(v ?? '').trim();
    const fecha = f => HubTools.reumaProfile.lab.fecha(f.Fecha_Visita);
    const destino = f => {
        switch (texto(f.Tipo_Visita).toLowerCase()) {
            case 'primera visita': return 'primera_visita.html';
            case 'seguimiento': return 'seguimiento.html';
            default: return '';
        }
    };
    function opciones(cip, filas) {
        const lista = filas.filter(f => texto(f.ID_Paciente) === cip);
        const ids = new Map();
        for (const f of lista) {
            const id = texto(f.Acto_ID);
            ids.set(id, (ids.get(id) || 0) + 1);
        }
        const validas = lista.filter(f => texto(f.Acto_ID) && ids.get(texto(f.Acto_ID)) === 1 &&
            destino(f) && fecha(f) && HubTools.reumaProfile.hojas.includes(f.pathology?.toUpperCase()) &&
            f.diagnosticoPrimario === f.pathology).sort((a,b) => fecha(b).localeCompare(fecha(a)));
        if (globalThis.R17Historia?.activa()) {
            try {
                if (validas.length !== lista.length) throw Error('Actos inválidos');
                const cadenas = [...new Set(validas.map(f=>f.pathology))].map(dx =>
                    R17Historia.cadena(validas.filter(f=>f.pathology===dx)).reverse());
                return {ultimas:cadenas.map(c=>c[0]), validas:cadenas.flat(), dudosa:false};
            } catch (e) {
                return {ultimas:[], validas, dudosa:true};
            }
        }
        const ultimas = validas.filter(f => fecha(f) === fecha(validas[0]));
        const dudosa = lista.some(f => !validas.includes(f) && (!fecha(f) || !ultimas.length || fecha(f) >= fecha(ultimas[0])));
        return { ultimas, dudosa, validas };
    }
    function referencia(cip) {
        const r = JSON.parse(sessionStorage.getItem(clave) || 'null');
        if (!r || r.cip !== cip || cip !== activo() || !ReumaEnCurso.admite(cip) ||
            !r.carga || carga() !== r.carga || !r.turno || turno() !== r.turno ||
            !sessionStorage.getItem('hubSelectedProfessional')) return null;
        return r;
    }
    function recordar(cip, f, llave) {
        if (activo() !== cip || !turno() || !carga() || !ReumaEnCurso.admite(cip)) throw Error();
        sessionStorage.setItem(clave, JSON.stringify({ llave, turno:turno(), carga:carga(), cip, acto:texto(f.Acto_ID) }));
    }
    function resolver() {
        const llave = new URLSearchParams(location.search).get('consulta');
        const r = referencia(activo());
        if (!llave || r?.llave !== llave) return null;
        const { ultimas, validas } = opciones(r.cip, HubTools.data.getPatientHistory(r.cip).allVisits);
        const r17 = globalThis.R17Historia?.activa();
        const f = (r17 ? validas : ultimas).find(f => texto(f.Acto_ID) === r.acto && location.pathname.endsWith('/' + destino(f)));
        if (!f) return null;
        const anteriores = r17 ? validas.slice(validas.indexOf(f)+1).filter(v=>v.pathology===f.pathology)
            : validas.filter(v => v.pathology === f.pathology && fecha(v) < fecha(f));
        return { fila:f, anteriores };
    }
    function ordenar(history, f, validas) {
        if (globalThis.R17Historia?.activa()) {
            const allVisits = validas.filter(v=>v.pathology===f.pathology);
            return { ...history, pathology:f.pathology, latestVisit:f, allVisits, firstVisit:allVisits.at(-1) };
        }
        return { ...history, pathology:f.pathology, latestVisit:f, allVisits:[f,...validas.filter(v => v !== f)] };
    }
    // El mismo acto guía el resumen, la consulta y la nueva captura. En empate nunca decide la fila.
    function escoger(cip, history, aceptar, cancelar, desdeCaptura = false) {
        const filas = history?.allVisits;
        if (!carga() || !filas?.length || !filas.some(f => f.ID_Paciente != null)) return aceptar(history);
        // Los libros antiguos sin Acto_ID conservan
        // su precarga por fecha única, pero nunca habilitan una consulta exacta.
        const perfil = HubTools.reumaProfile;
        if ([perfil.version, perfil.revision, 'consulta'].includes(HubTools.data.perfilLibro()?.version) &&
            filas.every(f => !texto(f.Acto_ID))) {
            const ordenadas = filas.filter(f => texto(f.ID_Paciente) === cip && fecha(f))
                .sort((a,b) => fecha(b).localeCompare(fecha(a)));
            if (ordenadas.length === filas.length && (!ordenadas[1] || fecha(ordenadas[0]) !== fecha(ordenadas[1])))
                return aceptar(ordenar(history, ordenadas[0], ordenadas));
        }
        const { ultimas, dudosa, validas } = opciones(cip, filas);
        const fijar = f => aceptar(ordenar(history, f, validas));
        const ref = (desdeCaptura || ReumaEnCurso.pendiente()) && referencia(cip);
        const previa = ref && ultimas.find(f => texto(f.Acto_ID) === ref.acto);
        if (previa) return fijar(previa);
        if (ultimas.length === 1 && !dudosa) return fijar(ultimas[0]);
        const opcionesActo = ultimas.map(f => [
            [fecha(f).split('-').reverse().join('/'), f.Tipo_Visita, labelForPathology(f.pathology),
                f.Profesional, 'Acto ' + texto(f.Acto_ID).slice(-8)].filter(Boolean).join(' · '),
            () => fijar(f)
        ]);
        ReumaEnCurso.elegir(ultimas.length ? 'Elige la visita de referencia' : 'No se ha podido identificar la visita',
            dudosa ? 'Hay registros sin fecha o sin identificación inequívoca. Revisa el libro antes de usar otro acto.'
                : globalThis.R17Historia?.activa() ? 'Elige la patología del seguimiento.' : 'Hay varias visitas en la misma fecha. Selecciona la que corresponde.',
            [...opcionesActo,['Cancelar',cancelar]],cancelar);
    }
    function precargar(cip, history) {
        return new Promise(resolve => escoger(cip,history,h => {
            if (h?.latestVisit?.Acto_ID) recordar(cip,h.latestVisit);
            resolve(h);
        }, () => resolve(null), true));
    }
    function enlazar(cip, f) {
        const enlace = document.getElementById('quickViewUltimaLink');
        if (!enlace) return;
        if (!f?.Acto_ID || !carga() || !destino(f)) {
            const nota = document.createElement('span');
            nota.className = 'nx-campo__ayuda';
            nota.textContent = 'Sin visita identificable en este libro.';
            enlace.replaceWith(nota);
            return;
        }
        recordar(cip, f);
        function abrir(fila) {
            const llave = crypto.getRandomValues(new Uint32Array(4)).join('-');
            recordar(cip, fila, llave);
            location.assign(destino(fila) + '?consulta=' + llave);
        }
        if (globalThis.R17Historia?.activa()) {
            const lista=opciones(cip,HubTools.data.getPatientHistory(cip).allVisits).validas.filter(v=>v.pathology===f.pathology);
            if (lista.length>1) {
                const anterior=enlace.cloneNode(false);
                anterior.id='quickViewHistoricoR17';
                anterior.textContent='Revisar otra visita';
                anterior.addEventListener('click',event=>{
                    event.preventDefault();
                    const opciones=lista.slice(1).map(v=>[
                        [fecha(v).split('-').reverse().join('/'),v.Tipo_Visita,v.Profesional,'Acto '+texto(v.Acto_ID).slice(-8)].filter(Boolean).join(' · '),
                        ()=>abrir(v)
                    ]);
                    ReumaEnCurso.elegir('Visitas anteriores','La consulta es de solo lectura. El siguiente seguimiento partirá de la última visita.',[...opciones,['Cancelar',()=>{}]],()=>{});
                });
                enlace.after(anterior);
            }
        }
        enlace.addEventListener('click', event => {
            event.preventDefault();
            try {
                abrir(f);
            } catch {
                window.alert('No se pudo identificar la visita. Comprueba el libro y el paciente.');
            }
        });
    }
    return Object.freeze({ enlazar, resolver, escoger, precargar });
})();

function renderQuickViewLayout(viewModel) {
    return `
        <div class="quick-view-stack">
            <div class="patient-summary-card quick-view-summary-card">
                <div class="quick-view-summary-card__body">
                    <div class="quick-view-eyebrow">Paciente</div>
                    <div class="quick-view-patient-name">${escapeQuickViewHtml(viewModel.patientName)}</div>
                    <div class="quick-view-meta">
                        <span><strong>CIP:</strong> ${escapeQuickViewHtml(viewModel.id)}</span>
                        <span><strong>Diagnóstico:</strong> ${escapeQuickViewHtml(viewModel.pathologyLabel)}</span>
                        <span><strong>Última visita:</strong> ${escapeQuickViewHtml(viewModel.lastVisit)}</span>
                    </div>
                </div>
                <button id="btnVerDashboardCompleto" class="action-btn purple-btn quick-view-dashboard-btn">
                    <i class="fas fa-chart-line" aria-hidden="true"></i>
                    Ver Dashboard Completo
                </button>
            </div>

            <div class="quick-view-two-col">
                <div class="patient-info-card quick-view-panel-card">
                    <h3 class="quick-view-panel-card__title">Resumen Clínico</h3>
                    <div class="quick-view-clinical-list">
                        <div><strong>${globalThis.R17Historia?.activa() ? 'Medicación y cambios previstos a fecha de hoy' : 'Prescripciones vigentes:'}</strong>
                            <ul id="quickViewMedicacion" class="reu-med-lista"></ul>
                        </div>
                        <div><strong>Evaluación global:</strong> ${escapeQuickViewHtml(formatDisplayValue(viewModel.evaGlobal))}</div>
                        ${['ar','espa'].includes(viewModel.pathologyCode) ? `<div><strong>${viewModel.pathologyCode === 'ar' ? 'DAS28-CRP' : 'BASDAI'}:</strong> ${escapeQuickViewHtml(formatDisplayValue(viewModel.pathologyCode === 'ar' ? viewModel.das28Crp : viewModel.basdai))}</div>` : ''}
                        ${globalThis.R17Historia?.activa() ? `
                        <div><strong>Prebiológico · Analítica:</strong> ${escapeQuickViewHtml(formatDisplayValue(viewModel.analitica))}</div>
                        <div><strong>Prebiológico · Medicina Preventiva:</strong> ${escapeQuickViewHtml(formatDisplayValue(viewModel.preventiva))}</div>
                        ` : `
                        <div><strong>Estado prebiológico:</strong> ${escapeQuickViewHtml(formatDisplayValue(viewModel.prebiologicStatus))}</div>
                        <div><strong>Validación prebiológica:</strong> ${escapeQuickViewHtml(formatDisplayValue(viewModel.prebiologicValidationDate))}</div>
                        <div><strong>Listo para biológico:</strong> ${escapeQuickViewHtml(formatDisplayValue(viewModel.biologicReadiness))}</div>
                        `}
                    </div>
                </div>

                <div class="patient-scores-card quick-view-panel-card">
                    <h3 class="quick-view-panel-card__title">Índices Clínicos</h3>
                    <div class="quick-view-metrics-grid">
                        ${viewModel.scoresHTML || '<p class="quick-view-empty-metrics">Sin datos registrados.</p>'}
                    </div>
                </div>
            </div>

            <div class="quick-view-two-col">
                <div class="patient-actions-card quick-view-panel-card">
                    <h3 class="quick-view-panel-card__title">Acciones rápidas</h3>
                    <div class="quick-view-actions">
                        <a href="seguimiento.html" id="quickViewSeguimientoLink" class="action-btn green-btn quick-view-action-link">
                            <i class="fas fa-clipboard-list" aria-hidden="true"></i> Registrar seguimiento
                        </a>
                        <a id="quickViewUltimaLink" href="#ultimaVisita" class="action-btn turquoise-btn quick-view-action-link">
                            <i class="fas fa-file-alt" aria-hidden="true"></i> Revisar última visita
                        </a>
                    </div>
                </div>
                <div class="patient-treatment-card quick-view-panel-card">
                    <h3 class="quick-view-panel-card__title">Notas adicionales</h3>
                    <p class="quick-view-note">Consulta el dashboard completo para revisar eventos clínicos, evolución de índices y periodos terapéuticos.</p>
                </div>
            </div>
        </div>
    `;
}

function resolveQuickViewPatient(id) {
    let patient = null;
    let historyData = null;
    let hasHistory = false;
    let isNewPatient = false;

    if (typeof HubTools?.data?.findPatientById === 'function') {
        const record = HubTools.data.findPatientById(id);
        if (record) {
            if (typeof HubTools.data.getPatientHistory === 'function') {
                const history = HubTools.data.getPatientHistory(id);
                if (history && Array.isArray(history.allVisits) && history.allVisits.length > 0) {
                    historyData = history;
                    hasHistory = true;
                } else if (history && Array.isArray(history)) {
                    historyData = {
                        allVisits: history,
                        latestVisit: history[0],
                        firstVisit: history[history.length - 1],
                        pathology: record.pathology || record.diagnosticoPrimario || ''
                    };
                    hasHistory = history.length > 0;
                } else {
                    historyData = history;
                }
            }
            patient = mapRecordToPatientSummary(record, historyData);
            isNewPatient = !hasHistory;
        }
    }

    if (!patient) {
        const mockBundle = getMockPatientBundle(id);
        if (mockBundle) {
            patient = mockBundle.patient;
            historyData = mockBundle.history;
            hasHistory = historyData.allVisits.length > 0;
            isNewPatient = !hasHistory;
        }
    }

    return { patient, historyData, hasHistory, isNewPatient };
}

function buildQuickViewScores(patient) {
    const isAR = normalizePathology(patient.diagnosticoPrimario || patient.pathologyCode) === 'ar';
    return [
        ['EVA GLOBAL', patient.evaGlobal],
        ['EVA DOLOR', patient.evaDolor],
        ['BASDAI', patient.basdai],
        ['ASDAS-CRP', patient.asdasCrp],
        ['DAS28-CRP', patient.das28Crp],
        ['DAS28-ESR', patient.das28Esr],
        ['CDAI', patient.cdai],
        ['SDAI', patient.sdai],
        ['HAQ-DI', patient.haq],
        ['RAPID3', patient.rapid3]
    ]
        .filter(function(metric) {
            if (isAR && metric[0] === 'ASDAS-CRP') return false;
            return metric[1] !== null && metric[1] !== undefined && metric[1] !== '';
        })
        .map(function(metric) {
            return renderQuickViewMetric(metric[0], metric[1]);
        })
        .join('');
}

function resolveQuickViewPrebiologic(id, historyData, patient) {
    const latestVisit = historyData?.latestVisit || {};
    if (typeof HubTools?.prebiologic?.resolvePrebiologicStatus === 'function') {
        const resolved = HubTools.prebiologic.resolvePrebiologicStatus(id, latestVisit);
        if (resolved && resolved.status) {
            return resolved;
        }
    }

    const rawState = coalesce(
        patient?.estadoPrebiologicoFinal,
        latestVisit?.estadoPrebiologicoFinal,
        latestVisit?.Estado_Prebiologico_Final
    );
    const rawDate = coalesce(
        patient?.fechaValidacionPrebiologico,
        latestVisit?.fechaValidacionPrebiologico,
        latestVisit?.Fecha_Validacion_Prebiologico
    );

    return {
        status: rawState || 'NO_EVALUADO',
        validationDate: rawDate || '',
        source: 'visit'
    };
}

function toBiologicReadiness(status) {
    if (status === 'APTO') return 'Sí';
    if (status === 'NO_APTO') return 'No';
    if (status === 'EN_CURSO') return 'En curso';
    return 'No evaluado';
}

function buildQuickViewModel(id, patient, historyData) {
    const pathologyCode = patient.diagnosticoPrimario || historyData?.pathology || '';
    const prebio = resolveQuickViewPrebiologic(id, historyData, patient);
    const prebioStatus = (prebio.status || 'NO_EVALUADO').replace(/_/g, ' ');
    const prebioDate = prebio.validationDate ? formatDisplayDate(prebio.validationDate) : 'Sin fecha';

    return {
        patientName: patient.nombre || 'Paciente sin nombre',
        id: id,
        pathologyCode: pathologyCode,
        pathologyLabel: labelForPathology(pathologyCode),
        lastVisit: formatDisplayDate(patient.ultimaVisita) || 'Sin registros',
        // Solo la demo interna carece de resumen estructurado.
        prescripciones: patient.prescripciones ?? { textos: [], mensaje: formatDisplayValue(patient.tratamientoActual) },
        evaGlobal: patient.evaGlobal,
        basdai: patient.basdai,
        das28Crp: patient.das28Crp,
        scoresHTML: buildQuickViewScores(patient),
        analitica: historyData?.latestVisit?.Estado_Prebiologico_Analitica,
        preventiva: historyData?.latestVisit?.Estado_Prebiologico_Medicina_Preventiva,
        prebiologicStatus: prebioStatus,
        prebiologicValidationDate: prebioDate,
        biologicReadiness: toBiologicReadiness(prebio.status || 'NO_EVALUADO')
    };
}

function showPatientResults(id, seleccionado) {
    if (!ReumaEnCurso.admite(id)) return;
    const quickView = ensureQuickViewElements();
    if (!quickView) {
        console.warn('showPatientResults: elementos de resultados no disponibles');
        return;
    }

    const { resultsContent, searchResults, searchResultsTitle, searchResultsSubtitle, overlay } = quickView;
    const dashboardContent = document.getElementById('dashboardContent');

    const revealQuickView = () => {
        if (overlay) {
            overlay.classList.remove('hidden');
            document.body.classList.add('quick-view-open');
            if (dashboardContent) {
                dashboardContent.classList.remove('hidden');
            }
        } else if (dashboardContent) {
            dashboardContent.classList.add('hidden');
        }
        searchResults.classList.remove('hidden');
    };
    const resolvedPatient = resolveQuickViewPatient(id);
    let patient = resolvedPatient.patient;
    let historyData = resolvedPatient.historyData;
    let isNewPatient = resolvedPatient.isNewPatient;

    if (!patient) {
        if (searchResultsTitle) searchResultsTitle.textContent = 'Paciente No Encontrado';
        if (searchResultsSubtitle) searchResultsSubtitle.textContent = '';
        resultsContent.innerHTML = renderQuickViewEmptyState(id);
        revealQuickView();
        return;
    }

    if (!isNewPatient && !seleccionado && historyData?.allVisits?.length) {
        return consultaVisita.escoger(id, historyData, h => showPatientResults(id, h), () => {});
    }
    if (seleccionado?.latestVisit?.Acto_ID) {
        historyData = seleccionado;
        patient = mapRecordToPatientSummary(seleccionado.latestVisit, seleccionado);
    }
    const patientName = patient.nombre || 'Paciente sin nombre';
    const pathologyCode = patient.diagnosticoPrimario || historyData?.pathology || '';

    if (isNewPatient) {
        if (searchResultsTitle) searchResultsTitle.textContent = 'Paciente Nuevo - Iniciar Primera Visita';
        if (searchResultsSubtitle) searchResultsSubtitle.textContent = `Paciente con CIP ${id} no tiene visitas registradas. Cree una nueva historia clínica.`;

        resultsContent.innerHTML = renderQuickViewNewPatient(id);
        document.getElementById('quickViewCancelNewPatient')?.addEventListener('click', () => {
            const sidebarSearch = document.getElementById('patientSearch');
            const centralSearch = document.getElementById('patientId');
            if (sidebarSearch) sidebarSearch.value = '';
            if (centralSearch) centralSearch.value = '';
        });
    } else {
        if (searchResultsTitle) searchResultsTitle.textContent = 'Paciente Encontrado - Opciones Disponibles';
        if (searchResultsSubtitle) searchResultsSubtitle.textContent = `Mostrando datos de ${patientName} (CIP: ${id})`;
        const modelo = buildQuickViewModel(id, patient, historyData);
        resultsContent.innerHTML = renderQuickViewLayout(modelo);
        HubTools.medicacionVigente.pintarResumen(document.getElementById('quickViewMedicacion'), modelo.prescripciones);
        // #940: el paciente que muestra la vista rápida pasa a ser el actual (un enlace
        // abierto en otra pestaña no hereda a otro paciente).
        if (typeof HubTools !== 'undefined' && HubTools.currentPatient && typeof HubTools.currentPatient.set === 'function') {
            sessionStorage.removeItem('nexus.reuma.consulta');
            if (!HubTools.currentPatient.set(id, pathologyCode)) return;
            consultaVisita.enlazar(id, historyData?.latestVisit);
        }

        const dashboardBtn = document.getElementById('btnVerDashboardCompleto');
        if (dashboardBtn) {
            dashboardBtn.addEventListener('click', () => navigateToDashboard(id, pathologyCode));
        }

        const seguimientoLink = document.getElementById('quickViewSeguimientoLink');
        if (seguimientoLink) {
            seguimientoLink.addEventListener('click', (event) => {
                event.preventDefault();
                if (ReumaEnCurso.navegar('seguimiento.html'))
                    goToPageWithCurrentPatient('seguimiento.html', id, pathologyCode);
            });
        }
    }

    revealQuickView();
}

// --- Navigation & Dirty Form Check ---
window.isFormDirty = window.isFormDirty || false;
window.markFormDirty = window.markFormDirty || function () { window.isFormDirty = true; };
window.resetFormDirty = window.resetFormDirty || function () { window.isFormDirty = false; };

function attemptNavigation(targetUrl) {
    if (!targetUrl) return;
    if (!ReumaEnCurso.navegar(targetUrl)) return;
    if (window.isFormDirty && !ReumaEnCurso.pendiente() && !window.confirm('¿Desea salir sin guardar los cambios?')) return;
    window.location.href = targetUrl;
}

window.addEventListener('beforeunload', event => {
    if (window.isFormDirty || document.getElementById('nxAvisoBorrador')) {
        event.preventDefault();
        event.returnValue = '';
    }
});

// --- Initialization on DOM Ready ---
document.addEventListener('DOMContentLoaded', function() {
    console.log('\uD83D\uDE80 Iniciando Hub Cl\u00ednico...');

    // Guardia de sesi\u00f3n: redirige a reuma_index.html si no hay profesional seleccionado
    checkProfessionalSession();

    // Inicializar sidebar (active link + profesional + BD status)
    initSidebar();

    // Inicializar logout

    // Session gate (solo en la portada Reuma: reuma_index.html)
    initSessionGate();

    // --- DOM Elements ---
    var csvBtn = document.getElementById('csvBtn');
    var csvFileInput = ensureExcelFileInput();
    var csvMessage = document.getElementById('csvMessage');
    var csvError = document.getElementById('csvError');

    // --- UI Feedback ---
    function clearMessages() {
        if (csvMessage) { csvMessage.classList.add('hidden'); csvMessage.textContent = ''; }
        if (csvError) { csvError.classList.add('hidden'); csvError.textContent = ''; }
    }

    function showCsvError(message) {
        if (!csvError) return;
        csvError.textContent = message;
        csvError.classList.remove('hidden');
        if (csvMessage) csvMessage.classList.add('hidden');
    }

    function showCsvSuccess(professionalCount) {
        if (!csvMessage) return;
        var ts = new Date();
        var formatted = ts.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        csvMessage.innerHTML =
            '<i class="fas fa-check-circle" aria-hidden="true"></i>' +
            '<span>Base de datos cargada (' + professionalCount + ' profesionales)</span>' +
            '<time datetime="' + ts.toISOString() + '">\u00daltima carga: ' + formatted + '</time>';
        csvMessage.classList.remove('hidden');
        if (csvError) csvError.classList.add('hidden');
    }

    // --- Database Loading ---
    async function handleFileSelection(file) {
        await loadDatabaseFromFile(file, {
            onStart: clearMessages,
            onSuccess: showCsvSuccess,
            onError: showCsvError
        });
    }

    // --- Event Listeners: Navigation Links ---
    // Escucha en el documento: los enlaces de <nx-shell> pueden pintarse después de
    // DOMContentLoaded (módulo async; los scripts van con defer, DESIGN.md §3).
    document.addEventListener('click', function(event) {
        var link = event.target && event.target.closest ? event.target.closest('[data-nav-link], nx-shell a[href]') : null;
        if (!link) return;
        event.preventDefault();
        attemptNavigation(link.getAttribute('href'));
    });

    // --- Event Listeners: CSV/Database Loading (bot\u00f3n de carga manual en reuma_index.html) ---
    if (csvBtn && csvFileInput) {
        csvBtn.addEventListener('click', function() {
            csvFileInput.value = '';
            csvFileInput.click();
        });
        csvFileInput.addEventListener('change', function() {
            var file = csvFileInput.files && csvFileInput.files[0];
            handleFileSelection(file);
            csvFileInput.value = '';
        });
    }

    // --- databaseLoaded: actualizar BD status ---
    document.addEventListener('databaseLoaded', function() {
        updateDbStatus();
    });

    // --- Event Listeners: Navigation Buttons ---
    var btnNueva = document.getElementById('btnNuevaVisita');
    var btnSeg   = document.getElementById('btnSeguimiento');
    var btnDash  = document.getElementById('btnDashboardPaciente');
    var btnStats = document.getElementById('btnDashboardServicio');
    if (btnNueva) btnNueva.addEventListener('click', function() { attemptNavigation('primera_visita.html'); });
    if (btnSeg)   btnSeg.addEventListener('click', function() { attemptNavigation('seguimiento.html'); });
    if (btnDash)  btnDash.addEventListener('click', function() { attemptNavigation('dashboard_search.html'); });
    if (btnStats) btnStats.addEventListener('click', function() { attemptNavigation('estadisticas.html'); });

    // --- B\u00fasqueda de pacientes: una sola pieza com\u00fan (#1115) ---
    // El \u00edndice se prepara una vez por lista; la pieza lo rehace al cargar otra BD.
    function pacientesBuscables() {
        var lista = [];
        var vistos = {};
        if (typeof HubTools !== 'undefined' && HubTools.data && typeof HubTools.data.getAllPatients === 'function') {
            var porCip = HubTools.data.indiceR17?.();
            (porCip || HubTools.data.getAllPatients()).forEach(function (p) {
                var id = p.ID_Paciente || p.idPaciente || p.ID;
                if (!id || vistos[id]) return;
                vistos[id] = true;
                lista.push({
                    id: id,
                    name: p.Nombre_Paciente || p.nombrePaciente || p.Nombre || '',
                    pathology: (p.pathology || p.diagnosticoPrimario || p.Diagnostico_Principal || '').toLowerCase()
                });
            });
        }
        if (typeof window.MockPatients !== 'undefined' && typeof window.MockPatients.list === 'function') {
            window.MockPatients.list().forEach(function (m) {
                if (!m.idPaciente || vistos[m.idPaciente]) return;
                vistos[m.idPaciente] = true;
                lista.push({
                    id: m.idPaciente,
                    name: m.nombre || '',
                    pathology: (m.pathology || m.diagnosticoPrimario || '').toLowerCase()
                });
            });
        }
        return lista;
    }

    function etiquetaPaciente(p) {
        if (p.pathology === 'espa') return 'EspA';
        if (p.pathology === 'aps') return 'APs';
        if (p.pathology === 'ar') return 'AR';
        return '';
    }

    var buscadorPacientes = window.NexusBuscadorPacientes;
    if (buscadorPacientes && typeof buscadorPacientes.conectarCampo === 'function') {
        var sidebarSearch = document.getElementById('patientSearch');
        if (sidebarSearch) {
            buscadorPacientes.conectarCampo(sidebarSearch, {
                obtenerPacientes: pacientesBuscables,
                id: function (p) { return p.id; },
                nombre: function (p) { return p.name; },
                etiqueta: etiquetaPaciente,
                alElegir: function (p) {
                    if (ReumaEnCurso.buscarDesdeCaptura(p.id)) showPatientResults(p.id);
                    else {
                        sidebarSearch.value = '';
                        sidebarSearch.dispatchEvent(new Event('input'));
                    }
                },
                botonLimpiar: document.getElementById('clearPatientSearch')
            });
        }
        var centralSearch = document.getElementById('patientId');
        if (centralSearch) {
            buscadorPacientes.conectarCampo(centralSearch, {
                obtenerPacientes: pacientesBuscables,
                id: function (p) { return p.id; },
                nombre: function (p) { return p.name; },
                etiqueta: etiquetaPaciente,
                alElegir: function (p) { showPatientResults(p.id); }
            });
            centralSearch.disabled = !!ReumaEnCurso.pendiente();
        }
    }

    // Atrás/Adelante: recuperar la ficha del paciente actual sin volver a buscar
    // ni escribir su CIP en la URL. La sesión y el borrador conservan sus guardas.
    if (location.pathname.endsWith('/reuma_index.html')) {
        window.addEventListener('pageshow', event => {
            const regreso = event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
            if (!regreso || document.getElementById('quickViewSeguimientoLink')?.getClientRects().length) return;
            const actual = HubTools.currentPatient?.get();
            if (actual?.id && HubTools.data.perfilLibro?.()?.carga && ReumaEnCurso.admite(actual.id))
                showPatientResults(actual.id);
        });
    }

    const busquedaLateral = ReumaEnCurso.consumirBusqueda();
    if (busquedaLateral) {
        window.addEventListener('load', () => showPatientResults(busquedaLateral), { once: true });
    }

    console.log('\u2705 Hub Cl\u00ednico inicializado correctamente');
});

