# 11 · Recorridos funcionales de Nexus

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

**Sustituir el libro de FH · R25.** La entrada y el panel de Inicio comparten `importFile` y `parseWorkbook` en [farmacia_common.js](../../scripts/farmacia_common.js). El lector valida el candidato y agrupa las filas. Antes de guardar, cambiar la fuente de datos o cerrar el contexto, `confirmarSustitucion` compara con el modelo activo de la pestaña. `actosAusentes` busca cada acto por la combinación de `source_event_id`, `event_id`, `patient_id` y `event_type`. El orden, el nombre del archivo, la posición y el número total de filas no identifican un acto.

Si faltan actos, se muestran los recuentos sin identificadores. Cancelar mantiene la copia activa y la ficha. Aceptar permite continuar con el control previo de cambios sin guardar, que también puede cancelar la sustitución. Si la página ya no representa la copia compartida, recargar antes de reintentar. No se guarda un histórico adicional. El control no detecta cambios internos bajo la misma identidad, la vigencia de la primera copia, otras sesiones ni filas que todavía no se hayan incorporado al Excel.

**Reproducción.** Con los libros sintéticos de R23, el cierre de 29 filas tiene 28 actos. Proponer la versión de 25 filas y 25 actos debe avisar de tres ausentes. Cancelar, recargar y comprobar cero respuestas por gestionar. Aceptar la copia anterior hace reaparecer tres gestiones. Recuperar la de cierre sin gestionarlas de nuevo. Probar también igual cantidad con actos diferentes y carga de un libro inválido.

**Pruebas** · [Equivalencia de las portadas](../../tools/nexus_home_root_equivalence_check.mjs) · [Sesión](../../tools/nexus_sesion_r14_browser_check.mjs) · [Libro compartido](../../tools/farmacia_libro_compartido_browser_check.mjs).

## 2. Reuma · buscar, editar y recuperar una visita

- En `dashboard_search.html`, parte de la [búsqueda](../../scripts/script_dashboard_search.js). Para `dashboard_paciente.html`, contrasta el [lector individual](../../scripts/reuma_patient_read_port.js) con la [ficha](../../scripts/script_dashboard.js). La selección activa se maneja en [reumaCurrentPatient.js](../../modules/reumaCurrentPatient.js).
- En `primera_visita.html` y `seguimiento.html`, identifica cuándo se completa la restauración. [reumaIdentidad.js](../../modules/reumaIdentidad.js) protege el CIP fijado y [reumaBorrador.js](../../modules/reumaBorrador.js) recupera la ficha compatible. Si se edita un CIP ya fijado, comprueba los bloqueos de nota, fila, solicitud y guardado antes de resolver el cambio. Cancelar y descartar tienen efectos diferentes.
- Prueba la nota cuando se emita `nx-formulario-listo`. Para la fila sigue [la frontera de exportación](../../modules/reuma_export_boundary.js) y [el adaptador](../../modules/reuma_legacy_export_adapter.js). Para el cambio de columnas consulta el [capítulo 04](04-excel-reuma.md). Una solicitud preparada para Farmacia no acredita una validación de Farmacia.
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

## Derma HS

D04 · #1181. Solo demostración sintética. En [la vista de Derma](../../previews/derma/index.html), abrir turno con profesional y libro de prueba. Seleccionar primera visita o seguimiento, buscar `DEMO-HS-001` y elegir Hidradenitis supurativa. El diagnóstico secundario opcional pertenece al acto de PsO o HS y no cambia la patología principal.

| Paso | Datos y reglas | Prueba de aceptación |
|---|---|---|
| Primera | Historia de inicio, riesgo, evolución, actividad, síntomas, DLQI, ecografía, tratamientos, prebiológico, cirugía, solicitud y plan. | Sin basal heredado. Ninguna lesión viene precargada. |
| Seguimiento | La evolución se presenta primero. Solo el caso HS de ejemplo aporta una visita previa con valor 12 y una línea con basal 20. | Con IHS4 de 9, la reducción es del 25 % respecto a la anterior. Con la misma línea y el basal confirmados es del 55 % respecto al inicio. |
| Exploración | `hs_actividad.mjs` identifica 18 localizaciones. Por fila se anotan nódulos inflamatorios, abscesos, fístulas no drenantes y drenantes. Subtotal en vivo. `ihs4.mjs` es el mismo cálculo de #1177. | Un nódulo, dos abscesos y una fístula drenante suman 9. Variar las no drenantes no altera el índice. Ni ecografía ni antecedentes se suman. |
| Cobertura | Cada región iniciada requiere cuatro enteros no negativos. Se pueden confirmar sus ceros. Otras regiones quedan vacías. La ausencia global se confirma por separado. | Solo la exploración completa y confirmada permite cerrar la cifra. Si coinciden ambos tipos de fístula en una zona, confirmar que son distintas. Un cambio en los recuentos invalida la confirmación. |
| Salidas | Resumen parcial TXT con DLQI completo y revisión local de los campos D19. El nombre se comprueba localmente. | El diagnóstico secundario y el DLQI no se añaden a D19. No se envía, firma, valida en Farmacia ni exporta una fila. |

