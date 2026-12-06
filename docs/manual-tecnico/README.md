# Manual técnico de Nexus

Para la persona que mantenga Nexus en enero-febrero: sabe programar web,
pero no conoce este proyecto. No explica clínica: explica dónde está cada
pieza, cómo se comprueba y qué reglas no se pueden romper.

## Cómo usarlo

1. Lee `01-mapa.md` antes de tocar nada. Sitúa páginas, carpetas y datos.
2. Consulta el capítulo del área que vayas a cambiar.
3. Antes de publicar, pasa por `03-comprobaciones.md`.
4. Si una decisión clínica o de producto no está escrita, no la deduzcas:
   `07-decisiones.md` explica dónde mirar y a quién preguntar.

Cada capítulo cita el fichero o documento del que sale lo que afirma. Si algo
no se pudo comprobar en el repositorio, se dice expresamente.

## Índice

| Capítulo | Qué resuelve |
|---|---|
| `01-mapa.md` | Qué es Nexus, las 19 páginas y el papel de cada carpeta. |
| `02-publicacion.md` | Cómo llega el sitio a GitHub Pages, versión del sitio y `?v=`. |
| `03-comprobaciones.md` | Qué checks hay, cómo se ejecutan y qué no cubre la CI. |
| `04-excel-reuma.md` | Cómo se añade una columna al Excel de Reuma, con el caso #1064. |
| `05-fronteras-exportacion.md` | Por qué Farmacia y Reuma exportan a través de una frontera. |
| `06-borrador-y-datos-navegador.md` | Qué queda en el navegador y qué borra el borrador de Reuma. |
| `07-decisiones.md` | Cómo leer decisiones y preguntas abiertas; invariantes clínicos. |
| `08-modulo-nuevo.md` | Qué ficheros tocar para añadir un módulo, en qué orden. |

## Autoridad

Este manual describe el repositorio; no manda sobre él. La autoridad vigente
está en `AGENTS.md`, `CODING_STANDARDS.md`, `docs/INDEX.md`,
`docs/ops/WORK_ORDER_STATUS.md` y el issue o contrato aceptado de cada tarea.
`docs/DECISIONES.md` es un índice: la fuente que cita manda.
`docs/MAPA.md` cataloga los documentos y avisa de cuáles son históricos.

## Estado de este borrador

Escrito el 05-12-2026 sobre la rama `docs/manual-tecnico-20261205`, a partir
del estado del repositorio en ese momento. No sustituye a los documentos que
cita. Si el código cambia, el capítulo afectado se actualiza en la misma PR.

## Pendiente

- **Configuración exacta de GitHub Pages.** El repositorio no contiene el
  workflow de despliegue; la publicación desde `promueve/nexus-v4` se deduce de
  `AGENTS.md` y de los runs de Pages enlazados en `docs/INDEX.md`. Pendiente de
  confirmar en la configuración del repositorio si alguien la cambia.
- **Preparación de Playwright.** No está en `package.json`. Los checks de
  navegador se lanzan con `npx --yes --package=playwright` y buscan Chromium en
  la caché local; el procedimiento para un equipo nuevo no está en un único
  documento. Pendiente de confirmar y de escribir si se repite.
- **Auditoría #1037.** `tools/nexus_datos_navegador_browser_check.mjs` la
  documenta en su cabecera, pero en este HEAD no hay fila de #1037 en
  `docs/DECISIONES.md`. Pendiente de confirmar si hubo conclusión escrita.
- **Cabecera de `docs/CONTRATO_DATOS_REUMA_V2.md`.** Sigue diciendo «534
  columnas»; el punto 42 y `docs/ORDEN_COLUMNAS_EXCEL_REUMA_V2.md` ya dicen
  594. Pendiente de corregir la cabecera.
- **Servidor del hospital.** Es el objetivo de ADR-009, todavía no autorizado.
  Este manual solo cubre la publicación actual en Pages.
- **Validación clínica y piloto.** Fuera de alcance. Que un check pase no
  acredita uso asistencial.
