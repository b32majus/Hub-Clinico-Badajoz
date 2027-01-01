# NEXUS-PREP-08B · Destino de una transferencia pendiente

01/01/2027. WO privada de prueba de regresión de [07D.1](NEXUS-PREP-07D.1.md). Confirmar que una copia de Seguimiento de Dermatología pegada en Digestivo no se descarta al preparar la siguiente copia desde Validación, Primera visita o Seguimiento. Confirmar la recuperación tras corregir el libro.

**Base y preflight.** GitHub y espejo promueve/nexus-v4 7911b1dd51fcde82095cc94530024e41113b726e, #1265 fusionada, #1264 Done, CI y Pages correctos. Rama private/nexus-prep-08b-010127 inicialmente limpia, reserva de esta ficha y de tools/farmacia_seguimiento_destino_browser_check.mjs. Revisados el índice, el estado, el contrato de continuidad R27, las fichas y los turnos.

**Alcance.** Ampliar el comprobador de destino incluido en la nocturna. Solo Farmacia en continuidad DEMO, datos sintéticos, controles visibles, portapapeles de Chromium y libro derivado en memoria. Aceptación por aviso visible con las dos hojas, conservación del pendiente y del portapapeles y copia ordinaria tras recarga correcta. Excluir cambios de producto, Excel, listas de CI, caché y otros servicios. Sin commit, push, PR ni publicación. Reversión por exclusión del candidato. Reconciliar el índice y el estado común en una futura integración autorizada.

**QA focal.** Desde la raíz, con Playwright en PATH, ejecutar `node tools/farmacia_seguimiento_destino_browser_check.mjs`.

## Resultado privado de 08B

Chromium automatizado de escritorio a 1440 × 900. Pasaron los seis recorridos anteriores y cuatro adicionales en una ejecución del comprobador ampliado. Sin errores de consola registrados por el arnés. Evidencia en el VPS, encargos/NEXUS-PREP-08B/final.log.

1. Por la interfaz se copió un Seguimiento de Dermatología de dos filas y 168 columnas. Se añadieron ambas filas en memoria a 03_DIGESTIVO y se cargó ese libro por el selector de Inicio.
2. En cada uno de los tres intentos de nueva copia, el aviso mostró la hoja incorrecta y el destino 01_DERMA. Validación y Primera visita lo indicaron en pantalla y Seguimiento mostró una alerta. Ninguno ofreció descartar la copia. Se conservaron el identificador de origen, el texto tabulado íntegro y el portapapeles.
3. Tras cargar la versión con ambas filas solo en 01_DERMA, se reconoció la coincidencia y se pudo generar otra Validación con la única confirmación ordinaria prevista.

**Alcance de la comprobación.** En el primer ensayo de Seguimiento, la reutilización del mismo paciente dejó el botón inactivo antes del intento de copia. Para comprobar el aviso de sustitución se eligió otro paciente sintético con seguimiento activo, sin forzar el control. No se diagnostica la causa del botón inactivo ni se certifica el reintento con el mismo paciente en la hoja incorrecta. La recuperación posterior se comprobó desde Validación. No se probó Office, la persistencia institucional ni la recuperación de marcadores transitorios sin contenido.

El comprobador ya pertenece a tools/ci_checks_navegador_lentas.list. La ampliación queda en esta rama para revisión, fuera de la programación publicada hasta su integración. Sin modificación de las listas compartidas, del producto o de los libros.
