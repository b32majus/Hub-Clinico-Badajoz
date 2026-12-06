# 08 — Cómo se hace un módulo nuevo

Responde a: «¿qué ficheros toco para añadir un módulo y en qué orden?».
Fuentes: `docs/architecture/adr/ADR-002…010`, `DESIGN.md`, los JSON de
`data/platform/home/` y `tools/fixtures/home/`, las cabeceras de los checks
citados y `docs/engineering/PRODUCT_DOCUMENTATION_STANDARD.md` §4.

## 1. Qué es un módulo

ADR-002: Nexus es un monolito modular con shell común, workspaces separados y
contratos propios. La Home solo compone y navega; no resuelve pacientes ni
transporta datos clínicos. Un formulario aislado no es un módulo: hacen falta
entrada o workspace, contexto, contratos o capabilities y qualification para el
despliegue (ADR-002, «Módulo real»).

## 2. Paso a paso, en orden

**(a) Registrar el módulo en la portada.**

1. `data/platform/home/module-registry.json` (`moduleId`, `label`, `entryPath`,
   `platformCapabilities`) y su copia idéntica byte a byte en
   `tools/fixtures/home/` (`nexus_home_check.mjs`, CASO 8, líneas 434-459).
2. `data/platform/home/deployment-profile.json` y su copia: `enabled`,
   `qualificationState` y `qualificationEvidence` (ADR-003; una qualification
   sintética de demo no es hospitalaria).
3. Regenera el manifiesto, nunca a mano:
   `node tools/deployment_manifest_build.mjs <registry> <profile> <out>`
   (cabecera del constructor; ADR-003).
4. Añade `moduleId`, `release` y `readiness` en
   `tools/fixtures/home/module-releases.json` y regenera la disponibilidad con
   `node tools/deployment_readiness_build.mjs <manifest> <releases> <out>`;
   aborta si falta una entrada (cabecera, líneas 16-17).
5. La `release` debe valer `VERSION_SITIO` de `modules/nexus/version.js` (S12 de
   `nexus_piezas_check`, líneas 190-194). El menú interno va en
   `modules/nexus/menus.js`, con enlaces que existan e iconos de `vendor/`
   (S11).

`npm run check:home` reconstruye manifiesto y readiness y compara bytes con los
publicados (CASO 8): si editas esos JSON a mano, falla. La salida de ambos
se publica en `data/platform/home/`.

**(b) Las páginas.** Copia la cabecera de una ya migrada (`farmacia_index.html`,
líneas 4-21) y respeta el orden:

- `<meta charset>` y, justo después, la CSP (`nexus_sin_externos_check` E2);
  `preload` de Inter y de los iconos si se usan (DESIGN.md §3, «letras pronto»).
- `@layer nx.vendor, nx.tokens, nx.base, nx.piezas, modulo;` con el `@import` de
  Font Awesome en `nx.vendor`; luego `css/nexus_tokens.css` y
  `css/nexus_base.css`, una vez cada uno, tras las bibliotecas de terceros y
  antes del primer CSS propio (DESIGN.md §2; C6 de `nexus_tokens_base_check`).
- `modulepreload` de `nx-shell.js` y sus dependencias, y
  `<script type="module" async src="modules/nexus/piezas/nx-shell.js">` justo
  tras `</nx-shell>` (P4 de `nexus_shell_paginas_check`).
- Marco `<div class="nx-marco">` › `<nx-shell modulo="…" raiz="" pagina="…">`
  (bloques propios dentro) › `<main class="nx-marco__contenido">` (P3; `modulo`
  debe existir en `menus.js`). Pantalla nueva: `<body class="nx-pagina">` y un
  único `h1` en `<header class="nx-cabecera">` (S13); las viejas no llevan
  `nx-pagina` hasta migrarse. Todo `<script src>` con `defer` o
  `type="module"`, y los clásicos al final del `<body>` (P9).
- Piezas del catálogo (`nx-boton`, `nx-tabla`…) en lugar de estilos propios
  (DESIGN.md §4; catálogo en `muestra/nexus_piezas.html`). La hoja del módulo
  va en la capa `modulo` y no redefine piezas. Un fichero compartido lleva la
  misma `?v=` en todas las páginas (`nexus_excel_perezoso_browser_check`).

**(c) Excel.** Ninguna página lleva la etiqueta `<script>` de SheetJS: carga
`modules/cargadorExcel.js` con `defer` y haz `await window.NexusExcel.cargar()`
(cabecera de `cargadorExcel.js`; `nexus_excel_perezoso_browser_check`).

**(d) Exportación.** Si el módulo entrega filas, pasa por una frontera, no por un
formateador propio: `05-fronteras-exportacion.md`, ADR-005 y ADR-006.

