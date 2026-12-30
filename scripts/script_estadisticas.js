/**
 * Script de Estadísticas del Servicio - Dashboard Premium v2.0
 * Hub Clínico Reumatología
 */

// === ESTADO GLOBAL ===
let currentCohort = [];
let filteredCohort = [];
let chartInstances = {};
let currentPage = 1;
const PAGE_SIZE = 10;
let sortColumn = null;
let sortDirection = 'asc';
let activeFilters = {};

// Fail-safe copies for a missing/failed population read: distinct from the
// "no patients match the filters" empty state so an unavailable source is never
// rendered as a valid empty cohort.
const POPULATION_UNAVAILABLE_COPY = 'No hay datos cargados. Carga el Excel para consultar la cohorte.';
const POPULATION_ERROR_COPY = 'No se pudieron consultar los datos de la cohorte. Inténtalo de nuevo.';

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

// === PALETA DE COLORES UNIFICADA ===
// Actividad: escala ordenada (viridis), no los colores de estado de la app. Tratamientos: serie
// de categorías. «Otros» = gris de «sin dato».
// Con getters: se leen al dibujar, así un cambio de paleta (#1028) llega a los gráficos nuevos.
const COLORS = {
    get remission() { return nxColor('actividad-1'); },
    get lowActivity() { return nxColor('actividad-2'); },
    get moderate() { return nxColor('actividad-3'); },
    get highActivity() { return nxColor('actividad-4'); },
    get biologic() { return nxColor('serie-1'); },
    get fame() { return nxColor('serie-2'); },
    get systemic() { return nxColor('serie-3'); },
    get other() { return nxColor('serie-sin-dato'); },
    get primary() { return nxColor('serie-1'); },
    get secondary() { return nxColor('texto-suave'); },
    get border() { return nxColor('borde'); }
};

const applyFiltersAndRefresh = () => {
    updateActiveFiltersDisplay();
    updateDashboard();
};

const debouncedApplyFilters = debounce(applyFiltersAndRefresh, 250);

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

// Orden de presentación de la columna individual. El resumen mantiene todas las escalas.
const COHORT_TABLE_SCORES = {
    ESPA: [['basdaiResult', 'BASDAI']],
    LES: [['sledai2kResult', 'SLEDAI-2K'], ['sliccSdi', 'SLICC/ACR SDI']],
    SJOGREN: [['essdaiResult', 'ESSDAI'], ['esspriResult', 'ESSPRI']],
    APS: [['dapsaResult', 'DAPSA'], ['rapid3Result', 'RAPID3'], ['haqResult', 'HAQ', 2]],
    AR: [['das28CrpResult', 'DAS28-CRP', 2], ['das28EsrResult', 'DAS28-ESR', 2],
        ['cdaiResult', 'CDAI'], ['sdaiResult', 'SDAI'], ['rapid3Result', 'RAPID3']]
};

function getDisplayMetricForPatient(patient, pathology) {
    // Si hay filtro de estado, mostrar el índice filtrado, aunque coexista otro.
    const active = document.getElementById('filterActivityState')?.value;
    const index = document.getElementById('filterActivityIndex')?.value;
    const focused = active && active !== 'Todos' && {
        ASDAS: ['asdasCrpResult', 'ASDAS-CRP', 2],
        DAS28_CRP: ['das28CrpResult', 'DAS28-CRP', 2],
        DAS28_ESR: ['das28EsrResult', 'DAS28-ESR', 2]
    }[index];
    const candidates = focused ? [focused] : COHORT_TABLE_SCORES[pathology] || [];
    for (const [field, label, decimals = 1] of candidates) {
        const value = HubTools.normalizer.cohortScore(patient, field);
        if (value !== null) {
            const historico = HubTools.scores?.revisarIndiceRegistrado?.(patient, field, value).historico;
            return { label, value: value.toFixed(decimals) + (historico ? ' (histórico sin desglose verificable)' : '') };
        }
    }
    return { label: candidates[0]?.[1] || '', value: 'N/A' };
}

function getCohortPatientView(patient) {
    const normalized = normalizeRecord(patient);
    const pathology = (patient.pathology || normalized.diagnosticoPrimario || '')
        ? normalizePathology(patient.pathology || normalized.diagnosticoPrimario).toUpperCase()
        : '-';
    const metric = getDisplayMetricForPatient(patient, pathology);

    return {
        id: normalized.idPaciente || patient._id || patient.ID_Paciente || '-',
        nombre: normalized.nombrePaciente || patient._nombre || patient.Nombre || patient.Nombre_Paciente || '-',
        pathology,
        fecha: normalized.fechaVisita || patient._fecha || patient.Fecha_Visita || '',
        tratamiento: normalized.tratamientoActual || patient._tratamiento || patient.Tratamiento_Actual || 'No consta',
        metricValue: metric.value,
        metricLabel: metric.label
    };
}

// === INICIALIZACIÓN ===
document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ Iniciando Dashboard de Estadísticas v2.0...');

    // Configurar Chart.js globalmente
    configureChartDefaults();

    // Inicializar collapsibles usando HubTools
    // initializeFiltersCollapsible() must run first so it marks filtersHeader
    // with data-collapsible-initialized before inicializarCollapsibles() skips it
    initializeFiltersCollapsible();
    if (HubTools && HubTools.form && HubTools.form.inicializarCollapsibles) {
        HubTools.form.inicializarCollapsibles();
    }

    initializeFilters();
    initializeFilterTabs();
    initializeDatePresets();
    initializeTableControls();
    addEventListeners();
    iniciarPerspectivas();
    bindFiltersPanelResize();

    let cargaMostrada = HubTools.data?.perfilLibro?.()?.carga;
    // Intentar cargar el dashboard inmediatamente
    updateDashboard();
    syncFiltersPanelHeight();

    // También escuchar el evento de base de datos cargada para cuando
    // la inicialización desde sessionStorage ocurra después
    window.addEventListener('databaseLoaded', () => {
        const carga = HubTools.data?.perfilLibro?.()?.carga;
        if (carga && carga === cargaMostrada) return;
        cargaMostrada = carga;
        console.log('📊 Evento databaseLoaded recibido, actualizando dashboard...');
        poblarFiltroFarmacos();
        updateDashboard();
        syncFiltersPanelHeight();
    });

function initializeFiltersCollapsible() {
    const header = document.getElementById('filtersHeader');
    const content = document.querySelector('.filters-panel .collapsible-content');
    const toggleBtn = header?.querySelector('.toggle-filters-btn');
    if (!header || !content) return;

    // Mark as initialized so inicializarCollapsibles() skips this header
    header.setAttribute('data-collapsible-initialized', 'true');

    const toggle = () => {
        header.classList.toggle('active');
        syncFiltersPanelHeight();
    };

    header.addEventListener('click', (event) => {
        if (event.target.closest('.toggle-filters-btn') || event.currentTarget === header || event.target.closest('.filtros-titulo')) {
            toggle();
        }
    });

    toggleBtn?.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggle();
    });

    // Mantener cerrado por defecto
    header.classList.remove('active');
    content.style.maxHeight = '0px';
}

});

// === CONFIGURACIÓN GLOBAL DE CHART.JS ===
function configureChartDefaults() {
    Chart.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.color = nxColor('texto-suave');
    Chart.defaults.plugins.legend.position = 'bottom';
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.padding = 20;
    Chart.defaults.plugins.tooltip.backgroundColor = nxColor('texto');
    Chart.defaults.plugins.tooltip.titleColor = nxColor('superficie');
    Chart.defaults.plugins.tooltip.bodyColor = nxColor('superficie-suave');
    Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.plugins.tooltip.padding = 12;
    Chart.defaults.plugins.tooltip.displayColors = true;
    Chart.defaults.plugins.tooltip.boxPadding = 4;
    Chart.defaults.animation.duration = 750;
    Chart.defaults.animation.easing = 'easeOutQuart';
    Chart.defaults.responsive = true;
    Chart.defaults.maintainAspectRatio = false;
}

// === SISTEMA DE TABS DE FILTROS ===
function initializeFilterTabs() {
    const pestanas = document.querySelector('.filters-panel nx-pestanas');
    if (!pestanas) return;
    pestanas.addEventListener('nx-cambio', () => syncFiltersPanelHeight());
}

// === PRESETS DE FECHA ===
function initializeDatePresets() {
    const presetBtns = document.querySelectorAll('.date-preset-btn');
    const dateFrom = document.getElementById('filterDateFrom');
    const dateTo = document.getElementById('filterDateTo');

    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const preset = btn.dataset.preset;
            const today = new Date();
            let fromDate = new Date();

            // Remover active de todos
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            switch (preset) {
                case 'month':
                    fromDate.setMonth(today.getMonth() - 1);
                    break;
                case 'quarter':
                    fromDate.setMonth(today.getMonth() - 3);
                    break;
                case 'year':
                    fromDate.setFullYear(today.getFullYear() - 1);
                    break;
                case 'all':
                    fromDate = null;
                    break;
            }

            dateFrom.value = fromDate ? fromDate.toISOString().split('T')[0] : '';
            dateTo.value = today.toISOString().split('T')[0];

            updateActiveFiltersDisplay();
        });
    });
}

