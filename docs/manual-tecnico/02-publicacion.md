# 02 — Publicación

Responde a: «¿cómo llega lo que cambio al sitio que abre el hospital?».
Fuentes: `AGENTS.md`, `README.md`, `docs/INDEX.md`,
`docs/architecture/adr/ADR-007-release-tooling-and-quality.md` y
`docs/architecture/adr/ADR-009-runtime-environment-and-deployment.md`, `modules/nexus/version.js`,
`data/platform/home/module-readiness.json`, `tools/deployment_readiness_build.mjs`,
`tools/nexus_home_check.mjs`, `tools/nexus_piezas_check.mjs`,
`tools/nexus_excel_perezoso_browser_check.mjs` y `.github/workflows/`.

## 1. Dónde se publica

GitHub Pages sirve la rama **`promueve/nexus-v4`**, en la raíz del repositorio:
`https://b32majus.github.io/Hub-Clinico-Badajoz/`. `index.html` es la portada.
El fichero `.nojekyll` evita que Pages procese el sitio con Jekyll.

Una PR abierta **no** está publicada. Lo que se ve en el sitio es el último
contenido de la rama canónica. Publicar es fusionar en `promueve/nexus-v4`
(`AGENTS.md`, «Repository / Git authority»).

En `.github/workflows/` hay tres workflows:

- `nexus-checks.yml`: checks deterministas en push y PR. No despliega.
- `pruebas-lentas.yml`: cada noche (02:30 UTC, y a mano) las pruebas de
  navegador lentas. No despliega ni escribe en el repo.
- `update-cima-catalog.yml`: actualización programada del catálogo CIMA;
  hace commit y push **directo** a `promueve/nexus-v4` (sin PR), según su
  propia cabecera.

### Configuración de GitHub Pages

Comprobado el 11-12-2026 con
`gh api repos/b32majus/Hub-Clinico-Badajoz/pages`:

- Tipo de publicación: **desde una rama** (`build_type: legacy`), no un
  workflow propio del repositorio.
- Rama: `promueve/nexus-v4`; carpeta: la raíz `/`.
- URL: `https://b32majus.github.io/Hub-Clinico-Badajoz/`. HTTPS
  obligatorio activado; sin dominio propio (CNAME vacío).
- Cada push a `promueve/nexus-v4` lanza el workflow automático de GitHub
  `pages-build-deployment`; el último correcto es del 11-12-2026. Las PR
  no se publican: solo lo fusionado.

Para volver a comprobarlo:

```bash
gh api repos/b32majus/Hub-Clinico-Badajoz/pages
gh run list --repo b32majus/Hub-Clinico-Badajoz --workflow pages-build-deployment --limit 3
```

Si alguien cambia la rama en Ajustes → Pages, el sitio deja de reflejar
`promueve/nexus-v4`.

## 2. Qué se publica y qué no

Se publica el contenido estático de la rama: HTML, CSS, JS, JSON, Excel de
demostración y `vendor/`. No hay build de producto ni artefacto compilado.

No se publica:

- datos reales de pacientes, identificadores ni exports clínicos;
- secretos o credenciales;
- ramas abiertas ni snapshots locales.

Los datos de demostración viven en `data/` y son sintéticos. El snapshot
`previews/caceres-fh/` está congelado y no se regenera al publicar.

## 3. Versión del sitio

Hay una sola versión visible, «Nexus 4»:

- `modules/nexus/version.js` define `VERSION_SITIO = '4.0.0'`; lo enseña
  `<nx-shell>` en el pie.
- `data/platform/home/module-readiness.json` da `release: "4.0.0"` a Farmacia
  y a Reuma.
- Ese fichero se genera desde `tools/fixtures/home/module-releases.json` con
  `tools/deployment_readiness_build.mjs`, usando como entrada
  `data/platform/home/deployment-manifest.json`.
- La sección S12 de `tools/nexus_piezas_check.mjs` exige que la versión de la
  barra y la de los módulos coincidan (decisión H-01, 24-11, en
  `docs/DECISIONES.md`).

Para subirla hay que cambiar las tres cosas a la vez: `version.js`, el
`release` de los dos módulos en `tools/fixtures/home/module-releases.json` y el
`module-readiness.json` regenerado. `tools/nexus_home_check.mjs` (CASO 8)
reconstruye los artefactos en un directorio temporal y falla si el fichero
empaquetado no es idéntico byte a byte al regenerado.

## 4. El parámetro `?v=`

Casi todas las etiquetas `<link>` y `<script>` de las páginas llevan una
versión en la URL, por ejemplo:

```text
css/nexus_piezas.css?v=20261204-ning
scripts/farmacia_common.js?v=20261205-ses
```

Sirve para que el navegador y la caché de Pages no reutilicen una copia vieja
del fichero cuando cambia su contenido. No es la versión del producto.

Reglas prácticas:

- **Un mismo fichero lleva el mismo `?v=` en todas las páginas.** Lo comprueba
  `tools/nexus_excel_perezoso_browser_check.mjs`; antes había ficheros con 10
  versiones distintas y el navegador los volvía a descargar al cambiar de
  pantalla.
- **Si cambias el contenido de un fichero, súbele el `?v=` en todas las
  páginas que lo cargan.** Si no cambias el contenido, no hace falta.
- El valor es una etiqueta libre (fechas, tandas, nombres cortos). Algunos
  checks fijan formatos concretos; por ejemplo, `reuma_fechas_visita_check`
  exige letra en `script_estadisticas.js?v=…`.

## 5. Secuencia de publicación

1. Trabaja en un worktree aparte, sobre la base preparada (`AGENTS.md`).
2. Cambia código, tests y documentación en la misma PR.
3. Pasa los checks que puedan fallar por tu cambio (`03-comprobaciones.md`).
4. Abre la PR contra `promueve/nexus-v4`. La CI ejecuta `verify:fast` y
   `verify:nexus`.
5. Con la PR revisada y autorizada, se fusiona. La fusión publica.
6. Comprueba el run de Pages y abre el sitio real. Un check verde no sustituye
   esa comprobación ni acredita piloto.

No hay comando de despliegue, ni `npm run deploy`, ni carpeta `dist`. Si algo
te pide publicar por otra vía, para y confirma.

## 6. Lo que la publicación no demuestra

- No demuestra calidad clínica ni validación con equipos.
- No demuestra lectura/guardado en Excel de Windows ni Bridge.
- No convierte una demo sintética en piloto.
- No actualiza el snapshot de Cáceres.

Siguiente: `03-comprobaciones.md`.
