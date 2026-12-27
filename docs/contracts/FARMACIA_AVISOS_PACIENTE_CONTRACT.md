# Contrato — Avisos al paciente: renovaciones y recogidas (tramo 1, datos)

Estado: aprobado por Sil (11-12-2026), a partir de la maqueta de #1044 y #1041.
Tramo 1: núcleo V2, esquemas, módulo puro y este contrato. Tramo 2 (12-12): pantalla y portada (sección «Pantalla»).

## Retorno de Enfermería en v12 · candidato local R18–R22 · 27 de diciembre de 2026

El flujo aprobado por Sil se apoya en las acciones de esta bandeja. El [contrato N0](FARMACIA_RENEWAL_HANDOFF_CONTRACT.md) conserva su alcance histórico. Este cambio local no activa una máquina de estados externa, el envío de avisos ni la escritura automática en Excel.

### Archivos y responsabilidades

- `PROMueve_Enfermeria_v12.xlsx` deriva de v11.1. Las tres hojas clínicas conservan A a V y cabecera en fila 5. Las tres hojas de intercambio se llaman REN_DERMATOLOGÍA, REN_REUMATOLOGÍA y REN_DIGESTIVO. Deben estar las tres o ninguna para el lector anterior. `PANEL_ENFERMERIA` separa casos abiertos, respuestas e incidencias de datos. No conoce el cierre en FH.
- `PROMueve_Scripts_v12.zip` incluye la instalación. Asociar los dos Office Scripts al libro en la cuenta de Excel. Con una fila seleccionada, el botón escribe estado y día de Madrid en E y F. Una segunda pulsación conserva la fecha. Con el desplegable se debe anotar también F. No hay evento automático al editar una celda. La protección frente a doble pulsación no constituye un bloqueo de edición simultánea.
- El libro FH conserva 168 columnas. El único intercambio es copiar, pegar, guardar y volver a cargar la versión actual. La aplicación no detecta que otro profesional ha modificado una copia del libro.

| Desde la fila 6 hasta la 1000 | Autor y control |
|---|---|
| A CIP, B Fármaco, C Caduca el, D ID renovación, E Estado | FH elige un servicio y pega valores. El lote inicial deja Pendiente. El ID distingue paciente, línea y fecha de inicio. No equivale a anonimización. Exigir coincidencia de servicio, CIP, fármaco, caducidad e ID. |
| E Estado | Enfermería marca Solicitada o Incidencia mientras gestiona la petición. El médico contesta fuera del libro. Enfermería registra Renovada o No se renueva. |
| F Confirmación, G Fecha efectiva, H Observación | F es obligatoria al responder. G solo para una renovación conocida. No registrar en G una fecha posterior a F. H conserva la nota de trabajo. |
| I Días, J Control | Fórmulas informativas. El lector comprueba los datos fuente y rechaza errores de estructura, fechas y duplicados antes de activar la carga. Si falla, mantiene la anterior. |

### Cierre de Farmacia

1. Revisar la tarjeta de respuestas en Pendientes tras importar ambos libros. No usar la coincidencia del nombre del fármaco como clave. Una discrepancia pasa a revisión sin botón de cierre. No reutilizar el listado de cuatro columnas para estas pestañas.
2. En Renovada, confirmar la fecha efectiva que conste o que FH haya comprobado. Si se desconoce, usar la confirmación de Enfermería. La vista previa y la bandeja comparten `caducidad`. Se copia una fila `renewal_done`, sin crear una segunda validación. `occurred_at` contiene la base del nuevo ciclo. `source_event_id` comienza por `WL-EFECTIVA-AAAAMMDD-` o `WL-ENF-AAAAMMDD-`. `recorded_at` indica el momento de la acción de FH. Guardar la fila en la hoja del servicio y reimportar. Hasta entonces se puede volver a encontrar el aviso.
3. En No se renueva, abrir Seguimiento desde la tarjeta. El contexto lleva el CIP por sesión. La línea se revisa allí. Una respuesta negativa no declara una suspensión. Si hay indicación médica, FH confirma expresamente Sí, registra la fecha en Fecha seguimiento y selecciona el motivo. El libro debe contener una identidad declarada y una línea activa identificable. Sin ellas se revisa el origen. Nunca crear un tratamiento para poder cerrar la tarea. La acción independiente `renewal_declined` del listado histórico no sustituye al registro clínico.
4. Reabrir el libro actualizado. Contrastar el historial por paciente y línea. La confirmación de Enfermería es un dato de coordinación, la suspensión pertenece a Seguimiento y el plazo se calcula solo a partir de una renovación o validación registrada. Probar también el otro servicio y casos con varias líneas.

