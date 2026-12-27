// ============================================
// HUB CLÍNICO REUMATOLÓGICO - CONTROLADOR DE FORMULARIO
// ============================================
// Módulo centralizado para lógica compartida de formularios
// Contiene funciones comunes entre primera_visita y seguimiento
//
// FUNCIONES CENTRALIZADAS:
// ✅ Utilitarias de gestión CSS
// ✅ Adaptación dinámica del formulario según patología
// ✅ Gestión de secciones colapsables
// ✅ Validación y cálculo de IMC
// ✅ Gestión de tratamientos
// ✅ Exportación y guardado
//
// FECHA DE CREACIÓN: Octubre 2024
// DESARROLLADOR: Kilo Code (AI Assistant)
// ============================================

// =====================================
// FUNCIONES UTILITARIAS PARA GESTIÓN CSS
// =====================================

const FORM_DEBUG = false;

function debugLog(...args) {
    if (FORM_DEBUG) console.log(...args);
}

function debugWarn(...args) {
    if (FORM_DEBUG) console.warn(...args);
}

// Función utilitaria para mostrar elementos con diferentes tipos de display
function showElement(elementId, displayType = 'block') {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = displayType;
        debugLog(`✅ Elemento ${elementId} mostrado con display: ${displayType}`);
    } else {
        debugWarn(`⚠️ Elemento ${elementId} no encontrado`);
    }
}

// Función utilitaria para ocultar elementos
function hideElement(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.style.display = 'none';
        debugLog(`✅ Elemento ${elementId} ocultado`);
    } else {
        debugWarn(`⚠️ Elemento ${elementId} no encontrado`);
    }
}

// Función utilitaria para mostrar elementos por selector CSS
function showElementsBySelector(selector, displayType = 'block') {
    document.querySelectorAll(selector).forEach(el => {
        if (el.classList.contains('toggle-btn')) {
            el.style.display = 'inline-block';
        } else {
            el.style.display = displayType;
        }
    });
    debugLog(`✅ Elementos con selector "${selector}" mostrados`);
}

// Función utilitaria para ocultar elementos por selector CSS
function hideElementsBySelector(selector) {
    document.querySelectorAll(selector).forEach(el => {
        el.style.display = 'none';
    });
    debugLog(`✅ Elementos con selector "${selector}" ocultados`);
}

// =====================================
// VARIABLES GLOBALES
// =====================================

let currentPathology = ''; // Patología activa actual
let asasInitialized = false; // Control de inicialización ASAS
let casparInitialized = false; // Control de inicialización CASPAR
let acrEularInitialized = false; // Control de inicialización ACR/EULAR
// Issue #1063 (Sil 07-12): la consulta monográfica solo se marca sola al
// ENTRAR en EspA/APs; dentro de EspA/APs se respeta lo que elija el profesional.
let consultaMonograficaAplicaba = false;

// =====================================
// FUNCIÓN DE ADAPTACIÓN DEL FORMULARIO (CORREGIDA)
// =====================================

// Issue #1034 (Sil 05-12): CIE-10-ES del diagnóstico principal bajo el
// selector. Tabla única de Farmacia; sin tabla, diagnóstico ni fila → vacío.
function actualizarCodigoCie10(diagnostico) {
    const destino = document.getElementById('codigoCie10Diagnostico');
    if (!destino) return;
    const tabla = typeof window !== 'undefined' ? window.FarmaciaCodigosPatologia : null;
    const codigos = tabla && typeof tabla.buscar === 'function' ? tabla.buscar(diagnostico) : null;
    destino.textContent = codigos && codigos.cie10
        ? 'CIE-10: ' + codigos.cie10 + ' (' + codigos.cie10Texto + ')'
        : '';
}

// Código de la consulta si la casilla se ve y está marcada; si no, ''.
function leerCodigoConsulta() {
    const cfg = typeof window !== 'undefined' && window.NexusCentro ? window.NexusCentro.consultaMonografica : null;
    const campo = document.getElementById('consultaMonograficaCampo');
    const casilla = document.getElementById('consultaMonografica');
    if (!cfg || !cfg.codigo || !campo || !casilla || campo.hidden || !casilla.checked) return '';
    return String(cfg.codigo);
}

// Issue #1063 (Sil 07-12): casilla «Consulta monográfica» bajo el diagnóstico
// primario. Solo existe si el centro tiene código configurado (centroConfig.js)
// y el diagnóstico es EspA o APs; en el resto de patologías no se ve.
function actualizarConsultaMonografica(diagnostico) {
    const cfg = typeof window !== 'undefined' && window.NexusCentro ? window.NexusCentro.consultaMonografica : null;
    const codigo = cfg && cfg.codigo ? String(cfg.codigo) : '';
    const campo = document.getElementById('consultaMonograficaCampo');
    const casilla = document.getElementById('consultaMonografica');
    if (!campo || !casilla) return;
    const dx = String(diagnostico || '').toLowerCase();
    const aplica = !!codigo && (dx === 'espa' || dx === 'aps');
    const texto = document.getElementById('consultaMonograficaTexto');
    if (texto) {
        texto.textContent = codigo ? 'Consulta monográfica (' + codigo + ')' : 'Consulta monográfica';
    }
    campo.hidden = !aplica;
    if (aplica && !consultaMonograficaAplicaba) {
        casilla.checked = true;
    }
    consultaMonograficaAplicaba = aplica;
}

function adaptarFormulario(diagnostico) {
    actualizarCodigoCie10(diagnostico);
    actualizarConsultaMonografica(diagnostico);
    currentPathology = diagnostico;

    // Ocultar todos los elementos específicos primero
    ocultarTodosElementosEspecificos();

    // Actualizar título y subtítulo
    const patologiaHighlight = document.getElementById('patologiaHighlight');
    const patologiaSubtitle = document.getElementById('patologiaSubtitle');

    switch (diagnostico) {
        case 'espa':
            patologiaHighlight.textContent = 'EspA';
            patologiaSubtitle.textContent = 'Espondiloartritis Axial';
            mostrarElementosEspA();
            break;
        case 'aps':
            patologiaHighlight.textContent = 'APs';
            patologiaSubtitle.textContent = 'Artritis Psoriásica';
            mostrarElementosAPs();
            break;
        case 'ar':
            patologiaHighlight.textContent = 'AR';
            patologiaSubtitle.textContent = 'Artritis Reumatoide';
            mostrarElementosAR();
            break;
        case 'les':
            patologiaHighlight.textContent = 'LES';
            patologiaSubtitle.textContent = 'Lupus Eritematoso Sistémico';
            mostrarElementosLES();
            break;
        case 'sjogren':
            patologiaHighlight.textContent = 'Sjögren';
            patologiaSubtitle.textContent = 'Síndrome de Sjögren';
            mostrarElementosSjogren();
            break;
        default:
            patologiaHighlight.textContent = 'Reumatología';
            patologiaSubtitle.textContent = 'Seleccione sospecha diagnóstica para adaptar el formulario';
            break;
    }

    // Recalcular alturas de secciones colapsables abiertas
    refreshOpenCollapsibles();

    // ASDAS es exclusivo de EspA (ledger 3.2 #5). Al cambiar de patología hay
    // que reevaluar el alcance: en APs/AR/LES/Sjögren se limpian los derivados
    // ASDAS; en EspA se recalculan. `currentPathology` es la misma fuente que
    // gobierna la visibilidad en el switch anterior, así que visibilidad y
    // cómputo nunca pueden discrepar.
    if (typeof window.calcularASDASLocal === 'function') {
        window.calcularASDASLocal();
    }
}

function ocultarTodosElementosEspecificos() {
    debugLog('🔄 Ocultando todos los elementos específicos de patología');

    // Ocultar todos los elementos con clases específicas de patología
    const selectors = ['.espa-only', '.aps-only', '.espa-aps-only', '.ar-only', '.les-only', '.sjogren-only'];
    selectors.forEach(selector => hideElementsBySelector(selector));

    // Ocultar biomarcadores
    const biomarkers = ['hlaB27Container', 'frContainer', 'apccContainer', 'anaContainer'];
    biomarkers.forEach(id => hideElement(id));

    // Resetear banderas de inicialización de criterios
    asasInitialized = false;
    casparInitialized = false;
    acrEularInitialized = false;

    debugLog('✅ Todos los elementos específicos ocultados');
}

function mostrarElementosEspA() {
    debugLog('📋 Mostrando elementos específicos de EspA');

    // Biomarcadores: Solo HLA-B27
    showElement('hlaB27Container', 'block');

    // Secciones específicas de EspA
    showElementsBySelector('.espa-only', 'block');

    // Secciones compartidas EspA-APs
    showElementsBySelector('.espa-aps-only', 'block');

    // Mostrar secciones de exploración específicas
    const elementosEspecificos = [
        'dolorAxialSection', 'metrologiaSection', 'entesitisTitle',
        'entesitisSection', 'apofisalgiaCheckbox', 'maniobrasSacroiliacasGroup',
        'comentariosSacroiliacasGroup', 'criteriosASASSection'
    ];

    elementosEspecificos.forEach(id => showElement(id, 'block'));

    // T3 #515: EspA admite afectación periférica (dactilitis), así que el
    // control debe volver al default de la hoja de estilos si una patología
    // previa (p. ej. AR en mostrarElementosAR) lo ocultó con display inline.
    const dactilitisBtn = document.querySelector('[data-mode="dactilitis"]');
    if (dactilitisBtn) dactilitisBtn.style.display = '';

    // Inicializar funcionalidad ASAS
    setTimeout(() => initializeASAS(), 100);

    debugLog('✅ Elementos EspA mostrados correctamente');
}

function mostrarElementosAPs() {
    debugLog('📋 Mostrando elementos específicos de APs');

    // Biomarcadores: HLA-B27 + FR + aPCC (clínica mixta)
    const containers = ['hlaB27Container', 'frContainer', 'apccContainer'];
    containers.forEach(id => showElement(id, 'block'));

    // Secciones específicas de APs
    showElementsBySelector('.aps-only', 'block');

    // Secciones compartidas EspA-APs
    showElementsBySelector('.espa-aps-only', 'block');

    // Mostrar secciones específicas
    const elementosAPs = [
        'inicioPsoriasisSection', 'dolorAxialSection', 'clinicaAxialPreguntaSection',
        'afectacionPsoriasisSection', 'tratamientosPsoriasisSection', 'metrologiaSection',
        'entesitisTitle', 'entesitisSection', 'apofisalgiaCheckbox',
        'maniobrasSacroiliacasGroup', 'comentariosSacroiliacasGroup', 'criteriosCASPARSection'
    ];

    elementosAPs.forEach(id => showElement(id, 'block'));

    // T3 #515: APs también admite afectación periférica (dactilitis), así que
    // el control debe volver al default de la hoja de estilos si una patología
    // previa (p. ej. AR en mostrarElementosAR) lo ocultó con display inline.
    const dactilitisBtn = document.querySelector('[data-mode="dactilitis"]');
    if (dactilitisBtn) dactilitisBtn.style.display = '';

    // Inicializar funcionalidad CASPAR
    setTimeout(() => initializeCASPAR(), 100);

    debugLog('✅ Elementos APs mostrados correctamente');
}

function mostrarElementosAR() {
    debugLog('📋 Mostrando elementos específicos de AR');

    // Biomarcadores: FR + Anti-CCP + ANA
    const containers = ['frContainer', 'apccContainer', 'anaContainer'];
    containers.forEach(id => showElement(id, 'block'));

    // Secciones específicas de AR
    showElementsBySelector('.ar-only', 'block');

    // Ocultar secciones ASDAS (no aplican en AR)
    hideElement('asdasEsrSection');
    hideElement('asdasSection');

    // Mostrar secciones específicas
    const elementosAR = [
        'criteriosACREULARSection', 'seccionesClinicasARSection',
        'valoracionClinicaARSegSection',
        'das28CrpSection', 'das28EsrSection', 'evaMedicoSection',
        'cdaiSection', 'sdaiSection',
        'entesitisTitle', 'entesitisSection',
        'haqSection', 'rapid3Section'
    ];
    elementosAR.forEach(id => showElement(id, 'block'));

    // Ocultar botón dactilitis del homúnculo (AR no usa dactilitis)
    const dactilitisBtn = document.querySelector('[data-mode="dactilitis"]');
    if (dactilitisBtn) dactilitisBtn.style.display = 'none';

    // Inicializar funcionalidad ACR/EULAR
    setTimeout(() => initializeACREULAR(), 100);

    // Toggle nódulos / erosiones
    const nodulosCheck = document.getElementById('nodulosReumatoideos');
    if (nodulosCheck) {
        nodulosCheck.addEventListener('change', function () {
            document.getElementById('nodulosLocalizacion').style.display = this.checked ? 'block' : 'none';
        });
    }
    const erosionesCheck = document.getElementById('erosionesRadiologicas');
    if (erosionesCheck) {
        erosionesCheck.addEventListener('change', function () {
            document.getElementById('erosionesDescripcion').style.display = this.checked ? 'block' : 'none';
        });
    }

    // Seguimiento variants (Seg suffix IDs)
    const nodulosCheckSeg = document.getElementById('nodulosReumatoideosSeg');
    if (nodulosCheckSeg) {
        nodulosCheckSeg.addEventListener('change', function () {
            document.getElementById('nodulosLocalizacionSeg').style.display = this.checked ? 'block' : 'none';
        });
    }
    const erosionesCheckSeg = document.getElementById('erosionesRadiologicasSeg');
    if (erosionesCheckSeg) {
        erosionesCheckSeg.addEventListener('change', function () {
            document.getElementById('erosionesDescripcionSeg').style.display = this.checked ? 'block' : 'none';
        });
    }

    debugLog('✅ Elementos AR mostrados correctamente');
}

function mostrarElementosLES() {
    debugLog('📋 Mostrando elementos específicos de LES');

    // Biomarcadores: ANA
    showElement('anaContainer', 'block');

    // Secciones específicas de LES
    showElementsBySelector('.les-only', 'block');

    // Ocultar secciones no aplicables a LES
    hideElementsBySelector('.ar-only');
    hideElementsBySelector('.espa-only');
    hideElementsBySelector('.aps-only');
    hideElementsBySelector('.espa-aps-only');

    // Mostrar secciones compatibles (tratamiento, PROs)
    // El handler de brote actual (toggle tipo de brote)
    const broteSelect = document.getElementById('broteActual');
    if (broteSelect) {
        broteSelect.addEventListener('change', function () {
            const tipoGroup = document.getElementById('tipoBroteGroup');
            if (tipoGroup) {
                tipoGroup.style.display = (this.value && this.value !== 'No') ? 'block' : 'none';
            }
        });
    }

    debugLog('✅ Elementos LES mostrados correctamente');
}

function mostrarElementosSjogren() {
    debugLog('📋 Mostrando elementos específicos de Sjögren');

    // Biomarcadores: ANA, FR
    showElement('anaContainer', 'block');
    showElement('frContainer', 'block');

    // Secciones específicas de Sjögren
    showElementsBySelector('.sjogren-only', 'block');

    // Ocultar secciones no aplicables a Sjögren
    hideElementsBySelector('.ar-only');
    hideElementsBySelector('.espa-only');
    hideElementsBySelector('.aps-only');
    hideElementsBySelector('.espa-aps-only');
    hideElementsBySelector('.les-only');

    // Asegurar que el cálculo ESSPRI esté activo
    if (typeof calculateESSPRI === 'function') {
        calculateESSPRI();
    }

    debugLog('✅ Elementos Sjögren mostrados correctamente');
}

function initializeACREULAR() {
    if (acrEularInitialized) return;
    acrEularInitialized = true;

    const selects = ['acrArticulaciones', 'acrSerologia', 'acrReactantes', 'acrDuracion'];
    selects.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('change', recalcularACREULAR);
        }
    });
    recalcularACREULAR();
    debugLog('✅ ACR/EULAR 2010 inicializado');
}

function recalcularACREULAR() {
    const criterios = ['acrArticulaciones', 'acrSerologia', 'acrReactantes', 'acrDuracion']
        .map(id => document.getElementById(id)?.value ?? '');
    // #1083: sin los cuatro criterios elegidos no hay total; un 0 explícito sí lo es.
    const elegido = criterios.every(v => v !== '');
    const total = criterios.reduce((suma, v) => suma + (parseInt(v, 10) || 0), 0);

    const scoreEl = document.getElementById('puntuacionACREULAR');
    const resultEl = document.getElementById('resultadoACREULAR');
    const boxEl = document.getElementById('acrResultBox');

    if (scoreEl) scoreEl.textContent = elegido ? String(total) : '';
    if (!elegido) {
        if (resultEl) resultEl.textContent = '';
        if (boxEl) boxEl.style.borderColor = 'var(--nx-color-borde)';
        return;
    }
    if (resultEl) {
        if (total >= 6) {
            resultEl.textContent = 'Clasifica como AR definida (≥6)';
            resultEl.style.color = 'var(--nx-color-info)';
            if (boxEl) boxEl.style.borderColor = 'var(--nx-color-info)';
        } else {
            resultEl.textContent = 'No clasifica como AR (<6)';
            resultEl.style.color = 'var(--nx-color-texto-suave)';
            if (boxEl) boxEl.style.borderColor = 'var(--nx-color-borde)';
        }
    }
}


// =====================================
// SECCIONES COLAPSABLES - CORREGIDO
// =====================================

function inicializarCollapsibles() {
    debugLog('🔄 Inicializando secciones colapsables...');

    const collapsibleHeaders = document.getElementsByClassName("collapsible-header");

    for (let i = 0; i < collapsibleHeaders.length; i++) {
        const header = collapsibleHeaders[i];

        // Evitar duplicar event listeners
        if (header.hasAttribute('data-collapsible-initialized')) {
            continue;
        }

        header.addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();

            const isActive = this.classList.contains("active");
            const content = this.nextElementSibling;
            const arrow = this.querySelector('.arrow');

            if (isActive) {
                // Colapsar sección
                this.classList.remove("active");
                if (arrow) arrow.classList.remove('fa-chevron-up');
                if (arrow) arrow.classList.add('fa-chevron-down');

                content.style.maxHeight = "0px";
                content.style.opacity = "0";
                content.style.padding = "0 25px";

                // Recalcular altura de secciones padre después del colapso
                setTimeout(() => {
                    refreshCollapsibleHeights();
                }, 300);

            } else {
                // Expandir sección
                this.classList.add("active");
                if (arrow) arrow.classList.remove('fa-chevron-down');
                if (arrow) arrow.classList.add('fa-chevron-up');

                content.style.display = "block";
                content.style.maxHeight = content.scrollHeight + "px";
                content.style.opacity = "1";
                content.style.padding = "15px 25px";

                // Scroll the header into view so content expands downward visually
                setTimeout(() => {
                    this.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 50);

                // Recalcular altura después de la expansión
                setTimeout(() => {
                    content.style.maxHeight = content.scrollHeight + "px";
                    refreshCollapsibleHeights();
                }, 100);
            }
        });

        header.setAttribute('data-collapsible-initialized', 'true');
    }

    inicializarCollapsibleHeightSync();

    debugLog(`✅ Secciones colapsables inicializadas: ${collapsibleHeaders.length}`);
}

// Función mejorada para refrescar alturas de secciones colapsables
function refreshCollapsibleHeights() {
    setTimeout(() => {
        document.querySelectorAll('.collapsible-content').forEach(content => {
            const header = content.previousElementSibling;
            if (header && header.classList.contains('active')) {
                // Solo recalcular si la sección está activa (expandida)
                const newHeight = content.scrollHeight;
                const currentMaxHeight = parseInt(content.style.maxHeight) || 0;

                // Solo actualizar si hay diferencia significativa
                if (Math.abs(newHeight - currentMaxHeight) > 10) {
                    content.style.maxHeight = newHeight + "px";
                }
            }
        });
    }, 100);
}

// Función para refrescar alturas de colapsables abiertos (solución robusta)
function refreshOpenCollapsibles() {
    setTimeout(() => {
        document.querySelectorAll('.collapsible-header.active').forEach(header => {
            const content = header.nextElementSibling;
            if (content) {
                content.style.maxHeight = content.scrollHeight + 'px';
            }
        });
        debugLog('Alturas de colapsables abiertos, recalibradas.');
    }, 150); // Delay para esperar el repintado del DOM
}

// Sincronización de alturas ante crecimiento interno (#545).
// Garantía general: cuando una interacción soportada hace crecer o encoger el
// contenido de una sección YA ABIERTA (p. ej. el HAQ-DI anidado dentro de
// Índices), el contenedor abierto se re-mide para que su contenido siga
// visible. Solo toca secciones abiertas; las cerradas no se auto-abren.
function syncOpenCollapsibleHeights() {
    document.querySelectorAll('.collapsible-header.active').forEach(header => {
        const content = header.nextElementSibling;
        if (!content || !content.classList.contains('collapsible-content')) return;
        const needed = content.scrollHeight;
        const current = parseInt(content.style.maxHeight) || 0;
        if (needed !== current) {
            content.style.maxHeight = needed + "px";
        }
    });
}

var collapsibleHeightSyncTimer = null;

// Re-medición diferida en un solo disparo (sin polling): colapsa ráfagas de
// mutaciones en una única sincronización y solo escribe si hay diferencia.
function scheduleOpenCollapsibleSync(delay) {
    if (collapsibleHeightSyncTimer) return;
    collapsibleHeightSyncTimer = setTimeout(() => {
        collapsibleHeightSyncTimer = null;
        syncOpenCollapsibleHeights();
    }, delay || 250);
}

