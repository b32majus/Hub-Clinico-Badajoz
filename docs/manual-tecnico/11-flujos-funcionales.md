# 11 · Recorridos funcionales de Nexus

## REU-19A/C · Recorrido de consulta y recordatorios

Buscar CIP, abrir ficha rápida, consultar panel o seguimiento y volver con Atrás a la ficha del mismo paciente. Si se ha registrado información, continuar el borrador protegido al regresar al formulario. La medicación vigente se diferencia de los cambios programados mediante texto y color; las salidas de visita son Historia Clínica, Estructurar BBDD y Solicitud FH. En seguimiento, los recordatorios se calculan sobre el historial cargado: actividad/PRO 6 meses, función/daño 12; ningún aviso genera una medición. [Ficha y controles](../ops/tramos/REU-19AC.md).

## Reuma · visualizadores y comunicación R17

Comparar la vista rápida y el panel a fecha de hoy con Seguimiento a la misma fecha. Cada episodio conserva su inicio conocido, la fecha de ajuste y el fin, cuando constan. Una modificación prevista se identifica aparte. En el histórico manda el corte del acto. Solo las visitas ofrecen comunicación a Farmacia. Revisar la selección expresa de cada línea, los valores cero de APs y el Schirmer de cada ojo en Sjögren. [Pruebas de REU-17](../ops/tramos/REU-17.md).

## REU-19B · TXT de AR con datos incompletos

En AR, primera visita y seguimiento, el TXT de historia clínica sale con lo recogido aunque falten índices, EVA, recuentos, ANA o analítica. Mantiene CIP, fecha, diagnóstico y las comprobaciones de formato y de tratamiento. La fila de Excel y la solicitud FH conservan sus requisitos. Los índices calculados sin articulaciones marcadas lo indican en el texto. Ficha [REU-19B](../ops/tramos/REU-19B.md).

## REU-09.2A · Consulta y seguimiento de Reuma

1. Cargar el libro, elegir profesional y buscar un CIP. En la vista rápida, **Revisar última visita** abre el formulario original en lectura. Si hay empate, elegir el acto. Recargar y comprobar la misma visita.
2. En **Registrar seguimiento**, comparar los antecedentes editables con la visita de origen. Distinguir «Ninguna» de un bloque sin marcar. Comprobar la fecha de ANA o HLA-B27 cuando exista y las líneas activas sin decisión nueva.
3. Editar un dato, abrir la ficha del mismo paciente y volver a la visita. Probar F5 y cancelar el cambio de libro. Verificar que la búsqueda de otra persona está bloqueada. Antes de ceder el puesto, usar **Terminar**.

Ver [alcance y pruebas](../ops/tramos/REU-09.2A.md).

## REU-09.1 · Medicación de Reuma en revisión

1. En Primera visita, seleccionar la presentación en la categoría, consignar pauta y revisar dosis y vía. La línea se registra como prescripción. La fecha efectiva de inicio no se deduce. El apartado de tratamientos previos pertenece a la anamnesis.
2. En Seguimiento, utilizar las prescripciones de la última visita. Cada línea comienza sin decisión y sin selección para FH. Mantener permite indicar adherencia. Ajustar conserva la referencia anterior y permite seleccionar otra presentación del mismo principio activo si ambos constan. Para otro tratamiento, discontinuar y añadir la nueva prescripción. Discontinuar permite registrar el motivo y los efectos adversos.
3. Marcar Inicio o Switch en cada línea que corresponda. Si se ha discontinuado, solo aparece Notificar a FH. Usar Copiar comunicación a FH y revisar el texto. Las bajas se separan de los inicios y cambios. No hay envío, confirmación ni intervención sobre la dispensación.
4. Copiar TXT, después la fila de Excel, guardar y reabrir el libro. Confirmar que no reaparecen bajas ni elecciones de la visita anterior. El borrador de pestaña sí restaura las elecciones del acto en curso si se acepta continuar tras F5. Consultar el [contrato de revisión](04-excel-reuma.md) y la [ficha](../ops/tramos/REU-09.1.md).