// === CONTROLES DE TABLA ===
function initializeTableControls() {
    // Ordenamiento por columnas
    const headers = document.querySelectorAll('.nx-tabla th[data-sort]');
    headers.forEach(header => {
        header.addEventListener('click', () => {
            const column = header.dataset.sort;
            handleSort(column, header);
        });
    });

    // Paginación
    document.getElementById('prevPageBtn')?.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderTablePage();
        }
    });

    document.getElementById('nextPageBtn')?.addEventListener('click', () => {
        const totalPages = Math.ceil(filteredCohort.length / PAGE_SIZE);
        if (currentPage < totalPages) {
            currentPage++;
            renderTablePage();
        }
    });
}

// === EVENT LISTENERS ===
function addEventListeners() {
    // Limpiar filtros
    document.getElementById('clearFiltersBtn')?.addEventListener('click', clearAllFilters);
    document.getElementById('clearAllFiltersBtn')?.addEventListener('click', clearAllFilters);

    // Exportar CSV
    document.getElementById('exportCohortBtn').addEventListener('click', () => {
        const exportFn = HubTools && HubTools.export && HubTools.export.exportCohortToCSV;
        if (typeof exportFn === 'function') {
            exportFn(currentCohort);
        } else {
            console.error('HubTools.export.exportCohortToCSV not found');
        }
    });

    bindAutoApplyFilters();

    // Sliders EVA
    const evaDolorSlider = document.getElementById('filterEVADolor');
    const evaDolorValue = document.getElementById('evaDolorValue');
    evaDolorSlider?.addEventListener('input', () => {
        evaDolorValue.textContent = evaDolorSlider.value;
        debouncedApplyFilters();
    });
    evaDolorSlider?.addEventListener('change', applyFiltersAndRefresh);

    const evaGlobalSlider = document.getElementById('filterEVAGlobal');
    const evaGlobalValue = document.getElementById('evaGlobalValue');
    evaGlobalSlider?.addEventListener('input', () => {
        evaGlobalValue.textContent = evaGlobalSlider.value;
        debouncedApplyFilters();
    });
    evaGlobalSlider?.addEventListener('change', applyFiltersAndRefresh);

    // Selectores de correlación
    document.getElementById('scatterX')?.addEventListener('change', updateDashboard);
    document.getElementById('scatterY')?.addEventListener('change', updateDashboard);
}

// === INICIALIZAR FILTROS ===
function initializeFilters() {
    // Poblar selectores de correlación
    const scatterX = document.getElementById('scatterX');
    const scatterY = document.getElementById('scatterY');
    const options = ['BASDAI', 'ASDAS', 'HAQ', 'DAS28_CRP', 'DAS28_ESR', 'CDAI', 'SDAI',
        'RAPID3', 'PCR', 'VSG', 'EVA Dolor', 'EVA Global',
        'SLEDAI-2K', 'ESSPRI', 'ESSDAI', 'DAPSA', 'PASI', 'LEI', 'Prednisona'];

    options.forEach((option, index) => {
        const optX = document.createElement('option');
        optX.value = option;
        optX.textContent = option === 'PCR' ? 'PCR (mg/L)' : option;
        scatterX?.appendChild(optX);

        const optY = document.createElement('option');
        optY.value = option;
        optY.textContent = option === 'PCR' ? 'PCR (mg/L)' : option;
        if (index === 1) optY.selected = true; // ASDAS por defecto en Y
        scatterY?.appendChild(optY);
    });

    poblarFiltroFarmacos();
}

function bindAutoApplyFilters() {
    const filterInputs = document.querySelectorAll('.filters-panel input, .filters-panel select');
    filterInputs.forEach(input => {
        if (input.type === 'range') {
            return;
        }

        const handler = () => {
            if (input.id === 'filterPathology') {
                syncActivityIndexForPathology();
                updateStatisticsOptionsByPathology();
            }
            applyFiltersAndRefresh();
        };

        if (input.tagName === 'SELECT' || input.type === 'checkbox' || input.type === 'date') {
            input.addEventListener('change', handler);
            return;
        }

        input.addEventListener('input', debouncedApplyFilters);
        input.addEventListener('change', handler);
    });
}

function syncActivityIndexForPathology() {
    const pathology = document.getElementById('filterPathology')?.value || '';
    const activityIndex = document.getElementById('filterActivityIndex');
    if (!activityIndex) return;

    const current = activityIndex.value;
    if (pathology === 'ESPA') {
        const espaIndices = ['BASDAI', 'ASDAS', 'PCR', 'VSG', 'EVA Dolor', 'EVA Global'];
        if (!espaIndices.includes(current)) {
            activityIndex.value = 'BASDAI';
        }
        return;
    }

    if (pathology === 'APS') {
        const apsIndices = ['DAPSA', 'HAQ', 'RAPID3', 'PASI', 'LEI', 'PCR', 'VSG', 'EVA Dolor', 'EVA Global'];
        if (!apsIndices.includes(current)) {
            activityIndex.value = 'DAPSA';
        }
        return;
    }

    if (pathology === 'LES') {
        const lesIndices = ['SLEDAI-2K', 'SLICC/ACR SDI', 'Prednisona', 'PCR', 'VSG', 'EVA Dolor', 'EVA Global'];
        if (!lesIndices.includes(current)) {
            activityIndex.value = 'SLEDAI-2K';
        }
        return;
    }

    if (pathology === 'SJOGREN') {
        const sjogrenIndices = ['ESSDAI', 'ESSPRI', 'EVA Sequedad Oral', 'EVA Sequedad Ocular', 'EVA Fatiga', 'EVA Dolor', 'PCR', 'VSG'];
        if (!sjogrenIndices.includes(current)) {
            activityIndex.value = 'ESSDAI';
        }
        return;
    }

    if (pathology === 'AR') {
        const arIndices = ['DAS28_CRP', 'DAS28_ESR', 'CDAI', 'SDAI', 'RAPID3', 'PCR', 'VSG', 'EVA Dolor', 'EVA Global'];
        if (!arIndices.includes(current)) {
            activityIndex.value = 'DAS28_CRP';
        }
    }
}

/**
 * Oculta/muestra opciones ASDAS y KPI card según patología.
 * En AR: oculta option ASDAS y kpiAsdasCard.
 * En EspA/APs: los restaura.
 */
function updateStatisticsOptionsByPathology() {
    const pathology = document.getElementById('filterPathology')?.value || '';
    const normalized = HubTools?.normalizer?.normalizePathology?.(pathology) || (pathology || '').toLowerCase();
    const asdasOption = document.querySelector('option[value="ASDAS"]');
    const asdasCard = document.getElementById('kpiAsdasCard');

    if (normalized === 'ar' || normalized === 'les' || normalized === 'sjogren') {
        if (asdasOption) asdasOption.hidden = true;
        if (asdasOption && asdasOption.selected) {
            const das28Option = document.querySelector('option[value="DAS28_CRP"]') || document.querySelector('option[value="DAS28_ESR"]');
            if (das28Option) das28Option.selected = true;
        }
        if (asdasCard) asdasCard.style.display = 'none';
    } else {
        if (asdasOption) asdasOption.hidden = false;
        if (asdasCard) asdasCard.style.display = '';
    }
}

function poblarFiltroFarmacos() {
    const select = document.getElementById('filterTtoSpecific');
    if (!select) return;
    if (select.options.length > 1) return;

    try {
        const port = getEstadisticasPopulationPort();
        if (!port) return;
        const read = port.readDrugFilterOptions();
        const tratamientos = (read && Array.isArray(read.options)) ? read.options : [];

        tratamientos.forEach(farmaco => {
            if (farmaco) {
                const opt = document.createElement('option');
                opt.value = farmaco;
                opt.textContent = farmaco;
                select.appendChild(opt);
            }
        });
    } catch (e) {
        console.warn('No se pudieron cargar los fármacos:', e);
    }
}

// === GESTIÓN DE FILTROS ACTIVOS ===
function syncActivityState() {
    const index = document.getElementById('filterActivityIndex');
    const state = document.getElementById('filterActivityState');
    if (!index || !state) return;
    // Cada escala tiene su vocabulario. No arrastrar un estado de otra escala.
    const family = index.value === 'ASDAS' ? 'asdas' : index.value.startsWith('DAS28') ? 'das28' : '';
    if ((state.dataset.family || '') !== family) {
        state.dataset.family = family;
        const rule = HubTools.dashboard.activityCutoffs[family]?.bands;
        const names = rule?.labels || ['Remisión', 'Baja Actividad', 'Moderada Actividad', 'Alta Actividad'];
        state.replaceChildren(new Option('Todos los estados', 'Todos'), ...names.map(name =>
            new Option(name === 'Moderada Actividad' ? 'Actividad Moderada' : name, name)));
        state.value = 'Todos';
    }
    const reason = HubTools.data?.cohortClassificationNotice?.(index.value) || '';
    if (reason && state.value !== 'Todos') state.value = 'Todos';
    if (state.disabled !== !!reason) state.disabled = !!reason;
    document.getElementById('filterActivityNotice').textContent = reason;
}