// Una mutación solo puede alterar el layout si cambia el valor observable del
// DOM. Las reescrituras no-op (mismo texto de nodo, misma clase/estilo) no
// cambian el layout y no deben re-armar la re-medición (#545 F3).
function mutationCanAffectLayout(m) {
    if (m.type === 'attributes') {
        const el = m.target;
        if (el && typeof el.getAttribute === 'function') {
            return el.getAttribute(m.attributeName) !== m.oldValue;
        }
        return true;
    }
    if (m.type === 'childList') {
        const added = m.addedNodes;
        const removed = m.removedNodes;
        // Reescritura pura de un nodo de texto por otro idéntico: el layout no
        // cambia. (customSelect.js hace esto con label.textContent cada 300 ms.)
        if (added && removed && added.length === 1 && removed.length === 1
            && added[0].nodeType === 3 && removed[0].nodeType === 3) {
            return added[0].data !== removed[0].data;
        }
        return true;
    }
    if (m.type === 'characterData') {
        return m.target.data !== m.oldValue;
    }
    return true;
}

function inicializarCollapsibleHeightSync() {
    if (!document.body || document.body.hasAttribute('data-collapsible-height-sync')) return;
    document.body.setAttribute('data-collapsible-height-sync', 'true');

    // Vía animada: al terminar CUALQUIER transición de un .collapsible-content
    // la altura final ya está disponible. No basta con max-height: el contenido
    // también transiciona padding (0.4s), que forma parte de scrollHeight, y si
    // solo se re-mide al acabar max-height la sección puede quedar unos px
    // corta. Se re-mide en max-height, padding y cualquier otra transición del
    // contenedor (cubre el anidado HAQ-DI dentro de Índices).
    document.addEventListener('transitionend', function (e) {
        if (e.target && e.target.classList && e.target.classList.contains('collapsible-content')) {
            syncOpenCollapsibleHeights();
        }
    });

    // Vía no animada: toggles de display, cajas de resultado y detalles que
    // crecen/encogen una sección abierta sin pasar por open/close.
    //
    // Desacoplamiento (#545 F3): modules/customSelect.js reescribe cada 300 ms
    // la etiqueta y la clase de sus widgets (deuda preexistente, fuera de este
    // WO). Esas escrituras son NO-OP (mismo texto / misma clase) y no cambian
    // el layout, pero un observer de body las veía y re-armaba la re-medición
    // sin fin. Se descartan las mutaciones que no alteran el valor del DOM:
    // no pueden cambiar el tamaño y no deben programar una re-medición. Las
    // mutaciones reales de contenido siguen programándola igual que antes.
    if (typeof MutationObserver !== 'undefined') {
        const observer = new MutationObserver(function (mutations) {
            for (let i = 0; i < mutations.length; i++) {
                if (mutationCanAffectLayout(mutations[i])) {
                    scheduleOpenCollapsibleSync(250);
                    return;
                }
            }
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class'],
            attributeOldValue: true,
            characterData: true,
            characterDataOldValue: true
        });
    }
}

// =====================================
// VALIDACIÓN Y CÁLCULOS
// =====================================

function validarFormulario() {
    const errores = [];

    if (!document.getElementById('idPaciente').value.trim()) {
        errores.push('CIP');
    }
    if (!document.getElementById('fechaVisita').value) {
        errores.push('Fecha de la Visita');
    }
    if (!document.getElementById('diagnosticoPrimario').value) {
        errores.push('Diagnóstico Primario');
    }

    const diagnostico = (document.getElementById('diagnosticoPrimario')?.value || '').toLowerCase();
    if (diagnostico === 'ar') {
        errores.push(...validarCamposAR(false));
    }

    return errores;
}

function validarFormularioSeguimiento() {
    const errores = [];

    if (!document.getElementById('idPaciente')?.value?.trim()) {
        errores.push('CIP');
    }
    if (!document.getElementById('fechaVisita')?.value) {
        errores.push('Fecha de la Visita');
    }
    if (!document.getElementById('diagnosticoPrimario')?.value) {
        errores.push('Diagnóstico Primario');
    }

    const diagnostico = (document.getElementById('diagnosticoPrimario')?.value || '').toLowerCase();
    if (diagnostico === 'ar') {
        errores.push(...validarCamposAR(true));
    }

    return errores;
}

function validarCamposAR(esSeguimiento) {
    const errores = [];
    const suffix = esSeguimiento ? 'Seg' : '';

    const evaMedico = document.getElementById('evaMedico')?.value;
    if (evaMedico === undefined || evaMedico === null || evaMedico === '') {
        errores.push('EVA Médico (AR)');
    }

    // #938: el aviso nombra el índice como lo ve el médico, no el id interno.
    const requiredScores = [
        ['das28CrpResult', 'DAS28-PCR (revisa PCR y su unidad)'],
        ['das28EsrResult', 'DAS28-VSG (revisa VSG)'],
        ['cdaiResult', 'CDAI'],
        ['sdaiResult', 'SDAI (revisa PCR y su unidad)'],
        ['das28NAD', 'NAD (homúnculo)'],
        ['das28NAT', 'NAT (homúnculo)'],
    ];
    requiredScores.forEach(([id, label]) => {
        const value = document.getElementById(id)?.value;
        if (value === undefined || value === null || value === '') {
            errores.push(`${label} (AR)`);
        }
    });

    const rigidezAR = document.getElementById(`rigidezMatutinaAR${suffix}`)?.value;
    if (rigidezAR === undefined || rigidezAR === null || rigidezAR === '') {
        errores.push(`Rigidez Matutina AR${esSeguimiento ? ' (seguimiento)' : ''}`);
    }

    const anaBtn = document.querySelector('.ana-btn.active');
    const ana = (anaBtn?.dataset?.value || 'no-analizado').toLowerCase();
    if (ana === 'no-analizado' || ana === 'nd' || ana === '') {
        errores.push('ANA');
    }

    return errores;
}

function normalizarEstado(value, fallback = 'ND') {
    if (value === true) return 'SI';
    if (value === false) return 'NO';
    if (value === undefined || value === null) return fallback;

    const normalized = String(value).trim().toUpperCase();
    if (!normalized) return fallback;
    if (normalized === 'SI' || normalized === 'NO' || normalized === 'ND' || normalized === 'NA') {
        return normalized;
    }
    if (normalized === 'NO-ANALIZADO' || normalized === 'NO ANALIZADO') return 'ND';
    return normalized;
}

function getValue(id, fallback = '') {
    const el = document.getElementById(id);
    if (!el) return fallback;
    if (el.type === 'checkbox') return el.checked ? 'SI' : 'NO';
    if (el.textContent && (el.tagName === 'SPAN' || el.tagName === 'DIV')) {
        return el.textContent.trim() || fallback;
    }
    return el.value !== undefined && el.value !== null && String(el.value).trim() !== '' ? el.value : fallback;
}

function getChecked(id) {
    return !!document.getElementById(id)?.checked;
}

function getSelectValue(id, fallback = '') {
    const el = document.getElementById(id);
    return el && el.value !== undefined && el.value !== null && String(el.value).trim() !== '' ? el.value : fallback;
}

function getStateValue(id, fallback = 'ND') {
    const el = document.getElementById(id);
    if (!el) return fallback;
    if (el.type === 'checkbox') return el.checked ? 'SI' : 'NO';
    if (el.dataset?.value) return normalizarEstado(el.dataset.value, fallback);
    return normalizarEstado(el.value, fallback);
}

const SLEDAI_2K_ITEM_IDS = [
    'sledaiSeizure', 'sledaiPsychosis', 'sledaiOrganicBrainSyndrome',
    'sledaiVisualDisturbance', 'sledaiCranialNerveDisorder', 'sledaiLupusHeadache',
    'sledaiCVA', 'sledaiVasculitis', 'sledaiArthritis', 'sledaiMyositis',
    'sledaiUrinaryCasts', 'sledaiHematuria', 'sledaiProteinuria', 'sledaiPyuria',
    'sledaiRash', 'sledaiAlopecia', 'sledaiMucosalUlcers', 'sledaiPleurisy',
    'sledaiPericarditis', 'sledaiLowComplement', 'sledaiIncreasedDNABinding',
    'sledaiFever', 'sledaiThrombocytopenia', 'sledaiLeukopenia'
];

const SLICC_DOMAIN_IDS = [
    'sliccOcular', 'sliccNeuropsychiatric', 'sliccRenal', 'sliccPulmonary',
    'sliccCardiovascular', 'sliccPeripheralVascular', 'sliccGastrointestinal',
    'sliccMusculoskeletal', 'sliccSkin', 'sliccEndocrineDiabetes',
    'sliccGonadal', 'sliccMalignancy'
];

const ESSDAI_DOMAIN_IDS = [
    'essdaiConstitutional', 'essdaiLymphadenopathy', 'essdaiGlandular',
    'essdaiArticular', 'essdaiCutaneous', 'essdaiPulmonary', 'essdaiRenal',
    'essdaiMuscular', 'essdaiPeripheralNervousSystem', 'essdaiCentralNervousSystem',
    'essdaiHematological', 'essdaiBiological'
];

// Captura prebiológica del contrato vigente (#445, minimal #525): dos bloques
// independientes con estados explícitos (NO_SOLICITADA | SOLICITADA_PENDIENTE
// | OK) más las observaciones globales, que permanecen en captura. La fecha
// de diagnóstico DEJA DE CAPTURARSE en este bloque (sin inferencia clínica);
// el histórico persistido se conserva. El detalle legacy (hemograma,
// bioquímica,
// serologías, IGRA/Rx, vacunación) DEJA DE CAPTURARSE: ya no se muestra ni
// se recoge en el flujo principal; el histórico persistido se conserva.
// OK nunca se infiere: sólo llega por selección profesional explícita.
const PREBIOLOGIC_FIELD_IDS = [
    'estadoPrebiologicoAnalitica',
    'estadoPrebiologicoMedicinaPreventiva',
    'observacionesPrebiologico'
];

function collectFieldsByIds(ids, reader) {
    return ids.reduce((acc, id) => {
        if (document.getElementById(id)) {
            acc[id] = reader(id);
        }
        return acc;
    }, {});
}

function collectLesTraceabilityFields() {
    return {
        ...collectFieldsByIds(SLEDAI_2K_ITEM_IDS, getChecked),
        ...collectFieldsByIds(SLICC_DOMAIN_IDS, id => getValue(id))
    };
}

function collectSjogrenTraceabilityFields() {
    return collectFieldsByIds(ESSDAI_DOMAIN_IDS, id => getValue(id));
}

function collectPrebiologicFields() {
    return collectFieldsByIds(PREBIOLOGIC_FIELD_IDS, id => getSelectValue(id));
}

function collectTreatmentEntries(primarySelectId, primaryDoseId, extrasContainerId, primaryPautaId) {
    const entries = [];
    const withPauta = typeof primaryPautaId === 'string' && primaryPautaId.length > 0;

    const addEntry = (farmaco, dosis, pauta, pautaOtro, via, induccion, withInduccion) => {
        const drug = (farmaco || '').trim();
        if (!drug || drug.toLowerCase() === 'no') return;
        const entry = {
            farmaco: drug,
            dosis: (dosis || '').trim()
        };
        if (withPauta) {
            entry.pauta = pauta || '';
            entry.pautaOtro = pauta === 'OTRO' ? (pautaOtro || '').trim() : '';
            // Vía (issue #1069) en las líneas con pauta; la inducción solo en
            // las que tienen el control (biológicos): vacía = no consta.
            entry.via = via || '';
            if (withInduccion) entry.induccion = induccion || '';
        }
        entries.push(entry);
    };

    const primarySelect = document.getElementById(primarySelectId);
    const primaryDose = document.getElementById(primaryDoseId);
    const primaryPauta = withPauta ? document.getElementById(primaryPautaId) : null;
    const primaryPautaOtro = withPauta ? document.getElementById(primaryPautaId + 'Otro') : null;
    const primaryVia = withPauta ? document.getElementById(primaryPautaId.replace(/Pauta$/, 'Via')) : null;
    const primaryInduccion = withPauta ? document.getElementById(primaryPautaId.replace(/Pauta$/, 'Induccion')) : null;
    addEntry(
        primarySelect?.value, primaryDose?.value, primaryPauta?.value, primaryPautaOtro?.value,
        primaryVia?.value, primaryInduccion?.value, !!primaryInduccion
    );

    const container = extrasContainerId ? document.getElementById(extrasContainerId) : null;
    if (container) {
        container.querySelectorAll('.treatment-extra').forEach(line => {
            const select = line.querySelector('select');
            const dose = line.querySelector('.treatment-dose-input, .treatment-dose-input-improved');
            const pautaSelect = withPauta ? line.querySelector('select.treatment-pauta-select') : null;
            const pautaOtroInput = withPauta ? line.querySelector('.treatment-pauta-otro') : null;
            const viaSelect = withPauta ? line.querySelector('select.treatment-via-select') : null;
            const induccionSelect = withPauta ? line.querySelector('select.treatment-induccion-select') : null;
            addEntry(
                select?.value, dose?.value, pautaSelect?.value, pautaOtroInput?.value,
                viaSelect?.value, induccionSelect?.value, !!induccionSelect
            );
        });
    }

    return entries;
}

function getTreatmentSlot(entries, index) {
    const item = Array.isArray(entries) ? entries[index] : null;
    return item || { farmaco: '', dosis: '' };
}

function getHomunculusRegions() {
    return HubTools?.homunculus?.ARTICULATIONS || [];
}

function getHomunculusDactylitisRegions() {
    return HubTools?.homunculus?.DACTILITIS || [];
}

function createHomunculusMap(regions, selectedRegions) {
    const active = new Set(Array.isArray(selectedRegions) ? selectedRegions : []);
    const map = {};
    regions.forEach(region => {
        map[region] = active.has(region) ? 'SI' : 'NO';
    });
    return map;
}


// =====================================
// TRATAMIENTOS PREVIOS Y PLAN TERAPÉUTICO
// =====================================

// ---- Pauta de tratamiento (issue #919, catálogo común Farmacia/Reuma) ----
// La pauta nunca se infiere del fármaco ni de la dosis: se elige del catálogo
// común (`window.FarmaciaPautasCatalog.getPautaOptions()`); «Otra pauta» (OTRO)
// abre un texto libre. Sin fármaco o «No»: vacía y deshabilitada (no consta).

function findPautaOtroInput(select) {
    if (!select) return null;
    if (select.id) {
        const byId = document.getElementById(select.id + 'Otro');
        if (byId) return byId;
    }
    const line = select.closest('.treatment-line, .treatment-line-improved, .treatment-controls, .treatment-controls-improved');
    return line ? line.querySelector('.treatment-pauta-otro') : null;
}

function syncPautaOtroForSelect(select) {
    const otro = findPautaOtroInput(select);
    if (!otro) return;
    if (select.value === 'OTRO') {
        otro.hidden = false;
    } else {
        otro.hidden = true;
        otro.value = '';
    }
}

function populatePautaSelect(select) {
    if (!select || select.dataset.pautaReady === 'true') return;
    while (select.firstChild) select.removeChild(select.firstChild);
    const emptyOption = document.createElement('option');
    emptyOption.value = '';
    emptyOption.textContent = 'Pauta';
    select.appendChild(emptyOption);
    select.dataset.pautaReady = 'true';
    const catalog = (typeof window !== 'undefined' && window.FarmaciaPautasCatalog && typeof window.FarmaciaPautasCatalog.getPautaOptions === 'function')
        ? window.FarmaciaPautasCatalog.getPautaOptions()
        : null;
    if (!Array.isArray(catalog)) {
        console.warn('Catálogo de pautas (FarmaciaPautasCatalog) no disponible; solo la opción vacía');
        return;
    }
    catalog.forEach(option => {
        const optionEl = document.createElement('option');
        optionEl.value = option.value;
        optionEl.textContent = option.label;
        select.appendChild(optionEl);
    });
}

function wirePautaControls(root) {
    const scope = root || document;
    if (!scope || typeof scope.querySelectorAll !== 'function') return;
    scope.querySelectorAll('select.treatment-pauta-select').forEach(select => {
        populatePautaSelect(select);
        if (select.__pautaChangeHandler) return;
        const handler = () => syncPautaOtroForSelect(select);
        select.__pautaChangeHandler = handler;
        select.addEventListener('change', handler);
    });
}

function syncPautaStateForLine(container, inactive) {
    if (!container) return;
    // #1069: vía e inducción acompañan a la pauta — sin fármaco quedan
    // vacías y deshabilitadas; con fármaco, habilitadas y sin inferir nada.
    container.querySelectorAll('.treatment-via-select, .treatment-induccion-select').forEach(select => {
        if (inactive) {
            select.value = '';
            select.disabled = true;
        } else {
            select.disabled = false;
        }
    });
    const pautaSelect = container.querySelector('.treatment-pauta-select');
    if (!pautaSelect) return;
    if (inactive) {
        pautaSelect.value = '';
        pautaSelect.disabled = true;
        syncPautaOtroForSelect(pautaSelect);
    } else {
        pautaSelect.disabled = false;
    }
}

function setupTreatmentControls(selectId, doseId) {
    const selectEl = document.getElementById(selectId);
    const doseEl = document.getElementById(doseId);
    if (!selectEl || !doseEl) return;

    const handler = () => {
        const value = (selectEl.value || '').toLowerCase();
        const inactive = !selectEl.value || value === 'no';

        if (inactive) {
            doseEl.value = '';
            doseEl.disabled = true;
            doseEl.style.background = 'var(--nx-color-superficie-suave)';
            doseEl.style.color = 'var(--nx-color-texto-suave)';
        } else {
            doseEl.disabled = false;
            doseEl.style.background = 'var(--nx-color-superficie)';
            doseEl.style.color = 'var(--nx-color-texto)';
            // Enfocar automáticamente el campo de dosis para entrada inmediata
            setTimeout(() => {
                doseEl.focus();
            }, 100);
        }
        syncPautaStateForLine(doseEl.closest('.treatment-controls, .treatment-controls-improved, .treatment-line, .treatment-group'), inactive);
    };

    selectEl.addEventListener('change', handler);
    handler(); // Ejecutar al cargar
}

function inicializarEventosTratamientos() {
    // 1. Activar/Desactivar inputs de dosis según el select
    const treatmentSelects = document.querySelectorAll('.treatment-select, .tratamiento-dropdown');
    treatmentSelects.forEach(select => {
        const container = select.closest('.treatment-controls, .treatment-controls-improved, .treatment-line, .treatment-group');
        if (!container) return;

        const doseInput = container.querySelector('.treatment-dose-input, .treatment-dose-input-improved, .dosis-input');
        if (!doseInput) return;

        if (select.__treatmentChangeHandler) {
            select.removeEventListener('change', select.__treatmentChangeHandler);
        }

        const handler = () => {
            const value = (select.value || '').toLowerCase();
            const inactive = !select.value || value === 'no';

            if (inactive) {
                doseInput.value = '';
                doseInput.disabled = true;
                doseInput.style.background = 'var(--nx-color-superficie-suave)';
                doseInput.style.color = 'var(--nx-color-texto-suave)';
            } else {
                doseInput.disabled = false;
                doseInput.style.background = 'var(--nx-color-superficie)';
                doseInput.style.color = 'var(--nx-color-texto)';
            }
            syncPautaStateForLine(container, inactive);
        };

        select.__treatmentChangeHandler = handler;
        select.addEventListener('change', handler);
        handler();
    });

    // 2. Botones de agregar línea de tratamiento (+)
    const addButtons = document.querySelectorAll('.add-treatment-line-btn');
    addButtons.forEach(btn => {
        if (btn.dataset.listenerAttached) return;
        btn.dataset.listenerAttached = 'true';

        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            let containerId = '';
            let options = ['No'];

            if (type === 'sistemico') containerId = 'sistemicosExtras';
            else if (type === 'fame') containerId = 'famesExtras';
            else if (type === 'biologico') containerId = 'biologicosExtras';
            else if (type === 'plan-sistemico') containerId = 'planSistemicosExtras';
            else if (type === 'plan-fame') containerId = 'planFamesExtras';
            else if (type === 'plan-biologico') containerId = 'planBiologicosExtras';
            else if (type === 'cambio-sistemico') containerId = 'cambioSistemicosExtras';
            else if (type === 'cambio-fame') containerId = 'cambioFamesExtras';
            else if (type === 'cambio-biologico') containerId = 'cambioBiologicosExtras';

            let originalSelectId = '';
            if (type === 'sistemico') originalSelectId = 'previoSistemicoSelect';
            else if (type === 'fame') originalSelectId = 'previoFameSelect';
            else if (type === 'biologico') originalSelectId = 'previoBiologicoSelect';
            else if (type === 'plan-sistemico') originalSelectId = 'sistemicoSelect';
            else if (type === 'plan-fame') originalSelectId = 'fameSelect';
            else if (type === 'plan-biologico') originalSelectId = 'biologicoSelect';
            else if (type === 'cambio-sistemico') originalSelectId = 'cambioSistemicoSelect';
            else if (type === 'cambio-fame') originalSelectId = 'cambioFameSelect';
            else if (type === 'cambio-biologico') originalSelectId = 'cambioBiologicoSelect';

            const originalSelect = document.getElementById(originalSelectId);
            if (originalSelect) {
                options = Array.from(originalSelect.options).map(o => o.value);
            }

            const container = document.getElementById(containerId);
            if (container) {
                // The added line must carry the same explicit category as its
                // primary control; the category is never guessed from the type.
                const category = originalSelect ? (originalSelect.dataset.drugCategory || '') : '';
                const newLine = HubTools.form.createTreatmentLine(type, options, false, category);
                container.appendChild(newLine);
                inicializarEventosTratamientos();
            }
        });
    });

    // 3. Selectores de pauta (catálogo común): poblar y engancharse una vez.
    //    Se llama en cada pasada para que también valga para las líneas añadidas.
    wirePautaControls();
}


