# Contrato de Datos Reuma v2

> Referencia histórica. Consultar la [continuidad de ReumaNEXus](reuma/CONTINUIDAD_REUMANEXUS.md), el [contrato actual](manual-tecnico/04-excel-reuma.md) y la [evidencia por ruta](ops/tramos/REU-15.md). Traducir las posiciones de los casos antiguos por clave. Consultar el maestro de pendientes antes de ejecutar el plan.

> [REU-07 · Cabecera, diagnósticos y biomarcadores](REU07_CABECERA.md). #1188 en revisión sobre #1184. Primera visita y seguimiento de AR, APs, EspA, LES y Sjögren. V2 conserva 646 columnas. La plantilla opcional añade `Situacion_Diagnostica` en la posición 647. Sin fusión ni publicación.

> [REU-06 · Contrato de ida y vuelta y propuesta para R30](REU06_CONTRATO_Y_R30.md). #1182 sobre #1180, solo en revisión. V2 conserva su orden. El futuro ancho queda abierto. Bloqueo de copia por capacidad, ensayo aislado de observaciones y verificación en Chromium. Pendientes Office de escritorio y la corrección de la decisión terapéutica implícita. Sin fusión ni publicación.

> [Rama de revisión #1179 · REU-00 a 05](ReumaNEXus_Plan_LES_Sjogren_R01.md). Sin cambio de orden. 368 y 443 solo con doce dominios válidos en nuevas capturas. 374–383 y 449–458 usan SI, NO, ND y NA fuera de patología. 371 solo tiene detalle con brote activo. Orígenes y unidades se conservan por separado. ANA general en 269 para AR, LES y Sjögren. En LES y Sjögren se distingue el estado de cabecera del título y patrón en 385 o 460, incluso si discrepan. FR general sigue en 10 y FR de Sjögren en 461.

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

## REU-08 · Analítica manual en revisión (#1200)

[Plantilla opcional](../data/ReumaNEXus_REU08_REVISION.xlsx) · [diccionario ejecutable](../modules/reuma_visit_profile.js) · [captura y lectura](../modules/reumaAnalitica.js) · [pruebas](../tools/reuma_visit_profile_check.mjs).

**Decisión para la revisión.** Una fila tabular y un pegado por acto en AR, APS, ESPA, LES y SJOGREN. La plantilla identifica el perfil `reuma-reu08.1`. Las cinco hojas deben coincidir en versión, tamaño, orden y nombres. Se rechazan ampliaciones parciales o mezcladas. El maestro V2 (646) y la revisión REU-07 (647) mantienen su circuito y sus archivos intactos. Situacion_Diagnostica sigue en 647. La extensión 648–693 sirve para contrastar la ida y vuelta antes de decidir el modelo definitivo R14. No hay JSON clínico dentro del libro.

| Grupo | Escritura y lectura |
|---|---|
| Acto | Acto_ID se genera al abrir la captura y se conserva al restaurar el borrador. El identificador de paciente acota siempre la búsqueda. Dos visitas del mismo día son actos distintos. |
| Muestras | Sangre y Orina tienen cada una ID, Fecha, Hora opcional y Revisada_ID. La fecha es de recogida. No se asigna la de la visita. Una referencia vincula un acto al resultado anterior sin reescribirlo. La clave lógica de resultado es muestra + analito. |
| Medidas existentes | PCR, VSG, PCR_Unidad, Colesterol_Total y Trigliceridos se mantienen en 144, 145, 567, 593 y 594. Ante desigualdad, la cifra va en *_Limite y queda vacía la columna exacta. Las columnas específicas antiguas conservan su propio significado. |
| Sangre | Hemoglobina (g/dL), leucocitos y plaquetas (/µL), creatinina (mg/dL), filtrado (mL/min/1,73 m²) y su método si consta. PCR en mg/L o mg/dL sin selección por defecto. VSG en mm/h y lípidos en mg/dL. |
| Orina | Proteinas_24h en mg/24 h o Cociente_PC con unidad explícita (mg/g, mg/mmol o g/g). Pendiente y No realizado se registran en el método. Al cambiar de método se descarta la cifra incompatible. |
| Estados | *_Estado distingue Exacto, <, ≤, >, ≥ y, cuando corresponde, Pendiente, No realizado y No consta. Vacío es ausencia de captura. Cero es un resultado. Hemograma y sedimento tienen una columna por hallazgo, SI o vacío. Sin hallazgos y No realizado son excluyentes. |
| Evolución | La fecha y hora de muestra ordenan. Las referencias no añaden puntos. Ante un mismo ID con resultados discordantes se conservan las versiones y se muestra aviso. Se muestran originales, recuento y diferencias solo con fechas ordenables, unidades y métodos compatibles, sin huecos entre los dos puntos. La PCR se compara en mg/L. Las cifras sin fecha o sin unidad verificable y los límites quedan fuera de las diferencias. |
| Históricos | Se conserva el literal antiguo. No se deriva una fecha, muestra, método ni un resultado de textos, de otro campo o del estado prebiológico. |

**Límite de revisión.** Se admite una nueva muestra de cada tipo por acto o la referencia a una anterior de ese tipo. La interfaz avisa del límite y bloquea mezclar una referencia con una captura nueva del mismo tipo. Revisar la discrepancia en origen. Quedan fuera múltiples muestras del mismo tipo en un acto, conciliación de correcciones, intervalos del laboratorio, importación automática (#1048) y la migración de libros. Antes de pilotar falta validar el pegado con Excel de escritorio y el modelo definitivo.


## Objetivos históricos de #1193 y #1195 · reconciliación REU-20 (candidato)

El borrador [#1195](https://github.com/b32majus/Hub-Clinico-Badajoz/pull/1195) parte de V2 y no debe integrarse sin reconciliación. Se mantienen los ocho objetivos, sin incorporar sus columnas propuestas ni reabrir decisiones de R17. El [formato vigente](manual-tecnico/04-excel-reuma.md) para demo es R17; V2 permanece como antecedente. No se propone migrar libros antiguos.

| Objetivo | Estado en R17/REU-18 | Residual |
|---|---|---|
| Modelo de tratamientos | Absorbido: 18 posiciones compartidas, 9 previas, episodios y fechas efectivas; [REU-INT17](ops/tramos/REU-INT17.md), [REU-17](ops/tramos/REU-17.md). | Validación clínica externa, no adoptar duplicado R09. |
| Almacenamiento y recuperación | Una fila por acto, reconstrucción por episodio y fecha; R17. | Office de escritorio y revisión externa; el detalle adicional R09 no se adopta sin necesidad material. |
| Separación por patologías | Decisión aplicada: cinco cabeceras R17 específicas (652/802/661/692/679). | Validar uso clínico, no rediseñar cabeceras sin motivo. |
| Diccionario centralizado | [Generador reproducible](../tools/reuma_diccionario_r17.cjs): 1.069 claves y 3.486 posiciones. | Contrastar 67 unidades y 98 usos específicos con fuentes clínicas y centro. |
| Exportador común | Frontera exportManager, puente y adaptador R17; una fila y un pegado. | Office de escritorio; no migración V2. |
| Lector optimizado | REU-18: consulta individual y agregación de última visita por persona/patología; ensayo sintético de 100.000 visitas. | Rendimiento en puestos reales, no repetir benchmark sin cambios. |
| Pruebas de conservación | [REU-15](ops/tramos/REU-15.md), controles R17 y REU-18; evidencia válida de las diez rutas. | Validación Office/centro; repetir solo recorridos afectados. |
| Preservación del original | Columnas explícitas; ceros, huecos, procedimientos y episodios diferenciados conforme al contrato actual. | Verificar pegado y tipos en Office real. |

El borrador #1195 y la issue #1193 se conservan hasta el cierre autorizado de la reconciliación. La propuesta histórica de 27 posiciones, los conteos V2 y nuevas columnas de detalle no forman parte del contrato R17. No se declaran validados el piloto, los formatos de centro ni la validación externa.
