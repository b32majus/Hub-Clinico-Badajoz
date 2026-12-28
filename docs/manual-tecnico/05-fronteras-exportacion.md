# 05 — Fronteras de exportación

Responde a: «¿por qué la exportación pasa por un módulo aparte y qué puede
romper si lo salto?».
Fuentes: `modules/farmacia_export_boundary.js`,
`modules/reuma_export_boundary.js`, `modules/exportManager.js`,
`scripts/farmacia_excel_row_export.js`,
`docs/architecture/adr/ADR-005-clinical-write-contracts.md`,
`docs/architecture/adr/ADR-006-persistence-adapters-and-excel.md`,
`docs/engineering/REUMA_EXPORT_KNOWN_LEGACY.md` y `docs/contracts/`.

## 1. Qué es una frontera

Una frontera es el único punto por el que una pantalla obtiene una fila y la
entrega. El productor sigue siendo el exportador de siempre; la frontera:

1. resuelve el recorrido soportado (journey);
2. llama al productor sin mutar el paciente ni las opciones;
3. valida la forma **antes** de dejar pasar la fila;
4. falla cerrado con un error tipado: no trunca, no rellena, no infiere.

No es un formateador ni un lugar para arreglar datos. Es una puerta.

## 2. Farmacia

### Libro único de la demo local R11

Descarga `templates/PROMueve_FH_Continuidad_DEMO.xlsx` desde Inicio y carga esa misma copia. Valida, pega una sola vez en la primera fila libre de la hoja indicada, guarda y vuelve a cargar el libro antes del siguiente acto. Repite la operación para Primera visita y Seguimiento. Copiar no acredita que el archivo se haya guardado. Si hay dudas, comprueba el libro antes de repetir. No pegues filas en otra hoja ni mezcles archivos de distintas sesiones.

Las cuatro hojas de entrada comparten 168 columnas. En Validación y Primera visita, `scripts/farmacia_continuidad.js` usa las proyecciones de los adaptadores, declara las referencias del acto y del paciente y valida la fila con `scripts/farmacia_bridge_v2_reader.js`. El prefijo de 154 columnas sigue siendo parte interna del esquema. La solicitud explícita viaja en `request_id`. La bandeja concilia solo validaciones registradas con resultado explícito y la misma solicitud. El CIP no reemplaza esta relación. El Seguimiento conserva las filas de acto, líneas y episodios. Las acciones de renovación y recogida dejan libre la extensión de 14 celdas.

La hoja auxiliar oculta `DICCIONARIO_FH` describe las equivalencias de las 64 variables. La extensión de observaciones distingue el código, el valor, la procedencia y la patología. Un destino en el diccionario no implica una captura en todas las pantallas. Los campos sin fuente explícita permanecen ausentes. No hay migración de filas históricas. Las fuentes sintéticas de compatibilidad se generan en directorios temporales para las pruebas.

### Adaptador histórico interno

`modules/farmacia_export_boundary.js` expone `window.FarmaciaExportBoundary`:

- `buildRow(request)` con `request = { journey, patient, opts, servicio,
  prepareContext?, adjustRow? }`.
- `journeys` soportados: `validacion`, `primera_visita`, `seguimiento`.
- Devuelve `{ ok: true, fields, row, meta: { journey, sheetName,
  columnCount } }` o `{ ok: false, error: { code, message } }`.
- Códigos: `INVALID_REQUEST`, `UNSUPPORTED_JOURNEY`, `EXPORTER_UNAVAILABLE`,
  `BUILD_ERROR`, `ROW_LENGTH_INVALID`.
- `deliverManualCopy(result)` solo copia un resultado `ok`; cualquier otro
  devuelve `NOT_DELIVERABLE` y no toca el portapapeles.
- `columns()` devuelve las columnas WO8 que declare el exportador.

El productor es `scripts/farmacia_excel_row_export.js`
(`window.FarmaciaExcelRowExport`), con su array `WO8_COLUMNS`. La frontera
comprueba que la fila tiene exactamente ese número de campos. Si el exportador
cambia de forma, la frontera falla; no adapta la fila por su cuenta.

## 3. Reuma

`modules/reuma_export_boundary.js` expone
`HubTools.reumaExportBoundary.generateLegacyRow497(request)`:

