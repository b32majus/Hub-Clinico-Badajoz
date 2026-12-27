# Engineering Coding Standards

This file contains the repository's stable horizontal engineering guardrails.

It does **not** define an execution sequence. Under Atenea C-084, upstream Matt skills own the applicable implementation/review method when their workflow is invoked; this file supplies repository guardrails rather than a second orchestration lifecycle. Machine-decidable rules belong in deterministic repo tooling. Deterministic evidence is the first-line acceptance signal; semantic review follows the current C-084/Matt path when applicable.

## 1. Keep changes scoped

Make the smallest coherent change that satisfies the current contract.

Do not refactor, rename, reorganize or "clean up" unrelated code unless doing so is necessary to implement the requested behavior safely.

If unrelated debt or defects are discovered, report them separately rather than silently expanding the change.

## 2. Prefer changeability over cleverness

Choose designs that are easy to understand, modify and delete.

Do not add speculative abstractions, indirection, generic frameworks, services or extension points without demonstrated change pressure.

A locally explicit design is preferable to a globally "flexible" one that increases cognitive or operational cost.

Do not abstract repetition merely because code looks similar. Deduplicate when repeated code represents the same knowledge, rule or reason to change; keep coincidentally similar behavior separate.

Before adding a function, component, style or variable, search the repository for an existing one that does the same job and reuse it. If you still create a new one, state in your report what you searched for and why the existing one did not fit.

Keep behavior that changes for the same reason close enough to understand and modify coherently. Avoid scattering one logical change across unrelated modules without a demonstrated boundary that earns the separation.

## 3. Follow local consistency and expose intent

Respect the established architecture, vocabulary and conventions of the code being changed unless the work explicitly changes those conventions.

Do not introduce a new architectural or stylistic pattern merely because it is attractive in isolation.

When a local convention is actively harmful to the requested change, make that conflict explicit and change it deliberately rather than drifting into a second competing pattern.

Names should expose domain intent. Avoid vague, generic or misleading names that require implementation knowledge or explanatory comments to understand what a concept represents. Prefer the repository's established domain vocabulary.

## 4. Introduce seams and abstractions only under real pressure

Introduce interfaces, adapters or abstraction seams when there is demonstrated variation, substitution, isolation or testability pressure.

Do not create abstraction layers for hypothetical future implementations or merely to satisfy a design pattern.

Prefer the simplest boundary that preserves locality and lets the current behavior be changed or tested safely.

## 5. Preserve one authority and remove obsolete design

Do not create competing sources of truth for the same durable fact.

When a contract changes, remove code, tests, adapters and branches of design that no longer serve a real supported behavior.

Backward compatibility, migrations or temporary dual paths are justified only when a real consumer, persisted contract or rollout requires them. Give temporary compatibility a retirement condition.

Record durable, non-obvious architectural or domain decisions in the repository's normal authority surface (for example `CONTEXT.md`, ADRs, specs or canonical product docs), not only in chat, commit messages or agent memory.

### Aplicación en Nexus

1. **Compartir una decisión.** Compara entradas, identidad, tratamiento de ausencias, resultado y motivos para cambiar. Si coinciden, concentra el cálculo en el módulo que lo conoce y deja a cada vista el formato y la interacción. Prueba el mismo caso desde los consumidores afectados. No conviertas dos reglas clínicas distintas en una sola por similitud de sintaxis.
2. **Retirar una pieza.** Revisa importaciones, manejadores de eventos, identificadores generados, componentes globales, CSS heredado, almacenamiento y formatos anteriores. La ausencia de una referencia literal solo identifica un candidato. Ante un consumidor desconocido, conserva la pieza y documenta qué falta confirmar. Dentro del alcance, elimina las conexiones y pruebas exclusivas del comportamiento retirado. Mantén las pruebas de seguridad y compatibilidad vigentes.
3. **Probar el cambio.** Comprueba un caso válido y el límite que puede fallar. Si el dato persiste, incluye una recarga, un segundo paciente o un segundo envío según el riesgo. Para navegación por teclado, estilos o visibilidad, comprueba la interacción o representación afectada. Consulta la [guía de mantenimiento](docs/manual-tecnico/10-mantenimiento.md).

## 6. Technical debt must be intentional

Technical debt may be accepted when the trade-off is worth it, but it must be visible, bounded and owned by a person, team, issue or explicit remediation condition.

Do not silently accumulate compatibility layers, TODO architecture, duplicated implementations or temporary shortcuts as permanent design.

En el registro existente de la tarea identifica el riesgo, la evidencia reproducible, los consumidores afectados, la medida provisional, el responsable o condición de revisión y la prueba que permitiría cerrar la deuda. Distingue sospecha, defecto reproducido y reparación verificada. Si el alcance excluye modificar el registro, deja esos datos en el informe. Evita inventarios paralelos.

## 7. Verification must be meaningful

Prefer deterministic verification that can independently disagree with the implementation.

