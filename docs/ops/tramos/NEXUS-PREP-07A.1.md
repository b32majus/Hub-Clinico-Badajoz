# NEXUS-PREP-07A.1 · Qué queda realmente en el tablero

31/12/2026 · Revisión privada de Sil. No se han modificado las tarjetas.

**Orden y base.** Conciliar las 19 issues sin tarjeta visible y las seis en Todo del corte de 07A. Base promueve/nexus-v4 afeb8a34811ea279ff4d10ac6915c58c24d62680, #1259 fusionada, #1258 Done. GitHub, Pages, CI, espejo y rama private/nexus-prep-07a1-311226 comprobados. Worktree limpio antes de reservar. Consultados índice, estado, continuidad Reuma §§1 y 7, fichas, contratos, maestros del VPS y turnos. Las reservas DRET-BC y FH se conservan. La conexión de Derma a Home corresponde a Derma. La incidencia de destino de 07D.1 pertenece a la continuidad interna de Farmacia, fuera de la solicitud Derma → FH de #698.

**Alcance y reversión.** Solo esta ficha. Para revertir, excluirla. Sin cambios en aplicación, libros, caché, GitHub ni Kanban. Sin commit, push, PR o publicación. Integrar las precisiones en el maestro de 07A y revisar índice y estado solo al preparar una entrega autorizada.

**Criterio y cotejo.** Consultas de lectura paginadas al proyecto 2 y por referencia. 115 elementos, 114 issues del repositorio y un elemento adicional. Sin duplicados de número ni diferencias de estado entre las dos consultas para la muestra. 65 referencias del corte ampliado con #1258 y #1259, de las que 20 son PR (13 fusionadas y 7 abiertas) y 45 son issues (20 cerradas y 25 abiertas). Las seis en Todo corresponden a la muestra, no al total del tablero. Evidencias privadas en encargos/NEXUS-PREP-07A.1. Contraste documental y de código, sin pruebas de interfaz en esta orden.

## Las 19 sin tarjeta vinculada visible

| Grupo | Nº | Evidencia y propuesta de gestión |
|---|---:|---|
| Retención y recuperación · #621 #713 #716 | 3 | Una decisión común de centro y dos aplicaciones. modules/dataManager.js usa sessionStorage y contempla claves heredadas. La recuperación de sesión no acredita caducidad en un puesto compartido. Definir tiempos, responsables y relevo antes del piloto. Mantener el alcance específico de FH. |
| Dependencias · #715 | 1 | #1257 incluyó SheetJS local. index.html mantiene unsafe-inline. Separar lo instalado de los requisitos pendientes de Informática. |
| Cualificación · #724 #725 #726 | 3 | Badajoz FH, Badajoz Reuma y Cáceres FH requieren evidencias y responsables propios. Condicionar la aceptación al centro y a la recuperación. No extrapolar la demo. |
| Enfermería · #696 | 1 | Revisar solicitud y retorno con FH, incluidos dos profesionales y los libros de ambos servicios. No duplicar el trabajo de formularios existente ni confundir una solicitud con la decisión de FH. |
| Interoperabilidad · #694 #721 #722 | 3 | #694 depende del acceso a FarmaTool/PreSalud. Relacionar #721 y #722 con #1043, #1050 y #1051. El comentario de #721 aplaza F4.5/F4.6. El arreglo de hoja de destino no exige reabrir el adaptador. |
| Organización · #731 #732 #733 #734 #856 | 5 | Comunicación, circuitos, sistemas e indicadores. Tratar #856 como agrupador de Cáceres. Confirmar con cada servicio qué corresponde a PROMueve y qué requiere software. |
| Mantenimiento · #389 #570 | 2 | Para #389 conservar lo resuelto en #391, #394 y #395. Falta el esquema específico de module-releases en schemas/deployment. Para #570, modules/customSelect.js ya revisa solo selecciones cambiadas y omite pestañas ocultas. Persiste el intervalo de 300 ms para cambios sin eventos. Medir antes de retirarlo. La limpieza CSS es independiente. |
| Perfiles de hospital · #1023 | 1 | Aplazado. Mantener paquetes diferenciados hasta nueva decisión. |

## Las seis tarjetas de la muestra en Todo

| Issue | Qué conservar y qué falta |
|---|---|
| #1043 | #1090 y #1097 ya separaron la frontera de exportación y códigos V2. modules/farmacia_export_boundary.js y docs/contracts/FARMACIA_DELIVERY_RESULT_V1_CONTRACT.md. Delimitar con #721 el resultado de entrega tipado y el adaptador. |
| #1049 | Corregir el estado inicial. Reuma ofrece el informe con revisión en ambas visitas, según modules/reumaInformePaciente.js y REU-24ABC. Confirmar lenguaje, patología, firma, validación local y alcance en otros servicios antes de cerrar. |
| #1050 | scripts/farmacia_export_v2_core.js ya contempla códigos. El mapeo #750 es documental. Quedan perfiles y conexión institucional con #722. |
| #1051 | Camino a servidor aplazado. Agrupar dependencias F4.5/F4.6 con las anteriores, preservando el circuito manual de FH. El diseño no acredita despliegue. |
| #1056 | Mantener aplazado hasta después del 11 de enero y autorización propia. main ya existe. Evaluar Pages, automatismos y PR antes de planificar la migración. |
| #1066 | Idea. Definir inicio, pausas, fin y destino de datos. El tiempo de formulario no mide por sí solo la consulta. |

## Cuatro tarjetas adicionales que conviene actualizar antes de asignar trabajo

- #1042 figura sin empezar. REU-19AC y modules/reumaRecordatorios.js ya cubren avisos individuales por historial, con seis meses para actividad y PRO y doce para función y daño. Aclarar si se pidió además un listado de pacientes.
- #1046 recoge varios filtros. PREP-06A ya verificó sexo en Reuma. Delimitar por servicio lo que falta.
- #1047 ya distingue inducción solicitada y validada en farmacia_validacion.html y scripts/farmacia_validacion.js. La copia se ofrece por acción explícita. Revisar la simplificación residual con Farmacia.
- #1052 agrupa BASFI, lupus y Sjögren. REU-19AC, REU-22 y seguimiento.html ya documentan instrumentos y cobertura. Revisar las decisiones clínicas residuales con Reuma.

Priorizar la actualización de descripciones antiguas, conservar las relaciones entre tareas y acordar responsable para las condiciones de piloto. No hay evidencia suficiente para cerrar automáticamente las tarjetas ni para crear 19 tareas nuevas.
