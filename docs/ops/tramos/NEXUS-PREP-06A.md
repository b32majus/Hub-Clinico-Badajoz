# NEXUS-PREP-06A · 31/12/2026

GO privado de Sil. Comparar sexo R17 e histórico, validar KPI, tabla y descargas CSV. Diferir huellas HTML compartidas con 04A.

Base promueve/nexus-v4 en 21a32af52a785498f7ca291621ed63d4ab58f488, worktree limpio al reservar. Sin Excel ni cambios de infraestructura, sin commit, publicación o integración. Reversión mediante exclusión del candidato. Datos sintéticos.

## Corrección y comprobaciones

Leídos continuidad de Reuma (§1 y §7), maestro, protocolo y PREP-05. GitHub y espejo 21a32af5, Pages y CI verdes. #657 y #537 cerradas para el corpus histórico, #1046 abierta. El proyecto 2 sigue sin lectura acreditada. Se mantiene la decisión de no migrar Excel. No se toca Farmacia.

modules/dataManager.js usa normalizeSexForFilter solo en applyFiltersToPatients. La regla reutiliza normalizeString y equipara las etiquetas explícitas del formulario y sus alias con M y F del filtro. El normalizador de formController no está disponible en Estadísticas ni convierte los códigos de filtro. No cambiar el dato de origen ni el CSV. Otro, vacíos y valores desconocidos siguen incluidos al seleccionar Todos y no entran en Hombre o Mujer.

tools/reuma_estadisticas_csv_filtered_cohort_browser_check.mjs conserva el corpus de #657 en memoria, lee etiqueta y valor de cada chip y restablece la patología con el control visible. Añade R17 en memoria con nueve personas sintéticas. Resultado 17/17, incluido el caso sin resultados ni descarga, y coincidencia de identidades esperadas en tarjeta, tabla y CSV. En el control mixto 3 Hombre, 3 Mujer y 9 Todos. Comprobación adicional con el R17 DEMO original por entrada de profesional en Chromium y descarga efectiva:

| Filtro | Personas esperadas y observadas | Identidades en tabla y CSV |
|---|---:|---|
| Hombre | 2 | Coinciden |
| Mujer | 3 | Coinciden |
| Mujer y EspA | 1 | Coinciden |
| EspA tras quitar sexo | 1 | Coinciden |
| Todas las patologías | 5 | Coinciden |

## Integración pendiente

Las siete páginas consumidoras de dataManager también están reservadas por PREP-04A. No se han editado aquí. En copia temporal aislada el generador nexus_version_check.mjs --write y la comprobación posterior validaron 22 entradas y 222 recursos. Huella calculada para dataManager en esta base 7452aaf4307c. El worktree por separado requiere regeneración. Antes de integrar reunir los cambios en orden y regenerar las URLs finales de los siete HTML, respetando la coordinación con Farmacia en 04A. No copiar los HTML de prueba sobre otra rama. Reevaluar entonces la caché. Sin afirmación de piloto ni de despliegue. Al integrar, reconciliar A04, A05 y E05, el índice, estado y relevo.