function getActiveFilters() {
    syncActivityState();
    const filters = {
        dateFrom: document.getElementById('filterDateFrom')?.value,
        dateTo: document.getElementById('filterDateTo')?.value,
        pathology: document.getElementById('filterPathology')?.value,
        sex: document.getElementById('filterSex')?.value,
        ageFrom: document.getElementById('filterAgeFrom')?.value,
        ageTo: document.getElementById('filterAgeTo')?.value,
        biomarker: document.getElementById('filterBiomarker')?.value,
        activityIndex: document.getElementById('filterActivityIndex')?.value,
        activityState: document.getElementById('filterActivityState')?.value,
        evaDolor: document.getElementById('filterEVADolor')?.value,
        evaGlobal: document.getElementById('filterEVAGlobal')?.value,
        ttoType: document.getElementById('filterTtoType')?.value,
        ttoSpecific: document.getElementById('filterTtoSpecific')?.value,
        comorbidity: document.getElementById('filterComorbidity')?.value,
        extraArticular: document.getElementById('filterExtraArticular')?.value,
        adverseEffect: document.getElementById('filterAdverseEffect')?.checked,
        scatterX: document.getElementById('scatterX')?.value || 'BASDAI',
        scatterY: document.getElementById('scatterY')?.value || 'ASDAS'
    };

    return filters;
}

// Physical sex codes carried by #filterSex machine values stay projected to
// human-readable chip labels. Unknown codes are shown raw, never inferred.
const SEX_DISPLAY_LABELS = { M: 'Hombre', F: 'Mujer' };

function updateActiveFiltersDisplay() {
    const filters = getActiveFilters();
    const activeFiltersBar = document.getElementById('activeFiltersBar');
    const chipsContainer = document.getElementById('activeFiltersChips');
    const countBadge = document.getElementById('filtersCountBadge');

    if (!chipsContainer) return;

    chipsContainer.innerHTML = '';
    let activeCount = 0;
    const tabCounts = { periodo: 0, demograficos: 0, clinicos: 0, terapeuticos: 0, historicos: 0 };

    const filterLabels = {
        dateFrom: { label: 'Desde', tab: 'periodo' },
        dateTo: { label: 'Hasta', tab: 'periodo' },
        pathology: { label: 'Patología', tab: 'demograficos', default: 'Todos' },
        sex: { label: 'Sexo', tab: 'demograficos', default: 'Todos' },
        ageFrom: { label: 'Edad desde', tab: 'demograficos' },
        ageTo: { label: 'Edad hasta', tab: 'demograficos' },
        biomarker: { label: 'Biomarcador', tab: 'clinicos', default: 'Todos' },
        activityState: { label: 'Estado', tab: 'clinicos', default: 'Todos' },
        ttoType: { label: 'Tipo Tto', tab: 'terapeuticos', default: 'Todos' },
        ttoSpecific: { label: 'Fármaco', tab: 'terapeuticos', default: 'Todos' },
        comorbidity: { label: 'Comorbilidad', tab: 'historicos', default: 'Todos' },
        extraArticular: { label: 'Extra-articular', tab: 'historicos', default: 'Todos' },
        adverseEffect: { label: 'Efecto adverso', tab: 'historicos' }
    };

    Object.entries(filterLabels).forEach(([key, config]) => {
        const value = filters[key];
        const isActive = value && value !== config.default && value !== '' && value !== false;

        if (isActive) {
            activeCount++;
            tabCounts[config.tab]++;

            // The sex filter travels to the read port as the physical corpus
            // code (M/F); chips stay human-readable (Hombre/Mujer) and remain
            // presentation only — they never feed the formal cohort.
            const displayValue = key === 'adverseEffect'
                ? 'Sí'
                : (key === 'sex' ? (SEX_DISPLAY_LABELS[value] || value) : value);
            const chip = document.createElement('span');
            chip.className = 'filter-chip';
            chip.innerHTML = `
                <span class="filter-chip-label">${config.label}:</span>
                <span class="filter-chip-value">${displayValue}</span>
                <button class="filter-chip-remove" data-filter="${key}">
                    <i class="fas fa-times"></i>
                </button>
            `;
            chipsContainer.appendChild(chip);

            // Event para remover chip
            chip.querySelector('.filter-chip-remove').addEventListener('click', () => {
                removeFilter(key);
            });
        }
    });

    // Actualizar badges de tabs
    Object.entries(tabCounts).forEach(([tab, count]) => {
        const badge = document.getElementById(`badge-${tab}`);
        if (badge) {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'inline-flex' : 'none';
        }
    });

    // Mostrar/ocultar barra de filtros activos
    if (activeFiltersBar) {
        activeFiltersBar.style.display = activeCount > 0 ? 'flex' : 'none';
    }

    // Actualizar badge del header
    if (countBadge) {
        countBadge.textContent = activeCount;
        countBadge.style.display = activeCount > 0 ? 'inline-flex' : 'none';
    }

    syncFiltersPanelHeight();
}

function removeFilter(filterKey) {
    const element = document.getElementById(`filter${filterKey.charAt(0).toUpperCase() + filterKey.slice(1)}`);
    if (!element) return;

    if (element.type === 'checkbox') {
        element.checked = false;
    } else if (element.tagName === 'SELECT') {
        element.selectedIndex = 0;
    } else {
        element.value = '';
    }

    updateActiveFiltersDisplay();
    updateDashboard();
}

function clearAllFilters() {
    // Limpiar todos los campos
    const inputs = document.querySelectorAll('.filters-panel input, .filters-panel select');
    inputs.forEach(input => {
        if (input.type === 'checkbox') {
            input.checked = false;
        } else if (input.tagName === 'SELECT') {
            input.selectedIndex = 0;
        } else if (input.type === 'range') {
            input.value = input.max;
            const rangeTargets = {
                filterEVADolor: 'evaDolorValue',
                filterEVAGlobal: 'evaGlobalValue'
            };
            const valueSpanId = rangeTargets[input.id];
            const valueSpan = valueSpanId ? document.getElementById(valueSpanId) : null;
            if (valueSpan) valueSpan.textContent = input.max;
        } else {
            input.value = '';
        }
    });

    // Limpiar presets activos
    document.querySelectorAll('.date-preset-btn').forEach(btn => btn.classList.remove('active'));

    updateActiveFiltersDisplay();
    updateDashboard();
}

// === ACTUALIZAR DASHBOARD ===
// The population reads travel through the read-only Reuma population seam
// (`scripts/reuma_population_read_port.js`); Estadísticas no longer calls the
// population reads (`getPoblationalData`/`getTreatmentFilterOptions`) directly.
function getEstadisticasPopulationPort() {
    return (typeof window !== 'undefined' && typeof window.ReumaPopulationReadPort?.getPort === 'function')
        ? window.ReumaPopulationReadPort.getPort()
        : null;
}

async function readEstadisticasPopulation(filters) {
    const port = getEstadisticasPopulationPort();
    if (!port) {
        return { status: 'unavailable' };
    }
    try {
        return await port.readPopulation(filters);
    } catch (error) {
        return { status: 'error', error_code: 'read_failed' };
    }
}

