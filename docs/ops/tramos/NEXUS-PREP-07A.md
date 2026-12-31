# NEXUS-PREP-07A · Reconciliación privada del 31/12/2026

**Objetivo.** Actualizar el [maestro transversal](../NEXUS_PENDIENTES_TRANSVERSALES.md) y conciliar lo desplegado, las reservas del VPS y el proyecto 2. La versión anterior se conserva en PREP-01.

**Base y preflight.** promueve/nexus-v4 y espejo ce331daa49648343108fc663db054074a699ff0b. Rama private/nexus-prep-07a-311226 inicialmente limpia. PR #1257 fusionada, issue #1256 cerrada en Done, CI posterior y Pages en verde. Revisados el índice, estado de WO, continuidad de Reuma (apartados 1 y 7), maestros del VPS, fichas y protocolo de trabajo paralelo. Tareas disjuntas. DRET-BC conserva identidad, integración y navegación. FH-ACCESO-INT conserva caché y publicación. El acceso común sigue en su hilo. Las rutas privadas del maestro de PREP-01 y del comprobador F5 de PREP-04B se traspasan a 07A y 07B conservando los originales.

**Límites y reversión.** Sin cambios de aplicación, Excel, tablero, issues o servicios. Sin commit de 07, push, PR, fusión o publicación. Excluir el candidato privado para revertir. Para recuperar las dos rutas originales, devolver el turno solo tras comprobar que no haya nuevas ediciones.

**Archivo local autorizado expresamente.** Guardar en sus propias ramas los cambios originales de 04A y 06A/B/C ya absorbidos por #1257. Son fotografías históricas de la base 21a32af5, no candidatas a fusión. Comprobar SHA, estado, titular, rutas, ausencia de libros, equivalencia del código y guardado antes de liberar cada turno. Conservar referencias, sin publicar ni reescribir historia. Si hiciera falta retomar un turno se abriría una WO nueva sobre la base vigente.

**Aceptación.** Verificar los enlaces y los estados cruzados, identificar diferencias y sus responsables. Archivar las referencias de los cuatro candidatos sin pérdida de sus fuentes. No repetir pruebas de producto para un cambio documental. Evidencia del cotejo en encargos/NEXUS-PREP-07A del VPS.

## Cotejo de GitHub y Kanban

La consulta cruzó las 63 referencias de la revisión inicial del maestro y de las tres últimas entregas con GitHub. Se resolvieron 44 issues y 19 PR. De las PR, 12 fusionadas y 7 abiertas. La lectura paginada del proyecto 2 devolvió 114 elementos y 113 números de issue de este repositorio, sin duplicados por número. Los estados recuperados directamente desde cada issue coincidieron con el tablero. La issue #1258 de Farmacia se abrió después del corte inicial y no entra en estos recuentos.

| Estado de las 44 issues | Cantidad | Tratamiento |
|---|---:|---|
| Cerradas, Done | 14 | Incluye #1076, #1252, #1254 y #1256. Conservar su evidencia. |
| Cerradas, sin tarjeta vinculada visible | 5 | No recrear por defecto. |
| Abiertas, Todo | 6 | #1043, #1049, #1050, #1051, #1056 y #1066. Revisar #1049 antes de repetir funcionalidad. |
| Abiertas, sin tarjeta vinculada visible | 19 | Revisar alcance y responsable antes de vincular. Un elemento sin vinculación visible puede estar representado por otro título o agrupador. |

El informe de Reuma ya tiene botón en primera visita y seguimiento y está documentado en [REU-24ABC](REU-24ABC.md). La descripción de #1049 es anterior. No cerrar automáticamente la petición para el resto de servicios. Propuesta de revisión del tablero por orden de dependencia:

1. Retención y recuperación por puesto (#621, #713, #716). Verificar condiciones del centro antes de datos reales.
2. Transferencia (#721 sin tarjeta visible y #1043 en Todo para el desacoplamiento) y dependencias (#715). Revisar alcance residual de conectividad aunque la migración de SheetJS se haya publicado.
3. Preparación de cada centro (#724–726). Separar las decisiones de Cáceres (#731–734) y el retorno de Enfermería (#696).
4. Mantener aparte #389, #570, #694, #722, #856 y #1023. La antigüedad de una issue no demuestra un defecto activo.

## Archivo local y turnos

Se cotejaron 44 archivos originales. Las 18 páginas de 04A solo cambiaban referencias de versión respecto a su base. La publicación conjunta preservó las páginas de Farmacia ya actualizadas y recalculó las referencias. La prueba independiente de SheetJS se encuentra íntegra en el comprobador de CDN, tras sus comprobaciones originales. Los demás contenidos relevantes coinciden al normalizar finales de línea. Se verificó el contenido de cada commit contra los ficheros originales y el estado limpio. Para inspección, usar git show con el SHA local en el espejo. No volver a fusionar estas ramas.

| Candidato | Commit local | Rutas | Reserva |
|---|---|---:|---|
| NEXUS-PREP-04A | `18d689a7ec93d2bfcacfacbd6341e09f6e66fe56` | 32 | Liberada |
| NEXUS-PREP-06A | `f852c6176e1a8492a86ebf457fae4f76008dd5c6` | 3 | Liberada |
| NEXUS-PREP-06B | `4248ca8677792fbf9455022d934cba4d30dae9f5` | 5 | Liberada |
| NEXUS-PREP-06C | `a7e050d016bb93f4fcf2097d5a1389f99b3999d7` | 4 | Liberada |

Las 17 páginas raíz prestadas por 04A continúan en el turno del acceso común de Farmacia mientras este siga abierto. Se retiró exclusivamente la devolución a la rama archivada en el registro de préstamos, bajo bloqueo y con respaldo. Se preservaron el resto de titulares y sus rutas. PREP-01, 04B, 04C y 05 mantienen las fichas privadas históricas. El maestro y la prueba F5 se siguen desde 07A y 07B.

## Seguimiento de las 17 alertas de la nocturna histórica

| Alertas | Cantidad | Evidencia y paso siguiente |
|---|---:|---|
| Perfil de visita y analítica | 2 | Una expectativa común actualizada en REU-24. Confirmar en la siguiente nocturna ordinaria. |
| Navegación, Estadísticas, frontera de exportación, estructura TXT y lectura de Seguimiento | 5 | Diagnóstico PREP-05. Corregidas o adaptadas en [06A](NEXUS-PREP-06A.md) y [06B](NEXUS-PREP-06B.md), publicadas en #1257. |
| Límites de actividad, modal de copia y vía e inducción | 3 | Adaptadas en [06C](NEXUS-PREP-06C.md), publicadas en #1257. |
| Sjögren | 1 | No reproducido en el caso focal. Conservar tiempos y observar. |
| Recuperación tras F5 y tres pruebas de copia TXT/CSV | 4 | 07B obtuvo 11 controles de sesión, 50 de retirada de pendientes, 30 de aceptación y 37 de memoria superados en Chromium. W22 omitido al no producirse la restauración desde la caché de navegación. Refuerzo de G1 verificado de forma focal. |
| Ayuda y altura de RAPID3 | 2 | 07C confirmó la ayuda en ambas visitas y RAPID3 completo en 4/4 recorridos de escritorio. Los ocho fallos de ayuda correspondían a anchos de 768 y 390 px. El otro comprobador mide el total antes de completar las respuestas. Ambos siguen sin modificar. |

No sumar resultados de ramas distintas para calcular una tasa actual. 07D añade comprobaciones de integridad específicas de Farmacia, fuera de las 17 alertas.

## Resultado que cambia la prioridad

07D reproduce una coincidencia en la hoja equivocada con la plantilla de continuidad DEMO de Farmacia. El comparador de libros conserva la hoja en la clave mediante snapshotRowsById con el segundo parámetro verdadero. El comparador de un acto usa el mismo índice sin hoja. El consumidor de la transferencia pendiente puede darla por conciliada aunque se haya pegado fuera del destino indicado. La ausencia de aviso al continuar y la comparación por contenido están demostradas en el entorno de demo. No se ha demostrado una pérdida de filas ni un fallo en Office real. El problema afecta a la confirmación del destino.

Propuesta para revisión de Sil, sin ejecución. Antes de usar este circuito en un piloto, comprobar el destino esperado junto con la identidad y el contenido del acto. Resolver el destino con la regla publicada de la propia exportación. Si falta o difiere la hoja, conservar la copia pendiente, indicar qué debe revisar el profesional y evitar sugerir otro pegado sin comprobar el anterior. Mantener el orden de las filas como irrelevante y los rechazos ya vigentes. Contrastar con Farmacia en la base resultante de #1259. La comparación de código con 29dd5d88 no muestra cambios en farmacia_common.js ni farmacia_continuidad.js. No se ha ejecutado esa PR desde PREP.

Responsable propuesto del ajuste técnico, equipo de Farmacia con PREP. El servicio debe acordar el procedimiento si alguien ya ha pegado en una hoja incorrecta. Informática valida el libro de referencia y la recuperación en el entorno de destino.