> [REU-08 · Revisión de analítica](../ops/tramos/REU-08.md). Cargar la plantilla opcional y abrir Pruebas complementarias. Registrar sangre y orina con distintas fechas. Cambiar de 24 horas a cociente, comprobar el borrado del valor incompatible y elegir la unidad. Probar un límite de PCR sin convertirlo en una cifra exacta. Comparar la nota con la fila, guardar, reabrir y revisar desde el panel y el seguimiento. Vincular una muestra previa sin copiar sus resultados. V2 y REU-07 mantienen las capturas anteriores.

## Antecedentes de revisión

> [REU-07 · Cabecera, diagnósticos y biomarcadores](../REU07_CABECERA.md). #1188 en revisión sobre #1184. Primera visita y seguimiento de AR, APs, EspA, LES y Sjögren. V2 conserva 646 columnas. La plantilla opcional añade `Situacion_Diagnostica` en la posición 647. Sin fusión ni publicación. Cambiar primario, comprobar CIE, registrar un secundario y revisar la situación anterior al reabrir. Verificar que un resultado histórico no rellena el actual.

> [Rama de revisión #1179 · REU-00 a 05](../ReumaNEXus_Plan_LES_Sjogren_R01.md). En ambas visitas comprobar manifestaciones explícitas y F5 tras retirar brote. Comparar la nota, la fila de 646 y el texto de solicitud con valores distintos de PCR, VSG y EVA. No enviar solicitudes.

Guía para mantener el candidato local R22, documentado a partir de R17 el 27 de diciembre de 2026. La base publicada es [f5d9862](https://github.com/b32majus/Hub-Clinico-Badajoz/commit/f5d9862ffebb99bfa0132aa6025bb86c683903b2). Los cambios locales se identifican en el [estado de trabajo](../ops/WORK_ORDER_STATUS.md). Consultar el código de la copia que se va a intervenir. Los ejemplos usan datos sintéticos.

## Cómo investigar una incidencia

1. Anota la versión, el módulo, el profesional de prueba, el libro, la acción y el resultado esperado. Identifica el paciente, la solicitud o la línea a la que pertenece el dato. No incluyas identificadores reales en informes.
2. Busca la página en el [mapa de páginas](01-mapa.md). Si conoces el archivo que cambia, consulta sus consumidores en el [mapa de recursos](09-dependencias.md). La [matriz de mantenimiento](10-mantenimiento.md) añade eventos y salidas que el mapa no descubre.
3. Sigue el dato desde el origen. Comprueba en qué paso difieren el valor recibido, el que se muestra, el que se entrega y el que se recupera. Conserva vacíos, ceros, procedencia e identidad.
4. Repite el recorrido con la prueba indicada. Los nombres de prueba enlazan al programa existente. Su presencia indica dónde investigar. Para acreditar un resultado, registra ejecución, versión y límites según el [capítulo 03](03-comprobaciones.md).

## 1. Entrada y relevo de profesional

| Entrada | Qué seguir | Punto de control |
|---|---|---|
| `index.html` y `nexus_home.html` | [Carga de configuración](../../modules/home/home-bootstrap.js) y [presentación](../../modules/home/home-renderer.js). Las dos portadas deben seguir siendo equivalentes. | Confirmar los destinos. El paso por la portada no transfiere un paciente entre módulos. |
| `reuma_index.html` | [Inicio de Reuma](../../script.js), [lector de Excel](../../modules/cargadorExcel.js) y [copia de trabajo](../../modules/dataManager.js). | Distinguir la copia del navegador del archivo de origen. |
| `farmacia_index.html` | [Selector de profesional y libro](../../scripts/farmacia_selector_profesional.js), [modo de trabajo](../../scripts/farmacia_modo.js) y [lector de Farmacia](../../scripts/farmacia_bridge_v2_reader.js). | En la demo local elegir profesional y cargar el [libro de continuidad sintético](../../templates/PROMueve_FH_Continuidad_DEMO.xlsx). |
| `manage_professionals.html` y `farmacia_profesionales.html` | [Gestión en Reuma](../../scripts/script_manage_professionals.js), [profesionales de prueba](../../modules/profesionalesPrueba.js) y selector de Farmacia. | Distinguir la selección de turno de una autenticación institucional. |

La [barra común](../../modules/nexus/piezas/nx-shell.js) maneja `DATOS_TURNO`. Al añadir una clave de sesión, revisa su propietario y su retirada al terminar. En una misma pestaña, abre ambos módulos con datos ficticios, termina el turno y vuelve con Atrás. El siguiente profesional no debe recuperar la ficha anterior. Prueba otra pestaña por separado. Consulta los límites de recuperación en el [capítulo 06](06-borrador-y-datos-navegador.md).

**Sustituir el libro de FH · R25 y R27.** La entrada y el panel de Inicio comparten `importFile` y `parseWorkbook` en [farmacia_common.js](../../scripts/farmacia_common.js). El lector valida el candidato y agrupa las filas. Antes de guardar, cambiar la fuente de datos o cerrar el contexto, `confirmarSustitucion` compara con el modelo activo de la pestaña. `compararLibros` coteja el conjunto de filas por hoja y `source_event_id` en la copia íntegra. Compara los valores de todas las columnas, incluidas las referencias de paciente y acto. El orden, el nombre del archivo, la posición y el número total de filas no identifican un acto.

Si faltan actos o ha cambiado el contenido de uno ya registrado, se distinguen los recuentos sin identificadores. Cancelar mantiene la copia activa y la ficha. Aceptar permite continuar con el control previo de cambios sin guardar, que también puede cancelar la sustitución. Si la página ya no representa la copia compartida, recargar antes de reintentar. No se guarda un histórico adicional. El control no determina la vigencia de la primera copia ni compara entre sesiones. Para comprobar un pegado pendiente, véase el capítulo 05.

**Reproducción.** Con los libros sintéticos de R23, el cierre de 29 filas tiene 28 actos. Proponer la versión de 25 filas y 25 actos debe avisar de tres ausentes. Cancelar, recargar y comprobar cero respuestas por gestionar. Aceptar la copia anterior hace reaparecer tres gestiones. Recuperar la de cierre sin gestionarlas de nuevo. Probar también igual cantidad con actos diferentes y carga de un libro inválido.

**Pruebas** · [Equivalencia de las portadas](../../tools/nexus_home_root_equivalence_check.mjs) · [Sesión](../../tools/nexus_sesion_r14_browser_check.mjs) · [Libro compartido](../../tools/farmacia_libro_compartido_browser_check.mjs).

### ENF-041

[Enfermería de Reuma](../../enfermeria/index.html) es un módulo de demostración de la portada sintética. La entrada procede del registro de módulos, perfil, manifiesto y vista de disponibilidad. La portada resuelve la entrada en PlatformContext. «Otros módulos» acepta para Enfermería solo la ruta exacta del contenedor. ENF-04.1 identifica el formulario dentro de la versión común del sitio. No se asigna un profesional de otra sesión. Los únicos pacientes son casos ficticios. El perfil sintético no acredita cualificación clínica para un hospital.

1. Abrir la portada con prefijo de proyecto y elegir Enfermería de Reuma. En Preconsulta, intentar incorporar sin completar y comprobar el bloqueo. Cargar respuestas de ejemplo y pulsar «Incorporar al contacto».
2. Añadir educación o técnica en la misma ficha. Comprobar que la cabecera permanece bloqueada. La barra vuelve al resumen al incorporar. La captura es explícita. Los seis borradores completos permanecen independientes.
3. En el resumen se pueden añadir tareas y vincular una medición sin repetirla. El titular se mantiene hasta la aceptación. Descargar JSON para revisar los datos de la versión y los hitos. La copia de cada formulario solo contiene su propia fila.
4. Volver mediante «NEXus». Comprobar que cancelar conserva el registro y confirmar lo descarta. La recarga pierde los contactos. La demo no usa los libros, el almacenamiento de los otros módulos ni envía avisos. El circuito sintético de comunicación de señales requiere validación local antes de cualquier uso asistencial. La integración con el Excel de Enfermería descrita en la sección 3 pertenece al circuito de Farmacia y es independiente.

El [adaptador](../../enfermeria/adaptador.js) normaliza el resultado de cada formulario. El [control de contactos](../../enfermeria/contacto.js) gestiona la navegación interna, tareas y versiones. Los recursos de la carpeta llevan huellas propias de contenido (SHA-256 con LF, doce primeros caracteres). Al modificar uno, actualizar primero el recurso, después su página, la tabla de pantallas y finalmente la referencia de la portada del módulo. Las pruebas de [prefijo y navegación](../../tools/nexus_home_hosted_prefix_browser_check.mjs) cubren la entrada, el bloqueo, el vínculo y el retorno.

## 2. Reuma · buscar, editar y recuperar una visita

- En `dashboard_search.html`, parte de la [búsqueda](../../scripts/script_dashboard_search.js). Para `dashboard_paciente.html`, contrasta el [lector individual](../../scripts/reuma_patient_read_port.js) con la [ficha](../../scripts/script_dashboard.js). La selección activa se maneja en [reumaCurrentPatient.js](../../modules/reumaCurrentPatient.js).
- En `primera_visita.html` y `seguimiento.html`, identifica cuándo se completa la restauración. [reumaIdentidad.js](../../modules/reumaIdentidad.js) protege el CIP fijado y [reumaBorrador.js](../../modules/reumaBorrador.js) recupera la ficha compatible. Si se edita un CIP ya fijado, comprueba los bloqueos de nota, fila, solicitud y guardado antes de resolver el cambio. Cancelar y descartar tienen efectos diferentes.
- Prueba la nota cuando se emita `nx-formulario-listo`. Para la fila sigue [la frontera de exportación](../../modules/reuma_export_boundary.js) y [el adaptador](../../modules/reuma_legacy_export_adapter.js). Para el cambio de columnas consulta el [capítulo 04](04-excel-reuma.md). Una solicitud preparada para Farmacia no acredita una validación de Farmacia.
- REU-23B/C/D: quitar chip de patología con filtros adicionales o limpiar todo conserva sincronía de opciones e índices; en Primera visita APs, PASI/BSA numéricos alimentan MDA, TXT y R17 existentes, sin arrastre a otra patología. El borrador se comprobó; relectura de acto cerrado de primera visita APs sigue pendiente. [Evidencia](../ops/tramos/REU-23BCD.md).
- En `estadisticas.html`, comprueba el [lector de población](../../scripts/reuma_population_read_port.js), la [vista y sus filtros](../../scripts/script_estadisticas.js) y el CSV. Compara los registros de la cohorte filtrada, además del recuento.

**Pruebas** · [Recarga del borrador](../../tools/reuma_borrador_f5_browser_check.mjs) · [Paciente nuevo](../../tools/reuma_seguimiento_nuevo_paciente_browser_check.mjs) · [Solicitud a Farmacia](../../tools/reuma_fh_request_handoff_browser_check.mjs) · [CSV filtrado](../../tools/reuma_estadisticas_csv_filtered_cohort_browser_check.mjs).

## 3. Enfermería · del Excel a Pendientes y Validación

**Alcance local.** v6 sigue disponible. El lector de v11.1 y v12 identifica las tres hojas de 22 columnas y exige las fórmulas de Estado y Motivo. Leer con sheetStubs en Enfermería para conservar las fórmulas sin caché de la plantilla vacía. Una solicitud con CIP necesita el resultado calculado en Excel. La comprobación de fórmulas reconoce rasgos de versión y no certifica que el libro sea auténtico.

| Paso | Implementación | Qué contrastar |
|---|---|---|
| Leer el libro | [farmacia_common.js](../../scripts/farmacia_common.js) · `resolveEnfermeriaV6ClinicalSheets`, `collectEnfermeriaV6Candidates` para v6, `leerEnfermeria11` y `leerRespuestasRen` para el circuito nuevo | Servicio de la fila y de la hoja, cabeceras, estado literal y `solicitud_id`. Revisar valores ausentes y duplicados. |
| Conciliar | Mismo archivo · `collectFHValidationActsBySolicitudId` y `reconcileEnfermeriaSolicitud` | La correspondencia se establece por solicitud. Dos solicitudes de un CIP son dos casos. Un conflicto terminal exige revisión. |
| Clasificar | [farmacia_common.js](../../scripts/farmacia_common.js) · `classifyEnfermeriaState` sirve a [Inicio](../../scripts/farmacia_index.js) y [Pendientes](../../scripts/farmacia_actividad_servicio.js). | Probar bloqueos posteriores al primer OK y conflictos. El primer OK conserva su valor histórico. Solo el estado actual habilita la revisión de la solicitud. |
| Abrir Validación | `farmacia_validacion.html` y [su controlador](../../scripts/farmacia_validacion.js) · `mostrarOrigenEnfermeria`, `applyEnfermeriaPrebioChips` y `visibleRequestedDateForExport` | Comprobar la solicitud superior y los resultados prebiológicos por separado. Revisar los campos vacíos al cambiar de paciente. |
| Exportar y volver a cargar | `visibleSolicitudIdForExport` y [continuidad](../../scripts/farmacia_continuidad.js) | Comparar el `request_id` de la fila con el `solicitud_id` de origen y la conciliación tras relectura. |

**Caso de diagnóstico.** Con dos solicitudes sintéticas de un CIP, una en vigilancia y otra con OK FARMACIA, localizar ambas por su identificador. Solo la segunda puede entrar en la cola de validación por ese estado. Registrar una decisión explícita sobre la segunda, pegar la fila en el libro de Farmacia y volver a cargarlo. Comprobar que la primera conserva su estado. OK FARMACIA abre la revisión farmacéutica. El resultado depende del acto de Farmacia.

**Fechas y origen.** D y R son inclusión y primer OK. La diferencia en días alimenta el indicador de Enfermería. P expresa aptitud desde una fecha y Q el estado actual. La fecha de solicitud médica se registra en Validación. La información original se consulta junto a la solicitud. FH registra su propia revisión debajo. IGRA no aporta un Mantoux. Probar la salida con una fecha médica distinta de D, R y P.

**Pruebas** · [Lectura v6](../../tools/farmacia_enfermeria_v6_import_check.mjs) · [Campos de Validación](../../tools/farmacia_validacion_enfermeria_import_check.mjs) · [Pendientes](../../tools/farmacia_pendientes_queue_browser_check.mjs) · [Conciliación y traspaso](../../tools/farmacia_reconcil_handoff_browser_check.mjs).

## 4. Farmacia · validar, atender y releer

| Pantalla | Punto de entrada y salida | Comprobación |
|---|---|---|
| `farmacia_validacion.html` | [Controlador](../../scripts/farmacia_validacion.js) y [adaptador de Validación](../../scripts/farmacia_export_v2_validation_adapter.js) | Diferenciar lo solicitado y lo validado. Mantener el identificador de solicitud en la fila pertinente. |
| `farmacia_primera_visita.html` | [Primera visita](../../scripts/farmacia_primera_visita.js) y [adaptador](../../scripts/farmacia_export_v2_first_visit_adapter.js) | Una visita por sí sola no confiere el resultado «validado». Probar una visita sin validación previa. |
| `farmacia_seguimiento.html` | [Seguimiento](../../scripts/farmacia_seguimiento.js) · `validarControlesLinea` y `segLineConflict`. Revisar [líneas activas](../../scripts/farmacia_export_v2_followup_active_lines_adapter.js) y [episodios](../../scripts/farmacia_bridge_raw_ea_v21_followup_adapter.js). | Con dos líneas, cambiar la segunda y contrastar el motivo, el texto y las filas de cada fármaco. |
| `farmacia_farmacos.html` | [Catálogo](../../modules/catalogoFarmacos.js), [buscador](../../modules/buscadorFarmacos.js) y [módulo común](../../scripts/farmacia_common.js) | En los formularios consumidores, seleccionar un nombre no debe escribir ni sobrescribir dosis, vía, pauta o decisión terapéutica. |

**Transferencia local.** Para la demo de continuidad, sigue el [capítulo 05](05-fronteras-exportacion.md). La plantilla de Farmacia tiene 168 columnas. Las primeras 154 corresponden a V2 y las 14 restantes a su extensión. Comprueba el productor de cada tipo de fila antes de cambiar el lector. La entrega manual requiere pegar una vez en la hoja indicada, guardar el libro y cargarlo de nuevo. Si falla la copia, comprueba el contenido antes de reintentar. Contrasta acto, paciente y línea tras la relectura.

**Pruebas** · [Continuidad](../../tools/farmacia_continuidad_browser_check.mjs) · [Decisión por línea](../../tools/farmacia_seguimiento_destino_browser_check.mjs) · [Catálogo](../../tools/catalogo_lector_unico_browser_check.mjs).

## 5. Farmacia · cuestionarios, ficha y estadísticas

Primero revisa [las definiciones compartidas](../../modules/cuestionarios.js) y la [matriz de consumidores](12-cuestionarios.md). El [adaptador de FH](../../modules/farmacia_proms_servicio.js) enlaza los controles y la suma. En DLQI comprueba la pregunta 7 en ambos sentidos, la 9, cero, parcial, versión y relectura histórica.

Sigue el valor por `promIssue` en [el núcleo de exportación](../../scripts/farmacia_export_v2_core.js) y el [lector](../../scripts/farmacia_bridge_v2_reader.js). Compara la fecha de medición con la fecha de la visita. Si los datos se recuperan bien, revisa `presentacionProm` en [la presentación compartida](../../scripts/farmacia_patient_flow_runtime.js).

- `farmacia_dashboard_paciente.html` y `farmacia_dashboard_longitudinal.html` tienen [controladores de paciente](../../scripts/farmacia_dashboard_paciente.js) y [longitudinal](../../scripts/farmacia_dashboard_longitudinal.js) distintos. Comprueba también la ficha rápida. La vista longitudinal es de demostración.
- En `farmacia_estadisticas.html` revisa [estadísticas](../../scripts/farmacia_estadisticas.js), [informes](../../scripts/farmacia_estadisticas_informes.js) y CSV. Verifica qué fuente usa cada salida antes de comparar cifras con la ficha individual.

**Pruebas** · [Cálculo](../../tools/farmacia_proms_servicio_check.js) · [Visitas](../../tools/farmacia_proms_servicio_browser_check.mjs) · [Integridad y relectura](../../tools/farmacia_integridad_r13_browser_check.mjs).

## 6. Farmacia · renovaciones y recogidas

[Reglas de los avisos](../contracts/FARMACIA_AVISOS_PACIENTE_CONTRACT.md) · [Contrato de intercambio con Enfermería](../contracts/FARMACIA_RENEWAL_HANDOFF_CONTRACT.md). El primero describe la bandeja de Farmacia. El segundo conserva el diseño N0. El retorno manual de v12 se documenta en el primero.

1. [farmacia_avisos_paciente.js](../../scripts/farmacia_avisos_paciente.js) calcula `renovaciones` y `recogidas`. La regla de la aplicación usa 365 días desde la última validación válida o renovación registrada y avisa desde 60 días antes. Es una fecha calculada, sin consulta a la receta institucional. Si falta el identificador de línea, la agrupación por nombre puede producir colisiones. No usarla como prueba de identidad para un retorno.
2. Contrasta [las tarjetas de Inicio](../../scripts/farmacia_inicio_avisos.js), el [aviso individual](../../scripts/farmacia_aviso_renovacion.js) de ficha rápida y Seguimiento, y [la página por servicio](../../scripts/farmacia_renovaciones.js) en `farmacia_renovaciones.html`. Usa la misma fecha de prueba y revisa el filtro de servicio.
3. Distingue las salidas del portapapeles.

| Acción | Salida | Qué ocurre al recargar |
|---|---|---|
| Copiar para Enfermería | `copiarParaEnfermeria` y `paraEnfermeria` generan A a E sin cabecera. Se omiten los ciclos ya cargados. | Al importar la respuesta, `resolverRespuestas` contrasta el ciclo con el libro FH y `renderRespuestas` presenta la tarjeta. |
| Copiar para Excel, en Renovaciones | `copiarExcelRenovaciones` produce CIP, fármaco, caducidad y días. Sin identificador de renovación. | El listado informativo por sí solo no modifica el libro ni comunica una resolución. |
| Renovado, No se renueva o acción de recogida | `filaAccion` produce `pharmacy_worklist_action`. El adaptador local añade 14 celdas vacías al bloque de 154 para el libro de Farmacia. | La pantalla puede cambiar temporalmente. Verificar la acción después de pegar, guardar y volver a cargar el libro. |

**Caso de diagnóstico.** Si un aviso reaparece, comprueba qué salida se copió, la hoja de destino, la fecha, la línea y el libro realmente recargado. No repitas la acción hasta descartar una fila ya registrada. En v12, confirmar una renovación genera una fila fechada. En caso de no renovación, `desdeRespuestaRenovacion` y `segLineConflict` protegen la suspensión en Seguimiento. Comprobar la línea activa, fecha, motivo y persistencia al reabrir el libro.

**Pruebas** · [Reglas por paciente](../../tools/farmacia_avisos_paciente_check.js) · [Pantalla y portapapeles](../../tools/farmacia_renovaciones_browser_check.mjs).

## Cómo ampliar esta guía

Actualiza el apartado del recorrido que cambia. Indica el rol, la acción, la identidad que viaja, el origen, la función que decide, los consumidores, las salidas y la prueba de relectura o de fallo. Cita el contrato y el programa reproducible. Si una relación solo está prevista, identifícala como pendiente y enlaza su decisión cuando exista. El detalle de la ejecución corresponde al estado de trabajo.

<a id="r27"></a>

## R27 · De la solicitud al seguimiento

En la plantilla de 168 columnas se mantiene una primera visita por paciente. La explicación y el aprendizaje de un nuevo tratamiento motivan estudiar un registro por episodio. La formación no se presume realizada al cambiar el fármaco.

1. Registrar dos solicitudes para el mismo paciente sintético, una de Dermatología y otra de Reuma. Validar cada una, pegarla en su hoja, guardar y volver a cargar el libro. El CIP identifica a la persona. El servicio y la indicación delimitan qué decisiones son compatibles. Si existe una sola coincidencia, se muestra la procedencia. Cuando hay varias, FH debe elegir. La entrada directa es independiente.
2. En Primera visita, comprobar el selector, la tarjeta y la nota. La imagen de la línea que quedó registrada en la visita prevalece al volver a abrirla. La referencia de una validación aplicada se conserva en `clinical_observations_json` con código `validacion_origen_fh` y el `source_event_id` de la decisión. No se rellena el resultado de Validación en la fila de Primera visita.
3. Cambiar a mano el producto en ambas pantallas. Los valores del anterior pasan a revisión. Al seleccionar una presentación concreta, la dosis y la vía propuestas pueden editarse. Revisarlas antes de copiar. Cancelar debe conservar el portapapeles. La nueva pauta y la inducción requieren datos explícitos. Verificar de nuevo el resultado tras pegar y reabrir el libro.

4. Copiar un seguimiento. Volver a Inicio, regresar y recuperar la copia. Repetir con una nota distinta. Cancelar las dos preguntas conserva el original. Recuperar la copia original no incorpora las ediciones posteriores. Para registrar otro acto, cerrar la visita, guardar e importar el libro que corresponda. Si se descartó una copia sin pegar, no reutilizar el texto descartado.
5. Con una copia pendiente, intentar copiar desde cada una de las otras dos pantallas. Cancelar y comprobar el portapapeles. Pegar en el libro de prueba, guardar, cargarlo y repetir. Cambiar solo el texto de una observación en una segunda copia del archivo, proponer la sustitución, cancelar y volver a cargar la página. Debe mantenerse el original.
6. Recargar Validación y Primera visita durante un alta. Aceptar la recuperación una vez y descartarla en otra prueba. Repetir en Seguimiento antes y después de escribir una fecha. Revisar la línea seleccionada, la indicación, la nota y el contenido de Excel.
7. Si la decisión está pendiente o fue denegada, revisar su fecha y el contexto. Una entrada independiente no puede registrarse como validada. Probar también el aviso de fecha anterior a la primera visita, su cancelación y el registro retrospectivo. No utilizar la fecha de formación como inicio real. En una denegación sin relación terapéutica, completar el dato indicado y comprobar que el rechazo no cambió el portapapeles.

**Regresión** · [Continuidad](../../tools/farmacia_continuidad_browser_check.mjs), [catálogo](../../tools/farmacia_validacion_manual_requested_cima_check.mjs), [BIFIMED](../../tools/farmacia_validacion_bifimed_browser_check.mjs), [relectura](../../tools/farmacia_patient_flow_cutover_browser_check.mjs) y [destino y fecha](../../tools/farmacia_seguimiento_destino_browser_check.mjs).

**Límite** · Esta demo trabaja con identificadores sintéticos y una copia local. Falta validar en el entorno de destino el pegado real, la concurrencia y el criterio de FH sobre la formación por episodio. La aplicación no demuestra que un profesional haya explicado un nuevo tratamiento.

<a id="r28"></a>

## R28 · Validar y retomar una solicitud

1. En Inicio, cargar los libros sintéticos de FH y Enfermería. En Pendientes, abrir la tarjeta por ID. Dos solicitudes de la misma persona se gestionan por separado. Ante «Revisar correspondencia», cotejar los originales de ambos libros antes de continuar. No usar la coincidencia del CIP como sustituto del ID.
2. En la parte superior, comparar el original y la solicitud revisada. En Reumatología y Digestivo completar solo lo que figure en la solicitud médica. En Dermatología comprobar las rectificaciones aceptadas desde e-Orden o PreSalud. Probar un texto de otro paciente y comprobar que la propuesta queda bloqueada. Los resultados de Enfermería conservan su literal, incluida la profilaxis. La ausencia de verificación de FH no indica una prueba pendiente.
3. Revisar tipo y fecha médica. Un cambio o una adición solo registra la modalidad. Para renovar, abrir Pendientes y seguir el circuito de renovación. Una fecha posterior al acto impide ambas copias. Un pendiente puede carecer de fecha. Si se desconoce al cerrar, documentar la excepción al copiar. El motivo se incorpora a las observaciones del acto y la fecha se mantiene vacía.
4. Si FH conserva lo solicitado, pulsar «Validar tratamiento solicitado sin cambios». Si ajusta el tratamiento, conservar la solicitud y seleccionar «Modificado respecto al solicitado». Revisar las diferencias y anotar el motivo en las observaciones de FH cuando proceda. Una presentación concreta puede proponer valores editables. Probar tres productos consecutivos y comprobar que el tercero no conserva la dosis ni la vía del segundo.
5. Elegir la decisión. Un pendiente requiere qué falta. Una denegación requiere motivo y «No se valida tratamiento». Al salir de Validado se puede cancelar o apartar los datos para revisión. El bloque apartado no aparece en JARA ni en la fila. Comprobar que cancelar conserva el portapapeles.
6. Copiar la fila, pegarla una sola vez en la hoja del servicio, guardar y reimportar. «Continuar revisión» muestra el último pendiente compatible, su fecha, responsable y motivo. Recupera la fecha médica explícita. El profesional decide de nuevo y añade otra fila. El acto terminal determina la acción de la tarjeta y se conserva el historial.

**Pruebas reproducibles.** Ejecutar desde la raíz con Node y el entorno de navegador del repositorio. Usar `node tools/farmacia_reconcil_check.mjs`, `node tools/farmacia_reconcil_handoff_browser_check.mjs`, `node tools/farmacia_continuidad_browser_check.mjs`, `node tools/farmacia_validacion_manual_requested_cima_check.mjs` y `node tools/farmacia_integridad_r13_browser_check.mjs`. Repetir el recorrido al cambiar de turno y después de recargar. Verificar los dos libros, la consola, las filas relacionadas y la ausencia de acciones de cita en conflictos.

**Límite.** El navegador comprueba el portapapeles y la relectura de un libro sintético. Falta que FH contraste el pegado en JARA y Excel de escritorio, el trabajo concurrente y la usabilidad en destino. Se conserva la primera visita única por paciente. La realización de la inducción se documenta en esa visita.

<a id="r29"></a>

## R29 · Comprobar una primera visita en consulta

1. Abrir la plantilla sintética en Inicio. Entrar por una validación y comprobar el origen y los campos visibles. El día del acto farmacéutico puede diferir del inicio, la dispensación y la administración. Una visita anterior a la decisión admite corregir la fecha o explicar el registro independiente en las notas.
2. Cambiar una presentación y revisar lo que corresponde al producto nuevo. Verificar que la inducción anterior se retira, que una propuesta explícitamente borrada sigue vacía y que Otra pauta conserva el texto, incluso si contiene la palabra «semanal».
3. Cuando corresponda, registrar un cuestionario parcial y cancelar un cambio de indicación. Confirmar que se conserva. Verificar el informe, copiar la fila, pegar una vez, guardar el Excel y abrirlo en otra sesión con otro profesional. La visita guardada solo permite copiar el informe original.
4. Abrir Seguimiento y contrastar la fecha de la primera visita de FH. Solo mostrar el inicio de línea si se conoce. Comparar la indicación y la pauta con la fila guardada. Repetir con Digestivo → Otro desde Inicio. Confirmar que los códigos de otro paciente desaparecen al cambiar de CIP.

[Casos sintéticos y límites de R29](../ops/tramos/WO-FH-R29-281226.md) · [Prueba de navegador](../../tools/farmacia_primera_visita_r29_browser_check.mjs).