function createTreatmentLine(type, options, improved = false, category = '') {
    const line = document.createElement('div');
    line.classList.add(improved ? 'treatment-line-improved' : 'treatment-line', 'treatment-extra');

    const select = document.createElement('select');
    select.classList.add(improved ? 'treatment-select-improved' : 'treatment-select');
    if (improved) select.classList.add('tratamiento-dropdown');
    select.setAttribute('data-drug-autocomplete', 'true');
    select.setAttribute('data-no-custom-select', 'true');
    if (category) select.setAttribute('data-drug-category', String(category));
    options.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt;
        option.textContent = opt;
        if (opt === 'No') option.selected = true;
        select.appendChild(option);
    });

    const input = document.createElement('input');
    input.type = 'text';
    input.classList.add(improved ? 'treatment-dose-input-improved' : 'treatment-dose-input');
    if (improved) input.classList.add('dosis-input');
    // Las líneas del plan (plan-*), del cambio (cambio-*) y de los tratamientos
    // previos (sistemico, fame, biologico) llevan vía y pauta del catálogo común
    // (issue #1146: la misma línea que el plan, sin inducción en previos); el
    // resto de tipos (psoriasis) quedan como estaban.
    const withPauta = typeof type === 'string' && (
        type.indexOf('plan-') === 0 || type.indexOf('cambio-') === 0
        || type === 'sistemico' || type === 'fame' || type === 'biologico'
    );
    input.placeholder = withPauta ? 'Dosis' : 'Dosis / frecuencia';
    input.disabled = true;

    let viaSelect = null;
    let pautaSelect = null;
    let pautaOtroInput = null;
    let induccionSelect = null;
    if (withPauta) {
        // Vía (issue #1069): las mismas opciones que en Primera visita y
        // Seguimiento; sin fármaco queda deshabilitada y vacía. La vía nunca
        // se infiere: al elegir presentación solo se PROPONE (si la AEMPS da
        // una única vía) y el médico la puede cambiar.
        viaSelect = document.createElement('select');
        viaSelect.classList.add('treatment-via-select');
        viaSelect.setAttribute('data-no-custom-select', 'true');
        viaSelect.setAttribute('aria-label', 'Vía');
        viaSelect.disabled = true;
        ['', 'SC', 'IV', 'Oral', 'IM', 'Otra'].forEach(valor => {
            const option = document.createElement('option');
            option.value = valor;
            option.textContent = valor || 'Vía';
            viaSelect.appendChild(option);
        });

        pautaSelect = document.createElement('select');
        pautaSelect.classList.add('treatment-pauta-select');
        pautaSelect.setAttribute('data-no-custom-select', 'true');
        pautaSelect.setAttribute('aria-label', 'Pauta');
        pautaSelect.disabled = true;

        pautaOtroInput = document.createElement('input');
        pautaOtroInput.type = 'text';
        pautaOtroInput.classList.add('treatment-pauta-otro');
        pautaOtroInput.placeholder = 'Otra pauta';
        pautaOtroInput.hidden = true;

        // «¿Con inducción?» solo en los biológicos del plan y del cambio
        // (issue #1069; los previos no la llevan, #1146): sin rellenar = no
        // consta; nunca se marca «No» por defecto.
        if (type === 'plan-biologico' || type === 'cambio-biologico') {
            induccionSelect = document.createElement('select');
            induccionSelect.classList.add('treatment-induccion-select');
            induccionSelect.setAttribute('data-no-custom-select', 'true');
            induccionSelect.setAttribute('aria-label', '¿Con inducción?');
            induccionSelect.disabled = true;
            [['', '¿Con inducción?'], ['SI', 'Sí'], ['NO', 'No']].forEach(par => {
                const option = document.createElement('option');
                option.value = par[0];
                option.textContent = par[1];
                induccionSelect.appendChild(option);
            });
        }
    }

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.classList.add('remove-treatment-line-btn');
    removeBtn.innerHTML = '<i class="fas fa-minus-circle"></i>';
    removeBtn.title = 'Eliminar';

    removeBtn.addEventListener('click', function () {
        line.remove();
    });

    const controls = document.createElement('div');
    controls.classList.add(improved ? 'treatment-controls-improved' : 'treatment-controls');
    controls.appendChild(select);
    controls.appendChild(input);
    if (viaSelect) controls.appendChild(viaSelect);
    if (pautaSelect) {
        controls.appendChild(pautaSelect);
        controls.appendChild(pautaOtroInput);
    }
    if (induccionSelect) controls.appendChild(induccionSelect);
    controls.appendChild(removeBtn);

    line.appendChild(controls);

    if (typeof HubTools !== 'undefined' && HubTools.ui && typeof HubTools.ui.initDrugAutocomplete === 'function') {
        HubTools.ui.initDrugAutocomplete(line);
    }

    return line;
}

function mostrarContinuar() {
    const btnContinuarTratamiento = document.getElementById('btnContinuarTratamiento');
    const btnCambiarTratamiento = document.getElementById('btnCambiarTratamiento');
    const continuarTratamientoContent = document.getElementById('continuarTratamientoContent');
    const cambiarTratamientoContent = document.getElementById('cambioTratamientoContent');

    if (!continuarTratamientoContent || !cambiarTratamientoContent) return;

    continuarTratamientoContent.classList.remove('conditional-field-hidden');
    continuarTratamientoContent.style.display = 'block';

    cambiarTratamientoContent.classList.add('conditional-field-hidden');
    cambiarTratamientoContent.style.display = 'none';

    if (btnContinuarTratamiento) btnContinuarTratamiento.classList.add('active');
    if (btnCambiarTratamiento) btnCambiarTratamiento.classList.remove('active');

    refreshCollapsibleHeights();
}

function mostrarCambio() {
    const btnContinuarTratamiento = document.getElementById('btnContinuarTratamiento');
    const btnCambiarTratamiento = document.getElementById('btnCambiarTratamiento');
    const continuarTratamientoContent = document.getElementById('continuarTratamientoContent');
    const cambiarTratamientoContent = document.getElementById('cambioTratamientoContent');

    if (!continuarTratamientoContent || !cambiarTratamientoContent) return;

    continuarTratamientoContent.classList.add('conditional-field-hidden');
    continuarTratamientoContent.style.display = 'none';

    cambiarTratamientoContent.classList.remove('conditional-field-hidden');
    cambiarTratamientoContent.style.display = 'block';

    if (btnContinuarTratamiento) btnContinuarTratamiento.classList.remove('active');
    if (btnCambiarTratamiento) btnCambiarTratamiento.classList.add('active');

    refreshCollapsibleHeights();
}

// =====================================
// EXPORTACIÓN Y GUARDADO
// =====================================

function mostrarModalTexto(texto, titulo = 'Contenido Generado', mensaje = '', opciones = null) {
    // T20-02 (#621): extensión OPT-IN — solo la invocación del TXT Reuma pasa
    // `opciones.atestacionTxt`. El resto de consumidores del modal compartido
    // (Solicitud FH, CSV manual) mantienen el contrato de 3 argumentos intacto
    // y nunca reciben controles de la puerta.
    const atestacionTxt = opciones && typeof opciones === 'object' && opciones.atestacionTxt && typeof opciones.atestacionTxt === 'object'
        ? opciones.atestacionTxt
        : null;
    const existing = document.getElementById('textoModalContainer');
    if (existing) {
        existing.remove();
    }

    const modal = document.createElement('div');
    modal.id = 'textoModalContainer';
    modal.className = 'texto-modal';
    // T20-02 (#621 C2): clase OPT-IN del panel solo para el modal de
    // atestación TXT (cuatro acciones) — habilita el ajuste responsivo
    // acotado en style.css. Los modales compartidos de dos acciones
    // (Solicitud FH, CSV manual) no reciben la clase ni cambian de layout.
    modal.innerHTML =         '<div class="texto-modal__backdrop" data-texto-modal-close></div>' +
        '<div class="texto-modal__panel' + (atestacionTxt ? ' texto-modal__panel--atestacion' : '') + '" role="dialog" aria-modal="true" aria-label="' + titulo + '">' +
            '<div class="texto-modal__header">' +
                '<h3 class="texto-modal__title"><i class="fas fa-file-alt"></i> ' + titulo + '</h3>' +
                '<div class="texto-modal__actions">' +
                    '<button id="copyToClipboardModalBtn" type="button" class="texto-modal__btn texto-modal__btn--primary"><i class="fas fa-copy"></i> Copiar</button>' +
                    (atestacionTxt ? '<button id="attestTxtCopiadoBtn" type="button" class="texto-modal__btn texto-modal__btn--secondary"><i class="fas fa-clipboard-check"></i> He copiado el TXT</button>' +
                        '<button id="attestTxtGuardadoBtn" type="button" class="texto-modal__btn texto-modal__btn--secondary"><i class="fas fa-save"></i> He guardado el TXT</button>' : '') +
                    '<button id="closeModalBtn" type="button" class="texto-modal__btn texto-modal__btn--secondary">Cerrar</button>' +
                '</div>' +
            '</div>' +
            '<div class="texto-modal__body">' +
                (mensaje ? '<p class="texto-modal__message">' + mensaje + '</p>' : '') +
                '<textarea id="textoModalTextarea" class="texto-modal__textarea" readonly></textarea>' +
            '</div>' +
        '</div>';

    document.body.appendChild(modal);
    const textarea = document.getElementById('textoModalTextarea');
    textarea.value = texto || '';
    textarea.focus();
    textarea.select();

    const closeModal = () => modal.remove();
    modal.querySelector('[data-texto-modal-close]')?.addEventListener('click', closeModal);
    document.getElementById('closeModalBtn')?.addEventListener('click', closeModal);

    let copyAttemptToken = 0;

    document.getElementById('copyToClipboardModalBtn')?.addEventListener('click', () => {
        const textToCopy = textarea.value;
        const attempt = ++copyAttemptToken;

        const fallbackCopy = () => {
            textarea.focus();
            textarea.select();
            return document.execCommand('copy') === true;
        };

        // Stale in-flight guard: once the attempt is superseded (a newer
        // attempt took the token) or the modal is gone (manual close or
        // replacement), a late rejection must perform NO fallback side effect
        // (no focus/selection steal, no execCommand call) and NO feedback.
        const attemptIsStale = () => attempt !== copyAttemptToken || !modal.isConnected;

        const attemptCopy = () => {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                let writePromise;
                try {
                    writePromise = navigator.clipboard.writeText(textToCopy);
                } catch (error) {
                    console.error('Error al copiar desde el modal:', error);
                    return Promise.resolve(false);
                }
                return writePromise.then(() => true).catch(() => {
                    if (attemptIsStale()) return false;
                    try {
                        return fallbackCopy();
                    } catch (error) {
                        console.error('Error al copiar desde el modal:', error);
                        return false;
                    }
                });
            }
            try {
                return Promise.resolve(fallbackCopy());
            } catch (error) {
                console.error('Error al copiar desde el modal:', error);
                return Promise.resolve(false);
            }
        };

        attemptCopy().then(succeeded => {
            if (attemptIsStale()) return;
            if (succeeded) {
                // T20-02: un éxito real de «Copiar» en un modal invocado por el
                // TXT Reuma autoriza además la puerta efímera mediante el
                // callback del llamador (guardado stale allí). Silencioso: la
                // afirmación veraz #620 ya es el feedback; la autorización
                // nunca genera un segundo toast.
                if (atestacionTxt && typeof atestacionTxt.autorizarAlCopiar === 'function') {
                    try {
                        atestacionTxt.autorizarAlCopiar();
                    } catch (error) {
                        // La puerta sigue cerrada; la verdad de la copia #620 no se altera.
                    }
                }
                if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                    HubTools.utils.mostrarNotificacion('Contenido copiado al portapapeles.', 'success');
                }
                closeModal();
            } else {
                if (typeof HubTools?.utils?.mostrarNotificacion === 'function') {
                    HubTools.utils.mostrarNotificacion('Error al copiar desde el modal.', 'error');
                }
            }
        });
    });

    // T20-02: atestación explícita del profesional («He copiado el TXT» /
    // «He guardado el TXT»). Pulsar uno es una declaración explícita para la
    // puerta TXT→CSV; NUNCA prueba que se haya pegado o guardado en el
    // sistema clínico. La autorización y su notificación («TXT confirmado por
    // el profesional») pertenecen al callback del llamador; un callback stale
    // o fallido deja el modal abierto y silencioso aquí (sin doble toast, sin
    // permiso tardío).
    if (atestacionTxt && typeof atestacionTxt.autorizarAlAtestar === 'function') {
        const atestar = () => {
            let autorizado = false;
            try {
                autorizado = atestacionTxt.autorizarAlAtestar() === true;
            } catch (error) {
                autorizado = false;
            }
            if (autorizado) {
                closeModal();
            }
        };
        document.getElementById('attestTxtCopiadoBtn')?.addEventListener('click', atestar);
        document.getElementById('attestTxtGuardadoBtn')?.addEventListener('click', atestar);
    }
}

// =====================================
// CRITERIOS DIAGNÓSTICOS (PRIMERA VISITA)
// =====================================

function initializeASAS() {
    if (asasInitialized) return;

    const lumbalgia3mesesCheckbox = document.getElementById('lumbalgia3meses');
    const criteriosASASDetail = document.getElementById('criteriosASASDetail');
    const asasCriterios = document.querySelectorAll('.criterio-asas');
    const numCriteriosASAS = document.getElementById('numCriteriosASAS');
    const resultadoASAS = document.getElementById('resultadoASAS');

    if (!lumbalgia3mesesCheckbox || !criteriosASASDetail) return;

    function updateASASLogic() {
        if (lumbalgia3mesesCheckbox.checked) {
            criteriosASASDetail.style.display = 'block';
            void criteriosASASDetail.offsetHeight;
            requestAnimationFrame(() => {
                const contentHeight = criteriosASASDetail.scrollHeight;
                const extraSpace = 100;
                criteriosASASDetail.style.maxHeight = (contentHeight + extraSpace) + "px";
                criteriosASASDetail.style.opacity = '1';
                criteriosASASDetail.style.pointerEvents = 'auto';

                const parentSection = criteriosASASDetail.closest('.collapsible-content');
                if (parentSection && parentSection.style.maxHeight) {
                    requestAnimationFrame(() => {
                        parentSection.style.maxHeight = parentSection.scrollHeight + extraSpace + "px";
                    });
                }
            });
        } else {
            criteriosASASDetail.style.maxHeight = '0px';
            criteriosASASDetail.style.opacity = '0';
            criteriosASASDetail.style.pointerEvents = 'none';
            setTimeout(() => {
                if (criteriosASASDetail.style.maxHeight === '0px') {
                    criteriosASASDetail.style.display = 'none';
                }
            }, 500);
            asasCriterios.forEach(checkbox => checkbox.checked = false);
        }
        updateASASCount();
    }

    function updateASASCount() {
        let checkedCount = 0;
        if (lumbalgia3mesesCheckbox.checked) {
            asasCriterios.forEach(checkbox => {
                if (checkbox.checked) {
                    checkedCount++;
                }
            });
        }
        numCriteriosASAS.textContent = checkedCount;

        if (lumbalgia3mesesCheckbox.checked && checkedCount >= 4) {
            resultadoASAS.textContent = 'Criterios ASAS CUMPLIDOS';
            resultadoASAS.classList.remove('low');
            resultadoASAS.classList.add('high');
        } else if (lumbalgia3mesesCheckbox.checked) {
            resultadoASAS.textContent = 'Criterios ASAS NO CUMPLIDOS (requiere 4)';
            resultadoASAS.classList.remove('high');
            resultadoASAS.classList.add('low');
        } else {
            resultadoASAS.textContent = 'Marcar "¿Lumbalgia > 3 meses?" para evaluar';
            resultadoASAS.classList.remove('high', 'low');
        }
    }

    lumbalgia3mesesCheckbox.addEventListener('change', function () {
        updateASASLogic();
        setTimeout(() => {
            const parentSection = criteriosASASDetail.closest('.collapsible-content');
            if (parentSection && parentSection.style.maxHeight && parentSection.style.maxHeight !== "0px") {
                parentSection.style.maxHeight = parentSection.scrollHeight + "px";
            }
        }, 600);
    });

    asasCriterios.forEach(checkbox => {
        checkbox.addEventListener('change', updateASASCount);
    });

    updateASASCount();
    asasInitialized = true;
}

function initializeCASPAR() {
    if (casparInitialized) return;

    const casparCriterios = document.querySelectorAll('.criterio-caspar');
    const puntuacionCASPAR = document.getElementById('puntuacionCASPAR');
    const resultadoCASPAR = document.getElementById('resultadoCASPAR');

    if (!puntuacionCASPAR || !resultadoCASPAR || casparCriterios.length === 0) return;

    function updateCASPARScore() {
        let totalPuntos = 0;
        casparCriterios.forEach(checkbox => {
            if (checkbox.checked) {
                totalPuntos += parseInt(checkbox.dataset.points);
            }
        });

        puntuacionCASPAR.textContent = totalPuntos;

        if (totalPuntos >= 3) {
            resultadoCASPAR.textContent = 'Cumple criterios CASPAR';
            resultadoCASPAR.classList.remove('high', 'low');
            resultadoCASPAR.classList.add('neutral');
        } else {
            resultadoCASPAR.textContent = 'No cumple criterios CASPAR';
            resultadoCASPAR.classList.remove('high', 'low');
            resultadoCASPAR.classList.add('neutral');
        }

        // Recalcular altura de la sección padre
        setTimeout(() => {
            const parentSection = puntuacionCASPAR.closest('.collapsible-content');
            if (parentSection && parentSection.style.maxHeight && parentSection.style.maxHeight !== "0px") {
                parentSection.style.maxHeight = parentSection.scrollHeight + "px";
            }
        }, 50);
    }

    casparCriterios.forEach(checkbox => {
        checkbox.addEventListener('change', updateCASPARScore);
    });

    updateCASPARScore();
    casparInitialized = true;
}

// C3 #520: sólo el veredicto explícito 'MDA ALCANZADO' (con o sin ✓) produce
// true. 'MDA NO ALCANZADO', 'MDA PENDIENTE', vacío y cualquier texto no
// reconocido fallan cerrado en false: el subcadenero 'ALCANZADO' ya no decide.
// La comparación es exacta sobre el texto canónico (siempre en mayúsculas) que
// renderiza C2 #519; variantes de caja o texto parcial no se reconocen.
function esMdaAlcanzado(texto) {
    var veredicto = String(texto === undefined || texto === null ? '' : texto).trim();
    return veredicto === 'MDA ALCANZADO' || veredicto === 'MDA ALCANZADO ✓';
}

// Issue #942: clasifica el veredicto visible del MDA para el export de
// investigación. Solo un veredicto definitivo produce 'alcanzado'/'no_alcanzado';
// pendiente, vacío, desconocido o parcial quedan 'pendiente' (ausente ≠ NO).
// No cambia esMdaAlcanzado ni el booleano mdaCumple (#520).
function derivarMdaVeredicto(texto) {
    var veredicto = String(texto === undefined || texto === null ? '' : texto).trim();
    if (esMdaAlcanzado(veredicto)) return 'alcanzado';
    return veredicto === 'MDA NO ALCANZADO' ? 'no_alcanzado' : 'pendiente';
}