Los archivos de trabajo se conservan fuera del repositorio. Validación con datos sintéticos. Pendientes la asociación y ejecución en Excel del centro, la prueba compartida y la aceptación por los profesionales.

### Cambio de libro de Farmacia · R25 local, 27 de diciembre de 2026

Si el libro propuesto omite algún acto del activo, FH debe confirmar expresamente la sustitución. Cancelar conserva el libro previo. Un archivo mal formado sigue sujeto al rechazo del lector. La confirmación cambia la fuente visible y no modifica los archivos de Excel. Ante gestiones que reaparecen, contrastar el archivo de trabajo con quien guardó el cierre antes de volver a actuar. El [recorrido de mantenimiento](../manual-tecnico/11-flujos-funcionales.md) detalla la comparación por acto y sus límites dentro de la pestaña.

## Tipo de fila nuevo: `pharmacy_worklist_action`

Cada acción del farmacéutico es **una fila nueva** del libro Bridge V2, sin columnas nuevas:
las **154** columnas canónicas de V2 (en libros de 168 columnas, V2 ocupa las 154 primeras y las
14 restantes quedan vacías). Una fila por acción: `row_index` = `row_count` = 1.

`row_role` (cerrado, solo estos cuatro):

| Rol | Acción en pantalla |
| --- | --- |
| `renewal_done` | Renovado |
| `renewal_declined` | No se renueva |
| `pickup_missed` | Paciente que no recoge |
| `pickup_cleared` | Quitar (anula una recogida perdida) |

Columnas comunes: `patient_id`, `identifier_system`/`identifier_value` (CIP), `service_code`/`service_label`, `patient_name` (si se conoce; si no, null),
`occurred_at` (fecha de la acción; por defecto hoy), `recorded_at`, `professional_ref`/`professional_display`,
`bridge_status` = `PENDIENTE`, `event_status` = `recorded`, `row_id` = `<source_event_id>::<row_role>::1`.
El resto de columnas a null.

- Renovación (`renewal_done`, `renewal_declined`): copia `validated_line_id`, `validated_treatment_id`,
  `validated_drug_name` y `validated_active_ingredient` de la validación que se renueva o se rechaza.
- Recogida (`pickup_missed`, `pickup_cleared`): `pharmacy_appointment_date` = fecha de la cita perdida.
  `pickup_cleared` lleva la misma fecha que la `pickup_missed` que anula.

`pharmacy_worklist_action` no es un acto del formulario ni una fila typed: vive solo en el núcleo V2
(`scripts/farmacia_export_v2_core.js`) y en los esquemas `farmacia_export_row_v2.schema.json` y
`farmacia_export_event_v2.schema.json`. El núcleo v21 typed, su esquema y `modules/farmacia_act_contract.js`
**no cambian**.

## Reglas de renovación

- Clave del fármaco: `validated_line_id`; si falta, el nombre normalizado de `validated_drug_name`
  (minúsculas, sin tildes, espacios colapsados, recortado).
- Inicio = la fecha más reciente entre la última fila `pharmacy_validation` con `validation_result` = `validated`
  (cualquier `validation_type`, incluida `renovacion`) y la fila `renewal_done` de esa clave. Manda siempre la **fecha** (`occurred_at`), no el orden del libro:
  de cada tipo, la de fecha más reciente (a igual fecha, la última del libro) y, entre las dos, la más reciente.
  Solo cuenta lo validado: solicitado no es validado; pendiente, denegada o sin registrar no abren plazo.
- Caduca = inicio + **365** días. Días que faltan = caduca − hoy (días de calendario UTC; solo el día).
- Aparece desde 60 días antes. Tramos: 60–31 `plazo-1`; 30–16 `plazo-2`; 15–0 `error`; < 0 `caducada`.
- No aparece si hay un `renewal_declined` de la clave con fecha igual o posterior al inicio.
- No aparece si la fila `followup_line` de fecha más reciente de esa línea tiene `suspension_status` = `yes`.
  Ausente no es NO.
