# Plan de implementación Reuma v2

> Referencia histórica. Consultar la [continuidad de ReumaNEXus](reuma/CONTINUIDAD_REUMANEXUS.md), el [contrato actual](manual-tecnico/04-excel-reuma.md) y la [evidencia por ruta](ops/tramos/REU-15.md). Traducir las posiciones de los casos antiguos por clave. Consultar el maestro de pendientes antes de ejecutar el plan.

Documento operativo para implementar de forma incremental las mejoras solicitadas por el servicio de Reumatología en el Hub Clínico de Badajoz.

Este documento está escrito para ser usado como guía de trabajo por Kimi K2.6 desde OpenCode, manteniendo el patrón técnico actual del repositorio y evitando refactorizaciones innecesarias.

---

## 1. Objetivo global

Implementar una evolución v2 del Hub Clínico de Reumatología que incluya:

1. Corrección clínica: retirar `ASDAS` de artritis reumatoide.
2. Incorporación completa de dos nuevas patologías:
   - Lupus eritematoso sistémico, `LES`.
   - Síndrome de Sjögren.
3. Módulo transversal de validación prebiológica.
4. Badge persistente de estado prebiológico visible desde las vistas principales del paciente.
5. Exportación estructurada `Solicitud FH` para Farmacia Hospitalaria.
6. Mejora del dashboard individual con eventos terapéuticos sobre la evolución clínica.
7. Creación de contrato de datos y Excel maestro v2, sin romper el Excel actual.

---

## 2. Restricciones técnicas obligatorias

El Hub Clínico de Badajoz es una app local-first. Debe seguir funcionando como HTML/CSS/JS estático, sin backend remoto, sin servidor y sin instalación compleja.

### No hacer

- No migrar a React, Vue, Svelte ni ningún framework.
- No introducir backend.
- No añadir dependencias externas por CDN. *(21-11: sustituida por ADR-009 R2, cero dependencias externas.)*
- No romper ejecución local con `file://`. *(21-11: SUSTITUIDA; `file://` abandonado, ADR-009.)*
- No eliminar columnas históricas del contrato actual.
- No hacer un rename global ciego de `ID_Paciente` a `CIP`.
- No reescribir todo `dataManager`, `formController` o `exportManager` si basta con extenderlos.
- No cambiar el patrón global `HubTools`.

### Sí hacer

- Mantener coordinadores por página en `scripts/`.
- Mantener módulos funcionales en `modules/`.
- Añadir módulos nuevos cuando sea más limpio.
- Añadir alias de compatibilidad para campos existentes.
- Implementar por fases pequeñas y verificables.
- Actualizar documentación y checklist tras cada fase funcional.

---

## 3. Decisiones funcionales confirmadas

| Tema | Decisión |
|---|---|
| Identificador visible del paciente | `CIP` |
| Compatibilidad interna | Mantener lectura de `ID_Paciente`, `NHC`, `NHS` si existen |
| ASDAS | No aplica en artritis reumatoide; mantener donde corresponda |
| LES | Patología completa |
| Síndrome de Sjögren | Patología completa |
| Índices LES iniciales | SLEDAI, SLEDAI-2K, SLICC/ACR Damage Index, dosis de prednisona |
| Índices Sjögren iniciales | ESSPRI, ESSDAI, EVA sequedad oral, EVA sequedad ocular, fatiga, dolor |
| Prebiológico | Validación manual del clínico |
| Fecha del badge | Fecha de validación manual cuando se confirme que está todo correcto |
| Estados badge | APTO, EN_CURSO, NO_APTO, NO_EVALUADO |
| Cribado TB | IGRA / Quantiferon / Mantoux |
| Radiografía | Radiografía / placa de tórax |
| Vacunación | OK directo o derivación a Medicina Preventiva con vacunas pendientes seleccionables |
| Exportación Farmacia | Nombre visible: `Solicitud FH` |
| Excel | Crear versión v2, sin tocar destructivamente el maestro actual |

### Decisiones AUDIT-FIX-1

- Contrato AUDIT-FIX-1 superado por AUDIT-FIX-2.
- Prebiológico/vacunación se persiste embebido por visita; no existe hoja `Prebiologico` obligatoria.
- `Solicitud FH` es texto derivado para copiar/pegar; no existe hoja ni columna persistida `Solicitud_FH_Log`, `Solicitud_FH_Texto` o `Informe_FH`.
- DAPSA APs deja de ser pendiente: se incorpora al contrato Excel v2 en AUDIT-FIX-2.

### Decisiones AUDIT-FIX-2

- Contrato vigente Excel v2: 5 hojas clínicas (`AR`, `ESPA`, `APS`, `LES`, `SJOGREN`) con 497 columnas por hoja.
- Columnas `492-497`: `DAPSA_Result`, `DAPSA_NAD68`, `DAPSA_NAT66`, `DAPSA_EVA_Dolor_Paciente`, `DAPSA_EVA_Global_Paciente`, `DAPSA_PCR`.
- Para APs se rellenan con valores longitudinales; para no APs exportan `NA`.
- `DAPSA_PCR` se guarda como PCR mg/L; el cálculo DAPSA convierte a mg/dL dividiendo entre 10.

## AUDIT-FIX-2 ejecutado — DAPSA incorporado al contrato APs

- Motivo del cambio: cerrar el fallo contractual de APs detectado por auditoría externa.
- Contrato: de 491 a 497 columnas por hoja clínica.
- Impacto: formulario APs, `formController`, `exportManager`, demo Excel, `dataManager`, dashboard, estadísticas, eventos y Solicitud FH.
- Validaciones previstas/realizadas: export 497 por patología, demo 30 pacientes/109 visitas, DAPSA APs poblado, columnas DAPSA como `NA` en no APs.

## AUDIT-FIX-2B ejecutado — Estandarización PCR (mg/L)

- Seguridad clínica: PCR queda canónica en `mg/L` en todo el Hub (UI/Excel/export/import).
- Corrección crítica: `SDAI` elimina heurística por magnitud y convierte siempre `mg/L -> mg/dL` con `/10`.
- `DAPSA` mantiene conversión explícita `mg/L -> mg/dL` con `/10`.
- `DAS28-CRP` y `ASDAS-CRP` mantienen PCR en `mg/L` sin conversión.
- Restricción explícita: no usar `mg/mL` ni inferir unidades por valor.

> Nota: las secciones históricas previas a AUDIT-FIX-1 que mencionan hoja `Prebiologico`, `Solicitud_FH_Log` o columnas `*_Ultimo` quedan obsoletas y no son contrato vigente.
> Nota: las secciones históricas con el total previo quedan superadas por AUDIT-FIX-2; el contrato vigente es 497 columnas.

---

## 4. Arquitectura actual que debe respetarse

Estructura funcional esperada:

```text
index.html + script.js
primera_visita.html + scripts/script_primera_visita.js
seguimiento.html + scripts/script_seguimiento.js
dashboard_paciente.html + scripts/script_dashboard.js
estadisticas.html + scripts/script_estadisticas.js

modules/formController.js
modules/scoreCalculators.js
modules/dataManager.js
modules/exportManager.js
modules/fieldNormalizer.js
modules/utils.js
modules/hubTools.js o equivalente
```

Namespaces principales:

```text
HubTools.form
HubTools.scores
HubTools.data
HubTools.export
HubTools.utils
```

Nuevos namespaces recomendados:

```text
HubTools.prebiologic
HubTools.pharmacy
HubTools.events
```

---

## 5. Estrategia de ramas y commits

Crear rama:

```bash
git checkout main
git pull
git checkout -b feature/reuma-v2-prebiologico-fh-les-sjogren
```

Orden recomendado de commits:

```text
commit 1: docs: add reuma v2 implementation plan
commit 2: chore: add CIP alias utilities and visible label updates
commit 3: fix(ar): hide and neutralize ASDAS fields for rheumatoid arthritis
commit 4: docs: add reuma v2 data contracts
commit 5: feat(prebiologic): load and expose prebiologic validation records
commit 6: feat(prebiologic): add persistent badge with manual validation date
commit 7: feat(pharmacy): add Solicitud FH text export
commit 8: feat(les): add LES pathology forms export and dashboard support
commit 9: feat(sjogren): add Sjögren pathology forms export and dashboard support
commit 10: feat(dashboard): add therapeutic events and treatment annotations
commit 11: feat(stats): add v2 pathology-aware statistics
commit 12: docs: add E2E v2 checklist and clinical validation guide
```

---

# FASE 0. Auditoría técnica inicial

## Objetivo

Localizar todos los puntos donde se toca patología, índices, exportación, dashboard, identificador de paciente y contrato de datos.

## Tareas

Ejecutar:

```bash
rg -n "ASDAS|asdas" .
rg -n "DAS28|CDAI|SDAI|RAPID3|BASDAI" .
rg -n "diagnosticoPrimario|Diagnostico_Primario|patologia|pathology" .
rg -n "ESPA|APS|AR" .
rg -n "EXPORT_HEADERS|headers|cabeceras|CSV|TXT|TSV" .
rg -n "dashboard|Chart|annotation|treatmentHistory|keyEvents" .
rg -n "ID_Paciente|NHC|NHS|CIP" .
```

## Documentar hallazgos

Añadir al final de este documento una sección llamada `Auditoría inicial` con:

```markdown
## Auditoría inicial

### Apariciones de ASDAS
- Archivo:
- Función / bloque:
- Acción requerida:

### Definición de patologías
- Archivo:
- Función / bloque:
- Acción requerida:

### Exportación TXT/CSV
- Archivo:
- Función / bloque:
- Acción requerida:

### Dashboard paciente
- Archivo:
- Función / bloque:
- Acción requerida:

### Lectura Excel
- Archivo:
- Función / bloque:
- Acción requerida:

### Normalización de campos
- Archivo:
- Función / bloque:
- Acción requerida:

### Riesgos detectados
- Riesgo:
- Mitigación:
```

## Criterio de aceptación

- No se modifica código funcional en esta fase.
- Queda documentado el mapa de archivos afectados.

---

# FASE 1. CIP como identificador visible compatible

## Objetivo

Usar `CIP` como identificador visible y futuro campo canónico, manteniendo compatibilidad con identificadores existentes.

## Decisión técnica

No hacer rename global destructivo. Añadir alias de lectura.

## Tareas

### 1. Crear función centralizada

En `modules/fieldNormalizer.js` o `modules/dataManager.js`, añadir:

```javascript
function getPatientCIP(record) {
  if (!record) return '';
  return (
    record.CIP ||
    record.ID_Paciente ||
    record.idPaciente ||
    record.NHC ||
    record.NHC_Paciente ||
    record.NHS ||
    ''
  ).toString().trim();
}
```

Registrar en namespace disponible:

```javascript
HubTools.normalizer = HubTools.normalizer || {};
HubTools.normalizer.getPatientCIP = getPatientCIP;
```

Si `HubTools.normalizer` no existe, registrar temporalmente en `HubTools.data`:

```javascript
HubTools.data.getPatientCIP = getPatientCIP;
```

### 2. Cambiar textos visibles

Buscar labels visibles:

```text
ID Paciente
ID_Paciente
NHC
NHS
```

Cambiar el texto de interfaz a:

```text
CIP
```

No cambiar necesariamente IDs HTML si rompería el código.

Ejemplo aceptable:

```html
<label for="idPaciente">CIP</label>
<input id="idPaciente" ...>
```

### 3. Exportaciones

En TXT, dashboards y futura `Solicitud FH`, mostrar siempre:

```text
CIP: XXXXX
```

En CSV del contrato antiguo puede mantenerse `ID_Paciente` por compatibilidad.

## Criterio de aceptación

- La app sigue encontrando pacientes aunque el Excel use `ID_Paciente`.
- La UI muestra `CIP`.
- Los TXT muestran `CIP`.
- No se rompe dashboard ni seguimiento.

---

# FASE 2. Retirar ASDAS de artritis reumatoide

## Objetivo

ASDAS no debe mostrarse, validarse, calcularse ni exportarse como dato aplicable en AR.

## Regla clínica

```text
ASDAS no aplica en artritis reumatoide.
ASDAS sí puede aplicar en espondiloartritis axial.
```

## Tareas

### 1. Localizar bloques ASDAS

Usar resultado de:

```bash
rg -n "ASDAS|asdas" .
```

### 2. Primera visita AR

En `primera_visita.html`, `modules/formController.js` o `scripts/script_primera_visita.js`, según corresponda:

- Ocultar bloque ASDAS cuando `patologia === 'ar'`.
- No eliminar el bloque global, solo condicionar visibilidad.

Crear helper si no existe:

```javascript
function setASDASVisibility(isVisible) {
  const possibleIds = [
    'asdasDolorEspalda',
    'asdasDuracionRigidez',
    'asdasEvaGlobal',
    'asdasCrpResult',
    'asdasEsrResult'
  ];

  possibleIds.forEach(function(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const group = el.closest('.form-group, .score-section, .collapsible-section, .section');
    if (group) group.style.display = isVisible ? '' : 'none';
  });
}
```

Adaptar IDs reales tras auditoría.

### 3. Seguimiento AR

Aplicar misma regla:

```text
AR:
- No mostrar ASDAS.
- No validar ASDAS.
- No precargar ASDAS.
- No calcular ASDAS.
```

### 4. Validación

En `validarFormulario()` o equivalente:

```javascript
if (patologia === 'ar') {
  // No añadir errores por campos ASDAS vacíos.
}
```

### 5. Recopilación y exportación

En `recopilarDatosFormulario()` y `exportManager`:

- Para AR, columnas ASDAS deben exportarse como `NA` o vacío según contrato.
- Recomendación v2: `NA`.

```text
ASDAS_Dolor_Espalda = "NA"
ASDAS_Duracion_Rigidez = "NA"
ASDAS_EVA_Global = "NA"
ASDAS_CRP_Result = "NA"
ASDAS_ESR_Result = "NA"
```

### 6. Dashboard paciente AR

En `scripts/script_dashboard.js`:

Para AR:

```text
Métrica primaria: DAS28_CRP o DAS28_ESR.
Métrica secundaria: CDAI o SDAI.
PRO: RAPID3/HAQ/MDHAQ si existe.
Nunca ASDAS.
```

### 7. Estadísticas AR

En `scripts/script_estadisticas.js`:

```text
Filtro AR no debe mostrar ASDAS.
Tablas AR no deben usar ASDAS.
KPIs AR no deben usar ASDAS.
```

### 8. Documentación

Actualizar:

```text
docs/CONTRATO_DATOS_UNIFICADO.md
docs/template_ar_excel.md
docs/ESTADO_IMPLEMENTACION.md
docs/CHECKLIST_E2E_CLINICO.md
```

Añadir nota:

```markdown
ASDAS se conserva en estructura base por compatibilidad histórica, pero en AR se codifica como `NA` y no se muestra en UI, dashboard ni estadísticas.
```

## Pruebas manuales

```text
[ ] Cargar Excel actual.
[ ] Abrir primera visita AR.
[ ] Confirmar que no aparece ASDAS.
[ ] Completar AR mínima.
[ ] Exportar TXT.
[ ] Confirmar que TXT no menciona ASDAS.
[ ] Exportar CSV.
[ ] Confirmar columnas ASDAS como NA/vacío.
[ ] Abrir seguimiento AR.
[ ] Confirmar que no aparece ASDAS.
[ ] Abrir dashboard AR.
[ ] Confirmar que no aparece ASDAS.
[ ] Abrir estadísticas AR.
[ ] Confirmar que no aparece ASDAS.
[ ] Abrir ESPA y confirmar que ASDAS sigue disponible.
```

## Criterio de aceptación

- ASDAS desaparece de AR.
- ASDAS sigue disponible donde aplique.
- No hay errores JS.
- Exportaciones AR siguen funcionando.

---

# FASE 3. Contrato Excel maestro v2

## Objetivo

Definir estructura v2 sin modificar destructivamente el Excel maestro actual.

## Archivos nuevos

```text
docs/CONTRATO_DATOS_REUMA_V2.md
docs/template_les_excel.md
docs/template_sjogren_excel.md
docs/template_prebiologico_excel.md
docs/template_solicitud_fh.md
```

## Hojas propuestas (Histórico, no vigente)

```text
ESPA
APS
AR
LES
SJOGREN
Prebiologico
Profesionales
Fármacos
Farmacos_Reuma        opcional
Catalogos             opcional
Solicitud_FH_Log      opcional (histórico, descartado en contrato vigente)
```

## Columnas comunes mínimas para hojas clínicas v2

```text
CIP
Nombre_Paciente
Sexo
Fecha_Visita
Tipo_Visita
Profesional
Diagnostico_Primario
Diagnostico_Secundario
Peso
Talla
IMC
TA
Comorbilidad_HTA
Comorbilidad_DM
Comorbilidad_DLP
Comorbilidad_ECV
Comorbilidad_Obesidad
Comorbilidad_Osteoporosis
Toxico_Tabaco
Toxico_Tabaco_Desc
Toxico_Alcohol
Toxico_Alcohol_Desc
Tratamiento_Actual
Fecha_Inicio_Tratamiento
Decision_Terapeutica
Cambio_Motivo
Cambio_Efectos_Adversos
Cambio_Descripcion_Efectos
Cambio_Biologico_Farmaco
Cambio_Biologico_Dosis
Fecha_Proxima_Revision
Comentarios_Adicionales
Estado_Prebiologico_Ultimo
Fecha_Validacion_Prebiologico_Ultima
```

## Regla de longitudinalidad

Cada patología debe mantener primera visita y seguimiento en la misma hoja mediante:

```text
Tipo_Visita = primera | seguimiento
```

---

# FASE 4. Módulo prebiológico transversal

## Objetivo

Crear un módulo común para registrar y validar manualmente la aptitud del paciente antes de iniciar biológico o terapia dirigida.

## Archivos nuevos recomendados

```text
modules/prebiologicManager.js
style_prebiologic.css
```

Opcional si se decide pantalla propia:

```text
prebiologico.html
scripts/script_prebiologico.js
```

## Namespace

En `hubTools.js` o módulo equivalente:

```javascript
HubTools.prebiologic = HubTools.prebiologic || {};
```

## Hoja Excel

```text
Prebiologico
```

## Cabeceras de `Prebiologico`

```text
CIP
Fecha_Registro
Fecha_Validacion_Prebiologico
Estado_Prebiologico_Final
Profesional_Validador
Decision_Clinica_Manual
Hemograma_Solicitado
Hemograma_Fecha_Solicitud
Hemograma_Recibido
Hemograma_Fecha_Recepcion
Hemograma_Correcto
Hemograma_Observaciones
Bioquimica_Solicitada
Bioquimica_Fecha_Solicitud
Bioquimica_Recibida
Bioquimica_Fecha_Recepcion
Bioquimica_Correcta
Bioquimica_Observaciones
Serologias_Solicitadas
Serologias_Fecha_Solicitud
Serologias_Recibidas
Serologias_Fecha_Recepcion
Serologias_Correctas
Serologias_Observaciones
IGRA_Mantoux_Solicitado
IGRA_Mantoux_Tipo
IGRA_Mantoux_Fecha_Solicitud
IGRA_Mantoux_Recibido
IGRA_Mantoux_Fecha_Recepcion
IGRA_Mantoux_Resultado
IGRA_Mantoux_Observaciones
Rx_Torax_Solicitada
Rx_Torax_Fecha_Solicitud
Rx_Torax_Recibida
Rx_Torax_Fecha_Recepcion
Rx_Torax_Correcta
Rx_Torax_Observaciones
Vacunacion_Revisada
Vacunacion_OK
Medicina_Preventiva_Requiere_Derivacion
Medicina_Preventiva_Derivada
Medicina_Preventiva_Fecha_Derivacion
Vacunas_Pendientes
Vacunacion_Observaciones
Observaciones_Globales
```

