# ReumaNEXus · Continuidad operativa

> [REU-16 · #1232](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/1232) · 30/12/2026. Lectura obligatoria para cualquier agente que intervenga en ReumaNEXus. Referencia funcional verificada en [#1231](https://github.com/b32majus/Hub-Clinico-Badajoz/pull/1231). Verificar de nuevo al retomar.

## 1. Antes de diagnosticar, planificar, auditar o editar

1. Leer la instrucción y la WO, las normas globales y locales, incluidas las del directorio y [AGENTS.md](../../AGENTS.md). Conservar las sesiones Herdr. Ningún relevo concede permisos.
2. Consultar GitHub en directo. Identificar rama y SHA publicados, Pages y recursos servidos, PR, issue y [proyecto 2](https://github.com/users/b32majus/projects/2). Comparar espejo, worktree, archivos sin seguimiento, encargos privados y reservas según [trabajo paralelo](../ops/TRABAJO_PARALELO.md).
3. Leer este documento, [índice](../INDEX.md), [estado de las WO](../ops/WORK_ORDER_STATUS.md), ficha y contrato de la zona afectada. En VPS consultar HANDOFF.md, BACKLOG.md y la vista ReumaNEXus_Pendientes_Maestro.md en la carpeta del proyecto NEXus. Si el VPS no está disponible, identificar la limitación y pedir el extracto pertinente cuando condicione el trabajo. Engram sirve para encontrar contexto.
4. Trazar el dato desde la interacción hasta su relectura. Buscar la misma capacidad en código publicado, PR y candidatos aunque haya cambiado de nombre. Identificar decisión vigente, funciones reutilizables, pruebas válidas, protecciones y trabajo residual. Si ya está resuelto, retirar el duplicado del plan.
5. Declarar discrepancias indicando las dos fuentes y su efecto. La orden aprobada fija el alcance, el código publicado demuestra implementación y la prueba acredita solo el recorrido cubierto. Ante contradicción material, mantener el comportamiento protegido y resolver con Sil antes de cambiarlo. Todos los agentes, incluidos revisores y delegados, deben indicar qué existe, qué preservan y qué falta. Para reabrir una decisión consolidada hacen falta un motivo material y validación de Sil.

## REU-24ABC · informe para paciente y cierre de fase técnica

[Tramo REU-24ABC](../ops/tramos/REU-24ABC.md): informe asistencial profesional para paciente (R02) con revisión humana obligatoria, sin instrucciones de prescripción sin decisión; aviso de tratamiento vigente sin decisión sobre datos R17; consulta de primera visita APs muestra PASI/BSA; analítica histórica sin selector de cota; metrología APs plegada. R17 es la primera versión oficial, sin compatibilidad con XLSX anteriores. La fase de desarrollo activo queda cerrada tras la publicación; pendientes clínicos, de centro y de producto en la ficha. No es autorización de piloto. Consultar la issue para estado de publicación.

## REU-23B/C/D · #1250

[Tramo REU-23BCD](../ops/tramos/REU-23BCD.md): quitar chip de patología con otros filtros o limpiar todo sincroniza opciones e índices como selector Todas. Primera visita APs incorpora PASI/BSA ya conectados a MDA, TXT y R17; cero y ausencia conservados, sin arrastre a otras patologías. D: residuales revisados de notas son expectativas obsoletas o decisiones vigentes; no hay pérdida demostrada ni parche. No repetir auditoría general. Relectura de acto cerrado de primera visita APs pendiente de comprobación específica; validación profesional y Office pendientes. Sil valida y autoriza cierre; consultar issue para despliegue.

## REU-23A · #1248

[Tramo REU-23A](../ops/tramos/REU-23A.md): selector de fármacos y filtros terapéuticos comparten motor R17 y memo de REU-22F. Familia registrada y principio/fármaco exacto, combinación exige misma identidad dentro de familia; locales incluidos en filtro de fármaco; sin historia evaluable no entra al filtro, sin filtro conserva la ficha. Sin fallback R17 ni cambios de Excel. Candidato validado y autorizado; consultar issue para despliegue.

## REU-22–22F · #1246

[Tramo REU-22](../ops/tramos/REU-22.md): Estadísticas de resultados y seguimiento, informe agregado, indicadores fijos y exportación PNG. Medicación vigente a hoy mediante motor R17 compartido: una ficha por fármaco, familia registrada, innovadores = familia Biológicos; donut por prescripciones, no por pacientes. No consta/no evaluable distintos de cero evaluable. KPI, gráficos, informe y tabla comparten agregado; CSV mantiene campos registrados. XLSX intactos. Sil valida y autoriza cierre; consultar issue para despliegue.

## REU-21 · #1244

[Tramo REU-21](../ops/tramos/REU-21.md): comunicación manual a FH y límites de coordinación Reuma/Enfermería/Preventiva/FH verificados; no se presenta como intercambio conectado. Diccionario R17: 65 unidades y 98 referencias de uso documentadas, cuatro unidades C3/C4 dependen del laboratorio. Office de escritorio no ejecutado. Pruebas AR y prebiológico actualizadas; candidato validado por Sil, consultar issue #1244 para integración/publicación.

## REU-20 · #1242

[Tramo REU-20](../ops/tramos/REU-20.md): BASFI funcional en estadísticas de EspA, independiente de actividad; reconciliación de los ocho objetivos históricos de #1193/#1195 con R17/REU-18. R07/Q22 decidido por Sil: BBDD y FH admiten datos clínicos parciales, conservando guardas. Distribución estadística por índice, sin inventar categorías. Sil valida y autoriza cierre; consultar issue #1242 para integración y publicación.

## REU-19A/C · Cuestionario, recordatorios y experiencia de consulta

[Ficha REU-19A/C · #1240](../ops/tramos/REU-19AC.md). Sil valida el candidato privado y autoriza el cierre. Actividad/PRO 6 meses, función/daño 12; última medición válida sin relectura completa del libro. BASDAI en ambas visitas: seis preguntas, indicador orientativo de captura por umbral 4, sin modificar la suspensión de categorías formales N22. La ficha y panel conservan el estado de cada episodio, y Atrás restaura la ficha del CIP de sesión con protección del borrador. Consulte la issue para estado de integración y publicación.

## REU-19B · TXT de historia clínica

[REU-19B · #1238](../ops/tramos/REU-19B.md). En AR (primera visita y seguimiento) el TXT recoge los datos registrados o actualizados del acto aunque falten mínimos clínicos. Mantener identidad, protección de formato y medicación, cero válido y respuestas parciales sin inventar puntuaciones. Excel y solicitud FH conservan sus requisitos. R07/Q22 sigue parcialmente abierto.

## REU-18 · lectura de libros R17

[REU-18 · #1236](../ops/tramos/REU-18.md). Entrar por reuma_index.html. Preservar el control de profesional, el rechazo sin truncar, el índice de CIP exacto, la consulta de todos los episodios de la persona seleccionada y el filtro por última visita de cada persona y patología. El lector especializado y la ruta compatible conservan las cinco cabeceras. No sustituir el libro vigente hasta validar la nueva carga. La copia temporal pertenece a la pestaña. Terminar debe liberarla. Los ensayos de capacidad de la etapa A quedan superados por F para ese conjunto sintético. Revalidar en Office antes de piloto.

## REU-17 · decisiones protegidas

[REU-17 · #1234](../ops/tramos/REU-17.md). Sil validó A–D. Mantener la comunicación manual a FH solo en las visitas. APs conserva PASI, BSA, LEI y HAQ. Schirmer distingue ojo, fecha, método y unidad. El panel identifica escalas en AR y APs y permite seleccionar PCR y VSG en Sjögren. Vista rápida, panel y Seguimiento comparten textoEpisodio. Evitar fechas globales en R17 y preservar el corte de cada acto. Sin migración.

## 2. Para qué sirve y hasta dónde llega

Seguimiento de personas con AR, APs, EspA, LES y Sjögren. Primera visita y seguimiento comparten identidad, datos clínicos, prescripción y salidas. La consulta de un acto cerrado, el resumen vigente y la estadística de servicio responden a preguntas distintas. V4 funciona localmente en escritorio. La demo publicada se limita a datos sintéticos. Faltan Office de escritorio, revisión profesional, formatos y aceptación institucional por centro. Servidor, captura remota e interoperabilidad pertenecen a la evolución futura.

**Publicado.** reuma_index.html → profesional y libro → primera_visita.html o seguimiento.html → TXT → fila Excel → guardado y recarga por el profesional. La aplicación no escribe directamente el libro. Conservar el dato original aunque sea calculable. El borrador temporal protege la sesión, sin sustituir el guardado.

Distinguir código en rama, conexión, visibilidad, interacción demostrada, publicación, demo, evaluación, piloto y producción según la [norma documental](../engineering/PRODUCT_DOCUMENTATION_STANDARD.md). El responsable de cada WO declara la etapa acreditada. Usar solo datos sintéticos.

**Evidencia de demo.** REU-15 cubrió las diez rutas con datos sintéticos, reutilizando ART-03 y REU-14E en APs. En LES se distinguieron PCR cero, VSG vacía y SLEDAI pendiente frente a confirmado. En Sjögren se recuperaron ajuste, «Sin cambios» y ESSDAI cero fechado. En EspA cancelar el descarte mantuvo la visita y aceptarlo aisló al siguiente paciente. [Evidencia por ruta](../ops/tramos/REU-15.md). Pegado simulado con SheetJS.

## 3. Mapa de lectura y componentes que se deben reutilizar

Las rutas de módulos parten de [modules](../../modules/) y las de pantalla de [scripts](../../scripts/). Consultar el [manual técnico](../manual-tecnico/README.md) antes de crear utilidades.

| Dato o recorrido | Fuente y consumidores | Protección |
|---|---|---|
| Paciente, visita y borrador | reumaIdentidad, reumaCabecera, reumaCurrentPatient, reumaEnCurso y reumaBorrador → formController, script_seguimiento y reumaConsulta | CIP textual y pertenencia al libro para recuperar historia. Nombre opcional para búsqueda. No mezclar personas ni sustituir un borrador al consultar. [09.2A](../ops/tramos/REU-09.2A.md) |
| Antecedentes, exploración y escalas | reumaConsultaCampos, reumaConsultaClinica, reumaConsultaEscalas, reumaLesVisita, reumaSjogrenVisita, reumaCribado, scoreCalculators y reumaIndicadores | Diferenciar referencia fechada de nueva medición, cero de vacío y negativo de no explorado. Preservar origen de EVA, desglose y agregados antiguos. [INT3](../ops/tramos/REU-INT3.md), [INT4](../ops/tramos/REU-INT4.md) |
| Analítica | reumaImportar → revisión humana → reumaAnalitica → exportación, seguimiento y Panel | Conservar valor, unidad y fecha por muestra. Cuantificación de proteinuria nueva solo en LES. Texto o PDF con texto, sin OCR. [08](../ops/tramos/REU-08.md), [INT6](../ops/tramos/REU-INT6.md) |
| Medicación R17 | [formulario y tarjetas](../../modules/r17/) → puente.js, adaptador2c.js y reumaR17 → historia.js y motor2a.js → vista rápida, consulta y panel | Reutilizar reumaMedicacionDatos y selección explícita de comunicación a FH. Consultar el perfil antes de modificar el circuito anterior. |
| Transporte e historia | reuma_visit_profile, reuma_act_contract, reuma_export_boundary, exportManager → fila → cargadorExcel, reumaLector y dataManager → consulta, script_dashboard y script_estadisticas | TXT narrativo y CSV analítico no reconstruyen el acto. No recalcular cifras históricas. Mantener huecos de SDI y ESSDAI, pares válidos y ceros. [08.1](../ops/tramos/REU-08.1.md), [INT5](../ops/tramos/REU-INT5.md) |

## 4. Medicación y coordinación

**Decisión consolidada y publicada.** [R17](../ops/tramos/REU-INT17.md) absorbe 7A–7C. Modelo compacto para evitar duplicar receta previa y resultante. 18 posiciones compartidas entre familias y nueve previos de anamnesis. Reutilizar el editor sin contador visible. El previo no inicia tratamiento. Entrada recoge lo que traía el paciente y puede coexistir con ajuste o baja del mismo episodio en primera visita. Prescribir abre episodio. Cambiar principio activo exige otro episodio.

**Vigencia.** Sin acción continúa el tratamiento sin registrar decisión. Mantener permite indicar adherencia. Ajustar modifica pauta o duración sin prolongar por cambiar solo dosis. Duración opcional en días o meses enteros positivos, o indeterminada explícita. Distinguir vacío de indeterminada. Fin incluido según `R17Motor.fin`. Una pauta indeterminada continúa hasta baja expresa. Fecha efectiva opcional. Para entradas sin fecha no inventar inicio. Cancelar inicio solo para lo programado aún sin iniciar. Discontinuar para lo iniciado.

**Reconstrucción.** Filtrar por paciente y hoja. Ordenar por Acto_ID y Acto_Anterior_ID y agrupar por Med_n_Episodio_ID. Rechazar cadenas ambiguas o incompletas. Usar `R17Historia.actos` para limitar lo conocido al acto elegido, `R17Motor.resolver` para la fecha de efecto y `cronologia` para decisiones. Distinguir receta del acto, medicación vigente hoy y cambios programados. La revisión de una visita antigua nunca incorpora decisiones posteriores. «Sin cambios» recupera lo documentado en el bloque sin inventar una exploración de hoy.

**Coordinación.** [Farmacia](../ops/tramos/WO-FH-R29-281226.md) conserva su acto y su validación. La copia de comunicación es manual. Solicitud, validación, administración y renovación son hechos distintos. El catálogo no decide datos terapéuticos. [Enfermería](../ops/tramos/WO-ENF-1198.md) tiene su propio circuito. No asumir intercambio completo o autorización prebiológica. Solo «Sí» por línea genera [evento adverso](../ops/tramos/REU-14E.md) con medicamento, detalle literal si existe y fecha del acto. No inferir inicio de síntomas, gravedad o causalidad.

## 5. Contrato Excel y exploración protegida

[Contrato](../manual-tecnico/04-excel-reuma.md) · [cabeceras](../../modules/reumaR17.js) · [control de huellas](../../tools/reuma_r17_check.cjs) · [plantilla](../../data/ReumaNEXus_R17.xlsx) · [ejemplo](../../data/ReumaNEXus_R17_DEMO.xlsx).

- Una fila por visita y un pegado. Excel explotable por sí solo, sin JSON clínico. Conservar originales y distinguir dato no recogido, vacío, cero y valor no cuantificable. Revisar la cabecera completa antes de escribir.
- AR 652, APs 802, EspA 661, LES 692, Sjögren 679. Pegar desde A en la hoja correcta. Revisar libros, puente, adaptador, exportación, lectura, visualización y pruebas si cambia una clave. Los anchos 646, 647, 693, 1.208 y APs 724 son antecedentes. No mezclar filas ni exigir migración.
- [ART-03](../ops/tramos/REU-ART03.md) sustituyó el recuento ampliado manual independiente en APs. El mapa alimenta NAD68 y NAT66 para DAPSA y MDA. Caderas solo en dolor. Los totales de 28 siguen separados. AR y EspA conservan 28. Dactilitis y entesitis solo APs y EspA. Los veinte dedos se seleccionan en modo Dactilitis. No deducir marcas desde un total ni LEI negativo sin explorar.

## 6. Qué queda abierto

Mantener los identificadores del [plan LES y Sjögren](../ReumaNEXus_Plan_LES_Sjogren_R01.md) y de las fichas INT. El prefijo indica la serie. R15 de estadística y R15 de Excel son trabajos distintos.

1. **Sustituido.** R29 y R30 ya están implementados en R17. No sumar las ampliaciones experimentales de R15/R16 y 7B porque duplican la captura. Los objetivos residuales de [#1195](https://github.com/b32majus/Hub-Clinico-Badajoz/pull/1195) quedaron reconciliados en REU-20; rama histórica conservada, no integrarla automáticamente.
2. **Pendiente.** Consultar el maestro del VPS, [épica](https://github.com/b32majus/Hub-Clinico-Badajoz/issues/865) y planes por ID. R02 y R09 requieren formatos y unidades de centro. R03 BASFI en estadísticas y R07 mínimos de AR resueltos funcionalmente en REU-20; queda validación profesional. R10 catálogo de imagen requiere acuerdo. R08/Q23 tiene periodicidad definida y avisos en el candidato validado REU-19A/C; pendiente evaluación clínica. R06 conserva aplazada la cita administrativa. R13 sigue aplazado. R12 y R29 requieren entrega y Office reales. R16 conserva una cuestión clínica de clasificación.
3. **Arquitectura futura.** Servidor, interoperabilidad, captura remota e infraestructura configurable V5 sujetos a [arquitectura](../architecture/PROMUEVE_ARCHITECTURE_DECISION_FREEZE_20260924.md) y autorización separada.

## 7. Validación y cierre

Reutilizar evidencia compatible con la base. Probar solo el cambio y su consumidor inmediato mediante interacción soportada y datos ficticios. Si cambia un contrato, comprobar captura, salida, pegado, reapertura y comparación por clave con el perfil vigente. Verificar cambio de CIP y borrador si se afecta navegación. Aplicar los controles de integración vigentes. Declarar por separado prueba automatizada, navegador, revisión de Sil, publicación y límites de piloto.

Cada responsable compara el cambio con tareas abiertas por ID, dato y consumidor. Clasifica objetivos resueltos, absorbidos, modificados, obsoletos y residuales, con evidencia y sucesor. Revisar este maestro, contrato, índice, WO, backlog, Kanban, relevo e instrucciones. Cambiar solo el delta autorizado. Conservar la ficha histórica. Si queda una discrepancia relevante, registrar responsable y siguiente acción y mantener abierto el cierre documental. Aplicar al cerrar cada tanda, decisión, WO o integración. Cruzar automáticamente coincidencias por identificador y objetivo cuando se active el control propuesto, con confirmación humana de cada resolución. Hasta entonces hacer el cruce manualmente. Para una WO documental revisar diferencias y enlaces, además de los controles obligatorios de entrega.
