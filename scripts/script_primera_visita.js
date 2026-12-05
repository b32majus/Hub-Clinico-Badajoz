// =====================================
// Script Primera Visita - Patrón Clásico
// =====================================
// Este coordinador inicializa módulos y configura eventos para la página de primera visita.
// NOTA: Este archivo NO usa import/export. Las funciones se acceden vía HubTools namespace.

function getHubModule(path, required = true) {
    const value = path.split('.').reduce((acc, key) => acc && acc[key], typeof HubTools !== 'undefined' ? HubTools : undefined);
    if (!value && required) {
        const message = 'Módulo no disponible: ' + path + '. Recargue la página.';
        console.error(message);
        HubTools?.utils?.mostrarNotificacion?.(message, 'error');
    }
    return value;
}

document.addEventListener('DOMContentLoaded', () => {
    // Verificar que HubTools está disponible
    if (typeof HubTools === 'undefined') {
        console.error('❌ HubTools no disponible. Asegúrate de cargar hubTools.js primero.');
        return;
    }
    try {
        console.log('🚀 Iniciando script de Primera Visita (Coordinador)...');

        // --- INICIALIZACIÓN ---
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
        console.log('✅ Eventos de tratamientos (activación/añadir) inicializados');
    }

    // --- EVENTO: Selector de Patología ---
    const diagnosticoSelect = document.getElementById('diagnosticoPrimario');
    if (diagnosticoSelect) {
        diagnosticoSelect.addEventListener('change', () => {
            HubTools.form.adaptarFormulario(diagnosticoSelect.value);
        });
    }

    // --- EVENTO: Botones de Biomarcadores (HLA-B27, FR, Anti-CCP, ANA) ---
    document.querySelectorAll('.biomarker-badge').forEach(btn => {
        btn.addEventListener('click', function () {
            // Obtener el grupo de botones según su clase específica
            let group;
            if (this.classList.contains('hla-btn')) group = '.hla-btn';
            else if (this.classList.contains('fr-btn')) group = '.fr-btn';
            else if (this.classList.contains('apcc-btn')) group = '.apcc-btn';
            else if (this.classList.contains('ana-btn')) group = '.ana-btn';
            else return; // Grupo desconocido, no hacer nada

            // Remover active solo del mismo grupo de botones
            this.closest('.biomarker-card').querySelectorAll(group).forEach(b => b.classList.remove('active'));
            // Añadir active al botón clickeado
            this.classList.add('active');
        });
    });

    // --- EVENTO: Botones Toggle (Afectación Psoriasis, Extra-articular, Comorbilidades, etc.) ---
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            this.classList.toggle('active');
        });
    });

    // --- EVENTO: Checkboxes de Tóxicos ---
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

    // --- EVENTO: Cálculo automático de IMC ---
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

    // --- EVENTO: Botón Exportar TXT ---

    const btnExportTxt = document.getElementById('btnExportarTXT');

    if (btnExportTxt) {

        btnExportTxt.addEventListener('click', () => {
            console.log('🔄 === INICIANDO EXPORTACIÓN TXT ===');
            console.log('📊 Estado de HubTools:', {
                disponible: typeof HubTools !== 'undefined',
                form: typeof HubTools?.form !== 'undefined',
                export: typeof HubTools?.export !== 'undefined',
                utils: typeof HubTools?.utils !== 'undefined'
            });

            try {
                const errores = HubTools.form.validarFormulario();
                console.log('📋 Resultado validación:', errores);

                if (errores.length === 0) {
                    console.log('✓ Formulario válido, recopilando datos...');

                    // Verificar disponibilidad de funciones críticas
                    if (typeof HubTools?.form?.recopilarDatosFormulario !== 'function') {
                        console.error('❌ HubTools.form.recopilarDatosFormulario no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: función de recopilación no disponible', 'error');
                        return;
                    }

                    if (typeof HubTools?.export?.exportarTXT !== 'function') {
                        console.error('❌ HubTools.export.exportarTXT no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: función de exportación no disponible', 'error');
                        return;
                    }

                    const datos = HubTools.form.recopilarDatosFormulario();
                    console.log('📊 Datos recopilados:', datos);

                    console.log('📤 Iniciando exportación TXT...');
                    HubTools.export.exportarTXT(datos);
                } else {
                    console.warn('⚠ Errores de validación:', errores);
                    HubTools.utils?.mostrarNotificacion?.(`Faltan campos obligatorios: ${errores.join(', ')}`, 'error');
                }
            } catch (error) {
                console.error('❌ Error capturado en exportación TXT:', error);
                console.error('Stack trace:', error.stack);
                HubTools.utils?.mostrarNotificacion?.(`Error al exportar: ${error.message}`, 'error');
            }
        });

    }



    // --- EVENTO: Botón Estructurar CSV ---

    const btnExportCsv = document.getElementById('btnEstructurarCSV');

    if (btnExportCsv) {

        btnExportCsv.addEventListener('click', () => {
            console.log('🔄 === INICIANDO EXPORTACIÓN CSV ===');
            console.log('📊 Estado de HubTools:', {
                disponible: typeof HubTools !== 'undefined',
                form: typeof HubTools?.form !== 'undefined',
                export: typeof HubTools?.export !== 'undefined',
                utils: typeof HubTools?.utils !== 'undefined'
            });

            try {
                const errores = HubTools.form.validarFormulario();
                console.log('📋 Resultado validación:', errores);

                if (errores.length === 0) {
                    console.log('✓ Formulario válido, recopilando datos...');

                    // Ruta cutover F5.4C (#464): acto de visita → adapter → transporte.
                    // Comprobaciones defensivas de las superficies nuevas.
                    if (typeof HubTools?.form?.recopilarDatosFormulario !== 'function') {
                        console.error('Error al exportar CSV: HubTools.form.recopilarDatosFormulario no disponible');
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

                    const datos = HubTools.form.recopilarDatosFormulario();
                    console.log('📊 Datos recopilados:', datos);

                    const diagnostico = document.getElementById('diagnosticoPrimario').value;
                    console.log('🔍 Diagnóstico seleccionado:', diagnostico);

                    console.log('📤 Iniciando exportación CSV...');
                    const act = HubTools.reumaActContract.createVisitAct({
                        kind: 'primera_visita',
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
                    console.warn('⚠ Errores de validación encontrados');
                    HubTools.utils?.mostrarNotificacion?.(`Faltan campos obligatorios: ${errores.join(', ')}`, 'error');
                }
            } catch (error) {
                console.error('Error al exportar CSV:', error);
                HubTools.utils?.mostrarNotificacion?.(`Error al exportar CSV: ${error.message}`, 'error');
            }
        });

    }
    // --- EVENTO: Botón Nuevo Paciente ---
    const btnNuevoPaciente = document.getElementById('btnNuevoPaciente');
    if (btnNuevoPaciente) {
        btnNuevoPaciente.addEventListener('click', () => {
            // Borrador (#1076): empezar de cero no debe recuperar lo anterior.
            if (window.NexusBorradorReuma && typeof window.NexusBorradorReuma.borrar === 'function') {
                window.NexusBorradorReuma.borrar();
            }
            // Recargar la página para limpiar el formulario y empezar de nuevo
            location.reload();
        });
    }

    // --- EVENTO: Botón Solicitud FH ---
    const btnSolicitudFH = document.getElementById('btnSolicitudFH');
    if (btnSolicitudFH) {
        btnSolicitudFH.addEventListener('click', function() {
            console.log('🔄 === GENERANDO SOLICITUD FH (PRIMERA VISITA) ===');

            try {
                const errores = HubTools.form.validarFormulario();

                if (errores.length === 0) {
                    if (typeof HubTools?.form?.recopilarDatosFormulario !== 'function') {
                        console.error('❌ HubTools.form.recopilarDatosFormulario no disponible');
                        HubTools.utils?.mostrarNotificacion?.('Error: función de recopilación no disponible', 'error');
                        return;
                    }

                    const datos = HubTools.form.recopilarDatosFormulario();
                    console.log('📊 Datos recopilados para FH:', datos);

                    if (typeof HubTools?.pharmacy?.copyRequestToClipboard === 'function') {
                        HubTools.pharmacy.copyRequestToClipboard(datos);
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

    // Formulario listo (#1076): el borrador se restaura con todo ya montado.
    document.dispatchEvent(new CustomEvent('nx-formulario-listo'));

    console.log('✅ Primera Visita inicializada correctamente');
    } catch (error) {
        console.error('❌ Error durante la inicialización de la página:', error);
        HubTools?.utils?.mostrarNotificacion?.('Error de inicialización. Recargue la página.', 'error');
    }
});