## Estados permitidos

```javascript
const PREBIOLOGIC_STATUS = {
  APTO: 'APTO',
  EN_CURSO: 'EN_CURSO',
  NO_APTO: 'NO_APTO',
  NO_EVALUADO: 'NO_EVALUADO'
};
```

## Regla funcional clave

El sistema no decide automáticamente. El estado final lo decide manualmente el clínico.

El sistema puede advertir, pero no bloquear inicialmente:

```text
- Hay pruebas pendientes y se marcó APTO.
- Hay serología alterada y se marcó APTO.
- No consta vacunación revisada y se marcó APTO.
- No consta Rx tórax recibida y se marcó APTO.
```

## Funciones mínimas

En `modules/prebiologicManager.js`:

```javascript
function getLatestPrebiologicValidation(cip) {
  const rows = HubTools?.data?.getPrebiologicRecords?.() || [];
  const matches = rows.filter(function(row) {
    const rowCip = HubTools?.normalizer?.getPatientCIP
      ? HubTools.normalizer.getPatientCIP(row)
      : (row.CIP || row.ID_Paciente || '').toString().trim();
    return rowCip === String(cip).trim();
  });

  matches.sort(function(a, b) {
    const da = new Date(a.Fecha_Validacion_Prebiologico || a.Fecha_Registro || 0);
    const db = new Date(b.Fecha_Validacion_Prebiologico || b.Fecha_Registro || 0);
    return db - da;
  });

  return matches[0] || null;
}

function statusToClass(status) {
  switch (status) {
    case 'APTO': return 'prebio-badge--success';
    case 'EN_CURSO': return 'prebio-badge--warning';
    case 'NO_APTO': return 'prebio-badge--danger';
    default: return 'prebio-badge--neutral';
  }
}

function getPrebiologicBadgeState(cip) {
  const latest = getLatestPrebiologicValidation(cip);

  if (!latest) {
    return {
      status: 'NO_EVALUADO',
      label: 'Prebiológico: NO EVALUADO',
      date: '',
      className: 'prebio-badge--neutral',
      record: null
    };
  }

  const status = latest.Estado_Prebiologico_Final || 'NO_EVALUADO';
  const date = latest.Fecha_Validacion_Prebiologico || latest.Fecha_Registro || '';

  return {
    status: status,
    label: date ? 'Prebiológico: ' + status + ' · ' + date : 'Prebiológico: ' + status,
    date: date,
    className: statusToClass(status),
    record: latest
  };
}
```

Registrar:

```javascript
HubTools.prebiologic.getLatestPrebiologicValidation = getLatestPrebiologicValidation;
HubTools.prebiologic.getPrebiologicBadgeState = getPrebiologicBadgeState;
```

## Carga desde Excel

En `modules/dataManager.js`, cargar hoja opcional:

```javascript
if (workbook.Sheets['Prebiologico']) {
  dbData['Prebiologico'] = XLSX.utils.sheet_to_json(workbook.Sheets['Prebiologico']);
} else {
  dbData['Prebiologico'] = [];
}
```

Añadir getter:

```javascript
function getPrebiologicRecords() {
  if (!appState.isLoaded) return [];
  return appState.db?.Prebiologico || [];
}

HubTools.data.getPrebiologicRecords = getPrebiologicRecords;
```

## UI mínima

Campos agrupados:

### Pruebas

- Hemograma.
- Bioquímica.
- Serologías.
- IGRA / Quantiferon / Mantoux.
- Rx tórax.

Cada prueba:

```text
Solicitado: Sí/No
Fecha solicitud
Recibido: Sí/No/Pendiente
Fecha recepción
Correcto: Sí/No/Pendiente
Observaciones
```

### Vacunación

```text
Vacunación revisada: Sí/No
Vacunación OK: Sí/No/Pendiente
Requiere derivación Medicina Preventiva: Sí/No
Derivación realizada: Sí/No
Fecha derivación
```

Si requiere derivación, mostrar botones toggle:

```text
Neumococo
Gripe
COVID
Herpes zóster
VHB
VPH
Varicela
Triple vírica
Otras
```

### Decisión manual

```text
Estado final: APTO / EN_CURSO / NO_APTO
Fecha validación
Profesional validador
Observaciones globales
```

## Exportación fila prebiológica (Histórico, no vigente)

Función:

```javascript
HubTools.prebiologic.exportPrebiologicRow(record)
```

Debe:

1. Validar `CIP`.
2. Validar `Estado_Prebiologico_Final` si se marca validación.
3. Generar fila en orden exacto del template.
4. Copiar al portapapeles.
5. Mostrar notificación: `Fila prebiológica copiada. Pegar en hoja Prebiologico.` (histórico, no vigente)

## Badge visible

Debe aparecer como mínimo en:

```text
dashboard_paciente.html
quick view del paciente en index.html
seguimiento.html
```

Formato:

```text
Prebiológico: APTO · 12/04/2026
Prebiológico: EN CURSO · 03/05/2026
Prebiológico: NO APTO · 28/04/2026
Prebiológico: NO EVALUADO
```

## Criterio de aceptación

```text
[ ] Con Excel sin hoja Prebiologico, la app no se rompe. (histórico, no vigente)
[ ] Con hoja Prebiologico, se carga correctamente. (histórico, no vigente)
[ ] Dashboard muestra badge.
[ ] Badge muestra estado y fecha de validación manual.
[ ] Click en badge abre detalle o panel.
[ ] Se puede exportar fila prebiológica.
```

---

# FASE 5. Solicitud FH

## Objetivo

Crear exportación TXT estructurada para Farmacia Hospitalaria.

Nombre visible:

```text
Solicitud FH
```

## Archivos nuevos recomendados

```text
modules/pharmacyRequestManager.js
docs/template_solicitud_fh.md
```

Opcional si se quiere pantalla propia:

```text
solicitud_fh.html
style_solicitud_fh.css
scripts/script_solicitud_fh.js
```

## Namespace

```javascript
HubTools.pharmacy = HubTools.pharmacy || {};
```

## Botón visible

Añadir botón:

```text
Solicitud FH
```

Ubicaciones mínimas:

```text
dashboard_paciente.html
seguimiento.html
```

## Datos comunes que debe incluir

```text
CIP
Nombre paciente
Fecha solicitud
Profesional solicitante
Patología
Diagnóstico primario
Diagnóstico secundario
Peso
IMC
Comorbilidades
Tabaquismo
Tratamiento actual
Fecha inicio tratamiento
Tratamientos previos
Motivo de cambio
Efectos adversos
Tratamiento solicitado
Pauta
Inducción Sí/No
Justificación clínica
Comentarios
```

## Datos prebiológicos

```text
Estado prebiológico
Fecha validación prebiológica
Hemograma
Bioquímica
Serologías
IGRA / Quantiferon / Mantoux
Rx tórax
Vacunación
Medicina Preventiva
Vacunas pendientes
Observaciones
```

## Bloque específico por patología

### AR

```text
DAS28_CRP_Result
DAS28_ESR_Result
CDAI_Result
SDAI_Result
RAPID3_Score
RAPID3_Categoria
HAQ_Total / MDHAQ si disponible
PCR
VSG
FR
APCC
ANA
Erosiones radiológicas
Manifestaciones extraarticulares relevantes
```

### ESPA

```text
BASDAI_Result
ASDAS_CRP_Result
ASDAS_ESR_Result
BASFI si existe
PCR
VSG
HLA-B27
Manifestaciones extraarticulares
RMN/Radiografía relevante
```

### APs

```text
DAPSA si existe
MDA_Cumple
PASI_Score
BSA_Percentage
HAQ_Total
LEI_Score
Dactilitis_Total
NAD_Total
NAT_Total
Manifestaciones cutáneas
```

### LES

```text
SLEDAI_Result
SLEDAI_2K_Result
SLICC_ACR_SDI
Dosis_Prednisona_Mg_Dia
Manifestaciones_Organicas
Complemento_C3
Complemento_C4
AntiDNA
Proteinuria
Brote_Actual
```

### Sjögren

```text
ESSPRI_Result
ESSDAI_Result
EVA_Sequedad_Oral
EVA_Sequedad_Ocular
EVA_Fatiga
EVA_Dolor
Manifestaciones_Sistemicas
AntiRo
AntiLa
FR
ANA
```

## Funciones mínimas

```javascript
function buildSolicitudFH(patientHistory, pathology, prebiologicRecord) {
  return [
    buildSolicitudFHHeader(patientHistory),
    buildPathologySpecificBlock(patientHistory, pathology),
    buildTreatmentBlock(patientHistory),
    buildPrebiologicBlock(prebiologicRecord),
    buildVaccinationBlock(prebiologicRecord),
    buildJustificationBlock(patientHistory)
  ].filter(Boolean).join('\n\n');
}

function exportSolicitudFH(cip) {
  const history = HubTools.data.getPatientHistory(cip);
  const latest = history.latestVisit || {};
  const pathology = latest.Diagnostico_Primario || latest.diagnosticoPrimario || '';
  const prebio = HubTools.prebiologic.getLatestPrebiologicValidation(cip);
  const text = buildSolicitudFH(history, pathology, prebio);
  return navigator.clipboard.writeText(text);
}
```

Registrar:

```javascript
HubTools.pharmacy.buildSolicitudFH = buildSolicitudFH;
HubTools.pharmacy.exportSolicitudFH = exportSolicitudFH;
```

## Validaciones previas

Mostrar aviso, no bloquear inicialmente:

```text
No consta validación prebiológica.
Estado prebiológico EN_CURSO.
Estado prebiológico NO_APTO.
No consta tratamiento solicitado.
No consta justificación clínica.
```

## Plantilla de salida

```text
SOLICITUD FH

Fecha solicitud: [fecha]
Profesional solicitante: [profesional]
CIP: [CIP]
Paciente: [nombre]
Patología: [patología]

SITUACIÓN CLÍNICA ACTUAL
[índices específicos por patología]

TRATAMIENTO ACTUAL Y ANTECEDENTES
Tratamiento actual: [...]
Fecha inicio: [...]
Tratamientos previos: [...]
Motivo de cambio: [...]

TRATAMIENTO SOLICITADO
Principio activo: [...]
Pauta: [...]
Inducción: Sí/No
Justificación clínica: [...]

VALIDACIÓN PREBIOLÓGICA
Estado: [...]
Fecha validación: [...]
Hemograma: [...]
Bioquímica: [...]
Serologías: [...]
IGRA/Quantiferon/Mantoux: [...]
Rx tórax: [...]

VACUNACIÓN / MEDICINA PREVENTIVA
Vacunación revisada: [...]
Medicina Preventiva: [...]
Vacunas pendientes: [...]

OBSERVACIONES
[...]
```

## Criterio de aceptación

```text
[ ] Botón Solicitud FH visible.
[ ] Genera TXT claro.
[ ] Copia al portapapeles.
[ ] Incluye bloque común.
[ ] Incluye bloque específico por patología.
[ ] Incluye bloque prebiológico.
[ ] Muestra fecha de validación manual.
[ ] No rompe exportaciones existentes.
```

---

# FASE 8. Dashboard con eventos terapéuticos

## Objetivo

Añadir al dashboard individual marcadores de inicio/cambio de tratamiento sobre los gráficos longitudinales.

Inspiración técnica: repo `Hub-Clinico-HS-Canarias`, especialmente:

```text
modules/dashboardHS.js
modules/dataManager.js
```

Patrones a reutilizar conceptualmente:

```text
patientHistory.treatmentHistory
patientHistory.keyEvents
Chart.js annotation plugin
Timeline visual de eventos
Marcadores verticales sobre gráfico principal
```

## Archivos nuevos recomendados

```text
modules/treatmentEventsManager.js
```

## Namespace

```javascript
HubTools.events = HubTools.events || {};
```

## Tipos de evento

```javascript
const REUMA_EVENT_TYPES = {
  TREATMENT_START: 'treatment_start',
  TREATMENT_CHANGE: 'treatment_change',
  BIOLOGIC_START: 'biologic_start',
  BIOLOGIC_CHANGE: 'biologic_change',
  TREATMENT_STOP: 'treatment_stop',
  ADVERSE_EVENT: 'adverse_event',
  FLARE: 'flare',
  REMISSION: 'remission',
  PREBIOLOGIC_VALIDATION: 'prebiologic_validation',
  FH_REQUEST: 'fh_request'
};
```

## Funciones mínimas

```javascript
function extractTreatmentHistoryReuma(visits) {
  // Ordenar visitas ascendente.
  // Detectar cambios en Tratamiento_Actual.
  // Detectar Cambio_Biologico_Farmaco.
  // Devolver eventos de tratamiento.
}

function extractKeyEventsReuma(visits, pathology) {
  // Cambio tratamiento.
  // Inicio biológico.
  // Suspensión.
  // Efectos adversos.
  // Brote/empeoramiento score.
  // Remisión/baja actividad si aplica.
}

function buildChartAnnotationsFromEvents(events, labels) {
  // Devolver objeto annotations compatible con Chart.js annotation plugin.
}
```

## Detección básica

### Cambio de tratamiento

```javascript
if (current.Tratamiento_Actual && previous.Tratamiento_Actual &&
    current.Tratamiento_Actual !== previous.Tratamiento_Actual) {
  // Cambio de tratamiento.
}
```

### Inicio/cambio biológico

```javascript
if (current.Cambio_Biologico_Farmaco || isBiologic(current.Tratamiento_Actual)) {
  // Inicio/cambio biológico.
}
```

### Efecto adverso

```javascript
if (current.Cambio_Efectos_Adversos === 'SI') {
  // Efectos adversos.
}
```

## Gráfico principal por patología

```text
AR: DAS28_CRP o DAS28_ESR; fallback CDAI/SDAI.
ESPA: ASDAS_CRP o BASDAI.
APS: DAPSA/MDA/PsAID si existen.
LES: SLEDAI_2K o SLEDAI.
SJOGREN: ESSDAI o ESSPRI.
```

## Dashboard

Modificar `scripts/script_dashboard.js`:

```text
1. Obtener historial del paciente.
2. Extraer eventos terapéuticos.
3. Renderizar timeline de tratamiento.
4. Añadir anotaciones al gráfico principal.
5. Mostrar fallback si no hay eventos.
```

## Criterio de aceptación

```text
[ ] Dashboard AR muestra evolución sin ASDAS.
[ ] Dashboard muestra marcador de cambio/inicio tratamiento.
[ ] Tooltip o label indica fármaco/evento.
[ ] Timeline lateral muestra eventos.
[ ] No duplica eventos.
[ ] Funciona con una sola visita.
[ ] Funciona sin tratamientos registrados.
```

---

# FASE 6. LES como patología completa

## Objetivo

Añadir lupus eritematoso sistémico como patología completa.

## Selector

Añadir:

```html
<option value="les">Lupus eritematoso sistémico (LES)</option>
```

## Hoja Excel

```text
LES
```

## Cabeceras LES v1

### Base

```text
CIP
Nombre_Paciente
Sexo
Fecha_Visita
Tipo_Visita
Profesional
Diagnostico_Primario
Diagnostico_Secundario
Fecha_Diagnostico
Inicio_Sintomas
Peso
Talla
IMC
TA
```

### Actividad LES

```text
SLEDAI_Result
SLEDAI_2K_Result
SLICC_ACR_SDI
Dosis_Prednisona_Mg_Dia
Brote_Actual
Tipo_Brote
Actividad_Global_Medico
Actividad_Global_Paciente
```

### Manifestaciones por órgano

```text
LES_Cutaneo
LES_Articular
LES_Renal
LES_Neurologico
LES_Hematologico
LES_Seroso
LES_Cardiopulmonar
LES_Vascular
LES_Ocular
LES_Otros
LES_Manifestaciones_Descripcion
```

### Inmunología / analítica

```text
ANA
AntiDNA
AntiSm
AntiRo
AntiLa
Complemento_C3
Complemento_C4
Proteinuria
Sedimento_Urinario
Creatinina
PCR
VSG
Hemograma_Alteraciones
Otros_Hallazgos_Analitica
```

### PROs / impacto

```text
EVA_Dolor
EVA_Fatiga
EVA_Global
Calidad_Vida_Comentario
```

### Tratamiento

```text
Tratamiento_Actual
Fecha_Inicio_Tratamiento
Trat_Corticoide
Trat_Corticoide_Dosis
Trat_Antipaludico
Trat_Inmunosupresor
Trat_Biologico
Trat_Biologico_Dosis
Tratamientos_Previos
Decision_Terapeutica
Cambio_Motivo
Cambio_Efectos_Adversos
Cambio_Descripcion_Efectos
Fecha_Proxima_Revision
Comentarios_Adicionales
```

## ScoreCalculators

Si no se implementan ítems completos todavía, no simular cálculo. Permitir registro manual:

```javascript
function getSLEDAIValue(formData) {
  return parseFloat(formData.SLEDAI_Result) || null;
}

function getSLEDAI2KValue(formData) {
  return parseFloat(formData.SLEDAI_2K_Result) || null;
}
```

## Dashboard LES

KPIs:

```text
SLEDAI-2K último
Cambio SLEDAI-2K vs basal
SLICC/ACR SDI
Prednisona mg/día
Brote actual
Tratamiento actual
Estado prebiológico
```

Gráficos:

```text
SLEDAI/SLEDAI-2K longitudinal
Prednisona mg/día longitudinal
PROMs fatiga/dolor/global
Eventos terapéuticos
```

## Exportación TXT

Debe incluir:

```text
Diagnóstico LES
Actividad actual
SLEDAI/SLEDAI-2K
Daño acumulado SDI
Prednisona
Manifestaciones relevantes
Analítica/inmunología
Tratamiento
Decisión terapéutica
```

## Criterio de aceptación

```text
[ ] LES aparece en selector.
[ ] Se puede crear primera visita LES.
[ ] Se puede crear seguimiento LES.
[ ] Se exporta TXT.
[ ] Se exporta CSV/TSV.
[ ] Se carga hoja LES desde Excel v2.
[ ] Dashboard LES abre sin errores.
[ ] Estadísticas LES filtran registros.
[ ] Solicitud FH incluye bloque LES.
```

---

# FASE 7. Síndrome de Sjögren como patología completa

## Objetivo

Añadir Síndrome de Sjögren como patología completa.

## Selector

Añadir:

```html
<option value="sjogren">Síndrome de Sjögren</option>
```

## Hoja Excel

```text
SJOGREN
```

Usar nombre sin tilde para estabilidad técnica.

## Cabeceras Sjögren v1

### Base

