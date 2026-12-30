# AGENTS.md — Hub Clínico Badajoz / PROMueve Extremadura

## ReumaNEXus · lectura obligatoria por alcance

Solo para trabajos que afecten a ReumaNEXus, incluidos cambios compartidos con impacto en Reuma, todo agente, revisor o subagente debe leer la [continuidad de ReumaNEXus](docs/reuma/CONTINUIDAD_REUMANEXUS.md) y cumplir su sección 1 antes de diagnosticar, planificar, auditar o editar. Al delegar, incluir la ruta y exigir constancia de lectura, base comprobada, decisiones protegidas y alcance residual. Al cerrar, aplicar la sección 7. Esta regla no concede permisos ni se aplica a proyectos ajenos.

Status: **CURRENT LOCAL EXECUTION POLICY — Atenea C-087**

This repository is a clinical product. Accepted issue/WO/spec authority and clinical safety outrank speed, aesthetics or speculative expansion. Atenea supplies execution routing; PROMueve remains product/domain authority.

## Integración rápida en todos los servicios · NEXUS-CI4

- Preparar una sola subida revisada. En el VPS probar únicamente el recorrido afectado, conservar evidencia de la revisión válida y ejecutar el control rápido obligatorio sobre el commit limpio. No repetir verify:nexus en local.
- Antes de fusionar, confirmar autorización, base actualizada, SHA vigente y éxito de Deterministic suite. Revisar también los demás controles exigidos. GitHub reparte la batería en un grupo general y dos de navegador. No lanzar otra ejecución si la actual sigue en curso.
- Tras integrar, comprobar por separado el despliegue de Pages, el SHA servido y los recursos afectados. Verificar el enlace al resultado de la PR en el resumen de Actions o esperar el control completo de respaldo si no hay equivalencia demostrable. Un despliegue correcto no sustituye al resultado de los controles.
- Si falla, corregir la causa y repetir solo lo afectado localmente. Reservar el lanzamiento manual completo para incidencias justificadas. Registrar tiempos, resultado y evidencia en el relevo. Mantener las comprobaciones nocturnas y conservar las ramas según lo acordado.

## NEXUS-INT-01 · Coordinación de todos los hilos

Antes de editar o retomar un cambio, consulta el [protocolo común](docs/ops/TRABAJO_PARALELO.md), la rama publicada y las PR. Desde el worktree ejecuta `python3 tools/nexus_paralelo.py panorama`. En el VPS también está disponible la copia operativa `../../bin/nexus_paralelo.py`. Reserva rutas y temas antes de escribir. Amplía la reserva antes de cambiar el alcance. Ejecuta `comprobar WO` antes de subir y libera solo tu propia reserva tras registrar el cierre. Los agentes de otros clones deben contrastar las PR, las fichas y el Kanban. Una reserva o un control en verde nunca conceden autorización de GitHub.

## Revisar un circuito sin repetir diagnósticos

Anota rama y SHA de trabajo, base remota, última publicación comprobada y PR que afectan al recorrido. Contrasta los cambios ya integrados y pendientes por contenido. Repite el caso anterior sobre la base vigente antes de reabrirlo. Un fallo de caché, una mejora pendiente en otra rama y una regresión publicada requieren acciones distintas.

