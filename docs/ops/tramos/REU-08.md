# REU-08 · Analítica manual y evolución por muestra

28 de diciembre de 2026 · [Orden #1200](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1200) · [PR de la rama de revisión](https://github.com/b32majus/Hub-Clinico-Badajoz/pulls?q=head%3Afeat%2Freuma-reu08-analitica-20261228) · [Protocolo](../TRABAJO_PARALELO.md).

## Objetivo y base

WO-REU08-281226. Recoger una analítica en las diez rutas de Reuma, leerla desde un libro guardado y volver a consultarla sin multiplicar determinaciones. Base `promueve/nexus-v4` en `911bf8e8a91a069f3c2ca446ede700409ce14053`, con #1197 publicada. Worktree aislado. Reserva del contrato Excel y de las rutas en el VPS. Autorización para issue aprobada, rama y PR en borrador. Integración sobre Farmacia R29 (`c5d960da`). Consultar la [PR #1201](https://github.com/b32majus/Hub-Clinico-Badajoz/pull/1201) y [Pages](https://github.com/b32majus/Hub-Clinico-Badajoz/deployments/github-pages) para verificar el estado de publicación.

## Revisión funcional

1. Abrir la [plantilla sintética de revisión](../../../data/ReumaNEXus_REU08_REVISION.xlsx) en la rama candidata. Elegir perfil, primera visita o seguimiento, y diagnóstico principal. Dentro de Pruebas complementarias, Riñón y orina se despliega en LES y Sjögren. En AR, APs y EspA arranca plegado.
2. Introducir las fechas de sangre y orina por separado. Marcar solo alteraciones informadas. Revisar la nota y, si procede, el texto de solicitud a Farmacia sin enviarlo. Copiar una sola fila en la hoja correspondiente. Guardar y abrir el libro.
3. En el panel y el seguimiento revisar fechas, unidades, límites y diferencias. Vincular una muestra previa sin rellenar de nuevo sus cifras. No mezclar una referencia con una nueva muestra del mismo tipo. Si hay discrepancias, resolverlas en origen.
4. En AR, un estado explícito sin valor exacto deja sin cifra los índices que dependen de esa medida. En pantalla, el SDAI indica «Incompleto». Tampoco se calcula con una PCR sin unidad. Se conservan las validaciones de las demás variables y de los libros anteriores.

## Pruebas y riesgos

- [Contrato](../../CONTRATO_DATOS_REUMA_V2.md) y [plan](../../ReumaNEXus_Plan_LES_Sjogren_R01.md). QA07 y QA11 a QA13. Probar perfiles 646, 647 y 693 con `node tools/reuma_visit_profile_check.mjs`, incluido rechazo de perfiles mezclados y control de huecos y fechas.
- Chromium con los recorridos de `tools/reuma_visit_profile_browser_check.mjs` y `tools/reuma_analitica_browser_check.mjs`. Verificar F5, nota, portapapeles, fila y relectura, panel, entrada al seguimiento y estadísticas. Regresiones de LES/Sjögren, borrador, sesión, lípidos, PCR, solicitud, copia y nota. Verificar versiones, mapas y CI de la rama y de la PR antes de decidir.
- La ampliación es una propuesta para R14. Se conserva el modelo tabular, sin imponer la anchura definitiva. Pendientes Excel de escritorio, revisión humana y decisión de soporte de varias muestras del mismo tipo por acto. Solo datos sintéticos. Sin migración, lector #1048, decisiones clínicas automáticas ni cambios de tratamiento, prebiológico, Farmacia, Enfermería o Derma.
- Revisar #1195 al integrar documentación de tratamientos. Con #1199 regenerar los mapas de dependencias y recuentos a partir del contenido combinado. Mantener las entradas de ambos trabajos.
- Reversión de la revisión manteniendo esta rama sin integrar. Volver a la rama publicada con una copia original V2 o REU-07. Conservar por separado el libro ampliado, sin recortar columnas.