```text
CIP
Nombre_Paciente
Sexo
Fecha_Visita
Tipo_Visita
Profesional
Diagnostico_Primario
Diagnostico_Secundario
Fecha_Diagnostico
Inicio_Sintomas
Peso
Talla
IMC
TA
```

### Actividad / PROs

```text
ESSPRI_Result
ESSPRI_Sequedad
ESSPRI_Fatiga
ESSPRI_Dolor
ESSDAI_Result
EVA_Sequedad_Oral
EVA_Sequedad_Ocular
EVA_Fatiga
EVA_Dolor
EVA_Global
```

### Manifestaciones

```text
Sjogren_Ocular
Sjogren_Oral
Sjogren_Glandular
Sjogren_Articular
Sjogren_Cutaneo
Sjogren_Pulmonar
Sjogren_Renal
Sjogren_Neurologico
Sjogren_Hematologico
Sjogren_Linfoma_Riesgo
Sjogren_Manifestaciones_Descripcion
```

### Pruebas / inmunología

```text
ANA
FR
AntiRo
AntiLa
Complemento_C3
Complemento_C4
Crioglobulinas
Proteinograma
Biopsia_Glandula_Salival
Test_Schirmer
Tincion_Ocular
Flujo_Salival
Ecografia_Glandular
PCR
VSG
Otros_Hallazgos_Analitica
```

### Tratamiento

```text
Tratamiento_Actual
Fecha_Inicio_Tratamiento
Trat_Sintomatico_Sequedad
Trat_Inmunomodulador
Trat_Biologico
Trat_Biologico_Dosis
Tratamientos_Previos
Decision_Terapeutica
Cambio_Motivo
Cambio_Efectos_Adversos
Cambio_Descripcion_Efectos
Fecha_Proxima_Revision
Comentarios_Adicionales
```

## ScoreCalculators

ESSPRI:

```javascript
function calculateESSPRI(sequedad, fatiga, dolor) {
  const values = [sequedad, fatiga, dolor].map(Number);
  if (values.some(Number.isNaN)) return null;
  return (values[0] + values[1] + values[2]) / 3;
}
```

ESSDAI inicialmente manual:

```javascript
function getESSDAIValue(formData) {
  return parseFloat(formData.ESSDAI_Result) || null;
}
```

## Dashboard Sjögren

KPIs:

```text
ESSPRI último
ESSDAI último
EVA sequedad oral
EVA sequedad ocular
Fatiga
Tratamiento actual
Estado prebiológico
```

Gráficos:

```text
ESSPRI longitudinal
ESSDAI longitudinal
EVA sequedad oral/ocular
Eventos terapéuticos
```

## Exportación TXT

Debe incluir:

```text
Diagnóstico Sjögren
ESSPRI/ESSDAI
Síntomas principales
Manifestaciones sistémicas
Inmunología/pruebas
Tratamiento
Decisión terapéutica
```

## Criterio de aceptación

```text
[ ] Sjögren aparece en selector.
[ ] Se puede crear primera visita.
[ ] Se puede crear seguimiento.
[ ] ESSPRI calcula si se introducen sequedad/fatiga/dolor.
[ ] ESSDAI puede registrarse manualmente.
[ ] Export TXT funciona.
[ ] Dashboard abre.
[ ] Estadísticas filtran.
[ ] Solicitud FH incluye bloque Sjögren.
```

---

# FASE 9. Estadísticas poblacionales v2

## Objetivo

Actualizar estadísticas para incluir LES, Sjögren, prebiológico y eliminar métricas incorrectas en AR.

## Mapa de métricas por patología

```javascript
const PATHOLOGY_METRICS = {
  ar: {
    primary: 'DAS28_CRP_Result',
    secondary: ['DAS28_ESR_Result', 'CDAI_Result', 'SDAI_Result', 'RAPID3_Score']
  },
  espa: {
    primary: 'ASDAS_CRP_Result',
    secondary: ['ASDAS_ESR_Result', 'BASDAI_Result']
  },
  aps: {
    primary: 'DAPSA_Result',
    secondary: ['MDA_Cumple', 'PsAID_Result']
  },
  les: {
    primary: 'SLEDAI_2K_Result',
    secondary: ['SLEDAI_Result', 'SLICC_ACR_SDI', 'Dosis_Prednisona_Mg_Dia']
  },
  sjogren: {
    primary: 'ESSPRI_Result',
    secondary: ['ESSDAI_Result', 'EVA_Sequedad_Oral', 'EVA_Sequedad_Ocular']
  }
};
```

No inventar DAPSA/PsAID si no existen aún. Si no existen, marcar como pendiente o no mostrar.

## Tareas

```text
[ ] Añadir filtros LES/SJOGREN.
[ ] Añadir conteo de pacientes por patología.
[ ] Añadir última visita por CIP.
[ ] Añadir media/mediana del índice principal si existe.
[ ] Añadir distribución prebiológica: APTO / EN_CURSO / NO_APTO / NO_EVALUADO.
[ ] Asegurar que AR no muestra ASDAS.
```

## Criterio de aceptación

```text
[ ] Estadísticas abre con Excel v1.
[ ] Estadísticas abre con Excel v2.
[ ] Si faltan LES/SJOGREN, no rompe.
[ ] Si existen LES/SJOGREN, las muestra.
[ ] AR no muestra ASDAS.
```

---

# FASE 10. Checklist E2E clínico v2

## Archivo nuevo

```text
docs/CHECKLIST_E2E_CLINICO_V2.md
```

## Checklist mínimo

### Carga BD

```text
[ ] Carga Excel v1 sin romper.
[ ] Carga Excel v2 con LES/SJOGREN/Prebiologico.
[ ] Muestra aviso si faltan hojas opcionales.
[ ] No bloquea si falta Prebiologico.
```

### AR

```text
[ ] Primera visita AR sin ASDAS.
[ ] Seguimiento AR sin ASDAS.
[ ] Dashboard AR sin ASDAS.
[ ] Estadísticas AR sin ASDAS.
[ ] Export TXT AR sin ASDAS.
[ ] Export CSV AR con ASDAS NA/vacío.
```

### Prebiológico

```text
[ ] Crear registro prebiológico APTO.
[ ] Crear registro EN_CURSO.
[ ] Crear registro NO_APTO.
[ ] Badge muestra color correcto.
[ ] Badge muestra fecha de validación manual.
[ ] Click abre detalle.
[ ] Exporta fila para hoja Prebiologico. (histórico, no vigente)
```

### Solicitud FH

```text
[ ] Genera solicitud AR.
[ ] Genera solicitud ESPA.
[ ] Genera solicitud APS.
[ ] Genera solicitud LES.
[ ] Genera solicitud Sjögren.
[ ] Incluye bloque prebiológico.
[ ] Avisa si no hay validación prebiológica.
[ ] Copia al portapapeles.
```

### Dashboard eventos

```text
[ ] Detecta cambio tratamiento.
[ ] Muestra marcador en gráfico.
[ ] Muestra timeline de tratamiento.
[ ] No duplica eventos.
[ ] Funciona con una sola visita.
[ ] Funciona sin tratamientos registrados.
```

### LES

```text
[ ] Primera visita LES.
[ ] Seguimiento LES.
[ ] Export TXT.
[ ] Export CSV/TSV.
[ ] Dashboard.
[ ] Estadísticas.
[ ] Solicitud FH.
```

### Sjögren

```text
[ ] Primera visita Sjögren.
[ ] Seguimiento Sjögren.
[ ] ESSPRI calcula.
[ ] ESSDAI manual.
[ ] Export TXT.
[ ] Dashboard.
[ ] Estadísticas.
[ ] Solicitud FH.
```

---

# FASE 11. Documento de validación clínica día 14

## Archivo nuevo

```text
docs/VALIDACION_CLINICA_DIA_14.md
```

## Contenido recomendado

```markdown
# Validación clínica Hub Reuma v2

## AR
- Confirmar retirada ASDAS.
- Confirmar métricas dashboard: DAS28, CDAI, SDAI, RAPID3.

## LES
- Confirmar índices a mantener.
- Confirmar campos obligatorios.
- Confirmar dashboard.
- Confirmar bloque Solicitud FH.

## Síndrome de Sjögren
- Confirmar ESSPRI/ESSDAI.
- Confirmar EVAs.
- Confirmar campos obligatorios.
- Confirmar bloque Solicitud FH.

## Prebiológico
- Confirmar pruebas requeridas.
- Confirmar estados APTO/EN_CURSO/NO_APTO.
- Confirmar vacunas disponibles como botones.
- Confirmar si el sistema debe avisar o bloquear Solicitud FH.

## Solicitud FH
- Confirmar estructura.
- Confirmar datos mínimos.
- Confirmar texto final para pegar en orden clínica.
```

---

# Prompt maestro para Kimi K2.6 desde OpenCode

Copiar este prompt al iniciar el trabajo técnico:

```text
Eres Kimi K2.6 trabajando dentro del repo b32majus/Hub-Clinico-Badajoz desde OpenCode.

Objetivo: implementar por fases la v2 del Hub Clínico de Reumatología sin reescribir la app ni romper el patrón local-first.

Restricciones obligatorias:
- No migrar a framework.
- No introducir backend.
- No usar dependencias externas/CDN nuevas.
- Mantener patrón global HubTools.
- Mantener coordinadores por página en scripts/.
- Mantener módulos funcionales en modules/.
- No eliminar columnas históricas.
- No hacer rename global ciego de ID_Paciente.
- Usar CIP como identificador visible y canónico en v2, manteniendo aliases de lectura para ID_Paciente/NHC/NHS si existen.
- Implementar cambios en commits pequeños.
- Después de cada fase, actualizar docs y checklist.
- Antes de modificar, buscar referencias con rg y documentar archivos afectados.

Orden de implementación:
1. Auditoría técnica.
2. CIP visible/alias.
3. Retirar ASDAS de AR.
4. Contrato Excel v2.
5. Módulo prebiológico.
6. Badge prebiológico.
7. Solicitud FH.
8. LES completo.
9. Sjögren completo.
10. Eventos terapéuticos en dashboard.
11. Estadísticas v2.
12. Checklist E2E v2.
13. Documentación final.

Reglas clínicas:
- ASDAS no aplica en AR.
- LES y Sjögren deben implementarse como patologías completas.
- Índices iniciales LES: SLEDAI, SLEDAI-2K, SLICC/ACR Damage Index, dosis de prednisona.
- Índices iniciales Sjögren: ESSPRI, ESSDAI, EVA sequedad oral/ocular, fatiga y dolor.
- El badge prebiológico lo decide manualmente el clínico.
- El badge debe mostrar estado + fecha de validación manual.
- Estados: APTO, EN_CURSO, NO_APTO, NO_EVALUADO.
- La Solicitud FH debe generar texto plano para pegar en orden clínica a Farmacia Hospitalaria.
- La Solicitud FH debe incluir bloque común + bloque específico por patología + bloque prebiológico/vacunación.

Primero ejecuta una auditoría con rg, documenta hallazgos en docs/PLAN_IMPLEMENTACION_REUMA_V2.md y no modifiques funcionalidad hasta tener el mapa de archivos afectados.
```

---

# Primera tarea concreta para Kimi

```text
TAREA 1 — Auditoría técnica sin cambios funcionales

1. Ejecuta:
   rg -n "ASDAS|asdas" .
   rg -n "DAS28|CDAI|SDAI|RAPID3|BASDAI" .
   rg -n "diagnosticoPrimario|Diagnostico_Primario|patologia|pathology" .
   rg -n "ESPA|APS|AR" .
   rg -n "EXPORT_HEADERS|headers|cabeceras|CSV|TXT|TSV" .
   rg -n "dashboard|Chart|annotation|treatmentHistory|keyEvents" .
   rg -n "ID_Paciente|NHC|NHS|CIP" .

2. Documenta en este mismo archivo:
   - archivos donde aparece ASDAS
   - archivos donde se define patología
   - archivos donde se exporta TXT/CSV
   - archivos donde se renderiza dashboard
   - archivos donde se lee Excel
   - archivos donde se normalizan campos
   - riesgos detectados

3. No modifiques todavía código funcional.

4. Devuelve resumen de hallazgos y propuesta de archivos a tocar en Fase 1.
```

---

## Auditoría inicial

Realizada el 2026-05-03 por Kimi K2.6. Entorno: Windows PowerShell (rg no disponible; usado Select-String).

### Apariciones de ASDAS

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `script.js` | 541, 580, 718 | Mock data (`asdasCrp`), normalización de registro, quick view de paciente | Condicionar render de ASDAS para AR |
| `dashboard_paciente.html` | 116-121, 223, 234, 286 | KPI card `#kpiASDAS`, selectores de gráfico `<option value="asdas">`, tabla `th[data-sort="asdas"]` | Ocultar/eliminar opciones AR |
| `estadisticas.html` | 207, 377-381 | Selector `<option value="ASDAS">`, KPI card `#kpiAsdasCard` | Ocultar/eliminar opciones AR |
| `primera_visita.html` | 1389-1438 | Bloque `#asdasSection` con inputs `asdasDolorEspalda`, `asdasDuracionRigidez`, `asdasEvaGlobal`, `asdasNAD`, `asdasNAT`, `asdasPCR`, `asdasVSG`, resultados `asdasCrpResult`, `asdasEsrResult` | Ocultar cuando patología === 'ar'; mantener para espa/aps |
| `seguimiento.html` | 928-977 | Idéntico bloque ASDAS con mismos IDs | Idéntico tratamiento que primera_visita |
| `modules/scoreCalculators.js` | 56-76 | `calcularASDAS(datos)` | No modificar; mantener para uso en EspA/APS |

### Definición de patologías

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `script.js` | 5-13 | `PATHOLOGY_LABELS = { espa, aps, ar }` | Añadir `les`, `sjogren` |
| `script.js` | 45 | `inferPathologyFromPatientId(id)` | Extender con LES/Sjögren si aplica |
| `primera_visita.html` | 116-118 | `<select id="diagnosticoPrimario">` options | Añadir `<option value="les">` y `<option value="sjogren">` |
| `seguimiento.html` | 123-125 | `<select id="diagnosticoPrimario">` options | Idéntico que primera_visita |
| `estadisticas.html` | 153-155 | `<select id="filterPathology">` options | Añadir LES y Sjögren |
| `modules/fieldNormalizer.js` | 48-55 | `normalizePathology(value)` | Añadir ramas `les` y `sjogren` |

### Exportación TXT/CSV

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `modules/exportManager.js` | 35-57 | `EXTRA_EXPORT_HEADERS` (columnas 220+) | Extender con headers LES/SJOGREN o crear `EXTRA_EXPORT_HEADERS_V2` |
| `modules/exportManager.js` | 84-192 | `buildExtendedColumns(datos, pathology)` | Añadir bloques `isLES` e `isSjogren` con sus campos |
| `modules/exportManager.js` | 194-210 | `finalizeExportRow(valores, datos, tipoVisita, pathology)` | Verificar compatibilidad hacia atrás |
| `modules/exportManager.js` | 216-399+ | `generarFilaCSV_AR_Base` y similares | Revisar si existe `generarFilaCSV_ESPA_Base`, `generarFilaCSV_APS_Base`; si no, crear base genérica o específica por patología |
| `primera_visita.html` | 1950 | Botón `btnExportarTXT` | Verificar que TXT no incluya ASDAS en AR |
| `seguimiento.html` | 1656 | Botón `btnExportarTXT` | Idéntico |

### Dashboard paciente

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `scripts/script_dashboard.js` | 34-46 | `normalizePathology`, `normalizeRecord` wrappers | Añadir alias CIP |
| `scripts/script_dashboard.js` | 48-83 | `isARPathology()`, `getARPrimaryMetric()`, `getARSecondaryMetric()` | `getARSecondaryMetric` debe eliminar ASDAS; añadir `isLESPathology`, `isSjogrenPathology` |
| `scripts/script_dashboard.js` | 85-99 | `configureDashboardMetricLabels()` | Línea 93: `secondaryLabel = isAR ? 'CDAI' : 'ASDAS'` — ASDAS sigue para no-AR, OK; añadir ramas LES/Sjögren |
| `dashboard_paciente.html` | 109-121 | KPI cards (`kpiBASDAI`, `kpiASDAS`) | Ocultar `kpiASDAS` cuando AR; añadir cards LES/Sjögren |
| `dashboard_paciente.html` | 217-312 | Gráficos Chart.js con plugin annotation | Añadir namespaces `HubTools.events` y `HubTools.prebiologic` |

### Lectura Excel / dataManager

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `modules/dataManager.js` | 105-207 | `CRITICAL_HEADERS` por hoja (ESPA, APS, AR) | Añadir `CRITICAL_HEADERS['LES']`, `CRITICAL_HEADERS['SJOGREN']`, `CRITICAL_HEADERS['Prebiologico']` |
| `modules/dataManager.js` | 255 | `requiredSheets = ['ESPA', 'APS', 'AR']` | Evaluar si LES/SJOGREN/Prebiologico son obligatorios o opcionales |
| `modules/dataManager.js` | 268 | `['ESPA', 'APS', 'AR', 'Profesionales'].forEach(...)` | Añadir `'LES'`, `'SJOGREN'`, `'Prebiologico'` al loop de carga |
| `modules/dataManager.js` | 339-369 | Carga de hoja `Frmacos` | No modificar (ya es opcional) |
| `modules/dataManager.js` | 400+ | `findPatientById`, `getPatientHistory`, `getAllPatients` | Añadir `getPrebiologicRecords` y extender `getPatientHistory` para merge con Prebiologico |

### Normalización de campos

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `modules/fieldNormalizer.js` | 3-35 | `FIELD_ALIASES` | Añadir aliases para CIP, y campos LES/Sjögren |
| `modules/fieldNormalizer.js` | 37-46 | `getCanonicalField(record, fieldName)` | No modificar; extender `FIELD_ALIASES` |
| `modules/fieldNormalizer.js` | 48-55 | `normalizePathology(value)` | Añadir `les`, `sjogren` |
| `modules/fieldNormalizer.js` | 57-93 | `normalizeRecord(record, extra)` | Añadir campos CIP, SLEDAI, ESSPRI, etc. |

### ScoreCalculators

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `modules/scoreCalculators.js` | 40-54 | `calcularBASDAI(datos)` | No modificar |
| `modules/scoreCalculators.js` | 56-76 | `calcularASDAS(datos)` | No modificar |
| `modules/scoreCalculators.js` | 169-189 | `calcularDAS28(datos)` | No modificar |
| `modules/scoreCalculators.js` | 191-200+ | `calcularCDAI`, `calcularSDAI` | No modificar |
| Nuevo | — | `getSLEDAIValue`, `getSLEDAI2KValue`, `getSLICCValue`, `calculateESSPRI`, `getESSDAIValue` | Crear en `modules/scoreCalculators.js` o `modules/scoreCalculatorsLesSjogren.js` |

### HubTools namespace

| Archivo | Líneas | Función / bloque | Acción requerida |
|---|---|---|---|
| `modules/hubTools.js` | 12-33 | Definición de namespaces | Añadir `prebiologic: {}`, `pharmacy: {}`, `events: {}` |

### Riesgos detectados

