# 03 — Comprobaciones

Responde a: «¿qué puedo ejecutar para saber si mi cambio rompe algo?».
Fuentes: `package.json`, `tools/ci_runner.mjs`, `tools/ci_checks.list`,
`.github/workflows/nexus-checks.yml`, `docs/engineering/TOOLING_BASELINE.md`,
`AGENTS.md` y las cabeceras de los propios checks.

## 1. Dos familias de checks

| Familia | Dónde vive | Qué hace |
|---|---|---|
| Deterministas | `tools/*_check.mjs`, `tools/*.js` | Leen ficheros, construyen filas, validan esquemas. No abren navegador. |
| Navegador | `tools/*_browser_check.mjs` | Levantan un servidor HTTP del repositorio, abren Chromium con Playwright y recorren una interacción soportada con datos sintéticos. |

En R16 local hay 143 comprobaciones en la lista técnica y 152 programas de navegador, repartidos entre 91 ordinarios y 61 lentos. Las listas versionadas determinan el inventario. Cada programa puede contener varios escenarios. Un fallo temprano puede impedir que se ejecuten los demás.

## 2. Comandos base

Node 20, instalación reproducible:

```bash
npm ci
```

Los scripts estables de `package.json`:

```bash
npm run verify:fast   # smoke + sintaxis + bridge; es el primer paso de verify:nexus
npm run verify        # igual que verify:fast
npm run verify:nexus  # verify + contratos, manifiestos, readiness, plataforma, Home,
                      # Reuma, Farmacia y el runner de tools/ci_checks.list
```

También hay checks sueltos por área: `check:reuma:export`,
`check:reuma:export-boundary`, `check:reuma:estadisticas-read`,
`check:fh:pv001`, `check:fh:act-contract`, `check:home`,
`check:readiness`, `check:cima:catalog-update`, etc. La lista completa está
en `package.json`; no la copies a mano en otro sitio.

`tools/ci_runner.mjs` lee `tools/ci_checks.list`, ejecuta hasta 4 checks a la
vez y termina con error si alguno falla. Se puede ajustar con
`CI_RUNNER_CONCURRENCY` y `CI_RUNNER_TIMEOUT_MS` (180 s por defecto). Entra en
`verify:nexus` como `check:ci-extra`.

## 3. La CI

