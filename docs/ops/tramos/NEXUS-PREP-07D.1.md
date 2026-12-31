# NEXUS-PREP-07D.1 · Destino de la copia en Farmacia

WO privada del 31-12-2026. PREP-07D demostró que, tras volver a cargar el libro con las mismas filas en otra hoja, se retiraba el aviso de transferencia pendiente al preparar la siguiente copia.

- Base esperada y comprobada en el espejo y panorama de GitHub, promueve/nexus-v4 afeb8a34811ea279ff4d10ac6915c58c24d62680 (#1259). Rama private/nexus-prep-07d1-311226 inicialmente limpia. Reserva vigente del mismo ID.
- Alcance y aceptación. En scripts/farmacia_common.js verificar el destino según el servicio explícito del TSV. En scripts/farmacia_continuidad.js conservar el pendiente si el acto se localiza en otra hoja y advertir para evitar duplicarlo. Admitir la reordenación de las filas completas en su hoja. No confirmar datos diferentes.
- Fuera de alcance quedan Excel, contrato y lector de importación, lógica clínica, pantallas reservadas por Farmacia, Dermatología, caché y despliegue. Esta protección se aplica al preparar otra copia, sin modificar archivos del usuario.
- QA mínima con Chromium y datos sintéticos. Copiar Seguimiento, simular el pegado en memoria, recargar por Inicio, intentar Validación y comprobar el aviso y el pendiente. Corregir el destino en memoria y confirmar el desbloqueo. Revisar variantes del comparador.
- Reversión antes de integrar mediante retirada exclusiva de este diff. Sin commit, push, issue, PR ni merge. Para integrar, revisar con Farmacia, actualizar caché por recurso una vez y reconciliar la ficha con el índice y el estado común.

## Resultado privado

El comparador del libro de continuidad toma el servicio explícito del TSV y aplica la regla de destino del exportador. Contrasta las hojas físicas del acto antes de aceptar sus filas. Devuelve wrong_sheet si el destino no coincide o el identificador aparece en varias hojas. El aviso muestra el destino esperado y el observado. La copia queda pendiente y la instrucción evita repetir el pegado. El aviso se produce al intentar la siguiente copia, no al abrir Inicio.

- Chromium, selector de Inicio y controles de la aplicación. Seguimiento de Dermatología, dos filas de 168 columnas. Con ambas en 03_DIGESTIVO la siguiente Validación quedó bloqueada. El aviso indicó 03_DIGESTIVO y 01_DERMA, sin diálogo de descarte. Se comprobó igualdad del TSV pendiente y del contenido del portapapeles. Recargar el bloque solo en 01_DERMA permitió la siguiente Validación con su única confirmación ordinaria.
- El primer control del libro mixto detectó un falso rechazo al exigir destino fuera del contrato de continuidad. Se acotó esa exigencia a continuity_demo, donde se exige e indica la hoja. En el mixto se verificaron ausencia, coincidencia, orden invertido, celda distinta, rechazo de bloque incompleto y duplicado y la comparación previa independiente de hoja. Que ese libro admita otra hoja no acredita destino.
- Cero errores de consola. Evidencia con aserciones en el VPS, encargos/NEXUS-PREP-07D.1, scripts destino.mjs e integridad.mjs y registros destino.log y resultado.log. Ejecutar Node desde la raíz de la copia de trabajo con Playwright en PATH. Comprobación del diff y reserva sin colisión local.
- Alcance demostrado en navegador, Seguimiento → Inicio → Validación. Por revisión de código, el descarte tras recarga en Seguimiento sustituye la confirmación de descarte por un aviso y devuelve false. No se repitió desde ese segundo botón ni se probó Primera visita. La protección requiere un pendiente con TSV disponible. Los marcadores transitorios sin contenido al salir conservan su tratamiento previo. Sin prueba de Office ni de persistencia duradera. El lector sigue admitiendo el libro y el control no audita actos sin copia pendiente.

Candidato pendiente de revisión conjunta. Reserva retenida por cambios privados. Sin aprobación de piloto.