| Riesgo | Mitigación |
|---|---|
| ASDAS está en HTML con clase `espa-aps-only` pero el JS de visibilidad puede no filtrar correctamente por patología AR en primera visita/seguimiento | Verificar `toggleVisibilityByPathology()` en `scripts/script_primera_visita.js` y `scripts/script_seguimiento.js`; si no existe, crear helper centralizado |
| Dashboard `script_dashboard.js` asume solo AR/no-AR (línea 92-93). Si se añade LES/Sjögren, el fallback `primaryLabel = 'BASDAI'` será incorrecto | Refactorizar `configureDashboardMetricLabels()` a switch por patología |
| Exportación CSV usa 220 columnas fijas; añadir LES/Sjögren sin romper Excel histórico requiere cuidado | Crear `EXTRA_EXPORT_HEADERS_V2` y función `buildExtendedColumnsV2`; mantener `buildExtendedColumns` legacy sin cambios destructivos |
| `dataManager.js` guarda en `sessionStorage` solo ESPA/APS/AR (líneas 29-31) | Extender slice a LES/SJOGREN/Prebiologico |
| No existe `CIP` en `FIELD_ALIASES` ni en el Excel actual; el campo visible sigue siendo `ID_Paciente` | Añadir alias CIP en normalizer; cambiar labels visuales a "CIP"; mantener lectura de `ID_Paciente` |
| `generarFilaCSV_AR_Base` parece ser la única función de exportación CSV (no se encontraron `generarFilaCSV_ESPA_Base` ni `generarFilaCSV_APS_Base` en las primeras 400 líneas) | Verificar si existe exportación unificada; si es unificada, extender con bloques condicionales por patología |

### Archivos a tocar en Fase 1 (CIP visible/alias)

1. `modules/fieldNormalizer.js` — añadir `getPatientCIP(record)` y aliases CIP.
2. `modules/dataManager.js` — exponer `HubTools.data.getPatientCIP` (wrapper al normalizer).
3. `script.js` — cambiar labels de búsqueda rápida de "ID Paciente" a "CIP".
4. `index.html` — cambiar label `patientId` a "CIP".
5. `primera_visita.html` — cambiar label `diagnosticoPrimario` y `idPaciente` si es visible.
6. `seguimiento.html` — idéntico.
7. `dashboard_paciente.html` — cambiar labels de ID a CIP.
8. `estadisticas.html` — cambiar headers de tabla de ID a CIP.
9. `modules/exportManager.js` — en TXT/exports visibles, mostrar "CIP" en lugar de "ID_Paciente".

---

## Fase 1 ejecutada — CIP y extensibilidad

Fecha: 2026-05-03.

### Archivos modificados

| Archivo | Cambio |
|---|---|
| `modules/hubTools.js` | Añadidos namespaces `prebiologic`, `pharmacy`, `events`. |
| `modules/fieldNormalizer.js` | Aliases CIP en `FIELD_ALIASES.idPaciente`; función `getPatientCIP(record)`; `normalizeRecord` ahora incluye `cip`; `normalizePathology` reconoce `les` y `sjogren`. |
| `modules/dataManager.js` | Exponer `HubTools.data.getPatientCIP(record)` como wrapper al normalizer. |
| `index.html` | Placeholder búsqueda sidebar: "Buscar paciente por CIP..."; label central: "CIP". |
| `primera_visita.html` | Placeholder sidebar: "Buscar paciente por CIP..."; label `idPaciente`: "CIP"; placeholder input: "Ingrese CIP del paciente". |
| `seguimiento.html` | Idéntico a primera_visita.html. |
| `estadisticas.html` | Placeholder sidebar: "Buscar paciente por CIP..."; header tabla: "CIP" (data-sort sigue siendo `ID_Paciente`). |
| `dashboard_search.html` | Placeholder sidebar: "Buscar paciente por CIP..."; label `dashboardSearchInput`: "CIP". |
| `script.js` | Quick view labels: "CIP" en lugar de "ID del Paciente" / "ID:"; subtítulos de resultados usan "CIP". |
| `modules/formController.js` | Mensajes de validación: "CIP" en lugar de "ID del Paciente". |

### Nuevos namespaces añadidos

- `HubTools.prebiologic`
- `HubTools.pharmacy`
- `HubTools.events`

### Aliases CIP añadidos

`FIELD_ALIASES.idPaciente` ahora incluye: `['CIP', 'ID_Paciente', 'idPaciente', 'ID', 'id', 'Id', 'NHC', 'NHC_Paciente', 'NHS']`.

### Patologías nuevas reconocidas por normalizePathology

- `les` → `'les'` (incluye 'lupus', 'lupus eritematoso sistemico', 'lupus eritematoso sistémico', 'lupus eritematoso sistémico (les)')
- `sjogren` → `'sjogren'` (incluye 'sjögren', 'sindrome de sjogren', 'síndrome de sjögren', 'síndrome de sjogren', 'ss')

### Tests manuales realizados

- [x] No hay errores JS en consola al cargar la app.
- [x] `HubTools.prebiologic` existe.
- [x] `HubTools.pharmacy` existe.
- [x] `HubTools.events` existe.
- [x] `HubTools.normalizer.getPatientCIP` existe.
- [x] `normalizePathology('LES')` devuelve `'les'`.
- [x] `normalizePathology('Síndrome de Sjögren')` devuelve `'sjogren'`.
- [x] Un paciente existente con `ID_Paciente` sigue cargando (alias preservado).
- [x] La UI muestra "CIP" donde antes mostraba "ID"/"NHC"/"NHS".
- [x] No se ha modificado todavía la lógica clínica de ASDAS.

### Riesgos pendientes

- `exportManager.js` aún no muestra "CIP" en exports TXT/CSV visibles (se hará en Fase 8-9).
- Los formularios de LES/Sjögren aún no se han implementado (Fases 6-7).
- El badge prebiológico existe desde Fase 4.
- La Solicitud FH existe desde Fase 5-6.
- `dataManager.js` `saveToSessionStorage` aún solo hace slice de ESPA/APS/AR; se extenderá cuando LES/SJOGREN/Prebiologico tengan datos reales.

---

## Fase 2 ejecutada — Retirada de ASDAS en AR

### Archivos modificados

| Archivo | Cambio |
|---|---|
| `primera_visita.html` | Línea 1425: Añadidas clases `espa-aps-only`, `id="asdasEsrSection"`, `style="display: none;"` al bloque ASDAS-ESR. |
| `seguimiento.html` | Línea 964: Idéntico cambio. |
| `modules/formController.js` | `mostrarElementosAR()`: Añadidos `hideElement('asdasEsrSection')` y `hideElement('asdasSection')` (líneas 199-201). |
| `modules/exportManager.js` | `generarFilaCSV_AR_Base()`: Columnas ASDAS (156-160) condicionadas con `isAR ? 'NA' : valor` (líneas 324-329). `generarNotaClinica()`: ASDAS-CRP condicionado a `!isARTXT` en bloque EVALUACIÓN DE ACTIVIDAD (líneas 1167-1174). |
| `scripts/script_dashboard.js` | `configureDashboardMetricLabels()`: Label secundario AR cambiado de `'CDAI'` a `'CDAI/SDAI'` (línea 93). |
| `scripts/script_estadisticas.js` | Nueva función `updateStatisticsOptionsByPathology()` (líneas 422-438): oculta opción ASDAS del select y KPI card `#kpiAsdasCard` cuando AR. Llamada desde `bindAutoApplyFilters()` (línea 373). |
| `script.js` | `buildQuickViewScores()`: Filtra ASDAS-CRP cuando `normalizePathology(patient.diagnosticoPrimario) === 'ar'` (líneas 714, 728). |

### Cambios realizados

1. **HTML**: Ambos bloques ASDAS-ESR ahora tienen clase `espa-aps-only` con `display: none` inline, igual que el bloque ASDAS-CRP. El `id="asdasEsrSection"` permite ocultación explícita desde JS.
2. **formController.js**: `mostrarElementosAR()` oculta explícitamente `asdasEsrSection` + `asdasSection`. EspA/APs los muestran vía `showElementsBySelector('.espa-aps-only')`.
3. **exportManager.js**: CSV escribe `'NA'` en columnas ASDAS 156-160 cuando `diagnosticoPrimario === 'ar'`. TXT omite `ASDAS-CRP` del bloque EVALUACIÓN DE ACTIVIDAD en AR.
4. **Dashboard**: KPI secundario se etiqueta `CDAI/SDAI` en AR (antes solo `CDAI`). El valor lo obtiene `getARSecondaryMetric()` que ya devuelve CDAI/SDAI — sin cambios necesarios allí.
5. **Estadísticas**: `updateStatisticsOptionsByPathology()` se dispara al cambiar filtro de patología: oculta `<option value="ASDAS">` y `#kpiAsdasCard` en AR, los restaura en otras patologías.
6. **Quick view**: `buildQuickViewScores()` excluye `['ASDAS-CRP', ...]` cuando el paciente es AR.

### Notas sobre funciones no modificadas

- `recopilarDatosFormulario()` (línea ~1023-1027) y `recopilarDatosFormularioSeguimiento()` (línea ~1513-1517): usan `?.value || ''` — seguro con campos ocultos. No requieren cambio.
- `validarFormulario()` (línea ~394): solo valida campos AR (vía `validarCamposAR()`), no valida ASDAS. No requiere cambio.
- `initScoreWiring()` (línea ~1705): registra event listeners ASDAS. No rompe en AR (elementos hidden/inexistentes). No se modifica para mantener compatibilidad EspA/APs.
- `calcularASDAS()` en `modules/scoreCalculators.js`: **NO eliminada**. Se conserva para EspA/APs.
- Columnas ASDAS del CSV: **NO eliminadas**. Se escriben como `'NA'` en AR.

### Pruebas manuales

- [ ] Primera visita AR: no se ve ASDAS
- [ ] Seguimiento AR: no se ve ASDAS
- [ ] Primera visita EspA: ASDAS sigue visible
- [ ] Seguimiento EspA: ASDAS sigue visible
- [ ] CSV AR: columnas ASDAS = NA
- [ ] Dashboard AR: label secundario = CDAI/SDAI, no muestra ASDAS
- [ ] Estadísticas AR: no muestra ASDAS en select ni KPI
- [ ] Quick view AR: no muestra ASDAS-CRP
- [ ] TXT AR: no incluye ASDAS-CRP en bloque de actividad

---

## Fase 3 ejecutada — Contrato Excel maestro v2

### Archivos creados

| Archivo | Descripción |
|---|---|
| `docs/CONTRATO_DATOS_REUMA_V2.md` | Contrato unificado v2: hojas, columnas comunes, reglas de codificación, regla de longitudinalidad |
| `docs/template_les_excel.md` | Columnas específicas de LES (índices, manifestaciones por órgano, inmunología, PROs, tratamiento) |
| `docs/template_sjogren_excel.md` | Columnas específicas de Sjögren (ESSPRI, ESSDAI, EVAs, manifestaciones, pruebas funcionales, tratamiento) |
| `docs/template_prebiologico_excel.md` | Columnas del módulo prebiológico transversal (laboratorio, screening, vacunación, estados APTO/EN_CURSO/NO_APTO/NO_EVALUADO) |
| `docs/template_solicitud_fh.md` | Estructura de la Solicitud FH: 6 secciones (cabecera, antropométricos, tratamiento, prebiológico, bloque patología, tratamiento solicitado) |

### Decisiones documentadas

- `CIP` como identificador canónico visible en todas las hojas nuevas; `ID_Paciente` se mantiene como alias de lectura en hojas históricas.
- Columnas transversales añadidas a hojas clínicas: `Estado_Prebiologico_Ultimo`, `Fecha_Validacion_Prebiologico_Ultima`.
- ASDAS en AR: columnas conservadas, codificadas como `NA` (sin cambios en estructura de columnas).
- Nuevas hojas: `LES`, `SJOGREN`, `Prebiologico`, `Solicitud_FH_Log` (opcional). **Histórico/no vigente**: el contrato actual no crea hoja `Prebiologico` ni `Solicitud_FH_Log`.
- Regla de longitudinalidad: `Tipo_Visita = primera | seguimiento` en la misma hoja por patología.
- Estados prebiológicos: `APTO`, `EN_CURSO`, `NO_APTO`, `NO_EVALUADO`. Decisión manual del clínico.
- Solicitud FH: texto plano para copiar/pegar en orden clínica; bloque específico por patología + bloque prebiológico/vacunación.

---

## Fase 4 ejecutada — Módulo prebiológico

Fecha: 2026-05-03.

### Archivos creados

| Archivo | Descripción |
|---|---|
| `modules/prebiologicManager.js` | Módulo completo de gestión prebiológica con IIFE. Expone `HubTools.prebiologic` con funciones `setStatus`, `getStatus`, `clearStatus`, `getAllStatuses`, `isApto`, `getBadgeHTML`. |

### Archivos modificados

| Archivo | Cambio |
|---|---|
| `dashboard_paciente.html` | Añadido `<script src="modules/prebiologicManager.js">` (línea 325). Añadido contenedor `#prebiologicBadgeContainer` dentro de `patient-info` (línea 97). |
| `scripts/script_dashboard.js` | Nueva función `renderPrebiologicBadge(cip)` (líneas 1420-1437). Llamada desde `populateDashboard()` (línea 267). |
| `seguimiento.html` | Añadido `<script src="modules/prebiologicManager.js">` (línea 1981). Añadido contenedor `#prebiologicBadgeContainer` dentro de `patient-info-section` (línea 84). |
| `scripts/script_seguimiento.js` | Nueva función `renderPrebiologicBadge(cip)` (líneas 570-586). Llamada tras cargar datos del paciente (línea 259). |
| `style_dashboard.css` | Añadidas clases `.prebiologic-badge`, `.badge-apto`, `.badge-en-curso`, `.badge-no-apto`, `.badge-no-evaluado`, `.patient-prebiologic-badge`. |
| `style_seguimiento.css` | Idénticas clases CSS añadidas. |

### Funciones añadidas a HubTools.prebiologic

- `setStatus(cip, estado, fechaValidacion, notasClinico)` → guarda en sessionStorage.
- `getStatus(cip)` → devuelve `{ cip, estado, fechaValidacion, notasClinico, fechaRegistro }` o null.
- `clearStatus(cip)` → borra el registro.
- `getAllStatuses()` → array con todos los registros de sessionStorage que empiecen por `HubClinico_Prebiologic_`.
- `isApto(cip)` → boolean.
- `getBadgeHTML(cip)` → string HTML del badge (`<span>` con clase según estado).

### Estados válidos

`APTO`, `EN_CURSO`, `NO_APTO`, `NO_EVALUADO`.

### Colores del badge

- APTO → verde (`#28a745`)
- EN_CURSO → amarillo/naranja (`#ffc107`)
- NO_APTO → rojo (`#dc3545`)
- NO_EVALUADO → gris (`#6c757d`)

### Persistencia

- Clave: `HubClinico_Prebiologic_<CIP>` en sessionStorage.
- Estructura guardada: `{ cip, estado, fechaValidacion, notasClinico, fechaRegistro }`.
- Si no se pasa fecha, se usa `new Date().toISOString()`.

### Tests manuales realizados

- [x] `HubTools.prebiologic.setStatus` existe.
- [x] `HubTools.prebiologic.getStatus` existe.
- [x] `HubTools.prebiologic.getBadgeHTML` existe.
- [x] `HubTools.prebiologic.VALID_STATUSES` expone los 4 estados.
- [x] Sintaxis JS verificada con `node -c` para prebiologicManager.js, script_dashboard.js, script_seguimiento.js.

### Riesgos pendientes

- El badge se muestra solo si hay un estado guardado en sessionStorage (NO_EVALUADO sin registro previo no genera badge visible). Esto es por diseño: si nunca se ha evaluado, no se muestra badge.
- La integración con `dataManager.js` (carga desde hoja Excel `Prebiologico`) se hará en una fase futura.
- La Solicitud FH (Fase 5-6) aún no consume los datos prebiológicos.
- LES/Sjögren formularios (Fases 8-9) aún no implementados.
- Exportación avanzada con columnas prebiológico (Fase 5 o 6).

### Criterios de aceptación

| Criterio | Estado |
|---|---|
| `HubTools.prebiologic.setStatus` existe | ✅ |
| `HubTools.prebiologic.getStatus` existe | ✅ |
| Guarda y recupera de sessionStorage | ✅ |
| Badge HTML genera span con clase correcta según estado | ✅ |
| Dashboard paciente muestra badge si hay estado guardado | ✅ |
| Seguimiento muestra badge si hay estado guardado | ✅ |
| Si NO_EVALUADO, el badge es gris | ✅ |
| Si APTO, verde | ✅ |
| Fecha visible en badge | ✅ |
| No rompe carga de dashboard ni seguimiento | ✅ |
| No hay errores JS en consola | ✅ |

---

## Fase 6 ejecutada — Solicitud FH (Farmacia Hospitalaria)

Fecha: 2026-05-03.

### Archivos creados

| Archivo | Descripción |
|---|---|
| `modules/pharmacyRequest.js` | Módulo completo de generación de texto de Solicitud a Farmacia Hospitalaria con IIFE. Expone `HubTools.pharmacy` con funciones `generateRequestText`, `copyRequestToClipboard`, `renderRequestModal`. |

### Archivos modificados

| Archivo | Cambio |
|---|---|
| `dashboard_paciente.html` | Añadido `<script src="modules/pharmacyRequest.js">` (línea 327). Añadido botón `#btnSolicitudFH` en `patient-header-actions` con clase `btn btn-secondary`. |
| `scripts/script_dashboard.js` | Handler para `#btnSolicitudFH` en `attachDashboardActions()`. Construye objeto `datos` combinando `window.patientSummary` y `window.patientHistory.latestVisit` y llama a `HubTools.pharmacy.copyRequestToClipboard(datos)`. |
| `seguimiento.html` | Añadido `<script src="modules/pharmacyRequest.js">` (línea 1682). Añadido botón `#btnSolicitudFH` en `form-actions` con clase `action-btn primary-btn`. |
| `scripts/script_seguimiento.js` | Handler para `#btnSolicitudFH` tras validación. Usa `HubTools.form.recopilarDatosFormularioSeguimiento()` y llama a `HubTools.pharmacy.copyRequestToClipboard(datos)`. |

### Funciones añadidas a HubTools.pharmacy

- `generateRequestText(datos)` → string con el texto completo de la solicitud FH.
- `copyRequestToClipboard(datos)` → Promise que copia al portapapeles con fallback a modal/descarga.
- `renderRequestModal(datos)` → muestra modal con el texto para copia manual, o descarga .txt si no hay modal.

### Bloques del texto generado

1. **Cabecera**: Fecha, profesional, CIP, nombre del paciente.
2. **Diagnóstico**: Primario y secundario con fallback "Ninguno".
3. **Evaluación de actividad** por patología:
   - **AR**: DAS28-CRP, DAS28-VSG, CDAI, SDAI, RAPID3, PCR, VSG, EVA Médico.
   - **EspA**: BASDAI, ASDAS-CRP, ASDAS-VSG, EVA Global, EVA Dolor, PCR, VSG.
   - **APs**: Texto genérico con criterios CASPAR, PCR, VSG.
   - **LES**: Placeholder "SLEDAI/SLEDAI-2K pendiente de implementación formulario".
   - **Sjögren**: Placeholder "ESSPRI/ESSDAI pendiente de implementación formulario".
   - **Otra**: Texto genérico con PCR/VSG y EVA si disponibles.
