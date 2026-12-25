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

function parseStrictNumber(value) {
    if (value === undefined || value === null || value === '') return null;
    const raw = typeof value === 'string' ? value.trim().replace(',', '.') : value;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
}

function getDisplayMetricForPatient(patient, pathology) {
    if (pathology === 'ESPA') {
        const basdai = parseStrictNumber(patient.BASDAI_Result);
        return {
            label: 'BASDAI',
            value: basdai !== null ? basdai.toFixed(1) : 'N/A'
        };
    }

    if (pathology === 'LES') {
        const sledai = parseStrictNumber(patient.SLEDAI_2K_Result || patient.SLEDAI_2K || patient.sledai2kResult || patient.SLEDAI);
        if (sledai !== null) {
            return { label: 'SLEDAI-2K', value: sledai.toFixed(1) };
        }
        const slicc = parseStrictNumber(patient.SLICC_ACR_SDI || patient.SLICC_SDI || patient.sliccSdi);
        if (slicc !== null) {
            return { label: 'SLICC/ACR SDI', value: slicc.toFixed(1) };
        }
        return { label: 'SLEDAI-2K', value: 'N/A' };
    }

    if (pathology === 'SJOGREN') {
        const essdai = parseStrictNumber(patient.ESSDAI_Result || patient.ESSDAI || patient.essdaiResult);
        if (essdai !== null) {
            return { label: 'ESSDAI', value: essdai.toFixed(1) };
        }
        const esspri = parseStrictNumber(patient.ESSPRI_Result || patient.ESSPRI || patient.esspriResult);
        if (esspri !== null) {
            return { label: 'ESSPRI', value: esspri.toFixed(1) };
        }
        return { label: 'ESSDAI', value: 'N/A' };
    }

    if (pathology === 'APS') {
        const dapsa = parseStrictNumber(patient.DAPSA_Result || patient.dapsaResult || patient.DAPSA);
        if (dapsa !== null) {
            return { label: 'DAPSA', value: dapsa.toFixed(1) };
        }
        const rapid3 = parseStrictNumber(patient.RAPID3_Score || patient.RAPID3_Total || patient.rapid3Result);
        if (rapid3 !== null) {
            return { label: 'RAPID3', value: rapid3.toFixed(1) };
        }
        const haq = parseStrictNumber(patient.HAQ_Total || patient.haqResult);
        if (haq !== null) {
            return { label: 'HAQ', value: haq.toFixed(2) };
        }
        return { label: 'DAPSA', value: 'N/A' };
    }

    if (pathology === 'AR') {
        // Nombres exactos del contrato AR (template_ar_excel.md)
        const metricCandidates = [
            ['DAS28-CRP', parseStrictNumber(patient.DAS28_CRP_Result), 1],
            ['DAS28-ESR', parseStrictNumber(patient.DAS28_ESR_Result), 1],
            ['CDAI', parseStrictNumber(HubTools.normalizer.indiceSinCategoria(patient.CDAI_Result)), 1],
            ['SDAI', parseStrictNumber(HubTools.normalizer.indiceSinCategoria(patient.SDAI_Result)), 1]
        ];

        for (const [label, value, decimals] of metricCandidates) {
            if (value !== null) {
                return { label, value: value.toFixed(decimals) };
            }
        }
    }

    return { label: 'BASDAI', value: 'N/A' };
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
    bindFiltersPanelResize();

    // Intentar cargar el dashboard inmediatamente
    updateDashboard();
    syncFiltersPanelHeight();

    // También escuchar el evento de base de datos cargada para cuando
    // la inicialización desde sessionStorage ocurra después
    window.addEventListener('databaseLoaded', () => {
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
function getActiveFilters() {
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

    ['kpiTotalPatients', 'kpiRemissionPercent', 'kpiHighActivityPercent', 'kpiBiologicPercent', 'kpiAvgActivity', 'kpiAvgAsdas']
        .forEach(id => {
            const element = document.getElementById(id);
            if (element) element.textContent = '—';
        });
    const additional = document.getElementById('additionalMetrics');
    if (additional) additional.innerHTML = '';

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

    updateKPIs(data.kpis);
    renderCharts(data.chartData);
    renderTablePage();

    console.log('✅ Dashboard actualizado:', currentCohort.length, 'pacientes');
}

// === ACTUALIZAR KPIs ===
function updateKPIs(kpis) {
    if (!kpis) return;

    console.log('📊 Actualizando KPIs:', kpis);

    document.getElementById('kpiTotalPatients').textContent = kpis.totalPatients || 0;
    document.getElementById('kpiRemissionPercent').textContent = (kpis.remissionPercent || 0).toFixed(1) + '%';
    document.getElementById('kpiHighActivityPercent').textContent = (kpis.highActivityPercent || 0).toFixed(1) + '%';
    document.getElementById('kpiBiologicPercent').textContent = (kpis.biologicPercent || 0).toFixed(1) + '%';

    // Mostrar métrica de actividad con etiqueta correcta (BASDAI o HAQ)
    const avgActivityEl = document.getElementById('kpiAvgActivity') || document.getElementById('kpiAvgBasdai');
    if (avgActivityEl) {
        const avgValue = kpis.avgActivity || kpis.avgBasdai || 0;
        avgActivityEl.textContent = parseFloat(avgValue).toFixed(1);
    }

    // Actualizar etiqueta del KPI según patología (id en HTML es kpiActivityLabel)
    const activityLabel = kpis.activityLabel || 'BASDAI';
    const avgActivityLabelEl = document.getElementById('kpiActivityLabel');
    if (avgActivityLabelEl) {
        avgActivityLabelEl.textContent = `${activityLabel} Medio`;
    }

    // Mostrar métricas adicionales si existen
    if (kpis.metrics) {
        updateMetricsDisplay(kpis.metrics, kpis.activityLabel);
    }
}

// Función auxiliar para mostrar métricas adicionales por patología
function updateMetricsDisplay(metrics, pathologyType) {
    const metricsContainer = document.getElementById('additionalMetrics');
    if (!metricsContainer) return;

    metricsContainer.innerHTML = '';

    // Definir qué métricas mostrar según patología
    let metricsToShow = [];
    if (pathologyType === 'BASDAI') {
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
    } else if (pathologyType && (pathologyType.includes('SLEDAI') || pathologyType === 'LES')) {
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

    metricsToShow.forEach(metric => {
        const value = metrics[metric.key];
        if (value !== null && value !== undefined) {
            const metricEl = document.createElement('div');
            metricEl.className = 'metric-item';
            metricEl.innerHTML = `
                <span class="metric-label">${metric.label}:</span>
                <span class="metric-value">${parseFloat(value).toFixed(1)}${metric.unit}</span>
            `;
            metricsContainer.appendChild(metricEl);
        }
    });
}

// === RENDERIZAR GRÁFICOS ===
function renderCharts(chartData) {
    console.log('📊 renderCharts llamado con:', chartData);

    if (!chartData) {
        console.warn('⚠️ chartData es null/undefined');
        return;
    }

    console.log('📊 Activity data:', chartData.activity);
    console.log('📊 Treatment data:', chartData.treatment);

    renderActivityDonutChart('activityDonutChart', chartData.activity);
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

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data?.labels || ['Remisión', 'Baja', 'Moderada', 'Alta'],
            datasets: [{
                data: data?.datasets?.[0]?.data || [35, 25, 20, 20],
                backgroundColor: colors,
                borderColor: nxColor('superficie'),
                borderWidth: 3,
                hoverOffset: 8
            }]
        },
        options: {
            cutout: '70%',
            plugins: {
                legend: {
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
    }

    const ctx = document.getElementById(canvasId)?.getContext('2d');
    if (!ctx) return;

    const scatterX = document.getElementById('scatterX')?.value || 'BASDAI';
    const scatterY = document.getElementById('scatterY')?.value || 'ASDAS';

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: `${scatterX} vs ${scatterY}`,
                data: chartConfig?.datasets?.[0]?.data || generateMockScatterData(),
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
                    max: 10,
                    title: {
                        display: true,
                        text: scatterX,
                        font: { weight: 'bold' }
                    },
                    grid: { color: nxColor('superficie-suave') }
                },
                y: {
                    beginAtZero: true,
                    max: 10,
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

function generateMockScatterData() {
    const data = [];
    for (let i = 0; i < 30; i++) {
        const x = Math.random() * 8 + 1;
        const y = x * 0.7 + (Math.random() - 0.5) * 3;
        data.push({ x: Math.min(10, Math.max(0, x)), y: Math.min(10, Math.max(0, y)) });
    }
    return data;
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


