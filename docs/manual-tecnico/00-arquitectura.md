# 00 — Arquitectura en una página

Responde a: «¿cómo está pensado Nexus y qué decisiones no se pueden saltar?».
Fuentes: `docs/architecture/adr/ADR-002`, `ADR-005`, `ADR-006`, `ADR-008`,
`ADR-009` y `ADR-010`. Si algo de aquí contradice un ADR, manda el ADR.

Sustituye en la práctica a `ARCHITECTURE.md` de la raíz, que está marcado como
referencia histórica (24-09) y describe una versión anterior. No lo uses para
saber cómo es hoy.

## 1. Forma general: monolito modular

Una sola aplicación estática con módulos separados (ADR-002):

- **Shell y navegación comunes.** La Home solo navega: no resuelve pacientes ni
  pasa CIP, libros o cohortes de un módulo a otro.
- **Un módulo por servicio** (hoy Farmacia y Reuma). Reuma no genera actos de
  Farmacia y Farmacia no reinterpreta actos de Reuma.
- **Código compartido solo si es la misma responsabilidad.** Una pieza de
  interfaz o un buscador común sí; las reglas clínicas de un servicio, no.
- Una plantilla o formulario suelto no es un módulo: un módulo necesita
  entrada propia, contexto, contratos y comprobaciones (ADR-002).

Rechazado expresamente: una app clínica universal, un paciente universal
«ahora», microservicios y una copia de la app por hospital.

## 2. Los datos: el Excel es un adaptador, no el dominio

ADR-006: el Excel es un adaptador de persistencia soportado, no el modelo. La
pantalla y los casos de uso no conocen hojas ni columnas; hablan con una
frontera (capítulo 05) que traduce al libro (capítulo 04).

Consecuencias que conviene recordar:

- **Copiar o descargar es «preparado para transferir»**, no «guardado». Solo
  llega a «guardado» con la relectura y las condiciones que fija ADR-006.
- «Guardado en el libro» no equivale a «registrado oficialmente en el SES».
- No se presume concurrencia, atomicidad, identidad autenticada ni auditoría:
  cada capacidad exige evidencia.
- Lo que queda en el navegador y qué lo borra: capítulo 06.

## 3. Reglas clínicas que no dependen de nada

ADR-008: valen para cualquier adaptador, hospital o configuración.

- Solicitado ≠ validado; validado ≠ inicio; previo ≠ nuevo inicio.
- Ausente o desconocido ≠ NO.
- El catálogo (CIMA) identifica y selecciona; no decide terapia.
- Analizar o previsualizar ≠ aplicar.
- La configuración local no introduce reglas clínicas nuevas ni cambia el
  significado de un dato.
- Ante una ambigüedad relevante, se falla cerrando (no se adivina).

## 4. Dónde se ejecuta

ADR-009 (decidido por Sil, 21-11): las páginas se sirven por HTTP; abrir con
`file://` está abandonado. Hoy se publican en GitHub Pages; el objetivo es un
servidor del hospital, todavía no autorizado. No hay incidentes reales del
hospital registrados: las restricciones de entorno que cita el ADR eran
supuestos.

## 5. Interfaz

ADR-010: hay tres aplicaciones hechas en épocas distintas (Home, Reuma,
Farmacia) y una familia de piezas comunes `nx-*` (ver `DESIGN.md`).
El detalle de piezas y medidas está en `DESIGN.md` y en el capítulo 01.

## 6. Qué NO existe todavía

Para no dar por hecho lo que no está: base de datos, API de hospital,
identidad autenticada, auditoría y servidor propio son objetivos de los ADR,
no código. Lo que hay es lo descrito arriba.

Siguiente: `01-mapa.md`.