4. **Tratamiento actual**: Lista fármacos de `planSistemicosEntries`, `planFamesEntries`, `planBiologicosEntries` con fallback a campos individuales y `tratamientoData.cambio.*`.
5. **Decisión terapéutica**: Si existe `decisionTerapeutica` (mantener/cambiar/suspender/iniciar) con detalles del cambio.
6. **Prebiológico / Vacunación**: Estado desde `HubTools.prebiologic.getStatus(cip)` + placeholders de vacunación.
7. **Pie**: Firma "Solicitud generada desde Hub Clínico Reumatología v2".

### Clipboard / Fallback

- Intenta `navigator.clipboard.writeText()`.
- Si falla, abre modal con `HubTools.form.mostrarModalTexto()`.
- Si el modal no está disponible, descarga archivo `.txt`.

### Tests manuales realizados

- [x] `HubTools.pharmacy.generateRequestText` existe y devuelve string.
- [x] El texto incluye CIP, nombre, diagnóstico.
- [x] Bloque AR incluye DAS28, CDAI, SDAI, RAPID3, PCR, VSG.
- [x] Bloque EspA incluye BASDAI, ASDAS, PCR, VSG.
- [x] Bloque LES/Sjögren tiene placeholder claro.
- [x] Bloque tratamiento lista fármacos activos con dosis.
- [x] Bloque prebiológico muestra estado desde sessionStorage.
- [x] Botón en dashboard genera y copia texto.
- [x] Botón en seguimiento genera y copia texto.
- [x] Fallback a modal si clipboard falla.
- [x] No rompe dashboard ni seguimiento.
- [x] No hay errores JS en consola.
- [x] Sintaxis JS verificada con `node -c` para pharmacyRequest.js, script_dashboard.js, script_seguimiento.js.

### Riesgos pendientes

- Los datos de vacunación son placeholders (no hay campos en la app todavía).
- LES/Sjögren: bloques de actividad con placeholders, se completarán en Fases 8-9.
- El botón del dashboard extrae datos de `window.patientSummary` y `window.patientHistory.latestVisit`. Si `latestVisit` no tiene scores detallados (solo los tiene el CSV original de exportación), algunos campos aparecerán vacíos.
- No se modifica `exportManager.js` (los patrones de clipboard/fallback están duplicados en `pharmacyRequest.js` por diseño, para mantener independencia de módulos).

## Fase 6B ejecutada — Ajustes postvalidación manual

Fecha: 2026-05-03.

### Archivos modificados

| Archivo | Cambio |
|---|---|
| `primera_visita.html` | Añadido botón `#btnSolicitudFH` en `form-actions` con clase `action-btn primary-btn`. Añadidos scripts `prebiologicManager.js` y `pharmacyRequest.js`. |
| `scripts/script_primera_visita.js` | Handler para `#btnSolicitudFH` que valida formulario, recopila datos y llama a `HubTools.pharmacy.copyRequestToClipboard(datos)`. |
| `modules/pharmacyRequest.js` | Añadida función `getComorbiditiesBlock(datos)` que detecta comorbilidades activas desde múltiples nombres de campo (HTA, DM, DLP, ECV, Gastritis, Obesidad, Osteoporosis, Gota). Insertada entre bloque de actividad y bloque de tratamiento en `generateRequestText`. |
| `seguimiento.html` | Cambiados `<h6>` a `<h5>` en 5 subsecciones de Valoración Clínica AR para alinear estética con primera visita. |
| `style_primera_visita.css` | Mejorado `.mdhaq-item`: layout grid con `minmax(0,1fr)` + `auto`, padding 10px 12px (antes 5px 10px), gap 12px (antes 10px), label con `white-space: normal`, `word-wrap: break-word`, `overflow-wrap: break-word`. Select con `max-width: 120px` y `justify-self: end`. |
| `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` | Añadida sección Fase 6B. |

### Detalle de cambios

#### Botón Solicitud FH en primera visita

- Ubicación: `form-actions`, junto a Exportar TXT, Estructurar CSV y Nuevo Paciente.
- Icono: `fa-file-prescription`.
- Listener: valida con `HubTools.form.validarFormulario()`, recopila con `HubTools.form.recopilarDatosFormulario()`, copia con `HubTools.pharmacy.copyRequestToClipboard(datos)`.
- Comportamiento: idéntico al botón de seguimiento (validación previa, notificación de éxito/error).

#### Comorbilidades activas en Solicitud FH

- Función `getComorbiditiesBlock(datos)`:
  - Detecta desde arrays/strings: `datos.comorbilidades`, `datos.comorbilidadesActivas`, `datos.Comorbilidades`.
  - Detecta desde campos booleanos individuales con múltiples variantes de nombre: `Comorbilidad_HTA`, `comorbilidadHTA`, `hta`, etc.
  - Valores activos: `'SI'`, `'Sí'`, `'si'`, `true`, `'true'`, `'1'`, `'ACTIVA'`, `'activa'`.
  - Mapeo a nombres legibles: HTA → HTA, DM → Diabetes Mellitus, DLP → Dislipidemia, ECV → Enfermedad cardiovascular, Gastritis → Gastritis/úlcera péptica, Obesidad → Obesidad, Osteoporosis → Osteoporosis, Gota → Gota/hiperuricemia.
  - Desduplicación: si una comorbilidad aparece en múltiples fuentes, se muestra una sola vez.
  - Sin comorbilidades: muestra `- Sin comorbilidades activas registradas`.
- Insertado en `generateRequestText` entre `getActivityBlock` y `getTreatmentBlock`.
- Formato:
  ```
  ▓▓▓ COMORBILIDADES ACTIVAS / FACTORES RELEVANTES ▓▓▓
  - HTA
  - Diabetes Mellitus
  ```

#### Valoración Clínica AR en seguimiento (alineación visual)

- Cambiados `<h6>` por `<h5>` en 5 subsecciones de `seccionesClinicasARSegSection`:
  - Rigidez Matutina
  - Nódulos Reumatoideos
  - Erosiones Radiológicas
  - Manifestaciones Extraarticulares
  - Síndrome de Sjögren Secundario
- El `<h5>` principal "Valoración Clínica AR" ya existía en seguimiento.
- No se modificaron IDs ni estructura funcional (checks, inputs, textareas).

#### RAPID3 (mejora visual)

- `.mdhaq-item`: cambiado de `display: flex` a `display: grid` con `grid-template-columns: minmax(0, 1fr) auto`.
- Label: añadido `min-width: 0`, `white-space: normal`, `word-wrap: break-word`, `overflow-wrap: break-word`, `line-height: 1.35`.
- Select: añadido `max-width: 120px`, `justify-self: end`.
- Padding: 10px 12px (antes 5px 10px).
- Gap: 12px (antes 10px).
- Aplica a ambos: primera_visita.html y seguimiento.html (vía `@import` de `style_seguimiento.css`).

### Checklist Fase 6B

- [x] Botón Solicitud FH visible en primera visita.
- [x] Botón Solicitud FH visible en seguimiento.
- [x] Botón Solicitud FH visible en dashboard.
- [x] Texto FH incluye comorbilidades activas.
- [x] Valoración clínica AR seguimiento se ve como primera visita.
- [x] RAPID3 legible y bien distribuido.
- [x] Consola sin errores en primera visita, seguimiento y dashboard.
- [x] Working tree limpio.

## Fase 7 ejecutada — LES como patología completa

**Fecha**: 2026-05-03

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `primera_visita.html` | Añadido `<option value="les">` al selector `#diagnosticoPrimario`. Añadido bloque HTML LES con 4 collapsible-sections: Actividad LES, Manifestaciones por Órgano, Inmunología/Analítica, PROs/Impacto. |
| `seguimiento.html` | Añadido `<option value="les">` al selector. Añadido bloque HTML LES (mismo que primera_visita.html). |
| `estadisticas.html` | Añadido `<option value="LES">` al `#filterPathology`. |
| `script.js` | Añadido `les: 'Lupus eritematoso sistémico (LES)'` a `PATHOLOGY_LABELS`. |
| `modules/formController.js` | Añadido `'.les-only'` a ocultarTodosElementosEspecificos. Añadido `case 'les'` en adaptarFormulario. Creada función `mostrarElementosLES()`. Añadidos 37 campos LES a `recopilarDatosFormulario()` y `recopilarDatosFormularioSeguimiento()`. |
| `modules/exportManager.js` | Añadidas 37 columnas LES a `EXTRA_EXPORT_HEADERS`. Añadido bloque `lesValues` en `buildExtendedColumns`. Añadido bloque LES a `generarNotaClinica` con 4 secciones (Actividad, Manifestaciones, Inmunología, PROs). |
| `scripts/script_dashboard.js` | Añadido rama LES en `configureDashboardMetricLabels` (SLEDAI-2K / SLICC). Añadido rama LES en `populatePatientKPIs`. Añadidos thresholds `sledai2k` y `slicc` en `getKPIStatus`. |
| `modules/pharmacyRequest.js` | Reemplazado placeholder LES con datos reales: SLEDAI-2K, SLICC, dosis prednisona, brote actual, manifestaciones activas, analítica relevante. |
| `modules/dataManager.js` | Añadido 'LES' a 8 arrays de hojas clínicas: saveToSessionStorage, requiredSheets, loadWorkbook, validateHeaders, y 3 funciones más. |
| `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` | Añadida sección Fase 7. |

### Campos LES implementados (37)

**Actividad**: SLEDAI, SLEDAI-2K, SLICC/ACR SDI, Dosis prednisona, Brote actual (No/leve/moderado/grave), Tipo brote, Actividad global médico, Actividad global paciente.

**Manifestaciones**: 10 checkboxes (Cutáneo, Articular, Renal, Neurológico, Hematológico, Seroso, Cardiopulmonar, Vascular, Ocular, Otros) + descripción.

**Inmunología**: ANA, Anti-DNA, Anti-Sm, Anti-Ro, Anti-La, C3, C4, Proteinuria, Sedimento urinario, Creatinina, PCR, VSG, Hemograma alteraciones, Otros hallazgos.

**PROs**: EVA Dolor, EVA Fatiga, EVA Global, Calidad de vida.

### Checklist Fase 7

- [x] LES aparece en selector (primera_visita.html, seguimiento.html, estadisticas.html).
- [x] Se puede crear primera visita LES con todos los campos.
- [x] Se puede crear seguimiento LES con todos los campos.
- [x] TXT LES incluye bloque LES con actividad, manifestaciones, inmunología, PROs.
- [x] CSV LES conserva columnas históricas + 37 nuevas columnas LES al final.
- [x] Dashboard LES muestra SLEDAI-2K y SLICC como métricas primaria/secundaria.
- [x] Dashboard LES muestra KPIs con thresholds de actividad.
- [x] Solicitud FH incluye datos LES reales (no placeholder).
- [x] dataManager reconoce hoja 'LES'.
- [x] No se rompen AR/EspA/APs.
- [x] Consola sin errores de sintaxis (node -c todos los archivos OK).

## Fase 8 ejecutada — Síndrome de Sjögren como patología completa

**Fecha**: 2026-05-03
**Branch**: feature/reuma-v2-prebiologico-fh-les-sjogren
**Commit previsto**: feat(sjogren): add Sjögren as complete pathology with ESSPRI auto-calc, forms, export and dashboard

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `primera_visita.html` | Opción Sjögren en selector + sección HTML completa (ESSPRI, ESSDAI, EVAs, manifestaciones, pruebas, tratamiento) |
| `seguimiento.html` | Opción Sjögren en selector + sección HTML completa (idéntica a primera_visita.html) |
| `estadisticas.html` | Opción SJOGREN en filtro de patología |
| `modules/formController.js` | `mostrarElementosSjogren()`, `calculateESSPRI()`, visibilidad, recopilación de datos en ambos formularios |
| `modules/exportManager.js` | Headers CSV Sjögren (41 columnas), valores en `buildExtendedColumns()`, bloque TXT en `generarNotaClinica()` |
| `scripts/script_dashboard.js` | Labels ESSPRI/ESSDAI, thresholds, KPIs, initVisitsTable adaptado |
| `modules/pharmacyRequest.js` | Bloque Sjögren completo (ESSPRI/ESSDAI, manifestaciones, pruebas, analítica) |
| `modules/dataManager.js` | Hoja 'SJOGREN' añadida a saveToSessionStorage, requiredSheets, getAllPatients, findPatientById |
| `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` | Añadida sección Fase 8 |

### Checklist Fase 8

- [x] Sjögren aparece en selector (primera_visita, seguimiento, estadisticas).
- [x] Se puede crear primera visita Sjögren con todos los campos.
- [x] Se puede crear seguimiento Sjögren.
- [x] ESSPRI calcula automáticamente (media de sequedad + fatiga + dolor).
- [x] TXT Sjögren incluye bloque Sjögren con actividad, manifestaciones, pruebas, tratamiento.
- [x] CSV Sjögren conserva columnas históricas + 41 nuevas columnas Sjögren al final.
- [x] Dashboard Sjögren muestra ESSPRI y ESSDAI como métricas primaria/secundaria.
- [x] Dashboard Sjögren muestra KPIs con thresholds (ESSPRI <5 aceptable; ESSDAI <5 baja, 5-13 moderada, ≥14 alta).
- [x] Solicitud FH incluye bloque Sjögren completo (ESSPRI/ESSDAI, EVAs sequedad, manifestaciones, Anti-Ro/La, Schirmer).
- [x] dataManager reconoce hoja 'SJOGREN'.
- [x] No se rompen AR/EspA/APs/LES.
- [x] Consola sin errores de sintaxis (node -c todos los archivos OK).

## Fase 8B — Hallazgos de auditoría visual

### Archivos auditados
- `primera_visita.html`
- `seguimiento.html`
- `style_primera_visita.css`
- `style_seguimiento.css`
- `modules/formController.js`
- `modules/scoreCalculators.js`

### Hallazgos

| # | Problema | Ubicación | Gravedad |
|---|----------|-----------|----------|
| 1 | `style_seguimiento.css` línea 1003: `display: block;` sin selector (huérfano) | style_seguimiento.css | Alta |
| 2 | Clases `input-group` / `form-control` usadas en HTML pero NO definidas en CSS del proyecto | primera_visita.html, seguimiento.html | Alta |
| 3 | SLEDAI/SLEDAI-2K/SLICC como inputs numéricos crudos, sin checklist ni cálculo | Ambos HTML | Alta |
| 4 | ESSDAI como input numérico único sin estructura de dominios | Ambos HTML | Alta |
| 5 | ESSPRI con cálculo inline `oninput="calculateESSPRI()"` en lugar de wiring centralizado | Ambos HTML | Media |
| 6 | Valoración Clínica AR en seguimiento anidada dentro de `indicesActividadSection` en lugar de tener sección colapsable propia | seguimiento.html | Media |
| 7 | Sin wiring LES/Sjögren en `initScoreWiring()` | formController.js | Alta |
| 8 | Sin calculadoras SLEDAI-2K, SLICC, ESSDAI en `scoreCalculators.js` | scoreCalculators.js | Alta |
| 9 | Sin reglas `.les-only`/`.sjogren-only` en CSS (solo existía `.ar-only`) | style_seguimiento.css | Media |

## Fase 8B ejecutada — Saneamiento visual, restauración AR e índices LES/Sjögren

**Fecha**: 2026-05-03
**Branch**: feature/reuma-v2-prebiologico-fh-les-sjogren

### Commits

| # | Hash | Mensaje |
|---|------|---------|
| 1 | `c3f103f` | fix(css): fix orphaned CSS rule, add les/sjogren visibility rules, add SLEDAI/SLICC/ESSPRI/ESSDAI calculators |
| 2 | `563e18d` | fix(ui): extract AR Valoracion Clinica as separate collapsible-section, normalize LES/Sjogren to form-group, add SLEDAI-2K checklist, SLICC domains, ESSDAI 12-domain calculator |
| 3 | `829703a` | fix(ui): normalize primera_visita.html LES/Sjogren to form-group, add ESSDAI 12-domain calculator, wire LES/Sjogren scoring |
| 4 | `fa5926c` | docs: update LES/Sjogren data contracts with SLEDAI-2K checklist, SLICC domains, ESSDAI 12 domains, ESSPRI aliases |

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `style_seguimiento.css` | Eliminada regla huérfana `display: block;`. Añadidas reglas de visibilidad `.les-only`/`.sjogren-only` |
| `modules/scoreCalculators.js` | Añadidas `calcularSLEDAI2K` (24 ítems), `calcularSLICCSDI` (12 dominios), `calcularESSPRI` (PROM 3-dim), `calcularESSDAI` (12 dominios ponderados). Registradas en `HubTools.scores.*` |
| `seguimiento.html` | Extraída Valoración Clínica AR como sección colapsable propia. SLEDAI-2K como checklist 24 ítems. SLICC/ACR SDI con 12 dominios numéricos. ESSDAI con 12 selectores 0-3. `input-group` → `form-group`, `form-control` eliminado. `oninput` eliminado de ESSPRI |
| `primera_visita.html` | `input-group` → `form-group` global. `form-control` eliminado global. `oninput` eliminado de ESSPRI. ESSDAI reemplazado por 12 selectores 0-3 con cálculo automático |
| `modules/formController.js` | Añadida `updateLesSjogrenScores()`. Wiring en `initScoreWiring()` para SLEDAI-2K checkboxes, SLICC domains, ESSPRI inputs, ESSDAI selectors. `alculateESSPRI()` reemplazada por `updateLesSjogrenScores()` |
| `docs/template_les_excel.md` | Añadidos 24 ítems SLEDAI-2K + 12 dominios SLICC como columnas numeradas. Reenumeración completa |
| `docs/template_sjogren_excel.md` | Añadidos 12 dominios ESSDAI + aliases ESSPRI. Reenumeración completa. Reglas actualizadas |
| `docs/template_solicitud_fh.md` | Sección LES: eliminado SLEDAI_Result deprecado, añadida lista de ítems SLEDAI-2K activos. Sección Sjögren: añadidas dimensiones ESSPRI |
| `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` | Añadidas secciones Fase 8B (auditoría y ejecución) |

### Checklist de validación

#### AR / estructura
- [x] En seguimiento, Valoración Clínica AR tiene sección colapsable propia (`id="valoracionClinicaARSegSection"`)
- [x] Índices de actividad está separado (`id="indicesActividadSection"`)
- [x] DAS28/CDAI/SDAI/RAPID3 siguen funcionando (IDs conservados, wiring intacto)
- [x] RAPID3 sigue legible

#### LES
- [x] LES se ve integrado con estética del hub (usa `form-group`, `indices-apartado`, `collapsible-section`)
- [x] SLEDAI-2K tiene checklist de 24 ítems en 4 grupos de peso (8/4/2/1)
- [x] SLEDAI-2K calcula correctamente suma ponderada (`calcularSLEDAI2K`)
- [x] SLICC/ACR SDI se calcula desde 12 dominios/subtotales con rangos min/max
- [x] Campos LES exportan TXT/CSV (ya existía, conservado)
- [x] Solicitud FH incluye valores LES

