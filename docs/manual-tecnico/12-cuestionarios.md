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
| Morisky-Green y PURE-4 | Solo se encontró captura activa de Morisky-Green en Seguimiento FH. En Derma las referencias del contrato no acreditan una segunda captura homologada. PURE-4 pendiente de autorización. | Mantener estas decisiones abiertas. No activar ni rellenar cuestionarios por el nombre del campo. |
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