**(e) Datos en el navegador.** Antes de guardar nada, lee
`06-borrador-y-datos-navegador.md`: qué queda en Web Storage y qué borra el
borrador. Nada inferido (ADR-008) y solo datos sintéticos (estándar §5).

**(f) Documentación, en la misma PR.** `PRODUCT_DOCUMENTATION_STANDARD.md` §4:
cada módulo se documenta con propósito, límites, entradas/salidas, dependencias
y madurez, citando los ADR y sin duplicarlos. Una tarea, un issue con su lista.

## 3. Checks que deben pasar, y qué ampliar

| Check | Qué vigila hoy | Qué ampliar |
|---|---|---|
| `check:home`, `check:manifest`, `check:readiness`, `check:home-release`, `check:platform`, `check:home-navigation` | Manifiesto, readiness, registry y perfil contra una reconstrucción (CASO 8); constructores y release sobre sus fixtures; el seam y la navegación de la Home. | Nada. |
| `nexus_tokens_base_check.mjs`, `nexus_sin_externos_check.mjs` | Tokens y base, CSP y cero recursos externos; las dos fijan 19 páginas (líneas 73 y 58). | Los dos `19`. |
| `nexus_piezas_check.mjs` | Catálogo y pantallas migradas; S9 fija 19 páginas y 17 con catálogo (líneas 152-156). | Esos números y `MIGRADAS` (línea 197) si usa el catálogo. |
| `nexus_shell_paginas_check.mjs` | Barra común; solo conoce Reuma y Farmacia (`REUMA` y `FARMACIA`, líneas 15-16). | Añadir las páginas del módulo a esas listas. |
| `nexus_letras_pronto_browser_check.mjs`, `nexus_excel_perezoso_browser_check.mjs` | Recorren solos todas las `.html` de la raíz (líneas 70 y 72). | Nada. |

`nexus_shell_paginas_check.mjs` no está en `package.json` ni en
`tools/ci_checks.list`: se lanza a mano. Los demás corren con
`npm run verify:nexus` o su `check:*`; el capítulo 03 explica qué no cubre la CI.

## 4. Reglas que no se pueden romper

- Invariantes clínicas de ADR-008 y `07-decisiones.md`: solicitado ≠ validado,
  validado ≠ inicio, ausencia ≠ NO, el catálogo identifica pero no decide
  terapia, parser o vista previa ≠ aplicar, y la ambigüedad falla cerrada.
- Solo datos sintéticos (`SYN-*`, `CIP-DEMO-*`); nunca datos reales ni
  identificadores de paciente (estándar de documentación, §5).
- La configuración no introduce reglas clínicas ni transiciones
  solicitado/validado (ADR-003); un módulo registrado pero no habilitado y
  cualificado no se presenta como disponible (`deployment_readiness_build.mjs`).

## 5. Dermatología como caso

Hoy `module-registry.json` solo registra Farmacia y Reumatología, y `renderHome`
añade siempre la tarjeta «DermaNEXus — Próximamente» (`renderFutureDermaCard`,
`modules/home/home-renderer.js`, línea 338). La spec candidata de esta rama,
`docs/specs/SPEC_DERMA_BASE_PSO_FIRST_V0_20261112.md`, fija el `moduleId` `derma`,
deja `dermatologia_index.html` como `entryPath` candidato (línea 14) y exige una
sola tarjeta Derma (criterio 1, línea 23). Cabecera: «SIN IMPLEMENTACIÓN».

El prototipo y el plan están fuera de `promueve/nexus-v4`, en las ramas de
GitHub `work/derma-pso-synthetic-reader-20261115` y
`docs/derma-f3c-plan-20261114` (existen en GitHub a 05-12-2026). Al
integrarse, siguen §2 y migran la pantalla a las piezas comunes desde el
principio (DESIGN.md §4). El acento `derma` ya existe en `css/nexus_tokens.css`
(líneas 23-24 y 164-167): no hay que inventar color.

## 6. Pendiente de confirmar

- **Tarjeta futura al registrar `derma`.** La spec exige no duplicarla, pero no
  decide si se condiciona `renderFutureDermaCard` o se retira; queda para la WO
  de Home.
- **Ejecución de `nexus_shell_paginas_check`.** No aparece en `package.json`,
  `tools/ci_checks.list` ni en el workflow versionado. Además falla ya en la base
  (desde el 23-11): `dashboard_paciente.html` lleva `nx-pagina` en el `<body>` y
  P3 no lo admite. Hay que decidir si se corrige el check o la página.
- **Numeración de versión.** `version.js` y el `release` de readiness deben
  coincidir, pero no hay regla escrita sobre cuándo se sube de `4.0.0`.