`.github/workflows/nexus-checks.yml` tiene un solo trabajo (#1208),
**Deterministic suite**: `npm ci`, instala `openpyxl==3.1.5` (lo usan los checks
que abren plantillas Excel) y Chromium (Playwright 1.62.1), y ejecuta
`npm run verify:nexus`, que empieza por `verify:fast`.

Corre una vez por versión de cada PR y otra después de integrar. Subir una versión
nueva a la PR cancela la comprobación anterior; las de lo ya integrado no se
cancelan. Una rama sin PR no se comprueba sola, y GitHub tampoco comprueba una PR
con conflictos: abre la PR en borrador, resuelve el conflicto o lánzalo a mano
desde Actions.

Pasar esta suite no acredita piloto ni producción.

## 4. Checks de navegador

Hay dos listas (#1141, #1142):

- `tools/ci_checks_navegador.list`: las rápidas (20 s o menos en el VPS).
  Corren en cada PR y tras integrar, dentro de `verify:nexus` (`npm run check:navegador`,
  2 a la vez).
- `tools/ci_checks_navegador_lentas.list`: las lentas. No corren en GitHub:
  cada noche las pasa el VPS de trabajo sobre `promueve/nexus-v4`
  (`npm run check:navegador-lentas`, hasta 10 min por prueba); a mano, el mismo
  comando en una copia del repo.

Toda prueba de `tools/` (`*check*` en .mjs, .js, .cjs o .py) tiene que correr en
un solo sitio: `tools/ci_checks.list` (GitHub, sin navegador), una de las dos
listas de navegador o `verify:nexus` (las de Python, solo ahí).
`tools/ci_listas_navegador_check.mjs` (en `ci_checks.list`) falla si alguna se
queda fuera. Las únicas excluidas son las 5 `check-*` que comprueban los modelos
de OpenCode. Si tarda más de 20 s, va a la lista lenta.

Para reproducir ambas listas en el VPS con el entorno de Playwright preparado, ejecutar desde la raíz de sendas copias idénticas. La segunda orden fija el margen de la lista lenta.

```bash
npm run --silent check:navegador
CI_RUNNER_TIMEOUT_MS=600000 npm run --silent check:navegador-lentas
```

Conservar salida y código de retorno por lista. Comprobar la igualdad de nombres con las listas además del total. Mantener el primer resultado y registrar por separado los reintentos. Algunos programas producen capturas en `artifacts/`.

En recorridos con sesión, usar los controles de entrada y conservar la misma pestaña. Una pestaña nueva sirve para comprobar el aislamiento. Para probar fallos de persistencia, distinguir el rechazo del acceso de un fallo posterior al importar Enfermería. En Farmacia, verificar cada fila del portapapeles con las 168 cabeceras, conservar los tabuladores finales y releer el acto. Los adaptadores históricos se prueban aparte. En pruebas de fuentes distinguir peticiones de transferencias y medir el documento final con caché fría y caliente.

Una sola prueba se lanza a mano, por ejemplo:

```bash
npx --yes --package=playwright node tools/reuma_export_boundary_browser_check.mjs
```

Notas:

- Cada check suele arrancar su propio servidor estático y su propio Chromium;
  no necesita que levantes la aplicación aparte.
- Cada check busca el paquete `playwright` en las carpetas del `PATH`; así lo
  encuentra `npx --yes --package=playwright`. Si no está, falla con un
  mensaje que da esa orden.
- Para Chromium, el orden es: la variable `PLAYWRIGHT_CHROMIUM_EXECUTABLE`;
  el Chromium que trae Playwright; si no existe, el `chromium_headless_shell-*`
  más reciente de la caché (`PLAYWRIGHT_BROWSERS_PATH` o
  `~/.cache/ms-playwright`).
- Usan fixtures sintéticos (`tools/fixtures/...`) y datos con identificadores
  `SYN-*`. No metas datos reales.
- Una captura o un DOM manipulado no valen como prueba de una interacción
  soportada: el check debe recorrer la pantalla como lo haría el profesional.

### Preparar un equipo nuevo

Pasos para Linux con Node 20 (sacados del código de los checks; aún sin probar en un equipo limpio):

1. `npm ci`
2. `npx --yes playwright install --with-deps chromium` (descarga Chromium y
   su shell sin cabeza a la caché).
3. Probar con
   `npx --yes --package=playwright node tools/nexus_piezas_browser_check.mjs`;
   debe terminar con código 0.

Si la versión de Chromium de la caché no coincide con la que baja `npx`,
repetir el paso 2.

## 5. Qué ejecutar según el cambio

La norma del proyecto (`AGENTS.md`) es ejecutar solo lo que pueda fallar por el
cambio, no la suite entera por costumbre:

| Si tocas | Mira primero |
|---|---|
| Una columna del Excel de Reuma | `check:reuma:export`, `check:reuma:export-boundary`, `check:reuma:export-generador`, checks `reuma_*lipidos*` y `reuma_nota_txt_*`. |
| La frontera de Farmacia | `tools/farmacia_export_boundary_check.mjs` y los checks de la pantalla afectada. |
| El borrador de Reuma | `tools/reuma_borrador_f5_browser_check.mjs`. |
| La Home o sus manifiestos | `check:home`, `check:home-navigation`, `check:home-release`, `check:readiness`, `check:platform`. |
| Versión del sitio o `?v=` | `npm run check:home`, `check:home-release` y el check de Excel perezoso. |
| Estadísticas | Los `check:reuma:estadisticas-*` o `farmacia_statistics_*` que nombren la pantalla. |

Si un check falla, compara primero con la versión anterior del mismo check
(línea base). No debilites un oráculo aceptado para que pase tu implementación.

## 6. Qué no cubre

- No cubre Excel de Windows, pegado real, guardado ni reapertura.
- No cubre el servidor del hospital ni permisos institucionales.
- No cubre validación clínica ni QA humana en Pages.
- No convierte datos sintéticos en datos reales.

Siguiente: `04-excel-reuma.md`.
