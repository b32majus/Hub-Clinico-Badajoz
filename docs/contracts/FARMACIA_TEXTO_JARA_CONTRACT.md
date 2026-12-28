# Contrato del texto de orden clínica «Copiar texto JARA» — Farmacia

## R14 · 27 de diciembre de 2026 · Copia local del VPS

En Farmacia se exige nombre declarado y libro de 168 columnas antes de entrar, también en demo. «Terminar» cierra ambos. Se conservan las reglas de texto parcial de R13. Una pregunta incompleta no aporta un total DLQI. El texto y el Excel consultan la misma incompatibilidad de línea.

## R13 · 27 de diciembre de 2026 · Copia local del VPS

El texto parcial sigue disponible sin nuevos mínimos. Se bloquean las salidas si el CIP está pendiente de confirmar o hay decisiones incompatibles en la misma línea. La copia al portapapeles no acredita guardado. Se mantienen los requisitos previos de Excel y la plantilla única de 168 columnas.

El nombre declarado en Farmacia se aplica a los actos nuevos de la sesión. No autentica ni sustituye al autor de un acto anterior. Las fechas del acto y de solicitud se distinguen de la fecha de generación. Hoy exige una acción deliberada y usa la fecha local. Una respuesta clínica ausente no se convierte en negativa ni en cero.

Para conservar la respuesta expresa de optimización sin crear columnas, se anota en `visit_general_observations` con el identificador de línea. La dosis, pauta, motivos y observaciones de línea conservan sus propios campos. La omisión de la respuesta no genera una anotación.

