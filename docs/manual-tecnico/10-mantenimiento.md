# Cómo cambiar una regla sin olvidar sus dependencias

> [REU-07 · Cabecera, diagnósticos y biomarcadores](../REU07_CABECERA.md). #1188 en revisión sobre #1184. Primera visita y seguimiento de AR, APs, EspA, LES y Sjögren. V2 conserva 646 columnas. La plantilla opcional añade `Situacion_Diagnostica` en la posición 647. Sin fusión ni publicación. Revisar conjuntamente `modules/reumaCabecera.js`, los dos HTML, el perfil de libro, recolectores, borrador y salidas. Repetir las dos pruebas de reuma_visit_profile al modificar una columna o situación.

R22 local sobre las instrucciones de R17 · 27 de diciembre de 2026

Antes de editar, localiza la pantalla en el capítulo 01 y busca sus recursos en el [mapa de consumidores](09-dependencias.md). La tabla siguiente añade relaciones que no aparecen en una etiqueta de carga. Escribe el caso que debe seguir funcionando con datos sintéticos. Comprueba el fallo antes de modificar la regla siempre que sea reproducible.

| Cambio | Origen y consumidores | Regresión mínima en tools |
|---|---|---|
| Origen de Primera visita y cambio de medicamento | Revisar los selectores de lectura, farmacia_raw_excel_data_source.js, farmacia_primera_visita.js, farmacia_validacion.js, farmacia_tratamiento_common.js y farmacia_drug_autocomplete.js. Comprobar la nota, la copia y la relectura. | farmacia_continuidad, farmacia_validacion_manual_requested_cima, farmacia_drug_autocomplete_replace_2b |
| Copia de FH, recarga y cambio de libro | Contrastar farmacia_continuidad.js, farmacia_common.js, farmacia_patient_flow_runtime.js y farmacia_seguimiento.js con los capítulos 05 y 06. Repetir con una observación distinta y todos los identificadores iguales. | farmacia_libro_compartido, farmacia_seguimiento_destino, farmacia_continuidad, nexus_sesion_r14 |
| Profesional o libro | script.js y farmacia_selector_profesional.js abren la sesión. nx-shell.js contiene DATOS_TURNO y el cierre. Contrastar el capítulo 06, las claves de cada módulo y el cambio de profesional con Atrás. | nexus_sesion_r14, nexus_datos_navegador, farmacia_libro_compartido |
| Rectificación manual de CIP en Reuma | reumaIdentidad.js, reumaBorrador.js, reumaCurrentPatient.js y script.js. Revisar la nota, la copia, la solicitud y el cambio manual en las dos visitas. | reuma_borrador_f5, nexus_shell_paginas, reuma_export_boundary |
| Nuevo paciente o recarga | confirmarDescarte.js, reumaCurrentPatient.js, reumaBorrador.js y farmacia_patient_flow_runtime.js. Revisar también el control de Seguimiento en su HTML y las tres vistas de Farmacia. Descartar cancela escrituras diferidas. | reuma_borrador_f5, reuma_seguimiento_nuevo_paciente, nexus_sesion_r14 |
| Pregunta o puntuación DLQI | modules/cuestionarios.js define versión, texto, opciones y suma. modules/farmacia_proms_servicio.js adapta FH. Comprobar también la copia integrada de PsO y ambos sentidos de la pregunta 7. | farmacia_proms_servicio, farmacia_dlqi_unique_ids |
| PROM de Farmacia | promIssue en farmacia_export_v2_core.js. Revisar adaptador de Primera visita, núcleo raw de Seguimiento, farmacia_bridge_v2_reader.js, estadísticas y CSV. La consulta utiliza presentacionProm en farmacia_patient_flow_runtime.js, la ficha rápida y los paneles de paciente y longitudinal. Mantener parciales, ceros, fecha de medición, fecha de visita y fila del resto del acto. | farmacia_integridad_r13, farmacia_proms_servicio, farmacia_texto_jara_ausentes |
| Decisión por línea | farmacia_seguimiento.js lee la línea visible y las demás líneas seleccionadas. validarControlesLinea devuelve el motivo, segLineConflict lo asocia al fármaco. Excel y texto consultan esa misma regla. | farmacia_seguimiento_destino, farmacia_seguimiento_optimizado_next_visit |
| Reuma · prescripciones REU-09.1 | reumaMedicacionUI.js reutiliza createTreatmentLine y wirePautaControls. Las dos visitas entregan medicacion a exportManager.js, pharmacyRequest.js y reumaBorrador.js. El esquema y la recuperación se concentran en reumaMedicacionDatos.js, antes de reuma_visit_profile.js. Comprobar Inicio, Switch y Notificar a FH sin envío. | reuma_medicacion_check.mjs, reuma_medicacion_salidas_check.mjs, reuma_medicacion_browser_check.mjs, reuma_treatment_pauta_browser_check.mjs |
| Nota Reuma | Esperar nx-formulario-listo. Aislar actos en el ensayo de notas. Solo los ensayos de continuidad deben heredar estado. | reuma_nota_txt_estructura y nexus_sesion_r14 |
| Estilos heredados | style_seguimiento.css importa style_primera_visita.css. Comparar selector, capa, media, orden, estados ocultos y anchuras antes de retirar una regla. | Capturas y propiedades calculadas por nombre en 390 y 1360 px |
| Solicitud de Enfermería | farmacia_common.js concilia por solicitud_id y comprueba la identidad original. Consultar [R28](11-flujos-funcionales.md#r28). Inicio y Pendientes comparten classifyEnfermeriaState. Validación rellena la solicitud y el estudio. Probar dos solicitudes por CIP, bloqueo y conflicto. Cobertura v6 y cabeceras clínicas v11.1 y v12. | farmacia_reconcil_check.mjs, farmacia_reconcil_handoff_browser_check.mjs, farmacia_enfermeria_v6_import_check.mjs, farmacia_pendientes_queue_browser_check.mjs, farmacia_validacion_enfermeria_import_check.mjs |
| Libro de continuidad FH | En farmacia_common.js, confirmarSustitucion y actosAusentes comprueban el reemplazo antes de persistir o cerrar la ficha. Para el contenido del libro, revisar farmacia_continuidad.js, adaptadores, farmacia_bridge_v2_reader.js y ficha. Distinguir solicitud, acto, línea y paciente. Releer la fila preparada. | farmacia_continuidad_browser_check.mjs, farmacia_libro_compartido_browser_check.mjs |
| Avisos de renovación | farmacia_avisos_paciente.js alimenta tarjetas, página y aviso individual. Distinguir listado para Enfermería de fila para el libro de Farmacia. Revisar fecha, línea, servicio y relectura. | farmacia_avisos_paciente_check.js, farmacia_renovaciones_browser_check.mjs |

Si la tabla abrevia una prueba de navegador, añade `_browser_check.mjs`. Comprueba el nombre completo en `tools/` antes de ejecutarla desde la raíz con Node. Los ensayos de estructura con datos inyectados no sustituyen los recorridos de usuario.

## Cómo decidir si dos funciones se deben unificar

Compara qué representan, qué identificador utilizan y qué devuelven ante datos ausentes, contradictorios o repetidos. Si deben evolucionar juntas, elige una implementación en el módulo responsable. Conserva el formato de cada pantalla en su controlador. Si dos flujos solo se parecen, anota un caso concreto en el que deban dar resultados distintos.

- **Ejemplo resuelto en el candidato.** [Cuestionarios comunes](12-cuestionarios.md). Comparar las dos visitas de FH y las dos de PsO. Para MDHAQ comprobar las cuatro de FH y Reuma, con ceros y parciales.
- **Clasificación unificada en R18.** Mantener una sola regla en farmacia_common.js. Probar estados desconocidos, ausencia de ID, conflicto y dos solicitudes del mismo paciente. Para retornos de renovación sin línea válida, revisar el libro de origen. Consultar el [recorrido completo](11-flujos-funcionales.md).
- **Responsabilidades distintas.** La conformidad comunicada por Enfermería y la decisión farmacéutica tienen autores y efectos distintos. Compartir la lectura de la solicitud permite conservar esa diferencia.

## Cómo retirar código sin perder un recorrido

1. Localiza el consumidor en el mapa de recursos y en las llamadas reales. Busca también atributos HTML, selectores construidos en ejecución, eventos, importaciones dinámicas, formatos históricos y claves de almacenamiento. Incluye scripts y pruebas que usen la pieza fuera de la pantalla.
2. Guarda un ejemplo sintético que recorra el comportamiento que se debe conservar. Para CSS compara también foco, errores, campos ocultos y anchuras relevantes. Si no puedes descartar un uso externo, registra la duda y conserva el candidato.
3. Dentro del alcance aprobado, retira la pieza sustituida y sus conexiones obsoletas. Amplía la prueba existente y elimina solo aserciones o programas dedicados en exclusiva a la funcionalidad retirada. Verifica que los controles vigentes siguen ejecutándose.
4. Si queda deuda, registra en la ficha existente el riesgo, la evidencia, los consumidores, la condición para reconsiderarla y el caso de cierre. No mezcles la corrección de un defecto con una limpieza general.

## Qué actualizar y cómo comprobarlo

| Si cambia… | Revisa… |
|---|---|
| Página, componente, importación o estilo | Capítulos 01 y 09, menú, versión, orden de carga y estados visibles. |
| Regla, evento o flujo entre pantallas | Esta matriz, capítulo 11, contrato vigente y pruebas de todos los consumidores afectados. |
| Sesión, borrador o descarte | Capítulo 06, `DATOS_TURNO` cuando corresponda, F5, Atrás, nuevo paciente y relevo de profesional. |
| Columna, identificador o formato | Contrato del libro correspondiente, productor, lector, compatibilidad, capítulos 04 o 05 y caso de ida y vuelta. |
| Estado o decisión duradera | [Índice](../INDEX.md), [estado de trabajo](../ops/WORK_ORDER_STATUS.md), registro de decisiones o pendientes que corresponda. Diferencia ramas y entornos. |

Desde la raíz, con el entorno del [capítulo 03](03-comprobaciones.md), comprueba los mapas sin escribir.

```bash
node scripts/generar_mapa_manual.mjs --comprobar
node tools/manual_mapa_check.mjs
node tools/nexus_version_check.mjs
```

Si el cambio autorizado modifica el inventario de páginas o carpetas, regenera 01 con `node scripts/generar_mapa_manual.mjs` y describe las páginas nuevas. Para cambios de recursos usa `node tools/nexus_version_check.mjs --write`, que también puede reescribir URLs de carga. Revisa las diferencias y repite las comprobaciones. No edites a mano la tabla generada de 09.

El mapa de recursos cubre cargas locales estáticas. El control de versión comprueba además dependencias y orden de carga, por ejemplo el validador antes del lector. Los eventos, las reglas clínicas, las claves de sesión y los contratos Excel requieren contraste con el código y con casos de uso.

### Trabajo en paralelo y caché

Sigue el [protocolo de coordinación](../ops/TRABAJO_PARALELO.md). La versión del sitio y la versión de sus recursos son independientes. El control de caché calcula primero las dependencias, después cada padre y por último las URLs que cargan las páginas. El mismo archivo tiene la misma versión en todos sus consumidores. Las dos hojas fundamentales del sistema de diseño conservan una versión conjunta, calculada a partir de ambas. También recorre las siete pantallas enlazadas por `enfermeria/contacto.js`. Las cargas dinámicas ajenas a ese registro requieren comprobación específica. La herramienta aborta si falta un destino o hay un ciclo.

Para integrar, conserva los cambios funcionales, regenera las URLs y el mapa 09, y comprueba el diff por separado. Un cambio en un archivo compartido puede requerir cambios en varias páginas. Verifica los perfiles de Excel, el acceso a Enfermería y la continuidad de las dos visitas con los recorridos del capítulo 11.

## Evidencia mínima de entrega

- Identifica la revisión y los cambios locales, la regla que se reutilizó o separó y el recorrido afectado. Incluye una razón concreta para cada excepción.
- Ejecuta las pruebas afectadas y, cuando corresponda al alcance, `npm run verify:fast` y `npm run check:ci-extra`. Consulta el capítulo 03 para las comprobaciones de publicación. Distingue la primera ejecución de las repeticiones.
- Registra el resultado observable, el límite de la prueba y la deuda pendiente. Separa inspección estática, prueba automatizada, interacción en navegador, relectura en Excel real y publicación. Si un nivel no se probó, indícalo.

<a id="revision-circuito"></a>

## Cómo revisar un circuito ya trabajado

1. **Fijar la versión.** Anotar fecha, rama, SHA, estado de la PR, versión servida y recursos cargados. Comparar el cambio relevante entre la rama publicada y las PR abiertas. Si una corrección ya existe, probar su rama y registrar si falta integrar, publicar o renovar la caché. Evitar una segunda implementación.
2. **Recorrer una consulta normal.** Con datos sintéticos, entrar por la vía habitual, rellenar, copiar a JARA y Excel, pegar una vez, guardar, abrir en otra sesión y consultar desde la pantalla siguiente. Medir pasos adicionales. Verificar identidad, autor, fecha y significado de los vacíos en cada salida.
3. **Variar una condición por prueba.** Empezar por corregir un campo, cambiar de paciente, cancelar y volver tras F5. Después ensayar excepciones accesibles por la interfaz. Una manipulación técnica puede orientar el diagnóstico. Solo una interacción soportada demuestra el fallo de pantalla.
4. **Decidir por evidencia.** Para cada caso indicar versión, recorrido, resultado esperado y observado, impacto, evidencia sobre frecuencia y coste de la protección. Si no hay datos de uso, decirlo. Clasificar como vigente, regresión, resuelto, pendiente de integrar o hipótesis. Una excepción con riesgo de mezclar datos merece una protección localizada aunque sea rara.
5. **Corregir una sola vez.** Buscar contrato, función compartida y consumidores. Añadir una regresión que falle en la base afectada y comprobar el recorrido vecino, las versiones de recursos, el libro reabierto y la consola. Volver a contrastar el SHA de Pages tras integrar. Distinguir prueba automática, comprobación manual y aptitud para piloto.

Ejemplo de [R29](../ops/tramos/WO-FH-R29-281226.md). La visita ordinaria mantiene sus pasos. El motivo se pide únicamente si se intenta vincular una visita anterior a la solicitud o validación. Si una prueba usa una validación creada hoy y una visita con fecha fija, primero comprobar si está ensayando sin querer la excepción retrospectiva.

## Dermatología · HS · #1181

| Cambio | Propietario y consumidores | Comprobar |
|---|---|---|
| [DRET-UX-11](../ops/tramos/DRET-UX-11.md) · privado | Editor R17 adaptado en tarjetas_derma.js y motor2a.js común en lectura. review.js serializa la plantilla HTML D19. | Comprobar el texto pegado. DRET-INT admite D19 de PsO y HS y conserva la lectura D17. No alterar etiquetas silenciosamente. |
| [DRET-UX-10](../ops/tramos/DRET-UX-10.md) · privado | Home de ensayo basada en afeb8a34, registro y perfil de prueba aislados. Fármacos por acto y revisión local de Farmacia. | Conservar el acceso publicado de los demás servicios al integrar. No trasladar el perfil privado. |
| [DRET-UX-09](../ops/tramos/DRET-UX-09.md) · privado | cohorte.js reúne 24 casos sintéticos de 2026 independientes de las tres fichas anteriores. longitudinal.js y estadisticas.js comparten la fuente, sin leer borradores. | Verificar cero, ausencia, filtros, retorno y cronología HS. |
| [DRET-UX-07](../ops/tramos/DRET-UX-07.md) · privado | En las monográficas, abrir los apartados por sus títulos. Mantener los accesos internos dirigidos. | En HS, comprobar el DLQI con la fecha de visita, el detalle de la pregunta 7 y la nota de la conjunta. |
| [DRET-UX-06](../ops/tramos/DRET-UX-06.md) · privado | Conservar la navegación de escritorio en PsO y en el componente aislado de HS. Reutiliza rejillas y acciones de Reuma. | Comprobar el foco al saltar y plegar, las flechas de IHS4 y la restauración del borrador. |
| [DRET-UX-05](../ops/tramos/DRET-UX-05.md) · privado | Mantener cimaSearch y hubTools comunes en lectura. CIMA solo bajo petición expresa. Si falla, conservar la entrada manual y el catálogo local. | Comprobar que escoger presentación no rellena pautas y que el informe exige revisión antes de imprimir. |
| [DRET-UX-04](../ops/tramos/DRET-UX-04.md) · privado | Primera y seguimiento PsO y HS comparten scripts/farmacia_pautas_catalog.js en lectura. | Conservar el recurso en la lista de la vista privada. Revisar la opción libre tras F5 y las presentaciones explícitas de prueba de PsO tras relectura. El lector UX03 no acepta las nuevas claves de presentación. |
| PsO y cierre de visita | [DRET-UX-03](../ops/tramos/DRET-UX-03.md) · candidato privado | Revisar PASI en pantalla, TXT y FH. Comprobar medicación con dos líneas, F5 y relectura. UX03 amplía answers de la fila de prueba v2 con extra_psomed_*. Los lectores anteriores no admiten esas claves. No cambian los Excel. |
| Identidad y turno | `modules/derma/pso_prototype.js` coordina PsO y HS con `hs_visitas.js`. | Comprobar Tab tras el CIP, protección de cambios, reanudación, descarte y fin de turno. En PsO, validar TXT y contexto de fila v2 en `pso_nota_fila.js`, leyendo v1 sin completar ausencias. Ver [DRET-UX-02](../ops/tramos/DRET-UX-02.md). |
| Localización, actividad y basal | `modules/derma/hs_actividad.mjs` usa `ihs4.mjs`. La interfaz muestra el índice en exploración, revisión y resumen. | Orden estable, ceros, datos parciales, doble recuento, referencias y línea. Ver [contrato](11-flujos-funcionales.md#derma-hs). |

## Consulta multidisciplinar de HS · #1186

| Entrada | Responsabilidad y comprobación |
| --- | --- |
| previews/derma/index.html y modules/derma/menu.js | Mantener el importmap de la vista alineado con la URL versionada de menus.js que consume nx-shell. Verificar barra lateral y portada. |
| modules/derma/pso_prototype.js | Control de visita, identificación y separación del circuito D19. |
| modules/derma/hs_visitas.js y hs_visitas.css | Historia y exploración compartidas en Derma, foco de la matriz y estilos de la conjunta. |
| modules/derma/hs_conjunta.js | Etapas, participantes, estados condicionales, acuerdos por zona, tareas y resumen. [Contrato del borrador](11-flujos-funcionales.md#derma-hs-multidisciplinar). |
| tools/derma_hs_multi_browser_check.mjs | Ejecutar con node en Chromium. Verificar también derma_hs_check, derma_hs_browser_check y derma_pso_browser_check en tools. |