// A missing/failed population read is never a valid empty cohort: the table keeps a
// distinct fail-safe message, the KPIs drop to a placeholder and the charts are cleared.
function renderPopulationFailSafe(status) {
    actualizarPerspectivas(null, getActiveFilters(), status);
    renderIndicadores(null);
    currentCohort = [];
    filteredCohort = [];
    currentPage = 1;

    const message = status === 'error' ? POPULATION_ERROR_COPY : POPULATION_UNAVAILABLE_COPY;
    console.error('[Estadísticas] ' + message);
    HubTools?.utils?.mostrarNotificacion?.(message, 'error');

    const tbody = document.getElementById('cohortTableBody');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state empty-state--tabla">
                    <i class="fas fa-exclamation-triangle empty-state__icono empty-state__icono--error"></i>
                    <span class="empty-state__texto--error">${message}</span>
                </td>
            </tr>
        `;
    }

    const info = document.getElementById('paginationInfo');
    if (info) info.textContent = 'Sin datos disponibles';
    const prev = document.getElementById('prevPageBtn');
    const next = document.getElementById('nextPageBtn');
    if (prev) prev.disabled = true;
    if (next) next.disabled = true;
    const pageNumbers = document.getElementById('pageNumbers');
    if (pageNumbers) pageNumbers.innerHTML = '';

    const coverage = document.getElementById('kpiActivityCoverage');
    if (coverage) coverage.textContent = '';
    const basfiPanel = document.getElementById('basfiPanel');
    if (basfiPanel) basfiPanel.hidden = true;
    const breakdown = document.getElementById('activityBreakdown');
    if (breakdown) breakdown.replaceChildren();
    const distributionCanvas = document.getElementById('activityDistributionChart');
    if (distributionCanvas) distributionCanvas.hidden = true;
    document.getElementById('kpiScaleNotice').textContent = '';
    document.getElementById('kpiRemissionLabel').textContent = 'En Remisión';
    document.getElementById('kpiHighActivityLabel').textContent = 'Alta Actividad';
    const scale = document.getElementById('kpiScale');
    scale.onchange = null;
    scale.textContent = '';
    document.getElementById('kpiScaleField').hidden = true;
    document.getElementById('kpiActivityLabel').textContent = 'Actividad media';
    document.getElementById('activityChartTitle').textContent = 'Actividad';
    ['kpiTotalPatients', 'kpiRemissionPercent', 'kpiHighActivityPercent', 'kpiBiologicPercent', 'kpiAvgActivity', 'kpiAvgAsdas']
        .forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = '—';
        });
    const additional = document.getElementById('additionalMetrics');
    if (additional) additional.innerHTML = '';
    const correlationStatus = document.getElementById('correlationStatus');
    if (correlationStatus) correlationStatus.textContent = message;
    const correlationPlot = document.getElementById('correlationPlot');
    if (correlationPlot) correlationPlot.hidden = true;

    Object.keys(chartInstances).forEach(key => {
        try {
            chartInstances[key]?.destroy?.();
        } catch (error) {
            /* clearing a chart must never mask the read failure */
        }
    });
    chartInstances = {};
}

// #1028: al cambiar la paleta de los gráficos (modules/paletaGraficos.js) se vuelven a dibujar, porque
// Chart.js guarda el color al construir el gráfico. Solo si ya hay gráficos en pantalla.
document.addEventListener('nexus:paleta', () => {
    if (Object.keys(chartInstances).length) updateDashboard();
});

async function updateDashboard() {
    console.log('📊 Actualizando dashboard...');
    const filters = getActiveFilters();

    const outcome = await readEstadisticasPopulation(filters);

    if (!outcome || outcome.status !== 'ok' || !outcome.payload) {
        renderPopulationFailSafe(outcome && outcome.status === 'error' ? 'error' : 'unavailable');
        return;
    }

    const data = outcome.payload;
    currentCohort = data.filteredCohort || [];
    filteredCohort = [...currentCohort];
    currentPage = 1;

    const activity = updateKPIs(data.kpis);
    renderBasfiPanel(data.kpis, filters, currentCohort.length);
    renderCharts(data.chartData, activity);
    renderIndicadores(data.kpis);
    renderTablePage();
    actualizarPerspectivas(data, filters);

    console.log('✅ Dashboard actualizado:', currentCohort.length, 'pacientes');
}

// === ACTUALIZAR KPIs ===
function updateKPIs(kpis) {
    if (!kpis) return;
    const percent = (value, fallback = 'Sin datos') => Number.isFinite(value) ? value.toFixed(1) + '%' : fallback;
    document.getElementById('kpiTotalPatients').textContent = kpis.totalPatients || 0;
    document.getElementById('kpiBiologicPercent').textContent = percent(kpis.biologicPercent);

    const selector = document.getElementById('kpiScale');
    const scales = kpis.scales || [];
    const selected = scales.find(scale => scale.activityLabel === selector.value) || scales[0] || kpis;
    selector.textContent = '';
    for (const scale of scales) {
        const name = scale.activityLabel;
        const option = document.createElement('option');
        option.value = name;
        const grupo = (kpis.indicadores?.length > 1) ? kpis.indicadores.find(g => (ESCALAS_DE[g.hoja] || []).includes(name)) : null;
        option.textContent = (grupo ? grupo.patologia + ' · ' : '') + (name === 'ASDAS' ? 'ASDAS-CRP' : name.replaceAll('_', '-')) + ' · n = ' + scale.activityCount;
        selector.appendChild(option);
    }
    selector.value = selected.activityLabel || '';
    document.getElementById('kpiScaleField').hidden = scales.length < 2;

    function display(scale) {
        const n = scale.activityCount;
        const key = scale.activityLabel || '';
        const name = key === 'ASDAS' ? 'ASDAS-CRP' : key.replaceAll('_', '-');
        const unavailable = n ? 'No evaluable' : 'Sin datos';
        const reason = HubTools.data?.cohortClassificationNotice?.(key) || '';
        document.getElementById('kpiRemissionLabel').textContent = key === 'ASDAS' ? HubTools.dashboard.activityCutoffs.asdas.bands.labels[0]
            : key === 'DAPSA' ? 'Remisión articular' : 'En Remisión';
        document.getElementById('kpiHighActivityLabel').textContent = key === 'ASDAS' ? HubTools.dashboard.activityCutoffs.asdas.bands.labels[3] : 'Alta Actividad';
        // Sin clasificación válida (o sin esa categoría) no se enseña un hueco de categoría.
        for (const [id, valor] of [['kpiRemissionPercent', scale.remissionPercent], ['kpiHighActivityPercent', scale.highActivityPercent]]) {
            const caja = document.getElementById(id).parentElement;
            if (caja) caja.hidden = !Number.isFinite(valor);
        }
        const total = kpis.totalPatients || 0;
        document.getElementById('activitySinDato').textContent = n
            ? 'Sin dato de ' + name + ': ' + (total - n) + ' de ' + total
            : 'Sin datos' + (name ? ' de ' + name : '') + ': 0 de ' + total + ' pacientes.';
        document.getElementById('kpiScaleNotice').textContent = reason;
        document.getElementById('kpiRemissionPercent').textContent = percent(scale.remissionPercent, unavailable);
        document.getElementById('kpiHighActivityPercent').textContent = percent(scale.highActivityPercent, unavailable);
        document.getElementById('kpiActivityCoverage').textContent = Number.isInteger(n)
            ? (reason || key === 'SLICC_SDI' ? name + ' registrado en ' : 'Actividad evaluable en ') + n + ' de ' + kpis.totalPatients + (kpis.totalPatients === 1 ? ' paciente' : ' pacientes')
            : '';
        const avg = 'avgActivity' in scale ? scale.avgActivity : scale.avgBasdai;
        document.getElementById('kpiAvgActivity').textContent = Number.isFinite(avg) ? avg.toFixed(1) : 'Sin datos';
        document.getElementById('kpiActivityLabel').textContent = name ? 'Media de ' + name : 'Actividad media';
        document.getElementById('activityChartTitle').textContent = (scale.activity?.distribution ? 'Distribución de puntuaciones' : 'Actividad') + (name ? ' · ' + name : '')
            + (n ? ' · n = ' + n : '') + (scale.activity?.labels?.length || scale.activity?.distribution ? '' : ' · ' + unavailable);
        updateMetricsDisplay(kpis.metrics || {}, key, kpis.metricCounts || {}, scales);
    }

    display(selected);
    selector.onchange = () => {
        const scale = scales.find(item => item.activityLabel === selector.value);
        if (!scale) return;
        display(scale);
        renderActivityDonutChart('activityDonutChart', scale.activity);
    };
    return selected.activity;
}

// Función auxiliar para mostrar métricas adicionales por patología
function updateMetricsDisplay(metrics, pathologyType, counts, scales) {
    const metricsContainer = document.getElementById('additionalMetrics');
    if (!metricsContainer) return;

    metricsContainer.innerHTML = '';

    // Definir qué métricas mostrar según patología
    let metricsToShow = [];
    if (pathologyType === 'BASDAI' || pathologyType === 'ASDAS') {
        // ESPA: BASDAI, ASDAS, EVA Dolor, EVA Global, PCR, VSG
        metricsToShow = [
            { key: 'BASDAI', label: 'BASDAI', unit: '' },
            { key: 'ASDAS', label: 'ASDAS', unit: '' },
            { key: 'EVA_Dolor', label: 'EVA Dolor', unit: '' },
            { key: 'EVA_Global', label: 'EVA Global', unit: '' },
            { key: 'PCR', label: 'PCR (mg/L)', unit: '' },
            { key: 'VSG', label: 'VSG', unit: ' mm/h' }
        ];
    } else if (pathologyType === 'HAQ') {
        // APS legacy fallback: HAQ/RAPID3/PASI/LEI; DAPSA es la métrica principal cuando existe.
        metricsToShow = [
            { key: 'DAPSA', label: 'DAPSA', unit: '' },
            { key: 'HAQ', label: 'HAQ', unit: '' },
            { key: 'RAPID3', label: 'RAPID3', unit: '' },
            { key: 'EVA_Dolor', label: 'EVA Dolor', unit: '' },
            { key: 'PASI', label: 'PASI', unit: '' },
            { key: 'LEI', label: 'LEI', unit: '' }
        ];
    } else if (pathologyType && (pathologyType.includes('DAS28') || pathologyType === 'CDAI' || pathologyType === 'SDAI' || pathologyType === 'RAPID3')) {
        // AR: metrics
        metricsToShow = [
            { key: 'DAS28_CRP', label: 'DAS28-CRP', unit: '' },
            { key: 'DAS28_ESR', label: 'DAS28-ESR', unit: '' },
            { key: 'CDAI', label: 'CDAI', unit: '' },
            { key: 'SDAI', label: 'SDAI', unit: '' },
            { key: 'RAPID3', label: 'RAPID3', unit: '' },
            { key: 'EVA_Dolor', label: 'EVA Dolor', unit: '' },
            { key: 'PCR', label: 'PCR (mg/L)', unit: '' },
            { key: 'VSG', label: 'VSG', unit: ' mm/h' }
        ];
    } else if (pathologyType && (pathologyType.includes('SLEDAI') || pathologyType === 'SLICC_SDI' || pathologyType === 'LES')) {
        // LES
        metricsToShow = [
            { key: 'SLEDAI_2K', label: 'SLEDAI-2K', unit: '' },
            { key: 'SLICC_SDI', label: 'SLICC/ACR SDI', unit: '' },
            { key: 'PREDNISONA', label: 'Prednisona', unit: ' mg/día' },
            { key: 'EVA_Dolor', label: 'EVA Dolor', unit: '' },
            { key: 'EVA_Global', label: 'EVA Global', unit: '' },
            { key: 'PCR', label: 'PCR (mg/L)', unit: '' },
            { key: 'VSG', label: 'VSG', unit: ' mm/h' }
        ];
    } else if (pathologyType && (pathologyType.includes('ESSDAI') || pathologyType.includes('ESSPRI') || pathologyType === 'SJOGREN')) {
        // Sjögren
        metricsToShow = [
            { key: 'ESSDAI', label: 'ESSDAI', unit: '' },
            { key: 'ESSPRI', label: 'ESSPRI', unit: '' },
            { key: 'EVA_SEQUEDAD_ORAL', label: 'EVA Seq. Oral', unit: '' },
            { key: 'EVA_SEQUEDAD_OCULAR', label: 'EVA Seq. Ocular', unit: '' },
            { key: 'EVA_FATIGA_SJOGREN', label: 'EVA Fatiga', unit: '' },
            { key: 'EVA_DOLOR_SJOGREN', label: 'EVA Dolor', unit: '' },
            { key: 'EVA_GLOBAL_SJOGREN', label: 'EVA Global', unit: '' },
            { key: 'PCR', label: 'PCR (mg/L)', unit: '' },
            { key: 'VSG', label: 'VSG', unit: ' mm/h' }
        ];
    } else if (pathologyType === 'DAPSA' || pathologyType === 'APS') {
        // APs
        metricsToShow = [
            { key: 'DAPSA', label: 'DAPSA', unit: '' },
            { key: 'RAPID3', label: 'RAPID3', unit: '' },
            { key: 'PASI', label: 'PASI', unit: '' },
            { key: 'LEI', label: 'LEI', unit: '' },
            { key: 'BSA', label: 'BSA', unit: '%' },
            { key: 'HAQ', label: 'HAQ', unit: '' },
            { key: 'PCR', label: 'PCR (mg/L)', unit: '' },
            { key: 'VSG', label: 'VSG', unit: ' mm/h' }
        ];
    } else {
        // Mixto: mostrar las principales
        metricsToShow = [
            { key: 'BASDAI', label: 'BASDAI', unit: '' },
            { key: 'HAQ', label: 'HAQ', unit: '' },
            { key: 'DAS28_CRP', label: 'DAS28-CRP', unit: '' },
            { key: 'ASDAS', label: 'ASDAS', unit: '' },
            { key: 'EVA_Dolor', label: 'EVA Dolor', unit: '' }
        ];
    }

    // Las escalas de resumen tienen su propio denominador por patología.
    const byScale = new Map(scales.map(scale => [scale.activityLabel, scale]));
    metricsToShow.forEach(metric => {
        const summary = byScale.get(metric.key);
        const value = summary ? summary.avgActivity : metrics[metric.key];
        const count = summary ? summary.activityCount : counts[metric.key];
        if (Number.isFinite(value)) {
            const metricEl = document.createElement('div');
            metricEl.className = 'metric-item';
            const label = document.createElement('span');
            label.className = 'metric-label';
            label.textContent = metric.label;
            const result = document.createElement('span');
            result.className = 'metric-value';
            result.textContent = value.toFixed(1) + metric.unit + (count ? ' · n = ' + count : '');
            metricEl.appendChild(label);
            metricEl.appendChild(result);
            metricsContainer.appendChild(metricEl);
        }
    });
}

// === CAPACIDAD FUNCIONAL · BASFI EspA (REU-20) ===
// BASFI es una puntuación funcional 0-10, no una escala de actividad. Se apoya
// en las métricas ya calculadas por la lectura poblacional (último registro por
// CIP y patología), excluye ausentes y valores fuera de rango y conserva el 0.
function renderBasfiPanel(kpis, filters, cohortSize) {
    const panel = document.getElementById('basfiPanel');
    if (!panel) return;

    const pathology = HubTools?.normalizer?.normalizePathology?.(filters?.pathology)
        || String(filters?.pathology || '').trim().toLowerCase();
    const visible = pathology === 'espa';
    panel.hidden = !visible;
    if (!visible) {
        if (chartInstances.basfiChart) {
            chartInstances.basfiChart.destroy();
            delete chartInstances.basfiChart;
        }
        return;
    }

    const counts = kpis?.metricCounts || {};
    const metrics = kpis?.metrics || {};
    const validCount = Number.isInteger(counts.BASFI) && counts.BASFI > 0 ? counts.BASFI : 0;
    const mean = Number.isFinite(metrics.BASFI) ? metrics.BASFI : null;
    const total = Number.isInteger(cohortSize) && cohortSize > 0 ? cohortSize : 0;
    const coverage = total > 0 ? ((validCount / total) * 100).toFixed(1) + '%' : 'Sin datos';

    document.getElementById('basfiMean').textContent = validCount > 0 && mean !== null ? mean.toFixed(1) : 'Sin datos';
    document.getElementById('basfiValidCount').textContent = validCount + ' de ' + total + (total === 1 ? ' paciente' : ' pacientes');
    document.getElementById('basfiCoverage').textContent = coverage;

    const distribution = kpis?.basfiDistribution;
    const status = document.getElementById('basfiChartStatus');
    if (status) status.textContent = validCount ? '' : 'Sin valores BASFI válidos en la cohorte EspA.';
    renderScoreChart('basfiChart', validCount ? distribution : null);
}

// Barras por intervalos numéricos, sin umbrales de actividad.
function renderScoreChart(canvasId, distribution) {
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
        delete chartInstances[canvasId];
    }
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const values = distribution?.data || [];
    const total = values.reduce((a, b) => a + b, 0);
    canvas.hidden = !total;
    if (!total) return;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;
    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: distribution.labels,
            datasets: [{ label: 'Pacientes', data: values, backgroundColor: COLORS.primary, borderRadius: 4 }]
        },
        options: {
            plugins: { legend: { display: false }, tooltip: { callbacks: {
                label: context => context.raw + ' pacientes (' + (context.raw * 100 / total).toFixed(1) + '%)'
            } } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
    });
}

// === INDICADORES FIJOS (REU-22D) ===
const ESCALAS_DE = { ESPA: ['BASDAI', 'ASDAS'], APS: ['DAPSA', 'HAQ'], AR: ['DAS28_CRP', 'DAS28_ESR', 'CDAI', 'SDAI', 'RAPID3'],
    LES: ['SLEDAI_2K', 'SLICC_SDI'], SJOGREN: ['ESSDAI', 'ESSPRI'] };

// Texto único para pantalla e informe.
function textoIndicador(t) {
    const coma = v => v.toFixed(1).replace('.', ',');
    const cobertura = t.n + ' de ' + t.total + ' con dato'
        + (t.total ? ' (cobertura ' + coma(t.n * 100 / t.total) + ' %)' : '') + ' · sin dato ' + t.sinDato;
    if (!t.n) return { valor: 'Sin datos', detalle: cobertura };
    if (t.tipo === 'proporcion') {
        return { valor: coma(t.cumplen * 100 / t.n) + ' %', detalle: t.cumplen + ' de ' + t.n + ' · ' + cobertura };
    }
    const estado = t.cumplen === null ? '' : ' · aceptable ' + t.cumplen + ' de ' + t.n + ' (' + coma(t.cumplen * 100 / t.n) + ' %)';
    return { valor: coma(t.media), detalle: cobertura + estado };
}

function renderIndicadores(kpis) {
    const caja = document.getElementById('indicadoresFijos');
    if (!caja?.replaceChildren) return;
    caja.replaceChildren(...(kpis?.indicadores || []).map(grupo => {
        const seccion = document.createElement('section');
        seccion.className = 'indicadores__grupo';
        const titulo = document.createElement('h2');
        titulo.className = 'indicadores__titulo';
        titulo.textContent = grupo.patologia + ' · ' + grupo.pacientes + (grupo.pacientes === 1 ? ' paciente' : ' pacientes') + ' · última visita';
        const rejilla = document.createElement('div');
        rejilla.className = 'nx-cifras';
        for (const t of grupo.tarjetas) {
            const texto = textoIndicador(t);
            const tarjeta = document.createElement('div');
            tarjeta.className = 'nx-cifra';
            tarjeta.dataset.indicador = grupo.hoja + ':' + t.clave;
            for (const [clase, contenido] of [['nx-cifra__etiqueta', t.titulo], ['nx-cifra__valor', texto.valor],
                ['indicadores__detalle', texto.detalle], ['indicadores__detalle', t.criterio]]) {
                if (!contenido) continue;
                const p = document.createElement('p');
                p.className = clase;
                p.textContent = contenido;
                tarjeta.appendChild(p);
            }
            rejilla.appendChild(tarjeta);
        }
        seccion.appendChild(titulo);
        seccion.appendChild(rejilla);
        return seccion;
    }));
}

// === RENDERIZAR GRÁFICOS ===
function renderCharts(chartData, activity) {
    console.log('📊 renderCharts llamado con:', chartData);

    if (!chartData) {
        console.warn('⚠️ chartData es null/undefined');
        return;
    }

    console.log('📊 Activity data:', chartData.activity);
    console.log('📊 Treatment data:', chartData.treatment);

    renderActivityDonutChart('activityDonutChart', activity || chartData.activity);
    renderTreatmentBarChart('treatmentDistChart', chartData.treatment);
    renderComorbidityBarChart('comorbidityChart', chartData.comorbidity);
    renderCorrelationScatterChart('correlationScatterChart', chartData.correlation);
}

function renderActivityDonutChart(canvasId, data) {
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }

    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    // Usar colores semánticos
    const colors = [COLORS.remission, COLORS.lowActivity, COLORS.moderate, COLORS.highActivity];
    if (data?.activityLabel === 'ESSDAI') colors.shift();

    const labels = data?.labels || [];
    const values = data?.datasets?.[0]?.data || [];
    const total = values.reduce((a, b) => a + b, 0);
    const breakdown = document.getElementById('activityBreakdown');
    const histogram = document.getElementById('activityDistributionChart');
    const donut = document.getElementById(canvasId);
    const numeric = !total && !!data?.distribution;
    if (donut && histogram) donut.hidden = numeric || !total;
    // Sin datos no queda un hueco vacío; con ellos, altura fija para ver las cifras.
    const marco = donut?.parentElement;
    if (marco?.classList) {
        marco.classList.add('escala-grafico');
        marco.hidden = !total && !numeric;
    }
    if (histogram) renderScoreChart('activityDistributionChart', numeric ? data.distribution : null);
    if (breakdown) {
        breakdown.replaceChildren();
        const distLabels = numeric ? data.distribution.labels : labels;
        const distValues = numeric ? data.distribution.data : values;
        const denominator = distValues.reduce((a, b) => a + b, 0);
        if (denominator) distLabels.forEach((label, index) => {
            const item = document.createElement('li');
            const dot = document.createElement('span');
            dot.className = 'activity-breakdown__dot';
            dot.style.backgroundColor = numeric ? COLORS.primary : colors[index];
            const name = document.createElement('span');
            name.textContent = label;
            const count = document.createElement('strong');
            count.textContent = distValues[index] + ' · ' + (distValues[index] * 100 / denominator).toFixed(1) + '%';
            item.appendChild(dot); item.appendChild(name); item.appendChild(count);
            breakdown.appendChild(item);
        });
    }

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data?.labels || [],
            datasets: [{
                data: data?.datasets?.[0]?.data || [],
                backgroundColor: colors,
                borderColor: nxColor('superficie'),
                borderWidth: 3,
                hoverOffset: 8
            }]
        },
        options: {
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: {
                    display: !breakdown,
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.raw / total) * 100).toFixed(1);
                            return `${context.label}: ${context.raw} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function renderTreatmentBarChart(canvasId, data) {
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }

    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const colors = data?.datasets?.[0]?.backgroundColor || [COLORS.biologic, COLORS.fame, COLORS.systemic, COLORS.other];

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data?.labels || ['Biológicos', 'FAMEs', 'Sistémicos', 'Otros'],
            datasets: [{
                label: 'Pacientes',
                data: data?.datasets?.[0]?.data || [60, 30, 20, 10],
                backgroundColor: colors,
                borderColor: colors.map(c => c),
                borderWidth: 1,
                borderRadius: 6,
                borderSkipped: false
            }]
        },
        options: {
            indexAxis: 'y',
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    grid: { color: nxColor('superficie-suave') }
                },
                y: {
                    grid: { display: false }
                }
            }
        }
    });
}

