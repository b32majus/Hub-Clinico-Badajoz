# Dependencias directas de Nexus

Generado con node tools/nexus_version_check.mjs --write. La verificación falla si cambian las dependencias o la versión de un recurso. Incluye enlaces locales estáticos de las páginas raíz, sus dependencias y las pantallas de Enfermería cargadas por contacto.js. Cada recurso usa la huella de su contenido con sus enlaces ya actualizados. Para eventos, almacenamiento y salidas consulta la guía de mantenimiento.

| Recurso | Lo cargan |
|---|---|
| css/farmacia_estadisticas.css | farmacia_estadisticas.html |
| css/farmacia_ficha.css | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| css/farmacia_gestion.css | farmacia_actividad_servicio.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_profesionales.html, farmacia_renovaciones.html |
| css/farmacia_inicio.css | farmacia_style.css |
| css/farmacia_paciente.css | farmacia_dashboard_paciente.html, farmacia_index.html |
| css/farmacia_pendientes.css | farmacia_actividad_servicio.html |
| css/farmacia_primera_visita.css | scripts/farmacia_primera_visita.js |
| css/farmacia_renovaciones.css | farmacia_renovaciones.html |
| css/farmacia_seguimiento.css | farmacia_seguimiento.html |
| css/farmacia_validacion.css | scripts/farmacia_validacion.js |
| css/nexus_acceso.css | modules/nexus/acceso.js |
| css/nexus_base.css | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, index.html, manage_professionals.html, modules/r17/sesion.html, nexus_home.html, primera_visita.html, reuma_index.html, seguimiento.html |
| css/nexus_paletas.css | estadisticas.html, farmacia_estadisticas.html |
| css/nexus_piezas.css | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, modules/r17/sesion.html, primera_visita.html, reuma_index.html, seguimiento.html |
| css/nexus_tokens.css | dashboard_paciente.html, dashboard_search.html, enfermeria/index.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, index.html, manage_professionals.html, modules/r17/sesion.html, nexus_home.html, primera_visita.html, reuma_index.html, seguimiento.html |
| css/reumaAnalitica.css | dashboard_paciente.html, primera_visita.html, seguimiento.html |
| css/reumaArt03.css | primera_visita.html, seguimiento.html |
| css/reumaConsulta.css | primera_visita.html, seguimiento.html |
| css/reumaConsultaResumen.css | dashboard_paciente.html, primera_visita.html, reuma_index.html, seguimiento.html |
| css/reumaDistribucion.css | primera_visita.html, seguimiento.html |
| css/reumaImportar.css | primera_visita.html, seguimiento.html |
| css/reumaIndicadores.css | primera_visita.html, seguimiento.html |
| css/reumaInforme.css | estadisticas.html |
| css/reumaInformePaciente.css | primera_visita.html, seguimiento.html |
| css/reumaMedicacion.css | primera_visita.html, seguimiento.html |
| css/reumaVigencia.css | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| enfermeria/adaptador.js | enfermeria/comun.html, enfermeria/demanda.html, enfermeria/educacion.html, enfermeria/preconsulta.html, enfermeria/seguimiento.html, enfermeria/vigilancia.html |
| enfermeria/base.css | enfermeria/comun.html, enfermeria/demanda.html, enfermeria/educacion.html, enfermeria/inicio.html, enfermeria/preconsulta.html, enfermeria/seguimiento.html, enfermeria/vigilancia.html |
| enfermeria/comun.css | enfermeria/comun.html |
| enfermeria/comun.html | enfermeria/contacto.js |
| enfermeria/comun.js | enfermeria/comun.html |
| enfermeria/consulta.css | enfermeria/comun.html, enfermeria/educacion.html, enfermeria/inicio.html, enfermeria/preconsulta.html, enfermeria/seguimiento.html, enfermeria/vigilancia.html |
| enfermeria/contacto.js | enfermeria/index.html |
| enfermeria/demanda.css | enfermeria/demanda.html |
| enfermeria/demanda.html | enfermeria/contacto.js |
| enfermeria/demanda.js | enfermeria/demanda.html |
| enfermeria/educacion.css | enfermeria/educacion.html |
| enfermeria/educacion.html | enfermeria/contacto.js |
| enfermeria/educacion.js | enfermeria/educacion.html |
| enfermeria/escalas-comun.js | enfermeria/comun.html |
| enfermeria/escalas.js | enfermeria/preconsulta.html, enfermeria/seguimiento.html, enfermeria/vigilancia.html |
| enfermeria/ficha.css | enfermeria/index.html |
| enfermeria/ficha.js | enfermeria/index.html |
| enfermeria/historias.js | enfermeria/ficha.js |
| enfermeria/inicio.css | enfermeria/inicio.html |
| enfermeria/inicio.html | enfermeria/contacto.js |
| enfermeria/inicio.js | enfermeria/inicio.html |
| enfermeria/preconsulta.css | enfermeria/preconsulta.html |
| enfermeria/preconsulta.html | enfermeria/contacto.js |
| enfermeria/preconsulta.js | enfermeria/preconsulta.html |
| enfermeria/seguimiento.css | enfermeria/seguimiento.html |
| enfermeria/seguimiento.html | enfermeria/contacto.js |
| enfermeria/seguimiento.js | enfermeria/seguimiento.html |
| enfermeria/vigilancia.css | enfermeria/vigilancia.html |
| enfermeria/vigilancia.html | enfermeria/contacto.js |
| enfermeria/vigilancia.js | enfermeria/vigilancia.html |
| farmacia_style.css | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| modules/art03.js | primera_visita.html, seguimiento.html |
| modules/art03Cuerpo.js | primera_visita.html, seguimiento.html |
| modules/bloqueNinguna.js | primera_visita.html, seguimiento.html |
| modules/buscadorFarmacos.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html, primera_visita.html, seguimiento.html |
| modules/buscadorPacientes.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/cargadorExcel.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/catalogoFarmacos.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, primera_visita.html, seguimiento.html |
| modules/centroConfig.js | primera_visita.html, seguimiento.html |
| modules/cimaSearch.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html, primera_visita.html, seguimiento.html |
| modules/confirmarDescarte.js | farmacia_index.html, farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html, primera_visita.html, seguimiento.html |
| modules/cuestionarios.js | dashboard_paciente.html, estadisticas.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_seguimiento.html, primera_visita.html, seguimiento.html |
| modules/customSelect.js | dashboard_paciente.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/dataManager.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/drugAutocomplete.js | primera_visita.html, seguimiento.html |
| modules/drugCatalog.js | primera_visita.html, seguimiento.html |
| modules/exportManager.js | dashboard_paciente.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/farmacia_act_contract.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| modules/farmacia_act_payloads.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| modules/farmacia_ea_causality_detail.js | farmacia_dashboard_paciente.html, farmacia_seguimiento.html |
| modules/farmacia_ea_episode_state.js | farmacia_actividad_servicio.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| modules/farmacia_ea_invariants.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| modules/farmacia_ea_patient_projection.js | farmacia_actividad_servicio.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| modules/farmacia_ea_screen_model.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_renovaciones.html |
| modules/farmacia_export_boundary.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| modules/farmacia_proms_servicio.js | farmacia_primera_visita.html, farmacia_seguimiento.html |
| modules/fieldNormalizer.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/formController.js | dashboard_paciente.html, estadisticas.html, primera_visita.html, seguimiento.html |
| modules/home/home-bootstrap.js | index.html, nexus_home.html |
| modules/home/home-page.js | index.html, nexus_home.html |
| modules/home/home-renderer.js | index.html, nexus_home.html |
| modules/home/home-schema-validators.generated.js | index.html, nexus_home.html |
| modules/homunculus.js | dashboard_paciente.html, estadisticas.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/hubTools.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/mockPatients.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/nexus/acceso.js | enfermeria/contacto.js, script.js, scripts/farmacia_selector_profesional.js |
| modules/nexus/avisos.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, modules/nexus/piezas/nx-shell.js, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/nexus/fechas.js | enfermeria/ficha.js |
| modules/nexus/menus.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, modules/nexus/piezas/nx-shell.js, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/nexus/piezas/nx-aviso.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, modules/nexus/avisos.js, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/nexus/piezas/nx-ayuda.js | primera_visita.html, seguimiento.html |
| modules/nexus/piezas/nx-pestanas.js | enfermeria/ficha.js, estadisticas.html, farmacia_renovaciones.html |
| modules/nexus/piezas/nx-shell.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, modules/home/home-page.js, modules/r17/sesion.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/nexus/version.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, modules/nexus/piezas/nx-shell.js, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/paletaGraficos.js | estadisticas.html, farmacia_estadisticas.html |
| modules/pharmacyRequest.js | dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/platform/configuration-repository.js | index.html, nexus_home.html |
| modules/platform/platform-context.js | index.html, nexus_home.html |
| modules/prebiologicManager.js | dashboard_paciente.html, primera_visita.html, seguimiento.html |
| modules/profesionalesPrueba.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/r17/adaptador2c.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/r17/ajustes.css | primera_visita.html, seguimiento.html |
| modules/r17/clinica.js | primera_visita.html, seguimiento.html |
| modules/r17/formulario.js | primera_visita.html, seguimiento.html |
| modules/r17/historia.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/r17/motor2a.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/r17/puente.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/r17/tarjetas2b.css | primera_visita.html, seguimiento.html |
| modules/r17/tarjetas2b.js | primera_visita.html, seguimiento.html |
| modules/reumaAnalitica.js | dashboard_paciente.html, primera_visita.html, seguimiento.html |
| modules/reumaBorrador.js | primera_visita.html, seguimiento.html |
| modules/reumaCabecera.js | primera_visita.html, seguimiento.html |
| modules/reumaCobertura.js | estadisticas.html |
| modules/reumaConsulta.js | primera_visita.html, seguimiento.html |
| modules/reumaConsultaCampos.js | primera_visita.html, seguimiento.html |
| modules/reumaConsultaClinica.js | primera_visita.html, seguimiento.html |
| modules/reumaConsultaEscalas.js | primera_visita.html, seguimiento.html |
| modules/reumaCribado.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/reumaCurrentPatient.js | dashboard_paciente.html, dashboard_search.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/reumaDistribucion.js | primera_visita.html, seguimiento.html |
| modules/reumaEnCurso.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/reumaEstadisticasMedicacion.js | estadisticas.html |
| modules/reumaEvolucion.js | estadisticas.html |
| modules/reumaGraficoPng.js | estadisticas.html |
| modules/reumaHoja.js | modules/reumaWorker.js |
| modules/reumaIdentidad.js | primera_visita.html, seguimiento.html |
| modules/reumaImportar.js | primera_visita.html, seguimiento.html |
| modules/reumaIndicadores.js | primera_visita.html, seguimiento.html |
| modules/reumaInforme.js | estadisticas.html |
| modules/reumaInformePaciente.js | primera_visita.html, seguimiento.html |
| modules/reumaLector.js | primera_visita.html, seguimiento.html |
| modules/reumaLesVisita.js | primera_visita.html, seguimiento.html |
| modules/reumaMedicacionDatos.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/reumaMedicacionUI.js | primera_visita.html, seguimiento.html |
| modules/reumaMedicacionVigente.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/reumaMemoria.js | modules/r17/sesion.html, reuma_index.html |
| modules/reumaR17.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, modules/r17/sesion.html, modules/reumaHoja.js, modules/reumaWorker.js, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/reumaRecordatorios.js | estadisticas.html, seguimiento.html |
| modules/reumaSesion.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, modules/reumaWorker.js, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/reumaSjogrenVisita.js | primera_visita.html, seguimiento.html |
| modules/reumaWorker.js | modules/reumaMemoria.js |
| modules/reumaXml.js | modules/reumaHoja.js, modules/reumaWorker.js |
| modules/reumaZip.js | modules/reumaHoja.js, modules/reumaWorker.js |
| modules/reuma_act_contract.js | primera_visita.html, seguimiento.html |
| modules/reuma_export_boundary.js | primera_visita.html, seguimiento.html |
| modules/reuma_legacy_export_adapter.js | primera_visita.html, seguimiento.html |
| modules/reuma_mdhaq.js | primera_visita.html, seguimiento.html |
| modules/reuma_visit_profile.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/scoreCalculators.js | dashboard_paciente.html, estadisticas.html, farmacia_primera_visita.html, farmacia_seguimiento.html, primera_visita.html, reuma_index.html, seguimiento.html |
| modules/treatmentEventsManager.js | dashboard_paciente.html |
| modules/utils.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| nexus_home.css | index.html, nexus_home.html |
| script.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| scripts/farmacia_actividad_servicio.js | farmacia_actividad_servicio.html |
| scripts/farmacia_adherence_presentation.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html |
| scripts/farmacia_application_data_port.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_aviso_renovacion.js | farmacia_actividad_servicio.html, farmacia_dashboard_paciente.html, farmacia_index.html, farmacia_renovaciones.html, farmacia_seguimiento.html |
| scripts/farmacia_avisos_paciente.js | farmacia_actividad_servicio.html, farmacia_dashboard_paciente.html, farmacia_index.html, farmacia_renovaciones.html, farmacia_seguimiento.html |
| scripts/farmacia_bridge_ea_typed_codec.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_bridge_raw_ea_v21_core.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_bridge_raw_ea_v21_demo_context.js | farmacia_seguimiento.html |
| scripts/farmacia_bridge_raw_ea_v21_followup_adapter.js | farmacia_seguimiento.html |
| scripts/farmacia_bridge_raw_ea_v21_reader.js | farmacia_actividad_servicio.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_bridge_raw_ea_v21_workbook_context.js | farmacia_index.html, farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_bridge_v2_patient_selectors.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_bridge_v2_reader.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_codigos_patologia.js | dashboard_paciente.html, estadisticas.html, farmacia_dashboard_paciente.html, farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| scripts/farmacia_common.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_continuidad.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_cosentyx_informe_fixture.js | farmacia_estadisticas.html |
| scripts/farmacia_cosentyx_informe_model.js | farmacia_estadisticas.html |
| scripts/farmacia_current_patient_session.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_dashboard_longitudinal.js | farmacia_dashboard_longitudinal.html |
| scripts/farmacia_dashboard_paciente.js | farmacia_dashboard_paciente.html |
| scripts/farmacia_directorios.js | farmacia_farmacos.html, farmacia_profesionales.html |
| scripts/farmacia_drug_autocomplete.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_estadisticas.js | farmacia_estadisticas.html |
| scripts/farmacia_estadisticas_informes.js | farmacia_estadisticas.html |
| scripts/farmacia_excel_row_export.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_export_analitica_longitudinal.js | farmacia_estadisticas.html |
| scripts/farmacia_export_v2_context.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_export_v2_core.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_export_v2_first_visit_adapter.js | farmacia_primera_visita.html |
| scripts/farmacia_export_v2_followup_active_lines_adapter.js | farmacia_seguimiento.html |
| scripts/farmacia_export_v2_validation_adapter.js | farmacia_validacion.html |
| scripts/farmacia_ficha.js | farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_index.js | farmacia_dashboard_paciente.html, farmacia_index.html |
| scripts/farmacia_inicio_avisos.js | farmacia_index.html |
| scripts/farmacia_kisqali_informe_fixture.js | farmacia_estadisticas.html |
| scripts/farmacia_kisqali_informe_model.js | farmacia_estadisticas.html |
| scripts/farmacia_longitudinal_normalizer.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html |
| scripts/farmacia_longitudinal_raw_adapter.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html |
| scripts/farmacia_modo.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_patient_flow_runtime.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_patient_read_contract_v2.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_patient_read_facade_v2.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_pautas_catalog.js | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| scripts/farmacia_prebiologico.js | farmacia_actividad_servicio.html, farmacia_index.html |
| scripts/farmacia_primera_visita.js | farmacia_primera_visita.html |
| scripts/farmacia_raw_excel_data_source.js | farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_renovaciones.js | farmacia_renovaciones.html |
| scripts/farmacia_resumen_paciente.js | farmacia_dashboard_paciente.html, farmacia_index.html |
| scripts/farmacia_seguimiento.js | farmacia_seguimiento.html |
| scripts/farmacia_seguimiento_ea_causality_state.js | farmacia_seguimiento.html |
| scripts/farmacia_selector_profesional.js | farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_statistics_cohort.js | farmacia_estadisticas.html, farmacia_index.html |
| scripts/farmacia_tratamiento_common.js | farmacia_dashboard_paciente.html, farmacia_primera_visita.html, farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/farmacia_validacion.js | farmacia_validacion.html |
| scripts/farmacia_validacion_model.js | farmacia_seguimiento.html, farmacia_validacion.html |
| scripts/fh_eorden_parser.js | scripts/fh_intake_pipeline.js |
| scripts/fh_intake_apply.js | scripts/fh_eorden_parser.js, scripts/fh_intake_review_lifecycle.js, scripts/fh_intake_review_ui.js |
| scripts/fh_intake_pipeline.js | scripts/fh_intake_review_ui.js |
| scripts/fh_intake_presentation_context.js | scripts/fh_intake_review_ui.js |
| scripts/fh_intake_review_lifecycle.js | scripts/fh_intake_review_ui.js |
| scripts/fh_intake_review_ui.js | farmacia_validacion.html |
| scripts/fh_intake_segmenter.js | scripts/fh_intake_pipeline.js |
| scripts/fh_intake_ses_program.js | scripts/fh_intake_review_ui.js |
| scripts/fh_presalud_parser.js | scripts/fh_intake_pipeline.js |
| scripts/primera_visita_chips.js | primera_visita.html |
| scripts/reuma_patient_read_port.js | dashboard_paciente.html, dashboard_search.html, seguimiento.html |
| scripts/reuma_population_read_port.js | estadisticas.html |
| scripts/script_dashboard.js | dashboard_paciente.html |
| scripts/script_dashboard_search.js | dashboard_search.html |
| scripts/script_estadisticas.js | estadisticas.html |
| scripts/script_manage_professionals.js | manage_professionals.html |
| scripts/script_primera_visita.js | primera_visita.html |
| scripts/script_seguimiento.js | seguimiento.html |
| style.css | dashboard_paciente.html, dashboard_search.html, estadisticas.html, farmacia_actividad_servicio.html, farmacia_dashboard_longitudinal.html, farmacia_dashboard_paciente.html, farmacia_estadisticas.html, farmacia_farmacos.html, farmacia_index.html, farmacia_primera_visita.html, farmacia_profesionales.html, farmacia_renovaciones.html, farmacia_seguimiento.html, farmacia_validacion.html, manage_professionals.html, primera_visita.html, reuma_index.html, seguimiento.html |
| style_dashboard.css | dashboard_paciente.html |
| style_estadisticas.css | estadisticas.html |
| style_primera_visita.css | primera_visita.html, style_seguimiento.css |
| style_seguimiento.css | seguimiento.html |