function recopilarDatosFormulario() {
    // 1. Leer todos los campos simples del formulario
    const idPaciente = document.getElementById('idPaciente').value;
    const nombrePaciente = document.getElementById('nombrePaciente').value;
    const fechaVisita = document.getElementById('fechaVisita').value;
    const sexoPaciente = normalizeSexoPacienteValue(document.getElementById('sexoPaciente').value);
    const fechaNacimiento = document.getElementById('fechaNacimiento')?.value || '';
    const tipoVisita = document.body.dataset.formType || '';

    const profesional = document.getElementById('currentProfessional')?.textContent || 'No especificado';

    const diagnosticoPrimario = document.getElementById('diagnosticoPrimario').value;
    const diagnosticoSecundario = document.getElementById('diagnosticoSecundario').value;
    const codigoConsulta = leerCodigoConsulta();

    const hlaB27Btn = document.querySelector('.hla-btn.active');
    const hlaB27 = hlaB27Btn ? hlaB27Btn.dataset.value : 'no-analizado';

    const frBtn = document.querySelector('.fr-btn.active');
    const fr = frBtn ? frBtn.dataset.value : 'no-analizado';

    const apccBtn = document.querySelector('.apcc-btn.active');
    const apcc = apccBtn ? apccBtn.dataset.value : 'no-analizado';

    const inicioSintomas = document.getElementById('inicioSintomas').value;
    const inicioPsoriasis = document.getElementById('inicioPsoriasis') ? document.getElementById('inicioPsoriasis').value : '';
    const dolorAxial = document.getElementById('dolorAxial').value;
    const rigidezMatutina = document.getElementById('rigidezMatutina').value;
    const duracionRigidez = document.getElementById('duracionRigidez').value;
    const irradiacionNalgas = document.getElementById('irradiacionNalgas').value;
    const clinicaAxialPresente = document.getElementById('clinicaAxialPresente') ? document.getElementById('clinicaAxialPresente').value : '';

    const peso = document.getElementById('peso').value;
    const talla = document.getElementById('talla').value;
    const imc = document.getElementById('imc').value;
    const ta = document.getElementById('ta').value;

    const planSistemicosEntries = collectTreatmentEntries('sistemicoSelect', 'sistemicoDose', 'planSistemicosExtras', 'sistemicoPauta');
    const planFamesEntries = collectTreatmentEntries('fameSelect', 'fameDose', 'planFamesExtras', 'famePauta');
    const planBiologicosEntries = collectTreatmentEntries('biologicoSelect', 'biologicoDose', 'planBiologicosExtras', 'biologicoPauta');

    // Issue #1146: los previos se recogen como el plan (vía y pauta), sin
    // inducción (no hay select), en el mismo formato que las demás líneas.
    const previoSistemicosEntries = collectTreatmentEntries('previoSistemicoSelect', 'previoSistemicoDose', 'sistemicosExtras', 'previoSistemicoPauta');
    const previoFamesEntries = collectTreatmentEntries('previoFameSelect', 'previoFameDose', 'famesExtras', 'previoFamePauta');
    const previoBiologicosEntries = collectTreatmentEntries('previoBiologicoSelect', 'previoBiologicoDose', 'biologicosExtras', 'previoBiologicoPauta');

    const psoriasisSistemicosEntries = collectTreatmentEntries('psoriasisSistemicoSelect', 'psoriasisSistemicoDose', null);
    const psoriasisTopicosEntries = collectTreatmentEntries('psoriasisTopicoSelect', 'psoriasisTopicoDose', 'psoriasisTopicosExtras');
    const psoriasisFototerapiasEntries = collectTreatmentEntries('psoriasisFototerapiaSelect', 'psoriasisFototerapiaDose', 'psoriasisFototerapiasExtras');

    const sistemicoSlot1 = getTreatmentSlot(planSistemicosEntries, 0);
    const fameSlot1 = getTreatmentSlot(planFamesEntries, 0);
    const biologicoSlot1 = getTreatmentSlot(planBiologicosEntries, 0);

    const sistemicoSelect = sistemicoSlot1.farmaco || 'No';
    const sistemicoDose = sistemicoSlot1.dosis || '';
    const fameSelect = fameSlot1.farmaco || 'No';
    const fameDose = fameSlot1.dosis || '';
    const biologicoSelect = biologicoSlot1.farmaco || 'No';
    const biologicoDose = biologicoSlot1.dosis || '';
    const fechaProximaRevision = document.getElementById('fechaProximaRevision')?.value || '';

    const comentariosAdicionales = document.getElementById('comentariosAdicionales')?.value || '';

    const homunculusData = HubTools.homunculus.getHomunculusData();
    const nad = homunculusData.nad;
    const nat = homunculusData.nat;
    const dactilitis = homunculusData.dactilitis;
    const homunculusNadMap = createHomunculusMap(getHomunculusRegions(), nad);
    const homunculusNatMap = createHomunculusMap(getHomunculusRegions(), nat);
    const dactilitisMap = createHomunculusMap(getHomunculusDactylitisRegions(), dactilitis);

    const tratamientoActualEditable = document.getElementById('tratamientoActualEditable')?.value || '';
    const tratamientoActualReadonly = document.getElementById('tratamientoActual')?.value || '';
    const tratamientoActual = tratamientoActualEditable || tratamientoActualReadonly || '';
    const fechaInicioTratamiento = document.getElementById('fechaInicioTratamiento')?.value || '';

    const evaGlobal = document.getElementById('evaGlobal')?.value || '';
    const evaDolor = document.getElementById('evaDolor')?.value || '';
    const evaFatiga = document.getElementById('evaFatiga')?.value || '';
    const rigidezMatutinaMin = document.getElementById('rigidezMatutinaMin')?.value || '';
    const dolorNocturno = document.getElementById('dolorNocturno')?.checked ? 'SI' : 'NO';

    const pcr = document.getElementById('pcrValue')?.value || '';
    const pcrUnit = document.getElementById('pcrUnit')?.value || '';
    const vsg = document.getElementById('vsgValue')?.value || '';
    const colesterolTotal = document.getElementById('colesterolTotal')?.value || '';
    const trigliceridos = document.getElementById('trigliceridos')?.value || '';
    const otrosHallazgosAnalitica = document.getElementById('otrosHallazgosAnalitica')?.value || '';
    const hallazgosRadiografia = document.getElementById('hallazgosRadiografia')?.value || '';
    const hallazgosRMN = document.getElementById('hallazgosRMN')?.value || '';

    const basdaiP1 = document.getElementById('basdaiP1')?.value || '';
    const basdaiP2 = document.getElementById('basdaiP2')?.value || '';
    const basdaiP3 = document.getElementById('basdaiP3')?.value || '';
    const basdaiP4 = document.getElementById('basdaiP4')?.value || '';
    const basdaiP5 = document.getElementById('basdaiP5')?.value || '';
    const basdaiP6 = document.getElementById('basdaiP6')?.value || '';
    const basdaiResult = document.getElementById('basdaiResult')?.value || '';
    const basfiP1 = document.getElementById('basfiP1')?.value || '';
    const basfiP2 = document.getElementById('basfiP2')?.value || '';
    const basfiP3 = document.getElementById('basfiP3')?.value || '';
    const basfiP4 = document.getElementById('basfiP4')?.value || '';
    const basfiP5 = document.getElementById('basfiP5')?.value || '';
    const basfiP6 = document.getElementById('basfiP6')?.value || '';
    const basfiP7 = document.getElementById('basfiP7')?.value || '';
    const basfiP8 = document.getElementById('basfiP8')?.value || '';
    const basfiP9 = document.getElementById('basfiP9')?.value || '';
    const basfiP10 = document.getElementById('basfiP10')?.value || '';
    const basfiResult = document.getElementById('basfiResult')?.value || '';

    const asdasDolorEspalda = document.getElementById('asdasDolorEspalda')?.value || '';
    const asdasDuracionRigidez = document.getElementById('asdasDuracionRigidez')?.value || '';
    const asdasEvaGlobal = document.getElementById('asdasEvaGlobal')?.value || '';
    const asdasCrpResult = document.getElementById('asdasCrpResult')?.value || '';
    const asdasEsrResult = document.getElementById('asdasEsrResult')?.value || '';

    const schober = document.getElementById('schober')?.value || '';
    const rotacionCervical = document.getElementById('rotacionCervical')?.value || '';
    const distanciaOP = document.getElementById('distanciaOP')?.value || '';
    const distanciaTP = document.getElementById('distanciaTP')?.value || '';
    const expansionToracica = document.getElementById('expansionToracica')?.value || '';
    const distanciaIntermaleolar = document.getElementById('distanciaIntermaleolar')?.value || '';

    const continuarBtn = document.getElementById('btnContinuarTratamiento');
    const cambiarBtn = document.getElementById('btnCambiarTratamiento');
    let decisionTerapeutica = (continuarBtn || cambiarBtn) ? 'continuar' : '';
    if (continuarBtn || cambiarBtn) {
        const continuarActivo = continuarBtn?.classList.contains('active');
        const cambiarActivo = cambiarBtn?.classList.contains('active');
        if (cambiarActivo && !continuarActivo) {
            decisionTerapeutica = 'cambiar';
        }
    }
    const tratamientoData = {
        continuar: {
            adherencia: document.getElementById('adherencia')?.value || '',
            ajusteTerapeutico: document.getElementById('ajusteTerapeutico')?.value || ''
        },
        cambio: {
            motivoCambio: document.getElementById('motivoCambio')?.value || '',
            efectosAdversos: document.getElementById('efectosAdversos')?.checked || false,
            descripcionEfectos: document.getElementById('descripcionEfectos')?.value || '',
            sistemicos: {
                farmaco: document.getElementById('cambioSistemicoSelect')?.value || '',
                dosis: document.getElementById('cambioSistemicoDose')?.value || ''
            },
            fames: {
                farmaco: document.getElementById('cambioFameSelect')?.value || '',
                dosis: document.getElementById('cambioFameDose')?.value || ''
            },
            biologicos: {
                farmaco: document.getElementById('cambioBiologicoSelect')?.value || '',
                dosis: document.getElementById('cambioBiologicoDose')?.value || ''
            }
        }
    };

    const bloqueSelector = (bloque) => `[data-nx-bloque="${bloque}"] `;
    // Casilla oculta por patología (style display:none) = no se ofreció: undefined (ausente ≠ NO, #1062).
    const chipBloque = (bloque, valor) => {
        const btn = document.querySelector(`${bloqueSelector(bloque)}.toggle-btn[data-value="${valor}"]`);
        if (!btn || btn.style.display === 'none') return undefined;
        return btn.classList.contains('active') ? 'SI' : 'NO';
    };
    const afectacionPsoriasis = {
        'cuero-cabelludo': chipBloque('afectacionPsoriasis', 'cuero-cabelludo'),
        'ungueal': chipBloque('afectacionPsoriasis', 'ungueal'),
        'extensora': chipBloque('afectacionPsoriasis', 'extensora'),
        'pliegues': chipBloque('afectacionPsoriasis', 'pliegues'),
        'palmoplantar': chipBloque('afectacionPsoriasis', 'palmoplantar')
    };

    const extraArticular = {
        'digestiva': chipBloque('extraArticular', 'digestiva'),
        'uveitis': chipBloque('extraArticular', 'uveitis'),
        'psoriasis': chipBloque('extraArticular', 'psoriasis')
    };

    const comorbilidad = {
        'hta': chipBloque('comorbilidad', 'hta'),
        'dm': chipBloque('comorbilidad', 'dm'),
        'dlp': chipBloque('comorbilidad', 'dlp'),
        'ecv': chipBloque('comorbilidad', 'ecv'),
        'gastritis': chipBloque('comorbilidad', 'gastritis'),
        'obesidad': chipBloque('comorbilidad', 'obesidad'),
        'osteoporosis': chipBloque('comorbilidad', 'osteoporosis'),
        'gota': chipBloque('comorbilidad', 'gota'),
        'hidradenitis': chipBloque('comorbilidad', 'hidradenitis'),
        'esteatosis': chipBloque('comorbilidad', 'esteatosis')
    };

    const antecedentesFamiliares = {
        'psoriasis': chipBloque('antecedentesFamiliares', 'psoriasis'),
        'artritis': chipBloque('antecedentesFamiliares', 'artritis'),
        'eii': chipBloque('antecedentesFamiliares', 'eii'),
        'uveitis': chipBloque('antecedentesFamiliares', 'uveitis')
    };

    const tabacoCheckbox = document.querySelector(bloqueSelector('toxicos') + 'input[name="toxico"][value="tabaco"]');
    const tabacoDesc = document.getElementById('tabacoDesc')?.value || '';
    const alcoholCheckbox = document.querySelector(bloqueSelector('toxicos') + 'input[name="toxico"][value="alcohol"]');
    const alcoholDesc = document.getElementById('alcoholDesc')?.value || '';
    const drogasCheckbox = document.querySelector(bloqueSelector('toxicos') + 'input[name="toxico"][value="drogas"]');
    const drogasDesc = document.getElementById('drogasDesc')?.value || '';

    const toxicos = {
        'tabaco': tabacoCheckbox?.checked ? 'SI' : 'NO',
        'tabaco_desc': tabacoDesc,
        'alcohol': alcoholCheckbox?.checked ? 'SI' : 'NO',
        'alcohol_desc': alcoholDesc,
        'drogas': drogasCheckbox?.checked ? 'SI' : 'NO',
        'drogas_desc': drogasDesc
    };

    const entesitisOptions = [
        'aquiles-der', 'fascia-der', 'epicondilo-lat-der', 'epicondilo-med-der', 'trocanter-der',
        'aquiles-izq', 'fascia-izq', 'epicondilo-lat-izq', 'epicondilo-med-izq', 'trocanter-izq'
    ];
    const entesitis = {};
    entesitisOptions.forEach(opcion => {
        entesitis[opcion] = document.querySelector(`${bloqueSelector('entesitis')}input[name="entesitis"][value="${opcion}"]`)?.checked ? 'SI' : 'NO';
    });
    const otrasEntesitis = document.getElementById('otrasEntesitis')?.value || '';

    // Bloques «Ninguna»/«Sin hallazgos» (#1062 tramo 2)
    const ninguna = {
        afectacionPsoriasis: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('afectacionPsoriasis') : '',
        extraArticular: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('extraArticular') : '',
        comorbilidad: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('comorbilidad') : '',
        antecedentesFamiliares: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('antecedentesFamiliares') : '',
        toxicos: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('toxicos') : '',
        entesitis: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('entesitis') : '',
        lei: document.getElementById('diagnosticoPrimario')?.value === 'aps' && window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('lei') : '',
        sledai: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('sledai') : '',
        extraArticularAR: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('extraArticularAR') : ''
    };

    // --- AR-specific data ---
    const anaBtn = document.querySelector('.ana-btn.active');
    const ana = anaBtn ? anaBtn.dataset.value : 'no-analizado';

    const das28CrpResult = document.getElementById('das28CrpResult')?.value || '';
    const das28EsrResult = document.getElementById('das28EsrResult')?.value || '';
    const cdaiResult = document.getElementById('cdaiResult')?.value || '';
    const sdaiResult = document.getElementById('sdaiResult')?.value || '';
    const evaMedico = document.getElementById('evaMedico')?.value || '';

    // ACR/EULAR criteria
    const acrArticulaciones = document.getElementById('acrArticulaciones')?.value || '';
    const acrSerologia = document.getElementById('acrSerologia')?.value || '';
    const acrReactantes = document.getElementById('acrReactantes')?.value || '';
    const acrDuracion = document.getElementById('acrDuracion')?.value || '';
    // #1083: total y texto solo existen si los cuatro criterios están elegidos (un 0 explícito sí es dato).
    const acrElegido = [acrArticulaciones, acrSerologia, acrReactantes, acrDuracion].every((v) => v !== '');
    const acrTotalResult = acrElegido ? (document.getElementById('puntuacionACREULAR')?.textContent || '').trim() : '';
    const acrResultadoTexto = acrElegido ? (document.getElementById('resultadoACREULAR')?.textContent || '').trim() : '';

    // AR clinical sections
    const rigidezMatutinaAR = document.getElementById('rigidezMatutinaAR')?.value || '';
    const nodulosReumatoideos = document.getElementById('nodulosReumatoideos')?.checked ? 'SI' : 'NO';
    const nodulosLocalizacionTexto = document.getElementById('nodulosLocalizacionTexto')?.value || '';
    const erosionesRadiologicas = document.getElementById('erosionesRadiologicas')?.checked ? 'SI' : 'NO';
    const erosionesDescripcionTexto = document.getElementById('erosionesDescripcionTexto')?.value || '';
    const sequedadOcular = document.getElementById('sequedadOcular')?.checked ? 'SI' : 'NO';
    const sequedadOral = document.getElementById('sequedadOral')?.checked ? 'SI' : 'NO';

    // Manifestaciones extraarticulares AR
    const extraArticularAR = {};
    document.querySelectorAll('[data-nx-bloque="extraArticularAR"] .extraarticular-ar').forEach(cb => {
        extraArticularAR[cb.dataset.tipo] = cb.checked ? 'SI' : 'NO';
    });

    // MDHAQ (RAPID3)
    const mdhaqData = {};
    ['mdhaqA', 'mdhaqB', 'mdhaqC', 'mdhaqD', 'mdhaqE', 'mdhaqF', 'mdhaqG', 'mdhaqH', 'mdhaqI', 'mdhaqJ'].forEach(id => {
        mdhaqData[id] = document.getElementById(id)?.value || '';
    });
    const rapid3Funcion = textoRapid3('rapid3Funcion');
    const rapid3Dolor = textoRapid3('rapid3Dolor');
    const rapid3Global = textoRapid3('rapid3Global');
    const rapid3Total = textoRapid3('rapid3Total');
    const rapid3Categoria = textoRapid3('rapid3Categoria');

    const das28NAD = document.getElementById('das28NAD')?.value || '';
    const das28NAT = document.getElementById('das28NAT')?.value || '';

    const pasiScore = document.getElementById('pasiValue')?.value || '';
    const bsaPercentage = document.getElementById('bsaValue')?.value || '';
    const psoriasisDescripcion = document.getElementById('psoriasisDescripcion')?.value || '';
    const dapsaResult = document.getElementById('dapsaResult')?.value || '';
    const dapsaCategoria = document.getElementById('dapsaCategoria')?.textContent || '';
    const dapsaNAD68 = document.getElementById('dapsaNAD68')?.value || '';
    const dapsaNAT66 = document.getElementById('dapsaNAT66')?.value || '';
    const dapsaEvaDolorPaciente = document.getElementById('dapsaEvaDolorPaciente')?.value || '';
    const dapsaEvaGlobalPaciente = document.getElementById('dapsaEvaGlobalPaciente')?.value || '';
    const dapsaPCR = document.getElementById('dapsaPCR')?.value || '';

    const haqVestirse = document.querySelector('.haq-score[data-category="1"]')?.value || '';
    const haqLevantarse = document.querySelector('.haq-score[data-category="2"]')?.value || '';
    const haqComer = document.querySelector('.haq-score[data-category="3"]')?.value || '';
    const haqCaminar = document.querySelector('.haq-score[data-category="4"]')?.value || '';
    const haqHigiene = document.querySelector('.haq-score[data-category="5"]')?.value || '';
    const haqAlcanzar = document.querySelector('.haq-score[data-category="6"]')?.value || '';
    const haqAgarrar = document.querySelector('.haq-score[data-category="7"]')?.value || '';
    const haqActividades = document.querySelector('.haq-score[data-category="8"]')?.value || '';
    const haqTotal = document.getElementById('haqTotal')?.textContent || '';

    const aplicaLei = document.getElementById('diagnosticoPrimario')?.value === 'aps';
    const leiBySite = {};
    document.querySelectorAll('.lei-point').forEach(cb => {
        const key = cb.dataset.site || cb.value || '';
        if (key) {
            leiBySite[key] = cb.checked ? 'SI' : 'NO';
        }
    });
    const leiEpicondiloLatDer = aplicaLei ? normalizarEstado(leiBySite['epicondilo-lat-der'], 'NO') : '';
    const leiEpicondiloLatIzq = aplicaLei ? normalizarEstado(leiBySite['epicondilo-lat-izq'], 'NO') : '';
    const leiEpicondiloMedDer = aplicaLei ? normalizarEstado(leiBySite['condilo-med-der'], 'NO') : '';
    const leiEpicondiloMedIzq = aplicaLei ? normalizarEstado(leiBySite['condilo-med-izq'], 'NO') : '';
    const leiAquilesDer = aplicaLei ? normalizarEstado(leiBySite['aquiles-der'], 'NO') : '';
    const leiAquilesIzq = aplicaLei ? normalizarEstado(leiBySite['aquiles-izq'], 'NO') : '';
    const leiLeido = aplicaLei ? document.getElementById('leiTotal')?.textContent || '' : '';
    const leiScore = /^[0-6]$/.test(leiLeido) ? leiLeido : '';

    const mdaNAT = document.getElementById('mdaNAT')?.textContent || '';
    const mdaNAD = document.getElementById('mdaNAD')?.textContent || '';
    const mdaPASI = document.getElementById('mdaPsoriasis')?.textContent || '';
    const mdaDolor = document.getElementById('mdaEvaDolor')?.textContent || '';
    const mdaGlobal = document.getElementById('mdaEvaGlobal')?.textContent || '';
    const mdaHAQ = document.getElementById('mdaHAQ')?.textContent || '';
    const mdaEntesitis = aplicaLei ? document.getElementById('mdaLEI')?.textContent || '' : '';
    const mdaCumple = esMdaAlcanzado(document.getElementById('mdaResultadoFinal')?.textContent);
    const mdaVeredicto = derivarMdaVeredicto(document.getElementById('mdaResultadoFinal')?.textContent);
    const mdaCriteriosCumplidos = String(document.getElementById('mdaCumplidos')?.textContent || '').trim();

    const maniobrasSacroiliacas = document.getElementById('maniobrasSacroiliacas')?.value || '';
    const comentariosSacroiliacas = document.getElementById('comentariosSacroiliacas')?.value || '';
    const asasLumbalgia3Meses = document.getElementById('lumbalgia3meses')?.checked ? 'SI' : 'NO';
    const asasCriteriosCumplidos = document.getElementById('numCriteriosASAS')?.textContent || '';
    // Sin «lumbalgia > 3 meses» la pantalla enseña una ayuda, no un resultado (#1160).
    const asasResultado = asasLumbalgia3Meses === 'SI' ? (document.getElementById('resultadoASAS')?.textContent || '') : '';
    const casparPuntuacion = document.getElementById('puntuacionCASPAR')?.textContent || '';
    const casparResultado = document.getElementById('resultadoCASPAR')?.textContent || '';

    // === Campos LES ===
    const sledaiResult = document.getElementById('sledaiResult')?.value || '';
    const sledai2kResult = document.getElementById('sledai2kResult')?.value || '';
    const sliccAcrSdi = document.getElementById('sliccAcrSdi')?.value || '';
    const dosisPrednisona = document.getElementById('dosisPrednisona')?.value || '';
    const broteActual = document.getElementById('broteActual')?.value || '';
    const tipoBrote = document.getElementById('tipoBrote')?.value || '';
    const actividadGlobalMedico = document.getElementById('actividadGlobalMedico')?.value || '';
    const actividadGlobalPaciente = document.getElementById('actividadGlobalPaciente')?.value || '';
    // Manifestaciones LES
    const lesCutaneo = document.getElementById('lesCutaneo')?.checked ? 'SI' : 'NO';
    const lesArticular = document.getElementById('lesArticular')?.checked ? 'SI' : 'NO';
    const lesRenal = document.getElementById('lesRenal')?.checked ? 'SI' : 'NO';
    const lesNeurologico = document.getElementById('lesNeurologico')?.checked ? 'SI' : 'NO';
    const lesHematologico = document.getElementById('lesHematologico')?.checked ? 'SI' : 'NO';
    const lesSeroso = document.getElementById('lesSeroso')?.checked ? 'SI' : 'NO';
    const lesCardiopulmonar = document.getElementById('lesCardiopulmonar')?.checked ? 'SI' : 'NO';
    const lesVascular = document.getElementById('lesVascular')?.checked ? 'SI' : 'NO';
    const lesOcular = document.getElementById('lesOcular')?.checked ? 'SI' : 'NO';
    const lesOtros = document.getElementById('lesOtros')?.checked ? 'SI' : 'NO';
    const lesManifestacionesDescripcion = document.getElementById('lesManifestacionesDescripcion')?.value || '';
    // Inmunología LES
    const anaLes = document.getElementById('anaLes')?.value || '';
    const antiDnaLes = document.getElementById('antiDnaLes')?.value || '';
    const antiSmLes = document.getElementById('antiSmLes')?.value || '';
    const antiRoLes = document.getElementById('antiRoLes')?.value || '';
    const antiLaLes = document.getElementById('antiLaLes')?.value || '';
    const complementoC3 = document.getElementById('complementoC3')?.value || '';
    const complementoC4 = document.getElementById('complementoC4')?.value || '';
    const proteinuriaLes = document.getElementById('proteinuriaLes')?.value || '';
    const sedimentoUrinarioLes = document.getElementById('sedimentoUrinarioLes')?.value || '';
    const creatininaLes = document.getElementById('creatininaLes')?.value || '';
    const pcrLes = document.getElementById('pcrLes')?.value || '';
    const vsgLes = document.getElementById('vsgLes')?.value || '';
    const hemogramaAlteracionesLes = document.getElementById('hemogramaAlteracionesLes')?.value || '';
    const otrosHallazgosAnaliticaLes = document.getElementById('otrosHallazgosAnaliticaLes')?.value || '';
    // PROs LES
    const evaDolorLes = document.getElementById('evaDolorLes')?.value || '';
    const evaFatigaLes = document.getElementById('evaFatigaLes')?.value || '';
    const evaGlobalLes = document.getElementById('evaGlobalLes')?.value || '';
    const calidadVidaComentarioLes = document.getElementById('calidadVidaComentarioLes')?.value || '';

    // === Campos Sjögren ===
    const esspriSequedad = document.getElementById('esspriSequedad')?.value || '';
    const esspriFatiga = document.getElementById('esspriFatiga')?.value || '';
    const esspriDolor = document.getElementById('esspriDolor')?.value || '';
    const esspriResult = document.getElementById('esspriResult')?.value || '';
    const essdaiResult = document.getElementById('essdaiResult')?.value || '';
    const evaSequedadOral = document.getElementById('evaSequedadOral')?.value || '';
    const evaSequedadOcular = document.getElementById('evaSequedadOcular')?.value || '';
    const evaFatigaSjogren = document.getElementById('evaFatigaSjogren')?.value || '';
    const evaDolorSjogren = document.getElementById('evaDolorSjogren')?.value || '';
    const evaGlobalSjogren = document.getElementById('evaGlobalSjogren')?.value || '';
    // Manifestaciones Sjögren
    const sjogrenOcular = document.getElementById('sjogrenOcular')?.checked ? 'SI' : 'NO';
    const sjogrenOral = document.getElementById('sjogrenOral')?.checked ? 'SI' : 'NO';
    const sjogrenGlandular = document.getElementById('sjogrenGlandular')?.checked ? 'SI' : 'NO';
    const sjogrenArticular = document.getElementById('sjogrenArticular')?.checked ? 'SI' : 'NO';
    const sjogrenCutaneo = document.getElementById('sjogrenCutaneo')?.checked ? 'SI' : 'NO';
    const sjogrenPulmonar = document.getElementById('sjogrenPulmonar')?.checked ? 'SI' : 'NO';
    const sjogrenRenal = document.getElementById('sjogrenRenal')?.checked ? 'SI' : 'NO';
    const sjogrenNeurologico = document.getElementById('sjogrenNeurologico')?.checked ? 'SI' : 'NO';
    const sjogrenHematologico = document.getElementById('sjogrenHematologico')?.checked ? 'SI' : 'NO';
    const sjogrenLinfomaRiesgo = document.getElementById('sjogrenLinfomaRiesgo')?.checked ? 'SI' : 'NO';
    const sjogrenManifestacionesDescripcion = document.getElementById('sjogrenManifestacionesDescripcion')?.value || '';
    // Pruebas / Inmunología Sjögren
    const anaSjogren = document.getElementById('anaSjogren')?.value || '';
    const frSjogren = document.getElementById('frSjogren')?.value || '';
    const antiRoSjogren = document.getElementById('antiRoSjogren')?.value || '';
    const antiLaSjogren = document.getElementById('antiLaSjogren')?.value || '';
    const complementoC3Sjogren = document.getElementById('complementoC3Sjogren')?.value || '';
    const complementoC4Sjogren = document.getElementById('complementoC4Sjogren')?.value || '';
    const crioglobulinasSjogren = document.getElementById('crioglobulinasSjogren')?.value || '';
    const proteinogramaSjogren = document.getElementById('proteinogramaSjogren')?.value || '';
    const biopsiaGlandulaSalival = document.getElementById('biopsiaGlandulaSalival')?.value || '';
    const testSchirmer = document.getElementById('testSchirmer')?.value || '';
    const tincionOcular = document.getElementById('tincionOcular')?.value || '';
    const flujoSalival = document.getElementById('flujoSalival')?.value || '';
    const ecografiaGlandular = document.getElementById('ecografiaGlandular')?.value || '';
    const pcrSjogren = document.getElementById('pcrSjogren')?.value || '';
    const vsgSjogren = document.getElementById('vsgSjogren')?.value || '';
    const otrosHallazgosAnaliticaSjogren = document.getElementById('otrosHallazgosAnaliticaSjogren')?.value || '';
    // Tratamiento Sjögren
    const tratSintomaticoSequedad = document.getElementById('tratSintomaticoSequedad')?.value || '';
    const tratSintomaticoSequedadDosis = document.getElementById('tratSintomaticoSequedadDosis')?.value || '';
    const tratInmunomodulador = document.getElementById('tratInmunomodulador')?.value || '';
    const tratInmunomoduladorDosis = document.getElementById('tratInmunomoduladorDosis')?.value || '';
    const lesTraceabilityFields = collectLesTraceabilityFields();
    const sjogrenTraceabilityFields = collectSjogrenTraceabilityFields();
    const prebiologicFields = collectPrebiologicFields();

    // #1062 (tramo 2c): criterios sueltos, ayudas HAQ y controles que no llegaban al Excel.
    const criteriosASAS = [...document.querySelectorAll('.criterio-asas')]
        .filter((cb) => cb.checked)
        .map((cb) => cb.value);
    const criteriosCASPAR = [...document.querySelectorAll('.criterio-caspar')]
        .map((cb, indice) => (cb.checked ? indice + 1 : null))
        .filter((posicion) => posicion !== null);
    const haqAyudas = [...document.querySelectorAll('.haq-aid')]
        .filter((cb) => cb.checked)
        .map((cb) => cb.dataset.category || '');
    const flexionCervical = document.getElementById('flexionCervical')?.value || '';
    const apofisalgia = document.querySelector('input[name="apofisalgia"]')?.checked ? 'SI' : '';
    const hallazgosPielOjos = document.getElementById('hallazgosPielOjos')?.value || '';
    const otrasExploraciones = document.getElementById('otrasExploraciones')?.value || '';
    const descripcionDolorPeriferico = document.getElementById('descripcionDolorPeriferico')?.value || '';

    const datosCompletos = {
        idPaciente, nombrePaciente, fechaVisita, sexoPaciente, fechaNacimiento, tipoVisita, profesional,
        diagnosticoPrimario, diagnosticoSecundario, codigoConsulta,
        hlaB27: normalizarEstado(hlaB27),
        fr: normalizarEstado(fr),
        apcc: normalizarEstado(apcc),
        ana: normalizarEstado(ana),
        inicioSintomas, inicioPsoriasis, dolorAxial, rigidezMatutina, duracionRigidez, irradiacionNalgas, clinicaAxialPresente,
        nad, nat, dactilitis, homunculusNadMap, homunculusNatMap, dactilitisMap,
        peso, talla, imc, ta,
        sistemicoSelect, sistemicoDose, fameSelect, fameDose, biologicoSelect, biologicoDose,
        tratamientoActual, fechaInicioTratamiento, fechaProximaRevision,
        evaGlobal, evaDolor, evaFatiga, rigidezMatutinaMin, dolorNocturno,
        pcr, pcrUnit, vsg, colesterolTotal, trigliceridos, otrosHallazgosAnalitica, hallazgosRadiografia, hallazgosRMN,
        basdaiP1, basdaiP2, basdaiP3, basdaiP4, basdaiP5, basdaiP6, basdaiResult,
        basfiP1, basfiP2, basfiP3, basfiP4, basfiP5, basfiP6, basfiP7, basfiP8, basfiP9, basfiP10, basfiResult,
        asdasDolorEspalda, asdasDuracionRigidez, asdasEvaGlobal, asdasCrpResult, asdasEsrResult,
        das28NAD, das28NAT, das28CrpResult, das28EsrResult, cdaiResult, sdaiResult, evaMedico,
        acrArticulaciones, acrSerologia, acrReactantes, acrDuracion, acrTotalResult, acrResultadoTexto,
        rigidezMatutinaAR, nodulosReumatoideos, nodulosLocalizacionTexto,
        erosionesRadiologicas, erosionesDescripcionTexto,
        sequedadOcular, sequedadOral, extraArticularAR,
        mdhaqData, rapid3Funcion, rapid3Dolor, rapid3Global, rapid3Total, rapid3Categoria,
        schober, rotacionCervical, distanciaOP, distanciaTP, expansionToracica, distanciaIntermaleolar,
        decisionTerapeutica, tratamientoData,
        afectacionPsoriasis, extraArticular, comorbilidad, antecedentesFamiliares, toxicos, entesitis, otrasEntesitis, ninguna,
        pasiScore, bsaPercentage, psoriasisDescripcion,
        haqVestirse, haqLevantarse, haqComer, haqCaminar, haqHigiene, haqAlcanzar, haqAgarrar, haqActividades, haqTotal,
        leiEpicondiloLatIzq, leiEpicondiloLatDer, leiEpicondiloMedIzq, leiEpicondiloMedDer, leiAquilesIzq, leiAquilesDer, leiScore,
        mdaNAT, mdaNAD, mdaPASI, mdaDolor, mdaGlobal, mdaHAQ, mdaEntesitis, mdaCumple,
        mdaVeredicto, mdaCriteriosCumplidos,
        dapsaResult, dapsaCategoria, dapsaNAD68, dapsaNAT66,
        dapsaEvaDolorPaciente, dapsaEvaGlobalPaciente, dapsaPCR,
        planSistemicosEntries, planFamesEntries, planBiologicosEntries,
        previoSistemicosEntries, previoFamesEntries, previoBiologicosEntries,
        psoriasisSistemicosEntries,
        maniobrasSacroiliacas, comentariosSacroiliacas,
        asasLumbalgia3Meses, asasCriteriosCumplidos, asasResultado,
        casparPuntuacion, casparResultado,
        // #1062 (tramo 2c)
        criteriosASAS, criteriosCASPAR, haqAyudas,
        psoriasisTopicosEntries, psoriasisFototerapiasEntries,
        flexionCervical, apofisalgia, hallazgosPielOjos, otrasExploraciones, descripcionDolorPeriferico,
        // LES
        sledaiResult, sledai2kResult, sliccAcrSdi, dosisPrednisona, broteActual, tipoBrote,
        actividadGlobalMedico, actividadGlobalPaciente,
        lesCutaneo, lesArticular, lesRenal, lesNeurologico, lesHematologico, lesSeroso,
        lesCardiopulmonar, lesVascular, lesOcular, lesOtros, lesManifestacionesDescripcion,
        anaLes, antiDnaLes, antiSmLes, antiRoLes, antiLaLes,
        complementoC3, complementoC4, proteinuriaLes, sedimentoUrinarioLes,
        creatininaLes, pcrLes, vsgLes, hemogramaAlteracionesLes, otrosHallazgosAnaliticaLes,
        evaDolorLes, evaFatigaLes, evaGlobalLes, calidadVidaComentarioLes,
        // Sjögren
        esspriSequedad, esspriFatiga, esspriDolor, esspriResult,
        essdaiResult,
        evaSequedadOral, evaSequedadOcular, evaFatigaSjogren, evaDolorSjogren, evaGlobalSjogren,
        sjogrenOcular, sjogrenOral, sjogrenGlandular, sjogrenArticular, sjogrenCutaneo,
        sjogrenPulmonar, sjogrenRenal, sjogrenNeurologico, sjogrenHematologico, sjogrenLinfomaRiesgo,
        sjogrenManifestacionesDescripcion,
        anaSjogren, frSjogren, antiRoSjogren, antiLaSjogren,
        complementoC3Sjogren, complementoC4Sjogren,
        crioglobulinasSjogren, proteinogramaSjogren,
        biopsiaGlandulaSalival, testSchirmer, tincionOcular, flujoSalival, ecografiaGlandular,
        pcrSjogren, vsgSjogren, otrosHallazgosAnaliticaSjogren,
        tratSintomaticoSequedad, tratSintomaticoSequedadDosis,
        tratInmunomodulador, tratInmunomoduladorDosis,
        ...lesTraceabilityFields,
        ...sjogrenTraceabilityFields,
        ...prebiologicFields,
        comentariosAdicionales
    };

    return datosCompletos;
}

