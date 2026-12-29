# NEXUS-CI4 · Evitar verificaciones duplicadas

Base promueve/nexus-v4 en 66b415fa, #1217. Comparar GitHub, Pages, estado del worktree, reservas y PR abiertas antes de editar. En #1217, el control final de PR tardó 5 min 49 s y repetirlo sobre el árbol idéntico tras integrar ocupó 7 min 40 s. Pages tardó 37 s en paralelo.

## Alcance y aceptación

Mantener el nombre Deterministic suite y toda la cobertura de verify:nexus. Separar las pruebas de navegador en dos grupos disjuntos por orden alterno. En PR, ejecución manual y push sin evidencia suficiente, los tres trabajos deben terminar correctamente. Ningún fallo, cancelación o salto parcial puede dar verde. La rama debe mantenerse actualizada antes de fusionar.

Reutilizar exclusivamente una PR interna fusionada mediante merge de dos padres, con la misma base, cabeza, árbol, workflow y ejecución correcta. Contrastar el commit de prueba de GitHub con el merge real. Registrar el enlace de la evidencia. Si no puede comprobarse, repetir los controles. No afecta al despliegue, pruebas nocturnas, permisos, protección de ramas, reglas clínicas ni contrato Excel.

## Verificación y reversión

Probar la decisión con casos simulados de coincidencia, divergencia y error de API. Verificar el reparto sin ejecutar dos veces los navegadores. Comprobar el resultado real de Actions en la PR y tras integrar. Revertir mediante PR del cambio de CI si hay falsos verdes o regresión. Durante el diagnóstico usar workflow_dispatch para forzar la batería completa. Issue aprobada, commit, push, PR en borrador y fusión solo con permiso explícito. Conservar rama. Verificar Pages por separado.