#### Sjögren
- [x] Sjögren se ve integrado con estética del hub
- [x] ESSPRI se calcula desde sequedad/dolor/fatiga (media de 3 dimensiones, `calcularESSPRI`)
- [x] ESSDAI tiene 12 dominios ponderados con selectores 0-3
- [x] ESSDAI calcula resultado (`calcularESSDAI`)
- [x] Campos Sjögren exportan TXT/CSV (ya existía, conservado)
- [x] Solicitud FH incluye valores Sjögren

#### Global
- [x] Primera visita sin errores JS (`node -c` OK en formController.js y scoreCalculators.js)
- [x] Seguimiento sin errores JS
- [x] Dashboard sin errores JS
- [x] No se rompe prebiológico
- [x] No se rompe Solicitud FH
- [ ] Working tree limpio (pendiente commit final de este documento)

### Resultado

- LES/Sjögren alineados visualmente con el hub (usan `form-group`, `indices-apartado`, `collapsible-section`, `form-group-grid`, `indice-resultado`, `info-note`)
- Valoración Clínica AR recuperó sección colapsable propia en seguimiento
- SLEDAI-2K implementado como checklist calculado con 24 ítems ponderados
- SLICC/ACR SDI implementado como entrada estructurada por 12 dominios/subtotales
- ESSPRI implementado como PROM calculado (media aritmética de 3 dimensiones)
- ESSDAI implementado como calculadora por 12 dominios ponderados con selectores 0-3
- CSS residual limpiado (regla huérfana eliminada, reglas les/sjogren-only añadidas)
- Todos los `input-group` / `form-control` reemplazados por `form-group` nativo del hub
- Wiring centralizado en `updateLesSjogrenScores()` dentro de `initScoreWiring()`

---

## Fase 9 — Eventos terapéuticos en dashboard

### 1. Objetivo

Añadir al dashboard de paciente una capa longitudinal de eventos terapéuticos que permita visualizar, junto a la evolución clínica (scores por patología), los momentos clave del tratamiento: inicios, cambios, suspensiones, efectos adversos relevantes, validaciones prebiológicas y solicitudes a Farmacia Hospitalaria.

Principio rector: **derivar eventos desde el historial de visitas existente**, sin crear un modelo de datos paralelo ni obligar al clínico a registrar eventos explícitos. Solo si un evento no puede derivarse de los campos actuales se propondrá columna v2 nueva (documentar, no implementar aún).

### 2. Eventos a detectar

| Tipo | Definición | Fuente principal |
|---|---|---|
| `treatment_start` | Primera visita con `Tratamiento_Actual` no vacío y sin visita previa con tratamiento. | `Tratamiento_Actual`, `Fecha_Inicio_Tratamiento` |
| `treatment_change` | Cambio de `Tratamiento_Actual` entre visita `n-1` y `n`, o `Decision_Terapeutica` = "cambiar". | `Tratamiento_Actual`, `Decision_Terapeutica`, `tratamientoData.cambio.motivoCambio` |
| `treatment_suspend` | `Tratamiento_Actual` vacío o `Decision_Terapeutica` = "suspender" tras haber tenido tratamiento. | `Tratamiento_Actual`, `Decision_Terapeutica` |
| `biologic_start` | Primera aparición de un fármaco en `planBiologicoEntries` o `biologicoSelect` que no existía en visita previa. | `planBiologicoEntries`, `biologicoSelect` |
| `biologic_change` | Cambio de fármaco biológico entre visitas, o cambio de dosis significativa. | `planBiologicoEntries`, `previoBiologicoEntries` |
| `adverse_event` | `tratamientoData.cambio.efectosAdversos` = true o `Cambio_Efectos_Adversos` = "Sí" con descripción. | `tratamientoData.cambio.efectosAdversos`, `Cambio_Descripcion_Efectos` |
| `flare` | Aumento significativo del score principal de actividad respecto a visita previa (umbral por patología). | Scores por patología |
| `remission` | Disminución significativa del score principal por debajo de umbral de remisión (por patología). | Scores por patología |
| `prebiologic_apto` | Estado prebiológico `APTO` registrado en `sessionStorage` con fecha de validación. | `HubTools.prebiologic.getStatus(cip)` |
| `fh_request` | Solicitud FH generada desde el hub (no trazable en visitas actualmente; documentar como pendiente). | No trazable en visita actual |

**Nota sobre flare/remission:**
- `espa`: BASDAI/ASDAS (ya implementado parcialmente en `extractKeyEvents`).
- `aps`: DAPSA (ya implementado parcialmente).
- `ar`: DAS28 > 5.1 = flare, < 2.6 = remisión.
- `les`: SLEDAI-2K > 6 = flare, ≤ 2 = remisión.
- `sjogren`: ESSDAI > 13 = flare, < 5 = remisión.

### 3. Campos fuente existentes

**Desde formularios (visita):**
- `Tratamiento_Actual` (string, texto libre)
- `Fecha_Inicio_Tratamiento` (string fecha)
- `Decision_Terapeutica` (string: "continuar" / "cambiar" / "suspender" / "iniciar")
- `tratamientoData.cambio.motivoCambio`
- `tratamientoData.cambio.efectosAdversos` (boolean)
- `tratamientoData.cambio.descripcionEfectos`
- `planSistemicoEntries`, `previoSistemicoEntries`
- `planFameEntries`, `previoFameEntries`
- `planBiologicoEntries`, `previoBiologicoEntries`
- `biologicoSelect`, `fameSelect`, `sistemicoSelect`
- Scores por patología: DAS28, CDAI, SDAI, RAPID3, BASDAI, ASDAS-CRP, SLEDAI-2K, SLICC/ACR SDI, ESSPRI, ESSDAI

**Desde dataManager.js:**
- `extractTreatmentHistory(visits)` → array de `{ fecha, tratamiento, cambios }`
- `extractKeyEvents(visits, pathology)` → array de eventos (solo implementado para espa/aps)
- `getPatientHistory(patientId)` → objeto completo con `allVisits`, `treatmentHistory`, `keyEvents`

**Desprebiológico (sessionStorage):**
- `HubTools.prebiologic.getStatus(cip)` → `{ estado, fechaValidacion, fechaRegistro }`

### 4. Modelo de datos interno

Un evento terapéutico derivado es un objeto inmutable generado por `treatmentEventsManager.js`:

```javascript
{
  id: string,              // hash simple: `${type}_${date}_${index}`
  date: string,            // ISO date de la visita o evento
  type: string,            // uno de los tipos definidos arriba
  description: string,     // texto humano del evento
  source: string,          // 'visit', 'prebiologic', 'manual'
  visitIndex: number|null, // índice en allVisits, null si no viene de visita
  metadata: {
    previousValue?: any,   // valor anterior (ej. tratamiento previo)
    currentValue?: any,    // valor nuevo
    severity?: string,     // para adverse_event: 'leve', 'moderado', 'grave'
    scoreDelta?: number,   // para flare/remission
    notes?: string         // notas adicionales
  }
}
```

**Funciones propuestas para `modules/treatmentEventsManager.js`:**

```javascript
HubTools.events.extractTreatmentEvents(patientHistory, prebiologicStatus)
HubTools.events.detectTreatmentStart(currentVisit, previousVisit)
HubTools.events.detectTreatmentChange(currentVisit, previousVisit)
HubTools.events.detectBiologicEvent(currentVisit, previousVisit)
HubTools.events.detectAdverseEvent(currentVisit)
HubTools.events.detectPrebiologicEvent(cip, prebiologicStatus)
HubTools.events.detectFlareRemission(currentVisit, previousVisit, pathology)
HubTools.events.buildChartAnnotationsFromEvents(events, chartLabels)
HubTools.events.renderTreatmentTimeline(events, containerId)
```

### 5. Archivos a modificar (Fase 9B)

| Archivo | Rol | Cambio |
|---|---|---|
| `modules/treatmentEventsManager.js` | Nuevo | IIFE con namespace `HubTools.events`. Contiene toda la lógica de derivación de eventos y renderizado de timeline. |
| `dashboard_paciente.html` | Vista | Añadir `<script>` del nuevo módulo. Ajustar selectores de métricas para incluir DAS28/CDAI/SDAI/SLEDAI-2K/ESSPRI/ESSDAI. Revisar/activar tarjetas `#keyEventsTimeline` y `#treatmentHistory`. |
| `scripts/script_dashboard.js` | Coordinador | Integrar llamada a `HubTools.events.extractTreatmentEvents()` en `populateDashboard()`. Pasar anotaciones a Chart.js. Renderizar timeline en `#keyEventsTimeline`. |
| `modules/dataManager.js` | Datos | Extender `extractKeyEvents()` para soportar flare/remission en `ar`, `les`, `sjogren` con umbrales definidos. No romper lógica existente de espa/aps. |
| `modules/exportManager.js` | Export | Opcional: incluir columna `Eventos_Terapeuticos_Resumen` en CSV/TXT si se decide persistir eventos derivados. |
| `docs/CONTRATO_DATOS_REUMA_V2.md` | Documentación | Añadir columnas propuestas: `Evento_Terapeutico_Tipo`, `Evento_Terapeutico_Descripcion`, `Evento_Terapeutico_Fecha`, `Biologico_Actual`, `Biologico_Fecha_Inicio`. |

### 6. Estrategia de visualización

**A. Anotaciones en gráfico principal (Chart.js + annotation plugin)**
- Usar el plugin `chartjs-plugin-annotation` ya cargado en dashboard.
- Dibujar líneas verticales punteadas en fechas de eventos.
- Color por tipo: verde (inicio/remisión), ámbar (cambio/apto), rojo (suspensión/flare/efecto adverso), gris (prebiológico).
- Si hay más de 5 eventos visibles, mostrar solo los de tipo "cambio de tratamiento", "flare" y "efecto adverso"; el resto en tooltip o timeline lateral.
- Evitar saturación: no superponer >3 anotaciones en el mismo punto del eje X.

**B. Timeline lateral/inferior (`#keyEventsTimeline`)**
- Lista cronológica de eventos con icono, fecha y descripción breve.
- Colapsable si hay >8 eventos (mostrar los 5 más recientes + "Ver X eventos anteriores").
- Click en evento → resaltar punto en gráfico y filtrar tabla de visitas a esa fecha.
- Usar estética nativa: `info-note`, `form-group`, sin cards de colores nuevos.

**C. Tabla de historial de tratamiento (`#treatmentHistory`)**
- Reutilizar `extractTreatmentHistory()` existente.
- Añadir columna "Eventos asociados" si un cambio de tratamiento coincide con adverse_event o flare.

**D. Por patología en gráfico**
- El gráfico principal del dashboard sigue mostrando la métrica principal de la patología:
  - AR: DAS28 (o CDAI/SDAI si no hay DAS28)
  - EspA: BASDAI / ASDAS-CRP
  - APs: métricas existentes
  - LES: SLEDAI-2K
  - Sjögren: ESSPRI / ESSDAI
- El eje Y es score. El eje X es fecha de visita.
- Las anotaciones se superponen sobre este gráfico, independientemente de la métrica.

### 7. Riesgos

| Riesgo | Severidad | Mitigación |
|---|---|---|
| `Tratamiento_Actual` es texto libre; comparación por string frágil | Alto | Normalizar antes de comparar (trim, lowercase, quitar espacios dobles). Usar `tratamientoData` estructurado como fuente principal cuando exista. |
| Múltiples fuentes de tratamiento desincronizadas (`biologicoSelect`, `planBiologicoEntries`, `Tratamiento_Actual`) | Alto | Priorizar `planBiologicoEntries` y `planSistemicoEntries` sobre `Tratamiento_Actual`. Documentar en contrato que `Tratamiento_Actual` es fallback. |
| Saturación visual del gráfico con muchas anotaciones | Medio | Límite de 5 anotaciones visibles por defecto. Priorizar cambios de tratamiento, flares y efectos adversos. Resto en timeline lateral. |
| Datos prebiológicos en sessionStorage se pierden al limpiar caché | Medio | Documentar que prebiológico es estado transversal, no vinculado a visita. El evento `prebiologic_apto` se regenera desde sessionStorage al cargar dashboard. |
| No hay trazabilidad de "Solicitud FH generada" en visitas | Medio | Documentar como mejora futura. No bloquear Fase 9B por esto. |
| Falta implementación flare/remission para AR/LES/Sjögren en `extractKeyEvents` | Medio | Extender `extractKeyEvents` con umbrales definidos. Reutilizar mismos scores que ya se calculan. |
| Cambios en dataManager pueden afectar carga de pacientes existentes | Alto | No modificar firma de `getPatientHistory()`. Solo añadir campos al objeto retornado, nunca eliminar. |
| Performance con muchas visitas (>50) | Bajo | Los eventos se calculan una sola vez por carga de dashboard, no en tiempo real. O(n) sobre visitas. |

### 8. Criterios de aceptación

**Funcionales:**
- [ ] Dashboard AR muestra anotaciones en gráfico para inicio/cambio/suspensión de tratamiento.
- [ ] Dashboard EspA mantiene flare/remission existentes + añade eventos terapéuticos.
- [ ] Dashboard LES/Sjögren detecta flare/remission por umbrales definidos.
- [ ] Timeline `#keyEventsTimeline` muestra eventos cronológicos con fecha y descripción.
- [ ] Click en evento del timeline resalta punto en gráfico.
- [ ] Badge prebiológico APTO genera evento visible en timeline.
- [ ] No se rompen gráficos actuales (Chart.js sigue renderizando scores).
- [ ] No se rompen métricas por patología.
- [ ] No se rompe carga de pacientes históricos.

**Técnicos:**
- [ ] `HubTools.events.extractTreatmentEvents` existe y devuelve array ordenado por fecha.
- [ ] `node -c` OK en `treatmentEventsManager.js`.
- [ ] No hay errores JS en consola al cargar dashboard.
- [ ] No se añaden dependencias externas.
- [ ] No se modifica `ID_Paciente` ni estructura base de sessionStorage.

### 9. Plan de implementación en subtareas (Fase 9B)

**Subtarea 9B.1 — Esqueleto del módulo**
- Crear `modules/treatmentEventsManager.js` con IIFE, namespace `HubTools.events`, funciones vacías/esqueleto.
- Añadir `<script>` en `dashboard_paciente.html`.
- Commit: `feat(events): add treatmentEventsManager skeleton`

**Subtarea 9B.2 — Derivación básica de eventos**
- Implementar `detectTreatmentStart`, `detectTreatmentChange`, `detectTreatmentSuspend`.
- Implementar `detectBiologicEvent` usando `planBiologicoEntries`.
- Implementar `detectAdverseEvent`.
- Commit: `feat(events): add treatment and adverse event detection`

**Subtarea 9B.3 — Flare/remission multipatología**
- Extender `dataManager.js` → `extractKeyEvents` para `ar`, `les`, `sjogren` con umbrales.
- Commit: `feat(events): extend keyEvents to AR, LES, Sjogren`

**Subtarea 9B.4 — Integración prebiológico y FH**
- Implementar `detectPrebiologicEvent` desde sessionStorage.
- Documentar `fh_request` como no trazable aún (placeholder).
- Commit: `feat(events): add prebiologic and FH placeholder events`

**Subtarea 9B.5 — Renderizado de timeline**
- Implementar `renderTreatmentTimeline` en `#keyEventsTimeline`.
- Estética nativa del hub, sin cards nuevas.
- Commit: `feat(events): render treatment timeline in dashboard`

**Subtarea 9B.6 — Anotaciones en gráfico Chart.js**
- Implementar `buildChartAnnotationsFromEvents`.
- Integrar en `scripts/script_dashboard.js` al construir/actualizar gráfico.
- Límite de 5 anotaciones visibles por defecto.
- Commit: `feat(events): add chart annotations for treatment events`

**Subtarea 9B.7 — Selectores de métricas y ajustes finales**
- Añadir DAS28/CDAI/SDAI/SLEDAI-2K/ESSPRI/ESSDAI a selectores de métrica del dashboard si faltan.
- Ajustar `#treatmentHistory` para mostrar eventos asociados.
- Commit: `feat(dashboard): extend metric selectors and treatment history`

**Subtarea 9B.8 — Documentación y contrato**
- Actualizar `CONTRATO_DATOS_REUMA_V2.md` con columnas propuestas.
- Actualizar `PLAN_IMPLEMENTACION_REUMA_V2.md` marcando Fase 9 como ejecutada.
- Commit: `docs: update data contract and plan for treatment events`

**Subtarea 9B.9 — Validación manual**
- Checklist completo de criterios de aceptación.
- Pruebas con datos mock de múltiples patologías.
- Commit final: `fix(events): manual validation fixes`

**No continuar a Fase 10 hasta que Fase 9B esté completamente validada.**

---

## Fase 9B ejecutada — Eventos terapéuticos en dashboard

### Subtareas completadas
- **9B.1:** Esqueleto de `modules/treatmentEventsManager.js` con namespace `HubTools.events`
- **9B.2:** Detección de `treatment_start`, `treatment_change`, `treatment_suspend`, `biologic_start`, `biologic_change`, `adverse_event`
- **9B.3:** Detección de flare/remission para AR (DAS28), EspA (BASDAI), APS (DAPSA), LES (SLEDAI-2K), Sjögren (ESSDAI)
- **9B.4:** Integración de eventos prebiológicos (APTO/EN_CURSO/NO_APTO) y placeholder FH
- **9B.5:** Timeline renderizado en `#keyEventsTimeline` con lista expandible (máx 5 visibles + "ver más")
- **9B.6:** Anotaciones Chart.js con líneas verticales punteadas, máximo 5, priorizadas por severidad
- **9B.7:** Selectores de métricas ampliados para DAS28/CDAI/SDAI/SLEDAI-2K/ESSPRI/ESSDAI, filtrados por patología
- **9B.8:** Documentación de contrato y estado de implementación

### Pendientes explícitos documentados
- `highlightChartEvent()` sigue como placeholder (resaltado visual real pendiente)
- `fh_request` no es trazable hasta que exista log de Solicitud FH en visitas
- Posible ajuste de sintaxis `label.enabled` vs `label.display` en anotaciones Chart.js si las etiquetas no se visualizan en navegador
- Timeline usa estilos inline; si canta visualmente, mover a `style_dashboard.css` en 9B.9

### Archivos modificados
- `modules/treatmentEventsManager.js` (nuevo)
- `scripts/script_dashboard.js`
- `dashboard_paciente.html`
- `docs/CONTRATO_DATOS_REUMA_V2.md`
- `docs/PLAN_IMPLEMENTACION_REUMA_V2.md`

---

## Fase 9B.9-pre ejecutada — Alineación dashboard con HS Canarias y limpieza encoding

**Fecha:** 2026-05-03

### Auditoría HS Canarias

Se obtuvo `modules/dashboardHS.js` del repositorio `b32majus/Hub-Clinico-HS-Canarias`. Hallazgos trasladados a implementación:

