# DRET-UX-01B/C · candidato privado (31-12-2026)

Estado: implementado y comprobado en candidato, pendiente aceptación de Sil; no publicado ni apto para piloto. Base publicada 21a32af52a785498f7ca291621ed63d4ab58f488; PR #1253 fusionada. Base de trabajo: DRET-UX-01A R3, aceptado por Sil. Rama aislada feat/derma-dret-bc-privado-311226. Reserva DRET-BC ampliada; no integrar las PR históricas en cascada.

- B: PsO primera y seguimiento, jerarquía de secciones plegables de Reuma, campos nx-campo, rejilla nx-formulario, botones nx-boton, estados/chips explícitos, DLQI y bloques de tratamiento. El panel de salida/restauración preexistente queda tras los bloques clínicos, sin alterar sus acciones.
- C: HS primera, seguimiento y conjunta; catálogo nx-boton, nx-casilla, nx-formulario, nx-acciones y hoja nexus_piezas.css en shadow root, bloques y estados comunes; matriz anatómica, IHS4 y cinco pasos de conjunta intactos.
- No toca Excel, contratos, cálculos, almacenamiento, datos clínicos ni otros servicios. No publicar ni abrir issue/PR/push/merge sin GO separado. Reversión: R3 inmutable y fuentes congeladas; conservar ramas.

QA focal en paralelo: PsO demo OK 73; primera y seguimiento HS OK; conjunta HS OK 1440 y 390. En R2 únicamente CSS de peso/contraste: navegación real de cinco flujos desde portada, capturas de escritorio y consola limpia; comprobación del campo normal 400, chip activo por clic y botón HS blanco sobre morado. Vista privada limitada a 41 recursos, .git/config HTTP 404. Sin suite global. Cora revisó diff y capturas; las delegaciones no devolvieron cambios y la implementación se ejecutó en paralelo por rutas mediante Cora, sin nueva auditoría independiente.

Pendientes: aceptación visual Sil; DRET-D01-INICIO y respaldo GitHub con autorización expresa, una integración y publicación por NEXUS-OPS-01.2 autorizada. Mantener Excel intactos. Índice/estado general se reconciliarán al integrar la ficha.