function normalizeSexoPacienteValue(value) {
    const normalized = (value || '').toString().trim().toLowerCase();
    if (!normalized) return '';
    if (normalized === 'hombre' || normalized === 'masculino') return 'Hombre';
    if (normalized === 'mujer' || normalized === 'femenino') return 'Mujer';
    if (normalized === 'otro') return 'Otro';
    return value;
}

// =====================================
// FUNCIÓN: prefillSeguimientoForm
// =====================================
/**
 * Pre-rellena el formulario de seguimiento con datos de visitas anteriores del paciente
 * @param {Object} visitData - Datos de la última visita del paciente desde HubTools.data
 * @param {string} visitData.idPaciente - ID del paciente (e.g. "ESP-2023-001")
 * @param {string} visitData.nombrePaciente - Nombre completo del paciente
 * @param {string} visitData.diagnosticoPrimario - Diagnóstico primario ("espa", "aps")
 * @param {string} visitData.diagnosticoSecundario - Diagnóstico secundario (opcional)
 * @param {string} visitData.hlaB27 - Estado HLA-B27 ("positivo", "negativo", "no-analizado")
 * @param {string} visitData.fr - Factor reumatoide
 * @param {string} visitData.apcc - Anti-CCP
 * @param {Array} visitData.comorbilidades - Array de comorbilidades activas
 * @param {Array} visitData.manifestacionesExtra - Array de manifestaciones extra-articulares
 * @param {string} visitData.tratamientoActual - Descripción del tratamiento actual
 * @param {string} visitData.fechaInicioTratamiento - Fecha de inicio del tratamiento actual
 */
function prefillSeguimientoForm(visitData) {
    if (!visitData) {
        console.warn('⚠️ prefillSeguimientoForm: No se proporcionaron datos para pre-llenar');
        return;
    }

    debugLog('🔄 Pre-llenando formulario de seguimiento con datos:', visitData);

    // 1. IDENTIFICACIÓN DEL PACIENTE (campos readonly)
    if (visitData.idPaciente) {
        const idInput = document.getElementById('idPaciente');
        if (idInput) {
            idInput.value = visitData.idPaciente;
            idInput.setAttribute('readonly', 'readonly');
        }
    }

    if (visitData.nombrePaciente) {
        const nombreInput = document.getElementById('nombrePaciente');
        if (nombreInput) {
            nombreInput.value = visitData.nombrePaciente;
            nombreInput.setAttribute('readonly', 'readonly');
        }
    }

    // 1b. ESTADO PREBIOLÓGICO POR BLOQUES (#445)
    // Restauración SOLO de estados explícitos válidos del contrato; sin
    // inferencia desde detalle legacy y sin sobrescribir valores existentes.
    if (typeof HubTools !== 'undefined' && HubTools.prebiologic && typeof HubTools.prebiologic.normalizeBlockState === 'function') {
        ['estadoPrebiologicoAnalitica', 'estadoPrebiologicoMedicinaPreventiva'].forEach(fieldId => {
            const normalized = HubTools.prebiologic.normalizeBlockState(visitData[fieldId]);
            if (!normalized) return;
            const select = document.getElementById(fieldId);
            if (select && !select.value) {
                select.value = normalized;
            }
        });
    }

    // 2. DIAGNÓSTICO Y ADAPTACIÓN DEL FORMULARIO
    if (visitData.diagnosticoPrimario) {
        const diagnosticoSelect = document.getElementById('diagnosticoPrimario');
        if (diagnosticoSelect) {
            diagnosticoSelect.value = visitData.diagnosticoPrimario;
            // Adaptar formulario según patología
            adaptarFormulario(visitData.diagnosticoPrimario);
        }
    }

    if (visitData.diagnosticoSecundario) {
        const diagSecInput = document.getElementById('diagnosticoSecundario');
        if (diagSecInput) diagSecInput.value = visitData.diagnosticoSecundario;
    }

    // 3. BIOMARCADORES (HLA-B27, FR, Anti-CCP, ANA)
    if (visitData.hlaB27) {
        setBiomarkerValue('hla-btn', visitData.hlaB27);
    }
    if (visitData.fr) {
        setBiomarkerValue('fr-btn', visitData.fr);
    }
    if (visitData.apcc) {
        setBiomarkerValue('apcc-btn', visitData.apcc);
    }
    if (visitData.ana) {
        setBiomarkerValue('ana-btn', visitData.ana);
    }
    // El valor traído de visitas anteriores se acompaña de la fecha desde la que consta (#1160).
    const registrados = visitData.biomarcadoresRegistrados || {};
    [['hlaB27Container', 'hlaB27'], ['frContainer', 'fr'], ['apccContainer', 'apcc'], ['anaContainer', 'ana']].forEach(([id, campo]) => {
        const tarjeta = document.getElementById(id);
        if (!tarjeta) return;
        tarjeta.querySelector('.nx-campo__ayuda')?.remove();
        if (!registrados[campo]) return;
        const nota = document.createElement('p');
        nota.className = 'nx-campo__ayuda';
        nota.textContent = registrados[campo];
        tarjeta.appendChild(nota);
    });

    // 4. COMORBILIDADES (toggle buttons)
    if (visitData.comorbilidades && Array.isArray(visitData.comorbilidades)) {
        visitData.comorbilidades.forEach(comorbilidad => {
            const btn = document.querySelector(`[data-nx-bloque="comorbilidad"] .toggle-btn[data-value="${comorbilidad}"]`);
            if (btn) btn.classList.add('active');
        });
    }

    // 5. MANIFESTACIONES EXTRA-ARTICULARES (toggle buttons)
    if (visitData.manifestacionesExtra && Array.isArray(visitData.manifestacionesExtra)) {
        visitData.manifestacionesExtra.forEach(manifestacion => {
            const btn = document.querySelector(`[data-nx-bloque="extraArticular"] .toggle-btn[data-value="${manifestacion}"]`);
            if (btn) btn.classList.add('active');
        });
    }

    // 6. TRATAMIENTO ACTUAL
    if (visitData.tratamientoActual) {
        const tratamientoInput = document.getElementById('tratamientoActualEditable');
        if (tratamientoInput) tratamientoInput.value = visitData.tratamientoActual;

        const tratamientoDisplay = document.getElementById('tratamientoActual');
        if (tratamientoDisplay) tratamientoDisplay.value = visitData.tratamientoActual;
    }

    if (visitData.fechaInicioTratamiento) {
        const fechaInput = document.getElementById('fechaInicioTratamiento');
        if (fechaInput) fechaInput.value = visitData.fechaInicioTratamiento;
    }

    // 7. DATOS ESTABLES ADICIONALES (peso/talla/IMC/sexo)
    if (visitData.peso !== undefined && visitData.peso !== null && visitData.peso !== '') {
        const pesoInput = document.getElementById('peso');
        if (pesoInput) pesoInput.value = visitData.peso;
    }

    if (visitData.talla !== undefined && visitData.talla !== null && visitData.talla !== '') {
        const tallaInput = document.getElementById('talla');
        if (tallaInput) tallaInput.value = visitData.talla;
    }

    if (visitData.imc !== undefined && visitData.imc !== null && visitData.imc !== '') {
        const imcInput = document.getElementById('imc');
        if (imcInput) imcInput.value = visitData.imc;
    }

    if (visitData.sexoPaciente) {
        const sexoInput = document.getElementById('sexoPaciente') || document.getElementById('sexo');
        if (sexoInput) sexoInput.value = normalizeSexoPacienteValue(visitData.sexoPaciente);
    }

    if (visitData.fechaNacimiento) {
        const fechaNacimientoInput = document.getElementById('fechaNacimiento');
        if (fechaNacimientoInput) fechaNacimientoInput.value = visitData.fechaNacimiento;
    }

    debugLog('? Formulario de seguimiento pre-llenado correctamente');
}

// RAPID3: ausente ≠ 0.0. Si el bloque está oculto o el span conserva el
// relleno «0.0» del HTML, no se inventa un valor.
function textoRapid3(id) {
    const elemento = document.getElementById(id);
    const texto = String(elemento?.textContent || '').trim();
    if (!texto || texto === 'Incompleto') return '';
    // El HTML arranca en «0.0 · Casi Remisión»: ese texto solo es dato si se ha
    // calculado, es decir, si constan las EVA y las preguntas (#1160).
    const calculado = (texto !== '0.0' && id !== 'rapid3Categoria') || ['evaDolor', 'evaGlobal', 'mdhaqA'].every((campo) => {
        const control = document.getElementById(campo);
        return !!control && String(control.value || '').trim() !== '';
    });
    if (!calculado) return '';
    const seccion = document.getElementById('rapid3Section');
    if (!seccion) return '';
    const oculto = (nodo) => !!nodo && (nodo.classList.contains('hidden')
        || nodo.classList.contains('conditional-field-hidden')
        || (typeof getComputedStyle === 'function' && getComputedStyle(nodo).display === 'none'));
    for (let nodo = elemento; nodo; nodo = nodo.parentElement) {
        if (oculto(nodo)) return '';
        if (nodo === seccion) break;
    }
    for (let nodo = seccion; nodo; nodo = nodo.parentElement) {
        if (oculto(nodo)) return '';
    }
    return texto;
}

