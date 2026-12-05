# 07 — Decisiones, preguntas e invariantes

Responde a: «¿esto está decidido?, ¿puedo deducirlo?, ¿qué no puedo romper?».
Fuentes: `docs/DECISIONES.md`, `docs/PREGUNTAS_ABIERTAS.md`,
`docs/MAPA.md`, `AGENTS.md` y `README.md`.

## 1. Cómo leer `docs/DECISIONES.md`

Es un registro de una línea por decisión con cuatro columnas: fecha, qué se
decidió, fuente y estado.

- **Es un índice, no la autoridad.** La fuente citada manda. Si la fila y la
  fuente discrepan, gana la fuente.
- Estados: `VIGENTE`, `SUSTITUIDA` (con el porqué), `HISTÓRICA` (contexto de su
  época) y `DIFERIDA`.
- Las decisiones históricas se listan sin valorar si siguen vigentes, salvo que
  la propia fuente lo diga.
- Para saber si un issue ya se decidió:

```bash
grep -n "1064" docs/DECISIONES.md
```

- Si una decisión cambia, se añade una fila nueva que sustituye a la anterior;
  no se reescribe la historia.

## 2. Cómo leer `docs/PREGUNTAS_ABIERTAS.md`

Recoge lo que **no se puede resolver técnicamente**: falta una fuente, una
decisión clínica o del equipo. Cada pregunta dice quién debe responder.

- Un agente no contesta estas preguntas por inferencia.
- Cuando se responde, se mueve a `docs/DECISIONES.md` con fecha y quién
  respondió; en la pregunta se marca `RESUELTA → ver DECISIONES` y no se borra.
- Si tu cambio depende de una pregunta abierta, para y avisa. No elijas una
  opción «razonable» y sigas.

## 3. Invariantes clínicos

Estos no son consejos: están en `AGENTS.md` y en `README.md`.

- No inferir dosis, vía, pauta, presentación, inducción ni duración.
- No inferir renovación, cambio ni add-on.
- No inferir causalidad, resultado de validación ni línea terapéutica.
- El catálogo o CIMA ayuda a identificar o seleccionar; no decide datos
  terapéuticos.
- **Solicitado no es validado.** Una solicitud importada o pedida no equivale a
  un tratamiento validado.
- **Ausente no es `NO`.** Un dato que falta se queda vacío, desconocido o
  pendiente; no se convierte en negación.
- No se borran datos existentes por no entenderlos.
- Parsing o preview no autorizan aplicación clínica.
- Solo datos sintéticos en desarrollo, pruebas y demo. Nunca datos reales,
  identificadores reales, exports clínicos reales ni secretos.
- MedDRA y CTCAE no están implementados. Nunca se inventan códigos; lo visible
  es «Término codificado: pendiente de codificar».

## 4. Cómo se aplica en la práctica

- Si un campo no tiene dato, la celda del Excel queda vacía. No pongas `0`,
  `NO`, `NA` ni una fecha inventada salvo que el contrato lo diga para ese
  caso.
- Si el profesional elige un fármaco del catálogo, no rellenes dosis, vía ni
  pauta por él.
- Si una pantalla calcula un índice con datos incompletos, no lo presentes como
  un resultado clínico: el formulario debe distinguir «sin rellenar» de «cero
  real» cuando el contrato lo exija.
- Si un cambio exige una decisión de producto, arquitectura, privacidad,
  semántica de datos o aceptación clínica que no está escrita, es un
  **HUMAN STOP**: se para y se pregunta a Cora y a la persona responsable. No
  se resuelve dentro de la implementación.

## 5. Antes de preguntar

El propio `AGENTS.md` pide mirar primero:

1. `docs/DECISIONES.md`, `docs/PREGUNTAS_ABIERTAS.md` y los contratos de
   `docs/contracts/`;
2. cómo lo hace ya la base (Validación → Primera visita → Seguimiento);
3. la cadena de datos: quién escribe, el Excel, el lector y las pantallas.

Pregunta solo lo que sea una elección clínica o de producto no resuelta, y di
dónde has mirado.

## 6. Documentación y cierre

- Un issue por funcionalidad, con su checklist.
- La documentación que cambia por el trabajo va en la misma PR; no se abren
  PRs documentales posmerge.
- No se crea una WO, brief o ciclo nuevo si ya hay un issue o spec aceptada que
  se puede ejecutar.
- Engram y la memoria de la conversación son auxiliares: nunca son autoridad
  del estado actual del repositorio, la rama, la PR o el frontier.

## 7. Dónde está el resto

- `docs/INDEX.md`: puerta de entrada y estado vivo.
- `docs/ops/WORK_ORDER_STATUS.md`: qué se publicó y con qué evidencia.
- `docs/MAPA.md`: qué documentos son vigentes, históricos o están sin
  clasificar.
- `CODING_STANDARDS.md`: normas de código.
- `DESIGN.md`: paleta, piezas y reglas de interfaz.

Este manual termina aquí. Si encuentras una decisión que falta, no la inventes:
regístrala como pendiente y pregunta.
