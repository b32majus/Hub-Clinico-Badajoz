## REU-09.1 · R30
Sil autoriza la implementación en una rama de revisión desde promueve/nexus-v4 @ d0b50251b5f8c87f89093ae1085f81c7d916385d. La publicación y el candidato de Sol permanecen intactos. Sin fusión ni despliegue. #1193 es documental.

- Primera visita y seguimiento de las cinco patologías. Reutilizar la línea nativa, categorías, CIMA y pauta. Ninguna continuación automática.
- En seguimiento, decidir por medicamento, mantener con adherencia, ajustar conservando lo anterior o discontinuar con motivo y efectos. Las altas son prescripciones sin acreditar administración. Sin selector de situación ni consulta adicional de envases.
- Selección por línea Inicio o Switch. Al discontinuar ofrecer Notificar a FH por selección explícita. Solo preparar para copiar, sin transmisión ni modificación en Farmacia.
- Conservar borrador, TXT, exportación completa tabular sin JSON de tratamiento y relectura estructurada. Plantilla de revisión provisional. Sin cerrar el rediseño R15.
- Comprobaciones de navegador con datos sintéticos, controles de versión y contrato. Para revertir antes de integrar basta conservar la base y retirar la propuesta. Ficha en docs/ops/tramos/REU-09.1.md.

Issue #1210 aprobada. Rama feat/reuma-reu091-tratamiento-20261229. Candidato para revisión en un clon independiente con reserva propia. No se toca el candidato de Sol ni la aplicación de Farmacia. Verificar los contratos con Node, reapertura con SheetJS, interacción con Chromium, versiones, mapa y estado de la base antes del push. No entregar como validado en Office ni en centro.

## Mantenimiento y reversión

[Contrato de revisión](../../manual-tecnico/04-excel-reuma.md) · [Recorrido](../../manual-tecnico/11-flujos-funcionales.md) · [Matriz de mantenimiento](../../manual-tecnico/10-mantenimiento.md).

Se retira el selector Continuar/Cambiar y la toma de decisiones a partir de texto libre. No se duplican formularios para consulta o borrador. No hay cambio en el registro propio de Farmacia, validaciones ni dispensación. El aviso de baja es una marca para preparar texto. Se mantienen aparte el rediseño definitivo de Excel y la recuperación de visitas en modo lectura, Vista rápida y Panel. No migrar libros ni introducir datos reales. Para volver atrás antes de publicar, usar la rama base y su plantilla. Tras una integración futura, revertir el conjunto mediante PR autorizada.

## Verificación

- Node · proyección y recuperación en las cinco hojas, límite de 18 líneas, rechazo de contradicciones, texto y copia manual.
- Chromium · controles de pauta y tratamientos previos, cinco patologías en ambos formularios con exportación y reapertura de libro sintético. Se comprueba el panel como regresión de diagnóstico y analítica.
- Chromium · caso de LES con tres prescripciones, Inicio selectivo, Mantener con adherencia, Ajustar pauta y Switch, Discontinuar con efecto adverso y aviso de baja explícito. Tras F5 se pide una única confirmación. Al reabrir el libro se recuperan dos prescripciones, sin reactivar la tercera ni repetir las decisiones.
- Las pruebas usan datos ficticios, portapapeles del navegador, CIMA simulada o catálogo local y SheetJS. Pendientes el contraste en Office de escritorio, CIMA en directo y la revisión manual de Sil. No se autoriza el uso clínico.
