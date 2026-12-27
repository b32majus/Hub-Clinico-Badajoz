# Cómo cambiar una regla sin olvidar sus dependencias

R22 local sobre las instrucciones de R17 · 27 de diciembre de 2026

Antes de editar, localiza la pantalla en el capítulo 01 y busca sus recursos en el [mapa de consumidores](09-dependencias.md). La tabla siguiente añade relaciones que no aparecen en una etiqueta de carga. Escribe el caso que debe seguir funcionando con datos sintéticos. Comprueba el fallo antes de modificar la regla siempre que sea reproducible.

| Cambio | Origen y consumidores | Regresión mínima en tools |
|---|---|---|
| Profesional o libro | script.js y farmacia_selector_profesional.js abren la sesión. nx-shell.js contiene DATOS_TURNO y el cierre. Contrastar el capítulo 06, las claves de cada módulo y el cambio de profesional con Atrás. | nexus_sesion_r14, nexus_datos_navegador, farmacia_libro_compartido |
| Rectificación manual de CIP en Reuma | reumaIdentidad.js, reumaBorrador.js, reumaCurrentPatient.js y script.js. Revisar la nota, la copia, la solicitud y el cambio manual en las dos visitas. | reuma_borrador_f5, nexus_shell_paginas, reuma_export_boundary |
| Nuevo paciente o recarga | confirmarDescarte.js, reumaCurrentPatient.js, reumaBorrador.js y farmacia_patient_flow_runtime.js. Revisar también el control de Seguimiento en su HTML y las tres vistas de Farmacia. Descartar cancela escrituras diferidas. | reuma_borrador_f5, reuma_seguimiento_nuevo_paciente, nexus_sesion_r14 |
| Pregunta o puntuación DLQI | modules/cuestionarios.js define versión, texto, opciones y suma. modules/farmacia_proms_servicio.js adapta FH. Comprobar también la copia integrada de PsO y ambos sentidos de la pregunta 7. | farmacia_proms_servicio, farmacia_dlqi_unique_ids |
| PROM de Farmacia | promIssue en farmacia_export_v2_core.js. Revisar adaptador de Primera visita, núcleo raw de Seguimiento, farmacia_bridge_v2_reader.js, estadísticas y CSV. La consulta utiliza presentacionProm en farmacia_patient_flow_runtime.js, la ficha rápida y los paneles de paciente y longitudinal. Mantener parciales, ceros, fecha de medición, fecha de visita y fila del resto del acto. | farmacia_integridad_r13, farmacia_proms_servicio, farmacia_texto_jara_ausentes |
| Decisión por línea | farmacia_seguimiento.js lee la línea visible y las demás líneas seleccionadas. validarControlesLinea devuelve el motivo, segLineConflict lo asocia al fármaco. Excel y texto consultan esa misma regla. | farmacia_seguimiento_destino, farmacia_seguimiento_optimizado_next_visit |
| Nota Reuma | Esperar nx-formulario-listo. Aislar actos en el ensayo de notas. Solo los ensayos de continuidad deben heredar estado. | reuma_nota_txt_estructura y nexus_sesion_r14 |
| Estilos heredados | style_seguimiento.css importa style_primera_visita.css. Comparar selector, capa, media, orden, estados ocultos y anchuras antes de retirar una regla. | Capturas y propiedades calculadas por nombre en 390 y 1360 px |
| Solicitud de Enfermería | farmacia_common.js concilia por solicitud_id. Inicio y Pendientes comparten classifyEnfermeriaState. Validación rellena la solicitud y el estudio. Probar dos solicitudes por CIP, bloqueo y conflicto. Cobertura v6 y cabeceras clínicas v11.1 y v12. | farmacia_enfermeria_v6_import_check.mjs, farmacia_pendientes_queue_browser_check.mjs, farmacia_validacion_enfermeria_import_check.mjs |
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

## Evidencia mínima de entrega

- Identifica la revisión y los cambios locales, la regla que se reutilizó o separó y el recorrido afectado. Incluye una razón concreta para cada excepción.
- Ejecuta las pruebas afectadas y, cuando corresponda al alcance, `npm run verify:fast` y `npm run check:ci-extra`. Consulta el capítulo 03 para las comprobaciones de publicación. Distingue la primera ejecución de las repeticiones.
- Registra el resultado observable, el límite de la prueba y la deuda pendiente. Separa inspección estática, prueba automatizada, interacción en navegador, relectura en Excel real y publicación. Si un nivel no se probó, indícalo.

## Dermatología · HS · #1181

| Cambio | Propietario y consumidores | Comprobar |
|---|---|---|
| Identidad y turno | `modules/derma/pso_prototype.js` coordina PsO y HS con `hs_visitas.js`. | Bloqueo de CIP, descarte, recarga y fin de turno en ambas visitas. |
| Localización, actividad y basal | `modules/derma/hs_actividad.mjs` usa `ihs4.mjs`. La interfaz muestra el índice en exploración, revisión y resumen. | Orden estable, ceros, datos parciales, doble recuento, referencias y línea. Ver [contrato](11-flujos-funcionales.md#derma-hs). |

## Consulta multidisciplinar de HS · #1186

| Entrada | Responsabilidad y comprobación |
| --- | --- |
| previews/derma/index.html y modules/derma/menu.js | Mantener el importmap de la vista alineado con la URL versionada de menus.js que consume nx-shell. Verificar barra lateral y portada. |
| modules/derma/pso_prototype.js | Control de visita, identificación y separación del circuito D19. |
| modules/derma/hs_visitas.js y hs_visitas.css | Historia y exploración compartidas en Derma, foco de la matriz y estilos de la conjunta. |
| modules/derma/hs_conjunta.js | Etapas, participantes, estados condicionales, acuerdos por zona, tareas y resumen. [Contrato del borrador](11-flujos-funcionales.md#derma-hs-multidisciplinar). |
| tools/derma_hs_multi_browser_check.mjs | Ejecutar con node en Chromium. Verificar también derma_hs_check, derma_hs_browser_check y derma_pso_browser_check en tools. |
