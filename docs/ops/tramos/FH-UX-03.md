# FH-UX-03 · Vista rápida y panel longitudinal

Sil ha validado las maquetas R01. Implementación privada desde promueve/nexus-v4 afeb8a34811ea279ff4d10ac6915c58c24d62680, rama feat/fh-ux03-311226. Se han contrastado Pages, reservas, huellas de las maquetas y el estado de la base. Cambios acotados a las dos entradas de Farmacia, sus scripts y la hoja de presentación compartida.

Conservar la búsqueda por CIP, la procedencia de los registros y la acción por estado. Diferenciar solicitud, validación y líneas activas explícitas. Reutilizar avisos y el adaptador de historial de la sesión. Presentar fechas y valores sin completar huecos ni derivar pautas, causalidad o actividad. Mantener el acceso a la página de detalle existente. Sin cambios en Excel, contratos, captura, exportación, Derma ni Reuma.

Comprobar vista rápida, navegación al panel, identidad y datos ausentes, ampliación, selectores y retorno en escritorio con casos sintéticos. Criterio de aceptación para revisión privada. Sin errores de consola ni cambios en los libros. Reversión conservando la rama aislada y utilizando la base. Ciclo autorizado por Sil tras validar la entrega. Una PR a promueve/nexus-v4, fusión tras controles, conservar la rama y verificar Pages, VPS y Kanban. Reversión tras publicar mediante PR inversa autorizada.

## Implementación privada y control focal

Disponible en la previsualización privada del puerto 18555, entrada farmacia_index.html. Validada por Sil para la demo. Se conservan el historial detallado y los destinos de las acciones por estado. La vista ampliada utiliza los mismos selectores del panel. El Excel aporta sus propios datos mediante el adaptador de la sesión. Los indicadores que faltan no se completan con demostraciones.

Chromium con datos sintéticos. Pasan farmacia_quickview_actions_layout (reserva ampliada al test para comprobar también desbordamiento en ventana baja cuando el contenido ya cabe), farmacia_quickview_raw_proms, farmacia_longitudinal_raw, farmacia_dashboard_demo_proms y farmacia_panel_qa1098 (12/12). Recorridos adicionales por Tailscale con FH-001 y FH-002, ampliación y vuelta, foco del buscador, ausencia de historial. Caso sintético en memoria con cero, medición sin fecha y DLQI sin versión comparable. Sin cambios XLSX.

Se actualizaron las huellas de ambas entradas con el generador en una copia aislada. Se regeneran los dos mapas del manual en el turno de publicación sin modificar el trabajo privado de Derma.
