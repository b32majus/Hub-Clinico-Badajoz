# Cuestionarios compartidos · R26 · 27 de diciembre de 2026

> [Rama de revisión #1179 · REU-00 a 05](../ReumaNEXus_Plan_LES_Sjogren_R01.md). El SDI y el ESSDAI exigen 12 dominios válidos. En ESSDAI constitucional, glandular y biológico admiten 0, 1 y 2. SNC admite 0, 2 y 3. ESSPRI es independiente. Las manifestaciones clínicas no cambian la regla del SLEDAI-2K.

Candidato local de demostración con datos sintéticos. Referencia anterior R25 aceptada. Publicación de GitHub pendiente.

## Qué se modifica en cada lugar

| Instrumento | Fuente y consumidores | Decisión de mantenimiento |
|---|---|---|
| DLQI adulto | `modules/cuestionarios.js` contiene textos, opciones, derivación de la 7, puntuación, versión y leyendas de demo. `modules/farmacia_proms_servicio.js` vincula los controles de las dos visitas. En la copia integrada de PsO, `modules/derma/pso_dlqi.js` adapta la misma fuente para ambas visitas, nota y códec de prueba. | Evitar copias de las preguntas, opciones, condiciones y sumas en los controladores y el Excel. Repetir las pruebas de las cuatro pantallas y de los dos formatos de datos. |
| MDHAQ, bloque de función física | Texto, orden A–J, opciones 0–3, leyenda y construcción en `modules/cuestionarios.js`. Reuma carga `modules/reuma_mdhaq.js` antes de customSelect. Farmacia conserva los prefijos de cada visita. | Mantener los identificadores, las respuestas vacías y los ceros explícitos. |
| RAPID3 | `modules/scoreCalculators.js`, función calcularRAPID3, compartida entre Reuma y FH. | El bloque funcional y las dos EVA son componentes distintos. Verificar el formulario incompleto y el total cero. HAQ y MDHAQ son instrumentos diferentes. |
| EVA de dolor, prurito y global | Escala en la misma fuente común. Reuma admite decimales en dolor y global. FH usa deslizadores enteros y marca de interacción. PsO usa enteros para dolor y prurito. | Conservar el concepto, la precisión y el indicador de respuesta de cada servicio. El valor inicial de un deslizador no acredita una medición. |
| Morisky-Green y PURE-4 | Morisky-Green permanece fuera de la captura de Derma. En UX03 privado, Sil confirma autorización hospitalaria para el texto PURE-4 de Valme. | Cuatro respuestas explícitas, sin puntuación. Las antiguas respuestas de marcador no se atribuyen al texto nuevo. Revisar el alcance de uso antes de difundir. |
| Otras medidas | Las escalas específicas de Reuma, PASI en PsO, IHS4 de contexto y los campos de actividad agregada no acreditan el mismo cuestionario compartido. | No sustituir el cálculo por un valor previo ni fusionar medidas que solo coincidan en rango o etiqueta. |

## Versionado e históricos

Se adopta el identificador de demostración de D02 y del libro sintético D03, `DLQI-D02-DEMO-1`. En FH viaja en `proms_json[].instrumentVersion` en la fila de la visita, sin añadir columnas. En Derma el contrato reserva `Version_DLQI`. Una versión ausente sigue ausente. Conservar su resultado histórico como tal y separarlo al consultar. No convertir la respuesta sobre sueño en una respuesta sobre dificultades sexuales. No rehidratar la versión antigua en la captura actual. Los identificadores de los controles FH están separados de los borradores anteriores.

La pregunta 7 admite Sí, No y Sin relación. Solo No abre tres grados. Al salir de No se borra el detalle. Diferenciar Nada de Sin relación. La pregunta 9 corresponde a dificultades sexuales. Al omitir una respuesta, la demo local muestra el número de respuestas y deja el total vacío. Las diez respuestas explícitas permiten una suma técnica entre 0 y 30. Esta política de captura es más estricta que el criterio de una omisión de Cardiff. Las bandas históricas de demostración se mantienen aparte. Pendientes versión española autorizada, permisos, política de omisiones y revisión clínica antes de piloto.

Referencias de contraste del DLQI adulto. [Instrucciones de Cardiff](https://www.cardiff.ac.uk/medicine/resources/quality-of-life-questionnaires/dermatology-life-quality-index) y [formulario reproducido en la figura 1a](https://orca.cardiff.ac.uk/id/eprint/101302/1/AYF%20FA%20Comparison%20of%20the%20paper-based%20and%20electronic%20versions%20of%20the%20Dermatology%20Life%20Quality%20Index.pdf#page=20). Redacción de trabajo tomada del candidato sintético local de PsO. La comprobación de estructura no acredita una traducción autorizada.

## Comprobaciones al cambiar un instrumento

1. Revisar la fuente y el identificador. Un cambio de significado exige separar la versión y mantener una prueba del histórico.
2. Probar sin respuestas, parcial, cero, máximo, cambio de rama, cambio de paciente y restauración en las pantallas consumidoras. Revisar texto, fila, relectura, ficha e informes.
3. Ejecutar los controles en `tools/` de farmacia_proms_servicio, farmacia_dlqi_unique_ids, farmacia_first_visit_excel_truth, farmacia_integridad_r13, farmacia_quickview_raw_proms, farmacia_dlqi_revision_linea y reuma_cero_real. Regenerar dependencias y verificar el mapa.
4. Comprobar la integración privada de PsO en el expediente de R26. Antes de incorporar los cambios al desarrollo independiente, contrastar las huellas de origen y volver a probar con el adaptador y procesador vigentes. La demo separada de Derma y su worktree permanecen independientes.

## Candidata Dermatología · #1172

La entrada aislada `previews/derma/index.html` resuelve los recursos desde la raíz y limita su mapa de importación al menú del prototipo. Ambas visitas de PsO consumen `modules/derma/pso_dlqi.js` como adaptador de `modules/cuestionarios.js`. Las respuestas, el cero explícito y la ausencia se comprueban con `node tools/derma_pso_browser_check.mjs` en el entorno de navegador de CI.

Elige un profesional y el libro sintéticos, inicia una visita, escribe `DEMO-PSO-001`, pulsa Tab, selecciona Psoriasis e indica fecha. Tras recargar pulsa Continuar visita. Comprueba situación y secundario en la nota y al releer la fila de prueba v2, el aviso de ausencia al importar v1, las ramas de la pregunta 7 y la retirada del total si falta una respuesta. Terminar el turno limpia el caso. La revisión de solicitud a Farmacia no realiza un envío. La demo no sustituye al cuestionario autorizado para uso clínico.

En [DRET-UX-03](../ops/tramos/DRET-UX-03.md), comprobar el PASI en primera y seguimiento. Con 16 unos, pantalla, historia y revisión FH muestran 3,0 de 72. Con 16 ceros muestran 0,0. Sin datos, con captura parcial o con extensión y signos incoherentes, no se presenta un total.

En [DRET-UX-04](../ops/tramos/DRET-UX-04.md), probar BSA vacío, 0, 100 y 101. El último queda en el borrador con aviso y aparece como pendiente de corregir en TXT y FH. La fila sigue exigiendo un valor válido si está consignado. En PsO la revisión FH distingue DLQI vacío, incompleto y completo mediante el cálculo común de demostración, sin interpretación clínica.

## HS en la vista de Derma · #1181

Ambos tipos de visita usan `pso_dlqi.js` y su fuente común en `modules/cuestionarios.js`. En UX07 se usa la fecha de la visita sin pedir una fecha aparte ni un estado de recogida manual. Para el resumen se exigen diez respuestas válidas, incluida la derivación de la 7 cuando corresponda. Los cuatro síntomas de la última semana se anotan por separado y sin suma. La vista no acredita licencias ni uso clínico. Comprobar con `tools/derma_hs_browser_check.mjs`.

## Consulta multidisciplinar de HS · #1186

Con paciente presente, reutilizar la captura de HS y exigir DLQI con la fecha de la visita y 10/10 respuestas válidas, incluida la rama de la pregunta 7. El recuento regional y el cuestionario corresponden a hoy. La monográfica anterior es una referencia. Inasistencia y comité sin paciente generan registros de coordinación sin puntuaciones de la visita. Prueba en tools/derma_hs_multi_browser_check.mjs.
