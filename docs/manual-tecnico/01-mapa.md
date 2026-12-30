# 01 — Mapa de Nexus

Responde a: «¿qué es Nexus, qué páginas hay y dónde vive cada pieza?».
Fuentes: `README.md`, `docs/INDEX.md`, `docs/MAPA.md`, `DESIGN.md`,
`docs/architecture/adr/ADR-001…010` y el árbol del repositorio.

## 1. Qué es

Nexus (Hub Clínico Badajoz / PROMueve Nexus) es una aplicación clínica
local-first: páginas HTML estáticas, CSS y JavaScript vanilla, sin bundler ni
framework. Se abre desde GitHub Pages y el objetivo es servirla desde un
servidor del hospital; abrirla con `file://` está abandonado (ADR-009). Node 20
y `package.json` existen solo para desarrollo y CI (ADR-007).

El repositorio conserva dos líneas funcionales:

- **Farmacia Hospitalaria**, la línea activa y publicada para evaluación con
  datos sintéticos.
- **Reumatología**, una aplicación multipatología que se conserva y se reanuda
  solo resolviendo antes su autoridad vigente.

`README.md` lo resume así: uso asistencial actual es demo/evaluación con datos
sintéticos; no implica piloto ni producción.

## 2. Tres aplicaciones que conviven

ADR-010 lo dice sin adornos: son tres aplicaciones hechas en épocas distintas.

| | Home | Reuma | Farmacia |
|---|---|---|---|
| Página | HTML casi vacío; el JS la dibuja | HTML con todo escrito | HTML con todo escrito |
| Entrada | `index.html` / `nexus_home.html` | `reuma_index.html` | `farmacia_index.html` |
| Datos de módulos | `data/platform/home/*.json` | Excel importado por el usuario | Excel importado por el usuario |
| Estilo | `nexus_home.css` y tokens | `style.css` + un CSS por página | `style.css` + `farmacia_style.css` |

La Home no lleva barra lateral (decisión de Sil, 23-11, en
`docs/DECISIONES.md`). Las demás páginas usan `<nx-shell>`
(`modules/nexus/piezas/nx-shell.js`) y el menú de `modules/nexus/menus.js`.

`index.html` y `nexus_home.html` son idénticos byte a byte a propósito; lo
exige `tools/nexus_home_root_equivalence_check.mjs`.

## 3. Páginas

Lista generada por `scripts/generar_mapa_manual.mjs`; las descripciones se escriben a mano. Una página nueva entra sin descripción: descríbela en la misma PR.

<!-- mapa:paginas:inicio -->
Home (2):

| Página | Para qué |
|---|---|
| `index.html` | Portada servida en la raíz del sitio. |
| `nexus_home.html` | Copia idéntica de la portada; la usan checks y enlaces antiguos. |

Reuma (7):

| Página | Para qué |
|---|---|
| `reuma_index.html` | Entrada, puerta de sesión y carga del Excel. |
| `primera_visita.html` | Formulario de primera visita. |
| `seguimiento.html` | Formulario de seguimiento. |
| `dashboard_paciente.html` | Panel del paciente. |
| `dashboard_search.html` | Búsqueda de paciente. |
| `estadisticas.html` | Estadísticas del servicio. |
| `manage_professionals.html` | Gestión de profesionales. |

Farmacia (11):

| Página | Para qué |
|---|---|
| `farmacia_index.html` | Inicio: búsqueda, pendientes y estado. |
| `farmacia_validacion.html` | Validación farmacoterapéutica. |
| `farmacia_primera_visita.html` | Primera visita. |
| `farmacia_seguimiento.html` | Seguimiento. |
| `farmacia_dashboard_paciente.html` | Panel del paciente. |
| `farmacia_dashboard_longitudinal.html` | Panel longitudinal (sandbox demo). |
| `farmacia_actividad_servicio.html` | Pendientes del servicio. |
| `farmacia_estadisticas.html` | Estadísticas del servicio. |
| `farmacia_farmacos.html` | Catálogo de fármacos. |
| `farmacia_profesionales.html` | Profesionales. |
| `farmacia_renovaciones.html` | Renovaciones de receta y recogidas pendientes: avisos del libro por servicio, filas para pegar e informe para Enfermería. |
<!-- mapa:paginas:fin -->