- Datos del paciente y del fármaco: de la fila que fija el inicio; si es `renewal_done` y le falta un dato
  del fármaco, el de la última validación de esa clave.
- Cada aviso trae `patient_name` de la misma fila que los datos del paciente (null si falta: no se inventa).
- Orden: días que faltan ascendente y, a igualdad, `patient_id`.

## Reglas de recogida

- Una por (paciente, `pharmacy_appointment_date`) de las filas `pickup_missed`; repetir la acción no duplica el aviso.
  Una fila `pickup_missed`/`pickup_cleared` sin `pharmacy_appointment_date` se ignora (no se toma otra fecha como cita).
- Se quita con un `pickup_cleared` del mismo paciente y la misma cita, o con cualquier fila
  `pharmacy_validation`/`pharmacy_first_visit`/`pharmacy_followup` del paciente con fecha posterior a la cita.
- Días = hoy − cita. Estado: `avisar` si supera 60 días; si no, `vigilancia`.
- Orden: días descendente y, a igualdad, `patient_id`.

## Módulo puro

`scripts/farmacia_avisos_paciente.js` (`window.FarmaciaAvisosPaciente`) expone exactamente
`renovaciones(filas, { hoy })`, `recogidas(filas, { hoy })`, `filasDelModelo(modelo)` y
`filaAccion(entrada)` → `{ row, tsv }`. Sin DOM, sin almacenamiento y sin reloj del sistema:
la fecha de hoy llega siempre en `opciones.hoy` como `AAAA-MM-DD`.

## Pantalla (tramo 2)

- Portada de Farmacia: tarjetas «Renovaciones de receta» (total y Caducadas / 15 días o menos / De 16 a 30 / De 31 a 60)
  y «Recogidas pendientes» (total, avisar y en vigilancia), calculadas por `scripts/farmacia_inicio_avisos.js` desde el libro
  compartido. Sin libro: «Carga el libro para ver los avisos». Enlazan a `farmacia_renovaciones.html#renovaciones` / `#recogidas`.
- Página `farmacia_renovaciones.html` (`scripts/farmacia_renovaciones.js`), menú Gestión: pestañas Renovaciones y Recogidas,
  un selector de servicio en cada una (empieza por el primero; «Todos» permite ver, no marcar en lote).
- «Hoy» es la fecha local del navegador. La hoja donde pegar es la `source_sheet` del paciente en el libro.
- Cada acción genera su fila con `filaAccion` y la añade a la memoria de la página: lo marcado sale de la lista y una recogida
  nueva entra. **Nada se guarda en el navegador**: hasta que las filas se pegan en el libro, al recargar vuelven a salir.
- Informe para Enfermería del servicio elegido: «Copiar para Excel» (tabulado) y «Copiar texto» (correo), con CIP, fármaco,
  fecha y días; sin nombre del paciente.
- Tramo 3: aviso «Pendiente de renovación» (pieza `nx-chip-renovacion`, `scripts/farmacia_aviso_renovacion.js`) en la vista rápida
  del paciente (`#fhQvRenovaciones`) y en Seguimiento (`#fhSegRenovaciones`, tarjeta «Tratamiento actual»): un aviso por fármaco
  del CIP en plazo o caducado, calculado del libro compartido (aunque Seguimiento no encuentre al paciente en su demo).
  «Renovado» / «No se renueva» generan la misma fila que la página (fecha: hoy), la copian y dicen la hoja; el aviso sale de la vista
  hasta recargar. La página reutiliza las funciones del módulo (`generarFila`, `copiarTexto`, `textoFarmaco`…).
- Cambiar de paciente limpia lo del paciente anterior en la sesión, pero no la copia del libro compartido (`HubClinico_LibroFarmacia`):
  hasta el 12-12 se borraba entera porque contiene todos los CIP.

## Fuera de alcance (STOP si hace falta tocarlos)

Lector V2, selectores, núcleo v21 typed y su esquema y `modules/farmacia_act_contract.js`.
Tampoco se infieren dosis, vía, pauta, causalidad, validación ni switch; solo datos sintéticos.