function recopilarDatosFormularioSeguimiento() {
    const getValue = (id) => document.getElementById(id)?.value || '';
    const isChecked = (id) => !!document.getElementById(id)?.checked;

    const idPaciente = getValue('idPaciente');
    const nombrePaciente = getValue('nombrePaciente');
    // T22-02: explicit preexisting-treatment baseline keys. Verbatim typed
    // values; '' when blank/absent (sentinels ''/0/NA/ND never collapse) and
    // NEVER auto-completed with the visit date, today's date, a catalog drug,
    // a dose, a schedule or any inferred value. The historical start date is
    // supplied by the professional, not a visit date; filling these fields
    // creates no START/SWITCH/ADD_ON event and no validation.
    const tratamientoActual = getValue('tratamientoActual');
    const fechaInicioTratamiento = getValue('fechaInicioTratamiento');
    const fechaVisita = getValue('fechaVisita');
    const sexoPaciente = normalizeSexoPacienteValue(getValue('sexoPaciente'));
    const fechaNacimiento = getValue('fechaNacimiento');
    const profesional = document.getElementById('currentProfessional')?.textContent || 'No especificado';

    const diagnosticoPrimario = getValue('diagnosticoPrimario');
    const diagnosticoSecundario = getValue('diagnosticoSecundario');
    const codigoConsulta = leerCodigoConsulta();

    const hlaB27 = normalizarEstado(document.querySelector('.hla-btn.active')?.dataset?.value || 'no-analizado');
    const fr = normalizarEstado(document.querySelector('.fr-btn.active')?.dataset?.value || 'no-analizado');
    const apcc = normalizarEstado(document.querySelector('.apcc-btn.active')?.dataset?.value || 'no-analizado');
    const ana = normalizarEstado(document.querySelector('.ana-btn.active')?.dataset?.value || 'no-analizado');

    const peso = getValue('peso');
    const talla = getValue('talla');
    const imc = getValue('imc');
    const ta = getValue('ta');

    const homunculusData = HubTools.homunculus.getHomunculusData();
    const nad = homunculusData?.nad || [];
    const nat = homunculusData?.nat || [];
    const dactilitis = homunculusData?.dactilitis || [];

    const cambioSistemicosEntries = collectTreatmentEntries('cambioSistemicoSelect', 'cambioSistemicoDose', 'cambioSistemicosExtras', 'cambioSistemicoPauta');
    const cambioFamesEntries = collectTreatmentEntries('cambioFameSelect', 'cambioFameDose', 'cambioFamesExtras', 'cambioFamePauta');
    const cambioBiologicosEntries = collectTreatmentEntries('cambioBiologicoSelect', 'cambioBiologicoDose', 'cambioBiologicosExtras', 'cambioBiologicoPauta');

    const sistemicoSlot1 = getTreatmentSlot(cambioSistemicosEntries, 0);
    const fameSlot1 = getTreatmentSlot(cambioFamesEntries, 0);
    const biologicoSlot1 = getTreatmentSlot(cambioBiologicosEntries, 0);

    const sistemicoSelect = sistemicoSlot1.farmaco || 'No';
    const sistemicoDose = sistemicoSlot1.dosis || '';
    const fameSelect = fameSlot1.farmaco || 'No';
    const fameDose = fameSlot1.dosis || '';
    const biologicoSelect = biologicoSlot1.farmaco || 'No';
    const biologicoDose = biologicoSlot1.dosis || '';

    const fechaProximaRevision = getValue('fechaProximaRevision');
    const comentariosAdicionales = getValue('comentariosAdicionales');

    const evaGlobal = getValue('evaGlobal');
    const evaDolor = getValue('evaDolor');
    const evaFatiga = getValue('evaFatiga');
    const rigidezMatutinaMin = getValue('rigidezMatutinaMin');
    const pcr = getValue('pcrValue');
    const pcrUnit = getValue('pcrUnit');
    const vsg = getValue('vsgValue');
    const colesterolTotal = getValue('colesterolTotal');
    const trigliceridos = getValue('trigliceridos');
    const otrosHallazgosAnalitica = getValue('otrosHallazgosAnalitica');
    const hallazgosRadiografia = getValue('hallazgosRadiografia');
    const hallazgosRMN = getValue('hallazgosRMN');

    const basdaiP1 = getValue('basdaiP1');
    const basdaiP2 = getValue('basdaiP2');
    const basdaiP3 = getValue('basdaiP3');
    const basdaiP4 = getValue('basdaiP4');
    const basdaiP5 = getValue('basdaiP5');
    const basdaiP6 = getValue('basdaiP6');
    const basdaiResult = getValue('basdaiResult');
    const basfiP1 = getValue('basfiP1');
    const basfiP2 = getValue('basfiP2');
    const basfiP3 = getValue('basfiP3');
    const basfiP4 = getValue('basfiP4');
    const basfiP5 = getValue('basfiP5');
    const basfiP6 = getValue('basfiP6');
    const basfiP7 = getValue('basfiP7');
    const basfiP8 = getValue('basfiP8');
    const basfiP9 = getValue('basfiP9');
    const basfiP10 = getValue('basfiP10');
    const basfiResult = getValue('basfiResult');

    const asdasDolorEspalda = getValue('asdasDolorEspalda');
    const asdasDuracionRigidez = getValue('asdasDuracionRigidez');
    const asdasEvaGlobal = getValue('asdasEvaGlobal');
    const asdasCrpResult = getValue('asdasCrpResult');
    const asdasEsrResult = getValue('asdasEsrResult');

    const pasiScore = getValue('pasiValue');
    const bsaPercentage = getValue('bsaValue');
    const otrasEntesitis = getValue('otrasEntesitis');
    const psoriasisDescripcion = getValue('descripcionPsoriasis');
    const dolorNocturno = isChecked('dolorNocturno') ? 'SI' : 'NO';

    const haqVestirse = document.querySelector('.haq-score[data-category="1"]')?.value || '';
    const haqLevantarse = document.querySelector('.haq-score[data-category="2"]')?.value || '';
    const haqComer = document.querySelector('.haq-score[data-category="3"]')?.value || '';
    const haqCaminar = document.querySelector('.haq-score[data-category="4"]')?.value || '';
    const haqHigiene = document.querySelector('.haq-score[data-category="5"]')?.value || '';
    const haqAlcanzar = document.querySelector('.haq-score[data-category="6"]')?.value || '';
    const haqAgarrar = document.querySelector('.haq-score[data-category="7"]')?.value || '';
    const haqActividades = document.querySelector('.haq-score[data-category="8"]')?.value || '';
    const haqTotal = document.getElementById('haqTotal')?.textContent || '';

    const aplicaLei = document.getElementById('diagnosticoPrimario')?.value === 'aps';
    const leiBySite = {};
    document.querySelectorAll('[data-nx-bloque="lei"] .lei-point').forEach(cb => {
        const key = cb.dataset.site || cb.value || '';
        if (key) leiBySite[key] = cb.checked ? 'SI' : 'NO';
    });
    const leiEpicondiloLatDer = aplicaLei ? normalizarEstado(leiBySite['epicondilo-lat-der'], 'NO') : '';
    const leiEpicondiloLatIzq = aplicaLei ? normalizarEstado(leiBySite['epicondilo-lat-izq'], 'NO') : '';
    const leiEpicondiloMedDer = aplicaLei ? normalizarEstado(leiBySite['condilo-med-der'], 'NO') : '';
    const leiEpicondiloMedIzq = aplicaLei ? normalizarEstado(leiBySite['condilo-med-izq'], 'NO') : '';
    const leiAquilesDer = aplicaLei ? normalizarEstado(leiBySite['aquiles-der'], 'NO') : '';
    const leiAquilesIzq = aplicaLei ? normalizarEstado(leiBySite['aquiles-izq'], 'NO') : '';
    const leiLeido = aplicaLei ? document.getElementById('leiTotal')?.textContent || '' : '';
    const leiScore = /^[0-6]$/.test(leiLeido) ? leiLeido : '';

    const mdaNAT = document.getElementById('mdaNAT')?.textContent || '';
    const mdaNAD = document.getElementById('mdaNAD')?.textContent || '';
    const mdaPASI = document.getElementById('mdaPsoriasis')?.textContent || '';
    const mdaDolor = document.getElementById('mdaEvaDolor')?.textContent || '';
    const mdaGlobal = document.getElementById('mdaEvaGlobal')?.textContent || '';
    const mdaHAQ = document.getElementById('mdaHAQ')?.textContent || '';
    const mdaEntesitis = aplicaLei ? document.getElementById('mdaLEI')?.textContent || '' : '';
    const mdaCumple = esMdaAlcanzado(document.getElementById('mdaResultadoFinal')?.textContent);
    const mdaVeredicto = derivarMdaVeredicto(document.getElementById('mdaResultadoFinal')?.textContent);
    const mdaCriteriosCumplidos = String(document.getElementById('mdaCumplidos')?.textContent || '').trim();

    const das28NAD = getValue('das28NAD');
    const das28NAT = getValue('das28NAT');
    const das28CrpResult = getValue('das28CrpResult');
    const das28EsrResult = getValue('das28EsrResult');
    const cdaiResult = getValue('cdaiResult');
    const sdaiResult = getValue('sdaiResult');
    const evaMedico = getValue('evaMedico');

    const schober = getValue('schober');
    const rotacionCervical = getValue('rotacionCervical');
    const distanciaOP = getValue('distanciaOP');
    const distanciaTP = getValue('distanciaTP');
    const expansionToracica = getValue('expansionToracica');
    const distanciaIntermaleolar = getValue('distanciaIntermaleolar');

    const rigidezMatutinaAR = getValue('rigidezMatutinaARSeg');
    const nodulosReumatoideos = isChecked('nodulosReumatoideosSeg') ? 'SI' : 'NO';
    const nodulosLocalizacionTexto = getValue('nodulosLocalizacionTextoSeg');
    const erosionesRadiologicas = isChecked('erosionesRadiologicasSeg') ? 'SI' : 'NO';
    const erosionesDescripcionTexto = getValue('erosionesDescripcionTextoSeg');
    const sequedadOcular = isChecked('sequedadOcularSeg') ? 'SI' : 'NO';
    const sequedadOral = isChecked('sequedadOralSeg') ? 'SI' : 'NO';

    const comorbilidad = {};
    ['hta', 'dm', 'dlp', 'ecv', 'gastritis', 'obesidad', 'osteoporosis', 'gota', 'hidradenitis', 'esteatosis'].forEach(clave => {
        const btn = document.querySelector(`[data-nx-bloque="comorbilidad"] .toggle-btn[data-value="${clave}"]`);
        if (btn) comorbilidad[clave] = btn.classList.contains('active') ? 'SI' : 'NO'; // sin botón = no se ofrece: ausente
    });
    const extraArticular = {};
    ['digestiva', 'uveitis', 'psoriasis'].forEach(clave => {
        const btn = document.querySelector(`[data-nx-bloque="extraArticular"] .toggle-btn[data-value="${clave}"]`);
        if (btn) extraArticular[clave] = btn.classList.contains('active') ? 'SI' : 'NO'; // sin botón = no se ofrece: ausente
    });
    const entesitis = {};
    document.querySelectorAll('[data-nx-bloque="entesitis"] input[name="entesitis"]').forEach(cb => {
        entesitis[cb.value] = cb.checked ? 'SI' : 'NO';
    });

    const extraArticularAR = {};
    document.querySelectorAll('[data-nx-bloque="extraArticularAR"] .extraarticular-ar-seg').forEach(cb => {
        extraArticularAR[cb.dataset.tipo] = cb.checked ? 'SI' : 'NO';
    });

    const mdhaqData = {};
    ['mdhaqA', 'mdhaqB', 'mdhaqC', 'mdhaqD', 'mdhaqE', 'mdhaqF', 'mdhaqG', 'mdhaqH', 'mdhaqI', 'mdhaqJ'].forEach(id => {
        mdhaqData[id] = getValue(id) || '';
    });
    const rapid3Funcion = textoRapid3('rapid3Funcion');
    const rapid3Dolor = textoRapid3('rapid3Dolor');
    const rapid3Global = textoRapid3('rapid3Global');
    const rapid3Total = textoRapid3('rapid3Total');
    const rapid3Categoria = textoRapid3('rapid3Categoria');
    const dapsaResult = getValue('dapsaResult');
    const dapsaCategoria = document.getElementById('dapsaCategoria')?.textContent || '';
    const dapsaNAD68 = getValue('dapsaNAD68');
    const dapsaNAT66 = getValue('dapsaNAT66');
    const dapsaEvaDolorPaciente = getValue('dapsaEvaDolorPaciente');
    const dapsaEvaGlobalPaciente = getValue('dapsaEvaGlobalPaciente');
    const dapsaPCR = getValue('dapsaPCR');

    let decisionTerapeutica = 'continuar';
    if (document.getElementById('btnCambiarTratamiento')?.classList.contains('active')) {
        decisionTerapeutica = 'cambiar';
    }

    // === Campos LES ===
    const sledaiResult = getValue('sledaiResult');
    const sledai2kResult = getValue('sledai2kResult');
    const sliccAcrSdi = getValue('sliccAcrSdi');
    const dosisPrednisona = getValue('dosisPrednisona');
    const broteActual = getValue('broteActual');
    const tipoBrote = getValue('tipoBrote');
    const actividadGlobalMedico = getValue('actividadGlobalMedico');
    const actividadGlobalPaciente = getValue('actividadGlobalPaciente');
    const lesCutaneo = isChecked('lesCutaneo') ? 'SI' : 'NO';
    const lesArticular = isChecked('lesArticular') ? 'SI' : 'NO';
    const lesRenal = isChecked('lesRenal') ? 'SI' : 'NO';
    const lesNeurologico = isChecked('lesNeurologico') ? 'SI' : 'NO';
    const lesHematologico = isChecked('lesHematologico') ? 'SI' : 'NO';
    const lesSeroso = isChecked('lesSeroso') ? 'SI' : 'NO';
    const lesCardiopulmonar = isChecked('lesCardiopulmonar') ? 'SI' : 'NO';
    const lesVascular = isChecked('lesVascular') ? 'SI' : 'NO';
    const lesOcular = isChecked('lesOcular') ? 'SI' : 'NO';
    const lesOtros = isChecked('lesOtros') ? 'SI' : 'NO';
    const lesManifestacionesDescripcion = getValue('lesManifestacionesDescripcion');
    const anaLes = getValue('anaLes');
    const antiDnaLes = getValue('antiDnaLes');
    const antiSmLes = getValue('antiSmLes');
    const antiRoLes = getValue('antiRoLes');
    const antiLaLes = getValue('antiLaLes');
    const complementoC3 = getValue('complementoC3');
    const complementoC4 = getValue('complementoC4');
    const proteinuriaLes = getValue('proteinuriaLes');
    const sedimentoUrinarioLes = getValue('sedimentoUrinarioLes');
    const creatininaLes = getValue('creatininaLes');
    const pcrLes = getValue('pcrLes');
    const vsgLes = getValue('vsgLes');
    const hemogramaAlteracionesLes = getValue('hemogramaAlteracionesLes');
    const otrosHallazgosAnaliticaLes = getValue('otrosHallazgosAnaliticaLes');
    const evaDolorLes = getValue('evaDolorLes');
    const evaFatigaLes = getValue('evaFatigaLes');
    const evaGlobalLes = getValue('evaGlobalLes');
    const calidadVidaComentarioLes = getValue('calidadVidaComentarioLes');

    // === Campos Sjögren ===
    const esspriSequedad = getValue('esspriSequedad');
    const esspriFatiga = getValue('esspriFatiga');
    const esspriDolor = getValue('esspriDolor');
    const esspriResult = getValue('esspriResult');
    const essdaiResult = getValue('essdaiResult');
    const evaSequedadOral = getValue('evaSequedadOral');
    const evaSequedadOcular = getValue('evaSequedadOcular');
    const evaFatigaSjogren = getValue('evaFatigaSjogren');
    const evaDolorSjogren = getValue('evaDolorSjogren');
    const evaGlobalSjogren = getValue('evaGlobalSjogren');
    const sjogrenOcular = isChecked('sjogrenOcular') ? 'SI' : 'NO';
    const sjogrenOral = isChecked('sjogrenOral') ? 'SI' : 'NO';
    const sjogrenGlandular = isChecked('sjogrenGlandular') ? 'SI' : 'NO';
    const sjogrenArticular = isChecked('sjogrenArticular') ? 'SI' : 'NO';
    const sjogrenCutaneo = isChecked('sjogrenCutaneo') ? 'SI' : 'NO';
    const sjogrenPulmonar = isChecked('sjogrenPulmonar') ? 'SI' : 'NO';
    const sjogrenRenal = isChecked('sjogrenRenal') ? 'SI' : 'NO';
    const sjogrenNeurologico = isChecked('sjogrenNeurologico') ? 'SI' : 'NO';
    const sjogrenHematologico = isChecked('sjogrenHematologico') ? 'SI' : 'NO';
    const sjogrenLinfomaRiesgo = isChecked('sjogrenLinfomaRiesgo') ? 'SI' : 'NO';
    const sjogrenManifestacionesDescripcion = getValue('sjogrenManifestacionesDescripcion');
    const anaSjogren = getValue('anaSjogren');
    const frSjogren = getValue('frSjogren');
    const antiRoSjogren = getValue('antiRoSjogren');
    const antiLaSjogren = getValue('antiLaSjogren');
    const complementoC3Sjogren = getValue('complementoC3Sjogren');
    const complementoC4Sjogren = getValue('complementoC4Sjogren');
    const crioglobulinasSjogren = getValue('crioglobulinasSjogren');
    const proteinogramaSjogren = getValue('proteinogramaSjogren');
    const biopsiaGlandulaSalival = getValue('biopsiaGlandulaSalival');
    const testSchirmer = getValue('testSchirmer');
    const tincionOcular = getValue('tincionOcular');
    const flujoSalival = getValue('flujoSalival');
    const ecografiaGlandular = getValue('ecografiaGlandular');
    const pcrSjogren = getValue('pcrSjogren');
    const vsgSjogren = getValue('vsgSjogren');
    const otrosHallazgosAnaliticaSjogren = getValue('otrosHallazgosAnaliticaSjogren');
    const tratSintomaticoSequedad = getValue('tratSintomaticoSequedad');
    const tratSintomaticoSequedadDosis = getValue('tratSintomaticoSequedadDosis');
    const tratInmunomodulador = getValue('tratInmunomodulador');
    const tratInmunomoduladorDosis = getValue('tratInmunomoduladorDosis');
    const lesTraceabilityFields = collectLesTraceabilityFields();
    const sjogrenTraceabilityFields = collectSjogrenTraceabilityFields();
    const prebiologicFields = collectPrebiologicFields();

    // #1062 (tramo 2c): ayudas HAQ, flexión, dolor y «Sin cambios» (el prebiológico ya llega por collectPrebiologicFields).
    const haqAyudas = [...document.querySelectorAll('.haq-aid')]
        .filter((cb) => cb.checked)
        .map((cb) => cb.dataset.category || '');
    const flexionCervical = getValue('flexionCervical');
    const descripcionDolorPeriferico = getValue('descripcionDolorPeriferico');
    const sinCambiosManifestaciones = isChecked('sinCambiosManifestaciones') ? 'SI' : '';
    const sinCambiosComorbilidades = isChecked('sinCambiosComorbilidades') ? 'SI' : '';

    // Bloques «Ninguna»/«Sin hallazgos» (#1062 tramo 2)
    const ninguna = {
        afectacionPsoriasis: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('afectacionPsoriasis') : '',
        extraArticular: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('extraArticular') : '',
        comorbilidad: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('comorbilidad') : '',
        antecedentesFamiliares: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('antecedentesFamiliares') : '',
        toxicos: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('toxicos') : '',
        entesitis: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('entesitis') : '',
        lei: document.getElementById('diagnosticoPrimario')?.value === 'aps' && window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('lei') : '',
        sledai: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('sledai') : '',
        extraArticularAR: window.NexusBloqueNinguna ? window.NexusBloqueNinguna.estado('extraArticularAR') : ''
    };

    const tratamientoData = {
        continuar: {
            adherencia: getValue('adherencia'),
            ajusteTerapeutico: getValue('ajusteTerapeutico')
        },
        cambio: {
            motivoCambio: getValue('motivoCambio'),
            efectosAdversos: isChecked('efectosAdversos'),
            descripcionEfectos: getValue('descripcionEfectos'),
            sistemicos: { farmaco: sistemicoSelect, dosis: sistemicoDose },
            fames: { farmaco: fameSelect, dosis: fameDose },
            biologicos: { farmaco: biologicoSelect, dosis: biologicoDose }
        }
    };

    return {
        idPaciente, nombrePaciente, fechaVisita, sexoPaciente, fechaNacimiento, profesional,
        // T22-02: explicit preexisting-treatment baseline (optional; verbatim
        // typed values or '').
        tratamientoActual, fechaInicioTratamiento,
        diagnosticoPrimario, diagnosticoSecundario, codigoConsulta,
        hlaB27, fr, apcc, ana,
        peso, talla, imc, ta,
        nad, nat, dactilitis,
        evaGlobal, evaDolor, evaFatiga, rigidezMatutinaMin, dolorNocturno, pcr, pcrUnit, vsg, colesterolTotal, trigliceridos,
        otrosHallazgosAnalitica, hallazgosRadiografia, hallazgosRMN,
        basdaiP1, basdaiP2, basdaiP3, basdaiP4, basdaiP5, basdaiP6, basdaiResult,
        basfiP1, basfiP2, basfiP3, basfiP4, basfiP5, basfiP6, basfiP7, basfiP8, basfiP9, basfiP10, basfiResult,
        asdasDolorEspalda, asdasDuracionRigidez, asdasEvaGlobal, asdasCrpResult, asdasEsrResult,
        pasiScore, bsaPercentage, psoriasisDescripcion,
        haqVestirse, haqLevantarse, haqComer, haqCaminar, haqHigiene, haqAlcanzar, haqAgarrar, haqActividades, haqTotal,
        leiEpicondiloLatIzq, leiEpicondiloLatDer, leiEpicondiloMedIzq, leiEpicondiloMedDer, leiAquilesIzq, leiAquilesDer, leiScore,
        mdaNAT, mdaNAD, mdaPASI, mdaDolor, mdaGlobal, mdaHAQ, mdaEntesitis, mdaCumple,
        mdaVeredicto, mdaCriteriosCumplidos,
        dapsaResult, dapsaCategoria, dapsaNAD68, dapsaNAT66,
        dapsaEvaDolorPaciente, dapsaEvaGlobalPaciente, dapsaPCR,
        das28NAD, das28NAT, das28CrpResult, das28EsrResult, cdaiResult, sdaiResult, evaMedico,
        rigidezMatutinaAR, nodulosReumatoideos, nodulosLocalizacionTexto,
        schober, rotacionCervical, distanciaOP, distanciaTP, expansionToracica, distanciaIntermaleolar,
        erosionesRadiologicas, erosionesDescripcionTexto,
        sequedadOcular, sequedadOral, extraArticularAR,
        comorbilidad, extraArticular, entesitis, otrasEntesitis, ninguna,
        mdhaqData, rapid3Funcion, rapid3Dolor, rapid3Global, rapid3Total, rapid3Categoria,
        sistemicoSelect, sistemicoDose, fameSelect, fameDose, biologicoSelect, biologicoDose,
        cambioSistemicosEntries, cambioFamesEntries, cambioBiologicosEntries,
        tratamientoData, decisionTerapeutica,
        // LES
        sledaiResult, sledai2kResult, sliccAcrSdi, dosisPrednisona, broteActual, tipoBrote,
        actividadGlobalMedico, actividadGlobalPaciente,
        lesCutaneo, lesArticular, lesRenal, lesNeurologico, lesHematologico, lesSeroso,
        lesCardiopulmonar, lesVascular, lesOcular, lesOtros, lesManifestacionesDescripcion,
        anaLes, antiDnaLes, antiSmLes, antiRoLes, antiLaLes,
        complementoC3, complementoC4, proteinuriaLes, sedimentoUrinarioLes,
        creatininaLes, pcrLes, vsgLes, hemogramaAlteracionesLes, otrosHallazgosAnaliticaLes,
        evaDolorLes, evaFatigaLes, evaGlobalLes, calidadVidaComentarioLes,
        // Sjögren
        esspriSequedad, esspriFatiga, esspriDolor, esspriResult,
        essdaiResult,
        evaSequedadOral, evaSequedadOcular, evaFatigaSjogren, evaDolorSjogren, evaGlobalSjogren,
        sjogrenOcular, sjogrenOral, sjogrenGlandular, sjogrenArticular, sjogrenCutaneo,
        sjogrenPulmonar, sjogrenRenal, sjogrenNeurologico, sjogrenHematologico, sjogrenLinfomaRiesgo,
        sjogrenManifestacionesDescripcion,
        anaSjogren, frSjogren, antiRoSjogren, antiLaSjogren,
        complementoC3Sjogren, complementoC4Sjogren,
        crioglobulinasSjogren, proteinogramaSjogren,
        biopsiaGlandulaSalival, testSchirmer, tincionOcular, flujoSalival, ecografiaGlandular,
        pcrSjogren, vsgSjogren, otrosHallazgosAnaliticaSjogren,
        tratSintomaticoSequedad, tratSintomaticoSequedadDosis,
        tratInmunomodulador, tratInmunomoduladorDosis,
        // #1062 (tramo 2c)
        haqAyudas, flexionCervical, descripcionDolorPeriferico,
        sinCambiosManifestaciones, sinCambiosComorbilidades,
        ...lesTraceabilityFields,
        ...sjogrenTraceabilityFields,
        ...prebiologicFields,
        fechaProximaRevision, comentariosAdicionales
    };
}

