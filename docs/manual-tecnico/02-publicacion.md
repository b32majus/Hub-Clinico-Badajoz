# 02 — Publicación

Responde a: «¿cómo llega lo que cambio al sitio que abre el hospital?».
Fuentes: `AGENTS.md`, `README.md`, `docs/INDEX.md`,
`docs/architecture/adr/ADR-007-release-tooling-and-quality.md` y
`docs/architecture/adr/ADR-009-runtime-environment-and-deployment.md`, `modules/nexus/version.js`,
`data/platform/home/module-readiness.json`, `tools/deployment_readiness_build.mjs`,
`tools/nexus_home_check.mjs`, `tools/nexus_piezas_check.mjs`,
`tools/nexus_excel_perezoso_browser_check.mjs` y `.github/workflows/`.

## Qué comprobar al entregar una revisión

La [guía de agentes](../../AGENTS.md) fija la secuencia de cierre. Distingue seis comprobaciones independientes.

| Pregunta | Evidencia mínima |
|---|---|
| ¿Qué se puede recuperar? | Inventario con archivos nuevos y retiradas, copia comprobada y prueba de extracción en otra carpeta. Mantener fuera del repositorio los contenidos sensibles. |
| ¿Qué se confirmó? | Rama, SHA, estado del índice y archivos sin seguimiento del árbol de publicación. Contrastar el diff contra la base autorizada. |
| ¿Qué se subió? | Comparar el SHA del commit con la rama remota consultada en GitHub. Si procede de un espejo, enviar una referencia explícita a la URL del repositorio. |
| ¿Qué está en revisión? | Issue del mismo alcance, etiqueta de aprobación, PR, base, SHA evaluado y comprobaciones. En una serie encadenada, revisar la diferencia real entre las puntas y el ancestro común. |
| ¿Qué está integrado y visible? | Verificar el merge en la rama canónica. Para Pages comprobar el despliegue y el recurso servido. Contrastar por separado la huella de cada demo privada. |
| ¿Qué falta? | Conservar el primer resultado y los reintentos. Registrar bloqueos, tareas locales, tarjeta en el proyecto y siguiente decisión sin cerrar trabajos pendientes. |

El ejecutor rápido necesita Python y openpyxl para reconstruir los libros sintéticos de Bridge. La comprobación de dependencias tolera finales de línea LF y CRLF y sigue detectando cambios de contenido. Si se modifica el verificador, probar también una copia de Git recién preparada.

## 1. Dónde se publica

GitHub Pages sirve la rama **`promueve/nexus-v4`**, en la raíz del repositorio:
`https://b32majus.github.io/Hub-Clinico-Badajoz/`. `index.html` es la portada.
El fichero `.nojekyll` evita que Pages procese el sitio con Jekyll.

Una PR abierta **no** está publicada. Lo que se ve en el sitio es el último
contenido de la rama canónica. Publicar es fusionar en `promueve/nexus-v4`
(`AGENTS.md`, «Repository / Git authority»).

En `.github/workflows/` hay dos workflows:

- `nexus-checks.yml`: checks deterministas en cada PR y tras integrar. No despliega.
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

R14 en el VPS usa una huella común del contenido de los recursos propios. La misma URL se usa en precarga, etiqueta e importación. Tras editar código, ejecutar `node tools/nexus_version_check.mjs --write`, revisar el diff y repetir sin `--write`. El comando comprueba también el mapa de consumidores del capítulo 09. La huella cambia al editar un recurso y es independiente de la versión visible de Nexus.

El control cubre enlaces estáticos de las páginas raíz, sus scripts y hojas locales bajo las rutas reconocidas. No garantiza que un servidor entregue el HTML actualizado, ni cubre bibliotecas externas, cargas dinámicas o la publicación atómica de un paquete hospitalario. Al publicar, probar una actualización desde la base anterior y comprobar que el profesional desaparece al terminar.

## 5. Secuencia de publicación

1. Trabaja en un worktree aparte, sobre la base preparada (`AGENTS.md`).
2. Cambia código, tests y documentación en la misma PR.
3. Pasa los checks que puedan fallar por tu cambio (`03-comprobaciones.md`).
4. Abre la PR contra `promueve/nexus-v4`. La CI ejecuta
   `verify:nexus`, que incluye `verify:fast`.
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