### Contrato del borrador

`pso_prototype.js` conserva la propiedad del turno y la identidad. El objeto `hs` versión 1 solo vive en la sesión de la pestaña. Se comprueban turno, CIP, acto, visita y patología al restaurar. Cada `zona_i_j` es texto vacío o el recuento introducido. El orden regional y de lesiones de esta versión debe conservarse o migrarse expresamente. Se vuelve a calcular al mostrarlo. Una edición de CIP bloquea la visita hasta resolverla. Descartar, cambiar de patología o cerrar el turno no transfiere el mapa. No hay persistencia clínica ni reconstrucción de visitas desde un Excel.

Ejecutar `tools/derma_hs_check.mjs`, `tools/derma_hs_browser_check.mjs` y `tools/derma_pso_browser_check.mjs` con Node y Chromium disponible para navegador. El servidor local de pruebas de Derma sirve ambos archivos .mjs como JavaScript. También debe hacerlo el alojamiento privado. Pendientes la revisión asistencial de la vista, permisos de cuestionarios, la consulta conjunta completa, D03.4–8 y D06. No apto para piloto clínico.

## Derma HS multidisciplinar

Candidato #1186. En la vista privada de Dermatología, seleccionar profesional y libro de prueba. Entrar desde portada o menú en Multidisciplinar HS. Buscar DEMO-HS-001 para ver la referencia monográfica de solo lectura o DEMO-HS-002 para empezar sin ella. HS queda fija. Cambiar de CIP bloquea la edición hasta resolver la identidad. El borrador sintético de sesión de esta pestaña amplía el de HS con mVersion 1, paso, participantes, zonas y tareas. Recargar restaura la visita. Nuevo paciente descarta el contenido tras confirmación.

También se puede abrir desde Cirugía y derivación a consulta conjunta en una primera visita o seguimiento de HS. En Proponer valoración conjunta, indicar fecha de visita, motivo, procedencia y estado Solicitada o Citada. Abrir la conjunta en una segunda pestaña. El origen permanece abierto. La nueva pestaña conserva la identificación y una referencia de solo lectura al episodio de origen. Se crea un acto distinto, sin dar por hechas la asistencia, la fecha de sesión ni las mediciones de hoy. Si se bloquean las ventanas emergentes o el almacenamiento, revisar el aviso en la pestaña original. Los borradores son independientes y cada turno de prueba se cierra en su pestaña.

1. Identificar sesión y asistencia. Si no acude, registrar contacto y reprogramación. El comité sin paciente recoge su discusión y acción. Cambiar asistencia con confirmación reinicia la información incompatible. Solo la asistencia presencial habilita la historia clínica de hoy.
2. Revisar la referencia y valorar al paciente. Las observaciones actuales se registran expresamente. Ver [HS](#derma-hs). La valoración focal conserva la zona sin puntuar un IHS4 global.
3. Identificar profesionales de Dermatología y Cirugía y sus conclusiones. Documentar la decisión conjunta y el plan médico aunque no se indique cirugía.
4. Si se propone intervenir, distinguir por región la indicación, aceptación, lista y programación. En revisión posquirúrgica identificar aparte el acto acreditado y su informe, la fecha y el equipo real. El alta quirúrgica y la continuidad dermatológica son independientes.
5. Vincular las actuaciones con responsable, plazo y evidencia del cierre. Una cita confirmada requiere referencia y fecha. El retorno efectivo exige una visita acreditada. Revisar resumen distingue campos pendientes y avisos de coordinación.

Alcance de demostración. Sin agenda real, parte operatorio completo, envío, exportación ni seguimiento automático de tareas. D19 solo en primera visita y seguimiento. Volver a la vista de #1183 si se retira la de #1186. No fusionar hasta revisión.
