# NEXUS-PREP-07C · Ayuda de PCR y acceso al resultado RAPID3

31/12/2026. Revisión privada de A04 desde el diagnóstico de PREP-04B. Distinguir avisos fuera del alcance de escritorio, regresiones reales y expectativas de prueba obsoletas.

## WO y preflight

Base publicada promueve/nexus-v4 y HEAD de private/nexus-prep-07c-311226 en ce331daa49648343108fc663db054074a699ff0b. GitHub, Pages, #1257, #1256 y Kanban comprobados por la responsable del conjunto. Árbol limpio al inicio, reserva 07C solo sobre esta ficha. Leídas las secciones 1 y 7 de continuidad de Reuma. Sin cambios de aplicación, pruebas versionadas, Excel ni infraestructura. Sin commit, push, PR, fusión o publicación. Reversión mediante exclusión de la ficha.

## Criterios

Contrastar el registro nocturno del 31/12 sobre 501e71f con Chromium sobre la nueva base. Abrir la ayuda y comprobar la unidad de PCR sin preselección y el aviso contextual. Verificar RAPID3 al desplegar HAQ-DI tanto en vacío como tras completar la escala por controles reales en AR y APs, en primera visita y seguimiento. Solo casos sintéticos y escritorio.

## Resultado en escritorio

Chromium 151.0.7922.34 automatizado, 1366 × 900. Se usaron el acceso de Reuma con libro sintético en memoria, selección de profesional, controles visibles y clics ordinarios. No hubo errores de consola ni de página. Se conservan en el VPS, fuera de Git, el recorrido visible.mjs y su salida revision.log en encargos/NEXUS-PREP-07C. Para reproducir, ejecutar desde el worktree con Playwright disponible en PATH y alimentar el archivo a node --input-type=module por la entrada estándar.

### Ayuda de PCR

Los ocho fallos del comprobador nexus_ayuda en la nocturna del 31/12 sobre 501e71f se distribuyen en las dos visitas. A 768 × 1024 con ratón fallaron el cierre del aviso de ayuda y la expectativa posterior de recordatorio oculto. A 390 × 844 con modo táctil fallaron dos acciones de toque por visita. El registro de Seguimiento muestra que la etiqueta de VSG interceptaba el toque. El ancho de 768 no se había probado con entrada táctil. El registro histórico no demuestra que la PCR estuviera vacía al fallar, pues la aserción solo comprueba la visibilidad del aviso y llega después de clics forzados.

En escritorio, primera visita y seguimiento de APs superaron las dos secuencias. PCR y unidad vacías sin aviso. Apertura por clic y texto visible dentro de la pantalla sin recorte en los puntos superior e inferior. Cierre pulsando el campo PCR. Con 4,5 y sin unidad aparece el recordatorio, con mg/L desaparece, al retirar la unidad vuelve y al borrar la cifra desaparece. Se conserva la selección explícita. No se repitieron los anchos estrechos ni se certifica su funcionamiento.

### RAPID3

La nocturna registró 56 comprobaciones correctas y cuatro fallos de acceso al total. El comprobador reuma_collapsible_dynamic_height mide el centro de #rapid3Total después de abrir Índices y HAQ-DI sin completar RAPID3. Las reglas de css/reumaIndicadores.css ocultan expresamente el total sin calcular. El comprobador presupone que ya existe una cifra visible.

| Recorrido | Sin respuestas | Con 10 MDHAQ a 0 y EVA global 3 y dolor 4 |
|---|---|---|
| Primera visita APs | Cifra oculta | 7,0 visible y alcanzable |
| Primera visita AR | Cifra oculta | 7,0 visible y alcanzable |
| Seguimiento APs | Cifra oculta | 7,0 visible y alcanzable |
| Seguimiento AR | Cifra oculta | 7,0 visible y alcanzable |

En los cuatro casos la caja de resultado se mantuvo dentro de la sección con diferencia cero entre altura de contenido y máxima. Con la escala completa, el centro del valor en pantalla correspondía al propio resultado. No se demuestra pérdida por recorte en escritorio.

## Decisión pendiente de revisión

Conservar la interfaz. Proponer a 07A una futura actualización de pruebas. Para RAPID3, comprobar el estado inicial sin total y la caja visible, completar los datos con los controles y exigir la cifra esperada, el acceso a su centro y la altura sin recorte. Para Ayuda, separar el alcance de escritorio de las observaciones a anchos estrechos, aislar el caso PCR con valor inicial comprobado y evitar clics forzados. No ocultar fallos de escritorio ni convertir los avisos móviles en éxitos. Las dos pruebas originales se mantienen intactas y pueden seguir fallando en la nocturna. Sin validación manual, piloto ni publicación.
