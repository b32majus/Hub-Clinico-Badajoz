# NEXUS-PREP-INT · integración privada del 31/12/2026

Sil autoriza integrar PREP-04A y 06A/B/C tras la publicación de Farmacia, coordinando el turno con Derma y generando versiones una sola vez. Base promueve/nexus-v4 3223ac8e080f1223b5ae9fa8f76f7b8810a3a44b, PR #1255 fusionada, CI y Pages correctos. HEAD idéntico y árbol inicial limpio en private/nexus-prep-int-311226. Preflight de reservas y candidatos en el VPS. El cierre documental FH queda en su hilo.

Incluir fuentes locales de SheetJS, lectura R17, filtrado por sexo y pruebas de los cuatro candidatos 21a32af5. Preservar HTML publicado salvo huellas, versiones calculadas sobre el resultado. No tocar Excel, Derma, datos clínicos, interfaz ni ramas de origen. Sin commit, push, issue, PR, fusión pública o despliegue. Para revertir, excluir esta rama aislada. Aceptación por comparación de fuentes y HTML, verificación de versiones, recorrido Estadísticas con CSV y respaldo de catálogo de Seguimiento FH. Reutilizar QA de pruebas sin cambios. Conservar evidencia, límites y estado final.

## Resultado privado

Integrados [04A](NEXUS-PREP-04A.md), [06A](NEXUS-PREP-06A.md), [06B](NEXUS-PREP-06B.md) y [06C](NEXUS-PREP-06C.md). Sus notas de integración pendiente describen los candidatos de origen. El cierre de FH-UX-01 está en DONE, #1254 cerrada y Done en proyecto 2. Se preservan las once páginas de Farmacia publicadas y el contenido de los 19 HTML salvo sus versiones. Turnos temporales bajo bloqueo con devolución de las reservas, incluido DRET-BC y Seguimiento FH. Copias de control en encargos/NEXUS-PREP-INT del VPS.

- Una ejecución con escritura del generador en esta integración y verificación posterior sin escritura. 22 entradas, 223 recursos. Siete consumidores de dataManager con huella 7452aaf4307c.
- Estadísticas en Chromium automatizado 17/17 con filtrado, tabla y CSV, sin errores. Seguimiento FH real del candidato, con JSON bloqueado y URL vieja bloqueada, sin petición de la versión antigua. API del catálogo en Chromium con fuente excel, SheetJS 0.20.3, 16177 filas CIMA y dos locales, consola limpia. Comprobación técnica del respaldo, sin recorrido clínico completo.
- Registrada la prueba de compatibilidad que quedaba fuera del listado. Inventario CI de 370 pruebas correcto, sin ejecutar la batería completa. Compatibilidad R17 en memoria superada. Sin modificaciones de libros. Se mantienen los límites de 06B y la observación de Sjögren de 06C. Sin validación manual de Office ni piloto.

Candidato congelado en privado. Para publicar se requerirá autorización específica y reservar de nuevo las rutas antes de cualquier escritura. Contrastar nueva base, conservar las altas de Derma en tools/ci_checks.list y las de PREP, verificar atributos de fin de línea del proveedor antes de distribuir. Reconciliar PREP-05, índice, estado y relevo en el cierre autorizado. No adelantar el estado publicado.

## Publicación autorizada el 31/12/2026

Sil autoriza el ciclo completo por NEXUS-OPS, condicionado a controles verdes y conservación de ramas. Esta autorización sustituye el límite de la fase privada. Incluye la actualización del índice, estado y mapa del manual. La issue y el registro de NEXUS-OPS acreditan el resultado final. PREP-05 queda como antecedente de diagnóstico de A04/A05. La corrección del filtro y su cobertura de exportación se entregan en 06A, los controles de interfaz en 06B y 06C. El caso intermitente de Sjögren se observará en la nocturna ordinaria. Sin cambios en Excel ni autorización de piloto. Si fuera necesario revertir tras publicar, preparar una PR de reversión sobre la base vigente, sin reescribir ramas.