Do not add tautological tests or checks that merely restate the implementation.

Use the upstream TDD method when its trigger applies. Do not force TDD for wiring-only, generated, declarative or purely visual changes when it would provide no independent oracle.

Negative and adversarial verification should be proportional to actual risk, especially around authorization, parsing, trust boundaries, migrations, failure/retry behavior, state transitions and destructive operations.

For stateful, temporal, concurrent, cached or idempotent behavior, add at least one regression case that would fail a plausible stale-state, wrong-order, duplicate/retry or repeated-operation implementation when that risk is material. Prefer an executable invariant/interleaving check over another prose warning.

## 8. Fail explicitly when correctness requires knowledge

Do not hide invariant, authority, persistence or safety failures behind silent fallbacks, guessed defaults or "best effort" success.

When correctness depends on knowing, `UNKNOWN` is not `SUCCESS`.

Return or propagate actionable failures. Make retry, idempotency and recovery semantics explicit when operations may repeat or produce persistent side effects.

Preserve enough diagnostic context to understand failures without leaking secrets.

## 9. Dependencies must earn their cost

Add a dependency only when it provides concrete value that is not reasonably available from the existing stack or a small local implementation.

Consider maintenance, transitive risk, runtime weight, upgrade burden and lock-in. Remove dependencies that no longer justify their cost.

Do not build internal substitutes for mature upstream capabilities merely to avoid a dependency that the architecture has already adopted.

## 10. Security and data boundaries must be explicit

Apply least privilege and minimize credential and data exposure.

For sensitive or persistent data, make ownership, trust boundaries and mutation authority explicit.

Never log secrets or credentials. Avoid broad environment or credential propagation when a narrower boundary is available.

Security controls should match the actual threat and risk model; do not invent a bespoke security platform without a concrete requirement.

## 11. Performance and scale require evidence

Optimize when requirements, measurements or credible load characteristics justify it.

Do not pre-emptively introduce caches, queues, sharding, microservices, distributed coordination or generic scalability abstractions.

Here, "scalable" means the software can be understood, modified, tested, operated and extended without each change multiplying fragility.

## 12. Validate and canonicalize once at boundaries

Treat imported workbooks, user input, tool output and external payloads as untrusted until they cross an explicit validation boundary. Validate structural and semantic requirements as early as practical, then carry the validated representation forward instead of rematching or renormalizing the same durable fact in multiple layers.

When aliases or identifiers can map to one canonical entity, ambiguous matches fail closed. Preserve source identity/provenance when diagnostics, audit or round-trip behavior requires it.

## 13. Configuration must be reproducible

Behavior-affecting configuration must be explicit, inspectable and reproducible from repository state plus separately supplied credentials. Do not make correctness depend on undocumented global plugins, inherited shell state or hidden home-directory mutations. Required configuration that is stale, incompatible or missing must fail visibly rather than silently selecting another execution mode.

## 14. User-facing changes remain operable and accessible

When a change affects UI, accessibility is part of correctness: prefer semantic controls, keyboard-operable interactions, visible focus and meaningful labels/state communication; do not rely on color alone. Use deterministic accessibility checks when they provide useful evidence, but do not treat them as complete proof.

## Review interpretation

Under C-084, Matt `code-review` consumes this file as the repository Standards axis whenever that skill applies. Matt owns the review method; this file supplies PROMueve-specific engineering policy and does not restate the workflow.

Repo standards here override generic preferences where they conflict. C-084/Matt review does not grant push, PR, merge or deploy authority. Material integrated feature/train/PR candidates may additionally receive Cora audit before merge according to current risk and authority.

## PROMueve clinical/semantic additions

### 15. Preserve explicit clinical meaning

Clinical source text, parsed concepts, proposed values, applied values and current editable form values are distinct states. Do not collapse them into one variable when that would erase provenance or professional confirmation boundaries.

Never turn absence, unknown, `NO_VALUE`, `No informado` or parser failure into a therapeutic default. Fail safe and preserve the explicit source/raw evidence required by the current contract.

### 16. Parser and importer discipline

For contractual parsers/importers, prefer explicit table-driven grammar/state rules and named contractual tokens over hidden normalization, positional magic or convenience heuristics. Only normalizations explicitly authorized by the live spec are allowed.

Each contractual exception or negative boundary should have an independent fixture when material: missing required sections, altered labels/order, whitespace boundaries, duplicated/ambiguous values, unsupported multi-record input and parser exceptions.

The implementation must not author the principal acceptance oracle it is being judged against. Builder-added tests may supplement but never replace the frozen acceptance package.

### 17. Clinical UI/apply boundaries

Parsing and preview do not authorize apply. Source association does not equal clinical validation. Applying a proposed source value requires the explicit professional confirmation and protection rules defined by the current live contract.

A value already present in the form must not be overwritten unless the current contract explicitly authorizes that exact transition. Browser QA must use supported interactions and synthetic data.
