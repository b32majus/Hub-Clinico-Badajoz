# DRET-UX-03 · formularios, PASI, tratamientos y cierre
31-12-2026. GO de Sil exclusivamente para implementación privada, desde ChatGPT con Sol en paralelo, QA focal y vista Tailscale. Sin publicación ni autorización de piloto. Aceptación visual y funcional de Sil pendiente.

## Base y preflight
Worktree dret-bc-311226, rama feat/derma-dret-bc-privado-311226, HEAD 21a32af52a785498f7ca291621ed63d4ab58f488 igual a promueve/nexus-v4 y Pages, #1253 fusionada, #1252 cerrada. Snapshot UX02 de 34 rutas cotejado, vista 18466 congelada. Panorama DRET-BC, ampliación a esta ficha. Farmacia y PREP-01/04/05 disjuntas. PR antiguas #1174, #1177, #1183, #1187 y #1176 como referencia, sin fusionar. Base de decisiones: informe de 27 puntos 31-12 en UX01BC/revision-Sil. Consulta de primera visita y seguimiento, editor R17 y estilos publicados, DESIGN y controles nx-*.

## Alcance
03 y 18–22. Reutilizar regiones y cálculo de PASI, coherencia de estado con TXT y revisión FH en ambas visitas. Limpiar procedencia entrante y metadatos de ensayo, conservar derivación saliente. Homogeneizar controles de PsO y referencias compatibles. Texto de PURE-4 en la demo privada a partir del original de Valme 9d722c8 y autorización de uso hospitalario confirmada por Sil. Sin ampliar derechos a publicación, puntuar ni interpretar.
12–17. Separar tratamientos previos, entrada y prescripción, quitar tarjetas sin alterar otras, decisión explícita por línea y motivo, ayudas de selección sin inventar dosis, vía o pauta. Mantener campos propios de HS y fototerapia. 23–25. Orden de Reuma para acciones con destino operativo, historia, revisión local FH, revisión de visita donde exista, nuevo paciente. JSON de prueba separado. 26–27 preservar conjunta y matriz.

## Rutas y límites
Un integrador sobre modules/derma (controlador y estilos PsO, etiquetas, nota/fila y review, visitas y estilos HS), previews/derma/index.html, pruebas específicas y capítulos 10–12 que requieran actualización. Equipos separados en copias de trabajo, fusión por bloques y comprobación de huellas antes de aplicar. No tocar Excel, D03, D06/D19, comunes, Reuma, Farmacia, Enfermería, Home, acceso general, infraestructura existente, reservas ajenas, GitHub, Kanban o Pages. Sin commit, push, PR ni merge. No habilitar BBDD ficticia ni informe al paciente. Solo datos de prueba.

## Verificación y reversión
Aceptación: comprobar en ambas visitas el PASI vacío, incompleto, cero y completo, y las salidas. Introducir dos previos y una prescripción, quitar uno, dos decisiones distintas, sin contaminación al reanudar, TXT y fila de prueba. HS medicamento y cierre, navegación a conjunta preservada. Vista temporal de recursos permitidos, verificación visual y consola. Sin batería general. Mantener la vista UX02. Revertir solo rutas de esta ficha con la copia UX02 y cotejo de huellas, sin reset ni cambios ajenos. Registrar resultado, límites y validación pendiente.

## Resultado privado del 31-12-2026

Vista UX03 (vista privada) · Comparar con UX02 (vista privada). Validación de Sil pendiente. Datos sintéticos únicamente. Sin publicación ni autorización para piloto.

- 03, 18–21. PASI regional común a ambas visitas PsO. Comprobados vacío, parcial, incoherente, cero y 3,0 con TXT y revisión FH. Síntomas y plan alineados. Se retiran procedencia entrante y metadatos de desarrollo. PURE-4 de Valme con texto autorizado para uso hospitalario según Sil, sin puntuación. Revisar derechos de difusión antes de publicación.
- 12–17. Tarjetas propias de Derma siguiendo el patrón R17. Previos, entrada y prescripción diferenciados. Máximo 12 por grupo en PsO. Selección de catálogo solo por nombre. Decisiones por medicamento de entrada en seguimiento, inicio nuevo o ya programado y marca explícita para revisión local. En HS se compactan las tarjetas y se mantienen las particularidades clínicas.
- 22–25. Referencia anterior separada. Historia Clínica, Solicitud FH, revisión de visita donde procede y Nuevo Paciente. En PsO el JSON de ensayo queda aparte. Se leen v1 y v2. La extensión de answers v2 no es retrocompatible con el lector antiguo para tarjetas nuevas. No modifica D03.
- Pruebas focales del tramo en navegador. PsO 93 comprobaciones, primera y seguimiento HS y conjunta en ambas anchuras. En el enlace final se comprobaron selección sin rellenar dosis, vía o pauta, eliminación aislada, dos decisiones, recuperación F5, TXT, relectura, PASI y selección FH sin errores de consola. Evidencia local en verificar.mjs, live.log, pso.log, hs.log, hs_multi.log y capturas. 41 de 41 recursos verificados en cada vista.
- Pendiente de revisión integral por Sil. El catálogo local y la pauta manual no equivalen a toda la edición de Reuma. Quedan la validación de referencias clínicas y campos específicos, 11 y acceso general, revisión de 26–27, estructuración BBDD, informe al paciente, interoperabilidad D06/D19 y respaldo GitHub con autorización independiente. La revisión de Farmacia no envía solicitudes. No se cierran los 27 puntos en bloque.
- Excel, otros servicios y recursos comunes sin cambios. Resguardo acumulado de 35 rutas en UX03. Sin commit, push, PR, fusión ni publicación.
