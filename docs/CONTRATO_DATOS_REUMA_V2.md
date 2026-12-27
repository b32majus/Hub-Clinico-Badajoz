# Contrato de Datos Reuma v2

> Revisión 2026-05-04, AUDIT-FIX-2. Contrato vigente Reuma v2: 5 hojas clínicas con 646 columnas cada una (497 + 36 de pauta, #919, + 1 recuento MDA, #942, + 2 de lípidos, #1064, + 24 de vía e inducción, #1069, + 1 de código de consulta, #1063, + 27 de vía y pauta de los tratamientos previos, #1146; el detalle de cada ampliación está en los puntos 37-45). El bloque prebiológico/vacunación va embebido por visita. La Solicitud FH es una salida derivada de texto y no se persiste como hoja ni columna.

---

## 1. Hojas del Excel maestro v2

| Hoja | Contenido | Estado |
|---|---|---|
| `ESPA` | Espondiloartritis axial (existente) | Conservada |
| `APS` | Artritis psoriásica (existente) | Conservada |
| `AR` | Artritis reumatoide (existente) | Conservada |
| `LES` | Lupus eritematoso sistémico | **Nueva v2** |
| `SJOGREN` | Síndrome de Sjögren | **Nueva v2** |
| `Profesionales` | Catálogo de profesionales | Existente |
| `Farmacos` | Catálogo de fármacos | Existente |

No existen hojas clínicas obligatorias separadas para `Prebiologico`, `Solicitud_FH_Log`, `Informe_FH` ni `Solicitud_FH_Texto`.

---

## 2. Columnas comunes a todas las hojas clínicas

Todas las hojas de patología (ESPA, APS, AR, LES, SJOGREN) tienen **646 columnas** (las primeras 534 son las de #942; las 112 siguientes se detallan en los puntos 42 a 45). Las primeras 321 columnas preservan el contrato histórico; las columnas v2 añaden bloque prebiológico/vacunación, LES, Sjögren y APs/DAPSA sin crear hojas clínicas adicionales.

El identificador visible canónico es `CIP`, pero el contrato Excel histórico conserva `ID_Paciente` como cabecera física compatible. El loader normaliza ambos.

Cabeceras base históricas de referencia:

1. `ID_Paciente`
2. `Nombre_Paciente`
3. `Sexo`
4. `Fecha_Visita`
5. `Tipo_Visita` (`primera`, `seguimiento`)
6. `Profesional`
7. `Diagnostico_Primario`
8. `Diagnostico_Secundario`
9. `Peso`
10. `Talla`
11. `IMC`
12. `TA`
13. `Comorbilidad_HTA`
14. `Comorbilidad_DM`
15. `Comorbilidad_DLP`
16. `Comorbilidad_ECV`
17. `Comorbilidad_Obesidad`
18. `Comorbilidad_Osteoporosis`
19. `Toxico_Tabaco`
20. `Toxico_Tabaco_Desc`
21. `Toxico_Alcohol`
22. `Toxico_Alcohol_Desc`
23. `Tratamiento_Actual`
24. `Fecha_Inicio_Tratamiento`
25. `Decision_Terapeutica`
26. `Cambio_Motivo`
27. `Cambio_Efectos_Adversos`
28. `Cambio_Descripcion_Efectos`
29. `Cambio_Biologico_Farmaco`
30. `Cambio_Biologico_Dosis`
31. `Fecha_Proxima_Revision`
32. `Comentarios_Adicionales`
33. Campos clínicos históricos restantes hasta columna 321.
34. Bloque v2 común embebido por visita desde columna 322, incluyendo `Estado_Prebiologico_Final` y `Fecha_Validacion_Prebiologico`.
35. Bloque APs/DAPSA en columnas 492-497: `DAPSA_Result`, `DAPSA_NAD68`, `DAPSA_NAT66`, `DAPSA_EVA_Dolor_Paciente`, `DAPSA_EVA_Global_Paciente`, `DAPSA_PCR`. En hojas no APs exporta `NA`.
36. Pauta de las líneas de tratamiento en columnas 498-533 (#919): por grupo (`Trat_Sistemico`, `Trat_FAME`, `Trat_Biologico`, `Cambio_Sistemico`, `Cambio_FAME`, `Cambio_Biologico`) y hueco 1-3, `<grupo>_Pauta_<n>` (código del catálogo común `scripts/farmacia_pautas_catalog.js`) y `<grupo>_Pauta_Otro_<n>` (texto libre solo si la pauta es `OTRO`). Sin unidad ni vía. Vacío = no consta.
37. Recuento de criterios MDA en la columna 534 (#942): `MDA_Criterios_Cumplidos`, `0-7` en APs con veredicto definitivo, vacío si pendiente, `NA` en hojas no APs. `MDA_Cumple` (193): `SI`/`NO`/vacío (pendiente o no aplica).
38. Columnas 535-579 (#1062 tramo 2c): criterios ASAS/CASPAR sueltos, ayudas HAQ, psoriasis tópica y fototerapia, `PCR_Unidad`, `Flexion_Cervical`, `Apofisalgia`, `Hallazgos_Piel_Ojos`, `Otras_Exploraciones`, `Dolor_Periferico_Descripcion`, `DAPSA_Categoria`, estados prebiológicos de analítica y medicina preventiva, `Comorbilidad_Hidradenitis`, `Comorbilidad_Esteatosis` y «Sin cambios» de Seguimiento. Ausente = vacío. Orden exacto en `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` §3.7. La columna 366 (SLEDAI antiguo) sale vacía. Los ítems SLEDAI (403-426) y `SLEDAI_2K` siguen la regla de §3: `SI` marcado, `NO` solo si el bloque está contestado y `ND` si no; «Sin actividad» da un 0 real y sin contestar queda vacío.
39. Columna 580 (#1034): `Codigo_CIE10`, codigo CIE-10-ES fijo del diagnostico principal (AR M06.9, APs L40.50, EspA M45.9 pendiente de confirmar, LES M32.9, Sjogren M35.00); vacio sin diagnostico, nunca inferido.
40. Columna 581 (#1074): `Fecha_Nacimiento` (`AAAA-MM-DD`, como `Fecha_Visita`); vacia si no se rellena.
41. Columnas 582-592 (#1075): `BASFI_P1`..`BASFI_P10` (0-10) y `BASFI_Result` (media de los 10, 1 decimal; vacio si falta algun item; solo EspA). Un 0 real se exporta como 0. La categoria junto al resultado es solo de pantalla (<4 «Buena funcionalidad», 4-6 «Funcionalidad moderada», >6 «Funcionalidad limitada»); el Excel sigue en 592 columnas.
42. Columnas 593-594 (#1064, Sil 05-12): `Colesterol_Total` y `Trigliceridos`, de la analitica sanguinea de Primera visita y Seguimiento, en `mg/dL` y sin selector de unidad; en las 5 patologias. Vacío si no se rellena (ausente = vacío, nunca 0); no se calcula nada a partir de ellos. Orden exacto en `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` §3.10. El Excel pasa de 592 a 594 columnas.
43. Columnas 595-618 (#1069, Sil 06-12): 18 de via y 6 de induccion. 595-612: `<grupo>_Via_1..3` para `Trat_Sistemico`, `Trat_FAME`, `Trat_Biologico`, `Cambio_Sistemico`, `Cambio_FAME` y `Cambio_Biologico` (en ese orden); `SC`, `IV`, `Oral`, `IM` u `Otra`, la elegida en la linea. 613-618: `Trat_Biologico_Induccion_1..3` y `Cambio_Biologico_Induccion_1..3` (`SI`/`NO`/vacio), solo en los biologicos del plan y del cambio. Vacio = no consta: ni la via ni la induccion se deducen del farmaco ni de la dosis, y una induccion vacia NUNCA es `NO`. Al elegir la presentacion se proponen dosis y via editables (la via solo si la AEMPS da una unica); la pauta y la induccion no se proponen. Orden exacto en `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` §3.11. El Excel pasa de 594 a 618 columnas.
44. Columna 619 (#1063, Sil 07-12): `Codigo_Consulta`, código de la consulta monográfica del centro. Casilla «Consulta monográfica (<código>)» bajo el diagnóstico primario, solo si el centro tiene código en `modules/centroConfig.js` (Candelaria `X-REU-SPA`; Extremadura ninguno) y el diagnóstico es EspA o APs; se marca sola al entrar en EspA/APs y se puede desmarcar. EspA/APs: el código o vacío (nunca `NO`); AR, LES y Sjögren: `NA`. No sale en la nota TXT. Orden exacto en `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` §3.12. El Excel pasa de 618 a 619 columnas.
45. Columnas 620-646 (#1146, Sil 12-12): vía y pauta de los tratamientos previos de Primera visita, que llevan la misma línea que el plan (dosis, vía, pauta del catálogo común con «Otra pauta») pero **sin inducción**. Por grupo (`Previo_Sistemico`, `Previo_FAME`, `Previo_Biologico`, en ese orden) y hueco 1..3: `<grupo>_Via_<n>`, `<grupo>_Pauta_<n>` y `<grupo>_Pauta_Otro_<n>` (este, solo si la pauta es `OTRO`). Mismas reglas que el plan: dosis y vía se proponen al elegir la presentación (la vía solo si la AEMPS da una única), editables; la pauta nunca se propone; vacío = no consta. Las 18 columnas `Previo_*` antiguas (fármaco y dosis) no se mueven. En Seguimiento (sin previos) salen vacías. Orden exacto en `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` §3.13. El Excel pasa de 619 a 646 columnas.

> **Nota de compatibilidad**: Las hojas ESPA/APS/AR existentes usan `ID_Paciente` en lugar de `CIP`. El loader normaliza ambos campos mediante `HubTools.normalizer.getPatientCIP()`.

---

## 3. Reglas de codificación

| Valor | Significado |
|---|---|
| `SI` | Presente / positivo / cumplido |
| `NO` | Ausente / negativo / no cumplido |
| `ND` | No determinado / no interrogado / no analizado |
| `NA` | No aplica por patología o tipo de visita |
| `""` (vacío) | Texto libre sin dato |

**Vacío ≠ 0 en los índices de Reuma (#1083).** HAQ, MDHAQ, ESSDAI (Primera visita) y los cuatro criterios ACR/EULAR arrancan con la opción «—» vacía; ACR/EULAR solo da total con los cuatro criterios elegidos (un 0 elegido sí es dato). SLEDAI-2K: «Sin actividad» da un 0 real; sin contestar, vacío. Ítems SLEDAI (columnas 403-426): `SI` marcado, `NO` no marcado solo si el bloque está contestado (alguna casilla o «Sin actividad»), `ND` si no está contestado. En la nota TXT, los índices de actividad y las EVA salen aunque valgan 0; el vacío no sale (LEI, ASAS, CASPAR, antropometría, PCR/VSG y prednisona no cambian).

---

## 4. Referencias por patología

- Columnas específicas de **LES**: ver `docs/template_les_excel.md`
- Columnas específicas de **Sjögren**: ver `docs/template_sjogren_excel.md`
- Columnas específicas de **APs/DAPSA**: ver `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md`, posiciones 492-497.
- Columnas de **pauta** de las líneas de tratamiento: ver `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md`, posiciones 498-533.
- Columnas de **prebiológico**: bloque común embebido por visita; ver `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md`.
- Estructura de **Solicitud FH**: salida derivada de texto; no columna/hoja persistida.
- Columnas históricas ESPA/APS/AR: ver `docs/CONTRATO_DATOS_UNIFICADO.md`

---

## 5. Regla de longitudinalidad

Cada patología mantiene primera visita y seguimiento en la misma hoja mediante `Tipo_Visita`. No se crean hojas separadas por tipo de visita.

---

## 6. Cambios respecto a v1

- `ID_Paciente` → `CIP` como identificador canónico visible (con alias de lectura para compatibilidad).
- Añadidas columnas transversales `Estado_Prebiologico_Final` y `Fecha_Validacion_Prebiologico` a todas las hojas clínicas.
- Añadidas columnas APs/DAPSA al final del contrato v2. `DAPSA_PCR` se guarda como PCR mg/L; el cálculo DAPSA convierte a mg/dL dividiendo entre 10.
- Nuevas hojas clínicas: `LES`, `SJOGREN`.
- No se crean hojas `Prebiologico` ni `Solicitud_FH_Log` en el contrato vigente.
- ASDAS en AR: columnas conservadas pero codificadas como `NA` (ver Fase 2 del plan).

---

## 7. Columnas propuestas para eventos terapéuticos (futuro v2+)

Estas columnas **no existen actualmente** en las hojas clínicas. Se documentan como propuesta para una futura versión en la que los eventos terapéuticos se persistan explícitamente en lugar de derivarse desde visitas.

| Columna | Tipo | Descripción |
|---|---|---|
| `Evento_Terapeutico_Tipo` | string | Tipo de evento detectado (`treatment_start`, `treatment_change`, `treatment_suspend`, `biologic_start`, `biologic_change`, `adverse_event`, `flare`, `remission`, `prebiologic_apto`, `fh_request`) |
| `Evento_Terapeutico_Descripcion` | string | Descripción textual del evento legible para el clínico |
| `Evento_Terapeutico_Fecha` | date | Fecha del evento (fecha de visita asociada) |
| `Biologico_Actual` | string | Fármaco biológico en curso en el momento del evento |
| `Biologico_Fecha_Inicio` | date | Fecha de inicio del biológico actual |

### 7.1. Estado actual (v2)

En la versión actual del sistema, los eventos terapéuticos **se derivan** desde el historial de visitas mediante `modules/treatmentEventsManager.js` y no se persisten como tabla propia. El módulo genera objetos inmutables de evento a partir de los campos de visita existentes (`Tratamiento_Actual`, `Decision_Terapeutica`, `planBiologicoEntries`, `Cambio_Efectos_Adversos`, scores de actividad, estado prebiológico en sessionStorage).

**Campos fuente utilizados:**
- `Tratamiento_Actual` — tratamiento activo en la visita
- `Fecha_Inicio_Tratamiento` — fecha de inicio del tratamiento actual
- `Decision_Terapeutica` — decisión clínica (`continuar`, `cambiar`, `suspender`, `iniciar`)
- `Cambio_Efectos_Adversos` — boolean que indica efectos adversos reportados
- `Cambio_Descripcion_Efectos` — descripción de los efectos adversos
- `planBiologicoEntries`, `previoBiologicoEntries` — fármacos biológicos planificados/previos
- `biologicoSelect`, `fameSelect`, `sistemicoSelect` — selectores de tratamiento
- Scores de actividad por patología: DAS28, CDAI, SDAI, BASDAI, ASDAS, DAPSA, SLEDAI-2K, ESSDAI, ESSPRI
- `Estado_Prebiologico_Final` y `Fecha_Validacion_Prebiologico` — estado prebiológico persistido por visita

**Formato de evento derivado** (inmutable, en memoria):
```javascript
{
  id: string,              // hash: `${type}_${date}_${index}`
  date: string,            // ISO date de la visita
  type: string,            // tipo de evento (ver columna arriba)
  description: string,     // texto humano
  source: string,          // 'visit', 'prebiologic', 'manual'
  visitIndex: number|null, // índice en allVisits
  metadata: {
    previousValue?: any,
    currentValue?: any,
    severity?: string,     // 'leve', 'moderado', 'grave'
    scoreDelta?: number,
    notes?: string
  }
}
```

Si en el futuro se decide persistir eventos explícitos, se crearán las columnas listadas arriba en una hoja `Eventos_Terapeuticos` o como columnas adicionales en las hojas de visita.

---

### 7.2. Objetivos del historial de tratamientos

[Seguimiento documental #1193](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1193) · 27 de diciembre de 2026. R07 identifica la maqueta de tratamientos y R09 su propuesta de almacenamiento y lectura. Son referencias de diseño. El formato vigente sigue siendo V2. La maqueta R07 y la tarea REU-07 de cabecera son trabajos distintos.

> **Que un dato pueda calcularse, deducirse o reconstruirse nunca será motivo suficiente para eliminar el dato original registrado.**

| Objetivo | Estado o criterio de aceptación |
|---|---|
| Reparar el modelo de tratamientos | Diseño R07 validado. Pendiente de integración en primera visita y seguimiento. |
| Diseñar su almacenamiento y recuperación | Contrato R09 avanzado. **Requiere adaptar la persistencia y la lectura de los datos.** Falta validar la propuesta de la sección 7.3 en el recorrido completo. |
| Evaluar la separación por patologías | Decisión abierta sobre las cabeceras de Excel. Revisar cada patología por separado con variables comunes y propias. |
| Diccionario centralizado | Definir una vez significado, tipo, unidad, origen, posición por versión, aplicabilidad, estados de respuesta y consumidores de cada variable. |
| Exportador común | Aprovechar y evolucionar el [generador existente](../modules/exportManager.js). Una pulsación, una fila y un único pegado en la primera celda libre de la columna A de la hoja de la patología. |
| Lector optimizado | Evaluar lectura en segundo plano e índice por paciente. Medir apertura, recuperación de sesión, consulta, filtros y copia con los mismos datos y controles antes de aceptar el cambio. |
| Pruebas automáticas de conservación | Imprescindibles para formularios, relectura, historial, filtros, indicadores y exportaciones en las diez rutas. Comprobar tanto la igualdad con el origen como el resultado esperado. |
| Preservación del dato original | Principio irrenunciable. Mantener el valor, la procedencia y la precisión disponibles, incluidos resultados originales, cada respuesta y cada articulación con su lateralidad en columnas independientes. |

Tras resolver tratamientos, revisar AR, APs, EspA, LES y Sjögren en primera visita y seguimiento. Configurar visibilidad, reglas e índices por patología sobre el diccionario común. Compartir un campo exige que coincidan concepto, unidad, periodo, escala, origen y significado de la ausencia. Ocultar un campo no autoriza a borrar datos anteriores. Comparar después los costes y riesgos de mantener el mismo orden o especializar las cabeceras. No se aprueban aquí cinco lectores, cinco exportadores ni una migración.

### 7.3. Propuesta de persistencia y lectura por visita

**Diseño pendiente de validación.** En esta línea de trabajo se prioriza ampliar la propia fila de la visita frente a la hoja de eventos mencionada en la sección 7.1. El profesional registra cada hecho una vez. No tendrá que copiar otra fila, exportar un fichero adicional ni editar JSON.

| Bloque de R07 | Primera visita | Seguimiento |
|---|---|---|
| Situación de partida | Medicación con la que llega al servicio. Si falta el inicio, registrar la primera constatación y conservar el inicio desconocido. | Recuperar el último estado documentado y la fecha de confirmación de cada periodo. Una revisión parcial debe seguir visible. |
| Revisión y decisiones | Mantener, ajustar, pausar, retirar o sustituir cada medicamento. | Recoger lo ocurrido entre visitas y la decisión de hoy. Conservar respuesta, adherencia, efectos y motivos con su alcance original. |
| Nuevos tratamientos | Distinguir propuesta, inicio efectivo y vínculo de sustitución. | Registrar altas, reinicios y cursos intermedios. Hasta tres activos simultáneos en cada grupo de sistémicos, FAME y biológicos, sin limitar a tres los periodos históricos. |

**Dónde guardar cada hecho**

- Mantener las columnas y valores explícitos de V2. Las 27 posiciones contienen 45 campos de llegada, 48 de plan y 48 de cambio. Para un dato con correspondencia exacta, el evento referencia el grupo de celdas de esa visita. Si no tiene correspondencia, conservarlo íntegro en el detalle estructurado de esa fila. Impedir una segunda escritura del mismo hecho y rechazar campos desconocidos antes de copiar.
- Conservar los nueve campos generales de las posiciones 198–205 y 212. El texto de `Tratamiento_Actual` y la fecha global son observaciones de visita. No rellenarlos a partir de los eventos ni distribuir un motivo global entre fármacos. Un valor repetido en dos observaciones independientes conserva ambos orígenes.
- Añadir al final, en una plantilla versionada de prueba, identificador estable de visita, detalle estructurado y control de integridad. El detalle identifica la visita anterior, el orden, la revisión, el alcance revisado y los acontecimientos nuevos. Cada acontecimiento referencia un periodo del paciente y distingue registro, fecha efectiva cuando conste, acción y vínculos explícitos. Preservar el nombre y la presentación elegidos, incluido el código nacional si consta. Un reinicio abre otro periodo aunque coincida el código. Un ajuste conserva la pauta anterior.
- Calcular el cierre, los periodos vigentes, las pausas, los planes y las vistas de análisis al leer. Evitar copiar en cada fila el historial acumulado. Las vistas se pueden regenerar. Conservar aparte cualquier resumen que el profesional haya consignado expresamente.

**Cómo recuperar y comprobar**

1. Identificar con exactitud versión y cabeceras antes de escribir o leer. Los libros V2 conservan su propio lector y los valores originales. Si falta información para enlazar un periodo, mostrar el origen pendiente de conciliación. No convertir planes en inicios, ausencias en retiradas ni diferencias de texto en hechos confirmados.
2. Identificar al paciente y comprobar la secuencia entre hojas, también si cambia el diagnóstico. Ordenar por fecha y orden de visita, validar referencias, integridad y revisiones. Si faltan partes, hay conflictos, duplicados o capacidad insuficiente, conservar el original y bloquear la reutilización afectada. Un clic de copia no confirma que la fila se haya guardado.
3. Distinguir la situación efectiva en una fecha de lo conocido en esa fecha. Si el primer día sin B es el 31 de agosto y D empieza el 3 de septiembre, el 1 de septiembre ninguno de los dos figura activo según la información posterior. Si ambos hechos se registran el 10 de septiembre, la consulta de lo conocido el día 1 no puede adelantarlos.
4. Probar revisiones parciales, pausas, reinicios, combinaciones entre grupos, dos visitas en un día, correcciones, cambio de diagnóstico y coexistencia con V2. Verificar el pegado real en Excel de escritorio, guardado, recarga y siguiente visita. Contrastar el historial y cada filtro con casos esperados, incluidos CSV, informe y solicitud a Farmacia. La solicitud y la validación son actos diferentes.

El número final de columnas, la política de correcciones y el rendimiento en los puestos de destino siguen abiertos. Este documento no modifica los libros ni autoriza la puesta en uso.

## AUDIT-FIX-2 ejecutado — DAPSA incorporado al contrato APs

- Motivo: APs requería DAPSA como métrica principal persistida y auditable.
- Histórico (pre-AUDIT-FIX-2): el contrato previo era de 491 columnas; el contrato vigente actual es de 497 columnas por hoja clínica.
- Columnas añadidas al final del contrato: `DAPSA_Result`, `DAPSA_NAD68`, `DAPSA_NAT66`, `DAPSA_EVA_Dolor_Paciente`, `DAPSA_EVA_Global_Paciente`, `DAPSA_PCR`.
- Impacto: exportación, demo, carga Excel, dashboard, estadísticas, eventos terapéuticos y Solicitud FH consumen DAPSA cuando está disponible.
- Para no APs estas columnas exportan `NA`; para APs quedan pobladas si existen los componentes.

---

## AUDIT-FIX-2B ejecutado — Estandarización de PCR (mg/L)

- Unidad canónica en el Hub: `PCR = mg/L` (captura, visualización, exportación y persistencia).
- No usar `mg/mL` en este contexto.
- No inferir unidad por magnitud (`pcr > 10`) ni aplicar heurísticas implícitas.

Regla por índice:

| Índice | Entrada Hub/UI/Excel | Unidad requerida por fórmula | Conversión interna |
|---|---|---|---|
| DAPSA | mg/L | mg/dL | dividir entre 10 |
| SDAI | mg/L | mg/dL | dividir entre 10 |
| DAS28-CRP | mg/L | mg/L | ninguna |
| ASDAS-CRP | mg/L | mg/L | ninguna |
| CDAI | no usa PCR | no aplica | no aplica |