function renderComorbidityBarChart(canvasId, data) {
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }

    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    // Una sola serie: un solo color, sin degradado por puesto.
    const dataLength = data?.labels?.length || 4;
    const colors = data?.datasets?.[0]?.backgroundColor || Array(dataLength).fill(nxColor('serie-3'));

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data?.labels || ['HTA', 'DLP', 'DM', 'Obesidad'],
            datasets: [{
                label: 'Pacientes',
                data: data?.datasets?.[0]?.data || [40, 35, 28, 22],
                backgroundColor: colors,
                borderColor: colors,
                borderWidth: 1,
                borderRadius: 6,
                borderSkipped: false
            }]
        },
        options: {
            indexAxis: 'y',
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    grid: { color: nxColor('superficie-suave') }
                },
                y: {
                    grid: { display: false }
                }
            }
        }
    });
}

function renderCorrelationScatterChart(canvasId, chartConfig) {
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
        delete chartInstances[canvasId];
    }

    const canvas = document.getElementById(canvasId);
    const status = document.getElementById('correlationStatus');
    const plot = document.getElementById('correlationPlot');
    if (!canvas || !status || !plot) return;

    const points = chartConfig?.datasets?.[0]?.data ?? [];
    const eligible = chartConfig?.eligiblePairCount ?? 0;
    plot.hidden = points.length === 0;
    if (!points.length) {
        status.textContent = 'Sin mediciones comparables en la cohorte filtrada.';
        return;
    }
    status.textContent = points.length < eligible
        ? `Se muestran ${points.length} de ${eligible} pares válidos (límite de ${points.length}).`
        : `Pares válidos en la cohorte: ${eligible}.`;

    const scatterX = chartConfig.xLabel === 'PCR' ? 'PCR (mg/L)' : chartConfig.xLabel;
    const scatterY = chartConfig.yLabel === 'PCR' ? 'PCR (mg/L)' : chartConfig.yLabel;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
        plot.hidden = true;
        status.textContent += ' Gráfico no disponible.';
        return;
    }
    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: `${scatterX} vs ${scatterY}`,
                data: points,
                backgroundColor: nxColor('serie-1', 0.6),
                borderColor: COLORS.primary,
                borderWidth: 2,
                pointRadius: 6,
                pointHoverRadius: 8
            }]
        },
        options: {
            scales: {
                x: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: scatterX,
                        font: { weight: 'bold' }
                    },
                    grid: { color: nxColor('superficie-suave') }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: scatterY,
                        font: { weight: 'bold' }
                    },
                    grid: { color: nxColor('superficie-suave') }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return `${scatterX}: ${context.parsed.x.toFixed(1)}, ${scatterY}: ${context.parsed.y.toFixed(1)}`;
                        }
                    }
                }
            }
        }
    });
}

