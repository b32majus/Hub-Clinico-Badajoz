# NEXUS-PREP-06C · 31/12/2026

GO privado de Sil. Diagnosticar los cuatro fallos de selectores pendientes desde PREP-04B. Solo evidencia y recomendaciones.

Base promueve/nexus-v4 en 21a32af52a785498f7ca291621ed63d4ab58f488, worktree limpio al reservar. Sin Excel ni cambios de infraestructura, sin commit, publicación o integración. Reversión mediante exclusión del candidato. Datos sintéticos.

## Resultado de la revisión focal

Referencia histórica en smoke/nocturna/20261231.log sobre 501e71f (49/66). Revisión sobre 21a32af5 sin repetir la nocturna. Las comprobaciones puntuales con variantes de prueba en memoria no cambian el resultado registrado ni el código de las pruebas.

| Control | Evidencia | Acción propuesta en una tanda posterior |
|---|---|---|
| reuma_limites_actividad_browser_check.mjs, líneas 20 y 58 | El selector busca un botón adyacente a filterPathology. Estadísticas usa el select nativo desde REU-23. Cambiar solo esa interacción en memoria permitió completar DAS28 PCR/VSG y ASDAS con sus fichas, sin errores de consola. | Usar selectOption en el control visible. Mantener los límites clínicos y aserciones. |
| reuma_shared_modal_copy_truth_browser_check.mjs, C11, línea 1149 | Tras 56 casos se espera el modal de texto sin haber seleccionado una comunicación a FH. Se reprodujo el aviso de selección en EspA y la ausencia del modal. Coincide con modules/pharmacyRequest.js, línea 852. | Comprobar primero que se bloquea el envío vacío. Elegir explícitamente el medicamento sintético y la acción de FH aplicable antes de probar fallo de copia y recuperación. Queda por probar esa segunda parte. |
| reuma_via_induccion_browser_check.mjs, línea 401 | El diálogo reuTituloDecision intercepta el clic al pasar de primera visita con cambios a seguimiento (log 711–732). En navegador se confirma la opción de continuar o descartar. | Separar las visitas o verificar el aviso y descartar explícitamente el borrador sintético. No forzar clics. La inducción queda sin certificar. |
| reuma_les_sjogren_browser_check.mjs | La nocturna registró siete éxitos y un timeout sin selector identificado. Solo se repitió primera_visita / sjogren / parcial, con libro sintético en memoria y tiempos originales. Pasó 1/1. | Observar la próxima ejecución ordinaria. Si reaparece, registrar el paso y estado visible. Sin parche ni aumento del tiempo de espera. |

Solo diagnóstico. No se ha modificado la aplicación ni ningún comprobador en este tramo. No cerrar los cuatro casos como resueltos.

## WO 06C.2 · Actualización privada de los comprobadores
Base y reversión iguales a 06C. GitHub y HEAD verificados, reserva ampliada para los tres scripts anteriores. Objetivo y aceptación por recorrido en Chromium con datos sintéticos: selector real manteniendo umbrales, descarte explícito antes de Seguimiento y bloqueo FH vacío seguido de selección explícita, fallo y recuperación de copia. Conservar aserciones. No tocar Sjögren, aplicación, Excel, caché ni otras ramas. Sin commit, push, PR, fusión o publicación. Registrar resultados y dependencias antes de integrar.

### Resultado privado 06C.2 · 31/12/2026

Chromium automatizado con datos sintéticos. Límites 16/16 (12 grupos, tres fichas y consola). Vía e inducción 18/18 tras confirmar el descarte y volver a Seguimiento cuando el borrador devuelve a Primera visita. El caso de guardado inspecciona el borrador serializado, sin demostrar restauración tras F5. Copia manual C11–C13 14/14 en ejecución focal en memoria, comprobador completo validado sintácticamente. En ambas visitas se comprueba bloqueo vacío, selección explícita de Inicio con catálogo simulado y conservación al fallar la copia. Reintento satisfactorio en primera visita y ausencia del botón en panel. Sin nocturna, QA manual, piloto ni prueba de Office. Sjögren queda en observación. git diff --check limpio, sin colisión en la reserva 06C. Solo tres comprobadores y esta ficha.

### Preparación de integración, sin mezclar ramas

04A, 06A, 06B y 06C comparten 21a32af5 y no solapan archivos modificados entre sí. Pages coincide en estadisticas.html, seguimiento.html y modules/pharmacyRequest.js. Proyecto 2 legible, issue 1252 Done. Revisión 06B de Seguimiento favorable para R17 con límites de su ficha. S2 comprueba la tarjeta visible con el medicamento esperado. D2/D3 prueban funciones y no demuestran en pantalla los siete casos ni el antiguo fallback mock.

A fecha de consulta FH-30B ya no reserva farmacia_seguimiento.html. FH-UX-01-R2 reserva once HTML de Farmacia y publicación (PR 1255 abierta). DRET-BC reserva integración. Esperar turno, verificar base resultante y reservas. Incorporar los cambios de 04A sobre recursos vigentes, 06A y controles 06B/C. Regenerar versiones una vez sobre el conjunto, comprobando siete consumidores de dataManager y Seguimiento FH, sin trasplantar HTML antiguos. Comprobar respaldo del catálogo y versiones. Reconciliar PREP-05, índice, estado y relevo al integrar. No se modifican documentos compartidos en esta tanda privada.
