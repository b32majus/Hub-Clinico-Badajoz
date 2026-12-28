# REU-08.1 · Formulario y salida independientes del libro de entrada

[Orden #1204](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1204) · WO-REU081-281226 · 28 de diciembre de 2026 · [Antecedente REU-08](REU-08.md)

## Objetivo y base

La plantilla de entrada condicionaba la captura y la fila copiada incluso en primera visita. En AR, APs, EspA, LES y Sjögren, tanto al iniciar como al revisar, el diagnóstico controla el contexto de la visita. El formato del histórico solo interviene en la lectura. Se conserva el aislamiento del borrador por libro y paciente.

Base publicada promueve/nexus-v4 en 374bccd237694c355de34eb54e07bd74b1e3620d, #1201 fusionada. Comprobar HEAD, Pages, estado limpio, issue aprobada y reserva de rutas, Excel y caché. Rama feat/reuma-reu081-formulario-20261228. Autorizados commit, push y PR en borrador. Sin fusión ni publicación.

## Alcance y límites

- Mostrar la captura analítica y permitir situación diagnóstica tras elegir diagnóstico principal. Mantener la validación de muestras, límites, unidades y campos clínicos.
- Proyectar siempre la visita al formato completo vigente. La fila base de 646 celdas, la situación y las 46 columnas de analítica forman una única fila. No se usa la versión del libro de entrada para calcular su longitud.
- La [plantilla de salida actual](../../../data/ReumaNEXus_REU08_REVISION.xlsx) permite comprobar la fila de 693 celdas. La copia no modifica el libro cargado. No pegar en una hoja con otras cabeceras.
- Sin migraciones, cambios en acceso profesional, importación de formatos desconocidos, tratamientos, Farmacia, Enfermería o R14. La reconciliación del almacenamiento queda para después del desarrollo clínico.

## Aceptación y reversión

Con un libro sintético V2 abrir las diez rutas, seleccionar diagnóstico, consignar situación y analítica, comprobar nota, fila, CIE y fechas, y reabrir el resultado en el panel. Ejecutar reuma_visit_profile_check.mjs y reuma_visit_profile_browser_check.mjs --solo-analitica. Comprobar que resultados vacíos permanecen vacíos y verificar versiones de recursos. La proyección base y la entrega al portapapeles se contrastan por separado.

Antes de integrar basta con conservar la base publicada para volver al estado previo. Si se integra en el futuro, revertir el cambio completo mediante PR autorizada. Registrar evidencias y límites en la PR y en el resultado de la WO. La verificación técnica no acredita uso clínico.