// === TABLA CON PAGINACIÓN, ORDENAMIENTO Y BÚSQUEDA ===
function renderTablePage() {
    const tbody = document.getElementById('cohortTableBody');
    if (!tbody) return;

    const start = (currentPage - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE;
    const pageData = filteredCohort.slice(start, end);

    tbody.innerHTML = '';

    if (pageData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state empty-state--tabla">
                    <i class="fas fa-search empty-state__icono"></i>
                    <span class="empty-state__texto">No se encontraron pacientes con los filtros seleccionados</span>
                </td>
            </tr>
        `;
    } else {
        pageData.forEach(patient => {
            const rowData = getCohortPatientView(patient);

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${rowData.id}</strong></td>
                <td>${rowData.nombre}</td>
                <td><span class="pathology-badge pathology-${rowData.pathology.toLowerCase()}">${rowData.pathology}</span></td>
                <td>${formatDate(rowData.fecha)}</td>
                <td>${rowData.metricValue === 'N/A' ? 'N/A' : `${rowData.metricLabel} ${rowData.metricValue}`}</td>
                <td>${rowData.tratamiento}</td>
            `;
            tbody.appendChild(row);
        });
    }

    updatePaginationInfo();
}

function updatePaginationInfo() {
    const total = filteredCohort.length;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = total > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
    const end = Math.min(currentPage * PAGE_SIZE, total);

    document.getElementById('paginationInfo').textContent =
        `Mostrando ${start}-${end} de ${total} pacientes`;

    // Actualizar botones
    document.getElementById('prevPageBtn').disabled = currentPage <= 1;
    document.getElementById('nextPageBtn').disabled = currentPage >= totalPages;

    // Generar números de página
    const pageNumbersContainer = document.getElementById('pageNumbers');
    if (pageNumbersContainer) {
        pageNumbersContainer.innerHTML = '';

        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            const btn = document.createElement('button');
            btn.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
            btn.textContent = i;
            btn.addEventListener('click', () => {
                currentPage = i;
                renderTablePage();
            });
            pageNumbersContainer.appendChild(btn);
        }
    }
}

function handleSort(column, header) {
    // Actualizar dirección
    if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = column;
        sortDirection = 'asc';
    }

    // Actualizar iconos
    document.querySelectorAll('.nx-tabla th i').forEach(icon => {
        icon.className = 'fas fa-sort';
    });
    header.querySelector('i').className = `fas fa-sort-${sortDirection === 'asc' ? 'up' : 'down'}`;

    // Ordenar datos
    filteredCohort.sort((a, b) => {
        const rowA = getCohortPatientView(a);
        const rowB = getCohortPatientView(b);
        const columnMap = {
            ID_Paciente: row => row.id,
            Nombre: row => row.nombre,
            pathology: row => row.pathology,
            Fecha_Visita: row => row.fecha,
            BASDAI: row => row.metricValue === 'N/A' ? null : parseFloat(row.metricValue),
            Tratamiento_Actual: row => row.tratamiento
        };

        let valA = columnMap[column] ? columnMap[column](rowA) : a[column];
        let valB = columnMap[column] ? columnMap[column](rowB) : b[column];

        // Manejar valores nulos
        if (valA == null) return 1;
        if (valB == null) return -1;

        if (column === 'Fecha_Visita') {
            return compareVisitDates(parseVisitDate(valA), parseVisitDate(valB), sortDirection === 'asc' ? 'asc' : 'desc');
        }

        // Índices distintos no se comparan entre sí: primero por índice, luego por valor.
        if (column === 'BASDAI' && rowA.metricLabel !== rowB.metricLabel) {
            return rowA.metricLabel.localeCompare(rowB.metricLabel) * (sortDirection === 'asc' ? 1 : -1);
        }

        // Comparar según tipo
        if (typeof valA === 'string') {
            valA = valA.toLowerCase();
            valB = valB?.toLowerCase() || '';
        }

        if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
        if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
        return 0;
    });

    currentPage = 1;
    renderTablePage();
}