**Estado:** descriptivo del código actual. No aprueba piloto, no autoriza escritura en el sistema hospitalario y no define una integración con JARA.
**Issue de referencia:** [#695](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/695).
**Alcance:** el texto que se copia al portapapeles desde Validación, Primera Visita y Seguimiento de Farmacia. La copia es manual: el profesional decide después qué pega en la orden clínica.

## 1. Propósito y ubicación del botón

«Copiar texto JARA» genera un informe en texto plano, legible por una persona, que reúne lo ya registrado en la pantalla. No es una salida tabular, no es el Excel de 166 columnas y no envía nada: solo escribe en el portapapeles.

| Pantalla | Botón (HTML) | Función que construye las líneas | Qué se copia |
| --- | --- | --- | --- |
| Validación (`farmacia_validacion.html`) | `#fhValExportTxt`, «Copiar texto para JARA» | `buildValidationLines` (`scripts/farmacia_validacion.js`) | `lines.join("\n")` |
| Primera Visita (`farmacia_primera_visita.html`) | `#fhPvExportTxt`, «Copiar texto JARA» | `buildPVLines` (`scripts/farmacia_primera_visita.js`) | `lines.join("\n")` |
| Seguimiento (`farmacia_seguimiento.html`) | `#fhSegExportTxt`, «Copiar texto JARA» | `buildSegLines` (`scripts/farmacia_seguimiento.js`) | `lines.join("\n")` |

La copia usa `F.copyTextToClipboard` (`scripts/farmacia_common.js`): `navigator.clipboard.writeText` cuando está disponible y, si no, un `textarea` oculto con `document.execCommand('copy')`. El resultado se comunica con un `alert`.

## 2. Cuándo se puede pulsar

- **Validación:** el botón está `disabled` mientras `visibleCipForExport()` esté vacío (`updateValidationExcelExportAvailability`). Si se pulsa sin CIP, `ensureCipForExport` muestra «Introduce un CIP sintético no vacío antes de exportar.» y no copia.
- **Primera Visita:** el botón no tiene guardia propia ni estado `disabled` gestionado por código. Sin paciente ni tratamiento se copia igualmente un informe con valores `—`.
- **Seguimiento:** el botón está `disabled` mientras no haya ninguna línea seleccionada (`updateExportInterlock`). Antes de copiar, `guardEaManualOutputs()` bloquea la copia completa (ver §3.3).

## 3. Reglas comunes

1. **Formato:** una línea de texto por dato, con la forma `Etiqueta: valor`, separadas por `\n`. No hay tabuladores ni CSV.
2. **Secciones:** cada bloque se separa con una línea vacía. Los títulos van en mayúsculas: `TRATAMIENTO SOLICITADO`, `LÍNEAS EVALUADAS EN LA VISITA`, etc. Las subsecciones de PROMs usan `--- Título ---`.
3. **Ausente:** `valueOrDash` (Validación) y `textOrDash` (Seguimiento) convierten `null`, `undefined` o cadena vacía en `—` (guion largo). Primera Visita aplica el mismo criterio en línea (`valor || '—'`).
4. **Fecha:** las fechas de acto (solicitud, primera visita, seguimiento) se escriben tal como las entrega el control `input type="date"`, es decir `AAAA-MM-DD`, sin reformatear. Validación y Primera Visita añaden además su propia «Fecha»/«Fecha exportación»: es la **fecha del sistema** en formato local es-ES (`new Date().toLocaleDateString("es-ES")`), no la fecha del acto.
5. **Identificador:** «Identificador demo: FH-VAL-…» y «Identificador demo: FH-PV-…» se construyen con `Date.now().toString(36).toUpperCase()`. Cambian en cada copia y no identifican un acto almacenado.
6. **Identidad incluida:** el texto incluye el CIP del control visible correspondiente (recortado). No incluye nombre, apellidos, fecha de nacimiento ni teléfono, porque el código no lee esos campos. No existe una regla de ocultación del CIP: al contrario, en Validación el CIP es requisito para copiar.
7. **Pie fijo:** las tres pantallas terminan con `=== FIN DEL INFORME ===`, `Generado por: Hub Clínico Badajoz — Demo Farmacia v0.2` y `ATENCIÓN: Datos sintéticos. No usar para decisiones clínicas reales.`
8. **Programa SES / CIE-10:** si la patología está en la tabla de `scripts/farmacia_codigos_patologia.js`, se añade una línea `Programa SES: … · CIE-10: … (…)` justo después de la patología. Una patología fuera de la tabla no añade línea y no se infiere ningún código.

### 3.1. Valores ausentes que no son `—`

Estos literales son decisiones del código actual y no equivalen a un dato clínico:

| Literal | Dónde | Cuándo |
| --- | --- | --- |
| `Pendiente de completar por Farmacia` | Validación, bloque solicitado: dosis, vía y pauta | Hay paciente importado, el origen no es `manual_farmacia`, el modo no es digestivo y el campo llega vacío (`requestedTreatmentSummary`) |
| `No informado` | Validación, bloque de datos clínicos de dermatología | Campo de texto vacío (`dermaValue`) o decisión no contestada (`dermaDecision`, `legacyDecision`) |
| `—` | Validación, inducción solicitada | `requestedTreatmentSummary` escribe siempre `—` en ese bloque |
| `Sin otros fármacos añadidos todavía.` | Validación, «OTROS FÁRMACOS / BIOLÓGICOS» | La lista `otherDrugs` está vacía |
| `No consta` | Seguimiento, gravedad y evolución de un EA; acción registrada | Gravedad vacía, evolución fuera de las opciones o acción (nunca se redacta una acción) |
| `No evaluada` | Seguimiento, causalidad de un EA | No hay evaluación completa para ese episodio y sospechoso |
| `Sin sospechoso seleccionado` | Seguimiento, medicamentos sospechosos | El EA no tiene `suspect_ids` |
| `Sin tratamientos relacionados registrados.` | Seguimiento | `related_treatments` está vacío |
| `pendiente de completar` | Seguimiento, adherencia Morisky-Green | Faltan respuestas del cuestionario (`moriskyResultFromAnswers`) |

### 3.2. Valores internos que se escriben sin traducir

El contrato describe lo que hace hoy el código, no lo que sería más legible:

- Validación, Naranjo: las líneas `Q1`…`Q10` escriben el `value` del `select` (`si`, `no`, `desconocido`), no su etiqueta.
- Validación, Karch-Lasagna: escribe `no_se_sabe`, `si`, `no`, `no_aplica`.
- Seguimiento. Movimiento terapéutico usa la etiqueta visible o `No consta`.
- Seguimiento. Presencia y efecto adverso se presentan como `Sí`, `No` o `No consta`.
- Seguimiento, «Visita:» escribe `visit_id` sin saneado; en una visita demo sin identidad la línea queda vacía tras `Visita: `.

### 3.3. Bloqueos visibles de Seguimiento

Antes de copiar, `guardEaManualOutputs` calcula `eaManualOutputsBlockReason`. Si hay motivo, el botón no copia nada y muestra el texto en `#fhSegEaExportGuardNotice`. Se bloquea cuando:

- la presencia declarada es `si` y no hay ningún EA incorporado;
- hay EA incorporados y la presencia declarada no es `si`;
- la asociación explícita de un EA con una línea dispensada está pendiente de reconciliación (`buildEaManualProjection`);
- una causalidad Naranjo o Karch está contestada a medias (`eaCausalityOutputs`).

El texto representa la colección 0..N de EA; ya no se bloquea por tener más de uno.

## 4. Validación — `buildValidationLines`

Orden literal de las líneas:

| # | Línea | Origen |
| --- | --- | --- |
| 1 | `=== INFORME DE VALIDACIÓN FARMACOTERAPÉUTICA ===` | fijo |
| 2 | `Identificador demo: FH-VAL-…` | generado |
| 3 | `Fecha: …` | fecha del sistema |
| 4 | *(vacía)* | |
| 5 | `Origen de entrada: …` | texto de la opción de `#fhOrigenEntrada`; `—` si no hay |
| 6 | `Tipo de validación: …` | texto de la opción de `#fhTipoValidacion`; `—` si no hay |
| 7 | `Servicio origen: …` | `visibleServiceForExport()` |
| 8 | `CIP: …` | `selectedCip()` = `visibleCipForExport()`; el valor llega recortado y sin placeholders (`visibleElementValue`) |
| 9 | `Patología: …` | `selectedPatologia()` |
| 10 | `Programa SES: … · CIE-10: …` | `FarmaciaCodigosPatologia.textoCodigos`, solo si hay coincidencia |
| 11 | `Fecha solicitud: …` | `visibleRequestedDateForExport()` |
| 12 | *(vacía)* + bloque dermatológico | `buildDermaClinicalSummary().lines`, solo si `active` |

Bloque dermatológico (solo en modo derma o servicio manual derma): `DATOS CLÍNICOS DE ORIGEN — <patología>`, un campo por línea según la patología (Hidradenitis supurativa, Psoriasis, Dermatitis atópica, Vitíligo, Alopecia areata), línea vacía y `COMORBILIDADES DERMATOLOGÍA` con los campos comunes. Los campos compuestos se unen con `; ` y los vacíos escriben `No informado`.

Después, en este orden:

1. *(vacía)*, `TRATAMIENTO SOLICITADO` y nueve líneas: `Fármaco solicitado`, `Principio activo`, `Dosis solicitada`, `Vía`, `Pauta`, `Inducción`, `Peso`, `Justificación clínica`, `Observaciones del servicio origen`. Dosis, vía y pauta pueden escribir `Pendiente de completar por Farmacia` (§3.1). La pauta se resuelve con `P.getLegacyPautaLabel` cuando el selector usa un código, o con el texto de `…PautaOtro` cuando vale `OTRO`.
2. *(vacía)*, `TRATAMIENTO VALIDADO POR FARMACIA` y ocho líneas: `Fármaco validado`, `Principio activo`, `Dosis prescrita`, `Vía`, `Pauta`, `Inducción`, `Presentación`, `Observaciones de Farmacia Hospitalaria`. La inducción validada es `Sí` con `si`, `No` con `no` y `—` en cualquier otro caso.
3. *(vacía)*, `OTROS FÁRMACOS / BIOLÓGICOS` y una línea por fármaco (`otherDrugsLines`), con los campos unidos por ` | `: `N. | Tipo de relación: … | Fármaco: … | Principio activo: … | Dosis: … | Vía: … | Pauta: … | Fecha inicio: … | Fecha fin: … | Motivo/contexto: … | Sospechoso de EA: …`. Los vacíos escriben `—`.
4. *(vacía)*, `ESTUDIO PREBIOLÓGICO` y diez líneas: `Fecha analítica`, `Analítica <3 meses`, `Hemograma`, `Bioquímica`, `Mantoux/IGRA`, `VHB`, `VHC`, `VIH`, `Vacunación`, `Observaciones prebiológico`. Si existe el `pbStatus…`, se usa su `textContent`; si no, el valor del control y, para los dos checkboxes, `Verificado`/`No verificado`. Un Mantoux/IGRA positivo tratado se escribe `Positivo - tratado`, nunca `Negativo`; una vacunación marcada «No» se escribe `No`.
5. Solo si `#modEfectoAdverso` no está oculto: `EFECTO ADVERSO / RAM` y `¿Existe sospecha de RAM?: <texto de la opción>`.
6. Solo si `#modNaranjo` no está oculto: `ALGORITMO DE NARANJO`, `Q1`…`Q10` y `Puntuación total`/`Categoría` desde sus `textContent`.
7. Solo si `#modKarchLasagna` no está oculto: `KARCH-LASAGNA`, `Temporalidad`, `Evento conocido`, `Alternativa`, `Retirada`, `Mejora`, `Readministración`, `Reaparición` y `Categoría`.
8. Solo si `#modResumenCausalidad` no está oculto: `RESUMEN DE CAUSALIDAD`, `Naranjo`, `Karch-Lasagna` y `Causalidad final farmacéutica` (valor del campo).
9. *(vacía)*, `Estado validación: …` (`Validado`/`Denegado`/`Pendiente`), `Motivo denegación`, `Fecha cita Farmacia`, `Farmacéutico responsable` (nombre declarado o No consta), `Otras observaciones del acto de validación`.
10. *(vacía)* y pie fijo.

Solicitado y validado se escriben siempre como dos bloques separados: el texto no completa uno con el otro ni traslada la dosis, vía o pauta de un bloque al otro.

## 5. Primera Visita — `buildPVLines`

Orden literal:

| # | Línea | Origen |
| --- | --- | --- |
| 1 | `=== INFORME DE PRIMERA VISITA FARMACIA ===` | fijo |
| 2 | `Identificador demo: FH-PV-…` | generado |
| 3 | `Fecha exportación: …` | fecha del sistema |
| 4 | *(vacía)* | |
| 5 | `CIP: …` | `#fhPvCip` |
| 6 | `Servicio: …` | `#fhPvServicio` |
| 7 | `Patología: …` | `#fhPvPatologia` |
| 8 | `Programa SES: … · CIE-10: …` | solo si hay coincidencia |
| 9 | `Tratamiento de la primera visita: …` | `treatment.farmaco_nombre \|\| nombre_comercial` |
| 10 | `Principio activo: …` | `treatment.principio_activo` |
| 11 | `Presentación/dosis: …` | `treatment.dosis_texto \|\| presentacion` |
| 12 | `Vía: …` | `treatment.via` |
| 13 | `Pauta: …` | `treatment.pauta` |
| 14 | `Código nacional`, `N.º registro`, `Origen catálogo`, `ID fármaco seleccionado` | solo si `getSnapshotMetaForExport()` no es `null` (requiere `selected_drug_id`) |
| 15 | `Inducción realizada: …` | `#fhPvInduccionRealizada` |
| 15b | `Estratificación: …` | `#fhPvEstratificacion`; `—` si no se elige |
| 15c | `Profesional: …` | Autor de la visita o `No consta` |
| 16 | `Fecha primera visita: …` | `#fhPvFecha` o `No consta` |
| 17 | `PROM basal: …` | `#fhPvProms` |
| 18 | bloque PROMs detallado | solo con `PROM basal = Sí` y el bloque expandido visible |
| 19 | `Observaciones: …` | `#fhPvNotas` |
| 20 | *(vacía)* y pie fijo | |

Bloque PROMs detallado:

- `--- PROMs DLQI detallado ---`; una línea `DLQI Q<n>: <puntuación> (<texto de la opción>)` por pregunta contestada; `DLQI: sin respuestas registradas` si no hay ninguna.
- Solo con diez respuestas, `DLQI total: <total>/30` y, si existe, `DLQI interpretación: <texto>` sin el prefijo ` — `.
- Línea vacía, `--- PROMs EVA ---`, `EVA Dolor: <valor>/10` y `EVA Prurito: <valor>/10`.
- Servicio Reumatología (#1108), en lugar de lo anterior: `--- PROMs RAPID3 detallado ---`; una línea `MDHAQ <letra>: <puntuación>` por pregunta contestada; `RAPID3 total: <total>/30 (<categoría>)` o `RAPID3: incompleto`; línea vacía, `--- PROMs EVA ---`, `EVA Dolor: <valor>/10` y `EVA Global: <valor>/10` (`sin registrar` si no se tocó). Servicios sin PROMs definidos (Digestivo, Alergología, Oncología, Otro): no hay bloque. Sin servicio: como Dermatología.

Detalles que se ven en el código:

- El tratamiento lo compone `getCurrentPrimaryTreatment`: parte del contexto y completa con los controles visibles (`#fhPvFarmaco`, `#fhPvDosis`, `#fhPvVia`, pauta). El texto imprime el resultado, no vuelve a consultar el catálogo.
- La etiqueta identifica el tratamiento recogido en la visita. La nota de Primera visita no certifica una validación. El resultado corresponde al acto de Validación.
- Las EVA sin interacción se muestran sin registrar. Un cero explícito se conserva. PROM basal afirmativo requiere al menos una respuesta registrable.
- R29 comprueba antes de copiar el CIP, el servicio, la indicación, el medicamento y la fecha del acto farmacéutico. Se usa el literal escrito en las opciones libres. La ausencia de una hoja de destino no impide copiar a JARA.
- El informe ya guardado conserva su autor y solo admite copia sin cambios. Una visita nueva anterior a su validación o solicitud se puede registrar de forma independiente con justificación.
- Con una a nueve respuestas se indica `DLQI incompleto (n/10 preguntas respondidas)` sin total ni interpretación.

## 6. Seguimiento — `buildSegLines`

`buildSegLines` construye primero `buildFollowupVisitExportModel()`, que captura los editores visibles sin recorrer el DOM ni mutarlo. Si no hay visita, devuelve solo el título.

Orden literal:

| # | Línea | Origen |
| --- | --- | --- |
| 1 | `=== INFORME DE SEGUIMIENTO FARMACIA ===` | fijo |
| 2 | `Visita: …` | `common_visit.visit_id`, sin saneado |
| 3 | `Fecha: …` | `#fhSegFecha` o `No consta` |
| 4 | `CIP: …` | `#fhSegCip` |
| 4b | `Profesional: …` | Autor del acto o `No consta` |
| 5 | `Origen: …` | `#fhSegServicio` |
| 6 | `Indicación: …` | `#fhSegPatologia` |
| 6b | `Cambio de nivel de estratificación: …` | Sí, No o No consta. Solo si se declara cambio se incluye `Nuevo nivel: …` o `No consta` |
| 7 | `Programa SES: … · CIE-10: …` | solo si hay coincidencia |
| 8 | *(vacía)*, `LÍNEAS EVALUADAS EN LA VISITA` | |

Por cada línea seleccionada y activa, en el orden de `currentBiologicLines`:

```
--- Línea evaluada <n> ---
ID línea: <line_id>
Dispensado en esta visita: Sí|No|No consta
Fármaco / Marca: <farmaco_nombre || nombre_comercial || nombre_linea>
Principio activo: <principio_activo>
Dosis: <dosis>
Vía: <via>
Pauta: <pauta_label>[ · <pauta_otro_texto>]
Movimiento terapéutico: <etiqueta visible o No consta>
Optimización: <Sí|No|No consta>
Motivo optimización: <motivo o —>
Suspensión: <Sí|No|No consta>
Motivo suspensión: <motivo o —>
Observaciones de esta línea: <observaciones o —>
Adherencia Morisky-Green: <resultado>
```

- `Dosis` sale de `resolveLineTherapeuticOutput`: la nueva dosis si en esta visita se marcó optimización con dosis; si no, la dosis registrada de la línea.
- La pauta usa la nueva pauta si se marcó optimización; si el código es `OTRO`, añade el texto libre tras ` · `.
- Los motivos solo se escriben cuando su acción (optimización o suspensión) está marcada; si no, quedan `—`. Un motivo ausente queda en `—`. Solo se usa `No aplica` cuando se elige expresamente.
- `Adherencia Morisky-Green` escribe siempre el resultado calculado, incluido `pendiente de completar`.

Después:

- *(vacía)*, `--- Tratamientos relacionados ---` y una línea `other:<uid>: <fármaco o principio activo> · <tipo de relación>` por tratamiento relacionado, o el literal de lista vacía. Los «otros fármacos» que ya son línea seleccionada de la visita no se duplican aquí.
- *(vacía)*, `VISITA DE SEGUIMIENTO — EFECTOS ADVERSOS`.
- Si hay EA incorporados (`status === 'incorporated'` y descripción no vacía), `- Presencia declarada en el acto: <si|no|no_consta>`, `- EA incorporados en esta visita: <n>` y, por cada EA, un bloque:

```
--- EA <n> ---
Identidad: episodio <episode_id> · observación <observation_id>
Descripción: <descripción>
Gravedad: <gravedad o No consta>
Evolución: <etiqueta>
Medicamentos sospechosos explícitos: <referencias o Sin sospechoso seleccionado>
Causalidad Naranjo: <sospechoso: puntuación · categoría | …> o No evaluada
Causalidad Karch-Lasagna: <sospechoso: categoría | …> o No evaluada
Valoración final: <sospechoso: valor | …>        (solo si existe)
Acción registrada: No consta
Ámbito en las salidas por fila: COMÚN|LÍNEA <id>[, …]|Sin distribución por línea
```

- Si no hay EA incorporados, escribe el bloque anterior al EA 0..N: `- Efecto adverso desde última visita`, `- Gravedad`, `- Resuelto`, `- Acción`, `- Observaciones` y una línea `Causalidad <id> (<etiqueta>): Naranjo … | Karch … | Final …` o `No evaluada` por sospechoso.
- *(vacía)*, `--- PROMs de la visita ---`, `PROMs seguimiento: <texto visible de la opción>` («Sí» o «No recogido»), `DLQI total` (si es parcial se sustituye por `DLQI incompleto (n/10 preguntas respondidas)`), `EVA Dolor`, `EVA Prurito`. DLQI y EVA solo llevan valor si se seleccionó «Sí» (valor interno «Sí, recoger DLQI + EVA dolor/prurito») y el bloque está visible; si no, `—`. Reumatología (#1108): `RAPID3 total: <total>/30 (<categoría>)` o `RAPID3: incompleto`, `EVA Dolor`, `EVA Global`. Servicios sin PROMs definidos: solo la línea `PROMs seguimiento`.
- *(vacía)* y pie fijo. Seguimiento no escribe el identificador demo ni la fecha del sistema.

Los EA se escriben cada uno una sola vez, con su identidad explícita. La sospecha no se redacta como causalidad: la causalidad solo aparece si existe una evaluación completa, y una evaluación en edición no se exporta como resultado.

## 7. Invariantes clínicas que el código respeta

Solo se afirman las que son visibles en estas funciones:

1. **Solicitado ≠ validado.** Validación escribe dos bloques independientes y nunca rellena uno con el otro.
2. **No se infiere tratamiento.** Ninguna de las tres funciones calcula dosis, vía, pauta, inducción o duración. Se imprime el valor del control correspondiente o `—`/el placeholder declarado.
3. **Ausente ≠ NO.** Un campo vacío se escribe `—`, «No informado», «Pendiente de completar por Farmacia» o «No consta» según el caso; solo un `No` explícito se escribe `No`.
4. **Causalidad no automática.** Solo se imprime una causalidad cuando hay evaluación completa; si no, `No evaluada`. En la ficha individual de un EA incorporado, «Acción registrada» es siempre `No consta`: el texto no inventa una acción.
5. **Las decisiones tipo checkbox de dermatología** solo escriben `Sí` si el control está marcado; cualquier otro estado es `No informado` (`legacyDecision`).
6. **Códigos de patología:** solo se añaden si la patología coincide con la tabla; una patología ausente o no tabulada no lleva código.

## 8. Fuera de este contrato

- La escritura en JARA, PreSalud o cualquier sistema hospitalario, y cualquier sincronización.
- El Excel de 166 columnas («Copiar filas Excel FH»), el CSV, el Export V2 y el Bridge raw, con sus propios contratos.
- La vista de confirmación previa a la copia: hoy no existe; el texto se copia directamente.
- La persistencia del acto, la firma electrónica y los permisos.
- La codificación MedDRA/CTCAE de efectos adversos: no está implementada y este texto no la incluye.
- El formato exacto que espere el sistema destino: lo decide quien pega el texto.

## 9. Cómo se comprueba

Los checks que nombran estas funciones y que se pueden ejecutar en local:

```bash
node tools/farmacia_export_clipboard_check.mjs          # cableado del botón TXT y de los tres constructores
node tools/farmacia_validation_export_truth_check.mjs   # Validación: solo estado y tratamiento visibles
node tools/farmacia_validation_derma_pathologies_check.mjs  # bloque dermatológico de Validación
node tools/farmacia_pr57d_visit_outputs_check.mjs       # salidas por visita
node tools/farmacia_pr57c_ea_causality_check.mjs        # causalidad de Seguimiento
node tools/farmacia_fh_ea_manual_output_check.mjs       # TXT de Seguimiento con EA 0..N (constructores reales)
```

Complementos de navegador: `tools/farmacia_qa680_morisky_browser_check.mjs`, `tools/farmacia_dlqi_unique_ids_browser_check.mjs` y los checks de export V2. Un check que pasa acredita el comportamiento descrito aquí, no la calidad clínica del texto ni el piloto.

## 10. Ausente no es 0 y textos visibles (#1099)

- Primera Visita: un EVA cuyo deslizador no se ha tocado sale `EVA Dolor: sin registrar` / `EVA Prurito: sin registrar`; tocado (aunque sea a 0) sale `N/10`. Sin respuestas de DLQI solo sale `DLQI: sin respuestas registradas`, sin total ni interpretación.
- Seguimiento: los valores internos (`sin_cambios`, `optimizacion`, `suspension`, `no_consta`, `si`, `no` y los de acción de EA) se escriben con el texto que se ve en pantalla; un valor desconocido se deja tal cual. EVA no registrado en la visita sale `sin registrar`.
- Comprobar la nota y el encabezado con registro manual y con tratamiento modificado. Ninguno debe atribuir validación al tratamiento escrito.
