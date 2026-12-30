# NEXUS · Trabajo en paralelo

Si afecta a Reuma, aplicar la [continuidad de ReumaNEXus](../reuma/CONTINUIDAD_REUMANEXUS.md) antes de reservar. Incluir esa referencia y las protecciones en cada encargo delegado.

Esta guía se aplica a Farmacia, Reuma, Dermatología, Enfermería, datos y componentes compartidos. Cada orden tiene una rama, un worktree y una persona o hilo responsable. Las decisiones clínicas, el alcance de la orden y los permisos de Sil siguen vigentes. Una reserva no autoriza a publicar.

## Qué hacer al abrir o retomar un hilo

1. Leer la orden y el relevo. Consultar en GitHub la rama publicada, Pages, las PR y el proyecto 2. Revisar [índice](../INDEX.md), [estado](WORK_ORDER_STATUS.md), el contrato afectado y las [fichas de entrega](tramos/).
2. Revisar `git status -sb`, `git rev-parse HEAD` y `git worktree list`. Identificar rutas, reglas compartidas, pruebas y dependencias con el [mapa de recursos](../manual-tecnico/09-dependencias.md). Comparar las PR por contenido y por base. Una PR puede estar en verde sobre otra aún en conflicto.
3. En el VPS usar la copia operativa de `bin/nexus_paralelo.py` desde el worktree. Si ya está integrado el protocolo, se puede usar `tools/nexus_paralelo.py`. Ambos consultan el mismo directorio Git común. Antes de escribir, reservar las rutas exactas o subdirectorios que se cambiarán y los temas transversales que se modificarán. Para consultar código no se necesita reserva.
4. Si el mismo hilo vuelve sobre una WO activa, consultar y ampliar su reserva. Ante una colisión, mantener el trabajo independiente y secuenciar solo el punto compartido. No liberar reservas ajenas. Una sesión suspendida conserva la suya.

Ejemplo ficticio desde un worktree nuevo basado en la rama publicada. Sustituir la WO y las rutas por las autorizadas. Añadir `--issue NUMERO` cuando exista una issue del alcance.

```bash
P=../../bin/nexus_paralelo.py
python3 "$P" panorama
python3 "$P" reservar WO-EJEMPLO --ruta modules/miFormulario.js --ruta tools/miFormulario_check.mjs
python3 "$P" ampliar WO-EJEMPLO --ruta primera_visita.html --ruta docs/ops/tramos/WO-EJEMPLO.md
python3 "$P" panorama WO-EJEMPLO
python3 "$P" comprobar WO-EJEMPLO
```

## Reparto

| Cambio | Cómo coordinarlo |
| --- | --- |
| Formulario, cálculo o prueba de un módulo | Avanzar con rutas disjuntas. Revisar también consumidores indirectos. |
| Identidad, sesión, navegación, catálogo, Excel o caché | Añadir el mismo `--tema` en ambas órdenes cuando cambien la misma regla. Acordar un responsable del contrato. Una segunda rama puede avanzar en sus rutas sin modificar ese contrato. |
| Índice, mapa, lista de pruebas o estado de WO | Registrar avances en una ficha propia. Al coincidir entradas, conservar las dos y comprobar sus enlaces. Regenerar mapas desde el contenido final. |
| Integración de varias ramas | Una reserva `--tema integracion` por turno. Verificar los extremos de cada rama, los cambios ya publicados y las PR alternativas. Evitar aplicar dos veces el mismo delta. |
| Publicación | Una reserva `--tema publicacion` y autorización expresa. Volver a consultar GitHub antes de integrar y comprobar después el SHA de Pages. |

El registro admite los temas `identidad`, `excel`, `catalogo`, `navegacion`, `cache`, `sesion`, `integracion` y `publicacion`. Reservar `cache` si cambia el mecanismo de versión. Un ajuste de un recurso ordinario solo precisa sus rutas y los consumidores que va a reescribir.

## Durante la ejecución

- Repetir `panorama WO` al retomar una sesión y antes de ampliar alcance. `listar` muestra las reservas locales aunque GitHub esté caído. El registro queda fuera del árbol versionado. Su bloqueo de fichero protege las altas concurrentes de los worktrees del mismo clon. No se comparten reservas automáticamente con otros clones.
- `comprobar WO` compara rutas declaradas, diferencias desde el inicio de la WO, cambios locales y archivos sin seguimiento. Detecta solapamiento de carpetas, coincidencias de tema y avance de la base publicada desde la reserva. Las coincidencias con PR en GitHub son avisos que requieren revisión. Si aparece «parcial», obtener la lista completa de archivos y PR antes de dar el visto bueno. La herramienta lee GitHub y Kanban, no modifica sus estados.
- Las sesiones ya abiertas y los agentes que no consulten este protocolo pueden seguir escribiendo. Revisar sus ramas y el estado de otros worktrees antes de concluir que una ruta está libre. Si hay cambios concurrentes, conservarlos y revisar el delta en una rama de integración independiente. Nunca forzar el push ni reescribir la historia. Una nueva base requiere una nueva comprobación.
- Las URLs de JS y CSS se generan con `node tools/nexus_version_check.mjs --write`. Cada recurso recibe la huella de su contenido final, incluidos los enlaces a sus dependencias. Las dos hojas fundamentales del sistema de diseño se versionan juntas porque se cargan como una unidad en todas las páginas raíz. Las rachas numéricas largas se separan con un guion bajo para evitar coincidencias con teléfonos. Probar también el módulo vecino y la caché previa. Si dos ramas cambian la misma URL, resolver primero el contenido y regenerar al final. No elegir en bloque la versión de una rama.

## Cierre

Para Reuma, consolidar IDs afectados, pruebas, conflictos y responsable del resto antes de liberar. Una discrepancia relevante mantiene abierto el cierre documental.

1. Guardar una ficha en `docs/ops/tramos/<WO>.md` con objetivo, base, ramas y PR, alcance, exclusiones, riesgos, reversión, pruebas y estado. El directorio enlazado desde los dos índices permite añadir fichas en paralelo sin editar ambos ficheros en cada avance. Actualizar los documentos maestros cuando cambie el estado común, el contrato o la decisión.
2. Antes del push, ejecutar `comprobar WO`, pruebas dirigidas, mapas y control rápido con el commit limpio. Revisar permisos, estado de la issue y proyecto. Si GitHub o Kanban no se pueden consultar, registrar la comprobación pendiente. Contrastar la CI final de rama y PR. Sin autorización de fusión, mantener la tarjeta en curso y la PR en borrador.
3. Comprobar la rama remota, la base real y Pages por separado. Dejar evidencia y actualizar el relevo y el backlog sin pisar las aportaciones de otros hilos. Guardar una copia previa y contrastar el contenido inmediatamente antes de escribir.
4. Con el trabajo guardado y sin ediciones activas, ejecutar `python3 "$P" liberar WO-EJEMPLO` desde la rama titular. Se conserva el registro de inicio y fin. La liberación solo termina el turno de escritura. Para retomar una PR en revisión, abrir otra WO con su propio identificador y la misma issue si el alcance sigue vigente.