## 4. Carpetas

| Ruta | Qué contiene |
|---|---|
| `scripts/` | lógica de Farmacia, puentes de Excel, parsers de intake, cálculos de Reuma. |
| `modules/` | módulos en la raíz (`exportManager.js`, `dataManager.js`, `reumaBorrador.js`, fronteras de exportación…) más subcarpetas. |
| `modules/nexus/` | Piezas del sistema de diseño: `version.js`, `menus.js`, `avisos.js`, `fechas.js`, `texto.js` y `piezas/` (`nx-shell`, `nx-pestanas`, `nx-aviso`, `nx-ayuda`). |
| `modules/home/` y `modules/platform/` | Home: bootstrap, renderer, página y contexto de plataforma. |
| `css/` | Tokens, base, paletas y catálogo de piezas (`nexus_tokens.css`, `nexus_base.css`, `nexus_piezas.css`, `nexus_paletas.css`). |
| `data/` | Datos de plataforma (manifiesto, perfil, readiness), catálogos y CSV sintéticos de demo. |
| `vendor/` | Librerías copiadas: SheetJS, Chart.js, Font Awesome, Inter y PDF.js para la lectura local de analíticas. |
| `tools/` | checks deterministas y de navegador, fixtures, constructores de manifiestos. |
| `docs/` | Contratos, arquitectura, decisiones, preguntas, operaciones y este manual. |
| `schemas/` | JSON Schema de manifiestos, Export V2, Bridge raw y renovaciones. |
| `muestra/` | Página de muestra del catálogo de piezas; ninguna pantalla la usa todavía. |
| `previews/caceres-fh/` | Snapshot congelado de Cáceres. No se actualiza solo; no tocar por rutina. |

Recuento de ficheros (generado):

<!-- mapa:recuentos:inicio -->
| Carpeta | Ficheros |
|---|---|
| `scripts/` | 77 |
| `modules/` (solo la raíz) | 64 |
| `modules/nexus/` | 10 |
| `css/` | 13 |
| `tools/` | 472 |
| `docs/` | 332 |
| `schemas/` | 10 |
<!-- mapa:recuentos:fin -->

## 5. Datos de plataforma y configuración

La Home no lleva los módulos escritos: los lee de
`data/platform/home/deployment-manifest.json`, generado a su vez desde
`tools/fixtures/home/module-registry.json` y
`tools/fixtures/home/deployment-profile.json` con
`tools/deployment_manifest_build.mjs`. La vista de disponibilidad
(`module-readiness.json`) sale de ese manifiesto más
`tools/fixtures/home/module-releases.json` con
`tools/deployment_readiness_build.mjs`. El capítulo 02 explica la versión.

## 6. Documentación que conviene conocer

- `docs/INDEX.md`: puerta de entrada y estado vivo del proyecto.
- `docs/ops/WORK_ORDER_STATUS.md`: trazabilidad de WOs, issues y PRs.
- `docs/DECISIONES.md`: índice de decisiones (la fuente citada manda).
- `docs/PREGUNTAS_ABIERTAS.md`: lo que no se puede resolver por inferencia.
- `docs/MAPA.md`: catálogo de documentos y su estado.
- `docs/contracts/`: contratos de exportación, EA y renovaciones.
- `docs/architecture/adr/`: decisiones de arquitectura ADR-001 a ADR-010.
- `CODING_STANDARDS.md` y `DESIGN.md`: normas de código e interfaz.

## 7. Trampas de mapa

- `main`, `reuma-v2` y `recovery` son líneas históricas; la rama canónica es
  `promueve/nexus-v4` (`AGENTS.md`, ADR-001).
- `previews/caceres-fh/` conserva huellas y no se actualiza con la rama.
- `docs/MAPA.md` marca documentos como `HISTÓRICO` o `SIN CLASIFICAR`: no todo
  lo que está en `docs/` es autoridad actual.
- No hay un único CSS ni un único JS de aplicación: Reuma y Farmacia
  conservan sus hojas y namespaces. Cambiar una pieza compartida puede afectar
  a las dos.

Siguiente: `02-publicacion.md`.
