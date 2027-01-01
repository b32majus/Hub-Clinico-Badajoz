# NEXUS-PREP-08A · Sesión y relevo en un puesto compartido

01/01/2027 · Revisión privada T02 y T15. Q28 establece cierre por pestaña, nombre y libro obligatorios y recuperación en el mismo turno. Distinguir una pestaña independiente de una duplicada. Verificar los límites de la recuperación de borrador y la pérdida de almacenamiento sin fijar una política institucional.

**Base y preflight.** promueve/nexus-v4 7911b1dd51fcde82095cc94530024e41113b726e tras #1265, #1264 Done, CI y Pages correctos. Espejo coincidente, rama private/nexus-prep-08a-010127 inicialmente limpia. Consultados índice, estado de WO, continuidad de Reuma §§1 y 7, manual 06, PREP-07, maestro transversal, relevo, backlog y maestro de Reuma. Reserva de esta ficha exclusivamente. El turno de sesión del acceso común permanece intacto.

**Criterios y límites.** Reutilizar pruebas equivalentes. Comparar acceso y recuperación reales con datos sintéticos en navegador de escritorio. Contrastar el cierre de la pestaña original con el estado de otra. Distinguir evidencia funcional de simulación de fallos. Sin cambios en aplicación, libros, caché, contratos ni tablero. Sin commit, push, PR ni publicación. Reversión mediante exclusión de la ficha. Reconciliar manual, índice, estado y maestro al autorizar una integración.

## Resultado para decidir antes de un piloto

**Una pestaña duplicada conserva el acceso a la consulta tras cerrar el turno en la original.** En Primera visita de Reuma, con nombre y libro sintéticos, la duplicada ofreció «Continuar visita». Tras confirmar «Terminar» en la original y comprobar que su turno desapareció, se pudo recuperar el nombre y el CIP sintéticos desde la duplicada. Esta conservaba el identificador de turno y la entrada del libro en sesión. No requirió identificar de nuevo al profesional. Una pestaña independiente del mismo navegador sí pidió acceso y no recibió el turno.

El comportamiento observado encaja en el cierre por pestaña de Q28. No acredita aislamiento al entregar el equipo completo. El [manual 06](../../manual-tecnico/06-borrador-y-datos-navegador.md), §7, necesita una precisión sobre el estado inicial de una duplicada. Las dos copias pueden evolucionar de forma independiente. En modules/nexus/piezas/nx-shell.js, cerrarTurno elimina datos locales de la pestaña actual. En modules/reumaBorrador.js, mismoTurno compara contra un identificador que también se copia al duplicar. No se ha comprobado el mismo caso en Farmacia, otros navegadores ni puestos de hospital.

**Propuesta para T02, pendiente de decisión.** Antes de compartir un equipo con datos reales, definir si «Terminar» debe invalidar en todas las pestañas las copias del mismo turno. Preservar el aviso de trabajo sin exportar, impedir que el siguiente profesional recupere ese borrador y evitar el descarte silencioso. No interrumpir por nombre sesiones independientes. Mantener F5 dentro de un turno activo. El centro debe acordar el relevo de puesto y qué hacer con visitas no exportadas. Un cierre aislado no basta como garantía de entrega del puesto.

## Evidencias y límites

| Caso | Resultado |
|---|---|
| Pestaña nueva y duplicación nativa | Chromium 151.0.7922.34 automatizado a 1366 × 900. Extensión temporal de prueba sin permisos de datos, con la operación del navegador chrome.tabs.duplicate. Identificación, edición y botones reales. Sin copiar manualmente almacenamiento ni modificar el DOM. Cero errores de página y consola en el recorrido. |
| Pérdida total de almacenamiento de sesión | Ensayo técnico independiente. Se vació sessionStorage del origen local en una pestaña de prueba mediante DevTools después de crear el borrador. El dato permaneció visible antes de F5. Al recargar se exigió acceso y, tras seleccionar el mismo libro y profesional, los campos de CIP y nombre estaban vacíos. Cero errores de página y consola. No demuestra una pérdida espontánea, fallo de hardware ni recuperación duradera. |
| Cuota de borrador, F5 y relevo | Reutilizados los 11 controles de [PREP-07](NEXUS-PREP-07-INT.md). Se revisó el diff hasta #1265, sin cambios de esos componentes de sesión. El fallo de cuota simulado avisó y retiró la copia desactualizada. Se comprobó recuperación con F5 y confirmación, relevo de Reuma incluso con el mismo nombre y Atrás tras cerrar Reuma y Farmacia. W22 sigue sin evidencia de restauración desde bfcache. |

Para reproducir ambos controles nuevos desde este worktree, ejecutar node ../../encargos/NEXUS-PREP-08A/check.mjs y node ../../encargos/NEXUS-PREP-08A/perdida.mjs. Evidencias en check.log y perdida.log junto a los scripts. Reutilización de encargos/NEXUS-PREP-07-INT/r14.log. Solo datos sintéticos, acceso local, libros generados en memoria, perfil temporal. No se ha realizado QA manual.

**Seguimiento.** #621, #713 y #716 abiertas. #1076 cerrada. La prueba no justifica reabrir el borrador de Reuma. Asignar la decisión de alcance de cierre a Sil y al centro y revisar con el responsable de sesión la invalidación de copias del mismo turno antes de cambiar el código. T15 conserva sus criterios independientes sobre sustitución de libro. Ficha privada pendiente de revisión y reconciliación documental, sin aprobación de piloto.
