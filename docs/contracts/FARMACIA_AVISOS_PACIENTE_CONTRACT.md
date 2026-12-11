# Contrato — Avisos al paciente: renovaciones y recogidas (tramo 1, datos)

Estado: aprobado por Sil (11-12-2026), a partir de la maqueta de #1044 y #1041.
Alcance de este tramo: núcleo V2, esquemas, módulo puro y este contrato. **No hay pantalla todavía.**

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

Columnas comunes: `patient_id`, `identifier_system`/`identifier_value` (CIP), `service_code`/`service_label`,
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

## Fuera de alcance (STOP si hace falta tocarlos)

Lector V2, selectores, núcleo v21 typed y su esquema, `modules/farmacia_act_contract.js` y pantallas.
Tampoco se infieren dosis, vía, pauta, causalidad, validación ni switch; solo datos sintéticos.