// ============================================
// WIRING DE AUTO-CÁLCULO DE SCORES
// ============================================

/**
 * Inicializa todos los event listeners para auto-calcular scores.
 * Debe llamarse desde script_seguimiento.js y script_primera_visita.js
 * después de que el DOM esté listo.
 *
 * Wiring implementado:
 * 1. PCR/VSG (Pruebas Complementarias) → campos readonly en ASDAS
 * 2. BASDAI P1-P6 → basdaiResult
 * 2b. BASFI P1-P10 → basfiResult
 * 3. ASDAS inputs → asdasCrpResult / asdasEsrResult
 * 4. HAQ selects + aids → haqTotal
 * 5. LEI checkboxes → leiTotal (si se añade en futuro)
 * 6. MDA (auto desde NAD/NAT/EVA/HAQ/PASI/BSA/LEI)
 * 7. RAPID3 (auto desde HAQ + EVA)
 */
function initScoreWiring() {
    debugLog('🔧 Inicializando wiring de scores...');

    function getFormValue(id) {
        var el = document.getElementById(id);
        return el ? el.value : '';
    }

    function parseStrictNumber(value) {
        if (value === undefined || value === null || value === '') return null;
        var raw = typeof value === 'string' ? value.trim().replace(',', '.') : value;
        var parsed = Number(raw);
        return Number.isFinite(parsed) ? parsed : null;
    }

    function applyScoreCategory(value, scoreType, fieldEl, categoryEl) {
        var parsed = parseStrictNumber(value);
        var cat = HubTools.scores.categorizeScore(parsed, scoreType);
        if (fieldEl) {
            fieldEl.style.backgroundColor = cat.backgroundColor;
            fieldEl.style.color = cat.color;
            fieldEl.title = cat.label;
        }
        if (categoryEl) {
            categoryEl.textContent = cat.label;
            categoryEl.style.color = cat.color;
            categoryEl.style.fontWeight = '700';
        }
        return cat;
    }

    function syncDapsaSourceFields() {
        var mappings = [
            ['dapsaNAD68', 'asdasNAD'],
            ['dapsaNAT66', 'asdasNAT'],
            ['dapsaEvaDolorPaciente', 'evaDolor'],
            ['dapsaEvaGlobalPaciente', 'evaGlobal'],
            ['dapsaPCR', 'pcrValue']
        ];
        mappings.forEach(function(pair) {
            var target = document.getElementById(pair[0]);
            if (target) target.value = getFormValue(pair[1]);
        });
    }

    // C1 #518 / T2 #514: #evaGlobal es la fuente única de la EVA Global del
    // paciente, pero el espejo readonly de ASDAS es estado exclusivo de EspA.
    // Fuera de EspA el espejo se deja/limpia vacío para no materializar estado
    // ASDAS residual (ni en el DOM, ni en el recopilado, ni en el slot legacy).
    // Dentro de EspA se sincroniza ANTES de leerlo, de modo que un espejo
    // obsoleto nunca gana al dato fuente; la ausencia nunca es '0' y un '0'
    // explícito sí es un valor.
    function syncAsdasEvaGlobalFromSource() {
        var source = document.getElementById('evaGlobal');
        var mirrorEl = document.getElementById('asdasEvaGlobal');
        if (!mirrorEl) return;
        if (currentPathology !== 'espa') {
            mirrorEl.value = '';
            return;
        }
        if (source) mirrorEl.value = source.value || '';
    }

    function actualizarNotaConversionPcr(id, conversion) {
        var el = document.getElementById(id);
        if (!el) return;
        if (!conversion || conversion.ok === undefined) {
            el.textContent = '';
            el.hidden = true;
            return;
        }
        if (conversion.ok === false) {
            el.textContent = 'PCR sin unidad válida: ' + conversion.calculatorId + ' no se calcula (fallo seguro). Valor fuente preservado.';
        } else if (conversion.converted) {
            el.textContent = 'PCR convertida de ' + conversion.sourceUnit + ' a ' + conversion.expectedUnit + ' para ' + conversion.calculatorId + '. Valor fuente preservado.';
        } else {
            el.textContent = '';
        }
        el.hidden = !el.textContent;
    }

    function actualizarEspejoUnidadPcr() {
        var unidad = getFormValue('pcrUnit');
        var texto = unidad ? '(' + unidad + ')' : '(unidad no informada)';
        ['asdasPcrUnitMirror', 'das28PcrUnitMirror', 'dapsaPcrUnitMirror'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = texto;
        });
    }

    // Recordatorio: solo aparece si hay valor de PCR y falta la unidad (sin ella el cálculo con PCR queda pendiente)
    function actualizarAvisoUnidadPcr() {
        var aviso = document.getElementById('pcrUnitAviso');
        if (!aviso) return;
        var hayValor = getFormValue('pcrValue') !== '';
        aviso.hidden = !(hayValor && !getFormValue('pcrUnit'));
    }

    function getPcrSourceUnit() {
        return getFormValue('pcrUnit');
    }

    // T3 #612: DAPSA-scoped accessible feedback. The numeric value, its readonly
    // character, the thresholds and the exported category are preserved; only the
    // DAPSA feedback element gets an explicit neutral, non-colour-only treatment
    // plus a live region, and the non-evaluable state ('Incompleto') stays neutral
    // instead of being rendered as a computed category. Other indices keep the
    // shared applyScoreCategory() output untouched.
    function estadoCategoriaDapsa(result, cat) {
        if (result && result.categoria === 'Incompleto') return 'incompleto';
        if (!cat || cat.categoria === 'unknown') return 'no-evaluable';
        return cat.categoria; // remission | low | moderate | high
    }

    function aplicarFeedbackCategoriaDapsa(result, cat, fieldEl, categoryEl) {
        if (!categoryEl) return;
        var estado = estadoCategoriaDapsa(result, cat);
        var esIncompleto = estado === 'incompleto';
        categoryEl.dataset.dapsaEstado = estado;
        if (esIncompleto) {
            categoryEl.textContent = 'Incompleto';
            categoryEl.classList.add('dapsa-categoria--incompleto');
        } else {
            categoryEl.classList.remove('dapsa-categoria--incompleto');
        }
        // Neutral: the category travels as text (already present) and a uniform
        // pill; colour no longer encodes a good/bad or therapeutic reading.
        categoryEl.style.color = '';
        if (fieldEl) fieldEl.title = categoryEl.textContent;
    }

    function recalcularDAPSA() {
        if (typeof HubTools.scores.calcularDAPSA !== 'function') return;
        syncDapsaSourceFields();

        var datos = {
            dapsaNAD68: getFormValue('dapsaNAD68'),
            dapsaNAT66: getFormValue('dapsaNAT66'),
            dapsaEvaDolorPaciente: getFormValue('dapsaEvaDolorPaciente'),
            dapsaEvaGlobalPaciente: getFormValue('dapsaEvaGlobalPaciente'),
            dapsaPCR: getFormValue('dapsaPCR'),
            dapsaPCRUnit: getPcrSourceUnit()
        };
        var result = HubTools.scores.calcularDAPSA(datos);
        var dapsaField = document.getElementById('dapsaResult');
        var dapsaCatEl = document.getElementById('dapsaCategoria');

        var cat = null;
        if (dapsaField) {
            dapsaField.value = result.total;
            cat = applyScoreCategory(result.total, 'dapsa', dapsaField, dapsaCatEl);
        }
        aplicarFeedbackCategoriaDapsa(result, cat, dapsaField, dapsaCatEl);
        actualizarNotaConversionPcr('dapsaPcrConversionNote', result.pcrConversion);
        debugLog('  📊 DAPSA recalculado:', result.total || 'Incompleto');
    }

    // --- 1. SYNC PCR / VSG → ASDAS readonly ---
    const pcrInput = document.getElementById('pcrValue');
    const vsgInput = document.getElementById('vsgValue');
    const asdasPCRField = document.getElementById('asdasPCR');
    const asdasVSGField = document.getElementById('asdasVSG');

    if (pcrInput && asdasPCRField) {
        pcrInput.addEventListener('input', function () {
            asdasPCRField.value = this.value;
            recalcularASDAS();
            recalcularDAPSA();
            recalcularMDA();
        });
        debugLog('  ✓ PCR → asdasPCR sync');
    }

    var pcrUnitSelect = document.getElementById('pcrUnit');
    if (pcrUnitSelect) {
        pcrUnitSelect.addEventListener('change', function () {
            actualizarEspejoUnidadPcr();
            actualizarAvisoUnidadPcr();
            recalcularASDAS();
            recalcularDAPSA();
            recalcularDAS28();
        });
        actualizarEspejoUnidadPcr();
        if (pcrInput) pcrInput.addEventListener('input', actualizarAvisoUnidadPcr);
        actualizarAvisoUnidadPcr();
        debugLog('  ✓ Unidad PCR wiring');
    }
    if (vsgInput && asdasVSGField) {
        vsgInput.addEventListener('input', function () {
            asdasVSGField.value = this.value;
            recalcularASDAS();
        });
        debugLog('  ✓ VSG → asdasVSG sync');
    }

    // --- 2. AUTO-CÁLCULO BASDAI ---
    const basdaiFields = ['basdaiP1', 'basdaiP2', 'basdaiP3', 'basdaiP4', 'basdaiP5', 'basdaiP6'];
    const basdaiResult = document.getElementById('basdaiResult');

    basdaiFields.forEach(function (id) {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', recalcularBASDAI);
        }
    });

    function recalcularBASDAI() {
        if (!basdaiResult || typeof HubTools.scores.calcularBASDAI !== 'function') return;
        var datos = {};
        basdaiFields.forEach(function (id) {
            datos[id] = getFormValue(id);
        });
        var resultado = HubTools.scores.calcularBASDAI(datos);
        basdaiResult.value = resultado;
        var basdaiCatEl = document.getElementById('basdaiCategoria');
        var cat = applyScoreCategory(resultado, 'basdai', basdaiResult, basdaiCatEl);
        debugLog('  📊 BASDAI recalculado:', resultado, cat.label);
    }
    if (basdaiResult) debugLog('  ✓ BASDAI wiring');

    // --- 2b. AUTO-CÁLCULO BASFI ---
    const basfiFields = ['basfiP1', 'basfiP2', 'basfiP3', 'basfiP4', 'basfiP5', 'basfiP6', 'basfiP7', 'basfiP8', 'basfiP9', 'basfiP10'];
    const basfiResult = document.getElementById('basfiResult');

    basfiFields.forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', recalcularBASFI);
    });

    function recalcularBASFI() {
        if (!basfiResult || typeof HubTools.scores.calcularBASFI !== 'function') return;
        var datos = {};
        basfiFields.forEach(function (id) {
            datos[id] = getFormValue(id);
        });
        var resultado = HubTools.scores.calcularBASFI(datos);
        basfiResult.value = resultado;
        var basfiCategoria = document.getElementById('basfiCategoria');
        // #1085: incompleto no lleva categoría; un 0 real sí la lleva.
        if (String(resultado).trim() === '') {
            if (basfiCategoria) {
                basfiCategoria.textContent = '';
                basfiCategoria.style.color = '';
            }
            return;
        }
        applyScoreCategory(resultado, 'basfi', basfiResult, basfiCategoria);
    }
    if (basfiResult) debugLog('  ✓ BASFI wiring');

    // --- 3. AUTO-CÁLCULO ASDAS ---
    // #asdasEvaGlobal ya no está aquí: es readonly y su valor lo gobierna
    // #evaGlobal (fuente única, T2 #514).
    var asdasInputIds = ['asdasDolorEspalda', 'asdasDuracionRigidez', 'basdaiP3'];
    asdasInputIds.forEach(function (id) {
        var el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', recalcularASDAS);
        }
    });
    // asdasPCR y asdasVSG son readonly, se actualizan desde el sync de arriba

    function recalcularASDAS() {
        // La EVA Global de ASDAS se reutiliza del campo fuente del paciente
        // (T2 #514) sólo en EspA (C1 #518). El espejo se sincroniza ANTES de
        // leer, tanto al entrar en EspA como al salir: fuera de EspA queda
        // vacío y el valor leído (y el recopilado) nunca arrastra estado ASDAS.
        syncAsdasEvaGlobalFromSource();

        var crpField = document.getElementById('asdasCrpResult');
        var esrField = document.getElementById('asdasEsrResult');

        // ASDAS-CRP/ASDAS-ESR son exclusivos de EspA (ledger 3.2 #5). En
        // cualquier otra patología ni se muestran ni se calculan: se limpian
        // los derivados (valor, color, fondo, título y categorías) sin tocar
        // las entradas del usuario. La cascada DAPSA (APs-only) sigue activa.
        if (currentPathology !== 'espa') {
            if (crpField) {
                crpField.value = '';
                crpField.style.color = '';
                crpField.style.backgroundColor = '';
                crpField.title = '';
            }
            if (esrField) {
                esrField.value = '';
                esrField.style.color = '';
                esrField.style.backgroundColor = '';
                esrField.title = '';
            }
            var crpCatEl = document.getElementById('asdasCrpCategoria');
            if (crpCatEl) {
                crpCatEl.textContent = '';
                crpCatEl.style.color = '';
            }
            var esrCatEl = document.getElementById('asdasEsrCategoria');
            if (esrCatEl) {
                esrCatEl.textContent = '';
                esrCatEl.style.color = '';
            }
            var conversionNoteEl = document.getElementById('asdasPcrConversionNote');
            if (conversionNoteEl) {
                conversionNoteEl.textContent = '';
                conversionNoteEl.hidden = true;
            }
            recalcularDAPSA();
            return;
        }

        if (typeof HubTools.scores.calcularASDAS !== 'function') return;
        var datos = {
            asdasDolorEspalda: getFormValue('asdasDolorEspalda'),
            asdasDuracionRigidez: getFormValue('asdasDuracionRigidez'),
            asdasEvaGlobal: getFormValue('asdasEvaGlobal'),
            basdaiP3: getFormValue('basdaiP3'),
            asdasPCR: getFormValue('asdasPCR'),
            asdasPCRUnit: getPcrSourceUnit(),
            asdasVSG: getFormValue('asdasVSG')
        };
        var result = HubTools.scores.calcularASDAS(datos);

        if (crpField) {
            crpField.value = result.asdasCRP;
            applyScoreCategory(result.asdasCRP, 'asdas', crpField, document.getElementById('asdasCrpCategoria'));
        }
        if (esrField) {
            esrField.value = result.asdasESR;
            applyScoreCategory(result.asdasESR, 'asdas', esrField, document.getElementById('asdasEsrCategoria'));
        }
        actualizarNotaConversionPcr('asdasPcrConversionNote', result.pcrConversion);
        debugLog('  📊 ASDAS recalculado: CRP=' + result.asdasCRP + ', ESR=' + result.asdasESR);
        recalcularDAPSA();
    }

    // Exponer para homunculus.js
    window.calcularASDASLocal = recalcularASDAS;
    // Espejo inicial: en EspA, si #evaGlobal ya trae valor (p. ej. prefill), el
    // espejo ASDAS arranca consistente sin exigir reentrada (T2 #514). Fuera de
    // EspA (o sin patología fijada) el espejo permanece vacío (C1 #518).
    syncAsdasEvaGlobalFromSource();
    debugLog('  ✓ ASDAS wiring + calcularASDASLocal');

    // --- 4. AUTO-CÁLCULO HAQ-DI ---
    var haqScoreSelects = document.querySelectorAll('.haq-score');
    var haqAidCheckboxes = document.querySelectorAll('.haq-aid');
    var haqTotalEl = document.getElementById('haqTotal');

    function recalcularHAQ() {
        if (!haqTotalEl || typeof HubTools.scores.calcularHAQ !== 'function') return;
        var datos = {};
        for (var i = 1; i <= 8; i++) {
            var sel = document.querySelector('.haq-score[data-category="' + i + '"]');
            var aid = document.querySelector('.haq-aid[data-category="' + i + '"]');
            datos['haqCategoria' + i] = sel ? sel.value : '';
            datos['haqAyuda' + i] = aid ? aid.checked : false;
        }
        var haqValue = HubTools.scores.calcularHAQ(datos);
        var haqNumber = parseStrictNumber(haqValue);
        haqTotalEl.textContent = haqNumber === null ? '' : haqNumber.toFixed(2);
        var cat = HubTools.scores.categorizeScore(haqNumber, 'haq');
        haqTotalEl.style.color = cat.color;
        var haqCatEl = document.getElementById('haqCategoria');
        if (haqCatEl) {
            haqCatEl.textContent = cat.label;
            haqCatEl.style.color = cat.color;
            haqCatEl.style.fontWeight = '700';
        }

        // Cascada: HAQ afecta RAPID3 y MDA
        recalcularRAPID3();
        recalcularMDA();
        debugLog('  📊 HAQ-DI recalculado:', haqTotalEl.textContent, cat.label);
    }

    haqScoreSelects.forEach(function (sel) {
        sel.addEventListener('change', recalcularHAQ);
    });
    haqAidCheckboxes.forEach(function (cb) {
        cb.addEventListener('change', recalcularHAQ);
    });
    if (haqTotalEl) debugLog('  ✓ HAQ-DI wiring');

    // --- 5. AUTO-CÁLCULO LEI ---
    var leiCheckboxes = document.querySelectorAll('.lei-point');

    function leerLeiExplorado() {
        var count = document.querySelectorAll('.lei-point:checked').length;
        if (count > 0) return count;
        return leiCheckboxes.length && window.NexusBloqueNinguna?.estado('lei') === 'SI' ? 0 : '';
    }

    function recalcularLEI() {
        var count = leerLeiExplorado();
        var leiTotalEl = document.getElementById('leiTotal');
        if (leiTotalEl) leiTotalEl.textContent = count === '' ? '—' : String(count);
        // Cascada: LEI afecta MDA
        recalcularMDA();
        recalcularDAPSA();
        return count;
    }

    leiCheckboxes.forEach(function (cb) {
        cb.addEventListener('change', recalcularLEI);
    });
    var leiSection = document.getElementById('leiSection');
    if (leiSection && leiSection.addEventListener) leiSection.addEventListener('nx-bloque-ninguna', recalcularLEI);
    if (leiCheckboxes.length > 0) debugLog('  ✓ LEI wiring');

    // --- 6. EVA inputs → cascada a MDA y RAPID3 ---
    var evaGlobalInput = document.getElementById('evaGlobal');
    var evaDolorInput = document.getElementById('evaDolor');

    if (evaGlobalInput) {
        evaGlobalInput.addEventListener('input', function () {
            recalcularMDA();
            recalcularRAPID3();
            recalcularDAPSA();
            // T2 #514: una sola captura de EVA Global alimenta también ASDAS.
            recalcularASDAS();
        });
    }
    if (evaDolorInput) {
        evaDolorInput.addEventListener('input', function () {
            recalcularMDA();
            recalcularRAPID3();
            recalcularDAPSA();
        });
    }
    if (evaGlobalInput || evaDolorInput) debugLog('  ✓ EVA → MDA/RAPID3 wiring');

    // --- 7. AUTO-CÁLCULO MDA ---
    function recalcularMDA() {
        if (typeof HubTools.scores.calcularMDA !== 'function') return;

        var haqVal = parseStrictNumber(document.getElementById('haqTotal')?.textContent);
        var leiVal = leerLeiExplorado();

        var datos = {
            nat: getFormValue('asdasNAT'),
            nad: getFormValue('asdasNAD'),
            pasiValue: getFormValue('pasiValue'),
            bsaValue: getFormValue('bsaValue'),
            lei: leiVal,
            evaDolor: getFormValue('evaDolor'),
            evaGlobal: getFormValue('evaGlobal'),
            haq: haqVal === null ? '' : haqVal
        };

        var result = HubTools.scores.calcularMDA(datos);

        // Actualizar UI del MDA desde el estado por criterio (T4 #516). Cada
        // criterio se presenta cumplido/no cumplido/pendiente y, si está
        // pendiente, se nombra la fuente que falta; una fuente ausente nunca se
        // pinta como 0/falso.
        var valuesByKey = {
            nat: result.nat,
            nad: result.nad,
            psoriasis: result.psoriasis,
            lei: result.lei,
            evaDolor: result.evaDolor,
            evaGlobal: result.evaGlobal,
            haq: result.haq
        };
        var valueIdsByKey = {
            nat: 'mdaNAT',
            nad: 'mdaNAD',
            psoriasis: 'mdaPsoriasis',
            lei: 'mdaLEI',
            evaDolor: 'mdaEvaDolor',
            evaGlobal: 'mdaEvaGlobal',
            haq: 'mdaHAQ'
        };
        var mdaCumplidosEl = document.getElementById('mdaCumplidos');
        var mdaResultEl = document.getElementById('mdaResultadoFinal');
        var criterioEstados = Array.isArray(result.criterioEstados) ? result.criterioEstados : [];

        // C2 #519: veredicto visible a tres valores con UN ÚNICO PRODUCTOR:
        // el veredicto lo produce HubTools.scores.calcularMDA
        // (`result.veredicto`, derivado del estado por criterio) y este
        // renderer es proyección pura, sin recuento local. Ámbitos no
        // solapados:
        //   * `mdaAlcanzado` = regla clínica publicada aplicada al agregado
        //     evaluable (contrato inalterado; en resultados incompletos el
        //     contrato agregado sigue `false`);
        //   * `veredicto` = veredicto visible de certidumbre autorizado por
        //     #517/#519, derivado del estado por criterio.
        // Fail-safe: si `result.veredicto` no es uno de los tres valores
        // conocidos se trata como 'pendiente' — nunca se emite un veredicto
        // definitivo sin autoridad.
        var VEREDICTOS_CONOCIDOS = ['alcanzado', 'pendiente', 'no_alcanzado'];
        var verdicto = VEREDICTOS_CONOCIDOS.indexOf(result.veredicto) >= 0
            ? result.veredicto
            : 'pendiente';
        var cumplidosResueltos = result.cumplidosResueltos;

        criterioEstados.forEach(function (criterio, index) {
            var orden = index + 1;
            var statusEl = document.getElementById('mdaStatus' + orden);
            var criterioEl = document.getElementById('mdaCriterio' + orden);
            var valueEl = document.getElementById(valueIdsByKey[criterio.key]);
            var isPendiente = criterio.estado === 'pendiente';
            var isCumplido = criterio.estado === 'cumplido';

            if (statusEl) {
                if (isPendiente) {
                    statusEl.textContent = '—';
                    statusEl.style.color = 'var(--nx-color-texto-suave)';
                } else if (isCumplido) {
                    statusEl.textContent = '✓';
                    statusEl.style.color = 'var(--nx-color-ok)';
                } else {
                    statusEl.textContent = '✗';
                    statusEl.style.color = 'var(--nx-color-aviso)';
                }
                var estadoLabel = isPendiente
                    ? 'Pendiente — falta la fuente: ' + criterio.fuente
                    : (isCumplido ? 'Cumplido' : 'No cumplido');
                statusEl.setAttribute('data-estado', criterio.estado);
                statusEl.setAttribute('title', estadoLabel);
                statusEl.setAttribute('aria-label', estadoLabel);
            }
            if (criterioEl) {
                criterioEl.style.backgroundColor = isCumplido ? 'var(--nx-color-ok-fondo)' : '';
            }
            if (valueEl) {
                // Corrección #516: los siete spans de valor se recogen verbatim
                // por recopilarDatosFormulario/...Seguimiento y se exportan al
                // legacy 497 (columnas 186-192). Un glifo de UI ('—') jamás
                // puede convertirse en dato clínico exportado: se renderiza el
                // valor derivado de la fuente cuando existe y '' cuando falta.
                valueEl.textContent = String(valuesByKey[criterio.key] ?? '');
            }
        });

        if (mdaCumplidosEl) {
            // C2 #519: un veredicto definitivo nunca muestra un recuento
            // desconocido; mientras el veredicto es PENDIENTE el panel queda '—'.
            mdaCumplidosEl.textContent = verdicto === 'pendiente' ? '—' : String(cumplidosResueltos);
        }

        if (mdaResultEl) {
            if (verdicto === 'alcanzado') {
                mdaResultEl.textContent = 'MDA ALCANZADO ✓';
                mdaResultEl.style.color = 'var(--nx-color-ok)';
                mdaResultEl.style.fontWeight = 'bold';
            } else if (verdicto === 'pendiente') {
                var ausentes = Array.isArray(result.fuentesPendientes) ? result.fuentesPendientes : [];
                mdaResultEl.textContent = 'MDA PENDIENTE — fuentes ausentes: ' + ausentes.join(', ');
                mdaResultEl.style.color = 'var(--nx-color-texto-suave)';
                mdaResultEl.style.fontWeight = 'normal';
            } else {
                mdaResultEl.textContent = 'MDA NO ALCANZADO';
                mdaResultEl.style.color = 'var(--nx-color-aviso)';
                mdaResultEl.style.fontWeight = 'normal';
            }
        }
    }

    // Exponer para homunculus.js
    window.calcularMDALocal = recalcularMDA;
    debugLog('  ✓ MDA wiring + calcularMDALocal');

    // PASI/BSA son fuente viva del criterio de psoriasis (T4 #516).
    ['pasiValue', 'bsaValue'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', function () {
                recalcularMDA();
            });
        }
    });
    debugLog('  ✓ PASI/BSA → MDA wiring');

    window.calcularDAPSALocal = recalcularDAPSA;
    debugLog('  ✓ DAPSA wiring + calcularDAPSALocal');

    // --- 8. AUTO-CÁLCULO RAPID3 (MDHAQ 10 preguntas) ---
    function recalcularRAPID3() {
        if (typeof HubTools.scores.calcularRAPID3 !== 'function') return;

        // Suma de las 10 preguntas MDHAQ (a-j)
        const mdhaqIds = ['mdhaqA', 'mdhaqB', 'mdhaqC', 'mdhaqD', 'mdhaqE', 'mdhaqF', 'mdhaqG', 'mdhaqH', 'mdhaqI', 'mdhaqJ'];
        var mdhaqValues = [];
        mdhaqIds.forEach(function (id) {
            var el = document.getElementById(id);
            if (el) mdhaqValues.push(el.value);
        });
        var fnRaw = '';
        if (mdhaqValues.length === mdhaqIds.length && mdhaqValues.every(function(value) { return value !== ''; })) {
            var fnSum = 0;
            var allValid = true;
            mdhaqValues.forEach(function(value) {
                var parsed = parseStrictNumber(value);
                if (parsed === null || !Number.isInteger(parsed)) {
                    allValid = false;
                } else {
                    fnSum += parsed;
                }
            });
            if (allValid) fnRaw = fnSum;
        }

        var datos = {
            fnRaw: fnRaw,
            evaDolor: getFormValue('evaDolor'),
            evaGlobal: getFormValue('evaGlobal')
        };

        var result = HubTools.scores.calcularRAPID3(datos);

        // Actualizar UI
        var fnRawEl = document.getElementById('rapid3FnRaw');
        var funcionEl = document.getElementById('rapid3Funcion');
        var dolorEl = document.getElementById('rapid3Dolor');
        var globalEl = document.getElementById('rapid3Global');
        var totalEl = document.getElementById('rapid3Total');
        var catEl = document.getElementById('rapid3Categoria');

        if (fnRawEl) fnRawEl.textContent = result.fnRaw;
        if (funcionEl) funcionEl.textContent = result.funcion;
        if (dolorEl) dolorEl.textContent = result.dolor;
        if (globalEl) globalEl.textContent = result.global;
        if (totalEl) totalEl.textContent = result.total;
        if (catEl) catEl.textContent = result.categoria;

        // Colorear según categoría
        var cat = HubTools.scores.categorizeScore(parseStrictNumber(result.total), 'rapid3');
        if (totalEl) totalEl.style.color = cat.color;
        if (catEl) { catEl.style.color = cat.color; catEl.style.fontWeight = 'bold'; }
    }

    // Event listeners para las 10 preguntas MDHAQ
    ['mdhaqA', 'mdhaqB', 'mdhaqC', 'mdhaqD', 'mdhaqE', 'mdhaqF', 'mdhaqG', 'mdhaqH', 'mdhaqI', 'mdhaqJ'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener('change', recalcularRAPID3);
    });

    debugLog('  ✓ RAPID3 wiring (MDHAQ)');

    // --- 9. AUTO-CÁLCULO DAS28 (AR) ---
    function recalcularDAS28() {
        if (typeof HubTools.scores.calcularDAS28 !== 'function') return;

        var datos = {
            nad28: getFormValue('das28NAD'),
            nat28: getFormValue('das28NAT'),
            pcr: getFormValue('das28PCR'),
            pcrUnit: getPcrSourceUnit(),
            vsg: getFormValue('das28VSG'),
            evaGlobal: getFormValue('das28EVA')
        };
        var result = HubTools.scores.calcularDAS28(datos);

        var crpField = document.getElementById('das28CrpResult');
        var esrField = document.getElementById('das28EsrResult');
        var crpCatEl = document.getElementById('das28CrpCategoria');
        var esrCatEl = document.getElementById('das28EsrCategoria');

        if (crpField) {
            crpField.value = result.das28CRP;
            applyScoreCategory(result.das28CRP, 'das28', crpField, crpCatEl);
        }
        if (esrField) {
            esrField.value = result.das28ESR;
            applyScoreCategory(result.das28ESR, 'das28', esrField, esrCatEl);
        }
        actualizarNotaConversionPcr('das28PcrConversionNote', result.pcrConversion);
        // También recalcular CDAI y SDAI ya que comparten NAD28/NAT28
        recalcularCDAI();
        recalcularSDAI();

        debugLog('  📊 DAS28 recalculado: CRP=' + result.das28CRP + ', ESR=' + result.das28ESR);
    }

    // Exponer para homunculus.js
    window.calcularDAS28Local = recalcularDAS28;
    debugLog('  ✓ DAS28 wiring + calcularDAS28Local');

    // --- 10. AUTO-CÁLCULO CDAI (AR) ---
    var evaMedicoInput = document.getElementById('evaMedico');
    if (evaMedicoInput) {
        evaMedicoInput.addEventListener('input', function () {
            recalcularCDAI();
            recalcularSDAI();
        });
    }

    function recalcularCDAI() {
        if (typeof HubTools.scores.calcularCDAI !== 'function') return;
        var datos = {
            nad28: getFormValue('das28NAD'),
            nat28: getFormValue('das28NAT'),
            evaPaciente: getFormValue('evaGlobal'),
            evaMedico: getFormValue('evaMedico')
        };
        var result = HubTools.scores.calcularCDAI(datos);
        var cdaiField = document.getElementById('cdaiResult');
        var cdaiCatEl = document.getElementById('cdaiCategoria');

        if (cdaiField) {
            cdaiField.value = result.total ? result.total + ' - ' + result.categoria : result.categoria;
            applyScoreCategory(result.total, 'cdai', cdaiField, cdaiCatEl);
        }
    }
    debugLog('  ✓ CDAI wiring');

    // --- 11. AUTO-CÁLCULO SDAI (AR) ---
    function recalcularSDAI() {
        if (typeof HubTools.scores.calcularSDAI !== 'function') return;
        var datos = {
            nad28: getFormValue('das28NAD'),
            nat28: getFormValue('das28NAT'),
            evaPaciente: getFormValue('evaGlobal'),
            evaMedico: getFormValue('evaMedico'),
            pcr: getFormValue('das28PCR'),
            pcrUnit: getPcrSourceUnit()
        };
        var result = HubTools.scores.calcularSDAI(datos);
        var sdaiField = document.getElementById('sdaiResult');
        var sdaiCatEl = document.getElementById('sdaiCategoria');

        if (sdaiField) {
            sdaiField.value = result.total ? result.total + ' - ' + result.categoria : result.categoria;
            applyScoreCategory(result.total, 'sdai', sdaiField, sdaiCatEl);
        }
        actualizarNotaConversionPcr('sdaiPcrConversionNote', result.pcrConversion);
    }
    debugLog('  ✓ SDAI wiring');

    // --- 12. SYNC PCR/VSG/EVA → DAS28 (AR) ---
    if (pcrInput) {
        pcrInput.addEventListener('input', function () {
            var das28PCRField = document.getElementById('das28PCR');
            if (das28PCRField) {
                das28PCRField.value = this.value;
                recalcularDAS28();
            }
        });
    }
    if (vsgInput) {
        vsgInput.addEventListener('input', function () {
            var das28VSGField = document.getElementById('das28VSG');
            if (das28VSGField) {
                das28VSGField.value = this.value;
                recalcularDAS28();
            }
        });
    }
    // EVA Global → DAS28 + CDAI
    var evaGlobalInput = document.getElementById('evaGlobal');
    if (evaGlobalInput) {
        evaGlobalInput.addEventListener('input', function () {
            var das28EVAField = document.getElementById('das28EVA');
            if (das28EVAField) {
                das28EVAField.value = this.value;
                recalcularDAS28();
            }
            recalcularCDAI();
            recalcularSDAI();
            recalcularRAPID3();
        });
    }
    debugLog('  ✓ PCR/VSG/EVA → DAS28/CDAI/SDAI sync');

    // --- 13. LES / SJÖGREN SCORE WIRING ---
    (function () {
        // «Sin actividad» del bloque SLEDAI-2K (0 real, #1083). El evento burbujea
        // desde el botón hasta el propio bloque.
        var sledaiBloque = document.querySelector('[data-nx-bloque="sledai"]');
        if (sledaiBloque) sledaiBloque.addEventListener('nx-bloque-ninguna', updateLesSjogrenScores);

        // SLEDAI-2K checkboxes
        var sledaiCheckboxes = document.querySelectorAll('.sledai-item');
        sledaiCheckboxes.forEach(function (cb) {
            cb.addEventListener('change', updateLesSjogrenScores);
        });

        // SLICC domain inputs
        var sliccInputs = document.querySelectorAll('.slicc-domain');
        sliccInputs.forEach(function (el) {
            el.addEventListener('input', updateLesSjogrenScores);
        });

        // ESSPRI inputs
        ['esspriSequedad', 'esspriFatiga', 'esspriDolor'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.addEventListener('input', updateLesSjogrenScores);
        });

        // ESSDAI selector domains
        var essdaiSelectors = document.querySelectorAll('.essdai-domain');
        essdaiSelectors.forEach(function (sel) {
            sel.addEventListener('change', updateLesSjogrenScores);
        });

        if (sledaiCheckboxes.length > 0 || essdaiSelectors.length > 0) {
            debugLog('  ✓ LES/Sjögren wiring (SLEDAI-2K, SLICC, ESSPRI, ESSDAI)');
        }
    })();

    // Reflejar el estado real de las fuentes desde el arranque, en lugar del
    // texto estático del HTML (T4 #516).
    recalcularMDA();

    debugLog('✅ Score wiring completado');
}

