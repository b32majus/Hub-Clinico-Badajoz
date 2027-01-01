## NEXUS-PREP-08-PUB · Cierre de duplicadas activas y prueba del destino de Seguimiento

01/01/2027. Integración de [08A](NEXUS-PREP-08A.md), [08A.1](NEXUS-PREP-08A.1.md), [08B](NEXUS-PREP-08B.md) y [08B.1](NEXUS-PREP-08B.1.md). Esta WO sustituye los límites de publicación de los candidatos. Sil autoriza un ciclo NEXUS-OPS con issue aprobada, Kanban, commit, push, PR y fusión tras controles, Pages, sincronización y conservación de ramas.

**Objetivo y preflight.** Evitar que una copia activa recupere el trabajo tras confirmar Terminar y comprobar el rechazo de la hoja errónea en Seguimiento FH. Base promueve/nexus-v4 c2d65e6714a1d1060e00c80b5aa0cf5c9ef4fe1a, rama privada limpia, revisión del índice, estado, continuidad, turnos y comparación con 7911b1dd de los nueve archivos. Conservar la integración de Dermatología.

**Alcance.** Barra común, escucha en Inicio, comprobaciones de módulos, destino FH y versiones, huellas de sus consumidores y documentación asociada. Sin cambios en Excel, reglas terapéuticas, interfaz clínica de Seguimiento ni despliegues de centros.

**Aceptación y QA.** Evidencia Chromium de los candidatos con datos sintéticos. Cancelar conserva el trabajo. Confirmar avisa del descarte y transmite el cierre a las copias activas del mismo turno sin afectar a un turno independiente. En Seguimiento la hoja incorrecta bloquea la confirmación y mantiene el portapapeles hasta corregir el destino. Verificar de nuevo versiones, mapa y controles obligatorios sobre la integración. Sin ensayo en Office ni acreditación de piloto. Las ventanas suspendidas, restauradas o sin escucha pueden quedar fuera del cierre.

**Reversión y reporte.** Antes de fusionar, detener el ciclo si falla un control. Después, revertir la integración mediante una nueva PR autorizada y revisar huellas. Conservar ramas y evidencias. NEXUS-OPS registra issue, PR, SHA, Pages, tablero y cierre del VPS.
