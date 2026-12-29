# REU-09.2A · Consulta y continuidad en Reuma

29-12-2026 · [Orden #1212](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1212). Sil validó A1–A4 en la vista privada y autorizó una sola publicación si pasan los controles. Consultar la PR vinculada y [Pages](https://github.com/b32majus/Hub-Clinico-Badajoz/deployments/github-pages) para comprobar el estado de la entrega.

Base verificada en GitHub y Pages `promueve/nexus-v4` en `ad60fa0dad336c82202783f0e11ad2e1e12d43e3` (#1211). Trabajo aislado en `feat/reuma-reu092a1-lectura-20261229`. Se revisaron las instrucciones, el índice, el estado de trabajo y la reserva ampliada de A1. La integración se realiza mediante PR a la rama de demo.

## Criterios de aceptación

- A1 y A2. Desde la vista rápida, revisar la última visita fechada en el formulario original, sin edición ni exportación. Conservar decisiones y bajas del acto. Resolver empates por selección y rechazar enlaces sin un acto verificable. Una fila histórica con fecha única puede servir de antecedente sin habilitar la lectura de un acto sin identificar.
- A3. Recuperar antecedentes y hábitos editables. Respetar negativos explícitos y mostrar referencias fechadas cuando el bloque está vacío. El diagnóstico confirmado en el acto anterior queda como referencia. Las líneas activas llegan sin decisiones. ANA se resume por resultado y fecha, con detalle original conservado. En AR un resultado explícito, fechado e inequívoco del mismo paciente, libro y diagnóstico evita exigir su repetición. Sin nueva medición no se exporta como dato de hoy. Mostrar el origen de HLA-B27 y avisar de discordancias.
- A4. Proteger una visita por pestaña, también antes de registrar el CIP. Permitir la consulta del mismo paciente sin perder la captura. Pedir continuar o descartar al recuperar el borrador con F5. Comprobar cancelación y confirmación de cambios de visita, libro y cierre de turno.

## Verificación y límites

Pruebas dirigidas en Chromium con datos sintéticos de las cinco patologías. Ocho revisiones con F5, nueva captura, empate de fecha, antecedentes, medicación, bloqueo, salida y vuelta atrás. Comprobaciones de borradores (11), CIP (16), lectura y versión. CIMA simulado en medicación. Sin prueba de Excel de escritorio ni ejecución de toda la nocturna. El bloqueo se limita a la pestaña.

Quedan fuera la plantilla, R15, analítica 2B y los demás servicios. Se conservan la rama de trabajo y la copia validada. Las PR de Derma #1183 y #1187 añaden apartados al final del manual 11. Esta entrega añade el recorrido al principio. Para revertir, preparar con autorización una PR inversa del merge sobre una rama aislada, regenerar mapas y versiones y verificar la lectura y la captura antes de volver a publicar.
