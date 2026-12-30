# PREGUNTAS ABIERTAS (27-10-2026)

Reuma · IDs del maestro del VPS. [Q19 y Q20](ops/tramos/REU-INT4.md) tienen interfaz aplicada en #1221. Mantener la revisión clínica de escalas y procedencia. Siguen separados Q17–18 (MDA, BASDAI y BASFI) y Q21 (plan previo). Q22: decisión de mínimos AR acordada en [REU-20](ops/tramos/REU-20.md), aplicada y validada por Sil; la issue #1242 acredita integración. Q23: periodicidad decidida e implementada en [REU-19A/C](ops/tramos/REU-19AC.md); falta evaluación clínica en destino.

Lo que **no se puede resolver técnicamente**: falta una fuente, una decisión clínica o del equipo. Una línea por pregunta, con quién debe responder. Los agentes no las contestan por inferencia.

## Reconciliación 03-10 (OCT-OPEN)
Fuente: `docs/ops/audits/PROMUEVE_PRODUCT_RECONCILIATION_20261003.md`.

| ID | Pregunta | Quién responde |
|---|---|---|
| OCT-OPEN-001…003 | Ventana, frecuencia y destinatario de las recogidas pendientes | Equipo FH Cáceres |
| OCT-OPEN-004 | ¿La primera dispensación de un add-on va en Primera Visita o en Seguimiento? | Equipo FH |
| OCT-OPEN-005 | Eccema de manos | Dermatología |
| OCT-OPEN-006 | Lista de biosimilares | Farmacia |
| OCT-OPEN-007 | Qué variaciones entre Badajoz y Mérida se configuran | Sil, tras las revisiones de proceso |
| OCT-OPEN-008 | Alcance del Control Plane / form-builder | Sil (Freeze: diferido) |
| OCT-OPEN-010…013 | Renovaciones: duración, suspensión, organización por lotes, precedencia de `valid_until` | Farmacia + Enfermería |

## Renovaciones
REN-OPEN-001…008: ver `docs/architecture/TREATMENT_LIFECYCLE_ENGINE_Y_RENOVACIONES_20260714.md` y `docs/contracts/FARMACIA_RENEWAL_HANDOFF_CONTRACT.md`.

## Clínicas de Reuma
- **PCR por hospital:** valores que constan como autoridad de Sil (Badajoz mg/dL; Mérida y Cáceres mg/L). Falta contrastarlos con una fuente versionada.
- **BASFI** · Resuelta la captura y el cálculo en EspA (ver DECISIONES, 05-12, #1075). Pendiente el alcance estadístico. La redacción BASDAI fue revisada y validada para la demo en REU-19A/C; queda la validación profesional de la formulación.
- **LES y Sjögren:** lo decide el equipo clínico.

## Etiquetas de puntuación del Quick View (hallazgo 26-10)
- ~~**DLQI:**~~ RESUELTO (Sil, 08-11): Quick View y dashboards usan 0–1 «Sin efecto», 2–5 «Efecto pequeño», 6–10 «Efecto moderado», 11–20 «Efecto grave», 21–30 «Efecto muy grave».
- **IHS4 y HAQ:** cortes por confirmar con Dermatología/Farmacia contra una fuente citada (no confirmados en esta sesión).
- Solo afecta a la etiqueta visual de la ficha rápida; datos sintéticos.

## Farmacia
- Neoplasias en pacientes con biológicos (petición de Cáceres, 11-06): 6 preguntas clínicas abiertas.
- Comorbilidades y actividad clínica en la cohorte raw.
- Nomenclatura SES de programas FH (SIL-REV-001): falta la fuente.
- Medicación especial (ensayo, compasivo, extranjera; SIL-REV-020): requiere discovery.
- ~~«Revisión de línea» en el tipo de movimiento de Seguimiento~~ RESUELTO (Sil, 08-11): no aporta; el desplegable queda en Sin cambios, Optimización y Suspensión. El valor `revision_linea` se sigue leyendo en datos antiguos.
- Prebiológico (QA #676, Sil 08-11, para el grupo de trabajo): hoy el veredicto prebiológico (completo/bloqueado) solo se calcula en Pendientes; Inicio y Validación no usan `FarmaciaPrebiologico` y el módulo no produce «incompleto». ¿Deben las tres pantallas mostrar el mismo veredicto?

## EA
- Decidido el 27-10: se cierra «EA v1 demo» (ver `docs/DECISIONES.md`).
- Continuidad/recurrencia (T02/T03) y exportación longitudinal: se piden después, con uso real.
- Perfiles FHIR/openEHR: decisión del SES. FEDRA: autorización SES/AEMPS.
- **G3 · Columnas EA en el CSV de Estadísticas** (pendiente desde 08-11): ¿cómo se representan varios episodios EA por paciente (0..N) en un CSV de una fila por paciente? Los contratos prohíben hoy modificar el CSV de 37 columnas y empaquetar JSON en celdas (`docs/contracts/FARMACIA_ANALYTICAL_LONGITUDINAL_EXPORT_V1.md` §4; `docs/contracts/FH_EA_0N_SPEC_V0_5_PRODUCT_BASE_20261018.md` D12, D13). Opciones sobre la mesa: un CSV EA aparte con una fila por evaluación, o columnas resumen en el CSV actual (obliga a actualizar 4 checks que fijan 37 columnas). Sin gravedad ni MedDRA en los datos. Responde: grupo de trabajo de Farmacia / Sil.
- **G1 · Codificación MedDRA/CTCAE reales** (pendiente desde 08-11; #777, PR #778): qué diccionario, versión y licencia, y quién codifica. Hoy solo se muestra «pendiente de codificar»; nunca se inventan códigos. Responde: grupo de trabajo de Farmacia / Sil.

## Seguimiento (EA)
- ¿Un «Otros fármaco» de tipo *Concomitante* cuenta como línea de la visita igual que el *Tratamiento activo previo / línea existente*? (RESUELTA por Sil 07-11: sí; *Biológico previo/histórico* y *Exposición* no son activos y siguen en `related_treatments_json`). Resto RESUELTA → ver DECISIONES (07-11, «otros fármacos activos = líneas propias»).

## Infraestructura (SES)
- Elección entre rutas A/B1/B2/C y qué permisos concede SESATIC (Power Automate HTTP bloqueado por Premium en el entorno de prueba del 17-09).
- Farmatool/Presalud: versión, API y permisos.

## Documentación
- Dos referencias de la plantilla Derma→FH (`D17_EXT_V1` fuera del repo y la «HISTORICAL_REFERENCE» de #501 que no está en el repo): ¿cuál es la última?

## Cómo mantenerlo
Al responder una pregunta, moverla a `docs/DECISIONES.md` con la fecha y quién respondió. No borrar la fila: marcarla `RESUELTA → ver DECISIONES`.