- `request = { datos, pathology, tipoVisita }`.
- Patologías: `espa`, `aps`, `ar`, `les`, `sjogren`.
- Tipos de visita: `primera`, `seguimiento`.
- Devuelve `{ ok: true, row, fields, meta }` o un error tipado:
  `INVALID_REQUEST`, `UNSUPPORTED_JOURNEY`, `GENERATOR_UNAVAILABLE`,
  `COLUMN_CONTRACT_UNAVAILABLE`, `GENERATOR_ERROR`, `ROW_NOT_STRING`,
  `ROW_LENGTH_INVALID`.
- El número esperado sale de `FINAL_V2_EXPORT_COLUMN_COUNT` en
  `modules/exportManager.js`. Hoy son **646** columnas (619 hasta #1146); el nombre
  `generateLegacyRow497` es histórico y no debe leerse como «497 columnas».

El productor son los generadores `generarFilaCSV_*` de
`modules/exportManager.js`. La frontera no corrige los defectos conocidos del
escritor legacy: el aviso de longitud que solo escribe en consola, los colapsos
de `false` frente a ausente o las lecturas del tipo `datos.X || ''`. Eso está
caracterizado en `docs/engineering/REUMA_EXPORT_KNOWN_LEGACY.md`. La frontera
solo impide que una forma incompatible cruce la ruta nueva.

## 4. Por qué existen (ADR-005 y ADR-006)

ADR-005 separa intención, acto y entrega. La UI invoca casos de uso concretos;
no hay un `commit(event)` genérico. Una corrección crea una revisión explícita;
no sobrescribe en silencio. El vocabulario incluye
`prepared_for_transfer`, `persisted`, `already_recorded`, `conflict`,
`rejected` y `outcome_unknown`.

ADR-006 mantiene Excel como adapter soportado, no como dominio. Copiar o
descargar es `prepared_for_transfer`; hablar de `persisted` exige evidencia y
condiciones declaradas. Las capacidades (concurrencia, atomicidad, identidad,
auditoría, persistencia duradera) no se presuponen. `persisted in Bridge` no
significa «registrado oficialmente en SES».

De ahí las reglas prácticas: la fila se construye una vez, se valida antes de
entregarla y no se afirma persistencia por copiar al portapapeles.

## 5. Contratos y checks

Contratos relevantes:

- `docs/contracts/FARMACIA_EXPORT_V2_CORE_CONTRACT.md` y los contratos de
  adaptadores de Validación, Primera visita y Seguimiento.
- `docs/contracts/FARMACIA_DELIVERY_RESULT_V1_CONTRACT.md`.
- `docs/contracts/FH_BRIDGE_RAW_EA_0N_C1_FORMAT_CANDIDATE_20261025.md` y su
  adenda.
- `docs/contracts/FH_EA_0N_SPEC_V0_5_PRODUCT_BASE_20261018.md`.
- Para Reuma, `docs/engineering/REUMA_EXPORT_KNOWN_LEGACY.md` y
  `docs/contracts/` no contiene un contrato equivalente de la frontera: la
  cabecera del módulo y su check son la referencia.

Checks:

```bash
node tools/farmacia_export_boundary_check.mjs
node tools/reuma_export_boundary_check.mjs
npx --yes --package=playwright node tools/reuma_export_boundary_browser_check.mjs
```

## 6. Cómo cambiarla sin romperla

- Mantén la forma de entrada y de salida; si cambia, actualiza el contrato y el
  check en la misma PR.
- No añadas relleno, truncado ni valores por defecto para «que pase».
- No crees una segunda ruta de entrega para una pantalla nueva: si necesita
  otra fila, se amplía la frontera con un journey explícito.
- Si tocas el productor, vuelve a pasar la frontera: ella valida el shape, pero
  no adivina la semántica clínica.
- Recuerda que la frontera no arregla el legacy de Reuma; si el dato sale mal
  del formulario, el problema está antes.

Siguiente: `06-borrador-y-datos-navegador.md`.

<a id="r27"></a>

## R27 · Proteger la copia de las tres pantallas

En el circuito de 168 columnas se registra una sola transferencia pendiente por pestaña. [Continuidad](../../scripts/farmacia_continuidad.js) comparte el control con [Seguimiento](../../scripts/farmacia_seguimiento.js). Antes de copiar se reserva la identidad y el contenido. Si el portapapeles falla, no se puede anunciar una copia correcta. En un seguimiento con eventos adversos, la copia completa permanece solo en memoria de la pantalla. Al salir queda una señal de transferencia, sin el contenido del episodio. Comprobar el Excel antes de descartar esa señal. Tras una copia correcta, **pegar una sola vez, guardar el Excel y volver a cargarlo**. El navegador no observa el archivo en disco.

- Reintentar sin cambios debe devolver el mismo texto tabulado completo, incluidos identificadores y fecha de registro. Si se ha modificado la ficha, se puede recuperar la copia original o descartar expresamente la transferencia sin pegar. Descartar reinicia la identidad. No corrige filas ya guardadas. Si hay dudas, volver a Inicio y revisar el archivo.
- Para cambiar de paciente o pantalla con una copia sin confirmar, cancelar o descartarla expresamente. Un identificador por sí solo no confirma la recepción. La verificación usa `compararActoConLibro` y el contenido de todas las filas. El control de sustitución del libro se hace por separado antes de cambiar la copia activa.
- [Importación](../../scripts/farmacia_common.js) asocia a cada modelo la instantánea del [lector](../../scripts/farmacia_bridge_v2_reader.js). Invertir dos filas sin cambios en sus celdas no debe producir aviso. Una variación en una sola observación sí debe hacerlo. El orden de las columnas y los valores son relevantes, incluidos los episodios, cuestionarios y referencias. El aviso no determina qué versión es correcta.
- Dos seguimientos del mismo paciente, día, hoja y conjunto de líneas conservan sus identificadores. `POSSIBLE_DUPLICATE_FOLLOWUP` pide revisarlos. Nunca se combinan de oficio.

Reproducir con [libro compartido](../../tools/farmacia_libro_compartido_browser_check.mjs), [destino y reintento](../../tools/farmacia_seguimiento_destino_browser_check.mjs) y [recorrido completo](../../tools/farmacia_continuidad_browser_check.mjs). Mantener los adaptadores históricos y el formato de la plantilla.

<a id="r28"></a>

## R28 · Una decisión para las dos copias

En [Validación](../../scripts/farmacia_validacion.js), `requestedTreatmentV2` recoge la solicitud tras la revisión y `validatedTreatmentV2` el bloque de FH. `validationDecision` selecciona los motivos y observaciones aplicables. La misma revisión previa protege JARA y la fila. Sin decisión, tipo, motivo exigible o con una relación incoherente no se copia. Revisar también el control de fecha y la propuesta editable de presentación. La comparación de dosis, vía, pauta, inducción e identidad de catálogo procede del [adaptador](../../scripts/farmacia_export_v2_validation_adapter.js).

[Revisión del texto](../../scripts/fh_intake_review_ui.js) avisa a Validación al aplicar un concepto aceptado en la solicitud seleccionada. Vista previa y confirmación de paciente por sí solas no aplican datos. En el libro consultar [el contrato](../contracts/FARMACIA_EXPORT_V2_VALIDATION_ADAPTER_CONTRACT.md#r28). La confirmación del portapapeles solo indica que se ha copiado la fila.

## R29 · Salidas de Primera visita

En [Primera visita](../../scripts/farmacia_primera_visita.js) `beforeFirstVisitCopy` comparte los mínimos de JARA y de la copia tabulada. Requiere CIP, servicio, indicación, medicamento y fecha del acto. La hoja solo condiciona la copia tabulada. Las propuestas de presentación siguen la revisión de R27. Una decisión denegada o pendiente del contexto se consulta también al salir del CIP con Tab. Un acto retrospectivo que precede a su origen exige motivo en las notas y queda sin `validacion_origen_fh`. El libro de 168 columnas conserva su estructura.

`visibleVisitChoice` y `restoreVisitChoice` en [el módulo común](../../scripts/farmacia_common.js) conservan los textos libres en ambas visitas. `resolveDeclaredPauta` en [tratamiento](../../scripts/farmacia_tratamiento_common.js) respeta el código explícito antes de normalizar etiquetas antiguas. La visita guardada se puede consultar y copiar sin ediciones con su profesional original. Para verificarlo ejecutar [la regresión de R29](../../tools/farmacia_primera_visita_r29_browser_check.mjs) y los recorridos de continuidad, PROM y JARA.