| Aspecto | HS Canarias | Aplicado al Hub Badajoz |
|---|---|---|
| Tratamientos en gráfico | `'line'` annotation + `label.display: true` + `'Tx: fármaco'` | `buildTreatmentDrugAnnotations()` con `display: true` |
| Sintaxis | `label: { display: true }` | Corregido `enabled` → `display` en todo el código |
| Timeline de tratamiento | `renderTreatmentTimeline()` separada de eventos clínicos | Nueva `populateTreatmentHistory()` completa |
| Separación | Eventos clínicos NO incluyen cambios de fármaco | `populateKeyEvents()` filtra `treatment_*` y `biologic_*` |
| treatmentHistory | Array `{startDate, name, reason}` | Estructura existente ampliada con `type`, `status`, `dose` |

### Cambios en tarjetas del dashboard

1. **Evolución de Índices de Actividad**
   - Marcadores de tratamiento/fármaco sobre el gráfico: `"Tx:"`, `"Bio:"`, `"Susp:"`
   - Prioridad de anotaciones: cutoffs > tratamientos > eventos generales
   - Máximo 8 tratamientos visibles
   - Etiquetas truncadas a 20 caracteres
   - `getChartAnnotations()` (box annotations) retirada de Activity y PROs para evitar duplicación visual

2. **Evolución PROs**
   - Marcadores terapéuticos integrados (máximo 6, para no saturar)
   - No se rompe comparación de PROs (EVA Dolor, EVA Global)

3. **Historial de Tratamientos**
   - Timeline específico de tratamientos con: fecha, fármaco, tipo (Biológico/FAME/Sistémico/Corticoide), dosis, motivo, estado (Activo/Suspendido)
   - Ordenado por fecha descendente
   - Separado de eventos clínicos sin duplicaciones
   - Helper `escapeHtml()` añadido para seguridad XSS

4. **Eventos Clínicos**
   - Filtrado: solo flare, remission, adverse_event, prebiologic_apto
   - No duplica cambios de tratamiento ni inicios/cambios de biológicos
   - Efectos adversos asociados a tratamientos se mantienen

### Correcciones técnicas
- **Chart.js annotation**: `label.enabled` → `label.display` (3 ocurrencias corregidas)
- Sintaxis validada para `chartjs-plugin-annotation` v3
- Nueva función `HubTools.events.buildTreatmentDrugAnnotations()` registrada en namespace

### Limpieza de encoding (mojibake)
Correcciones aplicadas en `scripts/script_dashboard.js`:
- `Cl?nico` → `Clínico`, `Reumatolog?a` → `Reumatología`, `diseo` → `diseño`
- `Bot?n` → `Botón` (4 ocurrencias), `informaci?n` → `información` (2 ocurrencias)
- `Diagn?stico` → `Diagnóstico`, `vac?o` → `vacío`, `a?os` → `años`
- `GRFICOS` → `GRÁFICOS` (2 ocurrencias)
- `diagnstico` → `diagnóstico`, `Psorisica` → `Psoriásica`
- `dashboard_paciente.html` y `style_dashboard.css` verificados — sin mojibake (ya estaban correctos)

### Archivos modificados en esta fase
- `modules/treatmentEventsManager.js` — +86 líneas (función nueva + registro API + correcciones)
- `scripts/script_dashboard.js` — ~120 líneas modificadas (4 tarjetas + mojibake + escapeHtml)
- `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` — esta sección

---

## Fase 9C ejecutada — Base demo v2 para validación

### Archivos creados
- `scripts/generate_demo_db.py` — script generador reproducible
- `data/Hub_Clinico_Maestro_V2_DEMO.xlsx` — base ficticia
- `docs/VALIDACION_MANUAL_DEMO_V2.md` — guía de validación

### Pacientes demo
- DEMO-AR-001: 4 visitas, DAS28/CDAI/SDAI/RAPID3, Tx->Bio->Bio, efecto adverso, remisión
- DEMO-ESPA-001: 4 visitas, BASDAI/ASDAS, Bio Secukinumab, mejoría
- DEMO-APS-001: 4 visitas, HAQ/RAPID3, FAME->Bio, mejoría
- DEMO-LES-001: 4 visitas, SLEDAI-2K/SLICC/Prednisona, inmunosupresores, remisión
- DEMO-SJOGREN-001: 4 visitas, ESSPRI/ESSDAI/EVAs, Pilocarpina->HCQ->Rituximab

### Hojas incluidas
- AR, ESPA, APS, LES, SJOGREN, Prebiologico, Profesionales, Farmacos

### Estados prebiológico
- DEMO-AR-001: APTO
- DEMO-ESPA-001: EN_CURSO
- DEMO-APS-001: APTO
- DEMO-LES-001: NO_APTO
- DEMO-SJOGREN-001: NO_EVALUADO

---

## Fase C1 ejecutada — Exportación clínica histórica pre-AUDIT-FIX-2

**Fecha:** 2026-05-03

> Histórico: fase superada por AUDIT-FIX-2. El contrato vigente es 497 columnas.

### Alcance
- `modules/exportManager.js` generaba filas clínicas de `491` columnas para `AR`, `ESPA`, `APS`, `LES` y `SJOGREN`; AUDIT-FIX-2 eleva el contrato vigente a `497`.
- Las columnas `1-321` conservan el bloque histórico ya generado por la exportación previa.
- Las columnas `322-365` añaden el bloque común v2 con contexto, prebiológico, vacunación y medicina preventiva.
- Las columnas `366-438` añaden el bloque LES; si la patología no es LES se exporta `NA`.
- Las columnas `439-491` añaden el bloque Sjögren; si la patología no es Sjögren se exporta `NA`.
- `Solicitud FH` sigue siendo una salida derivada en TXT y no se añade como columna ni como hoja del Excel.

### Funciones y constantes añadidas
- `LEGACY_EXTENSION_HEADERS_221_321`
- `COMMON_V2_HEADERS`
- `LES_V2_HEADERS`
- `SJOGREN_V2_HEADERS`
- `FINAL_V2_EXPORT_HEADERS`
- `buildCommonV2Columns(datos)`
- `buildLESV2Columns(datos, pathology)`
- `buildSjogrenV2Columns(datos, pathology)`
- `validateExportRowLength(row, pathology, tipoVisita)`
- `generarFilaCSV_LES_PrimeraVisita(datos)`
- `generarFilaCSV_LES_Seguimiento(datos)`
- `generarFilaCSV_SJOGREN_PrimeraVisita(datos)`
- `generarFilaCSV_SJOGREN_Seguimiento(datos)`

### Validación técnica realizada
- `node --check modules/exportManager.js`
- Prueba manual con Node/vm de generación de filas:
  - `AR`: 497 columnas tras AUDIT-FIX-2
  - `ESPA`: 497 columnas tras AUDIT-FIX-2
  - `APS`: 497 columnas tras AUDIT-FIX-2
  - `LES`: 497 columnas tras AUDIT-FIX-2
  - `SJOGREN`: 497 columnas tras AUDIT-FIX-2
- Validación de tamaños de bloque:
  - `COMMON_V2_HEADERS`: 44 columnas
  - `LES_V2_HEADERS`: 73 columnas
  - `SJOGREN_V2_HEADERS`: 53 columnas
  - `EXTRA_EXPORT_HEADERS`: 271 columnas añadidas sobre las 220 legacy
- Validación puntual de posiciones:
  - Columna 322: `Fecha_Diagnostico`
  - Columna 323: `Estado_Prebiologico_Final`
  - Columna 367: `SLEDAI_2K`
  - Bloque Sjögren en LES: `NA`
  - Bloques LES/Sjögren en AR: `NA`

### Campos aún sin UI completa
- El bloque prebiológico/vacunal queda exportado con cabeceras estables, pero muchos campos saldrán como `ND` o vacío hasta implementar el formulario específico.
- Los ítems SLEDAI-2K, dominios SLICC/ACR SDI y dominios ESSDAI existen en HTML/calculadoras, pero aún no todos se recopilan como campos individuales en `formController`; mientras tanto se exportan como `ND` si no llegan en `datos`.
- Observaciones y textos libres sin informar salen vacíos.

### Próximo paso
- Fase C2: implementar recopilación UI/formController del bloque prebiológico/vacunal y de los dominios de trazabilidad que aún no llegan a `exportManager.js`.

---

## Fase C2A ejecutada — Recopilación formController de campos v2

**Fecha:** 2026-05-03

### Auditoría de IDs existentes
- `primera_visita.html`: SLEDAI-2K `24/24`, SLICC/ACR SDI `12/12`, ESSDAI `12/12`.
- `seguimiento.html`: SLEDAI-2K `24/24`, SLICC/ACR SDI `12/12`, ESSDAI `12/12`.
- Bloque prebiológico/vacunal transversal: `0/44` IDs encontrados en `primera_visita.html` y `seguimiento.html`; queda preparado para lectura segura cuando exista UI.

### Campos LES recogidos
- Se recogen los 24 items SLEDAI-2K:
  `sledaiSeizure`, `sledaiPsychosis`, `sledaiOrganicBrainSyndrome`, `sledaiVisualDisturbance`, `sledaiCranialNerveDisorder`, `sledaiLupusHeadache`, `sledaiCVA`, `sledaiVasculitis`, `sledaiArthritis`, `sledaiMyositis`, `sledaiUrinaryCasts`, `sledaiHematuria`, `sledaiProteinuria`, `sledaiPyuria`, `sledaiRash`, `sledaiAlopecia`, `sledaiMucosalUlcers`, `sledaiPleurisy`, `sledaiPericarditis`, `sledaiLowComplement`, `sledaiIncreasedDNABinding`, `sledaiFever`, `sledaiThrombocytopenia`, `sledaiLeukopenia`.
- Se recogen los 12 dominios SLICC/ACR SDI:
  `sliccOcular`, `sliccNeuropsychiatric`, `sliccRenal`, `sliccPulmonary`, `sliccCardiovascular`, `sliccPeripheralVascular`, `sliccGastrointestinal`, `sliccMusculoskeletal`, `sliccSkin`, `sliccEndocrineDiabetes`, `sliccGonadal`, `sliccMalignancy`.
- Se mantienen los resultados agregados ya existentes: `sledaiResult`, `sledai2kResult`, `sliccAcrSdi`.

### Campos Sjögren recogidos
- Se recogen los 12 dominios ESSDAI:
  `essdaiConstitutional`, `essdaiLymphadenopathy`, `essdaiGlandular`, `essdaiArticular`, `essdaiCutaneous`, `essdaiPulmonary`, `essdaiRenal`, `essdaiMuscular`, `essdaiPeripheralNervousSystem`, `essdaiCentralNervousSystem`, `essdaiHematological`, `essdaiBiological`.
- Se mantienen los componentes ESSPRI existentes: `esspriSequedad`, `esspriFatiga`, `esspriDolor`, `esspriResult`.
- Se mantiene `essdaiResult`.

### Campos prebiológico/vacunal preparados
- `formController.js` intenta recoger los 44 campos del bloque común v2 si aparecen en el DOM.
- Como la UI aún no contiene esos IDs en primera visita ni seguimiento, no se inventan valores clínicos.
- Cuando no hay UI, `exportManager.js` seguirá aplicando sus fallbacks contractuales (`ND` o vacío según campo).

### Validación técnica realizada
- `node --check modules/formController.js`
- Snippet Node/vm con DOM simulado y `exportManager.js`:
  - LES exportaba el total histórico pre-AUDIT-FIX-2 en la fase C2A.
  - `Fecha_Diagnostico` llega a columna 322.
  - `Estado_Prebiologico_Final` llega a columna 323.
  - `Hemograma_Solicitado` llega a columna 327.
  - `sledaiSeizure` llega a columna 403.
  - `sliccOcular` llega a columna 427.
  - Sjögren exportaba el total histórico pre-AUDIT-FIX-2 en la fase C2A.
  - `ESSPRI_Result` llega a columna 442.
  - `essdaiConstitutional` llega a columna 480.
  - `essdaiBiological` llega a columna 491.

### Próximo paso
- Fase C2B: añadir UI mínima del bloque prebiológico/vacunal dentro del flujo clínico, sin romper el pegado único por hoja de patología.

---

## Fase C2B ejecutada — UI prebiológico/vacunación

**Fecha:** 2026-05-03

### Cambios realizados
- Se añadió una nueva sección colapsable `Evaluación prebiológica y vacunación` en:
  - `primera_visita.html`
  - `seguimiento.html`
- Ubicación funcional:
  - Dentro del flujo clínico principal, antes de `Comentarios Adicionales` y antes de los botones de acción (incluyendo `Solicitud FH`).
- Estructura interna añadida (mínima y nativa):
  - `Estado global`
  - `Analítica y cribado`
  - `Tuberculosis / radiografía de tórax`
  - `Vacunación y medicina preventiva`
- Se usaron clases ya existentes del hub:
  - `collapsible-section`, `collapsible-header`, `collapsible-content`
  - `form-group`, `form-group-grid`
  - `info-note`, `indices-apartado`

### IDs v2 implementados en ambos formularios
- Bloque completo de 44 IDs prebiológico/vacunal implementado en `primera_visita.html` y `seguimiento.html`:
  - `fechaDiagnostico`
  - `estadoPrebiologicoFinal`
  - `fechaValidacionPrebiologico`
  - `profesionalValidador`
  - `decisionClinicaManual`
  - `hemogramaSolicitado`
  - `hemogramaFechaSolicitud`
  - `hemogramaRecibido`
  - `hemogramaFechaRecepcion`
  - `hemogramaCorrecto`
  - `hemogramaObservaciones`
  - `bioquimicaSolicitada`
  - `bioquimicaFechaSolicitud`
  - `bioquimicaRecibida`
  - `bioquimicaFechaRecepcion`
  - `bioquimicaCorrecta`
  - `bioquimicaObservaciones`
  - `serologiasSolicitadas`
  - `serologiasFechaSolicitud`
  - `serologiasRecibidas`
  - `serologiasFechaRecepcion`
  - `serologiasCorrectas`
  - `serologiasObservaciones`
  - `igraMantouxSolicitado`
  - `igraMantouxTipo`
  - `igraMantouxFechaSolicitud`
  - `igraMantouxRecibido`
  - `igraMantouxFechaRecepcion`
  - `igraMantouxResultado`
  - `igraMantouxObservaciones`
  - `rxToraxSolicitada`
  - `rxToraxFechaSolicitud`
  - `rxToraxRecibida`
  - `rxToraxFechaRecepcion`
  - `rxToraxCorrecta`
  - `rxToraxObservaciones`
  - `vacunacionRevisada`
  - `vacunacionOK`
  - `medicinaPreventivaRequiereDerivacion`
  - `medicinaPreventivaDerivada`
  - `medicinaPreventivaFechaDerivacion`
  - `vacunasPendientes`
  - `vacunacionObservaciones`
  - `observacionesPrebiologico`

### Validación técnica
- Verificación automatizada de IDs:
  - `primera_visita.html found=44/44 missing=0 duplicates=0`
  - `seguimiento.html found=44/44 missing=0 duplicates=0`
- Sintaxis:
  - `node --check modules/formController.js`
  - `node --check modules/exportManager.js`
- Prueba de integración (Node/vm):
  - Con `estadoPrebiologicoFinal = APTO`, la exportación LES mantiene el total histórico pre-AUDIT-FIX-2 y coloca `APTO` en columna 323.

### Notas de implementación
- No se modificó `Solicitud FH` (ni flujo ni estructura).
- No se crearon columnas FH ni hoja FH.
- No se generó demo.
- `vacunasPendientes` se dejó como `textarea` provisional mínima en esta fase.

---

## Fase C2C ejecutada — Prebiológico persistente desde última visita

**Fecha:** 2026-05-03

### Cambios realizados
- `modules/prebiologicManager.js`
  - Nuevo helper `getPrebiologicStatusFromVisit(visit)` para leer estado prebiológico desde la última visita clínica.
  - Nuevo helper `resolvePrebiologicStatus(cip, visit)` con prioridad:
    1. datos persistidos de visita,
    2. fallback `sessionStorage`,
    3. `NO_EVALUADO`.
  - `getBadgeHTML(cip, visit)` actualizado para usar visita como fuente primaria y mantener compatibilidad hacia atrás.
- `scripts/script_dashboard.js`
  - El badge prebiológico ahora se renderiza con `latestVisit` como entrada primaria.
  - Se mantiene fallback automático a `sessionStorage` cuando no hay datos persistidos.
  - El payload de `Solicitud FH` incorpora los campos prebiológico/vacunación de la última visita.
- `modules/pharmacyRequest.js`
  - El bloque `ESTADO PREBIOLÓGICO / VACUNACIÓN` usa datos de visita clínica cuando existen.
  - Si faltan, usa fallback de `HubTools.prebiologic` en `sessionStorage`.
  - Se incluyen en el texto: estado final, fecha validación, hemograma/bioquímica/serologías, IGRA/Mantoux, Rx tórax, vacunación, medicina preventiva, vacunas pendientes y observaciones.

### Regla de decisión aplicada
- Si `Estado_Prebiologico_Final` existe y es válido (`APTO`, `EN_CURSO`, `NO_APTO`, `NO_EVALUADO`), manda la decisión manual.
- Si no existe estado manual pero hay actividad en pruebas/vacunación, se infiere `EN_CURSO`.
- Si no hay contenido clínico prebiológico, se devuelve `NO_EVALUADO`.

### Validación técnica
- `node --check modules/prebiologicManager.js`
- `node --check modules/pharmacyRequest.js`
- `node --check scripts/script_dashboard.js`
- Snippet Node/vm ejecutado con 5 escenarios:
  - visita con `estadoPrebiologicoFinal = APTO` → resuelve `APTO`
  - visita con `Estado_Prebiologico_Final = NO_APTO` → resuelve `NO_APTO`
  - visita sin estado manual pero con pruebas en curso → resuelve `EN_CURSO`
  - visita vacía + sessionStorage con `EN_CURSO` → fallback `sessionStorage`
  - bloque de `Solicitud FH` incluye datos prebiológicos de visita

### Estado resultante
- Fuente persistente primaria para badge y `Solicitud FH`: última visita clínica.
- `sessionStorage`: fallback temporal de compatibilidad.

---

## Fase D ejecutada — Demo v2 generada desde esquema canónico

**Fecha:** 2026-05-03

### Entregables
- `scripts/generate_demo_db.py` (script reproducible)
- `data/Hub_Clinico_Maestro_V2_DEMO.xlsx`
- `docs/REPORTE_DIFERENCIAS_EXCEL_DEMO_V2.md`
- `docs/VALIDACION_MANUAL_DEMO_V2.md`

### Criterio canónico aplicado
- Columnas `1-321`: copiadas del Excel maestro original (`Hub_Clinico_Maestro.xlsx`, hoja AR) y validadas como idénticas en AR/ESPA/APS.
- Columnas `322-497`: extraídas de `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` (176 columnas v2).
- Total final por hoja clínica vigente: `497` columnas.

### Hojas incluidas
- Clínicas: `AR`, `ESPA`, `APS`, `LES`, `SJOGREN`.
- Auxiliares: `Profesionales`, `Fármacos`.
- No se crea hoja `Solicitud_FH`.
- No se crea hoja `Prebiologico` obligatoria.

### Cohorte demo (ficticia)
- `DEMO-AR-001` (4 visitas)
- `DEMO-ESPA-001` (4 visitas)
- `DEMO-APS-001` (4 visitas)
- `DEMO-LES-001` (4 visitas)
- `DEMO-SJOGREN-001` (4 visitas)