// Retained without a visible control (#613): the local cohort search helper stays
// defined for the deterministic #537 oracle, which drives it directly and asserts
// it never feeds the CSV export. No UI element invokes it.
function filterTableBySearch(searchTerm) {
    const term = searchTerm.toLowerCase().trim();

    if (!term) {
        filteredCohort = [...currentCohort];
    } else {
        filteredCohort = currentCohort.filter(patient => {
            const rowData = getCohortPatientView(patient);
            const id = (rowData.id || '').toLowerCase();
            const nombre = (rowData.nombre || '').toLowerCase();
            const pathology = (rowData.pathology || '').toLowerCase();
            const tratamiento = (rowData.tratamiento || '').toLowerCase();

            return (
                id.includes(term) ||
                nombre.includes(term) ||
                pathology.includes(term) ||
                tratamiento.includes(term)
            );
        });
    }

    currentPage = 1;
    renderTablePage();
}

// === UTILIDADES ===
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = parseVisitDate(dateString);
    if (Number.isNaN(date.getTime())) return String(dateString);
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function syncFiltersPanelHeight() {
    const header = document.getElementById('filtersHeader');
    const content = document.querySelector('.filters-panel .collapsible-content');
    if (!header || !content) return;
    if (!header.classList.contains('active')) {
        content.style.maxHeight = '0px';
        return;
    }

    requestAnimationFrame(() => {
        content.style.maxHeight = `${content.scrollHeight}px`;
    });
}

function bindFiltersPanelResize() {
    const header = document.getElementById('filtersHeader');
    if (header) {
        header.addEventListener('click', () => {
            setTimeout(syncFiltersPanelHeight, 60);
        });
    }

    window.addEventListener('resize', debounce(syncFiltersPanelHeight, 150));
}

// === REU-22 · PERSPECTIVAS E INFORME ===
// Los agregados salen de ReumaEvolucion y ReumaCobertura. Aquí solo se piden y
// se pintan. Nada histórico se calcula hasta mostrarlo.
const CLAVE_PATOLOGIA = { ESPA: 'espa', APS: 'aps', AR: 'ar', LES: 'les', SJOGREN: 'sjogren' };
let vista = { data: null, filters: {}, estado: 'unavailable', cache: new Map() };

const conComa = valor => valor.toFixed(1).replace('.', ',');

function decimal(valor, def) {
    if (!Number.isFinite(valor)) return 'Sin datos';
    if (def?.tipo === 'booleano') return (valor * 100).toFixed(1) + ' %';
    return valor.toFixed(2).replace(/\.?0+$/, '') || '0';
}

function memo(clave, calcular) {
    if (!vista.cache.has(clave)) vista.cache.set(clave, calcular());
    return vista.cache.get(clave);
}

function evolucionDe(patologia, instrumentoId) {
    const def = window.ReumaEvolucion.instrumentos(patologia).find(item => item.id === instrumentoId);
    if (!def) return null;
    return memo('evolucion:' + patologia + ':' + instrumentoId, () => {
        const acumulado = window.ReumaEvolucion.crear(def, { desde: vista.filters.dateFrom || '', hasta: vista.filters.dateTo || '' });
        const personas = currentCohort.filter(p => CLAVE_PATOLOGIA[p.pathology] === patologia);
        HubTools.data.recorrerVisitasCohorte(personas, def.claves, (cip, filas) => acumulado.paciente(filas));
        return acumulado.resultado();
    });
}

function seguimientoPorPatologia() {
    return memo('seguimiento', () => Object.entries(CLAVE_PATOLOGIA).flatMap(([hoja, patologia]) => {
        const personas = currentCohort.filter(p => p.pathology === hoja);
        if (!personas.length) return [];
        const acumulado = window.ReumaCobertura.crear(patologia, window.ReumaRecordatorios.hoy());
        HubTools.data.recorrerVisitasCohorte(personas, window.ReumaCobertura.claves(patologia),
            (cip, filas) => acumulado.paciente(cip, filas));
        return [acumulado.resultado()];
    }));
}

function actualizarPerspectivas(data, filters, estado) {
    vista = { data, filters, estado: data ? 'ok' : estado, cache: new Map() };
    // Si un módulo de las perspectivas no cargó, el resumen de siempre sigue funcionando.
    if (!window.ReumaEvolucion || !window.ReumaCobertura) return;
    cerrarInforme();
    document.getElementById('informeBtn').disabled = !data;
    prepararInstrumentos();
    renderEvolucion();
    renderSeguimiento();
}

function prepararInstrumentos() {
    const select = document.getElementById('evolucionInstrumento');
    const patologia = CLAVE_PATOLOGIA[vista.filters.pathology];
    const anterior = select.value;
    select.replaceChildren();
    const lista = vista.data && patologia ? window.ReumaEvolucion.instrumentos(patologia) : [];
    if (lista.length) select.add(new Option('Elegir instrumento', ''));
    for (const item of lista) select.add(new Option(item.nombre, item.id));
    select.value = lista.some(item => item.id === anterior) ? anterior : '';
    select.disabled = !lista.length;
}

function renderEvolucion() {
    const estado = document.getElementById('evolucionEstado');
    const caja = document.getElementById('evolucionResultado');
    const patologia = CLAVE_PATOLOGIA[vista.filters.pathology];
    const id = document.getElementById('evolucionInstrumento').value;
    chartInstances.evolucionChart?.destroy();
    delete chartInstances.evolucionChart;
    caja.hidden = true;
    if (!vista.data) { estado.textContent = vista.estado === 'error' ? POPULATION_ERROR_COPY : POPULATION_UNAVAILABLE_COPY; return; }
    if (!patologia) { estado.textContent = 'Elige una patología en los filtros para ver la evolución.'; return; }
    if (!id) { estado.textContent = 'Elige un instrumento para calcular su evolución.'; return; }
    const r = evolucionDe(patologia, id);
    if (!r?.pacientes) { estado.textContent = 'No hay pacientes con estos filtros.'; return; }
    if (!r.conMedicion) { estado.textContent = 'Sin mediciones válidas de este instrumento en el periodo.'; return; }
    const unidad = r.instrumento.tipo === 'booleano' ? '% que cumple' : r.instrumento.unidad || 'puntos';
    estado.textContent = r.instrumento.nombre + ' (' + unidad + ') · ' + formatDate(r.periodo.desde) + ' – ' + formatDate(r.periodo.hasta)
        + ' · por ' + r.intervalo + ' · con medición ' + r.conMedicion + ' de ' + r.pacientes + ' pacientes';
    caja.hidden = false;
    const tbody = document.querySelector('#evolucionTabla tbody');
    tbody.replaceChildren(...r.puntos.map(punto => {
        const fila = document.createElement('tr');
        for (const texto of [punto.etiqueta, String(punto.n), punto.n ? decimal(punto.media, r.instrumento) : 'Sin mediciones']) {
            const celda = document.createElement('td');
            celda.textContent = texto;
            fila.appendChild(celda);
        }
        return fila;
    }));
    document.getElementById('pareadaInicial').textContent = decimal(r.pareada.mediaInicial, r.instrumento);
    document.getElementById('pareadaFinal').textContent = decimal(r.pareada.mediaFinal, r.instrumento);
    document.getElementById('pareadaN').textContent = r.pareada.n + ' de ' + r.pareada.elegibles;
    const factor = r.instrumento.tipo === 'booleano' ? 100 : 1;
    const ctx = document.getElementById('evolucionChart').getContext?.('2d');
    if (!ctx) return;
    chartInstances.evolucionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: r.puntos.map(p => p.etiqueta),
            datasets: [{ label: r.instrumento.nombre, data: r.puntos.map(p => p.n ? p.media * factor : null),
                borderColor: COLORS.primary, backgroundColor: COLORS.primary, spanGaps: false, pointRadius: 4 }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: {
                afterLabel: c => r.puntos[c.dataIndex].n + ' pacientes'
            } } },
            scales: { y: { beginAtZero: true, title: { display: true, text: unidad } } }
        }
    });
}