Empieza por las tareas habituales del profesional y la relectura de lo guardado. Separa fallos reproducidos, riesgos infrecuentes y supuestos sin demostrar. Explica impacto y exposición por separado. Sin observaciones de uso, la frecuencia es desconocida. Registra el camino de pantalla, el dato sintético y la salida observada. Evita confirmaciones rutinarias para cubrir excepciones. Localiza la función común y prueba sus consumidores antes de crear otra regla. Sigue el [método del manual](docs/manual-tecnico/10-mantenimiento.md#revision-circuito).

## Read only what the work needs

For bounded engineering work:

1. the accepted issue/WO or durable execution handoff;
2. `docs/INDEX.md` and `docs/ops/WORK_ORDER_STATUS.md` only when needed to resolve current project authority;
3. the live spec/ledger explicitly cited by the work;
4. `CODING_STANDARDS.md`;
5. `docs/ATENEA_EXECUTION_ROUTING_V0.md` for Atenea role bindings;
6. relevant code/tests/oracles.

Do not load historical Gentle/Pi/RDD/4R/OpenCode V1 material or broad product/shaping documents by ritual. Durable repository authority beats remembered SHAs, prior chat and auxiliary memory.

## Start from the existing situation

Antes de proponer un paso, estimar el esfuerzo o consultar a la responsable de producto, identifica las decisiones vigentes y el alcance en estos puntos.

- Los acuerdos en `docs/DECISIONES.md`, las dudas en `docs/PREGUNTAS_ABIERTAS.md` y los contratos aplicables en `docs/contracts/`.
- El funcionamiento del formulario de referencia en Validación, Primera visita y Seguimiento.
- La cadena de datos desde la captura hasta la relectura. Comprueba el formato de cada libro en su contrato y lector. En el candidato local, el libro de continuidad de Farmacia usa 168 columnas (154 de V2 y 14 de extensión). Enfermería y Reuma tienen contratos propios. Consulta el [recorrido aplicable](docs/manual-tecnico/11-flujos-funcionales.md).

Follow existing patterns (e.g. act-scoped ids). Ask only what is a genuine clinical/product choice not settled in the repo, and say where you looked. Never call a change "small" before checking the formats and consumers it crosses.

## C-087 execution boundary

Normal execution uses native OpenCode V2 2.0.26 (2.0.22 is a historical baseline) + upstream Matt skills. Standard `volume` writes with DeepSeek V4 Flash; Standard `complex` writes with GLM 5.3 Flash high. Cost policy and risk class are independent. No silent fallback or mid-unit route change.

The primary coordinator owns `/implement`/`/implement-spec`, one canonical Standards + Spec review and any fresh finding-scoped correction dispatch. Implementation workers implement/TDD and return a fixed candidate only. Review start closes the writer. At most two fresh corrections are allowed for the same authorized findings.

Delegate by child-readable authority: prefer a repo-local handoff readable from the child worktree; otherwise send the compact phase-specific capsule defined by current Atenea. Never make a child verdict depend on `/outbox`, `/tmp`, another worktree or another denied external path, and do not duplicate the complete handoff/policy corpus.

Writers run focused TDD and the smallest relevant deterministic checks. Broad/full suites default to justified integration/publication boundaries, not every writer slice. Correctors close supplied findings with focused evidence and do not perform open-ended sibling audits.

Specialized product/fidelity safeguards are conditional on the accepted work and concrete material risk, not routine execution gates. Do not add implementation searches, sibling audits or tests by default. If implementation discovers a material product/architecture/privacy/clinical/data-semantics choice or material out-of-envelope affected surface, HUMAN STOP.

Herdr is user-owned persistent operator infrastructure; do not launch/restart/stop it. Ordinary visible execution is `opencode .`. Do not use `--pure` or V1 configuration.

## Encargos de NaN en Nexus (DIA adaptado, 08-11)

Aplica solo cuando la sesión llega por `opencode run -m nan/<modelo>` con un prompt que dice «Eres el implementador» y apunta a un `PLAN_EJECUTOR_*.md`. El encargo lo escribe y lo audita el lead de Nexus (Claude); este apartado no sustituye la política C-087 de arriba.

- En ese caso eres el IMPLEMENTADOR (writer): tienes permiso y obligación de editar tú mismo los ficheros que el plan permite. No te comportes como coordinador ni pidas que otra sesión escriba.
- Está PROHIBIDO delegar: no lances implementadores, workers, subagentes ni tareas. Implementa tú y comprueba.
- Toca solo los ficheros que el plan lista como permitidos. No edites tests, checks, fixtures ni documentos salvo que el plan lo diga. Sin git, sin instalar nada.
- Reglas de código fijas: `createElement`/`textContent` y nunca `innerHTML`, sin estilos en línea, colores y medidas solo con variables `--nx-*` (`DESIGN.md`). Scripts de página existentes: ES5 hasta que se migre su pantalla; código nuevo de `modules/nexus/` y piezas `nx-*`: módulos ES (ADR-010).
- No añadas lógica cuyo único fin sea pasar un test: si un test parece contradictorio con el plan, PARA y descríbelo.
- Termina con un resumen corto: líneas +/− por fichero, resultado de cada comando y cualquier lógica añadida solo para pasar un test.

## Repository / Git authority

- Canonical V4 branch: `promueve/nexus-v4`.
- Work from the exact prepared base in an isolated worktree.
- Preserve unrelated work; no broad reset/clean/restore.
- No force-push, hidden rebase/history rewrite, push, PR, merge, deploy or worktree deletion without explicit authority.
- A review PASS never grants publication authority.
- GitHub Pages publishes only `promueve/nexus-v4`; open PRs are not live there.

## Cierre y sincronización de entregas

1. Antes de escribir, contrasta GitHub y el VPS. Identifica la rama base, su SHA, el HEAD de trabajo, el estado del índice y los archivos sin seguimiento. Revisa las PR y el proyecto **Nexus · Piloto y pendientes**. Registra el alcance, la reversión y las comprobaciones en la orden de trabajo.
2. Distingue la autorización para modificar, crear una issue, aprobarla, hacer commit, subir una rama, abrir PR, integrar y desplegar. Respeta las exclusiones explícitas. Un «adelante» solo cubre la propuesta concreta. Antes de abrir PR, confirma que la issue corresponde al trabajo y tiene `status:approved`. Evita reutilizar otra por afinidad. Si falta autorización para publicar, conserva una referencia recuperable y deja indicado el paso pendiente.
3. Revisa el contenido que se va a confirmar. Separa commits por finalidad. Excluye pacientes, identificadores reales, exportaciones clínicas, secretos, direcciones privadas, dependencias instaladas, capturas de prueba y artefactos generados ajenos al cambio. No incluyas trabajo concurrente. Registra el hash de la referencia y el modo de recuperarla en el entorno autorizado.
4. Antes de subir, valida el mapa y las dependencias, ejecuta las pruebas dirigidas y el control rápido sobre el commit en limpio. Comprueba el diff completo respecto a la base de la PR. Si el repositorio de origen es un espejo, usa un destino explícito para una sola rama. Nunca uses un push de espejo. Verifica después que el SHA remoto coincide con el local.
5. Contrasta el número, el estado, la base y la rama de cada PR y sus controles para el SHA vigente. Si hay PR encadenadas, registra la dependencia, el orden y los cambios que la rama anterior haya recibido después. Revisa la base de las siguientes antes de integrar. Distingue el resultado inicial de las repeticiones. La verificación de CI completa se ejecuta en GitHub. Registra la interacción de navegador y los límites del entorno por separado.
6. Reconciliación final en el mismo tramo. Contrasta el índice, el estado de WO, contratos y manual afectados con el backlog y el relevo del VPS. Vincula cada issue autorizada al proyecto y comprueba su estado desde GitHub. Mientras falte revisión o integración, mantén la tarjeta en curso. Una PR abierta no acredita integración ni publicación en Pages. Registra por separado el SHA servido en una vista privada, el de la rama y el desplegado.
7. Informa de los commits y PR, del estado de los controles y de qué cambios siguen solo en el VPS. Señala cualquier discrepancia y el siguiente paso. No declares sincronizada una entrega con archivos relevantes sin explicar, referencias distintas o publicación sin comprobar. Sin autorización expresa de merge, deja las PR abiertas y sin auto-merge.

## Clinical safety invariants

Never infer from drug name, catalogue, prior treatment, label, tray or missing data:
- dose, route, schedule, presentation, induction or duration;
- renewal, switch or add-on;
- causality, validation outcome or therapeutic line.

The catalogue may identify/select; it does not decide therapeutic data. Requested treatment is not validated treatment. Missing data stays blank/unknown/pending. Use synthetic/demo data only; no real patient data, secrets or credentials.

MedDRA and CTCAE coding for adverse events is documented only (spec v0.5 D14, gate G1) and not implemented: never invent or infer codes; the visible placeholder is "Término codificado: pendiente de codificar".

## Engineering / QA

Read `CODING_STANDARDS.md` before product code changes. Existing tests/oracles and supported browser interaction are evidence; passing tests alone is not product proof. Do not weaken accepted oracles to fit an implementation. Do not add logic whose only purpose is to pass a test.

For UI work, verify the supported interaction actually demonstrates the requested behavior. DOM tampering or impossible fixtures do not count.

Newly discovered debt stays separate from the requested change unless current authority explicitly includes it.

### Pruebas estrictamente necesarias · norma para todos los agentes

- Antes de probar, identifica el cambio, qué podría romper y la comprobación mínima que lo demostraría. Reutiliza la evidencia válida del mismo código y entorno. Si colaboran varios agentes, reparte las comprobaciones y comparte los resultados.
- Para un cambio solo documental, revisa el contenido, los enlaces afectados y el diff. Para un cambio funcional, prueba el recorrido afectado y solo los consumidores que puedan verse alterados. Si cambia la interfaz, comprueba la interacción real. Si cambia un dato clínico, comprueba su conservación en las salidas afectadas.
- Tras un fallo, reproduce el caso y repite solo lo afectado por la corrección. Amplía la cobertura únicamente ante un riesgo concreto o un fallo que lo justifique. Si la evidencia ya acredita el criterio de aceptación, detente.
- Respeta los controles obligatorios de entrega. No dupliques en local la batería de GitHub ni relances una comprobación en curso. Tras publicar, verifica la versión servida y limita la prueba funcional a lo que dependa del despliegue. No repitas en Pages la revisión ya validada en Tailscale por rutina.

### Mantenimiento de Nexus

- Antes de añadir una regla, localiza su implementación y quién la consume. Usa el [mapa de recursos](docs/manual-tecnico/09-dependencias.md) y contrástalo con la [matriz funcional](docs/manual-tecnico/10-mantenimiento.md). Comprueba llamadas y eventos en el código. Limita la búsqueda al cambio autorizado.
- Sigue los apartados 2, 5 y 6 de [CODING_STANDARDS.md](CODING_STANDARDS.md). Si varias vistas aplican la misma decisión, mantenla en una función común del dominio correspondiente. Si difieren, indica el caso que justifica mantenerlas separadas. Un hallazgo fuera de alcance queda registrado para otra intervención.
- Al sustituir una implementación, comprueba consumidores indirectos, compatibilidad y pruebas antes de retirarla. Amplía la prueba existente y comprueba el resultado en las salidas afectadas. Conserva los casos que protegen comportamiento vigente.
- Al cerrar, detalla qué se reutilizó o retiró, qué cambió en entrada, persistencia y relectura, qué se comprobó y qué queda pendiente. Actualiza los capítulos afectados, los contratos y el estado cuando cambien. Si no tienes permiso de edición documental, entrega el cambio exacto al responsable de la tarea. Distingue siempre candidato local, publicación y validación de centro.

## Documentation / memory

Reconcile live project docs only when the accepted work changes durable project state, and do it in the same PR as the change; do not open separate post-merge documentation PRs or WO/amendment/verdict documents. One issue per feature carries its task checklist (see `docs/agents/issue-tracker.md`). Engram/conversation memory is auxiliary and never authority for current HEAD, branch, PR or frontier state.


## Conditional Visual/UX v1 for future Free/Standard units

Cora fixes Implementation focus, UI impact, Visual authority, Visual viewport/state and Visual witness in every NEW approved Free/Standard handoff. See docs/ATENEA_EXECUTION_ROUTING_V0.md and the relevant Free/Standard Visual/UX routing document. Fidelity requires actual approved PNG pixels, a frozen SHA256 and a matched browser-rendered candidate screenshot. An exploratory or conversational design is not a pinned published visual master. Visual/UX is a conditional third read-only axis for the same candidate, never an extra Matt lifecycle or correction budget. No running Train changes, no Go/OpenAI experimental rerouting, no automatic model fallback, and no patient/clinical data or secrets in external visual evidence.

## OpenAI Sprint / Frontier and preparation prompt — C-087 (2026-10-17)

For NEW accepted work use docs/CORA_TICKET_TRAIN_PREPARATION_PROMPT_C087.md as the Cora operator preparation reference. The accepted PROMueve WO, clinical safety, local project documentation and approved handoffs outrank the reusable generic prompt. Do not reselect a ticket already approved; prepare only the next bounded unit.

Sprint (volume) and Frontier (complex) are OPERATIVE solely after EXPLICIT human activation for each NEW unit. Retain literally `cost_policy: openai_experimental` (legacy machine key); do not auto-activate by reset, usage, default, or fallback, and do not change profiles mid-unit. With `UI impact: quality` or `fidelity`, Standard and Spec remain mandatory and a fresh read-only OpenAI Visual/UX reviewer is conditional on actual rendered image evidence on the same fixed candidate; the maximum two finding-scoped corrections is shared. For `none` no Visual/UX reviewer. Missing actual pixel transport, authority or provider privacy permission means INCOMPLETE_VISUAL_EVIDENCE / HUMAN STOP.

Free and Standard already published by PR #780 remain unchanged. Go is unchanged and receives no third Visual/UX reviewer. Existing OpenCode sessions, handoffs, product code and clinical data are not modified by this protocol update.

## Thin writer/review recovery — C-087 PR #156

For the NEXT human-approved unit at a CLEAN launch boundary, read docs/C087_THIN_WRITER_REVIEW_AND_EVIDENCE_RECOVERY_20261017.md plus the accepted repo-local handoff. One authorized unit uses one coherent implementer session. Empty child output is INCOMPLETE_WRITER_RESULT, investigated read-only, continued at most once in the SAME identifiable idle session if supported, else HUMAN STOP. No invented writer phases, probes, fresh retries or additional review cycles.

Standards and Spec always review the SAME fixed SHA; conditional Visual/UX joins the same review window only where authorized. Prefer concurrent independent dispatch when supported, else complete axes once and consolidate findings BEFORE correction. At most two fresh corrector attempts per unit. Reuse focal tests and sanitized browser screenshots; simulated auth is not real persistence. Launch prompts must be POINTER-FIRST: approved handoff + exact authorized unit + STOP checkpoint, not repeated protocol/model matrix.

Project clinical/design authority, previous handoffs, local Go model binding and permissions, human-only OpenAI profile activation, Go's absence of Visual/UX, and all active Herdr/OpenCode sessions remain unchanged. This sync prepares future units only.