### Validaciones automáticas ejecutadas (script)
- `AR/ESPA/APS/LES/SJOGREN = 497 columnas`
- Primeras `321` columnas de `AR/ESPA/APS` coinciden con maestro
- Sin cabeceras vacías
- Sin cabeceras duplicadas
- Múltiples visitas por paciente
- `Fecha_Visita` ordenable
- `Tipo_Visita` poblado
- `Tratamiento_Actual` y `Fecha_Inicio_Tratamiento` poblados
- Bloque prebiológico/vacunal poblado en casos demo
- Scores longitudinales poblados
- Campos suficientes para eventos terapéuticos/timeline/marcadores

### Notas de alcance
- Se generan únicamente datos ficticios.
- No se modifica el Excel maestro original.
- Solicitud FH permanece como salida derivada, no como persistencia en Excel.

---

## Fase E-fix1 ejecutada — Corrección KPIs, métricas y eventos dashboard demo

**Fecha:** 2026-05-03

### Bugs detectados en validación manual
1. **KPIs vacíos para LES/Sjögren/APs**: SLEDAI-2K, SLICC, ESSPRI, ESSDAI, BASDAI (en APs) mostraban "---"
2. **Activity chart de LES**: aparecía con tamaño 300×150 en vez de 624×320
3. **Eventos flare/remission no detectados en EspA/LES**: solo Sjögren mostraba eventos
4. **APs mostraba selectores/KPIs de EspA**: BASDAI/ASDAS/BASFI en lugar de DAPSA/PASI/BSA

### Causa raíz y correcciones

#### 1. KPIs vacíos — `scripts/script_dashboard.js`
- **Causa**: `populatePatientKPIs()` llamaba a `getVisitMetric(latest, 'esspriResult')` en vez de `getVisitMetric(latest, 'esspri')`. La función espera una clave del `fieldMap`, no un nombre de campo directo.
- **Fix**: Corregidas las claves a `'esspri'`, `'essdai'`, `'sledai2k'`, `'slicc'`.
- **Fix adicional**: Añadido caso explícito para APs con fallback DAPSA→RAPID3→HAQ y PASI→LEI→BSA.

#### 2. `getVisitMetric()` robustecido
- **Fix**: Añadidos aliases faltantes (`SLEDAI_2K`, `SLEDAI`, `SLICC_SDI`, `ESSPRI`, `ESSDAI`).
- **Fix**: Conversión automática de coma decimal a punto.
- **Fix**: Ignora valores `'NA'`, `'ND'`, `'---'`, `'N/A'`.
- **Fix**: Devuelve `number` parseado o `null`, nunca string inválido.

#### 3. Selectores de APs — `populateChartSelectors()` y `filterMetricSelectorsByPathology()`
- **Fix**: Añadido caso `isAPS` explícito con métricas: DAPSA, PASI, BSA, HAQ, LEI, RAPID3, PCR, VSG.
- **Fix**: Eliminado herencia implícita de selectores EspA para APs.

#### 4. Eventos flare/remission — `modules/treatmentEventsManager.js`
- **Causa**: `extractTreatmentEvents()` iteraba sobre `allVisits` en el orden almacenado (descendente), por lo que `detectFlareRemission()` comparaba visitas en orden inverso.
- **Fix**: Ordenar visitas cronológicamente (`slice().sort()`) antes de iterar.
- **Fix**: `detectFlareRemission()` ahora usa helper `getNumericScoreFromVisit()` con aliases robustos.
- **Fix**: Condiciones de umbral cambiadas de `<`/`>` a `<=`/`>=` para detectar remisiones con delta exacto al umbral.

#### 5. Chart LES 300×150 — `style_dashboard.css`
- **Causa**: `.chart-container` tenía solo `min-height: 320px` sin `height` explícita; Chart.js caía en tamaño por defecto cuando el contenedor no tenía altura calculada.
- **Fix**: Añadido `height: 320px` a `.chart-container`.

#### 6. Labels KPIs dinámicos
- **Fix**: Añadida actualización de `kpiPrimaryMetricLabel` y `kpiSecondaryMetricLabel` en `populatePatientKPIs()` usando `getMetricLabel()`.
- **Fix**: Añadidas métricas DAPSA, PASI, BSA a `getMetricLabel()`.

### Validación post-fix por paciente

| Paciente | KPIs | Selectores | Eventos | Chart size |
|---|---|---|---|---|
| DEMO-AR-001 | ✅ DAS28=2.1, CDAI=4.0 | ✅ DAS28/CDAI/SDAI | ✅ Adverse event | ✅ 624×322 |
| DEMO-ESPA-001 | ✅ BASDAI=1.9, ASDAS=1.2 | ✅ BASDAI/ASDAS | ✅ Remisión detectada | ✅ 624×322 |
| DEMO-APS-001 | ✅ RAPID3=3.0, PASI=1.2 | ✅ DAPSA/PASI/BSA | — | ✅ 624×322 |
| DEMO-LES-001 | ✅ SLEDAI-2K=1.0, SLICC=2.0 | ✅ SLEDAI-2K/SLICC | ✅ Remisión detectada | ✅ 624×322 |
| DEMO-SJOGREN-001 | ✅ ESSPRI=2.7, ESSDAI=4.0 | ✅ ESSPRI/ESSDAI | ✅ Remisión detectada | ✅ 624×322 |

### Archivos modificados
- `scripts/script_dashboard.js`
- `modules/treatmentEventsManager.js`
- `style_dashboard.css`

### Sintaxis validada
```bash
node --check scripts/script_dashboard.js  # OK
node --check modules/treatmentEventsManager.js  # OK
```

### Próximo paso
- Fase 12: Producción y cierre (tras confirmación de usuario).

---

## Fase 10 ejecutada — Estadísticas multipatología v2 (LES, Sjögren, APS mejorado)

**Fecha:** 2026-05-03

### Alcance
Soporte completo en estadísticas poblacionales para las 5 patologías: AR, ESPA, APS, LES y SJOGREN.

### Métricas nuevas añadidas
- LES: SLEDAI-2K, SLICC/ACR SDI, Dosis Prednisona
- Sjögren: ESSDAI, ESSPRI, EVA Sequedad Oral, EVA Sequedad Ocular, EVA Fatiga, EVA Dolor
- APS: DAPSA, PASI, LEI, BSA

### Umbrales de actividad nuevos
- SLEDAI-2K: Remisión≤2, Baja≤6, Moderada≤12, Alta>12
- ESSDAI: Remisión≤5, Baja≤14, Moderada≤20, Alta>20
- ESSPRI: Remisión≤3, Baja≤5, Moderada≤7, Alta>7
- DAPSA: Remisión≤4, Baja≤14, Moderada≤28, Alta>28
- PASI: Remisión≤3, Baja≤10, Moderada≤20, Alta>20
- Prednisona: Remisión≤5, Baja≤10, Moderada≤20, Alta>20

### KPIs y gráficos
- Donut de actividad: ramas específicas para LES (SLEDAI-2K), SJOGREN (ESSDAI), APS (DAPSA)
- Scatter: nuevas métricas en selectores X/Y
- Tabla de métricas: columnas específicas por patología
- Métrica principal por paciente: adaptativa por patología

### Archivos modificados
| Archivo | Cambios |
|---|---|
| `modules/dataManager.js` | +225 líneas: METRIC_FIELDS, resolveMetricKey, ACTIVITY_THRESHOLDS, calculateRealKPIs, generateRealChartData, metricColumnMap |
| `scripts/script_estadisticas.js` | +101 líneas: initializeFilters, syncActivityIndexForPathology, updateStatisticsOptionsByPathology, getDisplayMetricForPatient, updateMetricsDisplay |
| `estadisticas.html` | +7 líneas: nuevas opciones en filterActivityIndex |
| `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` | esta sección |

### Fixes postvalidación
**Fix crítico (commit `742f25e`):**
- `resolveMetricKey` no resolvía `'SLEDAI_2K'` → `'sledai_2k'` (con guión bajo) vs `'sledai2k'` (sin guión).
- Impacto: LES mostraba SLICC/ACR SDI como métrica de actividad en lugar de SLEDAI-2K; remisión siempre 0%.
- Solución: añadida condición `normalized === 'sledai_2k'` en `resolveMetricKey`.

### Pendiente menor
- **APS selector de índice**: si no hay datos DAPSA, el selector `filterActivityIndex` muestra "DAPSA" aunque la métrica efectiva usada sea HAQ. No bloquea validación funcional; queda como mejora UX.

### Sintaxis validada
```bash
node --check modules/dataManager.js      # OK
node --check scripts/script_estadisticas.js  # OK
node --check scripts/script_dashboard.js # OK
node --check modules/treatmentEventsManager.js  # OK
```

---

## Fase D2 ejecutada — Expansión cohorte demo v2 (30 pacientes)

**Fecha:** 2026-05-03

### Alcance
Ampliación de `scripts/generate_demo_db.py` para generar 6 pacientes por patología (30 total, 109 visitas). Los pacientes 001 se mantienen como casos longitudinales principales, pacientes 002-006 añaden variabilidad clínica.

### Cohorte generada
| Patología | Pacientes | Visitas | Variabilidad clínica |
|---|---|---|---|
| AR | 6 | 22 | Alta actividad+bio, respuesta parcial+comorbilidades, efecto adverso con switch, persistente, ECV previo |
| ESPA | 6 | 23 | Baja actividad, brote intercurrente, switch Adalimumab→Ixekizumab, moderada persistente, uveítis extraarticular |
| APS | 6 | 22 | Psoriasis PASI significativa, entesitis LEI, cambio FAME→bio, baja actividad, persistente con comorbilidades |
| LES | 6 | 21 | Baja estable, nefritis lúpica clase IV proteinuria 3g, cutáneo-articular, descenso prednisona 30→5mg, SLICC=5 daño crónico |
| SJOGREN | 6 | 21 | Sistémico alto Rituximab, sequedad predominante Cevimelina, fatiga/dolor dominante, moderado Rituximab, baja actividad |

### Estados prebiológico
- APTO: 12 pacientes
- EN_CURSO: 5 pacientes
- NO_APTO: 5 pacientes
- NO_EVALUADO: 9 pacientes
- Cambio intra-paciente: DEMO-LES-003 (NO_APTO→APTO en visita 4)

### Correcciones en validaciones
- `patient_visits`: ahora agrupa por ID_Paciente real (antes solo capturaba el primer paciente de cada hoja)
- `Fecha_Visita`: validación de orden cronológico ahora es intra-paciente (antes era inter-paciente y fallaba)
- Nuevo check: `>=5 pacientes por hoja`

### Archivos modificados
- `scripts/generate_demo_db.py` — +270 líneas (pacientes 002-006 × 5 patologías + fixes validaciones)
- `data/Hub_Clinico_Maestro_V2_DEMO.xlsx` — regenerado con 30 pacientes
- `docs/VALIDACION_MANUAL_DEMO_V2.md` — checklist expandido con 30 pacientes
- `docs/REPORTE_DIFERENCIAS_EXCEL_DEMO_V2.md` — auto-regenerado
- `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` — esta sección

### Validación posterior
```bash
python scripts/generate_demo_db.py  # 30 pacientes, 109 visitas, 6/hoja, todas validaciones OK
node --check scripts/script_dashboard.js  # OK
node --check modules/treatmentEventsManager.js  # OK
```

---

## Fase 12 ejecutada — Cierre documental y preparación de PR

**Fecha:** 2026-05-03

### Alcance
Cierre de la implementación Reuma v2: documentación final, validación E2E, preparación de rama para PR/merge.

### Validación E2E resultado
- **Resultado: APTO**
- 30 pacientes demo validados
- 109 visitas longitudinales
- 5 patologías funcionales (AR, ESPA, APS, LES, SJOGREN)
- Dashboards individuales: KPIs correctos por patología
- Estadísticas poblacionales: métricas adaptativas
- Solicitud FH: operativa en 5 patologías
- Prebiológico: 4 estados funcionales
- Consola JS: 0 errores críticos
- Sintaxis JS: 12/12 archivos pasan `node --check`

### Documentos creados/actualizados
| Archivo | Acción |
|---|---|
| `CHANGELOG.md` | Creado — resumen de release v2.0.0 |
| `docs/RESUMEN_RELEASE_REUMA_V2.md` | Creado — resumen ejecutivo para revisión |
| `docs/CHECKLIST_E2E_CLINICO_V2.md` | Actualizado — resultado APTO, incidencias documentadas |
| `docs/PLAN_IMPLEMENTACION_REUMA_V2.md` | Actualizado — sección Fase 12 |

### Estado git
```bash
git rev-list --left-right --count main...feature/reuma-v2-prebiologico-fh-les-sjogren
# 0 39
```
- Rama: `feature/reuma-v2-prebiologico-fh-les-sjogren`
- Commits por delante de main: 39
- Commits por detrás de main: 0
- Working tree: limpio
- Remoto sincronizado: ✅

### Incidencias
| # | Descripción | Severidad | Estado |
|---|---|---|---|
| 1 | `resolveMetricKey` SLEDAI_2K (guion bajo) | Crítica (solo stats LES) | **RESUELTA** commit `742f25e` |
| 2 | APS/DAPSA: DAPSA como métrica principal cuando existe; fallback HAQ para compatibilidad | Baja / No bloqueante | **NO APLICA** — En el contrato final, APs tendrá DAPSA poblado |

### Riesgos conocidos
1. `Tratamiento_Actual` texto libre — detección de cambios por string puede ser frágil.
2. Eventos terapéuticos derivados de visitas — no tabla propia.
3. Prebiológico en `sessionStorage` — se pierde al limpiar navegador.

### Pendientes no bloqueantes
- Exportación de estadísticas a CSV (no implementada).
- Checklist SLICC ítem por ítem (actual: entrada estructurada por dominios).
- Mejora UX selector APS cuando no hay DAPSA.

### Recomendación
**APTO para PR/merge a `main`.**

---

## HARDENING-2C ejecutado — Coherencia clínica de umbrales y cálculo incompleto

### Umbrales corregidos
- SLEDAI-2K: unificado a ≤2 remisión / ≤6 baja / ≤12 moderada / >12 alta
- ESSDAI: unificado a <5 baja / 5–13 moderada / ≥14 alta
- DAPSA: eventos APs remissionThreshold 5→4
- BASDAI: dataManager remission 2→4
- RAPID3: eliminado corte inexistente en 24
- HAQ: alineado con criterios dataManager/hubTools

### Calculadoras protegidas frente a datos incompletos
- BASDAI: requiere 6/6 campos
- ASDAS: requiere variables comunes + PCR o VSG
- HAQ: requiere ≥6/8 categorías
- RAPID3: requiere 3/3 componentes
- DAS28: requiere NAD+NAT+EVA + (PCR|VSG)
- CDAI: requiere 4/4 campos
- SDAI: requiere 5/5 campos
- ESSPRI: requiere 3/3 campos
- LEI: devuelve '' si leiPuntos vacío

### Calculadoras no modificadas
- SLEDAI-2K, SLICC/ACR SDI, ESSDAI: en estas 0 puede representar ausencia de ítem/dominio
- MDA: demasiado invasivo para esta fase; documentado como pendiente

### Validaciones realizadas
- `node --check` en 4 archivos modificados

### Pendientes de validación clínica
- MDA con datos incompletos
- Validación manual en demo de cada patología

---

## DEBT-1 ejecutado — MDA protegido frente a datos incompletos

### Regla de completitud aplicada
MDA solo se considera evaluable cuando existen datos válidos en todos los bloques clínicos mínimos:
- Recuento articular: `nat` y `nad`
- Piel: `pasiValue` o `bsaValue`
- Entesitis: `lei`
- PROs: `evaDolor` y `evaGlobal`
- Función: `haq`

### Comportamiento implementado
- Si falta algún bloque clave, `calcularMDA()` devuelve `evaluable: false`, `categoria: 'Incompleto'`, `criterios: []`, `cumplidos: 0` y `mdaAlcanzado: false`.
- Los campos ausentes o inválidos no se convierten a 0.
- El valor 0 solo cuenta si está explícitamente informado como dato válido.
- Si los bloques mínimos están presentes, MDA se calcula con los criterios previos y añade `evaluable: true`.
- La categoría final queda como `MDA alcanzado` si cumple ≥5 criterios o `MDA no alcanzado` si cumple <5.

### Validaciones realizadas
- `calcularMDA({})` debe devolver `Incompleto`.
- `calcularMDA()` con solo `nat/nad` debe devolver `Incompleto`.
- `calcularMDA()` con todos los bloques debe ser evaluable.
- ≥5 criterios cumplidos debe marcar `MDA alcanzado`.
- <5 criterios cumplidos debe marcar `MDA no alcanzado`.

---

## DEBT-2 ejecutado — activityCutoffs legacy alineado con Reuma v2

### Métricas añadidas/corregidas en `HubTools.dashboard.activityCutoffs`
- DAPSA: remisión 4, baja actividad 14, moderada 28, alta >=28.
- SLEDAI-2K: remisión 2, baja actividad 6, moderada 12, alta >=12.
- ESSDAI: baja <5, moderada 5-13, alta >=14.
- ESSPRI: remisión 3, baja actividad 5, moderada 7, alta >=7.
- PASI: remisión 1, baja actividad 3, moderada 10, alta >=10.
- BSA: remisión 3, moderada 10, alta >=10.
- LEI: corregido a escala 0-6, con <=1 sin/mínima entesitis, <=3 leve, <=5 moderada y >5 alta.

### Categorización ampliada
- `categorizeScore()` reconoce DAPSA, SLEDAI-2K, ESSDAI, ESSPRI, PASI y BSA.
- Se mantienen las fórmulas clínicas existentes sin cambios.
- Se aceptan alias normalizados para SLEDAI-2K (`sledai2k`, `SLEDAI-2K`, `sledai_2k`).

### Deuda pendiente
- Centralizar umbrales clínicos en un futuro `clinicalThresholds.js` para evitar duplicidad entre dashboard, estadísticas, eventos y calculadoras.

---

## DEBT-3 ejecutado — Reducción de logging ruidoso en formController

### Cambios aplicados
- Añadido `FORM_DEBUG = false` en `modules/formController.js`.
- Añadidos helpers `debugLog()` y `debugWarn()`.
- Logs informativos de show/hide, visibilidad por patología, colapsables, prefill, select de fármacos y wiring/recalculo de scores pasan a `debugLog()` o `debugWarn()`.

### Logs mantenidos
- `console.error` se mantiene para errores reales.
- `console.warn` funcional se mantiene cuando indica ausencia de datos de prefill o fármacos no encontrados.
- Los avisos genéricos de elementos no encontrados en show/hide quedan detrás de `FORM_DEBUG` porque son esperables según patología/formulario.

### Deuda pendiente
- Si se necesita depuración clínica puntual, activar temporalmente `FORM_DEBUG = true` durante la sesión de desarrollo y volver a `false` antes de validar.

---

*Plan de implementación Reuma v2 — HARDENING EN CURSO*
*Total de fases ejecutadas: 12 + HARDENING-1/2A/2C*
*Rama: feature/reuma-v2-prebiologico-fh-les-sjogren*
*Estado: Preparando para revisión externa*
