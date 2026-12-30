# REU-17 · Continuidad y solicitud desde la consulta

Candidato en feat/reu-17-privada, derivado de promueve/nexus-v4 a68e6a1cec7d136d5e04244d53f2774974e3630c. GitHub, Pages, estado local y coordinación contrastados. Clon independiente para conservar la reserva, notas y cambios de REU-09. Sin recuperación de código de esa rama. Ver [continuidad](../../reuma/CONTINUIDAD_REUMANEXUS.md).

- A · REU-14. Identificar la escala mostrada en cada fila de AR y APs y permitir las series de PCR y VSG en Sjögren. Conservar números, orden, CSV y ausencias.
- B · F05. Recuperar en la comunicación los resultados registrados en APs y el Schirmer de cada ojo en Sjögren. Conservar la selección expresa de líneas, fechas y separación de solicitudes y bajas.
- C · R06. Por decisión de Sil retirar Solicitud FH del panel longitudinal. Mantener el acceso a seguimiento y la comunicación en primera visita y seguimiento. La cita administrativa sigue aplazada.

No cambiar Excel, episodios, cuestionarios, aplicación de Farmacia, Enfermería ni el circuito institucional. R03 se refiere a revisar las preguntas abreviadas de BASDAI. BASFI ya tiene captura y cálculo.

Aceptar con prueba dirigida de tabla, selectores, ausencia del botón y comunicación de visita con datos sintéticos. Reusar REU-15. Actualizar versiones y mapa. Riesgo de pérdida de contexto de la medida y de copia fuera de consulta. Reversión mediante la base publicada, conservando el candidato. Entregar por Tailscale y registrar evidencia y límites. Sil validó A–D y autorizó issue, Kanban, commit, push, PR y una sola integración tras controles favorables, conservando la rama.


## REU-17D · visualización por episodio

[Issue #1234](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1234). Rama de entrega feat/reu-17d-privada. La base anterior se conserva para reversión mediante PR inversa autorizada. Mantener las fechas propias de cada tratamiento en vista rápida, panel, seguimiento y consulta de un acto. No atribuir una fecha de inicio a una entrada sin fecha. Mantener las fechas de los registros antiguos en el histórico sin convertir un literal en tratamiento vigente. Sin migración.

## Evidencia de demo

Chromium, pacientes ficticios. El panel distingue variantes DAS28 y CDAI/SDAI en AR y DAPSA y HAQ en APs, incluido LEI cero. En Sjögren muestra PCR 24, 18 y 0 mg/L con unidades originales diferentes. Solicitud manual en seguimiento APs con PASI cero y BSA 3, y primera de Sjögren con Schirmer de 0 y 8 mm. Catálogo sintético. No se envió información.

Los 33 fallos del control antiguo coincidían en el candidato inicial y la base. Se actualizaron las expectativas sobre el campo único y la salida retirada. El control de navegador del panel pasó 122 comprobaciones adaptadas y 21 específicas de R17 en dos ejecuciones. Tres pacientes con tratamientos simultáneos, ajuste, fin, baja, sustitución, programación y cancelación. El acto anterior a la cancelación mantiene la programación. Generador de comunicaciones 41/41. Mapa, versiones y lector verificados. El resultado acredita los casos cubiertos. Persisten los límites de Office real, formatos institucionales y aceptación profesional.
