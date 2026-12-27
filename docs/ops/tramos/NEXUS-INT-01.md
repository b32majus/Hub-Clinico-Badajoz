# NEXUS-INT-01 · Candidato de integración

27 de diciembre de 2026 · [Orden #1196](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1196) · Rama `integracion/nexus-int-01-20261227`. [Protocolo de trabajo en paralelo](../TRABAJO_PARALELO.md).

## Orígenes y límites

| Origen | Referencia | Tratamiento |
| --- | --- | --- |
| R27 de Farmacia | #1185 · 970c87f2 | Antecedente integrado |
| ENF-04.1 | #1192 · 5205c27f | Mantener el acceso desde la portada y Reuma, la navegación y sus siete pantallas |
| R28 de Farmacia | #1194 · 6100c094467a4c553d40e0e536f38e2fc55fd33e | Base publicada verificada al preparar la rama |
| Reuma | #1180 · 27d89649 → #1184 · 0e4e515f → #1189 · f07b8fe5 | Reconstrucción del delta entre bcccb395 y f07b8fe5. Sin cambiar las tres PR |
| Diseño de tratamientos | #1195 · d128f9f1 | Revisar aparte el contrato V2, índice y estado. No desplegar el diseño |
| Derma | #1174, #1177, #1183 y #1187 | Revisar aparte manual, listas y dependencias. IHS4 coincide en contenido en #1177, #1183 y #1187. #1176 permanece en pausa |

La conciliación comprende los tres tramos de Reuma sobre R28 con Enfermería. En 27 de las 33 rutas coincidentes basta con conservar el contenido de cada servicio y regenerar sus URLs. En el resto se conservan las entradas de ambos equipos y se regenera la tabla de dependencias. Se mantiene la plantilla opcional de 647 columnas, junto con V2 de 646. No cambia la decisión terapéutica de R30 ni se inicia REU-08.

## Regla de revisión

Este candidato contiene el trabajo acumulado de las tres PR de Reuma. Si se aprueba su integración, no aplicar de nuevo las tres ramas originales. En ese momento, revisar expresamente si procede cerrar las PR de origen como sustituidas y vincular sus issues. La PR nueva no elimina la indicación de conflicto de #1180 contra la base. No se ha autorizado fusionar, cerrar ni publicar.

La versión de la interfaz sigue siendo 4.0.0. La versión de caché identifica cada archivo servido. Al ensayar cambios aislados en Reuma, Farmacia, Enfermería y navegación común se comprueban los consumidores directos, los transitivos y los que deben quedar intactos. Se comprueba también la regeneración repetida y la detección de ciclos.

## Verificación y reversión

Contrastar el contenido normalizado de los dos orígenes, comprobar las listas, ejecutar la batería de navegador del VPS, el control rápido y los controles completos de GitHub. Revisar accesos a Enfermería, Excel sintético, validación de Farmacia, panel y continuidad de Reuma. Consultar resultados de cada ejecución en GitHub y en el registro operativo del VPS. Las pruebas automáticas no acreditan el uso en piloto ni el comportamiento de Office de escritorio.

La rama publicada y las fuentes de revisión se conservan. Antes de integrar basta con mantener el candidato en borrador. El registro operativo tiene copias previas de las instrucciones, separadas del código de la app. Cualquier reversión posterior debe conservar los cambios concurrentes y volver a generar los mapas.
