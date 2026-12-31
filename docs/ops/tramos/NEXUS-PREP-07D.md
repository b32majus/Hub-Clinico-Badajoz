# NEXUS-PREP-07D · Farmacia · Integridad de la transferencia y relectura

31/12/2026. GO de Sil exclusivamente privado. Verificar el circuito de Seguimiento de Farmacia con un acto sintético de dos filas y la comparación de su exportación con el libro leído de nuevo. Referencias de trabajo PREP-03 y PREP-04C en VPS, manual 05 y ADR 005/006.

## Orden y límites

Base promueve/nexus-v4 y HEAD ce331daa49648343108fc663db054074a699ff0b. Rama private/nexus-prep-07d-311226 inicialmente limpia. Verificación de GitHub, Pages y tablero por la líder, PR #1257 e issue #1256. Reserva NEXUS-PREP-07D solo para esta ficha. Reversión mediante exclusión del candidato. Sin cambios de aplicación, libros, datos reales, otras ramas, commit, push, issue, PR, fusión o despliegue. Mantener la evidencia en privado hasta revisión.

Aceptar si se identifica el resultado de la copia en navegador y la lectura de las 168 posiciones por fila en memoria, diferenciando copia completa, cambio de una celda, omisión, duplicado y orden físico inverso. No considerar guardado el acto por el mero éxito de la copia. Un caso rechazado antes de la comparación no equivale a una comparación positiva.

## Resultado · discrepancia de hoja reproducida

**Recomiendo corregir antes de un piloto de Farmacia.** Con el libro de continuidad DEMO, la pantalla de Seguimiento indica correctamente la hoja 01_DERMA. Si las dos filas del acto se pegan juntas en 03_DIGESTIVO, la recarga las acepta. El modelo leído mantiene Dermatología como servicio y registra 03_DIGESTIVO como hoja. La comparación devuelve `match`. Cuando se prepara una Validación de otra persona, se sustituye el pendiente previo sin advertir que estaba en la hoja equivocada. La pantalla de la nueva copia sigue indicando que no confirma el guardado. No se demostró pérdida de filas ni escritura en el SES.

### Evidencia

Chromium automatizado. Acceso con profesional y libro de prueba, controles reales de Seguimiento, fecha explícita, copia al portapapeles del contexto y recarga por el selector de Inicio. No se alteró el DOM del formulario. Se construyeron las variantes de pegado en memoria con SheetJS, sin guardar archivos Excel. Comparación de contenido mediante `FarmaciaDataImports.compararActoConLibro`. El caso de dos filas conserva fecha, referencia, línea y dispensación sin registrar.

| Caso | Resultado | Vía |
|---|---|---|
| Antes de añadir el acto y tras añadir las dos filas de 168 celdas | `absent` y luego `match` | Selector de Inicio y lectura del modelo |
| Orden físico invertido | `match` | API de importación en navegador |
| Una observación de línea distinta | `different` | API de importación en navegador |
| Falta la segunda fila | Rechazo previo, `BRIDGE_INVALID_TYPED_EVENT / INVALID_ROW_SET` | API de importación en navegador |
| Acto completo duplicado | Mismo rechazo previo | API de importación en navegador |
| Hoja errónea | `match` en la cohorte mixta y en DEMO de continuidad | API, confirmado en continuidad mediante el selector de Inicio |

Control negativo con el mismo flujo de continuidad y el libro original sin pegar el acto. El resultado fue `absent` y, al intentar copiar la siguiente Validación, apareció «Hay una copia pendiente sin confirmar» antes del diálogo de creación. En la hoja equivocada solo apareció el diálogo de creación. El navegador aceptó las confirmaciones sintéticas en ambos casos. Sin errores de consola.

### Causa y siguiente decisión

En `scripts/farmacia_common.js`, función `compararActoConLibro`, se llama a `snapshotRowsById(snapshot, false)`. La clave prescinde de la hoja y compara el contenido por identificador. En `scripts/farmacia_continuidad.js`, `estadoPendienteEnLibro` usa este resultado y, si coincide, el manejador de copia elimina el pendiente anterior. El lector comprobó la estructura del acto, pero en el caso observado admitió el servicio y la hoja incompatibles.

Propuesta sin implementar: contrastar el destino explícito de la transferencia con la hoja física cuando ambos sean verificables. Ante discrepancia, conservar el pendiente, identificar hoja prevista y observada, pedir revisar el libro antes de repetir y evitar tanto la fusión como el pegado automático. Sin destino verificable, no dar por confirmada la ubicación. Conservar aceptación de filas reordenadas y rechazo de conjuntos incompletos o duplicados. Coordinar con Farmacia antes de tocar el comparador compartido.

### Reproducción privada

VPS, `encargos/NEXUS-PREP-07D/`. Desde la raíz de la copia de trabajo, con Playwright en PATH, ejecutar con Node los scripts externos `integridad.mjs`, `continuidad.mjs`, `destino.mjs` y `control.mjs`, recogiendo respectivamente `resultado.log`, `continuidad.log`, `destino.log` y `control.log` en ese directorio. `verificar.py` comprueba la evidencia registrada, incluida la reproducción de la incidencia. No es una prueba de aceptación para la futura corrección. La validación en Office real, guardado duradero, concurrencia, Primera visita y demás circuitos sigue fuera de este control.