function renderSeguimiento() {
    const nota = document.getElementById('seguimientoNota');
    const caja = document.getElementById('seguimientoResultado');
    caja.replaceChildren();
    nota.textContent = '';
    if (document.getElementById('panelAsistencial').hidden) return;
    if (!vista.data) { nota.textContent = vista.estado === 'error' ? POPULATION_ERROR_COPY : POPULATION_UNAVAILABLE_COPY; return; }
    const resultados = seguimientoPorPatologia();
    if (!resultados.length) { nota.textContent = 'No hay pacientes con estos filtros.'; return; }
    nota.textContent = 'Estado a fecha de hoy (' + formatDate(window.ReumaRecordatorios.hoy()) + '), también si filtras por fechas: los filtros solo eligen a las personas.';
    for (const r of resultados) {
        const tarjeta = document.createElement('section');
        tarjeta.className = 'nx-tarjeta';
        const envoltura = document.createElement('div');
        envoltura.className = 'responsive-table-container';
        const tabla = document.createElement('table');
        tabla.className = 'nx-tabla';
        const titulo = tabla.createCaption();
        titulo.textContent = r.patologiaTexto + ' · ' + r.elegibles + (r.elegibles === 1 ? ' paciente' : ' pacientes');
        const cabecera = tabla.createTHead().insertRow();
        for (const texto of ['Instrumento', 'Plazo', 'Actualizado', 'Vencido', 'Sin medición', 'Historial insuficiente', 'Con datos no evaluables', 'Cobertura']) {
            const th = document.createElement('th');
            th.scope = 'col';
            th.textContent = texto;
            cabecera.appendChild(th);
        }
        const cuerpo = tabla.createTBody();
        for (const i of r.instrumentos) {
            const fila = cuerpo.insertRow();
            const th = document.createElement('th');
            th.scope = 'row';
            th.textContent = i.nombre;
            fila.appendChild(th);
            for (const texto of [i.plazoMeses + ' meses', i.actualizado, i.vencido, i.sinMedicion, i.historialInsuficiente,
                i.noEvaluable, i.cobertura === null ? 'Sin datos' : i.cobertura.toFixed(1) + ' %']) {
                fila.insertCell().textContent = String(texto);
            }
        }
        envoltura.appendChild(tabla);
        tarjeta.appendChild(envoltura);
        caja.appendChild(tarjeta);
    }
}

// Texto visible de cada filtro activo: los mismos chips que ve la persona.
function filtrosDelInforme() {
    return [...document.querySelectorAll('#activeFiltersChips .filter-chip')].map(chip => {
        const [etiqueta, ...resto] = chip.textContent.trim().split(':');
        return { etiqueta: etiqueta.trim(), valor: resto.join(':').replace(/\s+/g, ' ').trim() };
    });
}

function modeloInforme() {
    const kpis = vista.data.kpis || {};
    const total = currentCohort.length;
    const resumen = [];
    if (Number.isFinite(kpis.biologicPercent)) {
        resumen.push({ etiqueta: 'En tratamiento biológico', valor: conComa(kpis.biologicPercent) + ' %', detalle: 'sobre ' + total + ' pacientes' });
    } else {
        resumen.push({ etiqueta: 'En tratamiento biológico', valor: 'Sin datos', detalle: 'sobre ' + total + ' pacientes' });
    }
    const patologia = CLAVE_PATOLOGIA[vista.filters.pathology];
    const instrumento = document.getElementById('evolucionInstrumento').value;
    const evolucion = patologia && instrumento ? evolucionDe(patologia, instrumento) : null;
    const tratamiento = vista.data.chartData?.treatment;
    const select = document.getElementById('filterPathology');
    return {
        generado: window.ReumaRecordatorios.hoy(),
        patologia: patologia ? select.selectedOptions[0].textContent : 'Todas',
        periodo: { desde: vista.filters.dateFrom || '', hasta: vista.filters.dateTo || '' },
        filtros: filtrosDelInforme(),
        criterio: 'Una ficha por persona y patología. Los filtros se aplican sobre su última visita; la tendencia usa las mediciones de esas personas dentro del periodo.'
            + (evolucion ? '' : ' Para incluir la tendencia, elige patología e instrumento.'),
        disponibilidad: vista.estado,
        pacientes: total,
        resumen,
        indicadores: (kpis.indicadores || []).map(g => ({ patologia: g.patologia, pacientes: g.pacientes,
            tarjetas: g.tarjetas.map(t => ({ titulo: t.titulo, criterio: t.criterio, ...textoIndicador(t) })) })),
        evolucion: evolucion ? [{ patologia: select.selectedOptions[0].textContent, ...evolucion }] : [],
        tratamientos: { etiquetas: tratamiento?.labels || [], valores: tratamiento?.datasets?.[0]?.data || [], unidad: 'pacientes' },
        seguimiento: seguimientoPorPatologia()
    };
}

function abrirInforme() {
    if (!vista.data) return;
    window.ReumaInforme.pintar(document.getElementById('informeContenido'), modeloInforme());
    document.getElementById('informeVista').hidden = false;
    document.getElementById('perspectivas').hidden = true;
    document.body.classList.add('nx-imprimiendo-informe');
    document.getElementById('informeVista').scrollIntoView();
    document.getElementById('informeImprimir').focus();
}

function cerrarInforme() {
    const caja = document.getElementById('informeVista');
    if (!caja || !document.body.classList?.contains('nx-imprimiendo-informe')) return;
    caja.hidden = true;
    document.getElementById('perspectivas').hidden = false;
    document.body.classList.remove('nx-imprimiendo-informe');
    document.getElementById('informeContenido').replaceChildren();
}

function contextoPng(extra) {
    const filtros = filtrosDelInforme().map(f => f.etiqueta + ': ' + f.valor).join(' · ') || 'Sin filtros';
    const desde = vista.filters.dateFrom, hasta = vista.filters.dateTo;
    const periodo = desde || hasta ? (desde ? 'desde ' + formatDate(desde) : '') + (hasta ? ' hasta ' + formatDate(hasta) : '') : 'sin filtro de fechas';
    return ['Periodo: ' + periodo.trim(), 'Filtros: ' + filtros, ...extra, 'ReumaNEXus · datos agregados sin identificadores · ' + formatDate(window.ReumaRecordatorios.hoy())];
}

function descargarActividad() {
    const chart = chartInstances.activityDistributionChart || chartInstances.activityDonutChart;
    const scale = (vista.data?.kpis?.scales || []).find(s => s.activityLabel === document.getElementById('kpiScale').value) || vista.data?.kpis?.scales?.[0];
    if (!scale) return;
    const numerica = !scale.activity.datasets?.[0]?.data?.reduce((a, b) => a + b, 0);
    const etiquetas = numerica ? scale.activity.distribution?.labels : scale.activity.labels;
    const valores = numerica ? scale.activity.distribution?.data : scale.activity.datasets[0].data;
    if (!etiquetas || !chart) return;
    const colores = [COLORS.remission, COLORS.lowActivity, COLORS.moderate, COLORS.highActivity];
    if (scale.activityLabel === 'ESSDAI') colores.shift();
    const total = currentCohort.length, n = scale.activityCount;
    window.ReumaGraficoPng.descargar({
        titulo: document.getElementById('activityChartTitle').textContent + ' (última visita)',
        lineas: contextoPng([n + ' con dato de ' + total + ' pacientes · sin dato ' + (total - n)]),
        tipo: numerica ? 'bar' : 'doughnut',
        etiquetas,
        valores,
        textos: valores.map(v => v + ' · ' + (v * 100 / n).toFixed(1).replace('.', ',') + ' %'),
        colores: numerica ? valores.map(() => COLORS.primary) : colores,
        nombre: 'reuma-' + scale.activityLabel
    });
}

function descargarEvolucion() {
    const patologia = CLAVE_PATOLOGIA[vista.filters.pathology];
    const id = document.getElementById('evolucionInstrumento').value;
    const r = patologia && id ? evolucionDe(patologia, id) : null;
    if (!r?.conMedicion) return;
    const factor = r.instrumento.tipo === 'booleano' ? 100 : 1;
    window.ReumaGraficoPng.descargar({
        titulo: r.instrumento.nombre + ' · media por ' + r.intervalo + (factor === 100 ? ' (% que cumple)' : ''),
        lineas: contextoPng(['Mediciones del ' + formatDate(r.periodo.desde) + ' al ' + formatDate(r.periodo.hasta)
            + ' · con medición ' + r.conMedicion + ' de ' + r.pacientes + ' pacientes',
            'Primera y última (mismas ' + r.pareada.n + ' personas): ' + decimal(r.pareada.mediaInicial, r.instrumento).replace('.', ',') + ' → ' + decimal(r.pareada.mediaFinal, r.instrumento).replace('.', ',')]),
        tipo: 'line',
        etiquetas: r.puntos.map(p => p.etiqueta),
        valores: r.puntos.map(p => p.n ? p.media * factor : null),
        textos: r.puntos.map(p => p.n ? (p.media * factor).toFixed(1).replace('.', ',') + ' (n=' + p.n + ')' : 'sin dato'),
        colores: [COLORS.primary],
        nombre: 'reuma-evolucion-' + r.instrumento.id
    });
}

function iniciarPerspectivas() {
    document.getElementById('pngActividad')?.addEventListener('click', descargarActividad);
    document.getElementById('pngEvolucion')?.addEventListener('click', descargarEvolucion);
    document.getElementById('perspectivas').addEventListener('nx-cambio', renderSeguimiento);
    document.getElementById('evolucionInstrumento').addEventListener('change', renderEvolucion);
    document.getElementById('informeBtn').addEventListener('click', abrirInforme);
    document.getElementById('informeImprimir').addEventListener('click', () => window.print());
    document.getElementById('informeCerrar').addEventListener('click', () => {
        cerrarInforme();
        document.getElementById('informeBtn').focus();
    });
}
