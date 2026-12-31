# FH-UX-01 · Inicio de Farmacia

Inicio de Farmacia validado por Sil. Mantener tres colas, nueve desgloses, dos cargas independientes, búsqueda y accesos clínicos. Retirar el enlace directo a Reumatología sin cambiar los servicios clínicos. Sin cambios en Excel, acceso común ni formularios.

## Alcance e integración
Base promueve/nexus-v4 21a32af52a785498f7ca291621ed63d4ab58f488. Rama feat/fh-ux-01-r2-311226. Sil autoriza el ciclo completo por NEXUS-OPS conservando ramas. Confirmar despliegue en Pages y cierre en la issue correspondiente. No autoriza piloto.
La presentación se monta en scripts/farmacia_index.js sobre los controles existentes. La hoja css/farmacia_inicio.css se importa desde farmacia_style.css. En los HTML solo cambian versiones. La suma de estados de Enfermería puede diferir del total que incluye validaciones pendientes. Sin suma entre colas. Se conserva la exigencia de profesional y libro. No se toca el catálogo ni se infieren tratamientos.
Reversión mediante PR inversa con regeneración de versiones sobre la base vigente, sin modificar los libros.

## Comprobaciones
Panorama, PR y turnos por rutas. Chromium con datos sintéticos a 1280 × 800. Sesión profesional y plantilla FH, 1/4/3 y nueve filas, tres diálogos, Enfermería (4 registros), búsqueda FH-004 con vista rápida, quitar y recargar FH, paso a Validación sin enlace directo a Reumatología. Se conserva Enfermería de Reuma. Presentación agrupada en el script existente para compatibilidad con el entorno de pruebas. Control de Inicio 31/31. Sin otras maquetas en el alcance.

Revisión FH-UX-01-R2 (#1254). El control local detuvo el primer candidato antes de subir. Se crean nodos DOM directamente. Misma presentación, alcance y controles.