/**
 * Recopila datos LES/Sjögren y recalcula SLEDAI-2K, SLICC/ACR SDI, ESSPRI, ESSDAI.
 * Se dispara desde el wiring de initScoreWiring.
 */
function updateLesSjogrenScores() {
    // --- SLEDAI-2K ---
    var sledaiResultEl = document.getElementById('sledai2kResult');
    if (sledaiResultEl && typeof HubTools.scores.calcularSLEDAI2K === 'function') {
        var sledaiData = {};
        var allSledaiIds = [
            'sledaiSeizure', 'sledaiPsychosis', 'sledaiOrganicBrainSyndrome',
            'sledaiVisualDisturbance', 'sledaiCranialNerveDisorder', 'sledaiLupusHeadache',
            'sledaiCVA', 'sledaiVasculitis',
            'sledaiArthritis', 'sledaiMyositis', 'sledaiUrinaryCasts',
            'sledaiHematuria', 'sledaiProteinuria', 'sledaiPyuria',
            'sledaiRash', 'sledaiAlopecia', 'sledaiMucosalUlcers',
            'sledaiPleurisy', 'sledaiPericarditis', 'sledaiLowComplement',
            'sledaiIncreasedDNABinding',
            'sledaiFever', 'sledaiThrombocytopenia', 'sledaiLeukopenia'
        ];
        allSledaiIds.forEach(function(id) {
            var el = document.getElementById(id);
            sledaiData[id] = el && el.checked;
        });
        var sledaiVal = HubTools.scores.calcularSLEDAI2K(sledaiData);
        // #1083: sin casillas marcadas, «Sin actividad» apunta un 0 real; sin botón, vacío.
        if (sledaiVal === '' && window.NexusBloqueNinguna && window.NexusBloqueNinguna.estado('sledai') === 'SI') {
            sledaiVal = 0;
        }
        sledaiResultEl.value = sledaiVal;
    }

    // --- SLICC/ACR SDI ---
    var sliccResultEl = document.getElementById('sliccAcrSdi');
    if (sliccResultEl && typeof HubTools.scores.calcularSLICCSDI === 'function') {
        var sliccData = {};
        var sliccIds = [
            'sliccOcular', 'sliccNeuropsychiatric', 'sliccRenal', 'sliccPulmonary',
            'sliccCardiovascular', 'sliccPeripheralVascular', 'sliccGastrointestinal',
            'sliccMusculoskeletal', 'sliccSkin', 'sliccEndocrineDiabetes',
            'sliccGonadal', 'sliccMalignancy'
        ];
        sliccIds.forEach(function(id) {
            var el = document.getElementById(id);
            sliccData[id] = el ? el.value : '';
        });
        var sliccVal = HubTools.scores.calcularSLICCSDI(sliccData);
        sliccResultEl.value = sliccVal;
    }

    // --- ESSPRI ---
    var esspriResultEl = document.getElementById('esspriResult');
    if (esspriResultEl && typeof HubTools.scores.calcularESSPRI === 'function') {
        var esspriData = {};
        ['esspriSequedad', 'esspriFatiga', 'esspriDolor'].forEach(function(id) {
            var el = document.getElementById(id);
            esspriData[id] = el ? el.value : '';
        });
        var esspriVal = HubTools.scores.calcularESSPRI(esspriData);
        esspriResultEl.value = esspriVal;
    }

    // --- ESSDAI ---
    var essdaiResultEl = document.getElementById('essdaiResult');
    if (essdaiResultEl && typeof HubTools.scores.calcularESSDAI === 'function') {
        var essdaiData = {};
        var essdaiIds = [
            'essdaiConstitutional', 'essdaiLymphadenopathy', 'essdaiGlandular',
            'essdaiArticular', 'essdaiCutaneous', 'essdaiPulmonary', 'essdaiRenal',
            'essdaiMuscular', 'essdaiPeripheralNervousSystem', 'essdaiCentralNervousSystem',
            'essdaiHematological', 'essdaiBiological'
        ];
        essdaiIds.forEach(function(id) {
            var el = document.getElementById(id);
            essdaiData[id] = el ? el.value : '';
        });
        var essdaiVal = HubTools.scores.calcularESSDAI(essdaiData);
        essdaiResultEl.value = essdaiVal;
    }
}

// Verificar que HubTools existe antes de asignar funciones
if (typeof HubTools !== 'undefined' && HubTools.form) {
    HubTools.form.showElement = showElement;
    HubTools.form.hideElement = hideElement;
    HubTools.form.showElementsBySelector = showElementsBySelector;
    HubTools.form.hideElementsBySelector = hideElementsBySelector;
    HubTools.form.adaptarFormulario = adaptarFormulario;
    HubTools.form.inicializarCollapsibles = inicializarCollapsibles;
    HubTools.form.validarFormulario = validarFormulario;
    HubTools.form.validarFormularioSeguimiento = validarFormularioSeguimiento;
    HubTools.form.setupTreatmentControls = setupTreatmentControls;
    HubTools.form.createTreatmentLine = createTreatmentLine;
    HubTools.form.inicializarEventosTratamientos = inicializarEventosTratamientos;
    HubTools.form.mostrarContinuar = mostrarContinuar;
    HubTools.form.mostrarCambio = mostrarCambio;
    HubTools.form.mostrarModalTexto = mostrarModalTexto;
    HubTools.form.recopilarDatosFormulario = recopilarDatosFormulario;
    HubTools.form.recopilarDatosFormularioSeguimiento = recopilarDatosFormularioSeguimiento;
    HubTools.form.prefillSeguimientoForm = prefillSeguimientoForm;
    HubTools.form.initScoreWiring = initScoreWiring;

    debugLog('✅ Módulo formController cargado');

    // Issue #1063: con código de centro, la etiqueta ya lleva el código aunque
    // todavía no se haya elegido diagnóstico (la casilla sigue oculta).
    actualizarConsultaMonografica(document.getElementById('diagnosticoPrimario')?.value || '');
} else {
    console.error('❌ Error: HubTools namespace no encontrado. Asegúrate de cargar hubTools.js primero.');
}






